const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");

const sourceBoss = readFileSync("js/boss.js", "utf8");
const boss = runInNewContext(sourceBoss +
  "\n({ dureesAttaqueBoss, delaiReposBoss, extensionPoingBoss, ecarterJoueurDuBoss, BOSS_LARGEUR, BOSS_HAUTEUR, BOSS_SEUIL_PHASE_2 })");

test("la phase 2 se déclenche à la moitié de la vie du boss", () => {
  // Vérifie le seuil : 600 PV restants sur les 1200 PV de départ.
  assert.equal(boss.BOSS_SEUIL_PHASE_2, 600);
});

test("la phase 2 raccourcit les attaques et le temps de repos", () => {
  // Compare la cadence normale et celle du boss enragé.
  const normale = boss.dureesAttaqueBoss({ phase2: false }, "punch");
  const phase2 = boss.dureesAttaqueBoss({ phase2: true }, "punch");
  assert.deepEqual({ ...normale }, { annonce: 650, actif: 220, retour: 220 });
  assert.ok(phase2.annonce < normale.annonce);
  assert.ok(phase2.actif < normale.actif);
  assert.ok(phase2.retour < normale.retour);
  assert.equal(boss.delaiReposBoss({ phase2: false }), 650);
  assert.equal(boss.delaiReposBoss({ phase2: true }), 280);
});

test("le bras du poing sort, reste tendu puis revient", () => {
  // Vérifie les trois moments de l’animation du coup de poing.
  assert.equal(boss.extensionPoingBoss(0), 0);
  assert.equal(boss.extensionPoingBoss(0.25), 1);
  assert.equal(boss.extensionPoingBoss(0.5), 1);
  assert.equal(boss.extensionPoingBoss(1), 0);
});

test("le boss repousse le joueur sur le côté, jamais au-dessus ou en dessous", () => {
  // Place le joueur dans le corps du boss puis vérifie qu’il ressort horizontalement.
  const scene = { joueur: { x: 10, y: 20, displayWidth: 64, displayHeight: 96 } };
  const colosse = { x: 0, y: 0, displayWidth: boss.BOSS_LARGEUR, displayHeight: boss.BOSS_HAUTEUR, dernierCote: 1 };
  boss.ecarterJoueurDuBoss(scene, colosse);
  assert.equal(scene.joueur.x, (boss.BOSS_LARGEUR + 64) / 2 + 2);
  assert.equal(scene.joueur.y, 20);
  assert.equal(boss.BOSS_LARGEUR, 192);
  assert.equal(boss.BOSS_HAUTEUR, 238);
});
