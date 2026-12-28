const { test } = require("node:test");
const assert = require("node:assert/strict");
const { lireScripts } = require("./sources.js");
const { runInNewContext } = require("node:vm");

const jeu = runInNewContext(lireScripts("boss/pilon-ondes", "boss/pilon-arene", "boss/pilon", "boss/pilon-coop") + `
  // Le test suit les règles du boss sans dessin ni son.
  const souffleBoss = Object;
  const dissiperEffet = Object;
  ({
    PILON_ARENE, PILON_ONDE, PILON_FRAPPE, PILON_BOND, PILON_AIMANT, PILON_MANCHES, PILON_ATTAQUES, PILON_SURCHAUFFE, PILON_ECART_PLEINES,
    PILON_ARRIVEE, PILON_CHAINE, PILON_REGARDS, PILON_GESTES, PILON_TETES, PILON_PV, PILON_PIED, PILON_PIED_JOUEUR, PILON_APLAT,
    creerPassages, ondeTouche, instantsPiliers, choisirAttaquePilon, pilonVulnerable, dureesFrappe, preparerOnde, sortiePilon, degagerJoueursPilon, PILON_LOURDE, resumerPilon, lireOndePilon, placerPiliers, ciblePilon, rassemblerDansArene, frapperPilon, pleinePossible, pointDeChutePilon,
    porteeSol, yeuxAllumes, retenirDansCloture, choisirDecharges, distanceSegment,
  })`);
const VITESSE_MARCHE = 240;
const REACTION = 0.2;

function creerBoss(etat, etatTemps) {
  // Prépare une presse posée au sol, sans image.
  return { etat, etatTemps, coeurFrappe: false, coups: 0, pv: jeu.PILON_PV, chauffe: 0, age: 100000, dernierePleine: -Infinity, hauteurSaut: 0, prochainRicochet: Infinity };
}

test("les passages d’une onde laissent passer et le reste blesse", () => {
  const onde = { x: 0, y: 0, rayon: 306, demi: jeu.PILON_ONDE.demi, passages: jeu.creerPassages(3, 0) };
  assert.equal(jeu.ondeTouche(onde, 300, 300, 0), false);
  assert.equal(jeu.ondeTouche(onde, 300, -300, 0), true);
  assert.equal(jeu.ondeTouche(onde, 300, -200, 0), false);
  const pleine = { ...onde, passages: jeu.creerPassages(0, 0) };
  assert.equal(jeu.ondeTouche(pleine, 300, 300, 0), true);
});

test("on rejoint toujours un passage en marchant avant l’onde", () => {
  const annonces = [jeu.PILON_BOND.verrou];
  for (let manche = 0; manche < 3; manche++) {
    const { montee, tenue } = jeu.dureesFrappe(manche, 0, 4);
    annonces.push(montee + tenue + jeu.PILON_FRAPPE.chute);
  }
  for (const annonce of annonces) {
    for (let portee = 180; portee <= jeu.PILON_ARENE.x; portee += 20) {
      // Au pire, le joueur se tient à mi-chemin entre deux passages.
      const trajet = (Math.PI / 4 - jeu.PILON_ONDE.demi) * portee;
      const temps = annonce / 1000 + (portee - jeu.PILON_ONDE.depart) / jeu.PILON_ONDE.vitesse;
      assert.ok(trajet / VITESSE_MARCHE + REACTION < temps, annonce + " ms à " + portee);
    }
  }
});

test("dans une rafale, on suit les passages en marchant à mi-distance", () => {
  for (let manche = 0; manche < 3; manche++) {
    const { montee, tenue } = jeu.dureesFrappe(manche, 1, 4);
    const intervalle = (jeu.PILON_FRAPPE.reprise.choc + montee + tenue + jeu.PILON_FRAPPE.chute) / 1000;
    assert.ok(jeu.PILON_ONDE.decalage * 400 / VITESSE_MARCHE < intervalle, "manche " + manche);
  }
});

test("une onde pleine s’annonce plus longtemps et avance moins vite", () => {
  const pleine = jeu.dureesFrappe(2, 3, 0);
  const brisee = jeu.dureesFrappe(2, 3, 4);
  assert.ok(pleine.montee + pleine.tenue > brisee.montee + brisee.tenue);
  assert.ok(jeu.PILON_ONDE.vitessePleine < jeu.PILON_ONDE.vitesse);
});

test("les ondes lourdes sont lentes, avec peu de passages très espacés", () => {
  const { lourdes, gouffres, rafale } = jeu.PILON_ATTAQUES;
  assert.ok(lourdes.lourde && gouffres.lourde && !rafale.lourde);
  assert.ok(Math.max(...lourdes.ondes) <= 2 && Math.max(...gouffres.ondes) === 1);
  assert.ok(jeu.PILON_LOURDE.vitesse < jeu.PILON_ONDE.vitesse);
  assert.ok(jeu.PILON_LOURDE.decalage > 3 * jeu.PILON_ONDE.decalage);
  assert.equal(jeu.preparerOnde(2, 0, true).vitesse, jeu.PILON_LOURDE.vitesse);
});

test("on court d’un passage lourd au suivant sans dash", () => {
  const { montee, tenue, choc } = jeu.dureesFrappe(2, 1, 1, true);
  const intervalle = (montee + tenue + choc + jeu.PILON_FRAPPE.chute) / 1000;
  const trajet = (jeu.PILON_LOURDE.decalageUnique - 2 * jeu.PILON_LOURDE.demi) * 400;
  assert.ok(trajet / VITESSE_MARCHE + REACTION < intervalle);
  // Même entré par le bord d’un passage unique, on rejoint le bord du suivant à distance moyenne de la presse.
  assert.ok(jeu.PILON_LOURDE.decalageUnique * 260 / VITESSE_MARCHE + REACTION < intervalle);
  assert.ok(intervalle > jeu.dureesFrappe(2, 1, 2, true).montee / 1000 + 1);
  // Le premier passage reste accessible depuis toute l’arène.
  for (let portee = 180; portee <= jeu.PILON_ARENE.x; portee += 20) {
    const premier = (jeu.PILON_LOURDE.premier - jeu.PILON_LOURDE.demi) * portee / VITESSE_MARCHE;
    const temps = (montee + tenue + jeu.PILON_FRAPPE.chute) / 1000 + (portee - jeu.PILON_ONDE.depart) / jeu.PILON_LOURDE.vitesse;
    assert.ok(premier + REACTION < temps, "portée " + portee);
  }
});

test("la presse n’est jamais solide en vol", () => {
  const boss = { ...creerBoss("combat", 0), solide: false, enVol: true, x: 0, y: 0, displayWidth: 200, displayHeight: 200, arene: { x: 0, y: 100 } };
  const scene = { joueur: { x: 900, y: 0, pv: 10, displayWidth: 68, displayHeight: 68 } };
  jeu.degagerJoueursPilon(scene, boss, 16);
  assert.equal(boss.solide, false);
  boss.enVol = false;
  jeu.degagerJoueursPilon(scene, boss, 16);
  assert.equal(boss.solide, true);
});

test("la presse pousse le joueur hors de son corps sans le faire sortir de l’arène", () => {
  const joueur = { pv: 10, displayWidth: 68, displayHeight: 68 };
  for (let degre = 0; degre < 360; degre += 15) {
    const angle = degre * Math.PI / 180;
    const pied = jeu.pointDeChutePilon({ x: 0, y: 0 }, Math.cos(angle) * 5000, Math.sin(angle) * 5000);
    const boss = { ...creerBoss("combat", 0), solide: false, x: pied.x, y: pied.y - jeu.PILON_PIED, displayWidth: 200, displayHeight: 200, arene: { x: 0, y: 0 } };
    for (const [dx, dy] of [[0, 0], [90, 0], [-90, 0], [0, 90], [0, -120]]) {
      Object.assign(joueur, { x: boss.x + dx, y: boss.y + dy });
      boss.solide = false;
      for (let image = 0; image < 14 && !boss.solide; image++) jeu.degagerJoueursPilon({ joueur }, boss, 16.7);
      assert.ok(boss.solide, "coincé à " + degre + "°");
      const ecart = Math.hypot(joueur.x / (jeu.PILON_ARENE.x - jeu.PILON_ARENE.marge), (joueur.y + jeu.PILON_PIED_JOUEUR) / (jeu.PILON_ARENE.y - jeu.PILON_ARENE.marge));
      assert.ok(ecart <= 1, "dehors à " + degre + "°");
    }
  }
});

test("on sort à pied de la zone d’un bond et de l’aimant", () => {
  assert.ok(jeu.PILON_BOND.rayon / VITESSE_MARCHE < jeu.PILON_BOND.verrou / 1000);
  const { montee, attraction, rayon, vitesse } = jeu.PILON_AIMANT;
  assert.ok(vitesse < VITESSE_MARCHE / 2);
  // Le joueur part contre la presse, à cent pixels du centre.
  const sortie = (montee / 1000 - REACTION) * VITESSE_MARCHE + attraction / 1000 * (VITESSE_MARCHE - vitesse);
  assert.ok(100 + sortie > rayon);
});

test("les piliers tombent en chaîne, de plus en plus vite, avant le combat", () => {
  const instants = jeu.instantsPiliers(jeu.PILON_ARENE.piliers);
  for (let i = 2; i < instants.length; i++) {
    assert.ok(instants[i] > instants[i - 1]);
    assert.ok(instants[i] - instants[i - 1] <= instants[i - 1] - instants[i - 2] + 0.001);
  }
  const fin = jeu.PILON_ARRIVEE.piliers + instants.at(-1) + 2 * jeu.PILON_CHAINE.lien;
  assert.ok(fin < jeu.PILON_ARRIVEE.combat);
});

test("seul le cœur ouvert reçoit un coup, une fois par surchauffe", () => {
  const { ouverture, ouvert } = jeu.PILON_SURCHAUFFE;
  const scene = { time: { now: 0 } };
  for (const [etat, temps, attendu] of [["combat", 5000, false], ["surchauffe", ouverture - 1, false], ["surchauffe", ouverture, true], ["surchauffe", ouverture + ouvert, false]]) {
    const boss = creerBoss(etat, temps);
    jeu.frapperPilon(scene, boss, 99999);
    assert.equal(boss.coeurFrappe, attendu, etat + " " + temps);
    assert.equal(boss.pv, jeu.PILON_PV);
  }
  const boss = creerBoss("surchauffe", ouverture);
  jeu.frapperPilon(scene, boss, 1);
  assert.equal(jeu.pilonVulnerable(boss), false);
});

test("une onde pleine attend le dash de chaque joueur", () => {
  const boss = creerBoss("combat", 0);
  assert.equal(jeu.pleinePossible({ prochainDash: 0 }, boss, 1000, 740), true);
  assert.equal(jeu.pleinePossible({ prochainDash: 1800 }, boss, 1000, 740), false);
  assert.equal(jeu.pleinePossible({ prochainDash: 0, autre: { prochainDash: 1800 } }, boss, 1000, 740), false);
  boss.dernierePleine = boss.age - 1000;
  assert.equal(jeu.pleinePossible({ prochainDash: 0 }, boss, 1000, 740), false);
  assert.ok(jeu.PILON_ECART_PLEINES > 4000);
});

test("l’attaque change toujours après le premier tour", () => {
  for (let manche = 0; manche < jeu.PILON_MANCHES.length; manche++) {
    const { suite, foudre } = jeu.PILON_MANCHES[manche];
    assert.equal(foudre.length, suite.length);
    for (const nom of suite) assert.ok(jeu.PILON_ATTAQUES[nom], nom);
    for (let i = 0; i < suite.length; i++) {
      assert.equal(jeu.choisirAttaquePilon(manche, i, 0), i);
      for (const hasard of [0, 0.5, 0.999]) assert.notEqual(suite[jeu.choisirAttaquePilon(manche, 50, i, () => hasard)], suite[i]);
    }
  }
});

test("les yeux s’allument un par un jusqu’à la surchauffe", () => {
  for (let coups = 0; coups < 3; coups++) {
    const boss = { ...creerBoss("combat", 0), coups };
    const { duree } = jeu.PILON_MANCHES[coups];
    let avant = 0;
    for (boss.chauffe = 0; boss.chauffe <= duree; boss.chauffe += 100) {
      const allumes = jeu.yeuxAllumes(boss);
      assert.ok(allumes === avant || allumes === avant + 1);
      avant = allumes;
    }
    assert.equal(avant, jeu.PILON_REGARDS[coups].length - 1);
  }
});

test("chaque image a une place pour ses yeux", () => {
  let total = 0;
  for (const [debut, nombre] of Object.values(jeu.PILON_GESTES)) {
    assert.equal(debut, total);
    total += nombre;
  }
  assert.equal(jeu.PILON_TETES.length, total);
});

test("se coller à la clôture ne protège pas des bonds", () => {
  const { suite } = jeu.PILON_MANCHES[0];
  assert.ok(suite.includes("bond"));
  assert.equal(jeu.PILON_ATTAQUES.bond.ondes[0], 4);
  assert.equal(jeu.PILON_ATTAQUES.bonds.ondes[0], 4);
  // La presse garde assez de place pour qu’on puisse passer entre elle et la clôture.
  const but = jeu.pointDeChutePilon({ x: 0, y: 0 }, 5000, 0);
  assert.ok(jeu.PILON_ARENE.x - jeu.PILON_ARENE.marge - but.x > 100 + 40);
});

test("la clôture ramène le joueur à l’intérieur", () => {
  const joueur = { x: 900, y: 0, pv: 10, prochainDegat: Infinity };
  const arene = { x: 0, y: 0, fermee: true, ouverture: -1, onde: 0 };
  jeu.retenirDansCloture({ joueur }, { arene }, 0);
  assert.ok(joueur.x <= jeu.PILON_ARENE.x - jeu.PILON_ARENE.marge);
  arene.ouverture = 0;
  joueur.x = 870;
  joueur.y = -40;
  joueur.pv = 10;
  arene.ouverture = -1;
  jeu.retenirDansCloture({ joueur }, { arene }, 0);
  assert.equal(joueur.x, 870, "on peut se tenir tout près des piliers");
  arene.ouverture = 0;
  joueur.x = 900;
  jeu.retenirDansCloture({ joueur }, { arene }, 0);
  assert.equal(joueur.x, 900);
});

test("la première décharge passe près du joueur", () => {
  const piliers = [];
  for (let i = 0; i < jeu.PILON_ARENE.piliers; i++) {
    const angle = i * 2 * Math.PI / jeu.PILON_ARENE.piliers;
    piliers.push({ x: Math.cos(angle) * jeu.PILON_ARENE.x, y: Math.sin(angle) * jeu.PILON_ARENE.y });
  }
  const joueur = { x: 120, y: -90 };
  for (const hasard of [0, 0.3, 0.7, 0.99]) {
    const lignes = jeu.choisirDecharges(piliers, joueur, 3, () => hasard);
    assert.equal(lignes.length, 3);
    assert.ok(jeu.distanceSegment(joueur.x, joueur.y + jeu.PILON_PIED_JOUEUR, lignes[0]) < 130);
    for (const ligne of lignes) assert.notEqual(ligne.a, ligne.b);
  }
});

test("le résumé envoyé au second joueur reste léger et redonne les mêmes ondes", () => {
  const piliers = jeu.placerPiliers(0, 0).map((place) => ({ ...place, image: { active: true }, allume: true }));
  const ondes = [];
  for (let i = 0; i < 6; i++) ondes.push({ ...jeu.preparerOnde(4, i * 0.3), x: 10, y: 20, rayon: 110 + i * 200 });
  const annonces = [{ x: 10, y: 20, prevue: jeu.preparerOnde(1, 2, true), progression: 0.5 }];
  const boss = { pilon: true, age: 1234.5, arene: { x: 0, y: 0, piliers, fermee: true, onde: 0 }, ondes, annonces };
  const recu = JSON.parse(JSON.stringify(jeu.resumerPilon(boss)));
  assert.ok(JSON.stringify(recu).length < 1500);
  const onde = jeu.lireOndePilon(recu.ondes[2]);
  assert.equal(onde.mesure, 510);
  assert.equal(onde.passages.length, 4);
  assert.ok(Math.abs(onde.passages[0] - 0.6) < 0.001);
  assert.equal(jeu.lireOndePilon(recu.annonces[0]).lourde, true);
  for (const abime of [null, [], [1, 2, "x", 4, 5], [1, 2, 3]]) assert.equal(jeu.lireOndePilon(abime), null);
  assert.equal(jeu.resumerPilon({ stanley: true }), undefined);
});

test("à deux, la presse vise chaque joueur debout à tour de rôle", () => {
  const un = { pv: 10 };
  const deux = { pv: 10 };
  const scene = { joueur: un, membres: [un, deux] };
  assert.equal(jeu.ciblePilon(scene, { rang: 0 }), un);
  assert.equal(jeu.ciblePilon(scene, { rang: 1 }), deux);
  un.aTerre = true;
  assert.equal(jeu.ciblePilon(scene, { rang: 0 }), deux);
});

test("un joueur trop loin glisse dans l’arène avant sa fermeture", () => {
  const joueur = { x: 2500, y: 300, pv: 10 };
  const boss = { arene: { x: 0, y: 0, fermee: false } };
  const images = (jeu.PILON_ARRIVEE.combat - jeu.PILON_ARRIVEE.piliers - 600) / 16.7;
  for (let i = 0; i < images; i++) {
    const avant = { ...joueur };
    jeu.rassemblerDansArene({ joueur }, boss, 16.7);
    assert.ok(Math.hypot(joueur.x - avant.x, joueur.y - avant.y) < 16);
  }
  assert.ok(Math.hypot(joueur.x / jeu.PILON_ARENE.x, (joueur.y + jeu.PILON_PIED_JOUEUR) / jeu.PILON_ARENE.y) < 1);
});
