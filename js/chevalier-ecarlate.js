// Le Chevalier écarlate reprend de boss.js la barre de vie et la défaite. Ses bruitages sont dans sons.js.
// À chaque image, avancerChevalier lit boss.etat : arrivee, puis repos et attaque en alternance. À mi-vie, enrage.
// Une attaque a trois phases : l’annonce montre le danger, l’actif blesse, le retour laisse le joueur répliquer.
// Les distances sont en pixels, les durées en millisecondes et les angles en radians.
const CHEVALIER_PV = 2400;
const CHEVALIER_DUREES = {
  estocade: { annonce: 640, actif: 170, retour: 460 },
  taillade: { annonce: 560, actif: 150, retour: 450 },
  lames: { annonce: 620, actif: 160, retour: 420 },
  chute: { annonce: 1250, actif: 170, retour: 800 },
  cyclone: { annonce: 600, actif: 3000, retour: 1100 },
  titan: { annonce: 1300, actif: 8000, retour: 1400 },
  jugement: { annonce: 900, actif: 6000, retour: 2600 },
};
const CHEVALIER_DEGATS = { estocade: 22, taillade: 16, lames: 14, chute: 26, onde: 14, cyclone: 12, titan: 26, epee: 20, jugement: 55 };
// Ligne de chaque geste dans la planche. Une ligne contient huit images.
const CHEVALIER_GESTES = {
  repos: 0, marche: 1, estocade: 2, visee: 3, descend: 4, monte: 5, balaye: 6,
  chute: 7, cyclone: 8, jugement: 9, rage: 10, defaite: 11, souffle: 12,
};
// L’estocade blesse plus loin que la course du boss, car sa lame le précède.
const ESTOCADE_COURSE = 480;
const ESTOCADE_PORTEE = 690;
const ESTOCADE_DEMI_LARGEUR = 38;
const TAILLADE_PORTEE = 205;
const TAILLADE_DEMI_ANGLE = 1.1;
const TAILLADE_PAS = 80;
const LAMES_ECART = 0.36;
const CHUTE_RAYON = 105;
const CHUTE_HAUTEUR = 760;
// Le point de chute reste visible une fois le portail du menu refermé.
const ARRIVEE_ATTENTE = 1300;
const ONDE_PORTEE = 340;
const CYCLONE_RAYON = 190;
const ARENE_RAYON = 520;
const TITAN_DEMI_LARGEUR = 30;
// La lame géante tourne de 1,25 radian par seconde. Plus loin que 190 pixels, marcher ne suffit plus pour la fuir.
const TITAN_ROTATION = 0.00125;
const TITAN_ALLER = 4700;
const TITAN_ARRET = 700;
const EPEE_DELAI = 800;
const EPEE_RAYON = 64;
const JUGEMENT_PLUIE = 4200;
const ABRI_RAYON = 84;

function demarrerChevalier(scene) {
  // Met la vague de la démo de côté et prépare le chevalier au-dessus de son point de chute.
  if (scene.chevalierDemo && scene.vague) {
    for (const ennemi of scene.ennemis) scene.vague.restants.push(ennemi.espece);
  }
  retirerEnnemisSansXp(scene);
  scene.prochainSpawnEnnemi = Infinity;
  const x = scene.joueur.x + Math.min(245, Math.max(150, scene.scale.width / 4));
  const y = scene.joueur.y;
  const boss = scene.add.rectangle(x, y, 104, 196).setVisible(false);
  scene.boss = boss;
  boss.estBoss = true;
  boss.chevalier = true;
  boss.solide = true;
  boss.pvMax = vieBoss(scene, CHEVALIER_PV);
  boss.pv = boss.pvMax;
  boss.pvAffiche = boss.pvMax;
  boss.prochainSonImpact = 0;
  boss.prochaineSecousse = 0;
  boss.prochaineBraise = 0;
  boss.frappeTemps = 0;
  boss.enrageTemps = 0;
  boss.hauteurSaut = 0;
  boss.distanceMarche = 0;
  boss.age = 0;
  boss.ondes = [];
  boss.epees = [];
  boss.attaque = null;
  boss.phase2 = false;
  boss.jugementLance = false;
  boss.etat = "arrivee";
  // Le voile, l’arène et l’ombre passent sous le joueur.
  boss.ombre = scene.add.graphics().setDepth(-1);
  boss.dessin = scene.add.graphics().setDepth(1);
  // Le centre du corps est à 159 pixels du haut de la case, qui en mesure 240.
  boss.sprite = scene.add.image(x, y, "chevalier-ecarlate", 0).setOrigin(0.5, 159 / 240);
  boss.sprite.setScale(2).setDepth(1.5).setFlipX(true).setVisible(false);
  // La lame géante prend la place du poing du Colosse : boss.js sait déjà la masquer et la détruire.
  boss.poing = scene.add.image(x, y, "lame-titanesque", 0).setOrigin(0, 0.5).setScale(2).setDepth(1.4).setVisible(false);
  if (!scene.anims.exists("entaille-ecarlate")) {
    scene.anims.create({
      key: "entaille-ecarlate",
      frames: scene.anims.generateFrameNumbers("entaille-ecarlate", { start: 0, end: 4 }),
      duration: 230,
    });
  }
  creerHudBoss(scene, boss);
  scene.sonChevalier?.("annonce");
}

function poserChevalier(boss, geste, image) {
  // Affiche une des huit images du geste demandé.
  boss.sprite.setFrame(CHEVALIER_GESTES[geste] * 8 + Math.min(7, Math.floor(image)));
}

function poserLameVisee(boss, angle) {
  // Choisit parmi huit inclinaisons de la lame, de 80 degrés vers le haut à 80 degrés vers le bas.
  const inclinaison = Math.asin(Math.sin(angle)) * 180 / Math.PI;
  const image = Math.round((inclinaison + 80) * 7 / 160);
  boss.sprite.flipX = Math.cos(angle) < 0;
  poserChevalier(boss, "visee", Math.max(0, image));
}

function orienterChevalier(boss, joueur) {
  // Tourne le boss et son attaque vers la position actuelle du joueur.
  boss.attaque.angle = Math.atan2(joueur.y - boss.y, joueur.x - boss.x);
  boss.sprite.flipX = joueur.x < boss.x;
}

function blesserParChevalier(scene, boss, degats, temps) {
  // Respecte le court répit accordé au joueur après chaque blessure.
  if (temps < scene.joueur.prochainDegat) return false;
  infligerDegatsJoueur(scene.joueur, degatsBoss(scene, degats), boss.x, boss.y, temps, scene);
  return true;
}

function joueurDansCouloir(joueur, x, y, angle, longueur, demiLargeur) {
  // Mesure l’avance du joueur le long de la lame, puis son écart sur le côté.
  const dx = joueur.x - x;
  const dy = joueur.y - y;
  const avance = dx * Math.cos(angle) + dy * Math.sin(angle);
  const ecart = Math.abs(dy * Math.cos(angle) - dx * Math.sin(angle));
  return avance >= 0 && avance <= longueur && ecart <= demiLargeur;
}

function joueurDansEntaille(joueur, boss, angle) {
  // Vérifie la distance, puis l’écart d’angle ramené entre -180 et 180 degrés.
  const dx = joueur.x - boss.x;
  const dy = joueur.y - boss.y;
  if (Math.hypot(dx, dy) > TAILLADE_PORTEE) return false;
  const ecart = Math.atan2(dy, dx) - angle;
  return Math.abs(Math.atan2(Math.sin(ecart), Math.cos(ecart))) <= TAILLADE_DEMI_ANGLE;
}

function dessinerCouloir(dessin, x, y, angle, longueur, demiLargeur, progression) {
  // Remplit la bande dangereuse, de plus en plus visible à l’approche du coup.
  const finX = x + Math.cos(angle) * longueur;
  const finY = y + Math.sin(angle) * longueur;
  dessin.lineStyle(2 * demiLargeur, 0xe8102c, 0.28 + 0.25 * progression);
  dessin.lineBetween(x, y, finX, finY);
  dessin.lineStyle(2 + 5 * progression, 0xffa08c, 0.95);
  dessin.lineBetween(x, y, finX, finY);
}

function laisserFantome(scene, boss) {
  // Laisse derrière le boss une copie de son dessin qui s’efface.
  const sprite = boss.sprite;
  const fantome = scene.add.image(sprite.x, sprite.y, sprite.texture.key, sprite.frame.name);
  fantome.setOrigin(sprite.originX, sprite.originY).setScale(2).setFlipX(sprite.flipX).setAlpha(0.5).setDepth(1.4);
  dissiperEffet(scene, fantome, 260);
}

function rejoindreJoueur(scene, boss) {
  // Avant une grande attaque, ramène le boss près du joueur pour que l’arène entoure les deux.
  const joueur = scene.joueur;
  const dx = boss.x - joueur.x;
  const dy = boss.y - joueur.y;
  const distance = Math.hypot(dx, dy);
  boss.solide = true;
  boss.hauteurSaut = 0;
  if (distance <= 300) return;
  laisserFantome(scene, boss);
  boss.x = joueur.x + dx * 300 / distance;
  boss.y = joueur.y + dy * 300 / distance;
}

function preparerCoupChevalier(scene, boss, type) {
  // Commence l’annonce du coup demandé. « reste » compte les coups à enchaîner ensuite.
  const joueur = scene.joueur;
  let reste = 0;
  if (type === "taillade") reste = 2;
  if (boss.phase2 && (type === "estocade" || type === "lames" || type === "chute")) reste = 1;
  boss.etat = "attaque";
  boss.dernierCoup = type;
  boss.attaque = { type, phase: "annonce", temps: 0, reste, enchaine: false, angle: 0, x: joueur.x, y: joueur.y };
  orienterChevalier(boss, joueur);
  scene.sonChevalier?.("annonce");
}

function choisirCoupChevalier(boss, distance, hasard = Math.random) {
  // Retire les coups hors de portée et le dernier coup joué avant de tirer au sort.
  const coups = ["estocade", "lames", "chute"];
  if (distance <= 330) coups.push("taillade", "cyclone");
  const disponibles = coups.filter((coup) => coup !== boss.dernierCoup);
  return disponibles[Math.floor(hasard() * disponibles.length)];
}

function dureeCoupChevalier(boss) {
  // Un coup enchaîné se prépare plus vite. En phase 2, tous les coups ordinaires accélèrent.
  const { type, phase, reste, enchaine } = boss.attaque;
  let duree = CHEVALIER_DUREES[type][phase];
  if (phase === "actif" || type === "titan" || type === "jugement") return duree;
  if (phase === "retour" && reste > 0) return 130;
  if (phase === "annonce" && enchaine) duree *= 0.8;
  if (boss.phase2) duree *= 0.8;
  return duree;
}

function avancerCoupChevalier(scene, boss, delta, temps) {
  // Fait passer l’attaque d’une phase à la suivante, puis joue le coup en cours.
  const attaque = boss.attaque;
  const duree = dureeCoupChevalier(boss);
  attaque.temps += delta;
  let debut = false;
  if (attaque.temps >= duree) {
    attaque.temps -= duree;
    debut = true;
    if (attaque.phase === "annonce") {
      attaque.phase = "actif";
    } else if (attaque.phase === "actif") {
      attaque.phase = "retour";
    } else if (attaque.reste > 0) {
      attaque.phase = "annonce";
      attaque.reste--;
      attaque.enchaine = true;
      orienterChevalier(boss, scene.joueur);
      scene.sonChevalier?.("annonce");
    } else {
      boss.attaque = null;
      boss.etat = "repos";
      boss.reposTemps = 0;
      return false;
    }
  }
  const progression = Math.min(1, attaque.temps / dureeCoupChevalier(boss));
  if (attaque.type === "estocade") return avancerEstocade(scene, boss, progression, debut, temps);
  if (attaque.type === "taillade") return avancerTaillade(scene, boss, progression, debut, delta, temps);
  if (attaque.type === "lames") return avancerLames(scene, boss, progression, debut);
  if (attaque.type === "chute") return avancerChute(scene, boss, progression, debut, temps);
  if (attaque.type === "cyclone") return avancerCyclone(scene, boss, progression, debut, delta, temps);
  if (attaque.type === "titan") return avancerTitan(scene, boss, progression, debut, temps);
  return avancerJugement(scene, boss, progression, debut, delta, temps);
}

function avancerEstocade(scene, boss, progression, debut, temps) {
  // Verrouille une ligne droite, puis la traverse d’un trait, lame en avant.
  const { attaque, dessin } = boss;
  if (attaque.phase === "annonce") {
    if (progression < 0.45) orienterChevalier(boss, scene.joueur);
    dessinerCouloir(dessin, boss.x, boss.y, attaque.angle, ESTOCADE_PORTEE, ESTOCADE_DEMI_LARGEUR, progression);
    poserChevalier(boss, "estocade", progression * 8);
    return false;
  }
  poserLameVisee(boss, attaque.angle);
  if (attaque.phase === "actif") {
    let touche = false;
    if (debut) {
      attaque.departX = boss.x;
      attaque.departY = boss.y;
      attaque.fantomes = 0;
      boss.solide = false;
      scene.sonChevalier?.("estocade");
      if (joueurDansCouloir(scene.joueur, boss.x, boss.y, attaque.angle, ESTOCADE_PORTEE, ESTOCADE_DEMI_LARGEUR)) {
        touche = blesserParChevalier(scene, boss, CHEVALIER_DEGATS.estocade, temps);
      }
    }
    boss.x = attaque.departX + Math.cos(attaque.angle) * ESTOCADE_COURSE * progression;
    boss.y = attaque.departY + Math.sin(attaque.angle) * ESTOCADE_COURSE * progression;
    if (progression * 5 >= attaque.fantomes) {
      attaque.fantomes++;
      laisserFantome(scene, boss);
    }
    dessin.lineStyle(26, 0xff2d3f, 0.55);
    dessin.lineBetween(attaque.departX, attaque.departY, boss.x, boss.y);
    dessin.lineStyle(8, 0xfff2e0, 0.9);
    dessin.lineBetween(attaque.departX, attaque.departY, boss.x, boss.y);
    return touche;
  }
  if (debut) {
    boss.x = attaque.departX + Math.cos(attaque.angle) * ESTOCADE_COURSE;
    boss.y = attaque.departY + Math.sin(attaque.angle) * ESTOCADE_COURSE;
    boss.solide = true;
    ecarterJoueurDuBoss(scene, boss);
  }
  return false;
}

function montrerEntaille(scene, boss, remonte) {
  // Joue le trait rouge dans la zone touchée. La deuxième taillade le parcourt de bas en haut.
  const angle = boss.attaque.angle;
  const entaille = scene.add.sprite(boss.x, boss.y, "entaille-ecarlate", 0).setOrigin(0, 0.5).setDepth(3);
  // Dans la planche, l’arc mesure 116 pixels de rayon.
  entaille.setScale(TAILLADE_PORTEE / 116).setRotation(angle).setFlipY(remonte !== (Math.cos(angle) < 0));
  entaille.once("animationcomplete", () => {
    // Retire l’image dès que le trait est refermé.
    entaille.destroy();
  });
  entaille.play("entaille-ecarlate");
}

function avancerTaillade(scene, boss, progression, debut, delta, temps) {
  // Enchaîne trois taillades. Il avance d’un pas à chacune, donc reculer une seule fois ne suffit pas.
  const { attaque, dessin } = boss;
  const geste = ["balaye", "monte", "descend"][attaque.reste];
  if (attaque.phase === "annonce") {
    if (progression < 0.45) orienterChevalier(boss, scene.joueur);
    const debutArc = attaque.angle - TAILLADE_DEMI_ANGLE;
    const finArc = attaque.angle + TAILLADE_DEMI_ANGLE;
    dessin.fillStyle(0xe8102c, 0.28 + 0.25 * progression);
    dessin.slice(boss.x, boss.y, TAILLADE_PORTEE, debutArc, finArc);
    dessin.fillPath();
    dessin.lineStyle(3, 0xffa08c, 0.95);
    dessin.slice(boss.x, boss.y, TAILLADE_PORTEE, debutArc, finArc);
    dessin.strokePath();
    poserChevalier(boss, geste, progression * 4);
    return false;
  }
  if (attaque.phase === "retour") {
    poserChevalier(boss, geste, 7);
    return false;
  }
  let touche = false;
  if (debut) {
    montrerEntaille(scene, boss, attaque.reste === 1);
    // Il reste deux coups, puis un, puis zéro : les sons portent les numéros 1, 2 et 3.
    scene.sonChevalier?.("taillade-" + (3 - attaque.reste));
    if (joueurDansEntaille(scene.joueur, boss, attaque.angle)) {
      touche = blesserParChevalier(scene, boss, CHEVALIER_DEGATS.taillade, temps);
    }
  }
  const pas = TAILLADE_PAS * delta / CHEVALIER_DUREES.taillade.actif;
  deplacerCarre(boss, Math.cos(attaque.angle) * pas, Math.sin(attaque.angle) * pas, [scene.joueur]);
  poserChevalier(boss, geste, 4 + progression * 3);
  return touche;
}

function anglesLames(attaque) {
  // La deuxième salve vise entre les trajectoires de la première.
  const angles = [];
  const decalage = attaque.enchaine ? LAMES_ECART / 2 : 0;
  for (let i = -2; i <= 2; i++) {
    angles.push(attaque.angle + decalage + i * LAMES_ECART);
  }
  return angles;
}

function tirerLames(scene, boss) {
  // Lance cinq croissants. Les projectiles du jeu gèrent ensuite leur trajet et leur choc.
  for (const angle of anglesLames(boss.attaque)) {
    const x = boss.x + Math.cos(angle) * 60;
    const y = boss.y + Math.sin(angle) * 60;
    const lame = scene.add.image(x, y, "croissant-ecarlate", 0).setOrigin(0.68, 0.5).setScale(2).setDepth(3);
    lame.setRotation(angle);
    lame.vx = Math.cos(angle) * 430;
    lame.vy = Math.sin(angle) * 430;
    lame.degats = degatsBoss(scene, CHEVALIER_DEGATS.lames);
    lame.portee = 900;
    lame.distanceParcourue = 0;
    // Même règle que les boules de vapeur : seul le centre du dessin blesse.
    lame.vapeurBoss = true;
    lame.premiereImage = 0;
    lame.rayonNoyau = 26;
    scene.projectiles.push(lame);
  }
}

function avancerLames(scene, boss, progression, debut) {
  // Montre les cinq trajectoires, puis lance les croissants d’un grand coup horizontal.
  const { attaque, dessin } = boss;
  if (attaque.phase === "annonce") {
    if (progression < 0.7) orienterChevalier(boss, scene.joueur);
    for (const angle of anglesLames(attaque)) {
      const x = boss.x + Math.cos(angle) * 60;
      const y = boss.y + Math.sin(angle) * 60;
      dessinerCouloir(dessin, x, y, angle, 560 * progression, 14, progression);
    }
    poserChevalier(boss, "balaye", progression * 4);
  } else if (attaque.phase === "actif") {
    if (debut) {
      tirerLames(scene, boss);
      scene.sonChevalier?.("lames");
    }
    poserChevalier(boss, "balaye", 4 + progression * 3);
  } else {
    poserChevalier(boss, "balaye", 7);
  }
  return false;
}

function avancerChute(scene, boss, progression, debut, temps) {
  // Bondit hors de l’écran, marque sa cible au sol, puis s’abat dessus et libère une onde de choc.
  const { attaque, dessin } = boss;
  if (attaque.phase === "annonce") {
    if (progression < 0.2) {
      poserChevalier(boss, "chute", progression * 10);
      return false;
    }
    if (boss.solide) {
      boss.solide = false;
      scene.sonChevalier?.("bond");
      souffleBoss(scene, boss.x, boss.y + 90, 24, 0xf0c27a, 0, -20, 420);
    }
    const montee = Math.min(1, (progression - 0.2) / 0.25);
    boss.hauteurSaut = CHUTE_HAUTEUR * montee * montee;
    poserChevalier(boss, "chute", 2 + montee * 1.9);
    // Le cercle suit le joueur, puis se fige avant la fin de l’annonce pour laisser le temps de sortir.
    if (progression < 0.6) {
      attaque.x = scene.joueur.x;
      attaque.y = scene.joueur.y;
    }
    if (montee === 1) {
      boss.x = attaque.x;
      boss.y = attaque.y;
    }
    dessinerCercleDanger(dessin, attaque.x, attaque.y, CHUTE_RAYON, progression, false);
    return false;
  }
  if (attaque.phase === "actif") {
    boss.hauteurSaut = CHUTE_HAUTEUR * (1 - progression * progression);
    poserChevalier(boss, "chute", 4 + progression * 2);
    dessinerCercleDanger(dessin, attaque.x, attaque.y, CHUTE_RAYON, 1, true);
    return false;
  }
  let touche = false;
  if (debut) {
    boss.x = attaque.x;
    boss.y = attaque.y;
    boss.hauteurSaut = 0;
    boss.solide = true;
    if (joueurDansCercle(scene.joueur, attaque.x, attaque.y, CHUTE_RAYON)) {
      touche = blesserParChevalier(scene, boss, CHEVALIER_DEGATS.chute, temps);
    }
    ecarterJoueurDuBoss(scene, boss);
    boss.ondes.push({ x: boss.x, y: boss.y, rayon: CHUTE_RAYON, touche });
    marquerImpactChevalier(scene, boss);
  }
  // La lame reste plantée un instant avant qu’il reprenne son souffle.
  if (progression < 0.5) {
    poserChevalier(boss, "chute", 6 + progression * 4);
  } else {
    poserChevalier(boss, "souffle", boss.age / 130 % 8);
  }
  return touche;
}

function marquerImpactChevalier(scene, boss) {
  // Accompagne une chute de poussière, d’un choc sonore et d’une secousse.
  scene.cameras.main.shake(300, 0.017);
  scene.sonChevalier?.("impact");
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    souffleBoss(scene, boss.x + Math.cos(angle) * 50, boss.y + 80 + Math.sin(angle) * 20,
      18, i % 2 ? 0xf0c27a : 0xff6a5a, Math.cos(angle) * 120, Math.sin(angle) * 50 - 20, 420);
  }
}

function avancerOndes(scene, boss, delta, temps) {
  // Agrandit les ondes de choc. Elles passent sous un joueur en plein dash.
  let touche = false;
  for (let i = boss.ondes.length - 1; i >= 0; i--) {
    const onde = boss.ondes[i];
    onde.rayon += 300 * delta / 1000;
    if (onde.rayon > ONDE_PORTEE) {
      boss.ondes.splice(i, 1);
      continue;
    }
    const opacite = 1 - onde.rayon / ONDE_PORTEE;
    boss.dessin.lineStyle(26, 0xff2d3f, 0.25 + 0.5 * opacite);
    boss.dessin.strokeCircle(onde.x, onde.y, onde.rayon);
    boss.dessin.lineStyle(6, 0xfff2e0, 0.4 + 0.6 * opacite);
    boss.dessin.strokeCircle(onde.x, onde.y, onde.rayon + 8);
    const distance = Math.hypot(scene.joueur.x - onde.x, scene.joueur.y - onde.y);
    if (!onde.touche && !(scene.dashRestant > 0) && Math.abs(distance - onde.rayon) <= 20) {
      onde.touche = blesserParChevalier(scene, boss, CHEVALIER_DEGATS.onde, temps);
      touche = onde.touche || touche;
    }
  }
  return touche;
}

function avancerCyclone(scene, boss, progression, debut, delta, temps) {
  // Tournoie trois secondes en poursuivant le joueur, puis reste étourdi.
  const { attaque, dessin } = boss;
  const joueur = scene.joueur;
  if (attaque.phase === "annonce") {
    dessinerCercleDanger(dessin, boss.x, boss.y, CYCLONE_RAYON, progression, false);
    poserChevalier(boss, "balaye", progression * 4);
    return false;
  }
  if (attaque.phase === "retour") {
    if (debut) {
      boss.solide = true;
      ecarterJoueurDuBoss(scene, boss);
    }
    poserChevalier(boss, "souffle", boss.age / 130 % 8);
    return false;
  }
  if (debut) {
    boss.solide = false;
    attaque.prochainSouffle = 0;
  }
  if (attaque.temps >= attaque.prochainSouffle) {
    attaque.prochainSouffle += 320;
    scene.sonChevalier?.("cyclone");
  }
  // Il reste plus lent que la marche du joueur, qui avance à 240 pixels par seconde.
  let vitesse = boss.phase2 ? 215 : 190;
  if (scene.competences?.Chronos) vitesse /= 2;
  const dx = joueur.x - boss.x;
  const dy = joueur.y - boss.y;
  const distance = Math.hypot(dx, dy);
  if (distance > 20) {
    boss.x += dx / distance * vitesse * delta / 1000;
    boss.y += dy / distance * vitesse * delta / 1000;
  }
  dessin.fillStyle(0xe8102c, 0.26);
  dessin.fillCircle(boss.x, boss.y, CYCLONE_RAYON);
  dessin.lineStyle(3, 0xffa08c, 0.9);
  dessin.strokeCircle(boss.x, boss.y, CYCLONE_RAYON);
  boss.sprite.flipX = false;
  poserChevalier(boss, "cyclone", attaque.temps / 40 % 8);
  if (!joueurDansCercle(joueur, boss.x, boss.y, CYCLONE_RAYON)) return false;
  return blesserParChevalier(scene, boss, CHEVALIER_DEGATS.cyclone, temps);
}

function retenirDansArene(scene, boss, opacite) {
  // Dessine le cercle d’énergie et y garde le joueur pour l’empêcher de fuir une grande attaque.
  const joueur = scene.joueur;
  const dx = joueur.x - boss.x;
  const dy = joueur.y - boss.y;
  const distance = Math.hypot(dx, dy);
  if (distance > ARENE_RAYON) {
    joueur.x = boss.x + dx * ARENE_RAYON / distance;
    joueur.y = boss.y + dy * ARENE_RAYON / distance;
  }
  // Le mur passe à la hauteur des bras du joueur, donc un peu plus loin que son centre.
  const rayon = ARENE_RAYON + 26 + 2 * Math.sin(boss.age / 60);
  boss.ombre.lineStyle(16, 0xb01024, 0.45 * opacite);
  boss.ombre.strokeCircle(boss.x, boss.y, rayon);
  boss.ombre.lineStyle(4, 0xff8a7a, opacite);
  boss.ombre.strokeCircle(boss.x, boss.y, rayon);
}

function angleTitan(attaque) {
  // La lame fait presque un tour, s’arrête, puis repart dans l’autre sens.
  let course = attaque.temps;
  if (attaque.phase === "annonce") course = 0;
  if (course > TITAN_ALLER + TITAN_ARRET) {
    course = 2 * TITAN_ALLER + TITAN_ARRET - course;
  } else if (course > TITAN_ALLER) {
    course = TITAN_ALLER;
  }
  return attaque.angle + attaque.sens * TITAN_ROTATION * course;
}

function avancerTitan(scene, boss, progression, debut, temps) {
  // Allonge sa lame jusqu’au bord de l’arène et balaie tout autour de lui.
  const { attaque, dessin } = boss;
  if (attaque.phase === "retour") {
    poserChevalier(boss, "souffle", boss.age / 130 % 8);
    return false;
  }
  if (!attaque.sens) {
    // Part loin du joueur : il lui reste près de deux secondes pour lire le sens de rotation.
    attaque.sens = Math.random() < 0.5 ? -1 : 1;
    attaque.angle -= attaque.sens * 2.2;
  }
  const annonce = attaque.phase === "annonce";
  retenirDansArene(scene, boss, annonce ? progression : 1);
  const angle = angleTitan(attaque);
  const y = boss.y - 30;
  poserLameVisee(boss, angle);

  // Les traits fins ouvrent la marche du côté où la lame va passer.
  let sens = attaque.sens;
  if (attaque.phase === "actif" && attaque.temps > TITAN_ALLER) sens = -sens;
  for (let i = 1; i <= 4; i++) {
    const trait = angle + sens * 0.12 * i;
    dessin.lineStyle(5, 0xffa08c, 0.75 - 0.16 * i);
    dessin.lineBetween(boss.x, y, boss.x + Math.cos(trait) * ARENE_RAYON, y + Math.sin(trait) * ARENE_RAYON);
  }
  if (annonce) {
    dessinerCouloir(dessin, boss.x, y, angle, ARENE_RAYON, TITAN_DEMI_LARGEUR, progression);
    return false;
  }
  if (debut) {
    scene.cameras.main.shake(260, 0.012);
    scene.sonChevalier?.("titan");
    attaque.prochainSouffle = 600;
  }
  if (attaque.temps >= attaque.prochainSouffle) {
    attaque.prochainSouffle += 600;
    scene.sonChevalier?.("titan-tour");
  }
  boss.poing.setVisible(true).setPosition(boss.x, y).setRotation(angle);
  boss.poing.setFrame(Math.floor(attaque.temps / 60) % 4);
  if (!joueurDansCouloir(scene.joueur, boss.x, y, angle, ARENE_RAYON, TITAN_DEMI_LARGEUR)) return false;
  const touche = blesserParChevalier(scene, boss, CHEVALIER_DEGATS.titan, temps);
  // Un joueur rattrapé a une seconde pour traverser la lame sans être touché à nouveau.
  if (touche) scene.joueur.prochainDegat = temps + 1000;
  return touche;
}

function ajouterEpeeCeleste(scene, boss, x, y) {
  // Crée une épée encore invisible et retient le point du sol qu’elle va frapper.
  const epee = scene.add.image(x, y, "epee-celeste").setOrigin(0.5, 0.94).setScale(1.5).setVisible(false);
  // Une épée plantée derrière le joueur ne doit pas le cacher.
  epee.setDepth(y < scene.joueur.y ? -0.5 : 3);
  epee.solY = y;
  epee.temps = 0;
  boss.epees.push(epee);
}

function pleuvoirEpees(scene, boss, delta, temps) {
  // Une salve vise le joueur et entoure sa position. Chaque épée blesse seulement à son impact.
  const attaque = boss.attaque;
  const joueur = scene.joueur;
  if (attaque.temps >= attaque.prochaineSalve && attaque.temps < JUGEMENT_PLUIE - EPEE_DELAI) {
    attaque.prochaineSalve += 560;
    ajouterEpeeCeleste(scene, boss, joueur.x, joueur.y);
    const depart = Math.random() * Math.PI * 2;
    for (let i = 0; i < 6; i++) {
      const angle = depart + i * Math.PI / 3;
      const distance = 150 + Math.random() * 190;
      ajouterEpeeCeleste(scene, boss, joueur.x + Math.cos(angle) * distance, joueur.y + Math.sin(angle) * distance);
    }
  }
  let touche = false;
  let plantees = 0;
  for (let i = boss.epees.length - 1; i >= 0; i--) {
    const epee = boss.epees[i];
    epee.temps += delta;
    const impact = epee.temps >= EPEE_DELAI;
    dessinerCercleDanger(boss.dessin, epee.x, epee.solY, EPEE_RAYON, epee.temps / EPEE_DELAI, impact);
    // Elle tombe pendant les 200 dernières millisecondes de l’annonce.
    const chute = Math.min(1, (epee.temps - EPEE_DELAI + 200) / 200);
    epee.setVisible(chute > 0);
    epee.y = epee.solY - 700 * (1 - chute);
    if (!impact) continue;
    boss.epees.splice(i, 1);
    dissiperEffet(scene, epee, 320);
    plantees++;
    if (joueurDansCercle(joueur, epee.x, epee.solY, EPEE_RAYON)) {
      touche = blesserParChevalier(scene, boss, CHEVALIER_DEGATS.epee, temps) || touche;
    }
  }
  // Les épées d’une salve se plantent ensemble et partagent un seul bruitage.
  if (plantees > 0) scene.sonChevalier?.("epees");
  return touche;
}

function choisirAbri(joueur, boss) {
  // Place le cercle sûr à 260 pixels du joueur, du côté du boss pour rester dans l’arène.
  const versBoss = Math.atan2(boss.y - joueur.y, boss.x - joueur.x);
  const ecart = 0.6 + Math.random() * 0.3;
  const angle = versBoss + (Math.random() < 0.5 ? -ecart : ecart);
  return { x: joueur.x + Math.cos(angle) * 260, y: joueur.y + Math.sin(angle) * 260 };
}

function assombrirScene(scene, boss, opacite) {
  // Couvre toute la vue, avec une marge car la caméra se déplace juste après ce dessin.
  const vue = scene.cameras.main;
  boss.ombre.fillStyle(0x12030a, 0.68 * opacite);
  boss.ombre.fillRect(vue.scrollX - 200, vue.scrollY - 200, vue.width + 400, vue.height + 400);
}

function avancerJugement(scene, boss, progression, debut, delta, temps) {
  // Plonge l’arène dans le noir, fait pleuvoir des épées, puis fait tout exploser sauf un cercle.
  const { attaque, dessin } = boss;
  if (attaque.phase === "annonce") {
    assombrirScene(scene, boss, progression);
    retenirDansArene(scene, boss, progression);
    poserChevalier(boss, "jugement", progression * 6);
    return false;
  }
  if (attaque.phase === "retour") {
    if (progression < 0.2) assombrirScene(scene, boss, 1 - progression * 5);
    poserChevalier(boss, "souffle", boss.age / 130 % 8);
    if (debut) return exploserJugement(scene, boss, temps);
    return false;
  }
  if (debut) {
    attaque.prochaineSalve = 0;
    attaque.abri = null;
  }
  assombrirScene(scene, boss, 1);
  retenirDansArene(scene, boss, 1);
  poserChevalier(boss, "jugement", 6 + boss.age / 160 % 2);
  const touche = pleuvoirEpees(scene, boss, delta, temps);
  if (attaque.temps < JUGEMENT_PLUIE) return touche;
  if (!attaque.abri) {
    attaque.abri = choisirAbri(scene.joueur, boss);
    scene.sonChevalier?.("charge");
  }
  // Toute l’arène rougit. Seul le cercle clair reste sûr.
  const { x, y } = attaque.abri;
  const charge = (attaque.temps - JUGEMENT_PLUIE) / (CHEVALIER_DUREES.jugement.actif - JUGEMENT_PLUIE);
  boss.ombre.fillStyle(0xff2d3f, 0.15 + 0.45 * charge);
  boss.ombre.fillCircle(boss.x, boss.y, ARENE_RAYON + 26);
  boss.ombre.fillStyle(0xbdfff0, 0.85);
  boss.ombre.fillCircle(x, y, ABRI_RAYON);
  dessin.lineStyle(5, 0x3fe0c5, 1);
  dessin.strokeCircle(x, y, ABRI_RAYON);
  dessin.lineStyle(3, 0x3fe0c5, 0.9);
  dessin.strokeCircle(x, y, ABRI_RAYON * (2.6 - 1.6 * charge));
  return touche;
}

function exploserJugement(scene, boss, temps) {
  // Blesse lourdement le joueur s’il n’a pas rejoint le cercle sûr.
  const { x, y } = boss.attaque.abri;
  scene.cameras.main.shake(620, 0.028);
  scene.cameras.main.flash(320, 255, 90, 70);
  scene.sonChevalier?.("explosion");
  for (let i = 0; i < 3; i++) animerCercle(scene, boss.x, boss.y, 60 + i * 90, ARENE_RAYON, 0xff8a7a);
  if (joueurDansCercle(scene.joueur, x, y, ABRI_RAYON)) return false;
  return blesserParChevalier(scene, boss, CHEVALIER_DEGATS.jugement, temps);
}

function avancerArriveeChevalier(scene, boss, delta) {
  // Annonce le point de chute, fait tomber le chevalier, puis le redresse dans un cri.
  boss.hud.setVisible(true).setAlpha(Math.min(1, boss.age / 2000));
  if (boss.age < ARRIVEE_ATTENTE) {
    dessinerCercleDanger(boss.dessin, boss.x, boss.y, CHUTE_RAYON, boss.age / ARRIVEE_ATTENTE, false);
    return;
  }
  boss.sprite.setVisible(true);
  const temps = boss.age - ARRIVEE_ATTENTE;
  if (temps < 200) {
    const chute = temps / 200;
    boss.hauteurSaut = CHUTE_HAUTEUR * (1 - chute * chute);
    poserChevalier(boss, "chute", 4 + chute * 2);
    return;
  }
  if (boss.hauteurSaut > 0) {
    boss.hauteurSaut = 0;
    marquerImpactChevalier(scene, boss);
  }
  if (temps < 650) {
    poserChevalier(boss, "chute", 6 + (temps - 200) / 225);
    return;
  }
  if (temps - delta < 650) scene.sonChevalier?.("cri");
  poserChevalier(boss, "rage", 4 + (temps - 650) / 140);
  if (temps < 1200) return;
  scene.ennemis.push(boss);
  boss.etat = "repos";
  boss.reposTemps = 0;
}

function avancerReposChevalier(scene, boss, delta) {
  // Marche vers le joueur, puis choisit son prochain coup après un court répit.
  const joueur = scene.joueur;
  const dx = joueur.x - boss.x;
  const dy = joueur.y - boss.y;
  const distance = Math.hypot(dx, dy);
  boss.sprite.flipX = dx < 0;
  if (distance > 150) {
    let vitesse = boss.phase2 ? 180 : 135;
    if (scene.competences?.Chronos) vitesse /= 2;
    const pas = Math.min(distance - 150, vitesse * delta / 1000);
    deplacerCarre(boss, dx / distance * pas, dy / distance * pas, [joueur]);
    boss.distanceMarche += pas;
    poserChevalier(boss, "marche", boss.distanceMarche / 20 % 8);
  } else {
    poserChevalier(boss, "repos", boss.age / 120 % 8);
  }
  boss.reposTemps += delta;
  if (boss.reposTemps >= (boss.phase2 ? 300 : 560)) {
    preparerCoupChevalier(scene, boss, choisirCoupChevalier(boss, distance));
  }
}

function avancerRageChevalier(scene, boss, delta) {
  // Se replie, puis son armure s’embrase et son cri repousse le joueur. La lame géante suit aussitôt.
  const avant = boss.enrageTemps;
  boss.enrageTemps += delta;
  if (boss.enrageTemps < 700) {
    poserChevalier(boss, "rage", boss.enrageTemps / 175);
    return;
  }
  if (avant < 700) {
    boss.sprite.setTexture("chevalier-ecarlate-rage", 0);
    scene.cameras.main.shake(420, 0.017);
    scene.sonChevalier?.("cri");
    for (let i = 0; i < 3; i++) animerCercle(scene, boss.x, boss.y, 40, 260 + i * 90, 0xff8a7a);
  }
  poserChevalier(boss, "rage", 4 + (boss.enrageTemps - 700) / 110 % 4);
  repousserJoueurEnrage(scene, boss, delta);
  if (boss.enrageTemps >= 1700) preparerCoupChevalier(scene, boss, "titan");
}

function declencherGrandeAttaque(scene, boss) {
  // À mi-vie puis à un cinquième de sa vie, interrompt le combat pour une grande attaque. Attend qu’il soit au sol.
  if (boss.hauteurSaut > 0 || boss.attaque?.type === "titan") return;
  if (!boss.phase2 && boss.pv <= boss.pvMax / 2) {
    rejoindreJoueur(scene, boss);
    boss.phase2 = true;
    boss.etat = "enrage";
    boss.attaque = null;
    viderCombat(scene.projectiles);
    scene.sonChevalier?.("annonce");
  } else if (boss.phase2 && !boss.jugementLance && boss.pv <= boss.pvMax / 5) {
    rejoindreJoueur(scene, boss);
    boss.jugementLance = true;
    viderCombat(scene.projectiles);
    preparerCoupChevalier(scene, boss, "jugement");
  }
}

function avancerChevalier(scene, boss, delta, temps) {
  // Met à jour la barre de vie, l’état du boss, puis place son dessin et son ombre.
  boss.age += delta;
  boss.frappeTemps = Math.max(0, boss.frappeTemps - delta);
  if (!boss.frappeTemps) boss.sprite.clearTint();
  boss.pvAffiche = Math.max(boss.pv, boss.pvAffiche - 360 * delta / 1000);
  dessinerBarreBoss(boss);

  let touche = false;
  if (boss.etat === "repos" || boss.etat === "attaque") declencherGrandeAttaque(scene, boss);
  if (boss.etat === "arrivee") {
    avancerArriveeChevalier(scene, boss, delta);
  } else if (boss.etat === "enrage") {
    avancerRageChevalier(scene, boss, delta);
  } else if (boss.etat === "repos") {
    avancerReposChevalier(scene, boss, delta);
  } else {
    touche = avancerCoupChevalier(scene, boss, delta, temps);
  }
  touche = avancerOndes(scene, boss, delta, temps) || touche;

  if (boss.phase2 && boss.age >= boss.prochaineBraise) {
    boss.prochaineBraise = boss.age + 120;
    etincelleBoss(scene, boss.x - 50 + Math.random() * 100, boss.y - boss.hauteurSaut - 90 + Math.random() * 120);
  }
  // L’ombre rétrécit quand il s’élève.
  const taille = 1 - 0.6 * boss.hauteurSaut / CHUTE_HAUTEUR;
  dessinerOmbreBoss(boss, 0.32 * taille, 150 * taille, 38 * taille);
  boss.sprite.setPosition(boss.x, boss.y - boss.hauteurSaut);
  return touche;
}
