const { readFileSync } = require("node:fs");

function lireScripts(...noms) {
  // Réunit les scripts dans l’ordre choisi par le test, comme les balises de la page.
  let source = "";
  for (const nom of noms) {
    source += readFileSync("js/" + nom + ".js", "utf8") + "\n";
  }
  return source;
}

module.exports = { lireScripts };
