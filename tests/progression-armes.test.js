const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");

let source = "";
for (const fichier of ["pistolet", "mitraillette", "rpg"]) {
  source += readFileSync("js/armes/" + fichier + ".js", "utf8") + "\n";
}
source += readFileSync("js/gacha.js", "utf8") + "\n";
source += readFileSync("js/armes/progression.js", "utf8") + "\n";
const { proposerArme, catalogueArmes, epeeMetal, chancesRaretesArme } = runInNewContext(
  source + "({ proposerArme, catalogueArmes, epeeMetal, chancesRaretesArme })"
);
const depart = [epeeMetal];

function suite(...valeurs) {
  // Fournit les tirages du test dans l’ordre prévu.
  return function () {
    // Simule un appel au générateur aléatoire du jeu.
    return valeurs.shift();
  };
}

function etat(niveauxSansArme = 0) {
  // Prépare un état gacha avec le compteur de pitié demandé.
  return { niveauxSansArme: niveauxSansArme, offresSansEpic: 0 };
}

test("les chances d’armes couvrent 1 000 tirages, dont un mythique", () => {
  // Vérifie la table de rareté partagée avec le module gacha.
  assert.deepEqual([...chancesRaretesArme], [500, 280, 140, 60, 19, 1]);
  assert.equal(chancesRaretesArme.reduce((total, poids) => total + poids, 0), 1000);
});

test("la pitié monte la chance d’arme et garantit l’offre au compteur 10", () => {
  // Compteur 0 : 8 % ; compteur 9 : 35 % ; compteur 10 : offre garantie.
  assert.equal(proposerArme(etat(0), depart, suite(0.08)), null);
  assert.equal(proposerArme(etat(0), depart, suite(0.079, 0.51, 0)).id, "pistolet");
  assert.equal(proposerArme(etat(9), depart, suite(0.35)), null);
  assert.equal(proposerArme(etat(9), depart, suite(0.349, 0.1, 0)).rang, 0);
  assert.equal(proposerArme(etat(10), depart, suite(0.99, 0.999, 0)).id, "laser");
});

test("aucun doublon et les chances des raretés épuisées sont redistribuées", () => {
  // Épuise les six choix du rang 1 puis vérifie la redistribution au rang 0.
  const inventaire = [...depart];
  for (const id of ["pistolet", "marteau", "lance", "antique", "industrie", "corail"]) {
    const offre = proposerArme(etat(0), inventaire, suite(0, 0.51, 0));
    assert.equal(offre.id, id);
    inventaire.push(offre);
  }
  assert.equal(proposerArme(etat(0), inventaire, suite(0, 0.51, 0)).id, "batte");
  assert.equal(proposerArme(etat(0), catalogueArmes, suite(0)), null);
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
  assert.equal(proposerArme(etat(0), depart, suite(0, 0.999, 0)).id, "laser");
});

test("la mitraillette distingue la puissance de chaque balle du nombre de balles par tir", () => {
  // Les bonus qui ne s’activent qu’un tir sur cinq ou dix ne changent pas le tir ordinaire.
  const { detailsArme: details, mitraillette: arme } = runInNewContext(source + "\n({ detailsArme, mitraillette })");
  const scene = { competences: {} };
  assert.equal(details(scene, arme), "10 dégâts par balle · 1 balle par tir");
  scene.competences = { Puissance: 1, "Tir croisé": 1, Frénésie: 1, Saturation: 1 };
  assert.equal(details(scene, arme), "13 dégâts par balle · 3 balles par tir");
});

test("Puissance augmente aussi la mêlée secondaire et Tranchant reste réservé à l’épée", () => {
  // Deux prises de Puissance ajoutent six dégâts sur la batte, y compris dans sa description.
  const jeu = runInNewContext(source + "\n({ detailsArme, degatsMelee, catalogueArmes })");
  const batte = jeu.catalogueArmes[1];
  const scene = { competences: { Puissance: 2, Tranchant: 1 } };
  assert.equal(jeu.degatsMelee(scene, batte), 28);
  assert.equal(jeu.detailsArme(scene, batte), "28 dégâts par coup.");
});
