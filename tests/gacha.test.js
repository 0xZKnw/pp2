const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");

let source = readFileSync("js/gacha.js", "utf8") + "\n";
source += readFileSync("js/competences.js", "utf8") + "\n";
for (const fichier of ["pistolet", "mitraillette", "rpg", "progression"]) {
  source += readFileSync("js/armes/" + fichier + ".js", "utf8") + "\n";
}
const { classificationGacha, creerEtatGacha, chanceArmePourcentage, noterNiveauGacha, bonusEpicGacha, noterOffreGacha, poidsGachaCarte, choisirDansGroupe, tirerRang, tirerRangArmeDisponible, catalogueArmes, categorieDeCarte } = runInNewContext(
  source + "({ classificationGacha, creerEtatGacha, chanceArmePourcentage, noterNiveauGacha, bonusEpicGacha, noterOffreGacha, poidsGachaCarte, choisirDansGroupe, tirerRang, tirerRangArmeDisponible, catalogueArmes, categorieDeCarte })"
);

function suite(...valeurs) {
  // Fournit les tirages du test dans l’ordre prévu.
  return function () {
    // Simule un appel au générateur aléatoire du jeu.
    return valeurs.shift();
  };
}

test("chaque récompense du catalogue et des armes appartient à une seule catégorie", () => {
  // Compte les catégories : 11 armes de progression, puis le catalogue de develop.
  const entrees = classificationGacha();
  const comptes = {};
  const noms = new Set();
  for (const entree of entrees) {
    comptes[entree.categorie] = (comptes[entree.categorie] || 0) + 1;
    assert.ok(!noms.has(entree.nom), "doublon : " + entree.nom);
    noms.add(entree.nom);
  }
  assert.deepEqual(comptes, {
    arme: 11,
    capaciteArme: 24,
    passive: 15,
    boostStat: 11,
  });
});

test("les boosts cumulables sont infinis, les autres récompenses sont uniques", () => {
  // Le plafond null des boosts les garde proposables ; les autres cartes disparaissent après prise.
  for (const entree of classificationGacha()) {
    if (entree.categorie === "boostStat") {
      assert.equal(entree.niveauMax, null, entree.nom);
    } else {
      assert.equal(entree.niveauMax, 1, entree.nom);
    }
  }
});

test("un bouton futur sera une active, un boost d’arme reste un boost", () => {
  // Vérifie la règle de classement sur les champs du catalogue de develop.
  assert.equal(categorieDeCarte({ gain: 15 }), "boostStat");
  assert.equal(categorieDeCarte({ gain: 30, arme: "epee" }), "boostStat");
  assert.equal(categorieDeCarte({ effet: "x", arme: "katana" }), "capaciteArme");
  assert.equal(categorieDeCarte({ effet: "x" }), "passive");
  assert.equal(categorieDeCarte({ effet: "x", bouton: "Espace", cooldown: 8000 }), "active");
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

test("la pitié épique déplace des tickets puis garantit une épique ou mieux", () => {
  // Bonus progressif sur les tickets, remise à zéro quand une épique est proposée, garantie à douze offres.
  assert.equal(bonusEpicGacha(4), 0);
  assert.equal(bonusEpicGacha(5), 250);
  assert.equal(bonusEpicGacha(30), 1500);
  const etat = creerEtatGacha();
  noterOffreGacha(etat, [{ rang: 1 }]);
  assert.equal(etat.offresSansEpic, 1);
  noterOffreGacha(etat, [{ rang: 0 }, { rang: 3 }]);
  assert.equal(etat.offresSansEpic, 0);
  assert.equal(tirerRang(suite(0.43), false, { offresSansEpic: 5 }), 1);
  assert.equal(tirerRang(suite(0.43), false, null), 0);
  assert.deepEqual([0, 0.98, 0.99].map((valeur) => tirerRang(suite(valeur), false, { offresSansEpic: 12 })), [3, 4, 5]);
});

test("le poids d’une carte vient de sa catégorie dans son groupe de rareté", () => {
  // Boost 25/10, passive 20/10, capacité d’arme 40/10 : les intervalles suivent ces poids.
  assert.equal(poidsGachaCarte({ gain: 15 }, null), 2.5);
  assert.equal(poidsGachaCarte({ effet: "x" }, null), 2);
  assert.equal(poidsGachaCarte({ effet: "x", arme: "epee" }, null), 4);
  assert.equal(poidsGachaCarte({ effet: "x", bouton: "Espace" }, null), 1.5);
  const groupe = [{ gain: 15 }, { effet: "x" }];
  assert.equal(choisirDansGroupe(groupe, null, suite(0.5)), 0);
  assert.equal(choisirDansGroupe(groupe, null, suite(0.6)), 1);
});

test("une rareté d’armes épuisée redistribue ses chances aux autres rangs", () => {
  // Ne reste que le laser mythique : son rang est forcé ; catalogue entier possédé : aucun rang.
  const inventaire = catalogueArmes.filter((arme) => arme.id !== "laser");
  assert.equal(tirerRangArmeDisponible(creerEtatGacha(), inventaire, suite(0)), 5);
  assert.equal(tirerRangArmeDisponible(creerEtatGacha(), catalogueArmes, suite()), null);
});
