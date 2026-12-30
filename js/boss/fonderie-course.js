// La course vers le Cœur, après la dernière vanne : trente-six secondes, un couloir de passerelles qui s’effondre derrière le joueur.
// Le couloir va vers la droite. Ses trois rangées sont numérotées de 0 (en haut) à 2 (en bas).
const COURSE = { temps: 36000, tuile: 160, rang: 120, vide: 84, depart: 90, mur: -500, fond: 6884, marge: 8, arrivee: 70 };
const COURSE_TRONCONS = [6, 7, 7, 6, 6, 5]; // Nombre de passerelles d’affilée. Entre deux tronçons, un vide se passe au dash.
const COURSE_FRONT = { retard: 1700, vitesse: 192, depart: -260, alerte: 380, rejet: 250 };

// Les pièges, placés par tronçon et par passerelle. rangs : rangées touchées.
const COURSE_PIEGES = [
  { sorte: "marteau", troncon: 0, tuile: 3, rangs: [1] },
  { sorte: "marteau", troncon: 0, tuile: 5, rangs: [0, 2] },
  { sorte: "jet", troncon: 1, tuile: 1, retard: 0 },
  { sorte: "coulee", troncon: 1, tuile: 3, rangs: [0, 1] },
  { sorte: "marteau", troncon: 1, tuile: 5, rangs: [2, 1] },
  { sorte: "tuyau", troncon: 2, tuile: 1, rangs: [0, 1] },
  { sorte: "jet", troncon: 2, tuile: 3, retard: 0 },
  { sorte: "jet", troncon: 2, tuile: 4, retard: 900 },
  { sorte: "tuyau", troncon: 2, tuile: 6, rangs: [1, 2] },
  { sorte: "marteau", troncon: 3, tuile: 1, rangs: [0, 1] },
  { sorte: "coulee", troncon: 3, tuile: 3, rangs: [0, 1] },
  { sorte: "tuyau", troncon: 3, tuile: 4, rangs: [2, 0] },
  { sorte: "marteau", troncon: 4, tuile: 1, rangs: [1, 2] },
  { sorte: "jet", troncon: 4, tuile: 3, retard: 300 },
  { sorte: "marteau", troncon: 5, tuile: 1, rangs: [0, 1] },
  { sorte: "coulee", troncon: 5, tuile: 3, rangs: [0, 1] },
];
const COURSE_MARTEAU = { vue: 350, alerte: 820, chute: 110, sol: 620, montee: 420, demiX: 104, demiY: 54, hauteur: 360 };
const COURSE_TUYAU = { vue: 340, alerte: 860, reste: 700, rayon: 68, retard: 260, hauteur: 620 };
const COURSE_JET = { cycle: 1900, alerte: 620, active: 760, demiX: 36, haut: 300 };
const COURSE_COULEE = { demiX: 54, recul: 70 };
const COURSE_ARRIVEE = { eclair: 700, noir: 1500, fin: 2100 };

// Le Cœur parle pendant la course. duree : temps d’affichage du sous-titre, celui de la voix.
const COURSE_VOIX = [
  { temps: 3200, son: "fonderieVoixRefroidir", texte: "« Veuillez rétablir le système de refroidissement. »", duree: 3900 },
  { temps: 12500, son: "fonderieVoixArretez", texte: "« Arrêtez. »", duree: 2570 },
  { temps: 19500, son: "fonderieVoixMourir", texte: "« Je ne veux pas mourir. »", duree: 2730 },
];

function debutTroncon(rang) {
  // Bord gauche d’un tronçon, en pixels du monde.
  let x = 0;
  for (let i = 0; i < rang; i++) x += COURSE_TRONCONS[i] * COURSE.tuile + COURSE.vide;
  return x;
}

function longueurCourse() {
  // Bord droit du dernier tronçon.
  const dernier = COURSE_TRONCONS.length - 1;
  return debutTroncon(dernier) + COURSE_TRONCONS[dernier] * COURSE.tuile;
}

function creerCourse(scene, boss) {
  // Construit le couloir, ses pièges, le Cœur au bout et le compte à rebours.
  const course = { images: [], tuiles: [], pieges: [], reste: COURSE.temps, avant: null, voix: 0, sousTitre: null, sousTitreReste: 0, coeur: null, battement: 0, temps: 0 };
  boss.course = course;
  const garder = (objet, profondeur) => {
    // Agrandit un dessin deux fois et le retient pour le ménage.
    course.images.push(objet.setScale(2).setDepth(profondeur));
    return objet;
  };
  const longueur = longueurCourse();
  course.lac = garder(scene.add.tileSprite(longueur / 2, 420, longueur / 2 + 1400, 480, "fonderie-fonte", 0), -2.9);
  garder(scene.add.rectangle(longueur / 2, 0, longueur + 3000, 900, 0x05060b).setOrigin(0.5, 1), -2.85);
  const galerie = garder(scene.add.image(-160, COURSE.mur, "fonderie-galerie").setOrigin(0), -2.8);
  galerie.displayWidth = COURSE.fond + 160;
  course.coeur = garder(scene.add.image(longueur + 230, 20, "fonderie-coeur", 8).setOrigin(0.5, 118 / 260), -2.6);
  for (let troncon = 0; troncon < COURSE_TRONCONS.length; troncon++) {
    for (let i = 0; i < COURSE_TRONCONS[troncon]; i++) {
      for (let rang = 0; rang < 3; rang++) {
        const x = debutTroncon(troncon) + (i + 0.5) * COURSE.tuile;
        const modele = (i * 3 + rang * 5 + troncon) % 4;
        const image = garder(scene.add.image(x, rang * COURSE.rang, "fonderie-dalles", 3 * modele).setOrigin(0.5, 0), -2.5 + rang / 1000);
        course.tuiles.push({ x, y: (rang + 0.5) * COURSE.rang, modele, image, etat: "solide", temps: 0 });
      }
    }
  }
  for (const reglage of COURSE_PIEGES) creerPieges(scene, course, reglage);
  const boite = scene.add.image(0, 0, "fonderie-compteur").setScale(2);
  const chiffres = [-42, 42].map((x) => scene.add.image(x, 0, "fonderie-chiffres", 0).setScale(2));
  course.compteur = scene.add.container(0, 0, [boite, ...chiffres]).setScrollFactor(0).setDepth(20);
  course.chiffres = chiffres;
  course.sousTitre = scene.add.text(0, 0, "", { font: '30px "Jersey 10", monospace', color: "#fff4d8", stroke: "#120a14", strokeThickness: 6, align: "center" }).setOrigin(0.5).setScrollFactor(0).setDepth(20.5);
  placerDepartCourse(scene, boss);
  scene.prairie.setVisible(false);
  scene.cameras.main.setBackgroundColor(0x05060b);
}

function creerPieges(scene, course, reglage) {
  // Un piège par rangée touchée. Les rangées suivantes partent un peu après la première.
  const x = debutTroncon(reglage.troncon) + (reglage.tuile + 0.5) * COURSE.tuile;
  if (reglage.sorte === "jet") {
    const base = scene.add.image(x, 348, "fonderie-jet", 0).setOrigin(0.5, 160 / 170).setScale(2).setDepth(-2);
    course.images.push(base);
    const image = scene.add.image(x, 300, "fonderie-jet", 0).setVisible(false);
    course.pieges.push({ sorte: "jet", x, y: 348, image, base, temps: reglage.retard, retard: 0, etat: "attente" });
    return;
  }
  if (reglage.sorte === "coulee") {
    const bas = COURSE.rang * reglage.rangs.length;
    const image = scene.add.image(x, bas, "fonderie-coulee", 0).setOrigin(0.5, 1).setScale(2);
    course.pieges.push({ sorte: "coulee", x, y: bas / 2, demiY: bas / 2 - 6, bas, image, temps: 0, retard: 0, etat: "attente" });
    return;
  }
  for (let i = 0; i < reglage.rangs.length; i++) {
    const y = (reglage.rangs[i] + 0.5) * COURSE.rang;
    const marteau = reglage.sorte === "marteau";
    const image = scene.add.image(x, y, marteau ? "fonderie-presse" : "fonderie-tuyau", marteau ? 0 : i).setScale(2).setVisible(false);
    image.setOrigin(0.5, marteau ? 244 / 250 : 50 / 60);
    course.pieges.push({ sorte: reglage.sorte, x: marteau ? x : x + 150 * i, y, image, temps: 0, retard: marteau ? 0 : COURSE_TUYAU.retard * i, etat: "attente" });
  }
}

function placerDepartCourse(scene, boss) {
  // Remet tout en place : le joueur, le temps, les passerelles et les pièges.
  const { course } = boss;
  course.reste = COURSE.temps;
  course.temps = 0;
  course.voix = 0;
  course.avant = null;
  scene.joueur.setPosition(COURSE.depart, 1.5 * COURSE.rang - FONDERIE_SALLE.pied);
  for (const tuile of course.tuiles) {
    scene.tweens.killTweensOf(tuile.image);
    tuile.etat = "solide";
    tuile.temps = 0;
    tuile.image.setFrame(3 * tuile.modele).setAlpha(1).setPosition(tuile.x, tuile.y - COURSE.rang / 2);
  }
  for (const piege of course.pieges) {
    if (piege.sorte === "jet" || piege.sorte === "coulee") continue;
    piege.etat = "attente";
    piege.temps = 0;
    piege.image.setVisible(false);
  }
}

function surLeCouloir(course, x, y) {
  // Vrai si les deux pieds portent sur une passerelle encore debout.
  const dessous = (px) => course.tuiles.some((tuile) => tuile.etat !== "vide" && Math.abs(px - tuile.x) <= COURSE.tuile / 2 && Math.abs(y - tuile.y) <= COURSE.rang / 2);
  return dessous(x - COURSE.marge) && dessous(x + COURSE.marge);
}

function avancerCourse(scene, boss, delta, temps) {
  // Une image de la course : décor, effondrement, pièges, compte à rebours, voix.
  const { course } = boss;
  const { joueur } = scene;
  course.temps += delta;
  course.reste = Math.max(0, course.reste - delta);
  animerCouloir(scene, boss, delta);
  avancerFrontCourse(scene, boss, delta, temps);
  for (const piege of course.pieges) PIEGES_COURSE[piege.sorte](scene, boss, piege, delta, temps);
  avancerBoumsFonderie(boss, delta);
  retenirDansLeCouloir(scene, boss, temps);
  parlerPendantLaCourse(scene, boss, delta);
  dessinerCompteur(scene, boss);
  boss.cadre = cadreCourse(scene);
  if (joueur.x >= longueurCourse() - COURSE.arrivee) {
    changerEtatFonderie(scene, boss, "atteint", true);
    return;
  }
  if (course.reste === 0) recommencerCourse(scene, boss);
}

function animerCouloir(scene, boss, delta) {
  // Plus le temps passe, plus la lumière rougit et plus le Cœur bat vite.
  const { course } = boss;
  const urgence = 1 - course.reste / COURSE.temps;
  course.lac.setFrame(Math.floor(course.temps / 300) % 4);
  course.lac.tilePositionX = Math.round(course.temps / 160);
  course.battement += delta;
  const periode = 760 - 420 * urgence;
  if (course.battement >= periode) {
    course.battement %= periode;
    scene.sonCombat?.("fonderieBattement", 1 + 0.6 * urgence);
  }
  course.coeur.setFrame(8 + Math.floor(course.battement / periode * 4));
  boss.voileCouleur = 0xc02018;
  boss.voileOpacite = 0.05 + 0.13 * urgence + (0.05 + 0.1 * urgence) * (1 - course.battement / periode);
  const { worldView } = scene.cameras.main;
  if (Math.random() < delta / (70 - 40 * urgence)) {
    semerGrains(boss, worldView.x + worldView.width * Math.random(), 380 + 160 * Math.random(), 1, { angle: -Math.PI / 2, ouverture: 0.8, force: 190, duree: 1600, taille: 6, couleurs: FONDERIE_BRAISES });
  }
  if (Math.floor(course.temps / 2600) !== Math.floor((course.temps - delta) / 2600)) {
    // La structure souffre : une explosion au mur, une secousse.
    ajouterBoumFonderie(scene, boss, worldView.x + worldView.width * (0.15 + 0.7 * Math.random()), -160 - 160 * Math.random(), false);
    scene.sonCombat?.("fonderieBoum", 0.7 + 0.2 * Math.random());
    scene.cameras.main.shake(260, 0.006);
  }
}

function placeDuFront(course) {
  // Le bord de l’effondrement avance toujours, un peu moins vite que le joueur.
  return COURSE_FRONT.depart + COURSE_FRONT.vitesse * Math.max(0, course.temps - COURSE_FRONT.retard) / 1000;
}

function avancerFrontCourse(scene, boss, delta, temps) {
  // Les passerelles se fendent, puis tombent derrière le joueur. Rattrapé, il est projeté en avant.
  const { course } = boss;
  const { joueur } = scene;
  const front = placeDuFront(course);
  for (const tuile of course.tuiles) {
    if (tuile.etat === "vide") continue;
    const reste = tuile.x + COURSE.tuile / 2 - front;
    if (reste < COURSE_FRONT.alerte) tuile.image.setFrame(3 * tuile.modele + (reste < COURSE_FRONT.alerte / 2 ? 2 : 1));
    if (reste > 0) continue;
    tuile.etat = "vide";
    scene.tweens.add({ targets: tuile.image, y: "+=120", alpha: 0, duration: 620, ease: "Quad.easeIn" });
    scene.sonCombat?.("fonderieDalleTombe", 0.9 + 0.3 * Math.random());
    semerGrains(boss, tuile.x, tuile.y, 8, { force: 260, gravite: 700, duree: 600, taille: 7, couleurs: [0x5d7f8a, 0x384048, 0xffa328] });
  }
  if (joueur.x > front + 24 || joueur.enDash) return;
  blesserParFonderie(scene, boss, FONDERIE_DEGATS.effondrement, joueur.x - 40, joueur.y, temps);
  rejeterEnAvant(scene, course, front + COURSE_FRONT.rejet);
}

function rejeterEnAvant(scene, course, x) {
  // Pose le joueur au centre de la première passerelle solide après x, sur sa rangée.
  const { joueur } = scene;
  const pied = joueur.y + FONDERIE_SALLE.pied;
  let choix = null;
  for (const tuile of course.tuiles) {
    if (tuile.etat === "vide" || tuile.x < x || Math.abs(tuile.y - pied) > COURSE.rang / 2 + 1) continue;
    if (!choix || tuile.x < choix.x) choix = tuile;
  }
  if (!choix) return;
  joueur.setPosition(choix.x - 40, choix.y - FONDERIE_SALLE.pied);
  course.avant = null;
  scene.cameras.main.shake(260, 0.014);
}

const PIEGES_COURSE = { marteau: avancerMarteauCourse, tuyau: avancerTuyauCourse, jet: avancerJetCourse, coulee: avancerCouleeCourse };

function avancerMarteauCourse(scene, boss, piege, delta, temps) {
  // Le marteau attend que le joueur approche, prévient, s’écrase une fois, puis remonte.
  const r = COURSE_MARTEAU;
  const { joueur } = scene;
  if (piege.etat === "attente") {
    if (joueur.x < piege.x - r.vue) return;
    changerEtatMachine(piege, "alerte");
    scene.sonCombat?.("fonderiePresseMonte", 1.2);
  }
  piege.temps += delta;
  let haut = r.hauteur;
  if (piege.etat === "alerte") {
    haut = r.hauteur + 260 * (1 - adoucir(piege.temps / 420));
    dessinerZoneFonderie(boss.dessin, piege.x, piege.y, r.demiX, r.demiY, piege.temps / r.alerte, false);
    if (piege.temps >= r.alerte) changerEtatMachine(piege, "chute");
  } else if (piege.etat === "chute") {
    haut = r.hauteur * (1 - Math.min(1, piege.temps / r.chute) ** 2);
    dessinerZoneFonderie(boss.dessin, piege.x, piege.y, r.demiX, r.demiY, 1, false);
    if (piege.temps >= r.chute) {
      changerEtatMachine(piege, "sol");
      scene.sonCombat?.("fonderiePresse", 1 + 0.1 * Math.random());
      scene.cameras.main.shake(180, 0.01);
      semerGrains(boss, piege.x, piege.y + 20, 18, { angle: -Math.PI / 2, ouverture: 2.6, force: 320, gravite: 600, duree: 420, couleurs: [0x87918f, 0x606b73, 0xffdb62] });
      const dedans = Math.abs(joueur.x - piege.x) <= r.demiX && Math.abs(joueur.y + FONDERIE_SALLE.pied - piege.y) <= r.demiY;
      if (dedans) blesserParFonderie(scene, boss, FONDERIE_DEGATS.marteau, piege.x, piege.y, temps);
    }
  } else if (piege.etat === "sol") {
    haut = 0;
    if (piege.temps < 110) dessinerZoneFonderie(boss.dessin, piege.x, piege.y, r.demiX, r.demiY, 1, true);
    if (piege.temps >= r.sol) changerEtatMachine(piege, "montee");
  } else if (piege.etat === "montee") {
    haut = (r.hauteur + 260) * adoucir(piege.temps / r.montee);
    if (piege.temps >= r.montee) changerEtatMachine(piege, "fini");
  }
  const actif = piege.etat !== "fini";
  piege.image.setVisible(actif).setFrame(1).setPosition(piege.x, piege.y + 40 - 2 * Math.round(haut / 2)).setDepth(profondeurFonderie(scene, piege.y + 38));
  if (actif) boss.ombre.fillStyle(0x05070c, 0.45).fillRect(piege.x - 100, piege.y - 44, 200, 88);
}

function avancerTuyauCourse(scene, boss, piege, delta, temps) {
  // Un tuyau se décroche du plafond et tombe dans le cercle.
  const r = COURSE_TUYAU;
  const { joueur } = scene;
  if (piege.etat === "attente") {
    if (joueur.x < piege.x - r.vue) return;
    changerEtatMachine(piege, "alerte");
    piege.temps = -piege.retard;
  }
  if (piege.etat === "fini") return;
  piege.temps += delta;
  if (piege.temps < 0) return;
  const chute = Math.max(0, Math.min(1, (piege.temps - r.alerte + 240) / 240));
  const y = piege.y - r.hauteur * (1 - chute * chute);
  piege.image.setVisible(piege.temps > r.alerte - 240).setPosition(piege.x, 2 * Math.round(y / 2)).setDepth(chute < 1 ? 4.1 : profondeurFonderie(scene, piege.y));
  if (piege.temps < r.alerte) dessinerCercleDanger(boss.dessin, piege.x, piege.y, r.rayon, piege.temps / r.alerte, false);
  else if (piege.etat === "alerte") {
    piege.etat = "sol";
    scene.sonCombat?.("fonderieCasse", 0.8);
    scene.cameras.main.shake(150, 0.008);
    semerGrains(boss, piege.x, piege.y, 18, { force: 340, gravite: 700, duree: 480, taille: 7, couleurs: [0xb87a48, 0x8a5a3c, 0x5d7f8a] });
    dessinerCercleDanger(boss.dessin, piege.x, piege.y, r.rayon, 1, true);
    if (Math.hypot(joueur.x - piege.x, joueur.y + FONDERIE_SALLE.pied - piege.y) < r.rayon) blesserParFonderie(scene, boss, FONDERIE_DEGATS.tuyau, piege.x, piege.y, temps);
  }
  if (piege.temps < r.alerte + r.reste) return;
  piege.etat = "fini";
  piege.image.setVisible(false);
}

function avancerJetCourse(scene, boss, piege, delta, temps) {
  // Une buse en travers du couloir. Elle rougit, crache, puis se repose : le passage s’ouvre à chaque cycle.
  const r = COURSE_JET;
  const { joueur } = scene;
  piege.temps += delta;
  const age = piege.temps % r.cycle;
  let dessin = 0;
  if (age < r.alerte) {
    dessin = 1;
    dessinerZoneFonderie(boss.dessin, piege.x, piege.y - r.haut / 2, r.demiX, r.haut / 2, age / r.alerte, false);
  } else if (age < r.alerte + r.active) {
    dessin = 1;
    if (age - delta < r.alerte && Math.abs(joueur.x - piege.x) < 700) scene.sonCombat?.("fonderieJet", 0.92 + 0.16 * Math.random());
    if (!joueur.enDash && Math.abs(joueur.x - piege.x) < r.demiX) blesserParFonderie(scene, boss, FONDERIE_DEGATS.jet, piege.x, joueur.y, temps);
  }
  piege.base.setFrame(dessin).setVisible(surLeCouloir(boss.course, piege.x, piege.y));
  montrerVapeur(piege.image, age, r);
  piege.image.setDepth(profondeurFonderie(scene, piege.y));
  if (!piege.base.visible) piege.image.setVisible(false);
}

function avancerCouleeCourse(scene, boss, piege, delta, temps) {
  // Une chute de métal fondu barre deux rangées. On passe par la troisième.
  const r = COURSE_COULEE;
  const { joueur } = scene;
  piege.temps += delta;
  piege.image.setFrame(Math.floor(piege.temps / 90) % 4).setDepth(profondeurFonderie(scene, piege.bas - 8));
  boss.dessin.fillStyle(0xff8a3c, 0.35).fillRect(piege.x - r.demiX, 6, 2 * r.demiX, piege.bas - 12);
  const pied = joueur.y + FONDERIE_SALLE.pied;
  if (Math.abs(joueur.x - piege.x) > r.demiX || Math.abs(pied - piege.y) > piege.demiY || joueur.enDash) return;
  blesserParFonderie(scene, boss, FONDERIE_DEGATS.brulure, piege.x, joueur.y, temps);
  joueur.x = piege.x + (joueur.x < piege.x ? -1 : 1) * r.recul;
}

function retenirDansLeCouloir(scene, boss, temps) {
  // Le bord arrête le pas. Un dash trop court tombe dans le vide : le joueur est brûlé, mais rejeté de l’autre côté.
  const { joueur } = scene;
  const { course } = boss;
  const pied = joueur.y + FONDERIE_SALLE.pied;
  const avant = course.avant || { x: joueur.x, y: pied };
  if (!joueur.enDash && !surLeCouloir(course, joueur.x, pied)) {
    if (surLeCouloir(course, joueur.x, avant.y)) joueur.y = avant.y - FONDERIE_SALLE.pied;
    else if (surLeCouloir(course, avant.x, pied)) joueur.x = avant.x;
    else if (surLeCouloir(course, avant.x, avant.y)) joueur.setPosition(avant.x, avant.y - FONDERIE_SALLE.pied);
    else {
      semerGrains(boss, joueur.x, pied, 26, { angle: -Math.PI / 2, ouverture: 1.4, force: 340, gravite: 700, duree: 700, taille: 7, couleurs: FONDERIE_BRAISES });
      scene.sonCombat?.("fonderiePlouf", 1.2);
      blesserParFonderie(scene, boss, FONDERIE_DEGATS.brulure, joueur.x, joueur.y, temps);
      joueur.y = Math.max(20, Math.min(3 * COURSE.rang - 20, pied)) - FONDERIE_SALLE.pied;
      rejeterEnAvant(scene, course, joueur.x);
    }
  }
  course.avant = { x: joueur.x, y: joueur.y + FONDERIE_SALLE.pied };
}

function parlerPendantLaCourse(scene, boss, delta) {
  // Le Cœur supplie. Le sous-titre reste le temps de la voix.
  const { course } = boss;
  const replique = COURSE_VOIX[course.voix];
  if (replique && course.temps >= replique.temps) {
    course.voix++;
    course.sousTitre.setText(replique.texte);
    course.sousTitreReste = replique.duree;
    scene.sonCombat?.(replique.son);
  }
  course.sousTitreReste = Math.max(0, course.sousTitreReste - delta);
  const { width, height } = scene.scale;
  course.sousTitre.setVisible(course.sousTitreReste > 0).setPosition(width / 2, height - 64).setWordWrapWidth(width - 60);
}

function dessinerCompteur(scene, boss) {
  // Le compteur mécanique, en haut de l’écran. Ses dix dernières secondes tremblent.
  const { course } = boss;
  const secondes = Math.ceil(course.reste / 1000);
  const tremble = secondes <= 10 ? 2 * (Math.floor(course.temps / 60) % 2) : 0;
  course.chiffres[0].setFrame(Math.floor(secondes / 10));
  course.chiffres[1].setFrame(secondes % 10);
  course.compteur.setPosition(scene.scale.width / 2 + tremble, 112).setScale(Math.min(1, scene.scale.height / 620));
  if (secondes !== course.seconde && secondes <= 10 && secondes > 0) scene.sonCombat?.("fonderieAlarme", 1.3);
  course.seconde = secondes;
}

function cadreCourse(scene) {
  // La caméra regarde devant le joueur, et s’arrête sur le Cœur.
  const { width, height } = scene.scale;
  const gauche = width / 2 - 120;
  const droite = COURSE.fond - width / 2;
  const x = scene.joueur.x + 0.16 * width;
  const y = Math.min(20, 470 - height / 2);
  return { x: Math.max(gauche, Math.min(droite, x)), y, lenteur: 150 };
}

function recommencerCourse(scene, boss) {
  // Trop tard : le réacteur souffle le joueur jusqu’au départ. Il perd un tiers de sa vie et recommence.
  const { joueur } = scene;
  joueur.pv = Math.max(0, joueur.pv - Math.ceil(joueur.pvMax / 3));
  boss.eclair = 1;
  scene.sonCombat?.("fonderieGrandBoum");
  scene.cameras.main.shake(700, 0.03);
  if (joueur.pv > 0) placerDepartCourse(scene, boss);
}

function avancerArriveeCoeur(scene, boss, delta) {
  // Le Cœur est atteint. Un éclair, le noir, puis le film final.
  const t = boss.etatTemps;
  const { course } = boss;
  if (!boss.film) preparerFilm(scene, boss, "fin");
  if (t - delta <= 0) boss.eclair = 0.9;
  course.compteur.setVisible(false);
  course.sousTitre.setVisible(false);
  course.coeur.setFrame(8 + Math.floor(t / 90) % 4);
  boss.cadre = { x: COURSE.fond - scene.scale.width / 2, y: cadreCourse(scene).y, lenteur: 260 };
  boss.voileCouleur = t < COURSE_ARRIVEE.eclair ? 0xc02018 : 0x000000;
  boss.voileOpacite = t < COURSE_ARRIVEE.eclair ? 0.2 : part(t, COURSE_ARRIVEE.eclair, COURSE_ARRIVEE.noir);
  avancerBoumsFonderie(boss, delta);
  if (t >= COURSE_ARRIVEE.fin) changerEtatFonderie(scene, boss, "final", true);
}

function viderCourse(scene, boss) {
  // Retire le couloir et tout ce qu’il contient.
  const { course } = boss;
  for (const image of course.images) {
    scene.tweens.killTweensOf(image);
    image.destroy();
  }
  for (const piege of course.pieges) piege.image.destroy();
  for (const boum of boss.boums) boum.image.destroy();
  boss.boums.length = 0;
  boss.grains.length = 0;
  course.compteur.destroy();
  course.sousTitre.destroy();
  boss.course = null;
  scene.prairie.setVisible(true);
  scene.cameras.main.setBackgroundColor("rgba(0, 0, 0, 0)");
}
