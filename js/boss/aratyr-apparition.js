// Apparition d’Aratyr : la brume du chaos noie la cathédrale et ses pas résonnent dans le noir.
// Des plans rapprochés montrent son pied, sa silhouette en contre-jour devant les vitraux, son épée qui racle les dalles,
// sa main sur la garde, puis sa silhouette vue du sol.
// Il surgit en hurlant, un gros plan montre son œil qui s’allume entre les fentes de son heaume, puis son nom s’inscrit dans le noir.
// ARATYR_APPARITION donne le début de chaque plan, en millisecondes depuis l’arrivée du joueur.
const ARATYR_APPARITION = {
  brume: 1400, pied: 4200, pas: 5600, silhouette: 6600, racle: 7600, approche: 8800, arret: 10200,
  poigne: 10600, plante: 11800, contre: 12600, cri: 13800, regard: 16400, titre: 19200, fin: 23500,
};
// Plans rapprochés d’aratyr-plans.png : chacun occupe une ligne de huit images.
// images donne le début de chaque image depuis le début du plan. Le plan de l’épée tourne en boucle, une image toutes les 90 ms.
const ARATYR_PLANS = {
  pied: { ligne: 0, images: [0, 150, 300, 420, 520, 650, 850, 1050] },
  racle: { ligne: 1, boucle: 90 },
  poigne: { ligne: 2, images: [0, 200, 400, 560, 680, 800, 900, 1000] },
  contre: { ligne: 3, images: [0, 250, 500, 750, 900, 1000, 1080, 1150] },
  vitraux: { ligne: 4, boucle: 200 },
  // Les plans de son déchaînement, à la fin de sa première phase (aratyr-dechainement.js).
  lame: { ligne: 6, images: [0, 200, 400, 600, 800, 1000, 1200, 1400] },
  oeilEmbrase: { ligne: 7, images: [0, 170, 340, 510, 680, 850, 1000, 1150] },
  geante: { ligne: 8, images: [0, 250, 500, 750, 1000, 1250, 1500, 1750] },
  epaule: { ligne: 9, boucle: 110 },
};
// Sa silhouette en contre-jour (ligne 5) passe devant les vitraux de gauche à droite. depart et vitesse sont en pixels
// du plan : il avance aussi pendant le plan de l’épée, et on le retrouve plus loin quand les vitraux reviennent.
// Dans son geste de marche, le pied posé recule de 5,6 pixels du plan toutes les 200 ms : à cette vitesse, il ne glisse pas.
const ARATYR_SILHOUETTE = { ligne: 5, depart: -85, vitesse: 0.028 };
const ARATYR_PAS = 800; // Durée d’un pas : la moitié de son geste de marche.
// Il descend le chœur entre ces deux lignes du dessin de la cathédrale.
const ARATYR_DESCENTE = { depart: 196, arrivee: 340 };
// Début de chaque image du gros plan, depuis le début du plan. L’image 4 est l’éclair ; ensuite, les images 5 à 7 palpitent.
const ARATYR_REGARD = [0, 350, 650, 900, 1080, 1300];
const ARATYR_BRUME = [0x1a0a28, 0x1a0a28, 0x2a1040, 0x3a165a];
const ARATYR_ETINCELLES = [0xffffff, 0xe2b8ff, 0xb46cff, 0x7a3ad0];
const ARATYR_POUSSIERE = [0x6e6478, 0x4a4356, 0x8b8296];

function avancerApparitionAratyr(scene, boss, delta) {
  // Enchaîne les plans de l’apparition selon le temps écoulé depuis l’arrivée du joueur.
  const t = boss.etatTemps;
  const A = ARATYR_APPARITION;
  const joueur = scene.joueur;
  assombrirCathedrale(boss, t, delta);
  if (t >= A.brume && t < A.cri) semerBrume(boss, delta);
  // Chaque plan commence d’un coup, comme un changement de plan au cinéma.
  for (const instant of [A.pied, A.pas, A.silhouette, A.racle, A.approche, A.arret, A.poigne, A.plante, A.contre, A.cri, A.regard, A.titre]) {
    if (passeInstant(t, delta, instant)) boss.coupe = true;
  }
  // Il continue de marcher pendant le plan sur son épée : on entend toujours ses pas.
  if (t >= A.pas && t < A.arret) marcherAratyr(scene, boss, t);
  // L’image plein écran est cachée, sauf si un plan rapproché la remontre juste après.
  boss.grosPlan.setVisible(false);
  boss.silhouettePlan.setVisible(false);
  if (t < A.brume) {
    boss.cadre = { x: joueur.x, y: joueur.y - 80, zoom: 1 };
  } else if (t < A.pied) {
    // Plan large : la caméra recule lentement pour montrer la brume qui envahit la nef.
    const recul = adoucir(part(t, A.brume, A.pied));
    boss.cadre = { x: boss.x, y: (joueur.y + boss.y + ARATYR_PIEDS) / 2, zoom: 1 - 0.18 * recul, lenteur: 900 };
  } else if (t < A.pas) {
    montrerPlan(scene, boss, "pied", t - A.pied, A.pas - A.pied);
  } else if (t < A.silhouette) {
    suivreDescente(boss, t);
  } else if (t < A.racle) {
    montrerSilhouette(scene, boss, t);
  } else if (t < A.approche) {
    montrerPlan(scene, boss, "racle", t - A.racle, A.approche - A.racle);
  } else if (t < A.arret) {
    montrerSilhouette(scene, boss, t);
  } else if (t < A.poigne) {
    planterEpee(scene, boss, t, delta);
  } else if (t < A.plante) {
    montrerPlan(scene, boss, "poigne", t - A.poigne, A.plante - A.poigne);
  } else if (t < A.contre) {
    planterEpee(scene, boss, t, delta);
  } else if (t < A.cri) {
    montrerPlan(scene, boss, "contre", t - A.contre, A.cri - A.contre);
  } else if (t < A.regard) {
    hurlerAratyr(scene, boss, t, delta);
  } else if (t < A.titre) {
    montrerRegard(scene, boss, t - A.regard, delta);
  } else {
    presenterAratyr(scene, boss, t - A.titre, delta);
  }
  // Les sons des plans rapprochés, calés sur leurs images.
  if (passeInstant(t, delta, A.pied + ARATYR_PLANS.pied.images[4])) {
    // Le pied touche les dalles à l’image 4.
    scene.sonCombat?.("aratyrPas");
    scene.cameras.main.shake(220, 0.006);
  }
  if (passeInstant(t, delta, A.racle)) scene.sonCombat?.("aratyrRacle");
  // La main finit de se fermer à l’image 5. Le craquement du gantelet arrive 450 millisecondes après le début du son.
  if (passeInstant(t, delta, A.poigne + ARATYR_PLANS.poigne.images[5] - 450)) scene.sonCombat?.("aratyrPoigne");
  // Sa voix éclate pendant qu’il relève la tête, juste avant de revenir dans la nef. Il inspire avant de hurler.
  if (passeInstant(t, delta, A.cri - 200 - ARATYR_CRI_INSPIRATION)) scene.sonCombat?.("aratyrCri");
  if (t >= A.fin) {
    boss.cadre = null;
    changerEtatAratyr(scene, boss, "combat", false);
  }
}

function imageDuPlan(debuts, temps) {
  // Donne le numéro de la dernière image commencée, d’après le début de chaque image.
  let image = 0;
  for (let i = 0; i < debuts.length; i++) {
    if (temps >= debuts[i]) image = i;
  }
  return image;
}

function afficherPlan(scene, boss, texture, image, temps, duree) {
  // Montre une image en plein écran, qui s’approche très lentement pendant toute la durée du plan.
  const { width: largeur, height: hauteur } = scene.scale;
  const echelle = Math.max(largeur / 320, hauteur / 180) * (1.02 + 0.06 * part(temps, 0, duree));
  boss.grosPlan.setVisible(true).setTexture(texture, image).setPosition(largeur / 2, hauteur / 2).setScale(echelle);
  // La caméra reste à l’échelle 1 : un zoom agrandirait aussi l’image.
  boss.cadre = { x: boss.x, y: boss.y, zoom: 1, lenteur: 0 };
}

function montrerPlan(scene, boss, nom, temps, duree) {
  // Montre un des plans rapprochés d’ARATYR_PLANS, image par image.
  const plan = ARATYR_PLANS[nom];
  const image = plan.boucle ? Math.floor(temps / plan.boucle) % 8 : imageDuPlan(plan.images, temps);
  afficherPlan(scene, boss, "aratyr-plans", plan.ligne * 8 + image, temps, duree);
}

function montrerSilhouette(scene, boss, t) {
  // Plan en contre-jour : la caméra reste fixe devant les vitraux, et sa silhouette passe devant eux.
  // Ses images suivent son geste de marche : chaque pas entendu tombe quand un pied se pose.
  const A = ARATYR_APPARITION;
  const S = ARATYR_SILHOUETTE;
  montrerPlan(scene, boss, "vitraux", t - A.silhouette, A.arret - A.silhouette);
  const fond = boss.grosPlan;
  const pose = Math.floor(boss.gesteTemps / (ARATYR_PAS / 4)) % 8;
  const avance = S.depart + S.vitesse * (t - A.silhouette);
  boss.silhouettePlan.setVisible(true).setTexture("aratyr-plans", S.ligne * 8 + pose);
  boss.silhouettePlan.setPosition(fond.x + avance * fond.scaleX, fond.y).setScale(fond.scaleX);
}

function assombrirCathedrale(boss, t, delta) {
  // La nuit tombe avec la brume et les cierges s’éteignent un à un. Après le cri, ils se rallument d’un feu violet.
  const A = ARATYR_APPARITION;
  const arene = boss.arene;
  boss.nuit = 0.8 * adoucir(part(t, A.brume, A.pas)) - 0.45 * adoucir(part(t, A.cri, A.cri + 900)) - 0.35 * adoucir(part(t, A.titre, A.fin));
  arene.lune = 1 - 0.85 * part(t, A.brume, A.pas) + 0.85 * part(t, A.cri + 600, A.titre);
  for (let i = 0; i < arene.cierges.length; i++) {
    const cierge = arene.cierges[i];
    const extinction = A.brume + 300 + i * 220;
    const rallumage = A.cri + 400 + i * 90;
    cierge.chaos = t >= rallumage;
    cierge.force = cierge.chaos ? part(t, rallumage, rallumage + 120) : 1 - part(t, extinction, extinction + 150);
    if (passeInstant(t, delta, extinction + 150) || passeInstant(t, delta, rallumage)) {
      // Un filet de fumée quand la flamme meurt, des étincelles violettes quand elle renaît.
      const meche = versJeu(arene, CATHEDRALE_FLAMMES[i].x, CATHEDRALE_FLAMMES[i].y);
      const couleurs = cierge.chaos ? ARATYR_ETINCELLES : ARATYR_POUSSIERE;
      semerGrains(boss, meche.x, meche.y - 6, 5, { couleurs, force: 40, angle: -Math.PI / 2, ouverture: 0.8, duree: 900, taille: 3, etendue: 2 });
    }
  }
}

function semerBrume(boss, delta) {
  // Fait monter la brume du chaos : surtout du chœur, mais aussi d’entre les dalles de toute la nef.
  // Sur le disque de l’abîme, elle sort d’entre les dalles, n’importe où.
  boss.brumeReserve = Math.min(3, boss.brumeReserve + delta * 0.035);
  while (boss.brumeReserve >= 1 && boss.brume.length < 120) {
    boss.brumeReserve--;
    let point = null;
    let angle = Math.random() * 2 * Math.PI;
    let vitesse = 6 + Math.random() * 8;
    if (boss.abime) {
      point = pointSurDisque(boss.abime);
    } else {
      const choeur = Math.random() < 0.65;
      const colonne = choeur ? 480 + (Math.random() - 0.5) * 320 : 130 + Math.random() * 700;
      const ligne = choeur ? 170 + Math.random() * 120 : 200 + Math.random() * 460;
      point = versJeu(boss.arene, colonne, ligne);
      // La brume du chœur coule vers la nef. Celle des dalles dérive au hasard.
      if (choeur) {
        angle = Math.atan2(ligne - 200, colonne - 480);
        vitesse = 25 + Math.random() * 30;
      }
    }
    boss.brume.push({
      x: point.x, y: point.y, vx: Math.cos(angle) * vitesse, vy: Math.sin(angle) * vitesse * 0.6,
      rayon: 40 + Math.random() * 70, age: 0, duree: 3500 + Math.random() * 3000,
      couleur: ARATYR_BRUME[Math.floor(Math.random() * ARATYR_BRUME.length)], opacite: 0.14 + Math.random() * 0.14,
    });
  }
}

function chasserBrume(boss) {
  // Le cri souffle la brume : chaque nappe file loin de lui et s’efface.
  const pieds = boss.y + ARATYR_PIEDS;
  for (const nappe of boss.brume) {
    const angle = Math.atan2(nappe.y - pieds, nappe.x - boss.x);
    const vitesse = 500 + Math.random() * 500;
    nappe.vx = Math.cos(angle) * vitesse;
    nappe.vy = Math.sin(angle) * vitesse * 0.6;
    nappe.duree = nappe.age + 700 + Math.random() * 500;
  }
}

function avancerBrume(boss, delta) {
  // Déplace les nappes de brume et les dessine devant ou derrière Aratyr, selon leur place sur les dalles.
  boss.brumeDerriere.clear();
  boss.brumeDevant.clear();
  const pieds = boss.y + ARATYR_PIEDS;
  let place = 0;
  for (const nappe of boss.brume) {
    nappe.age += delta;
    if (nappe.age >= nappe.duree) continue;
    nappe.x += nappe.vx * delta / 1000;
    nappe.y += nappe.vy * delta / 1000;
    const visible = Math.min(1, nappe.age / 700, (nappe.duree - nappe.age) / 900);
    const calque = nappe.y > pieds ? boss.brumeDevant : boss.brumeDerriere;
    // Trois ovales emboîtés, de plus en plus petits : la nappe s’épaissit au centre et n’a pas de bord net.
    calque.fillStyle(nappe.couleur, nappe.opacite * visible * 0.6);
    for (const taille of [1, 0.72, 0.45]) {
      calque.fillEllipse(nappe.x, nappe.y, nappe.rayon * 2 * taille, nappe.rayon * 1.1 * taille);
    }
    boss.brume[place++] = nappe;
  }
  boss.brume.length = place;
}

function faireTomberPoussiere(scene, boss, nombre) {
  // Secouée par ses pas, la voûte laisse tomber de la poussière dans le haut de l’image.
  const vue = scene.cameras.main.worldView;
  for (let i = 0; i < nombre; i++) {
    const x = vue.x + Math.random() * vue.width;
    const y = vue.y + Math.random() * vue.height * 0.3;
    semerGrains(boss, x, y, 1, { couleurs: ARATYR_POUSSIERE, force: 30, angle: Math.PI / 2, ouverture: 0.4, gravite: 900, duree: 1100, taille: 3, etendue: 0 });
  }
}

function marcherAratyr(scene, boss, t) {
  // Aratyr descend les marches du chœur. On entend ses pas avant de voir sa silhouette sortir de la brume.
  const A = ARATYR_APPARITION;
  const avance = part(t, A.pas, A.arret);
  const ligne = ARATYR_DESCENTE.depart + (ARATYR_DESCENTE.arrivee - ARATYR_DESCENTE.depart) * avance;
  const pieds = versJeu(boss.arene, CATHEDRALE_CENTRE.x, ligne).y;
  boss.y = pieds - ARATYR_PIEDS;
  poserAratyr(boss, "marche");
  boss.sprite.setVisible(t >= A.silhouette);
  boss.noirceur = 0.92 * adoucir(part(t, A.silhouette, A.silhouette + 1800));
  // Un pas chaque fois qu’un pied se pose : le sol tremble de plus en plus fort à mesure qu’il approche.
  const pas = Math.floor(boss.gesteTemps / ARATYR_PAS);
  if (pas !== boss.pas) {
    boss.pas = pas;
    scene.sonCombat?.("aratyrPas");
    scene.cameras.main.shake(180, 0.003 + 0.006 * avance);
    ondeAnubis(boss, boss.x + (pas % 2 ? 20 : -20), pieds, 120 + 80 * avance, 700, 0x5a2a8a, 0.35);
    faireTomberPoussiere(scene, boss, 6 + Math.round(10 * avance));
  }
  // La pointe de l’épée traînée racle les dalles et crache des étincelles.
  if (boss.sprite.visible) {
    const x = boss.x + ARATYR_POINTE_TRAINEE.x * ARATYR_ECHELLE * boss.sens;
    const y = pieds + ARATYR_POINTE_TRAINEE.y * ARATYR_ECHELLE;
    semerGrains(boss, x, y, 1, { couleurs: ARATYR_ETINCELLES, force: 140, angle: -Math.PI / 2, ouverture: 2.2, gravite: 700, duree: 420, taille: 3, etendue: 4 });
  }
}

function suivreDescente(boss, t) {
  // Plan serré au ras des dalles : la caméra suit ses pieds, puis remonte vers lui en reculant.
  const plan = adoucir(part(t, ARATYR_APPARITION.pas, ARATYR_APPARITION.arret));
  const pieds = boss.y + ARATYR_PIEDS;
  boss.cadre = { x: boss.x, y: pieds - 30 - 130 * plan, zoom: 2.1 - 0.75 * plan, lenteur: 120 };
}

function planterEpee(scene, boss, t, delta) {
  // Il s’arrête au bas du chœur, plante son épée dans les dalles et courbe la tête.
  const A = ARATYR_APPARITION;
  const pieds = boss.y + ARATYR_PIEDS;
  poserAratyr(boss, t < A.plante ? "attente" : "plante");
  // Plan moyen : la caméra s’approche lentement de lui.
  boss.cadre = { x: boss.x, y: boss.y - 20, zoom: 1.15 + 0.2 * part(t, A.arret, A.contre), lenteur: 200 };
  // L’épée touche les dalles à la deuxième image du geste, la lame entre à 38 pixels du dessin devant lui.
  if (passeInstant(t, delta, A.plante + 200)) {
    const x = boss.x + 38 * ARATYR_ECHELLE * boss.sens;
    scene.sonCombat?.("aratyrPas");
    scene.cameras.main.shake(260, 0.01);
    ondeAnubis(boss, x, pieds + 4, 160, 600, 0xb46cff, 0.35);
    semerGrains(boss, x, pieds + 4, 22, { couleurs: ARATYR_ETINCELLES, force: 260, angle: -Math.PI / 2, ouverture: 2.6, gravite: 900, duree: 650, taille: 4 });
  }
}

function hurlerAratyr(scene, boss, t, delta) {
  // Il hurle sa rage, sa douleur et son désespoir. Le cri chasse la brume et rallume les cierges d’un feu violet.
  const A = ARATYR_APPARITION;
  const pieds = boss.y + ARATYR_PIEDS;
  poserAratyr(boss, "hurle");
  const recul = adoucir(part(t, A.cri, A.cri + 700));
  boss.cadre = { x: boss.x, y: boss.y - 30, zoom: 1.35 - 0.4 * recul, lenteur: 90 };
  // Sa silhouette noire se dissout avec la brume : on découvre son armure.
  boss.noirceur = 0.92 * (1 - adoucir(part(t, A.cri + 200, A.cri + 1000)));
  if (passeInstant(t, delta, A.cri)) {
    scene.cameras.main.shake(2400, 0.011);
    boss.eclair = 0.55;
    chasserBrume(boss);
  }
  // Une onde de chaos part de lui toutes les 450 millisecondes et la voûte s’effrite.
  for (let i = 0; i < 5; i++) {
    if (passeInstant(t, delta, A.cri + i * 450)) {
      ondeAnubis(boss, boss.x, pieds, 520 + i * 60, 900, 0xb46cff, 0.4);
      faireTomberPoussiere(scene, boss, 14);
    }
  }
  // Des braises du chaos montent autour de lui.
  if (Math.random() < delta / 25) {
    const x = boss.x + (Math.random() - 0.5) * 140;
    const y = pieds - Math.random() * 260;
    semerGrains(boss, x, y, 1, { couleurs: ARATYR_ETINCELLES, force: 60, angle: -Math.PI / 2, ouverture: 1, duree: 900, taille: 3, etendue: 0 });
  }
}

function montrerRegard(scene, boss, temps, delta) {
  // Gros plan sur le heaume : au fond de la fente, son œil démoniaque s’allume puis palpite.
  let image = imageDuPlan(ARATYR_REGARD, temps);
  if (image === 5) image = 5 + Math.floor((temps - ARATYR_REGARD[5]) / 110) % 3;
  afficherPlan(scene, boss, "aratyr-casque", image, temps, ARATYR_APPARITION.titre - ARATYR_APPARITION.regard);
  // Le son atteint son éclat 620 millisecondes après son début, au moment de l’image 4.
  if (passeInstant(temps, delta, ARATYR_REGARD[4] - 620)) scene.sonCombat?.("aratyrOeil");
  if (passeInstant(temps, delta, ARATYR_REGARD[4])) boss.eclair = 0.35;
}

function presenterAratyr(scene, boss, temps, delta) {
  // Son nom s’inscrit dans le noir. Quand le noir se lève, Aratyr se dresse en garde dans la nef, l’œil allumé.
  boss.oeil = true;
  boss.sens = scene.joueur.x < boss.x - 4 ? -1 : 1;
  poserAratyr(boss, "attente");
  boss.cadre = { x: boss.x, y: boss.y - 10, zoom: 1, lenteur: 500 };
  avancerCarteAratyr(scene, boss, temps, delta);
  if (passeInstant(temps, delta, ARATYR_CARTE.fin)) {
    boss.hud.setVisible(true).setAlpha(0);
    scene.tweens.add({ targets: boss.hud, alpha: 1, duration: 600 });
  }
}

function dessinerEcranAratyr(scene, boss, delta) {
  // Dessine ce qui appartient à l’écran : la nuit, les bandes de cinéma et l’éclair.
  // L’interface du joueur s’efface pendant les scènes, puis revient.
  const { width: largeur, height: hauteur } = scene.scale;
  boss.voile.clear();
  boss.ecran.clear();
  couvrirEcran(boss, boss.voile, 0x05030a, boss.nuit);
  const cible = boss.cinematique ? 1 : 0;
  boss.bandes += (cible - boss.bandes) * (1 - Math.exp(-delta / 160));
  for (const objet of [scene.barreVie, scene.indicateurDash, scene.inventaireArmes]) objet.setAlpha(1 - boss.bandes);
  for (const element of boss.interfacePage) element.style.opacity = String(1 - boss.bandes);
  if (boss.bandes > 0.01) {
    // Un zoom agrandit aussi ce calque : les bandes se rapprochent du centre et s’amincissent pour garder leur taille.
    const zoom = scene.cameras.main.zoom;
    const marge = (1 - 1 / zoom) * hauteur / 2;
    const bande = Math.round(hauteur * 0.09 * boss.bandes / zoom);
    boss.ecran.fillStyle(0x030106, 1);
    boss.ecran.fillRect(-largeur, marge - 90, 3 * largeur, bande + 90);
    boss.ecran.fillRect(-largeur, hauteur - bande - marge, 3 * largeur, bande + 90);
  }
  boss.eclair = Math.max(0, boss.eclair - delta / 260);
  couvrirEcran(boss, boss.ecran, boss.eclairCouleur, boss.eclair);
}
