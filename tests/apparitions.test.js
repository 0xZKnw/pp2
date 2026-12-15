const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");

const source = readFileSync("js/ennemis.js", "utf8");
const { tirerEnnemiEnfer, tirerEnnemi, creerVague, statsInfini } = runInNewContext(source + "\n({ tirerEnnemiEnfer, tirerEnnemi, creerVague, statsInfini })");

test("Enfer : les rats dominent au départ puis les snipers et les tanks deviennent plus fréquents", () => {
  // Vérifie les paliers, leurs milieux et le plafond après cinq minutes.
  for (const [temps, rats, snipers, tanks] of [
    [0, 62, 33, 5],
    [15000, 60, 34, 6],
    [30000, 58, 35, 7],
    [45000, 55.5, 36, 8.5],
    [60000, 53, 37, 10],
    [90000, 49, 38.5, 12.5],
    [120000, 45, 40, 15],
    [210000, 37.5, 42.5, 20],
    [300000, 30, 45, 25],
    [600000, 30, 45, 25],
  ]) {
    const comptes = { rat: 0, tireur: 0, colosse: 0 };
    for (let i = 0; i < 200; i++) {
      const type = tirerEnnemiEnfer(temps, (i + 0.5) / 200);
      comptes[type.image] += 0.5;
    }
    assert.deepEqual(comptes, { rat: rats, tireur: snipers, colosse: tanks });
  }
});

test("Infini envoie deux renforts sous cinq ennemis, puis un seul", () => {
  // Simule les arrivées sans charger Phaser.
  const renforcer = runInNewContext(source + `
    ajouterEnnemi = function (scene) {
      // Compte chaque demande de renfort.
      scene.ennemis.push({});
    };
    renforcerInfini`);
  const scene = {
    ennemis: Array(4), vague: creerVague(1), tempsSurvie: 1000,
    prochainSpawnEnnemi: 1000, delaiSpawnEnnemis: 1000,
  };
  renforcer(scene);
  assert.equal(scene.ennemis.length, 6);
  assert.equal(scene.prochainSpawnEnnemi, 2000);
  scene.tempsSurvie = 2000;
  renforcer(scene);
  assert.equal(scene.ennemis.length, 7);
  scene.tempsSurvie = 5000;
  renforcer(scene);
  assert.equal(scene.ennemis.length, 10);
  scene.tempsSurvie = 35000;
  renforcer(scene);
  assert.equal(scene.ennemis.length, 26);
  assert.equal(scene.prochainSpawnEnnemi, 36000);
});

test("Infini augmente la taille des vagues et la part des ennemis lourds", () => {
  // Répartit 200 tirages réguliers pour mesurer les chances au demi-point près.
  for (const [numero, total, rats, snipers, tanks] of [
    [1, 50, 62, 33, 5],
    [2, 65, 59.5, 34, 6.5],
    [5, 110, 52, 37, 11],
    [10, 185, 41.5, 40, 18.5],
    [11, 200, 40, 40, 20],
    [50, 785, 40, 40, 20],
    [75, 1160, 40, 40, 20],
    [100, 1535, 40, 40, 20],
  ]) {
    const vague = creerVague(numero);
    assert.equal(vague.total, total);
    const comptes = { rat: 0, tireur: 0, colosse: 0 };
    for (let i = 0; i < 200; i++) {
      const type = tirerEnnemi(vague.chanceTank, vague.chanceSniper, (i + 0.5) / 200);
      comptes[type.image] += 0.5;
    }
    assert.deepEqual(comptes, { rat: rats, tireur: snipers, colosse: tanks });
  }
});

test("Infini augmente les PV et les dégâts sans modifier le modèle de départ", () => {
  // Vérifie la progression du sniper au-delà de la vague 100.
  const type = { pvMax: 70, degats: 15 };
  assert.deepEqual({ ...statsInfini(type, 1) }, type);
  assert.deepEqual({ ...statsInfini(type, 2) }, { pvMax: 76, degats: 16 });
  assert.deepEqual({ ...statsInfini(type, 20) }, { pvMax: 176, degats: 34 });
  assert.deepEqual({ ...statsInfini(type, 101) }, { pvMax: 630, degats: 115 });
  assert.deepEqual(type, { pvMax: 70, degats: 15 });
});
