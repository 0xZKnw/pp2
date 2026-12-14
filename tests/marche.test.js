const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");

const choisir = runInNewContext(readFileSync("js/marche.js", "utf8") + "\nchoisirAnimation");

test("chaque direction joue son animation et l’arrêt joue l’attente", () => {
  // Parcourt l’arrêt et les huit directions possibles au clavier.
  for (const [x, y, animation] of [
    [0, 0, "attente"],
    [0, 1, "marche-bas"],
    [1, 1, "marche-bas-cote"],
    [1, 0, "marche-cote"],
    [1, -1, "marche-haut-cote"],
    [0, -1, "marche-haut"],
    [-1, -1, "marche-haut-cote"],
    [-1, 0, "marche-cote"],
    [-1, 1, "marche-bas-cote"],
  ]) {
    assert.equal(choisir(x, y), animation);
  }
});
