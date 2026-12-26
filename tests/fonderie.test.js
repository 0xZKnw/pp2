const { test } = require("node:test");
const assert = require("node:assert/strict");
const { existsSync } = require("node:fs");
const { lireScripts } = require("./sources.js");
const { runInNewContext } = require("node:vm");

const jeu = runInNewContext(`
  // Le test suit les règles du boss sans dessin ni son.
  const Phaser = { Math: { Angle: { Wrap: (angle) => Math.atan2(Math.sin(angle), Math.cos(angle)) } } };
  function exposer() {}
  function semerGrains() {}
  function brancherMarionnette() {}
  function dessinerCercleDanger() {}
  function infligerDegatsJoueur(joueur, degats) { joueur.pv -= degats; }
  function degatsBoss(scene, degats) { return degats; }
  const document = { getElementById: () => ({ classList: { toggle() {} } }) };
` + lireScripts("boss/fonderie-salle", "boss/fonderie-barils", "boss/fonderie-machines", "boss/fonderie-ennemis", "boss/fonderie-halle", "boss/fonderie-ouvrier", "boss/fonderie-coeur", "boss/fonderie-course", "boss/fonderie") + `
  creverPlancher = (scene, boss) => { boss.salle.trou = {}; };
  coulerIlot = (scene, boss) => { boss.salle.tapis.ouest.enMarche = false; boss.salle.tapis.ouest.coupe = true; };
  retirerBaril = (scene, boss, baril) => { boss.barils.splice(boss.barils.indexOf(baril), 1); };
  ajouterBoumFonderie = () => {};
  dessinerDirection = () => {};
  dessinerBaril = () => {};
  ajouterVapeur = () => {};
  ({
    FONDERIE_SALLE, FONDERIE_TAPIS, FONDERIE_GENERATEURS, FONDERIE_COUPS, FONDERIE_DEPOTS, FONDERIE_BARIL, FONDERIE_PRESSE, FONDERIE_SCIE, FONDERIE_SCIES, FONDERIE_PINCE,
    FONDERIE_AIMANT, FONDERIE_LEVIER, FONDERIE_LEVIERS, FONDERIE_TROU, FONDERIE_FILMS, FONDERIE_LIVRAISON, FONDERIE_DEGATS,
    frapperBaril, avancerBarils, toucherGenerateur, frapperLevier, avancerLeviers, retenirJoueurFonderie, dansLeTrou, placeScie, attirerVersAimant, tapisSous, blesserParFonderie, brulerMeche,
    OUVRIER_CHALEUR, OUVRIER_GESTES, PUITS, PUITS_PLAN, VANNE, COEUR_ERUPTION, COEUR_RYTHMES, COURSE, COURSE_TRONCONS, COURSE_FRONT,
    chaufferOuvrier, refroidirSurchauffe, placeTuile, groupesEffondrables, passerellesReliees, longueurCourse,
  })`);
const VITESSE_MARCHE = 240;
const REACTION = 0.2;
const PIED = jeu.FONDERIE_SALLE.pied;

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
  const boss = { detruits, age: 10000, pv: 6 - 2 * detruits, cinematique: false, barils: [], salle: { tapis, generateurs, trou: detruits ? {} : null }, dessin: graphique, ombre: graphique };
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
      for (const ecart of [-0.4, 0, 0.4]) {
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
  // L’onde du Cœur se passe au dash : elle attend au moins le temps de sa recharge.
  for (const rythme of jeu.COEUR_RYTHMES.pulsation) assert.ok(rythme === 0 || rythme >= 4000);
});

test("l’Ouvrier de Fer s’arrête quand il surchauffe, puis repart à froid", () => {
  const boss = { ouvrier: { chaleur: 0, calme: 0, surchauffe: 0, bouclier: true, x: 0, y: 0 } };
  const { maximum, surchauffe } = jeu.OUVRIER_CHALEUR;
  const coups = Math.ceil(maximum / jeu.OUVRIER_GESTES.poing.chaleur);
  for (let i = 1; i < coups; i++) jeu.chaufferOuvrier({}, boss, jeu.OUVRIER_GESTES.poing.chaleur);
  assert.equal(boss.ouvrier.surchauffe, 0);
  jeu.chaufferOuvrier({}, boss, jeu.OUVRIER_GESTES.poing.chaleur);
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

test("les films de la Fonderie sont présents", () => {
  for (const nom of ["intro", "broyeur", "coeur", "alarme", "fin"]) {
    assert.ok(jeu.FONDERIE_FILMS[nom] > 0);
    assert.ok(existsSync("assets/videos/fonderie-" + nom + "-pixel.mp4"));
  }
});
