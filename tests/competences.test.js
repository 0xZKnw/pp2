const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");

const source = readFileSync("js/competences.js", "utf8");
const tirer = runInNewContext(source + "\ntirerCompetences");

function hasardFixe(valeur) {
  // Remplace le hasard par une valeur connue pour reproduire le tirage.
  return function () {
    // Renvoie la même valeur à chaque appel du jeu.
    return valeur;
  };
}

test("deux choix liés à l’arme et un choix universel, sans doublon", () => {
  // Vérifie les deux extrêmes du tirage pour chaque arme.
  for (const [arme, premier, dernier] of [
    ["epee", "Tranchant", "Excalibur"],
    ["pistolet", "Puissance", "Singularité"],
    ["minigun", "Frénésie", "Infinité"],
  ]) {
    for (const valeur of [0, 0.99999]) {
      const choix = tirer(arme, [], hasardFixe(valeur));
      assert.equal(choix.length, 3);
      const noms = new Set();
      for (const competence of choix) {
        noms.add(competence.nom);
      }
      assert.equal(noms.size, 3);
      assert.equal(choix[0].nom, valeur === 0 ? premier : dernier);
      assert.equal(choix[1].effet, arme);
      assert.equal(choix[2].nom, valeur === 0 ? "Sprint" : "Passe-muraille");
    }
  }
});

test("répartition du premier choix sur 1000 tirages régulièrement espacés", () => {
  // Compare le nombre de tirages de chaque rareté à son poids.
  const compte = {};
  for (let i = 0; i < 1000; i++) {
    const [choix] = tirer(undefined, [], hasardFixe(i / 1000));
    const nom = choix.rarete.nom;
    compte[nom] = (compte[nom] || 0) + 1;
  }
  assert.deepEqual(compte, {
    Commune: 450, "Peu commune": 280, Rare: 150, Épique: 80, Légendaire: 35, Mythique: 5,
  });
});

test("sans arme reconnue, les compétences acquises sortent du tirage", () => {
  // Épuise les choix universels et vérifie que le dernier tirage est vide.
  const acquises = [];
  for (let i = 0; i <= 6; i++) {
    const choix = tirer("inconnue", acquises, hasardFixe(0));
    assert.equal(choix.length, Math.min(3, 6 - i));
    for (const competence of choix) {
      assert.equal(acquises.includes(competence.nom), false);
    }
    if (choix.length > 0) {
      acquises.push(choix[0].nom);
    }
  }
});

test("Bénédiction double le poids des deux raretés les plus élevées", () => {
  // Vérifie les poids avec et sans bonus sur les trois derniers rangs.
  const normal = tirer("epee", [], hasardFixe(0.99999));
  const bonus = tirer("epee", ["Bénédiction"], hasardFixe(0.99999));
  assert.equal(normal[0].poids, 0.5);
  assert.equal(normal[1].poids, 3.5);
  assert.equal(bonus[0].poids, 1);
  assert.equal(bonus[1].poids, 7);
  const suivants = tirer("epee", ["Bénédiction", "Excalibur", "Danse des lames"], hasardFixe(0.99999));
  assert.equal(suivants[0].poids, 8);
});
