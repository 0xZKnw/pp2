const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");

const avancer = runInNewContext(readFileSync("js/boss.js", "utf8") + "\nmettreAJourAttaqueBoss", {
  infligerDegatsJoueur(joueur, degats) {
    // Isole le calcul du boss des effets de caméra et d’invulnérabilité du joueur.
    joueur.pv -= degats;
  },
});

test("le poing conserve le temps restant et ne frappe qu’une fois au bord du cercle", () => {
  // La cible de 64 px touche le cercle de rayon 86 à 118 px de son centre.
  for (const x of [118, 119]) {
    const scene = { joueur: { x, y: 0, pv: 100, prochainDegat: 0 } };
    const attaque = { type: "punch", phase: "annonce", temps: 640, x: 0, y: 0, rayon: 86 };
    const boss = { etat: "attaque", attaque };
    assert.equal(avancer(scene, boss, 16, 656), x === 118);
    assert.equal(attaque.phase, "actif");
    assert.equal(attaque.temps, 6);
    assert.equal(avancer(scene, boss, 1, 657), false);
    assert.equal(avancer(scene, boss, 373, 1030), false);
    assert.equal(boss.etat, "repos");
    assert.equal(boss.attaque, null);
    assert.equal(scene.joueur.pv, x === 118 ? 78 : 100);
  }
});
