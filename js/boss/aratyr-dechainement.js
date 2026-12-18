// Déchaînement d’Aratyr du Chaos, entre ses deux phases. Après son cri, il charge son épée de tout le chaos qu’il porte.
// Quatre plans rapprochés montrent sa main qui serre la garde, son œil qui s’embrase, la lame qui grandit jusqu’à la voûte,
// puis le joueur minuscule, vu par-dessus son épaule.
// Il abat la lame géante : elle tranche sa barre de vie et l’image du jeu, qui se brise en éclats.
// La cathédrale tombe avec eux dans l’abîme, et ils atterrissent sur un disque de dalles qui tombe sans fin (aratyr-abime.js).
// Là, il se change en démon (aratyr-mue.js).
// ARATYR_DECHAINEMENT donne le début de chaque moment, en millisecondes depuis la fin de son cri.
const ARATYR_DECHAINEMENT = {
  lame: 1400, oeil: 3000, geante: 4400, epaule: 6400, brandit: 7800, elan: 8800, recul: 8950, frappe: 9100, impact: 9210,
  fente: 9550, disque: 12100, atterrit: 12700, pose: 13050, fin: 13900,
};
// Ses mains et l’angle de sa lame dans les cinq premières images du coup vertical (ligne « abat » d’aratyr-coups.png),
// relevés dans pose_abat d’outils/aratyr.py. Les mains sont en pixels du dessin depuis le point entre ses pieds.
// L’angle est en degrés : 0 vers l’avant, -90 vers le haut.
const ARATYR_GARDES = [
  { x: 20, y: -79, angle: -38 }, { x: 12, y: -120, angle: -112 }, { x: 2, y: -134, angle: -162 },
  { x: -6, y: -130, angle: -176 }, { x: 54, y: -62, angle: 52 },
];
// La garde de la lame géante est au point (80, 506) de sa case de 160 × 520. Agrandie deux fois, la lame mesure 880 pixels.
const ARATYR_LAME_GEANTE = { x: 80 / 160, y: 506 / 520, longueur: 880 };
// Le joueur minuscule du plan par-dessus l’épaule : ses pieds, en pixels du plan, et sa taille par rapport au plan.
const ARATYR_JOUEUR_EPAULE = { x: 250, y: 128, echelle: 0.3 };
// Pendant les plans rapprochés, les deux personnages sont replacés dans la nef : écart entre leurs pieds et le centre de l’arène.
// La lame géante s’abattra juste à gauche du joueur.
const ARATYR_DUEL = { aratyrY: 60, joueurX: 460, joueurY: 220 };
// Sur le disque, Aratyr atterrit au-dessus du centre et le joueur en dessous : écart entre leurs pieds et le centre.
const ARATYR_ATTERRISSAGE = { aratyr: -110, joueur: 190 };

function commencerDechainementAratyr(scene, boss) {
  // Prépare la lame géante, le joueur du plan par-dessus l’épaule et le trait de la taillade, puis lance la scène.
  // La lame brille dans le noir : elle passe au-dessus de la nuit.
  boss.lameGeante = scene.add.image(0, 0, "aratyr-lame-geante", 0).setOrigin(ARATYR_LAME_GEANTE.x, ARATYR_LAME_GEANTE.y);
  boss.lameGeante.setScale(2).setDepth(3.06).setVisible(false);
  boss.joueurPlan = scene.add.image(0, 0, "joueur-attente", 0).setOrigin(0.5, 1).setScrollFactor(0).setDepth(18.05).setVisible(false);
  // Le trait de la taillade coupe aussi la barre de vie : il passe devant l’interface.
  boss.fente = scene.add.graphics().setScrollFactor(0).setDepth(21).setBlendMode(Phaser.BlendModes.ADD);
  boss.eclatsEcran = [];
  changerEtatAratyr(scene, boss, "dechainement", true);
}

function avancerDechainementAratyr(scene, boss, delta, temps) {
  // Enchaîne les moments du déchaînement selon le temps écoulé depuis la fin de son cri.
  const t = boss.etatTemps;
  const D = ARATYR_DECHAINEMENT;
  for (const instant of [D.lame, D.oeil, D.geante, D.epaule, D.brandit]) {
    if (passeInstant(t, delta, instant)) boss.coupe = true;
  }
  if (passeInstant(t, delta, D.lame)) placerDuel(scene, boss);
  boss.grosPlan.setVisible(false);
  boss.joueurPlan.setVisible(false);
  boss.fente.clear();
  if (t < D.lame) {
    aspirerChaos(scene, boss, t, delta);
  } else if (t < D.oeil) {
    montrerPlan(scene, boss, "lame", t - D.lame, D.oeil - D.lame);
  } else if (t < D.geante) {
    montrerPlan(scene, boss, "oeilEmbrase", t - D.oeil, D.geante - D.oeil);
  } else if (t < D.epaule) {
    montrerPlan(scene, boss, "geante", t - D.geante, D.epaule - D.geante);
  } else if (t < D.brandit) {
    montrerEpaule(scene, boss, t - D.epaule);
  } else if (t < D.fente) {
    brandirLame(scene, boss, t, delta);
  } else if (t < D.atterrit) {
    tomberDansAbime(scene, boss, t, delta);
  } else {
    atterrirSurDisque(scene, boss, t, delta);
  }
  // La barre de vie s’efface pendant les plans rapprochés. Elle revient dans la nef, pour que la lame la tranche.
  if (t < D.fente) boss.hud.setVisible(!boss.grosPlan.visible);
  // Les pièges de la première phase finissent leur course tant que la cathédrale est là.
  if (boss.arene) avancerPiegesAratyr(scene, boss, delta, temps);
  sonnerDechainement(scene, boss, t, delta);
  if (t >= D.fin) commencerMueAratyr(scene, boss);
}

function sonnerDechainement(scene, boss, t, delta) {
  // Cale les sons, les éclairs et les secousses sur les images de la scène.
  const D = ARATYR_DECHAINEMENT;
  const oeil = D.oeil + ARATYR_PLANS.oeilEmbrase.images[6];
  const voute = D.geante + ARATYR_PLANS.geante.images[6];
  // Le son de l’œil atteint son éclat 620 millisecondes après son début. La main se ferme à l’image 3 de son plan.
  const sons = [
    [50, "aratyrBrume"], [D.lame + ARATYR_PLANS.lame.images[3] - 450, "aratyrPoigne"], [oeil - 620, "aratyrOeil"],
    [D.geante + ARATYR_PLANS.geante.images[1], "aratyrPilier"], [voute, "aratyrFracas"], [D.epaule, "aratyrBrume"],
    [D.brandit - ARATYR_CRI_INSPIRATION, "aratyrCri"], [D.frappe, "aratyrTaille"], [D.impact, "aratyrFracas"], [D.impact, "aratyrPilier"],
    [D.fente, "aratyrFracas"], [D.fente + 300, "aratyrBrume"], [D.pose, "aratyrFracas"], [D.pose + 200, "aratyrPas"],
  ];
  for (const [instant, son] of sons) {
    if (passeInstant(t, delta, instant)) scene.sonCombat?.(son);
  }
  if (passeInstant(t, delta, 50)) scene.cameras.main.shake(1400, 0.004);
  if (passeInstant(t, delta, oeil)) boss.eclair = 0.35;
  if (passeInstant(t, delta, voute)) scene.cameras.main.shake(500, 0.012);
  if (passeInstant(t, delta, D.brandit)) {
    scene.cameras.main.shake(1000, 0.01);
    boss.eclair = 0.4;
  }
}

function aspirerChaos(scene, boss, t, delta) {
  // Il plante son épée et aspire le chaos : des braises accourent de toute la nef vers sa lame, et la nuit tombe.
  poserAratyr(boss, "plante");
  boss.cadre = { x: boss.x, y: boss.y - 20, zoom: 1.1 + 0.25 * adoucir(part(t, 0, ARATYR_DECHAINEMENT.lame)), lenteur: 300 };
  boss.nuit = Math.min(0.6, boss.nuit + delta / 2000);
  // La lame plantée entre dans les dalles 38 pixels du dessin devant lui.
  const lameX = boss.x + 38 * ARATYR_ECHELLE * boss.sens;
  const lameY = boss.y + ARATYR_PIEDS - 60;
  if (Math.random() < delta / 10) {
    const angle = Math.random() * 2 * Math.PI;
    const distance = 220 + Math.random() * 300;
    const x = lameX + Math.cos(angle) * distance;
    const y = lameY + Math.sin(angle) * distance * 0.6;
    // Freiné par l’air, un grain lancé trois fois plus vite que sa distance s’arrête à peu près sur la lame.
    semerGrains(boss, x, y, 1, {
      couleurs: ARATYR_ETINCELLES, force: distance * 3, angle: Math.atan2(lameY - y, lameX - x), ouverture: 0.1, duree: 650, taille: 4, etendue: 0,
    });
  }
}

function placerDuel(scene, boss) {
  // Pendant que les plans rapprochés cachent la nef, replace les deux personnages face à face au milieu de la nef :
  // où que la première phase se soit terminée, la lame géante aura la place de se dresser et de s’abattre.
  const arene = boss.arene;
  boss.x = arene.x;
  boss.y = arene.y + ARATYR_DUEL.aratyrY - ARATYR_PIEDS;
  boss.sens = 1;
  scene.joueur.setPosition(arene.x + ARATYR_DUEL.joueurX, arene.y + ARATYR_DUEL.joueurY - CATHEDRALE_PIEDS);
}

function montrerEpaule(scene, boss, temps) {
  // Par-dessus son épaule : sa lame se dresse au-dessus de la nef, et le joueur attend, minuscule, au bout des dalles.
  // Le plan est dessiné sans le joueur : sa vraie image est posée à sa place, à la taille du plan.
  montrerPlan(scene, boss, "epaule", temps, ARATYR_DECHAINEMENT.brandit - ARATYR_DECHAINEMENT.epaule);
  const fond = boss.grosPlan;
  const x = fond.x + (ARATYR_JOUEUR_EPAULE.x - 160) * fond.scaleX;
  const y = fond.y + (ARATYR_JOUEUR_EPAULE.y - 90) * fond.scaleY;
  boss.joueurPlan.setVisible(true).setFrame(Math.floor(temps / 100) % 16).setPosition(x, y);
  boss.joueurPlan.setScale(fond.scaleX * ARATYR_JOUEUR_EPAULE.echelle);
}

function mainsAratyr(boss, image) {
  // Donne la place de ses mains dans le monde, pour une image du coup vertical.
  const garde = ARATYR_GARDES[image];
  return { x: boss.x + garde.x * ARATYR_ECHELLE * boss.sens, y: boss.y + ARATYR_PIEDS + garde.y * ARATYR_ECHELLE };
}

function angleLameAratyr(boss, degres) {
  // Convertit un angle du dessin en angle à l’écran. Tourné vers la gauche, Aratyr est vu dans un miroir.
  const angle = degres * Math.PI / 180;
  if (boss.sens > 0) return angle;
  return Math.PI - angle;
}

function placerLameGeante(boss, image, degres) {
  // Pose la lame géante dans ses mains, pour une image du coup vertical et un angle donnés. Sa lueur ondule.
  const mains = mainsAratyr(boss, image);
  const lame = boss.lameGeante;
  lame.setVisible(true).setFrame(Math.floor(boss.age / 90) % 4).setFlipX(boss.sens < 0);
  // Dans son image, la lame pointe vers le haut : un quart de tour la couche vers l’avant.
  lame.setPosition(Math.round(mains.x), Math.round(mains.y)).setRotation(angleLameAratyr(boss, degres) + Math.PI / 2);
}

function brandirLame(scene, boss, t, delta) {
  // Dans la nef, il brandit la lame géante, la ramène derrière lui, puis l’abat d’un coup qui tranche la barre de vie et l’image.
  const D = ARATYR_DECHAINEMENT;
  poserAratyr(boss, "abat");
  boss.nuit = Math.max(0.4, boss.nuit - delta / 1500);
  if (t < D.frappe) {
    boss.image = 1;
    if (t >= D.elan) boss.image = 2;
    if (t >= D.recul) boss.image = 3;
    placerLameGeante(boss, boss.image, ARATYR_GARDES[boss.image].angle);
    // Plan large : la caméra recule pour montrer Aratyr, le joueur et la lame qui monte au-dessus des murs.
    const pieds = boss.y + ARATYR_PIEDS;
    const zoom = Math.min(0.75, scene.scale.height / 1350);
    boss.cadre = { x: boss.x + 60 * boss.sens, y: pieds - 380, zoom: zoom * (1 + 0.08 * part(t, D.brandit, D.frappe)), lenteur: 400 };
    // Des braises du chaos s’échappent de la lame.
    if (Math.random() < delta / 25) {
      const mains = mainsAratyr(boss, boss.image);
      const angle = angleLameAratyr(boss, ARATYR_GARDES[boss.image].angle);
      const avance = Math.random() * ARATYR_LAME_GEANTE.longueur;
      semerGrains(boss, mains.x + Math.cos(angle) * avance, mains.y + Math.sin(angle) * avance, 1, {
        couleurs: ARATYR_ETINCELLES, force: 60, angle: -Math.PI / 2, ouverture: 1.2, duree: 800, taille: 4, etendue: 12,
      });
    }
    return;
  }
  if (passeInstant(t, delta, D.frappe)) cadrerTaille(scene, boss);
  boss.image = 4;
  // La lame accélère de derrière lui jusqu’au sol devant lui. En chemin, elle passe sur la barre de vie.
  const p = part(t, D.frappe, D.impact);
  const depart = ARATYR_GARDES[3].angle;
  placerLameGeante(boss, 4, depart + (ARATYR_GARDES[4].angle - depart) * p * p);
  if (passeInstant(t, delta, D.frappe + 30)) lancerTailladeGeante(scene, boss, -95);
  if (passeInstant(t, delta, D.frappe + 80)) lancerTailladeGeante(scene, boss, -10);
  if (passeInstant(t, delta, D.impact)) fendreSol(scene, boss);
  // Le trait de la taillade reste sur l’image et s’élargit jusqu’à ce qu’elle se brise.
  if (t >= D.impact) dessinerFente(boss, 2 + 5 * part(t, D.impact, D.fente), 1);
}

function cadrerTaille(scene, boss) {
  // Place la caméra pour que la lame abattue prolonge la ligne qui part de la barre de vie : le coup tranchera la barre.
  // La caméra revient à l’échelle 1 : un point du monde et sa place à l’écran ne sont plus que décalés.
  const { width: largeur, height: hauteur } = scene.scale;
  const zoom = Math.min(1, scene.cameras.main.zoom);
  // Quand la caméra recule, compenserRecul déplace la barre pour qu’elle reste au même endroit de l’écran.
  // La jauge est 11 pixels sous le milieu du panneau.
  const barre = {
    x: largeur / 2 + (boss.hud.x - largeur / 2) * zoom,
    y: hauteur / 2 + (boss.hud.y + 11 * boss.hud.scaleY - hauteur / 2) * zoom,
  };
  const angle = angleLameAratyr(boss, ARATYR_GARDES[4].angle);
  // Ses mains se posent sur cette ligne, aux trois cinquièmes de la hauteur de l’écran.
  const distance = (hauteur * 0.6 - barre.y) / Math.sin(angle);
  const mains = mainsAratyr(boss, 4);
  boss.cadre = {
    x: mains.x - Math.cos(angle) * distance - barre.x + largeur / 2,
    y: mains.y - Math.sin(angle) * distance - barre.y + hauteur / 2,
    zoom: 1, lenteur: 0,
  };
  boss.coupe = true;
  boss.trait = { x: barre.x, y: barre.y, angle };
}

function lancerTailladeGeante(scene, boss, degres) {
  // Joue autour de ses mains la traînée de lumière des coups d’épée, agrandie à la longueur de la lame géante.
  // Dans la planche, l’arc mesure 150 pixels de rayon et tourne dans le sens des aiguilles d’une montre.
  const mains = mainsAratyr(boss, 4);
  const taillade = jouerEffetAratyr(scene, mains.x, mains.y, "aratyr-taillade", 3.07);
  taillade.setOrigin(0, 0.5).setScale(ARATYR_LAME_GEANTE.longueur / 150).setRotation(angleLameAratyr(boss, degres)).setFlipY(boss.sens < 0);
}

function fendreSol(scene, boss) {
  // La lame géante s’écrase : l’image se fige un instant dans un éclair blanc, et les dalles éclatent tout le long de la lame.
  scene.arretImpact = Math.max(scene.arretImpact || 0, 220);
  boss.eclairCouleur = 0xffffff;
  boss.eclair = 0.7;
  scene.cameras.main.shake(700, 0.02);
  const mains = mainsAratyr(boss, 4);
  const angle = boss.trait.angle;
  for (let avance = 200; avance <= ARATYR_LAME_GEANTE.longueur; avance += 140) {
    const x = mains.x + Math.cos(angle) * avance;
    const y = mains.y + Math.sin(angle) * avance;
    ondeAnubis(boss, x, y, 260, 800, ARATYR_VIOLET, 0.42);
    jouerEffetAratyr(scene, x, y, "aratyr-poussiere", 1.6);
    semerGrains(boss, x, y, 8, { couleurs: ARATYR_ETINCELLES, force: 320, angle: -Math.PI / 2, ouverture: 2.4, gravite: 900, duree: 700, taille: 4 });
  }
}

function dessinerFente(boss, largeur, opacite) {
  // Trace le trait de la taillade d’un bord à l’autre de l’écran, à travers la barre de vie : un halo violet autour d’un cœur blanc.
  const { x, y, angle } = boss.trait;
  const longX = Math.cos(angle) * 4000;
  const longY = Math.sin(angle) * 4000;
  const traversX = -Math.sin(angle);
  const traversY = Math.cos(angle);
  for (const [couleur, epaisseur, force] of [[0x7a2fe0, largeur * 4, 0.35], [0xb46cff, largeur * 2, 0.6], [0xffffff, largeur * 0.7, 1]]) {
    const demiX = traversX * epaisseur / 2;
    const demiY = traversY * epaisseur / 2;
    boss.fente.fillStyle(couleur, force * opacite);
    boss.fente.fillPoints([
      { x: x - longX + demiX, y: y - longY + demiY }, { x: x + longX + demiX, y: y + longY + demiY },
      { x: x + longX - demiX, y: y + longY - demiY }, { x: x - longX - demiX, y: y - longY - demiY },
    ], true);
  }
}

// ---------- L’image se brise ----------

function couperPolygone(coins, point, normale) {
  // Garde la partie d’un polygone convexe située du côté de la ligne vers lequel pointe la normale.
  const garde = [];
  for (let i = 0; i < coins.length; i++) {
    const a = coins[i];
    const b = coins[(i + 1) % coins.length];
    const coteA = (a.x - point.x) * normale.x + (a.y - point.y) * normale.y;
    const coteB = (b.x - point.x) * normale.x + (b.y - point.y) * normale.y;
    if (coteA >= 0) garde.push(a);
    // Le côté [a, b] traverse la ligne : on ajoute le point de passage.
    if ((coteA >= 0) !== (coteB >= 0)) {
      const avance = coteA / (coteA - coteB);
      garde.push({ x: a.x + (b.x - a.x) * avance, y: a.y + (b.y - a.y) * avance });
    }
  }
  return garde;
}

function surfacePolygone(coins) {
  // Calcule l’aire d’un polygone à partir de ses coins.
  let double = 0;
  for (let i = 0; i < coins.length; i++) {
    const a = coins[i];
    const b = coins[(i + 1) % coins.length];
    double += a.x * b.y - b.x * a.y;
  }
  return Math.abs(double) / 2;
}

function briserEcran(scene, boss) {
  // Photographie l’image du jeu, puis la découpe en éclats : d’abord le long de la taillade, puis par quatre cassures.
  const { width: largeur, height: hauteur } = scene.scale;
  const { x, y, angle } = boss.trait;
  const direction = { x: Math.cos(angle), y: Math.sin(angle) };
  const travers = { x: -direction.y, y: direction.x };
  // Longueur de la taillade entre la barre de vie et le bas de l’écran.
  const longueur = (hauteur - y) / direction.y;
  const coupes = [{ point: { x, y }, direction }];
  // Deux cassures en travers de la taillade, puis une à peu près parallèle de chaque côté.
  for (const avance of [0.35, 0.72]) {
    const penche = angle + Math.PI / 2 + (Math.random() - 0.5) * 0.9;
    const point = { x: x + direction.x * longueur * avance, y: y + direction.y * longueur * avance };
    coupes.push({ point, direction: { x: Math.cos(penche), y: Math.sin(penche) } });
  }
  for (const cote of [-1, 1]) {
    const penche = angle + (Math.random() - 0.5) * 0.6;
    const point = { x: x + travers.x * cote * largeur * 0.3, y: y + travers.y * cote * largeur * 0.3 };
    coupes.push({ point, direction: { x: Math.cos(penche), y: Math.sin(penche) } });
  }
  let morceaux = [[{ x: 0, y: 0 }, { x: largeur, y: 0 }, { x: largeur, y: hauteur }, { x: 0, y: hauteur }]];
  for (const coupe of coupes) {
    const suivants = [];
    for (const coins of morceaux) {
      for (const cote of [-1, 1]) {
        const normale = { x: -coupe.direction.y * cote, y: coupe.direction.x * cote };
        const partie = couperPolygone(coins, coupe.point, normale);
        // Un éclat trop petit ne se verrait pas tomber.
        if (partie.length >= 3 && surfacePolygone(partie) > 600) suivants.push(partie);
      }
    }
    morceaux = suivants;
  }
  for (let i = 0; i < morceaux.length; i++) boss.eclatsEcran.push(creerEclatEcran(scene, boss, morceaux[i], i));
}

function creerEclatEcran(scene, boss, coins, numero) {
  // Copie dans une petite toile la partie de l’image couverte par ce polygone, et la pose à la même place, devant le vide.
  // La toile du jeu contient encore la dernière image affichée : celle du trait de la taillade.
  const toile = scene.game.canvas;
  const rapport = toile.width / scene.scale.width;
  let gauche = Infinity;
  let haut = Infinity;
  let droite = -Infinity;
  let bas = -Infinity;
  let centreX = 0;
  let centreY = 0;
  for (const coin of coins) {
    gauche = Math.min(gauche, coin.x);
    haut = Math.min(haut, coin.y);
    droite = Math.max(droite, coin.x);
    bas = Math.max(bas, coin.y);
    centreX += coin.x / coins.length;
    centreY += coin.y / coins.length;
  }
  gauche = Math.floor(gauche);
  haut = Math.floor(haut);
  const largeur = Math.ceil(droite) - gauche;
  const hauteur = Math.ceil(bas) - haut;
  const cle = "aratyr-ecran-" + numero;
  if (scene.textures.exists(cle)) scene.textures.remove(cle);
  const texture = scene.textures.createCanvas(cle, largeur, hauteur);
  const pinceau = texture.getContext();
  pinceau.imageSmoothingEnabled = false;
  pinceau.beginPath();
  for (const coin of coins) pinceau.lineTo(coin.x - gauche, coin.y - haut);
  pinceau.closePath();
  pinceau.clip();
  pinceau.drawImage(toile, gauche * rapport, haut * rapport, largeur * rapport, hauteur * rapport, 0, 0, largeur, hauteur);
  texture.refresh();
  // L’éclat tourne autour du milieu de ses coins.
  const image = scene.add.image(centreX, centreY, cle).setOrigin((centreX - gauche) / largeur, (centreY - haut) / hauteur);
  image.setScrollFactor(0).setDepth(17.9);
  const { x, y, angle } = boss.trait;
  let cote = 1;
  if ((centreX - x) * -Math.sin(angle) + (centreY - y) * Math.cos(angle) < 0) cote = -1;
  return {
    image, cle, x: centreX, y: centreY, cote,
    depart: 350 + Math.random() * 600, derive: (Math.random() - 0.5) * 300, tourne: (Math.random() - 0.5) * 2.4,
  };
}

function viderPiegesAratyr(boss) {
  // Retire les piliers qui tombaient, les blocs de la voûte et les failles : ils restent dans la cathédrale.
  for (const chute of boss.chutes) chute.image.destroy();
  for (const bloc of boss.blocs) {
    if (bloc.gravats) {
      bloc.gravats.destroy();
    } else {
      bloc.pierre.destroy();
      bloc.ombre.destroy();
    }
  }
  boss.chutes.length = 0;
  boss.blocs.length = 0;
  boss.failles.length = 0;
}

function plongerDansAbime(scene, boss) {
  // Derrière les éclats, la cathédrale disparaît et le disque de dalles la remplace, au même endroit.
  // Les deux personnages attendent au-dessus du disque, là où ils vont atterrir.
  const { width: largeur, height: hauteur } = scene.scale;
  const centreX = boss.arene.x;
  const centreY = boss.arene.y;
  detruireCathedrale(boss.arene);
  viderPiegesAratyr(boss);
  boss.arene = null;
  boss.abime = construireAbime(scene, centreX, centreY);
  boss.brume.length = 0;
  boss.nuit = 0;
  boss.eclairCouleur = ARATYR_VIOLET;
  boss.sprite.setVisible(false);
  boss.lameGeante.setVisible(false);
  boss.hud.setVisible(false);
  boss.x = centreX;
  boss.y = centreY + ARATYR_ATTERRISSAGE.aratyr - ARATYR_PIEDS;
  boss.sens = 1;
  // Pendant la chute, comme à son arrivée dans la partie, seule une silhouette représente le joueur.
  scene.joueur.setPosition(centreX, centreY + ARATYR_ATTERRISSAGE.joueur - CATHEDRALE_PIEDS);
  scene.chuteTemporelle = true;
  for (const partie of [scene.corpsJoueur, scene.epee, scene.bras, scene.secondBras]) partie.setVisible(false);
  // Le retour dans le temps ne doit pas le renvoyer dans la cathédrale.
  if (scene.historique) scene.historique.length = 0;
  boss.cadre = { x: centreX, y: centreY, zoom: 1, lenteur: 0 };
  boss.coupe = true;
  // La chute se joue à l’écran, sous les éclats : le vide défile vers le haut autour des deux personnages.
  const vide = scene.add.tileSprite(0, 0, largeur, hauteur, "sol-abime").setOrigin(0).setScrollFactor(0).setDepth(17.3).setTileScale(2);
  const lumiere = scene.add.graphics().setScrollFactor(0).setDepth(17.35).setBlendMode(Phaser.BlendModes.ADD);
  const joueur = scene.add.image(0, 0, "joueur-attente", 0).setScrollFactor(0).setDepth(17.6).setScale(hauteur / 270);
  const aratyr = scene.add.image(0, 0, "aratyr", ARATYR_GESTES.hurle[1]).setScrollFactor(0).setDepth(17.5).setScale(hauteur / 420).setFlipX(true);
  const disque = scene.add.image(largeur / 2, hauteur * 2, "aratyr-disque").setScrollFactor(0).setDepth(17.45);
  boss.chute = { vide, lumiere, joueur, aratyr, disque, traits: [], debris: [], reserveTraits: 0, reserveDebris: 0 };
  // La lumière de la faille passe désormais entre les éclats, devant le vide.
  boss.fente.setDepth(17.85);
}

function tomberDansAbime(scene, boss, t, delta) {
  // L’image brisée s’ouvre sur le vide, ses éclats tombent, et les deux personnages chutent parmi les ruines de la cathédrale.
  const D = ARATYR_DECHAINEMENT;
  if (passeInstant(t, delta, D.fente)) {
    briserEcran(scene, boss);
    plongerDansAbime(scene, boss);
  }
  const ecoule = t - D.fente;
  // Les deux moitiés de l’image s’écartent de part et d’autre de la taillade, puis chaque éclat tombe en tournant.
  const ouverture = 36 * adoucir(ecoule / 450);
  const traversX = -Math.sin(boss.trait.angle);
  const traversY = Math.cos(boss.trait.angle);
  for (const eclat of boss.eclatsEcran) {
    const chute = Math.max(0, ecoule - eclat.depart) / 1000;
    const x = eclat.x + eclat.cote * traversX * ouverture + eclat.derive * chute;
    const y = eclat.y + eclat.cote * traversY * ouverture + 1300 * chute * chute;
    eclat.image.setPosition(x, y).setRotation(eclat.tourne * chute);
    eclat.image.setScale(1 - 0.4 * Math.min(1, chute / 1.4)).setAlpha(1 - part(chute, 1, 1.6));
  }
  // Entre les deux moitiés, la faille laisse passer la lumière du chaos, puis s’éteint.
  dessinerFente(boss, 2 + ouverture, 1 - part(ecoule, 300, 800));
  faireChuter(scene, boss, ecoule, delta);
}

function lancerRuine(scene, chute) {
  // Ajoute sous l’écran un morceau de la cathédrale qui va monter. Un sur trois passe devant les personnages, plus vite.
  const { width: largeur, height: hauteur } = scene.scale;
  const [planche, image, taille] = ABIME_DEBRIS[Math.floor(Math.random() * ABIME_DEBRIS.length)];
  const devant = Math.random() < 0.33;
  const sprite = scene.add.image(Math.random() * largeur, hauteur + 160, planche, image).setScrollFactor(0);
  sprite.setScale(devant ? taille * 2 : taille).setDepth(devant ? 17.8 : 17.4).setRotation(Math.random() * 2 * Math.PI);
  chute.debris.push({ sprite, vitesse: (devant ? 1.6 : 0.6) + Math.random() * 0.6, tourne: (Math.random() - 0.5) * 0.004 });
}

function faireChuter(scene, boss, ecoule, delta) {
  // Le vide défile vers le haut, des traînées de lumière et des ruines montent : les deux personnages tombent.
  // À la fin, le disque de dalles monte du fond du vide à leur rencontre.
  const D = ARATYR_DECHAINEMENT;
  const chute = boss.chute;
  const { width: largeur, height: hauteur } = scene.scale;
  chute.vide.tilePositionY += delta * 0.3;
  chute.reserveTraits += delta / 14;
  while (chute.reserveTraits >= 1) {
    chute.reserveTraits--;
    chute.traits.push({
      x: Math.round(Math.random() * largeur), y: hauteur, longueur: 60 + Math.random() * 200,
      vitesse: 2 + Math.random() * 2.5, force: 0.2 + Math.random() * 0.4,
    });
  }
  chute.lumiere.clear();
  for (let i = chute.traits.length - 1; i >= 0; i--) {
    const trait = chute.traits[i];
    trait.y -= trait.vitesse * delta;
    if (trait.y + trait.longueur < 0) {
      chute.traits.splice(i, 1);
      continue;
    }
    chute.lumiere.fillStyle(0xb46cff, trait.force);
    chute.lumiere.fillRect(trait.x, Math.round(trait.y), 3, trait.longueur);
  }
  chute.reserveDebris += delta / 140;
  while (chute.reserveDebris >= 1) {
    chute.reserveDebris--;
    lancerRuine(scene, chute);
  }
  for (let i = chute.debris.length - 1; i >= 0; i--) {
    const debris = chute.debris[i];
    debris.sprite.y -= debris.vitesse * delta;
    debris.sprite.rotation += debris.tourne * delta;
    if (debris.sprite.y < -300) {
      debris.sprite.destroy();
      chute.debris.splice(i, 1);
    }
  }
  // Le joueur tourne sur lui-même. Aratyr tombe en hurlant, tourné vers lui.
  chute.joueur.setPosition(largeur * 0.36 + 20 * Math.sin(ecoule / 520), hauteur * 0.6 + 14 * Math.sin(ecoule / 310));
  chute.joueur.setRotation(0.5 * Math.sin(ecoule / 380) + ecoule / 900);
  chute.aratyr.setFrame(ARATYR_GESTES.hurle[1] + Math.floor(ecoule / 65) % 4);
  chute.aratyr.setPosition(largeur * 0.64 + 16 * Math.sin(ecoule / 600), hauteur * 0.42 + 10 * Math.sin(ecoule / 400));
  const approche = adoucir(part(ecoule, D.disque - D.fente, D.atterrit - D.fente));
  chute.disque.setPosition(largeur / 2, hauteur * (1.9 - approche)).setScale(0.6 + 1.2 * approche);
}

function retirerChute(scene, boss) {
  // Retire la chute jouée à l’écran et les éclats de l’image, avec leurs toiles.
  const chute = boss.chute;
  for (const objet of [chute.vide, chute.lumiere, chute.joueur, chute.aratyr, chute.disque]) objet.destroy();
  for (const debris of chute.debris) debris.sprite.destroy();
  boss.chute = null;
  for (const eclat of boss.eclatsEcran) {
    eclat.image.destroy();
    scene.textures.remove(eclat.cle);
  }
  boss.eclatsEcran.length = 0;
}

// ---------- Atterrissage sur le disque ----------

function secouerDisque(scene, boss, x, y, force) {
  // Un personnage s’écrase sur les dalles : la poussière jaillit, le chaos ondule et l’image tremble.
  scene.cameras.main.shake(300 + 400 * force, 0.008 + 0.017 * force);
  ondeAnubis(boss, x, y, 200 + 400 * force, 800, ARATYR_VIOLET, 0.42);
  for (const ecart of [-1, 0, 1]) jouerEffetAratyr(scene, x + ecart * 70 * force, y + 10, "aratyr-poussiere", 1.6);
  semerGrains(boss, x, y, Math.round(30 * force), { couleurs: ARATYR_POUSSIERE, force: 260, angle: -Math.PI / 2, ouverture: 2.8, gravite: 900, duree: 700, taille: 4 });
}

function atterrirSurDisque(scene, boss, t, delta) {
  // Ils tombent du haut de l’image sur le disque : Aratyr d’abord, un genou à terre, puis le joueur.
  const D = ARATYR_DECHAINEMENT;
  const abime = boss.abime;
  const joueur = scene.joueur;
  const piedsAratyr = abime.y + ARATYR_ATTERRISSAGE.aratyr;
  const piedsJoueur = joueur.y + CATHEDRALE_PIEDS;
  if (passeInstant(t, delta, D.atterrit)) {
    retirerChute(scene, boss);
    boss.sprite.setVisible(true);
    // Comme à son arrivée dans la partie, l’image du joueur tombe pieds en bas : son bas touchera ses pieds.
    boss.joueurChute = scene.add.image(joueur.x, piedsJoueur - 1000, "joueur-attente", 0).setOrigin(0.5, 1).setScale(2).setDepth(5);
    boss.cadre = { x: abime.x, y: abime.y - 60, zoom: 0.8, lenteur: 0 };
    boss.coupe = true;
  }
  // Aratyr tombe de plus en plus vite, en hurlant, puis frappe le disque.
  const descente = part(t, D.atterrit, D.pose);
  boss.y = piedsAratyr - ARATYR_PIEDS - 1100 * (1 - descente * descente);
  poserAratyr(boss, t < D.pose ? "hurle" : "plante");
  if (passeInstant(t, delta, D.pose)) secouerDisque(scene, boss, boss.x, piedsAratyr, 1);
  if (t > D.pose + 600) boss.cadre = { x: abime.x, y: (piedsAratyr + piedsJoueur) / 2 - 90, zoom: 0.9, lenteur: 600 };
  // Le joueur le suit de près.
  const sol = D.pose + 200;
  if (boss.joueurChute) {
    if (t < sol) {
      const p = part(t, D.atterrit + 150, sol);
      boss.joueurChute.setY(piedsJoueur + 4 - 1000 * (1 - p * p));
    }
    if (passeInstant(t, delta, sol)) {
      boss.joueurChute.setY(piedsJoueur + 4).setTexture("joueur-genou").setScale(2.4, 1.6);
      scene.tweens.add({ targets: boss.joueurChute, scaleX: 2, scaleY: 2, duration: 200, ease: "Back.easeOut" });
      secouerDisque(scene, boss, joueur.x, piedsJoueur, 0.3);
    }
    if (passeInstant(t, delta, sol + 450)) {
      // Il se relève : la silhouette laisse sa place au vrai corps, avec ses bras et son épée.
      boss.joueurChute.destroy();
      boss.joueurChute = null;
      scene.chuteTemporelle = false;
      for (const partie of [scene.corpsJoueur, scene.epee, scene.bras, scene.secondBras]) partie.setVisible(true);
    }
  }
}

function dessinerBarreChaosAratyr(boss) {
  // Dessine la barre de vie de sa deuxième phase : un panneau noir aux bords violets et une jauge de chaos qui ondule.
  const w = boss.hudLargeur;
  const fond = boss.hudFond;
  fond.clear();
  fond.fillStyle(0x0b0612, 0.92);
  fond.fillRect(-w / 2 - 14, -29, w + 28, 58);
  fond.lineStyle(2, 0x9a4dff, 1);
  fond.strokeRect(-w / 2 - 14, -29, w + 28, 58);
  // Des éclats de cristal remplacent les rivets de laiton.
  fond.fillStyle(0xe2b8ff, 1);
  for (const coteX of [-1, 1]) {
    for (const coteY of [-1, 1]) {
      fond.fillRect(coteX * (w / 2 + 9) - 2, coteY * 25 - 3, 4, 6);
    }
  }
  const dessin = boss.hudBarre;
  const h = 18;
  dessin.clear();
  dessin.fillStyle(0x07030c, 1);
  dessin.fillRect(-w / 2, -h / 2, w, h);
  const ratio = Math.max(0, boss.pv / boss.pvMax);
  const ratioAffiche = Math.max(ratio, Math.min(1, boss.pvAffiche / boss.pvMax));
  if (ratioAffiche > ratio) {
    dessin.fillStyle(0xe2b8ff, 1);
    dessin.fillRect(-w / 2 + 2, -h / 2 + 2, (w - 4) * ratioAffiche, h - 4);
  }
  if (ratio > 0) {
    const largeur = (w - 4) * ratio;
    dessin.fillStyle(0x6a24c8, 1);
    dessin.fillRect(-w / 2 + 2, -h / 2 + 2, largeur, h - 4);
    dessin.fillStyle(0xb46cff, 0.9);
    dessin.fillRect(-w / 2 + 2, -h / 2 + 2, largeur, 4);
    // Des reflets plus clairs glissent dans la jauge, comme le chaos qui bouillonne.
    dessin.fillStyle(0xd7b4ff, 0.5);
    for (let i = 0; i < 5; i++) {
      const avance = (boss.age * 0.05 + i * w / 5) % w;
      if (avance + 6 < largeur) dessin.fillRect(-w / 2 + 2 + avance, -h / 2 + 6 + (i % 2) * 4, 6, 2);
    }
  }
  dessin.lineStyle(1, 0x0b0612, 0.6);
  for (let i = 1; i < 4; i++) {
    const x = -w / 2 + (w * i) / 4;
    dessin.lineBetween(x, -h / 2 + 2, x, h / 2 - 2);
  }
  dessin.lineStyle(2, 0x9a4dff, 1);
  dessin.strokeRect(-w / 2, -h / 2, w, h);
}
