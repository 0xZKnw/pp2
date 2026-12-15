const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");

let source = "";
for (const fichier of ["gacha", "competences"]) {
  source += readFileSync("js/" + fichier + ".js", "utf8") + "\n";
}
for (const fichier of ["pistolet", "mitraillette", "rpg", "progression"]) {
  source += readFileSync("js/armes/" + fichier + ".js", "utf8") + "\n";
}
const { classificationGacha, creerEtatGacha, chanceArmePourcentage, noterNiveauGacha, multiplicateurEpicGacha, noterOffreGacha, poidsGachaCompetence, tirerRangArmeDisponible, catalogueArmes, estAuMaximum, nomsCategoriesGacha, universelles, competencesEpee, competencesParArme } = runInNewContext(
  source + "({ classificationGacha, creerEtatGacha, chanceArmePourcentage, noterNiveauGacha, multiplicateurEpicGacha, noterOffreGacha, poidsGachaCompetence, tirerRangArmeDisponible, catalogueArmes, estAuMaximum, nomsCategoriesGacha, universelles, competencesEpee, competencesParArme })"
);

function suite(...valeurs) {
  // Fournit les tirages du test dans l’ordre prévu.
  return function () {
    // Simule un appel au générateur aléatoire du jeu.
    return valeurs.shift();
  };
}

test("chaque récompense existante appartient à une seule des cinq catégories", () => {
  // Compte les catégories sur tout le catalogue actuel, armes comprises.
  const entrees = classificationGacha();
  const comptes = {};
  const noms = new Set();
  for (const entree of entrees) {
    comptes[entree.categorie] = (comptes[entree.categorie] || 0) + 1;
    assert.ok(!noms.has(entree.nom), "doublon : " + entree.nom);
    noms.add(entree.nom);
  }
  // Aucune active pour l'instant : une active sera un bouton acquis, il n'y en a pas dans les exemples.
  assert.deepEqual(comptes, {
    arme: 11,
    capaciteArme: 21,
    passive: 3,
    boostStat: 2,
  });
});

test("chaque entrée déclare une catégorie valide et un plafond, null voulant dire infini", () => {
  // Audit des définitions elles-mêmes : le repli automatique ne doit pas masquer un oubli.
  const listes = [universelles, competencesEpee, ...Object.values(competencesParArme)];
  for (const liste of listes) {
    for (const definition of liste) {
      assert.ok(Object.hasOwn(definition, "categorie"), definition.nom + " : categorie absente");
      assert.ok(Object.hasOwn(definition, "niveauMax"), definition.nom + " : niveauMax absent");
    }
  }
  for (const entree of classificationGacha()) {
    assert.ok(Object.hasOwn(nomsCategoriesGacha, entree.categorie), entree.nom + " : catégorie " + entree.categorie);
    assert.ok(entree.niveauMax === null || Number.isInteger(entree.niveauMax), entree.nom + " : niveauMax " + entree.niveauMax);
  }
  assert.equal(estAuMaximum({ categorie: "boostStat", niveauMax: null }, 999), false);
  assert.equal(estAuMaximum({ categorie: "boostStat", niveauMax: 3 }, 3), true);
  assert.equal(estAuMaximum({ categorie: "boostStat", niveauMax: 3 }, 2), false);
});

test("les passifs d’arme restent des capacités d’armes et le dash n’est pas une active acquise", () => {
  // Vérifie les cas limites : lien à une arme d'abord, et active réservée aux boutons acquis.
  const parNom = new Map(classificationGacha().map((entree) => [entree.nom, entree.categorie]));
  assert.equal(parNom.get("Vampire"), "capaciteArme");
  assert.equal(parNom.get("Bénédiction"), "passive");
  assert.equal(parNom.get("Recharge rapide"), "passive");
  assert.equal(parNom.get("Dash prolongé"), "passive");
  assert.equal(parNom.get("Sprint"), "boostStat");
  assert.equal(parNom.get("Pas croisé"), "boostStat");
  assert.equal(parNom.get("Excalibur"), "capaciteArme");
  assert.equal(parNom.get("Pistolet"), "arme");
});

test("la chance d’arme grimpe avec le compteur puis garantit l’offre", () => {
  // Vérifie la pitié des armes sans dépendre du hasard.
  assert.equal(chanceArmePourcentage(creerEtatGacha()), 8);
  assert.equal(chanceArmePourcentage({ niveauxSansArme: 3, offresSansEpic: 0 }), 17);
  assert.equal(chanceArmePourcentage({ niveauxSansArme: 9, offresSansEpic: 0 }), 35);
  assert.equal(chanceArmePourcentage({ niveauxSansArme: 10, offresSansEpic: 0 }), 100);
  assert.equal(chanceArmePourcentage({ niveauxSansArme: 50, offresSansEpic: 0 }), 100);
});

test("seul le choix d’une arme remet le compteur d’armes à zéro", () => {
  // Un niveau résolu sans arme fait grimper le compteur, un choix d’arme le réinitialise.
  const etat = creerEtatGacha();
  noterNiveauGacha(etat, false);
  noterNiveauGacha(etat, false);
  assert.equal(etat.niveauxSansArme, 2);
  noterNiveauGacha(etat, true);
  assert.equal(etat.niveauxSansArme, 0);
});

test("la pitié épique adoucit les poids puis se remet à zéro", () => {
  // Multiplicateur progressif et remise à zéro quand une épique ou mieux est proposée.
  assert.equal(multiplicateurEpicGacha({ niveauxSansArme: 0, offresSansEpic: 4 }), 1);
  assert.equal(multiplicateurEpicGacha({ niveauxSansArme: 0, offresSansEpic: 5 }), 1.5);
  assert.equal(multiplicateurEpicGacha({ niveauxSansArme: 0, offresSansEpic: 30 }), 3);
  const etat = creerEtatGacha();
  noterOffreGacha(etat, [{ rang: 1 }]);
  assert.equal(etat.offresSansEpic, 1);
  noterOffreGacha(etat, [{ rang: 0 }, { rang: 3 }]);
  assert.equal(etat.offresSansEpic, 0);
});

test("le poids combine la rareté et la catégorie", () => {
  // Sprint : commune (45) × boost de stats (25/10) = 112,5 chances relatives.
  const sprint = poidsGachaCompetence({ nom: "Sprint", rang: 0 }, "universelle", {}, null);
  assert.equal(sprint.categorie, "boostStat");
  assert.equal(sprint.poids, 112.5);
  const excalibur = poidsGachaCompetence({ nom: "Excalibur", rang: 5 }, "epee", {}, null);
  assert.equal(excalibur.categorie, "capaciteArme");
  assert.equal(excalibur.poids, 2);
});

test("une rareté d’armes épuisée redistribue ses chances aux autres rangs", () => {
  // Ne reste que le laser mythique : son rang est forcé sans consommer de hasard supplémentaire.
  const inventaire = catalogueArmes.filter((arme) => arme.id !== "laser");
  assert.equal(tirerRangArmeDisponible(creerEtatGacha(), inventaire, suite(0)), 5);
  assert.equal(tirerRangArmeDisponible(creerEtatGacha(), catalogueArmes, suite()), null);
});
