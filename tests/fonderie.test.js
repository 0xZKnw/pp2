const { test } = require("node:test");
const assert = require("node:assert/strict");
const { existsSync } = require("node:fs");
const { lireScripts } = require("./sources.js");
const { runInNewContext } = require("node:vm");

const jeu = runInNewContext(`
  // Le test suit les règles du boss sans dessin ni son.
  const Phaser = { Math: { Angle: { Wrap: (angle) => Math.atan2(Math.sin(angle), Math.cos(angle)) } } };
  Phaser.Input = { Keyboard: { JustDown: () => false } };
  function dessinerBarreVie() {}
  function exposer() {}
  function brancherMarionnette() {}
  function dessinerCercleDanger() {}
  function infligerDegatsJoueur(joueur, degats) { joueur.pv -= degats; }
  function degatsBoss(scene, degats) { return degats; }
  function jouerSon() {}
  const sonDash = null;
  function deplacerCarre(joueur, dx, dy) {
    // Dans le couloir, seules les passerelles limitent les déplacements.
    joueur.x += dx;
    joueur.y += dy;
  }
  const document = { getElementById: () => ({ classList: { toggle() {} } }) };
` + lireScripts("joueur/deplacements", "boss/anubis-effets", "boss/fonderie-salle", "boss/fonderie-barils", "boss/fonderie-machines", "boss/fonderie-ennemis", "boss/fonderie-halle", "boss/fonderie-ouvrier", "boss/fonderie-coeur", "boss/fonderie-course", "boss/fonderie") + `
  placerPresse = () => {};
  dessinerZoneFonderie = () => {};
  semerGrains = () => {};
  creverPlancher = (scene, boss) => { boss.salle.trou = {}; };
  coulerIlot = (scene, boss) => { boss.salle.tapis.ouest.enMarche = false; boss.salle.tapis.ouest.coupe = true; };
  retirerBaril = (scene, boss, baril) => { boss.barils.splice(boss.barils.indexOf(baril), 1); };
  ajouterBoumFonderie = () => {};
  dessinerDirection = () => {};
  dessinerBaril = () => {};
  ajouterVapeur = () => {};
  ({
    VERIN_PV, appelerRenfort, blesserVerin,
    ouvrirPhaseFonderie, avancerPresse, FONDERIE_PRESSES, FONDERIE_SALLE, FONDERIE_TAPIS, FONDERIE_GENERATEURS, FONDERIE_COUPS, FONDERIE_DEPOTS, FONDERIE_BARIL, FONDERIE_PRESSE, FONDERIE_SCIE, FONDERIE_SCIES, FONDERIE_PINCE,
    FONDERIE_AIMANT, FONDERIE_LEVIER, FONDERIE_LEVIERS, FONDERIE_TROU, FONDERIE_FILMS, FONDERIE_LIVRAISON, FONDERIE_DEGATS,
    exploserBaril, frapperBaril, avancerBarils, toucherGenerateur, frapperLevier, avancerLeviers, retenirJoueurFonderie, dansLeTrou, placeScie, attirerVersAimant, tapisSous, blesserParFonderie, brulerMeche,
    OUVRIER_CHALEUR, OUVRIER_GESTES, PUITS, PUITS_PLAN, VANNE, COEUR_ERUPTION, COEUR_RYTHMES, COURSE, COURSE_TRONCONS, COURSE_FRONT,
    chaufferOuvrier, refroidirSurchauffe, placeTuile, groupesEffondrables, passerellesReliees, longueurCourse,
    creerCourse, avancerCourse, actualiserDash, avancerJoueur, debutTroncon, COURSE_JET, lancerEruptions,
    avancerMains, peutAttaquerHalle, voieLibreHalle, creerRobot, frapperEnnemi, volerCorps, projeter, avancerEnnemisHalle, viserOuvrier, commanderOuvrier, poseOuvrier, donnerPoing, lancerCharge,
  })`);
const VITESSE_MARCHE = 240;
const REACTION = 0.2;
const PIED = jeu.FONDERIE_SALLE.pied;

test("le robot puis le pilote commencent chacun avec tous leurs PV", () => {
  // Simule une arrivée avec peu de vie à chaque transition.
  const joueur = { pv: 10, pvMax: 150 };
  const boss = { hudNom: { setText() {} } };
  jeu.ouvrirPhaseFonderie({ joueur }, boss, "PORTES DU FOUR", 4 * jeu.VERIN_PV, 4);
  assert.equal(joueur.pv, 150);
  joueur.pv = 1;
  jeu.ouvrirPhaseFonderie({ joueur }, boss, "LE CŒUR", 4, 4);
  assert.equal(joueur.pv, 150);
});

function creerCombat(detruits = 0) {
  // Prépare une salle sans image, au moment voulu du combat.
  const tapis = {};
  for (const [nom, reglage] of Object.entries(jeu.FONDERIE_TAPIS)) tapis[nom] = { ...reglage, nom, enMarche: nom === "haut", elan: 1, course: 1, coupe: false };
  const generateurs = jeu.FONDERIE_GENERATEURS.map((generateur, rang) => ({
    ...generateur, coups: rang < detruits ? jeu.FONDERIE_COUPS : 0, eveille: rang <= detruits, image: { clearTint() {} },
  }));
  tapis[generateurs[detruits].tapis].enMarche = true;
  if (detruits > 1) Object.assign(tapis.ouest, { enMarche: false, coupe: true });
  const graphique = { lineStyle() {}, strokePoints() {}, fillStyle() {}, fillCircle() {}, strokeCircle() {}, fillEllipse() {} };
  const boss = { detruits, age: 10000, pv: (generateurs.length - detruits) * jeu.FONDERIE_COUPS, cinematique: false, barils: [], salle: { tapis, generateurs, trou: detruits ? {} : null }, dessin: graphique, ombre: graphique };
  const scene = { boss, tempsSurvie: 0, joueur: { x: 0, y: -400, pv: 100, prochainDegat: 0 }, cameras: { main: { shake() {} } } };
  return { boss, scene };
}

function poserBaril(boss, x, y) {
  // Pose un baril sans image.
  const baril = { solX: x, solY: y, vx: 0, vy: 0, etat: "pose", temps: 0, hauteur: 0, prochainCoup: 0, oubli: 0 };
  boss.barils.push(baril);
  return baril;
}

function placerDerriere(scene, baril, but, ecart = 0) {
  // Place le joueur derrière le baril, dans l’axe du but, à l’angle d’écart près.
  const angle = Math.atan2(but.y - baril.solY, but.x - baril.solX) + ecart;
  scene.joueur.x = baril.solX - Math.cos(angle) * 70;
  scene.joueur.y = baril.solY - Math.sin(angle) * 70 - PIED;
}

function avancer(scene, boss, duree) {
  // Fait vivre les barils pendant cette durée, image par image.
  for (let t = 0; t < duree; t += 16) {
    boss.age += 16;
    jeu.avancerBarils(scene, boss, 16, boss.age);
  }
}

test("un baril bien frappé atteint chaque générateur, même avec une visée approximative", () => {
  for (let detruits = 0; detruits < 3; detruits++) {
    for (const [depot] of [[jeu.FONDERIE_DEPOTS[detruits][0]], [jeu.FONDERIE_DEPOTS[detruits][1]]]) {
      for (const ecart of [-0.12, 0, 0.12]) {
        const { boss, scene } = creerCombat(detruits);
        const generateur = boss.salle.generateurs[detruits];
        // Le levier a déjà envoyé le tapis du gouffre vers son générateur.
        if (detruits > 0) boss.salle.tapis[generateur.tapis].sens = Math.sign(generateur.x);
        const baril = poserBaril(boss, depot, jeu.FONDERIE_TAPIS.haut.y);
        placerDerriere(scene, baril, generateur.but, ecart);
        jeu.frapperBaril(scene, boss, baril);
        avancer(scene, boss, 9000);
        assert.equal(generateur.coups, 1, "générateur " + (detruits + 1) + ", dépôt " + depot + ", écart " + ecart);
      }
    }
  }
});

test("deux barils envoyés ensemble comptent deux impacts sur chaque générateur", () => {
  for (let rang = 0; rang < 3; rang++) {
    for (const ecart of [0, 40, -40]) {
      const { boss, scene } = creerCombat(rang);
      const cible = boss.salle.generateurs[rang];
      if (rang > 0) boss.salle.tapis[cible.tapis].sens = Math.sign(cible.x);
      const depot = jeu.FONDERIE_DEPOTS[rang][0];
      for (const x of [depot, depot + ecart]) {
        const baril = poserBaril(boss, x, jeu.FONDERIE_TAPIS.haut.y);
        placerDerriere(scene, baril, cible.but);
        jeu.frapperBaril(scene, boss, baril);
      }
      avancer(scene, boss, 9000);
      assert.equal(cible.coups, 2, "générateur " + (rang + 1) + ", écart " + ecart);
      assert.equal(boss.detruits, rang);
      assert.equal(boss.barils.length, 0);
    }
  }
});

test("une explosion hors générateur détruit chaque voisin une seule fois", () => {
  const { boss, scene } = creerCombat();
  const premier = poserBaril(boss, 0, 0);
  poserBaril(boss, 20, 0);
  poserBaril(boss, 50, 0);
  const loin = poserBaril(boss, 300, 0);
  jeu.exploserBaril(scene, boss, premier, 1000);
  assert.deepEqual(boss.barils, [loin]);
  assert.equal(boss.salle.generateurs[0].coups, 0);
});

test("une frappe de biais reste libre et sa portée est limitée", () => {
  // Le joueur peut rater son tir même si le générateur est à portée.
  for (const detruits of [0, 1, 2]) {
    const { boss, scene } = creerCombat(detruits);
    const generateur = boss.salle.generateurs[detruits];
    if (detruits) boss.salle.tapis[generateur.tapis].sens = Math.sign(generateur.x);
    boss.salle.tapis.haut.course = 3.2;
    const baril = poserBaril(boss, 0, -200);
    placerDerriere(scene, baril, generateur.but, detruits === 2 ? -0.85 : 0.85);
    jeu.frapperBaril(scene, boss, baril);
    assert.equal(baril.but, null);
    assert.ok(Math.hypot(baril.vx, baril.vy) / jeu.FONDERIE_BARIL.frein <= 251);
  }
});

test("le tapis reprend un baril à cheval sur son bord", () => {
  // Le centre du baril dépasse encore de dix pixels.
  const { boss, scene } = creerCombat();
  const baril = poserBaril(boss, -410, -145);
  avancer(scene, boss, 500);
  assert.ok(baril.solX > -380 && baril.solY < -190);
});

test("sans levier, un tapis du gouffre ramène le baril vers la salle", () => {
  for (const detruits of [1, 2]) {
    const { boss, scene } = creerCombat(detruits);
    const { but } = boss.salle.generateurs[detruits];
    poserBaril(boss, but.x, but.y);
    avancer(scene, boss, 6000);
    assert.equal(boss.salle.generateurs[detruits].coups, 0);
    assert.equal(boss.barils.length, 1);
    assert.ok(Math.abs(boss.barils[0].solX) < 190);
  }
});

test("un levier laisse assez de temps pour livrer un baril, puis revient en arrière", () => {
  for (const detruits of [1, 2]) {
    const { boss, scene } = creerCombat(detruits);
    const generateur = boss.salle.generateurs[detruits];
    const tapis = boss.salle.tapis[generateur.tapis];
    const reglage = jeu.FONDERIE_LEVIERS.find((levier) => levier.tapis === generateur.tapis);
    const levier = { ...reglage, solX: reglage.x, solY: reglage.y, arme: true, angle: 0, reste: 0, image: { setFrame() {}, setDepth() {} } };
    boss.machines = { leviers: [levier] };
    scene.joueur.x = reglage.x;
    scene.joueur.y = reglage.y - PIED;
    jeu.frapperLevier(scene, boss, levier);
    assert.equal(tapis.sens, Math.sign(generateur.x));
    // Un deuxième coup sans s’éloigner ne doit pas annuler le premier.
    jeu.frapperLevier(scene, boss, levier);
    assert.equal(tapis.sens, Math.sign(generateur.x));
    // Du levier au tapis des livraisons, puis du tapis au générateur.
    const marche = Math.hypot(reglage.x + 110, reglage.y + 270) / VITESSE_MARCHE;
    const trajet = (Math.abs(generateur.x) - 150 - Math.abs(generateur.but.x)) / tapis.vitesse;
    assert.ok(1000 * (marche + trajet + 2) < jeu.FONDERIE_LEVIER.tenue);
    for (let t = 0; t <= jeu.FONDERIE_LEVIER.tenue; t += 16) jeu.avancerLeviers(scene, boss, 16);
    assert.equal(tapis.sens, jeu.FONDERIE_TAPIS[generateur.tapis].sens);
  }
});

test("la presse ouest reprend entre deux livraisons même avec le levier actif", () => {
  const { scene, boss } = creerCombat(1);
  const presse = { ...jeu.FONDERIE_PRESSES[1], y: 0, etat: "repos", temps: 0 };
  boss.machines = { leviers: [{ tapis: "ouest", reste: 18000 }] };
  const baril = poserBaril(boss, 0, 0);
  baril.etat = "lance";
  baril.but = boss.salle.generateurs[1].but;
  jeu.avancerPresse(scene, boss, presse, 2000, 2000);
  assert.equal(presse.etat, "repos");
  boss.barils.pop();
  let chocs = 0;
  scene.sonCombat = (nom) => { if (nom === "fonderiePresse") chocs++; };
  for (let t = 0; t < 8000; t += 16) jeu.avancerPresse(scene, boss, presse, 16, t + 2000);
  assert.equal(chocs, 2);
});

test("un joueur qui marche évite chaque machine sans dash", () => {
  const { alerte, chute, demiY } = jeu.FONDERIE_PRESSE;
  assert.ok(VITESSE_MARCHE * ((alerte + chute) / 1000 - REACTION) > demiY);
  const { verrou, rayon } = jeu.FONDERIE_PINCE;
  assert.ok(VITESSE_MARCHE * ((verrou + jeu.FONDERIE_PINCE.chute) / 1000 - REACTION) > rayon);
  // L’aimant tire toujours moins fort que la marche.
  assert.ok(jeu.FONDERIE_AIMANT.joueur < VITESSE_MARCHE * 0.6);
});

test("chaque scie reste sur le plancher et part arrêtée au bout de son rail", () => {
  for (const scie of jeu.FONDERIE_SCIES) {
    const depart = jeu.placeScie(scie, 0);
    const ensuite = jeu.placeScie(scie, 100);
    assert.ok(Math.hypot(ensuite.x - depart.x, ensuite.y - depart.y) < 10);
    for (let t = 0; t < scie.duree; t += 50) {
      const { x, y } = jeu.placeScie(scie, t);
      assert.ok(Math.abs(x) + jeu.FONDERIE_SCIE.rayonX < 500 && y > -200 && y < 480);
    }
  }
});

test("la salle retient le joueur et le trou ne le garde jamais", () => {
  const { boss, scene } = creerCombat(1);
  const { joueur } = scene;
  for (let angle = 0; angle < 6.2; angle += 0.4) {
    joueur.x = jeu.FONDERIE_TROU.x + 60 * Math.cos(angle);
    joueur.y = jeu.FONDERIE_TROU.y + 40 * Math.sin(angle) - PIED;
    jeu.retenirJoueurFonderie(scene, boss, 16, 0);
    assert.equal(jeu.dansLeTrou(boss.salle, joueur.x, joueur.y + PIED), false);
    assert.ok(joueur.y + PIED <= jeu.FONDERIE_SALLE.bas);
  }
  Object.assign(joueur, { x: 5000, y: -5000 });
  jeu.retenirJoueurFonderie(scene, boss, 16, 0);
  assert.equal(joueur.x, jeu.FONDERIE_SALLE.droite);
  assert.equal(joueur.y + PIED, jeu.FONDERIE_SALLE.haut);
});

test("un baril oublié par terre s’allume, mais jamais sur un tapis en marche", () => {
  const { boss } = creerCombat();
  const oublie = poserBaril(boss, -300, 0);
  const porte = poserBaril(boss, 0, jeu.FONDERIE_TAPIS.haut.y);
  const { meche, allume } = jeu.FONDERIE_BARIL;
  let fini = 0;
  for (let t = 0; t <= meche + allume + 100 && !fini; t += 100) {
    if (jeu.brulerMeche(boss, oublie, 100)) fini = t;
    assert.equal(jeu.brulerMeche(boss, porte, 100), false);
  }
  assert.ok(fini >= meche + allume - 100);
});

test("chaque générateur détruit fait avancer la phase et le dernier la termine", () => {
  const { boss, scene } = creerCombat();
  const etats = [];
  for (let rang = 0; rang < 3; rang++) {
    boss.salle.generateurs[rang].eveille = true;
    for (let coup = 0; coup < jeu.FONDERIE_COUPS; coup++) jeu.toucherGenerateur(scene, boss, rang);
    // Un baril en retard ne compte pas deux fois.
    jeu.toucherGenerateur(scene, boss, rang);
    etats.push(boss.etat);
  }
  assert.deepEqual(etats, ["bascule", "bascule", "rupture"]);
  assert.equal(boss.pv, 0);
  assert.ok(boss.salle.trou && boss.salle.tapis.ouest.coupe);
});

test("rien ne blesse le joueur pendant une scène", () => {
  const { boss, scene } = creerCombat();
  boss.cinematique = true;
  assert.equal(jeu.blesserParFonderie(scene, boss, jeu.FONDERIE_DEGATS.presse, 0, 0, 1000), false);
  boss.cinematique = false;
  assert.equal(jeu.blesserParFonderie(scene, boss, jeu.FONDERIE_DEGATS.presse, 0, 0, 1000), true);
});

function creerPasserelles() {
  // Reprend le plan du puits, sans images.
  const tuiles = [];
  jeu.PUITS_PLAN.forEach((ligne, rang) => [...ligne].forEach((signe, colonne) => {
    if (signe !== ".") tuiles.push({ colonne, rang, etat: "solide", groupe: /[a-z]/i.test(signe) ? signe : null, vanne: /[1-4]/.test(signe), ...jeu.placeTuile(colonne, rang) });
  }));
  return tuiles;
}

test("la lave ne sort que des grilles intactes, même quand le joueur est sur une dalle pleine", () => {
  // Deux grilles intactes, deux dalles pleines et une grille effondrée.
  const image = new Proxy({}, { get: () => () => image });
  const scene = { add: image, joueur: { x: 0, y: -PIED } };
  const tuiles = [0, 1, 2, 3, 0].map((modele, i) => ({
    modele, x: (i - 2) * 160, y: 0, etat: i === 4 ? "vide" : "solide",
  }));
  const coeur = { tuiles, attaques: [], fermees: 3 };
  jeu.lancerEruptions(scene, coeur);
  assert.deepEqual(coeur.attaques.map((a) => a.x).sort((a, b) => a - b), [-320, 160]);
  coeur.attaques = [];
  coeur.fermees = 0;
  scene.joueur.x = 160;
  jeu.lancerEruptions(scene, coeur);
  assert.equal(coeur.attaques[0].x, 160);
  assert.equal(coeur.attaques[0].ronde, true);
});

test("les effondrements laissent toujours un chemin entre le joueur et les quatre vannes", () => {
  for (let essai = 0; essai < 300; essai++) {
    let tuiles = creerPasserelles();
    assert.equal(tuiles.filter((tuile) => tuile.vanne).length, 4);
    for (let vague = 0; vague < 3; vague++) {
      const joueur = tuiles[Math.floor(Math.random() * tuiles.length)];
      const tombes = jeu.groupesEffondrables(tuiles, 2, joueur);
      tuiles = tuiles.filter((tuile) => !tombes.includes(tuile.groupe));
      assert.ok(tuiles.includes(joueur));
      assert.ok(jeu.passerellesReliees(tuiles));
      assert.equal(tuiles.filter((tuile) => tuile.vanne).length, 4);
    }
  }
});

test("une éruption s’évite en marchant et la vanne ne ramène pas le joueur dedans", () => {
  const { alerte, rayon } = jeu.COEUR_ERUPTION;
  assert.ok(VITESSE_MARCHE * (alerte / 1000 - REACTION) > rayon);
  assert.ok(jeu.VANNE.rayon < rayon);
});

test("chaque vanne demande quatre secondes et le Cœur conserve ses trois attaques", () => {
  assert.equal(jeu.VANNE.duree, 4000);
  assert.deepEqual(Object.keys(jeu.COEUR_RYTHMES).sort(), ["artere", "eruption", "jet"]);
});

test("une tourelle au deuxième vérin, puis une seule à la fois au hasard", () => {
  const { scene, boss } = creerCombat();
  scene.add = new Proxy({}, { get: () => () => scene.add });
  const verins = Array.from({ length: 4 }, () => ({ pv: 1, colere: 0 }));
  boss.halle = { ennemis: [], verins, renfort: 0 };
  boss.ouvrier = { x: 0 };
  const ennemis = boss.halle.ennemis;
  jeu.blesserVerin(scene, boss, verins[3], 1, 0, 0);
  for (let i = 0; i < 6; i++) jeu.appelerRenfort(scene, boss, 3000, () => 0.6);
  assert.equal(ennemis.length, 4);
  assert.equal(ennemis.filter(e => e.sorte === "drone").length, 1);
  assert.ok(!ennemis.some(e => e.sorte === "tourelle"));
  jeu.blesserVerin(scene, boss, verins[1], 1, 0, 0);
  assert.equal(ennemis[4].sorte, "tourelle");
  ennemis.splice(0, 4);
  jeu.appelerRenfort(scene, boss, 3000, () => 0.99);
  assert.equal(ennemis.filter(e => e.sorte === "tourelle").length, 1);
  ennemis.length = 0;
  jeu.appelerRenfort(scene, boss, 3000, () => 0);
  assert.equal(ennemis[0].sorte, "ouvrier");
  jeu.appelerRenfort(scene, boss, 3000, () => 0.99);
  assert.equal(ennemis[1].sorte, "tourelle");
});

test("le robot vise et détruit les quatre vérins au poing même avec un défenseur en vie", () => {
  const { scene, boss } = creerCombat();
  scene.add = new Proxy({}, { get: () => () => scene.add });
  const verins = Array.from({ length: 4 }, (_, i) => ({
    x: i * 500, y: 0, demiX: 112, demiY: 34, pv: jeu.VERIN_PV, colere: 0,
  }));
  boss.halle = { verins, ennemis: [{ x: -800, y: 0, pv: 2 }], objets: [], mains: [] };
  boss.pv = 4 * jeu.VERIN_PV;
  scene.touches = { D: {}, Q: {}, Z: {}, S: {}, RIGHT: {}, LEFT: {}, UP: {}, DOWN: {} };
  for (const verin of verins) {
    boss.ouvrier = { x: verin.x - 180, y: 0, vise: Math.PI };
    for (let pv = jeu.VERIN_PV; pv > 0; pv--) {
      jeu.viserOuvrier(scene, boss);
      assert.equal(boss.ouvrier.cibleProche, true);
      jeu.donnerPoing(scene, boss);
      assert.equal(verin.pv, pv - 1);
    }
  }
  assert.equal(boss.pv, 0);
  assert.equal(boss.etat, "percee");
});

test("l’Ouvrier de Fer s’arrête quand il surchauffe, puis repart à froid", () => {
  const boss = { ouvrier: { chaleur: 0, calme: 0, surchauffe: 0, bouclier: true, x: 0, y: 0 } };
  const { maximum, surchauffe } = jeu.OUVRIER_CHALEUR;
  const chaleur = jeu.OUVRIER_GESTES.marteau.chaleur;
  const coups = Math.ceil(maximum / chaleur);
  for (let i = 1; i < coups; i++) jeu.chaufferOuvrier({}, boss, chaleur);
  assert.equal(boss.ouvrier.surchauffe, 0);
  jeu.chaufferOuvrier({}, boss, chaleur);
  assert.equal(boss.ouvrier.surchauffe, surchauffe);
  assert.equal(boss.ouvrier.bouclier, false);
  jeu.refroidirSurchauffe({}, boss, surchauffe);
  assert.equal(boss.ouvrier.chaleur, 0);
});

test("la course se gagne en marchant, avec un dash par vide", () => {
  const vides = jeu.COURSE_TRONCONS.length - 1;
  const marche = (jeu.longueurCourse() - jeu.COURSE.depart) / VITESSE_MARCHE * 1000;
  // Il reste plus de six secondes pour éviter les pièges.
  assert.ok(marche + 6000 < jeu.COURSE.temps);
  // Un dash de base parcourt 120 pixels et se recharge en quatre secondes.
  assert.ok(jeu.COURSE.vide + 2 * jeu.COURSE.marge < 120);
  for (const troncon of jeu.COURSE_TRONCONS.slice(1, vides)) assert.ok(troncon * jeu.COURSE.tuile / VITESSE_MARCHE * 1000 >= 4000);
  // Ce qui s’effondre derrière avance moins vite que le joueur.
  assert.ok(jeu.COURSE_FRONT.vitesse < VITESSE_MARCHE);
});

test("les cinq sauts et tous les pièges de la fuite passent sans dégâts avec le dash de base", () => {
  // On reste sur la rangée du bas et on attend une ouverture avant chaque jet.
  for (const delta of [16, 20, 33, 50]) {
    const { scene, boss } = creerCombat();
    const image = new Proxy({}, { get: () => () => image });
    Object.assign(scene, {
      add: image, tweens: image, prairie: image, scale: { width: 1152, height: 648 },
      competences: {}, prochainDash: 0, dashRestant: 0, rechargeDash: 4000,
    });
    Object.assign(scene.cameras.main, { worldView: { x: 0, width: 1152 }, setBackgroundColor() {} });
    scene.joueur.setPosition = function (x, y) {
      // Reproduit le placement de Phaser au départ.
      this.x = x;
      this.y = y;
    };
    Object.assign(boss, { dessin: image, ombre: image, boums: [], etat: "course" });
    jeu.creerCourse(scene, boss);
    const { joueur } = scene;
    const { course } = boss;
    const jet = jeu.COURSE_JET;
    let saut = 1;
    while (boss.etat === "course" && course.temps < jeu.COURSE.temps) {
      const temps = course.temps;
      const bord = jeu.debutTroncon(saut) - jeu.COURSE.vide;
      let dx = 1;
      const dy = joueur.y + PIED < 295 ? 1 : 0;
      // Le dernier tuyau tombe dans le troisième vide. On le laisse passer avant de sauter.
      if (saut === 3 && joueur.x > bord - 55 && course.pieges.some((p) => p.sorte === "tuyau" && p.x > bord && p.etat === "alerte")) dx = 0;
      // Le dernier marteau se déclenche juste avant le quatrième vide.
      if (saut === 4 && joueur.x >= bord - 23 && course.pieges.some((p) => p.sorte === "marteau" && p.x > bord && p.etat === "alerte")) dx = 0;
      const dash = dx && saut < jeu.COURSE_TRONCONS.length && joueur.x >= bord - 23 && temps >= scene.prochainDash;
      if (dash) saut++;
      for (const piege of course.pieges) {
        const distance = piege.x - joueur.x;
        if (piege.sorte !== "jet" || distance < 45 || distance > 60) continue;
        const age = piege.temps % jet.cycle;
        if (age > jet.alerte - 460 && age < jet.alerte + jet.active) dx = 0;
      }
      jeu.actualiserDash(scene, temps, dx, dy, false, dash);
      if (dx || dy || joueur.enDash) jeu.avancerJoueur(scene, dx, dy, delta, []);
      jeu.avancerCourse(scene, boss, delta, temps);
      assert.equal(joueur.pv, 100, `pas de ${delta} ms, t=${temps}, x=${joueur.x}`);
    }
    assert.equal(saut, 6);
    assert.equal(boss.etat, "atteint");
  }
});

test("dans les huit directions, le ciblage automatique aligne la pose, le poing et le lancer", () => {
  // Un deuxième vérin placé derrière le pilote ne doit pas recevoir le coup.
  for (let i = 0; i < 8; i++) {
    const { scene, boss } = creerCombat();
    const angle = i * Math.PI / 4;
    const x = 180 * Math.cos(angle);
    const y = 126 * Math.sin(angle);
    const cible = { x, y, pv: 24, colere: 0, demiX: 112, demiY: 34 };
    const derriere = { ...cible, x: -x * 1.1, y: -y * 1.1 };
    boss.halle = { ennemis: [], verins: [cible, derriere], objets: [], tirs: [], mains: [] };
    const pilote = boss.ouvrier = { x: 0, y: 0, temps: 0, sens: 1 };
    // Aucune souris n’est nécessaire.
    scene.touches = { D: {}, Q: {}, Z: {}, S: {}, RIGHT: {}, LEFT: {}, UP: {}, DOWN: {} };
    boss.halle.verins.reverse();
    jeu.viserOuvrier(scene, boss);
    const pose = jeu.poseOuvrier(pilote);
    assert.equal(pose.cle, i % 4 === 0 ? "fonderie-mecha" : i < 4 ? "fonderie-mecha-face" : "fonderie-mecha-dos");
    assert.equal(pose.miroir, i >= 3 && i <= 5);
    assert.equal(pose.dessin, i % 2 ? 68 : 16);
    jeu.donnerPoing(scene, boss);
    assert.equal(cible.pv, 23);
    assert.equal(derriere.pv, 24);
    const caisse = pilote.charge = { hauteur: 0 };
    jeu.lancerCharge(scene, boss);
    assert.ok(Math.abs(caisse.vx - 6 * x) < 0.01 && Math.abs(caisse.vy - 6 * y) < 0.01);
    boss.halle.verins = [];
    scene.touches.Z.isDown = true;
    jeu.viserOuvrier(scene, boss);
    assert.equal(jeu.poseOuvrier(pilote).cle, "fonderie-mecha-dos");
  }
});

test("les coups de poing automatiques et manuels laissent le robot refroidir", () => {
  // Le même ennemi reste à portée pendant les deux lectures des commandes.
  const { scene, boss } = creerCombat();
  const pilote = boss.ouvrier = { x: 0, y: 0, vise: 0, chaleur: 0, geste: null };
  boss.halle = { ennemis: [{ x: 0, y: -90 }], verins: [], mains: [] };
  boss.touchesOuvrier = { E: {} };
  scene.touches = { D: {}, Q: {}, Z: {}, S: {}, RIGHT: {}, LEFT: {}, UP: {}, DOWN: {} };
  let clic = false;
  scene.input = { activePointer: { leftButtonDown: () => clic, rightButtonDown: () => false } };
  jeu.viserOuvrier(scene, boss);
  jeu.commanderOuvrier(scene, boss, 16);
  assert.equal(pilote.vise, -Math.PI / 2);
  assert.equal(pilote.geste, "poing");
  assert.equal(pilote.chaleur, 0);
  Object.assign(pilote, { chaleur: 95, calme: 600, geste: null });
  jeu.commanderOuvrier(scene, boss, 16);
  assert.equal(pilote.geste, "poing");
  assert.ok(pilote.chaleur < 95);
  pilote.geste = null;
  clic = true;
  jeu.commanderOuvrier(scene, boss, 16);
  assert.equal(pilote.geste, "poing");
  assert.equal(pilote.surchauffe || 0, 0);
  assert.equal(pilote.calme, 600);
});

test("la main attend quatre secondes après le deuxième vérin et laisse finir les tirs", () => {
  const { scene, boss } = creerCombat();
  const halle = { prochaineMain: 4000, verins: [{ pv: 0 }, { pv: 1 }], mains: [], ennemis: [], tirs: [] };
  boss.halle = halle;
  jeu.avancerMains(scene, boss, 60000, 60000);
  assert.equal(halle.prochaineMain, 4000);
  halle.verins[1].pv = 0;
  jeu.avancerMains(scene, boss, 3990, 63990);
  assert.equal(halle.prochaineMain, 10);
  halle.tirs.push({ etat: "file", renvoye: false });
  jeu.avancerMains(scene, boss, 20, 64010);
  assert.equal(halle.mains.length, 0);
  assert.equal(jeu.voieLibreHalle(halle), false);
  halle.tirs[0].renvoye = true;
  assert.equal(jeu.voieLibreHalle(halle), true);
});

test("aux deux derniers vérins, les défenseurs laissent esquiver la main et la vapeur", () => {
  for (const brises of [2, 3]) {
    const { boss } = creerCombat();
    const verins = Array.from({ length: 4 }, (_, i) => ({ pv: i < brises ? 0 : 28, phase: "calme" }));
    const halle = { verins, prochaineMain: 3000, prochaineAttaque: boss.age, ennemis: [], mains: [], tirs: [] };
    boss.halle = halle;
    const drone = { degats: "boulet" };
    assert.equal(jeu.peutAttaquerHalle(boss, drone), true);
    halle.mains.push({ etat: "verrou" });
    assert.equal(jeu.peutAttaquerHalle(boss, drone), false);
    halle.mains.pop();
    verins[3].phase = "alerte";
    assert.equal(jeu.peutAttaquerHalle(boss, drone), false);
    verins[3].phase = "calme";
    halle.ennemis.push({ etat: "frappe", degats: "boulet" });
    assert.equal(jeu.peutAttaquerHalle(boss, drone), false);
    assert.equal(jeu.voieLibreHalle(halle), false);
  }
});

test("le poing de base repousse moins loin et moins haut que le marteau", () => {
  const { scene, boss } = creerCombat();
  for (const geste of ["poing", "marteau"]) {
    const ennemi = { sorte: "ouvrier", x: 0, y: 0, hauteur: 0, pv: 3 };
    jeu.frapperEnnemi(scene, boss, ennemi, 1, 0, geste);
    let sommet = 0;
    for (let t = 0; t < 2000; t += 16) {
      if (jeu.volerCorps(ennemi, 16)) break;
      sommet = Math.max(sommet, ennemi.hauteur);
    }
    assert.equal(ennemi.pv, 2);
    if (geste === "poing") {
      assert.ok(ennemi.x > 100 && ennemi.x < 190);
      assert.ok(sommet < 50);
    } else {
      assert.ok(ennemi.x > 600 && sommet > 130);
    }
  }
});

test("projeter un robot dans un groupe ne bloque pas la halle sur le même impact", () => {
  // Le temps reste à zéro pendant le bref arrêt sur image du choc.
  const { scene, boss } = creerCombat();
  const image = new Proxy({}, { get: () => () => image });
  scene.add = image;
  boss.ombre = image;
  boss.halle = { ennemis: [], verins: [], renfort: 5000 };
  boss.ouvrier = { x: -300, y: 0 };
  const premier = jeu.creerRobot(scene, boss, "ouvrier", 0, 0);
  for (const x of [30, 40, 50]) jeu.creerRobot(scene, boss, "ouvrier", x, 0);
  jeu.projeter(premier, 0, 1080, 60);
  let avance = 0;
  for (let i = 0; i < 80; i++) {
    const delta = boss.gel > 0 ? 0 : 20;
    if (!delta) boss.gel -= 20;
    avance += delta;
    jeu.avancerEnnemisHalle(scene, boss, delta, avance);
  }
  assert.ok(avance > 1000, `seulement ${avance} ms de jeu sur 1600 ms`);
  assert.ok(boss.halle.ennemis.every((e) => e.etat !== "vole"));
});

test("les films de la Fonderie sont présents", () => {
  for (const nom of ["intro", "broyeur", "coeur", "alarme", "fin"]) {
    assert.ok(jeu.FONDERIE_FILMS[nom] > 0);
    assert.ok(existsSync("assets/videos/fonderie-" + nom + "-pixel.mp4"));
  }
});
