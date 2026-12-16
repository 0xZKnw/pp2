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

// Le test mesure les dégâts sans créer les nuages de vapeur de Phaser.
const avancer = runInNewContext(sourceBoss + "\nsouffleBoss = Object; mettreAJourAttaqueBoss", {
  infligerDegatsJoueur(joueur, degats) {
    // Isole le calcul du boss des effets de caméra et d’invulnérabilité du joueur.
    joueur.pv -= degats;
  },
});

test("le poing conserve le temps restant et ne frappe qu’une fois au bord du cercle", () => {
  // La cible de 64 px touche le cercle de rayon 86 à 118 px de son centre.
  for (const x of [118, 119]) {
    const scene = { joueur: { x, y: 0, pv: 100, prochainDegat: 0 } };
    const attaque = { type: "punch", phase: "annonce", temps: 640, directionX: 1, directionY: 0, x: 0, y: 0, rayon: 86 };
    const boss = { etat: "attaque", attaque };
    assert.equal(avancer(scene, boss, 16, 656), x === 118);
    assert.equal(attaque.phase, "actif");
    assert.equal(attaque.temps, 6);
    assert.equal(avancer(scene, boss, 1, 657), false);
    assert.equal(avancer(scene, boss, 433, 1090), false);
    assert.equal(boss.etat, "repos");
    assert.equal(boss.attaque, null);
    assert.equal(scene.joueur.pv, x === 118 ? 78 : 100);
  }
});

test("le saut prévient le joueur pendant les 120 dernières millisecondes et disparaît au retour", () => {
  // Observe les couleurs du cercle tracé par le jeu, sans lancer Phaser.
  const dessiner = runInNewContext(readFileSync("js/boss.js", "utf8") + "\ndessinerAttaqueBoss");
  const couleurs = [];
  const dessin = {
    fillStyle: Object, fillCircle: Object, strokeCircle: Object,
    lineStyle(epaisseur, couleur) {
      // Retient le contour extérieur avant le tracé éventuel du cercle intérieur.
      couleurs.push(couleur);
    },
  };
  const attaque = { type: "saut", x: 10, y: 20, rayon: 122 };
  for (const [phase, temps, couleur] of [
    ["actif", 379, 0xffc568],
    ["actif", 380, 0xfff0c0],
    ["retour", 0, undefined],
  ]) {
    couleurs.length = 0;
    dessiner({ dessin, attaque: { ...attaque, phase, temps } });
    assert.equal(couleurs[0], couleur);
  }
});
