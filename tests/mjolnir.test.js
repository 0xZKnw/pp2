const { test } = require("node:test");
const assert = require("node:assert/strict");
const { lireScripts } = require("./sources.js");
const { runInNewContext } = require("node:vm");

const { avancerOrage } = runInNewContext(lireScripts("competences/mjolnir") + "\n({ avancerOrage })", {
  noteBoss: Object,
  blesserEnnemi(cible, degats) {
    // Mesure les dégâts avant les bonus du joueur.
    cible.pv -= degats;
  },
});

function tempete(ennemis, eclairs = []) {
  // Démarre au point d’impact pour tester les collisions sans moteur graphique.
  return { ennemis, orage: { age: 0, centre: { x: 0, y: 0 }, puissance: 150, eclairs, prochain: 0, electrises: new Map() } };
}

test("l’onde de Mjölnir se propage, étourdit et inflige quatre décharges en deux secondes", () => {
  // L’ennemi éloigné ne prend aucun dégât avant le passage du cercle.
  const cible = { x: 300, y: 0, pv: 1000 };
  const scene = tempete([cible]);
  avancerOrage(scene, 400);
  assert.equal(cible.pv, 1000);
  avancerOrage(scene, 100);
  assert.equal(cible.pv, 700);
  assert.equal(cible.arretRestant, 1500);
  avancerOrage(scene, 30);
  assert.equal(cible.pv, 700);
  avancerOrage(scene, 1970);
  assert.equal(cible.pv, 580);
  assert.equal(scene.orage, null);
});

test("les éclairs de Mjölnir ne se cumulent pas et laissent les boss mobiles", () => {
  // Deux éclairs tombent sur un même groupe hors de portée de l’onde.
  const boss = { x: 700, y: 0, pv: 1000, estBoss: true };
  const cible = { x: 710, y: 0, pv: 1000 };
  const scene = tempete([boss, cible], [boss, cible]);
  avancerOrage(scene, 100);
  assert.equal(boss.arretRestant, undefined);
  assert.equal(cible.arretRestant, 1500);
  assert.equal(cible.pv, 850);
  assert.equal(boss.pv, 917);
  avancerOrage(scene, 2000);
  assert.equal(boss.pv, 797);
  assert.equal(cible.pv, 730);
});
