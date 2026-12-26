const { test } = require("node:test");
const assert = require("node:assert/strict");
const { lireScripts } = require("./sources.js");
const { runInNewContext } = require("node:vm");

const sourceEpee = lireScripts("armes/epee", "armes/choregraphie", "armes/double-hache", "armes/lame-chaos", "armes/langue-dragon", "armes/queue-dragon", "armes/pistolet", "joueur/corps", "joueur/repos");
// Le pivot du joueur est contrôlé dans Chrome. Ici, il atteint tout de suite sa cible.
const Phaser = { Math: { Angle: { RotateTo: (angle, cible) => cible } } };

function sceneDeTest() {
  // Enregistre les angles de frappe sans lancer le navigateur.
  const coups = [];
  function noterCoup(scene, debut, fin) {
    // Mémorise le secteur parcouru pendant une image.
    coups.push([debut, fin]);
  }
  function ignorerDessin() {
    // Le rendu est contrôlé séparément dans Chrome.
  }
  const animer = runInNewContext(sourceEpee +
    "\ntoucherEnnemis = noterCoup; dessinerTrace = ignorerDessin; animerEpee", { noterCoup, ignorerDessin, Phaser });
  return {
    animer, coups, tempsCoup: 0, sensCoup: 1, visee: 0,
    joueur: { x: 1200, y: -500 },
    ennemis: [{ x: 1600, y: -500 }, { x: 1400, y: -500 }],
    epee: { setDepth: ignorerDessin },
    trace: { clear: ignorerDessin, setDepth: ignorerDessin },
  };
}

test("la frappe vise l’ennemi le plus proche dans les 360 directions sans clic", () => {
  // Vérifie la visée même loin du point de départ de la carte.
  const scene = sceneDeTest();
  for (let degre = 0; degre < 360; degre++) {
    const angle = degre * Math.PI / 180;
    scene.ennemis[1].x = scene.joueur.x + 200 * Math.cos(angle);
    scene.ennemis[1].y = scene.joueur.y + 200 * Math.sin(angle);
    scene.tempsCoup = 0;
    scene.animer(scene, 250);
    assert.ok(Math.cos(scene.epee.rotation - angle) > 0.999999);
  }
  scene.ennemis = [];
  const direction = scene.visee;
  scene.animer(scene, 1);
  assert.equal(scene.visee, direction);
});

test("à distance égale, la première cible garde la priorité jusqu’à sa disparition", () => {
  // Compare deux distances identiques sur des axes différents.
  const scene = sceneDeTest();
  scene.ennemis = [{ x: 1203, y: -496 }, { x: 1195, y: -500 }];
  scene.animer(scene, 1);
  assert.equal(scene.visee, Math.atan2(4, 3));
  scene.ennemis.shift();
  scene.animer(scene, 1);
  assert.equal(scene.visee, Math.PI);
});

test("les coups alternent sans infliger de dégâts aux extrémités", () => {
  // Une image lente traverse le changement de sens sans perdre le deuxième coup.
  const scene = sceneDeTest();
  scene.animer(scene, 69);
  assert.equal(scene.coups.length, 0);
  scene.animer(scene, 361);
  scene.animer(scene, 60);
  assert.equal(scene.coups.length, 1);
  scene.animer(scene, 440);
  assert.equal(scene.coups.length, 2);
  const [debut, fin] = scene.coups[0];
  assert.ok(debut < -1.4 && fin > 1.4);
  assert.deepEqual(scene.coups[1], [-debut, -fin]);
  assert.equal(scene.tempsCoup, 430);
});

test("la lame décrit un demi-tour sans saut à chaque inversion", () => {
  // Vérifie chaque milliseconde de deux gestes et le mouvement de la poignée.
  const scene = sceneDeTest();
  scene.animer(scene, 0);
  assert.equal(scene.epee.rotation, -Math.PI / 2);
  for (let temps = 1; temps <= 1000; temps++) {
    const avant = scene.epee.rotation;
    scene.animer(scene, 1);
    const variation = scene.epee.rotation - avant;
    assert.ok(Math.abs(variation) < 0.01);
    assert.ok(temps <= 500 ? variation > 0 : variation < 0);
    if (temps === 250 || temps === 750) {
      assert.equal(scene.epee.x, scene.joueur.x + 26);
    }
    if (temps === 500 || temps === 1000) {
      assert.ok(Math.abs(variation) < 0.00004);
      assert.equal(Math.abs(scene.epee.rotation), Math.PI / 2);
    }
  }
});

test("Excalibur couvre chaque tour même si la cible change de côté", () => {
  // Contrôle chaque milliseconde de deux tours en sens inverses.
  const scene = sceneDeTest();
  scene.competences = { Excalibur: 1 };
  for (let i = 0; i < 1000; i++) {
    scene.ennemis[1].x = i % 2 === 0 ? 1000 : 1400;
    scene.animer(scene, 1);
    const [debut, fin] = scene.coups[i];
    const sens = i < 500 ? 1 : -1;
    assert.ok(Math.abs(fin - debut - sens * 2 * Math.PI / 500) < 1e-12);
    if (i > 0) {
      assert.equal(debut, scene.coups[i - 1][1]);
    }
  }
});

test("le bonus de distance respecte les deux seuils", () => {
  // Vérifie chaque limite avec les deux cartes.
  const impact = runInNewContext(sourceEpee + lireScripts("competences/competences") + "\nimpactDistance");
  for (const [nom, x, attendu] of [["Tir lointain", 300, 0], ["Tir lointain", 301, 18], ["À bout portant", 150, 0], ["À bout portant", 149, 18]]) {
    const tir = { principale: true, departX: 0, departY: 0 };
    assert.equal(impact({competences: {[nom]: 3}}, tir, {x, y: 0}).bonus, attendu);
  }
});

test("Excalibur garde l’angle de la lame quand on l’obtient en plein coup", () => {
  // Essaie toutes les dates d’acquisition hors départ, dans les deux sens.
  const scene = sceneDeTest();
  for (const sens of [-1, 1]) {
    for (let temps = 1; temps < 500; temps++) {
      scene.tempsCoup = temps;
      scene.sensCoup = sens;
      scene.competences = {};
      scene.animer(scene, 0);
      const avant = scene.epee.rotation;
      scene.competences.Excalibur = 1;
      scene.animer(scene, 0);
      assert.ok(Math.abs(scene.epee.rotation - avant) < 1e-12);
    }
  }
});

test("la Fonderie laisse frapper les barils mais range les armes aux vannes et pendant la fuite", () => {
  const scene = sceneDeTest();
  scene.boss = { fonderie: true, etat: "chaine", x: 0, y: 0 };
  scene.animer(scene, 100);
  assert.ok(scene.coups.length > 0);
  for (const etat of ["vannes", "course"]) {
    scene.boss.etat = etat;
    for (let i = 0; i < 60; i++) scene.animer(scene, 16);
    assert.equal(scene.garde, 1);
    const coups = scene.coups.length;
    for (let i = 0; i < 60; i++) scene.animer(scene, 16);
    assert.equal(scene.coups.length, coups);
  }
});

test("le joueur range ses attaques pendant les scènes de boss et la poursuite du Sphinx", () => {
  // Le coup déjà lancé se termine, puis aucun autre ne part avant la reprise du combat.
  const scenes = ["arrivee", "demarrage", "enrage", "rugissement", "blindage", "poursuite", "vaincu"].map(etat => ({ etat }));
  scenes.push({ etat: "saisie", cinematique: true }, { etat: "execution", recompense: {} });
  for (const boss of scenes) {
    const scene = sceneDeTest();
    scene.animer(scene, 200);
    scene.boss = boss;
    scene.animer(scene, 300);
    assert.equal(scene.tempsCoup, 0, boss.etat);
    const coups = scene.coups.length;
    for (let i = 0; i < 100; i++) scene.animer(scene, 16);
    assert.equal(scene.coups.length, coups, boss.etat);
    scene.boss = { etat: "combat" };
    scene.animer(scene, 300);
    assert.equal(scene.coups.length, coups + 1, boss.etat);
  }
});
