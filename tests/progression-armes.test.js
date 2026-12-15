const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");

let source = "";
for (const fichier of ["pistolet", "mitraillette", "rpg", "progression"]) {
  source += readFileSync("js/armes/" + fichier + ".js", "utf8") + "\n";
}
const { proposerArme, tirerRangArme, catalogueArmes, epeeMetal } = runInNewContext(
  source + "({ proposerArme, tirerRangArme, catalogueArmes, epeeMetal })"
);
const depart = [epeeMetal];

function suite(...valeurs) {
  // Fournit les tirages du test dans l’ordre prévu.
  return function () {
    // Simule un appel au générateur aléatoire du jeu.
    return valeurs.shift();
  };
}

test("les six rangs couvrent 1 000 tirages, dont un mythique", () => {
  // Teste chaque intervalle sans dépendre du hasard.
  const comptes = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 1000; i++) {
    comptes[tirerRangArme(suite((i + 0.5) / 1000))]++;
  }
  assert.deepEqual(comptes, [500, 280, 140, 60, 19, 1]);
});

test("une première offre au plus tard au niveau 7, puis un plafond à 32 %", () => {
  // Vérifie les bornes et les deux premiers déblocages possibles.
  assert.equal(proposerArme(2, depart, true, suite(0.08)), null);
  assert.equal(proposerArme(2, depart, true, suite(0.079, 0.51, 0)).id, "pistolet");
  assert.equal(proposerArme(7, depart, true, suite(0.99, 0)).id, "minigun");
  assert.equal(proposerArme(50, depart, false, suite(0.32)), null);
  assert.equal(proposerArme(8, depart, false, suite(0.319, 0.1, 0)).rang, 0);
});

test("aucun doublon ni nouveau tirage quand une rareté est épuisée", () => {
  // Les deux objets peu communs peuvent être cumulés une seule fois.
  const inventaire = [...depart];
  for (const id of ["pistolet", "marteau"]) {
    const offre = proposerArme(9, inventaire, false, suite(0, 0.51, 0));
    assert.equal(offre.id, id);
    inventaire.push(offre);
  }
  assert.equal(proposerArme(9, inventaire, false, suite(0, 0.51)), null);
  assert.equal(proposerArme(9, catalogueArmes, false, suite(0, 0.999)), null);
});

test("chaque objet appartient à une seule rareté", () => {
  // Vérifie notamment que le RPG reste légendaire et le katana épique.
  const rangs = new Map();
  for (const arme of catalogueArmes) {
    assert.ok(!rangs.has(arme.id));
    rangs.set(arme.id, arme.rang);
  }
  assert.equal(rangs.get("epee"), 0);
  assert.equal(rangs.get("katana"), 3);
  assert.equal(rangs.get("rpg"), 4);
  assert.equal(rangs.get("minigun"), 4);
  assert.equal(proposerArme(9, depart, false, suite(0, 0.999, 0)).id, "laser");
});
