const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");

const source = readFileSync("js/ennemis.js", "utf8");
const tirerEnnemi = runInNewContext(source + "\ntirerEnnemi");

test("les rats dominent au départ puis les snipers et les tanks deviennent plus fréquents", () => {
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
      const type = tirerEnnemi(temps, (i + 0.5) / 200);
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
  const scene = { ennemis: Array(4), tempsSurvie: 2000, delaiSpawnEnnemis: 2000 };
  renforcer(scene);
  assert.equal(scene.ennemis.length, 6);
  assert.equal(scene.prochainSpawnEnnemi, 3960);
  scene.ennemis.pop();
  renforcer(scene);
  assert.equal(scene.ennemis.length, 6);
  for (let i = 0; i < 40; i++) {
    renforcer(scene);
  }
  assert.equal(scene.delaiSpawnEnnemis, 600);
});
