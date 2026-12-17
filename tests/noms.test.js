const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync, readdirSync } = require("node:fs");

const page = readFileSync("index.html", "utf8");
const scripts = [];
for (const balise of page.matchAll(/<script defer src="(js\/[^"]+)"/g)) {
  scripts.push(balise[1]);
}

test("La page charge chaque script du jeu une seule fois et termine par jeu.js", () => {
  // Détecte un oubli ou un doublon après le déplacement d’un fichier.
  const fichiers = [];
  for (const chemin of readdirSync("js", { recursive: true })) {
    if (chemin.endsWith(".js")) fichiers.push("js/" + chemin.replaceAll("\\", "/"));
  }
  assert.equal(scripts.at(-1), "js/jeu.js");
  assert.deepEqual(scripts.toSorted(), fichiers.sort());
});

test("Deux fichiers du jeu ne donnent jamais le même nom à deux fonctions ou variables", () => {
  // Les scripts classiques partagent leurs noms. Le dernier fichier chargé remplace sans erreur la fonction des autres.
  const fichiers = new Map();
  for (const script of scripts) {
    const code = readFileSync(script, "utf8");
    for (const ligne of code.matchAll(/^(?:async )?(?:function|const|let|var|class) +([\p{L}\w$]+)/gmu)) {
      const nom = ligne[1];
      assert.equal(fichiers.get(nom), undefined, nom + " existe déjà avant " + script);
      fichiers.set(nom, script);
    }
  }
  assert.equal(fichiers.get("avancerRuee"), "js/ennemis/combat.js");
  assert.ok(fichiers.size > 300);
});
