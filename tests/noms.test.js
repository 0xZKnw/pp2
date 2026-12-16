const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");

test("Deux fichiers du jeu ne donnent jamais le même nom à deux fonctions ou variables", () => {
  // Les scripts classiques partagent leurs noms. Le dernier fichier chargé remplace sans erreur la fonction des autres.
  const page = readFileSync("index.html", "utf8");
  const fichiers = new Map();
  for (const script of page.matchAll(/<script defer src="(js\/[^"]+)"/g)) {
    const code = readFileSync(script[1], "utf8");
    for (const ligne of code.matchAll(/^(?:async )?(?:function|const|let|var|class) +([\p{L}\w$]+)/gmu)) {
      const nom = ligne[1];
      assert.equal(fichiers.get(nom), undefined, nom + " existe déjà avant " + script[1]);
      fichiers.set(nom, script[1]);
    }
  }
  assert.equal(fichiers.get("avancerRuee"), "js/ennemis.js");
  assert.ok(fichiers.size > 300);
});
