const { test } = require("node:test");
const assert = require("node:assert/strict");
const { lireScripts } = require("./sources.js");
const { runInNewContext } = require("node:vm");

const source = lireScripts("armes/epee", "armes/choregraphie", "armes/double-hache", "armes/lame-chaos", "armes/langue-dragon", "armes/queue-dragon", "armes/pistolet", "joueur/lame");
const coups = [];

function noterCoup(scene, debut, fin) {
  // Mémorise le secteur touché pendant une image.
  coups.push([debut, fin]);
}

function ignorerDessin() {
  // Le rendu est contrôlé séparément dans le parcours Chrome.
}

const jeu = runInNewContext(source + `
  toucherEnnemis = noterCoup;
  dessinerTrace = ignorerDessin;
  ({ animerEpee, animerEntailles })`, { noterCoup, ignorerDessin });

function imageDeTest() {
  // Reproduit les quelques méthodes d’une image Phaser utilisées par les entailles.
  return {
    visible: false,
    setVisible(visible) { this.visible = visible; return this; },
    setPosition(x, y) { this.x = x; this.y = y; return this; },
    setRotation(rotation) { this.rotation = rotation; return this; },
    setScale(echelle) { this.echelle = echelle; return this; },
    setFlipY(retourne) { this.retourne = retourne; return this; },
    setTexture(planche, numero) { this.planche = planche; this.numero = numero; return this; },
  };
}

function sceneDeTest() {
  // Prépare un joueur avec un ennemi à sa droite et les deux images d’entailles.
  coups.length = 0;
  const scene = {
    tempsCoup: 0, sensCoup: 1, coupCombo: 0, visee: 0, competences: {},
    joueur: { x: 0, y: 0 }, ennemis: [{ x: 100, y: 0 }], epee: { setDepth: ignorerDessin }, entailles: [],
  };
  for (let i = 0; i < 2; i++) scene.entailles.push(imageDeTest());
  return scene;
}

function compterVisibles(scene) {
  // Compte les entailles affichées sur cette image.
  return scene.entailles.filter(entaille => entaille.visible).length;
}

test("le combo enchaîne trois coups puis recommence, même avec des images lentes", () => {
  // Compare un jeu fluide avec un jeu qui saute plusieurs coups sur la même image.
  const scene = sceneDeTest();
  const suite = [];
  for (let i = 0; i < 7; i++) {
    suite.push(scene.coupCombo);
    for (let temps = 0; temps < 500; temps += 10) jeu.animerEpee(scene, 10);
  }
  assert.deepEqual(suite, [0, 1, 2, 0, 1, 2, 0]);
  const lente = sceneDeTest();
  jeu.animerEpee(lente, 2250);
  assert.equal(lente.coupCombo, 1);
  assert.equal(lente.tempsCoup, 250);
});

test("les trois coups frappent le même secteur que l’épée d’origine", () => {
  // Le combo change le dessin, jamais la zone ni la durée des dégâts.
  const scene = sceneDeTest();
  const secteurs = [];
  for (let i = 0; i < 3; i++) {
    coups.length = 0;
    jeu.animerEpee(scene, 500);
    assert.equal(coups.length, 1);
    secteurs.push(coups[0].map(Math.abs));
  }
  assert.deepEqual(secteurs[1], secteurs[0]);
  assert.deepEqual(secteurs[2], secteurs[0]);
});

test("chaque coup ouvre une entaille, plus grande au troisième, et la referme avant le coup suivant", () => {
  // Suit chaque milliseconde des trois coups, avec et sans la Lame jumelle.
  for (const jumelle of [0, 1]) {
    const scene = sceneDeTest();
    if (jumelle) scene.competences["Lame jumelle"] = 1;
    for (scene.coupCombo = 0; scene.coupCombo < 3; scene.coupCombo++) {
      const vues = new Set();
      let maximum = 0;
      for (scene.tempsCoup = 0; scene.tempsCoup < 500; scene.tempsCoup++) {
        jeu.animerEntailles(scene);
        maximum = Math.max(maximum, compterVisibles(scene));
        for (const entaille of scene.entailles) if (entaille.visible) vues.add(entaille.numero);
      }
      assert.equal(maximum, jumelle ? 2 : 1);
      assert.equal(scene.entailles[0].planche, scene.coupCombo === 2 ? "grande-entaille" : "entaille");
      assert.equal(vues.size, 8);
      assert.equal(compterVisibles(scene), 0);
    }
  }
});

test("une entaille ouverte garde sa direction et passe au rouge pendant la rage", () => {
  // Change la cible en plein coup, puis active la rage.
  const scene = sceneDeTest();
  scene.tempsCoup = 150;
  jeu.animerEntailles(scene);
  assert.equal(scene.entailles[0].rotation, 0);
  assert.equal(scene.entailles[0].numero, 0);
  scene.visee = Math.PI;
  scene.rage = 1;
  scene.tempsCoup = 220;
  jeu.animerEntailles(scene);
  assert.equal(scene.entailles[0].rotation, 0);
  assert.equal(scene.entailles[0].numero, 8 + 2);
});

test("l’entaille suit le sens de la frappe et s’allonge avec la claymore", () => {
  // L’arc de 63 pixels touche la pointe d’une lame de 89 pixels tenue à bout de bras.
  const scene = sceneDeTest();
  scene.tempsCoup = 220;
  jeu.animerEntailles(scene);
  assert.equal(scene.entailles[0].retourne, false);
  assert.equal(scene.entailles[0].echelle, 2);
  scene.sensCoup = -1;
  scene.lameEquipee = { portee: 139 };
  jeu.animerEntailles(scene);
  assert.equal(scene.entailles[0].retourne, true);
  // Le bras garde 28 pixels et la lame atteint 139 pixels.
  assert.ok(Math.abs(scene.entailles[0].echelle - 2 * (28 + 139) / (28 + 89)) < 1e-9);
});

test("les entailles disparaissent avec Excalibur et pendant le retour dans le temps", () => {
  // Excalibur a son propre sillage et le retour dans le temps n’attaque pas.
  const scene = sceneDeTest();
  scene.tempsCoup = 250;
  jeu.animerEntailles(scene);
  assert.equal(compterVisibles(scene), 1);
  scene.rembobinage = true;
  jeu.animerEntailles(scene);
  assert.equal(compterVisibles(scene), 0);
  scene.rembobinage = false;
  scene.competences.Excalibur = 1;
  jeu.animerEntailles(scene);
  assert.equal(compterVisibles(scene), 0);
});
