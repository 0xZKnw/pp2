const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");

const { choisir, animer } = runInNewContext(readFileSync("js/marche.js", "utf8") +
  "\n({ choisir: choisirAnimation, animer: animerMarche })");

test("chaque direction joue son animation de marche, de course et de dash", () => {
  // Parcourt les huit directions possibles au clavier.
  for (const [x, y, vue] of [
    [0, 1, "bas"],
    [1, 1, "bas-cote"],
    [1, 0, "cote"],
    [1, -1, "haut-cote"],
    [0, -1, "haut"],
    [-1, -1, "haut-cote"],
    [-1, 0, "cote"],
    [-1, 1, "bas-cote"],
  ]) {
    assert.equal(choisir(x, y, "marche"), "marche-" + vue);
    assert.equal(choisir(x, y, "course"), "course-" + vue);
    assert.equal(choisir(x, y, "dash"), "dash-" + vue);
  }
});

test("à l’arrêt, le personnage garde la direction d’un déplacement vers le haut ou le bas", () => {
  // Enchaîne marche, dash, course et arrêt pendant que l’arme essaie de retourner le personnage.
  const joueur = {
    marcheX: 0, marcheY: 0, regardX: 0, regardY: 0, nom: "attente",
    anims: { currentFrame: { index: 5 }, getName: () => joueur.nom },
    play: (options) => {
      // Une image d’arrêt est seule dans son animation et porte le numéro 0.
      joueur.nom = options.key;
      assert.equal(options.startFrame, options.key.startsWith("arret-") ? 0 : 4);
    },
  };
  for (const [x, y, arret, retourne] of [
    [0, 0, "attente", true],
    [0, -1, "arret-haut", false],
    [0, 1, "arret-bas", false],
    [-1, -1, "arret-haut-cote", true],
    [1, -1, "arret-haut-cote", false],
    [-1, 1, "arret-bas-cote", true],
    [1, 1, "arret-bas-cote", false],
    [1, 0, "attente", true],
  ]) {
    joueur.marcheX = x;
    joueur.marcheY = y;
    for (const [court, enDash, action] of [
      [false, false, "marche-"], [false, true, "dash-"], [true, true, "dash-"], [true, false, "course-"],
    ]) {
      joueur.court = court;
      joueur.enDash = enDash;
      animer(joueur);
      if (x !== 0 || y !== 0) {
        assert.ok(joueur.nom.startsWith(action));
      }
    }
    joueur.marcheX = 0;
    joueur.marcheY = 0;
    for (const versGauche of [false, true]) {
      joueur.flipX = versGauche;
      animer(joueur);
    }
    assert.equal(joueur.nom, arret);
    assert.equal(joueur.flipX, retourne);
  }
});
