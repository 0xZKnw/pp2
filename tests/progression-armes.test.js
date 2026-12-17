const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync, existsSync } = require("node:fs");
const { runInNewContext } = require("node:vm");

let source = readFileSync("js/gacha.js", "utf8") + "\n" + readFileSync("js/competences.js", "utf8") + "\n" + readFileSync("js/epee.js", "utf8") + "\n";
for (const fichier of ["pistolet", "mitraillette", "rpg", "catalogue", "progression"]) {
  source += readFileSync("js/armes/" + fichier + ".js", "utf8") + "\n";
}
const jeu = runInNewContext(source + "({famillesArmes, catalogueArmes, armesParId, fichierImageArme, verifierArbres, offrirArme, choixArmes, confirmerArme, detailsArme, regrouperCompetences, epeeMetal})");

function partie() {
  // Remplace les objets graphiques par leurs définitions pour isoler les décisions.
  return {
    emplacements: { epee: jeu.armesParId.get("epee") }, lots: [],
    obtenirArme(arme) {
      // Remplace une seule case.
      this.emplacements[arme.famille] = arme;
    }
  };
}

test("un tirage propose deux choix maximum, familles et évolutions mélangées", () => {
  // Avec l’épée équipée, les options sont batte, pistolet, aiguisee et givre.
  const scene = partie();
  jeu.offrirArme(scene);
  const choix = jeu.choixArmes(scene, () => .5).map(arme => arme.id);
  assert.equal(choix.join(","), "pistolet,batte");
  // Le lot garde ses propositions même si le hasard change ensuite.
  assert.equal(jeu.choixArmes(scene, () => 0).map(arme => arme.id).join(","), choix.join(","));
});

test("les chances d’un rang restent proportionnelles à sa rareté", () => {
  // 500 chances sur 840 pour la commune : .59 reste commune, .6 passe peu commune.
  const commun = partie();
  jeu.offrirArme(commun);
  assert.equal(jeu.choixArmes(commun, () => .59).map(arme => arme.id).join(","), "pistolet,batte");
  const rare = partie();
  jeu.offrirArme(rare);
  assert.equal(jeu.choixArmes(rare, () => .6).map(arme => arme.id).join(","), "aiguisee,pistolet");
  const tresRare = partie();
  jeu.offrirArme(tresRare);
  assert.equal(jeu.choixArmes(tresRare, () => .99).map(arme => arme.id).join(","), "givre,aiguisee");
});

test("chaque choix consomme un seul lot et les tirages s’arrêtent quand tout est terminé", () => {
  // Deux tirages successifs : la branche choisie remplace l’arme et interdit l’autre.
  const scene = partie();
  jeu.offrirArme(scene);
  jeu.choixArmes(scene, () => .99);
  assert.ok(jeu.confirmerArme(scene, jeu.armesParId.get("givre")));
  assert.equal(scene.emplacements.epee.id, "givre");
  assert.equal(scene.lots.length, 0);
  assert.equal(jeu.confirmerArme(scene, jeu.armesParId.get("givre")), false);
  jeu.offrirArme(scene);
  const choix = jeu.choixArmes(scene).map(arme => arme.id);
  assert.equal(choix.includes("katana"), false);
  assert.equal(choix.length, 2);
  assert.equal(jeu.confirmerArme(scene, jeu.armesParId.get("katana")), false);
  assert.equal(scene.lots.length, 1);
  // Quand les trois familles sont au bout de leur arbre, plus aucun tirage n’est proposé.
  scene.emplacements = {
    epee: jeu.armesParId.get("laser"), batte: jeu.armesParId.get("marteau"),
    pistolet: jeu.armesParId.get("rpg"),
  };
  scene.lots = [];
  jeu.offrirArme(scene);
  assert.equal(scene.lots.length, 0);
});

test("une catégorie forcée bascule si elle est épuisée", () => {
  // Toutes les familles sont présentes : /nouvelle doit proposer des évolutions.
  const scene = partie();
  scene.emplacements.batte = jeu.armesParId.get("batte");
  scene.emplacements.pistolet = jeu.armesParId.get("pistolet");
  scene.lots.push({ type: "nouvelle", choix: null });
  const choix = jeu.choixArmes(scene, () => 0).map(arme => arme.id);
  assert.equal(scene.lots[0].type, "evolution");
  assert.equal(choix.join(","), "aiguisee,hache");
});

test("les arbres refusent les cycles, doublons, liens cassés et nœuds isolés", () => {
  // Injecte chaque erreur dans une copie du catalogue.
  for (const suites of [["epee"], ["absente"], ["givre", "givre"], ["batte"], []]) {
    const index = new Map(jeu.armesParId);
    index.set("epee", { famille: "epee", suites });
    assert.throws(() => jeu.verifierArbres(["epee", "batte", "pistolet"], index));
  }
  assert.throws(() => runInNewContext(source.replace('id: "double"', 'id: "katana"')), /en double/);
});

test("chaque famille possède au moins deux branches jouables et des images existantes", () => {
  // Contrôle la structure minimale des arbres et la présence de chaque PNG local.
  for (const famille of jeu.famillesArmes) {
    const branches = jeu.catalogueArmes.filter(arme => arme.famille === famille && arme.suites.length === 0);
    assert.ok(branches.length >= 2, famille + " doit avoir au moins deux branches finales");
  }
  for (const arme of jeu.catalogueArmes) {
    assert.ok(existsSync(jeu.fichierImageArme(arme)), "Image absente pour " + arme.id);
    const texte = jeu.detailsArme({ competences: {} }, arme);
    assert.ok(texte.includes("dégâts"), "Description invalide pour " + arme.id);
  }
});

test("le tirage de compétences exclut les armes et conserve les compatibilités après évolution", () => {
  // Vérifie que Katana double et Épée laser double gardent les compétences d’épée.
  for (const id of ["aiguisee", "katana", "double", "laser", "givre"]) {
    const arme = jeu.armesParId.get(id);
    const groupes = jeu.regrouperCompetences(arme.compatibilites, {});
    const cartes = groupes.flat();
    assert.equal(cartes.some(carte => carte.id), false);
    assert.ok(cartes.some(carte => carte.nom === "Tranchant"));
    assert.ok(cartes.some(carte => carte.nom === "Lame jumelle"));
  }
  const groupesMinigun = jeu.regrouperCompetences(jeu.armesParId.get("minigun").compatibilites, {}).flat();
  assert.ok(groupesMinigun.some(carte => carte.nom === "Double détente"));
  assert.ok(groupesMinigun.some(carte => carte.nom === "Tir croisé"));
  const groupesRpg = jeu.regrouperCompetences(jeu.armesParId.get("rpg").compatibilites, {}).flat();
  assert.ok(groupesRpg.some(carte => carte.nom === "Double détente"));
  assert.equal(groupesRpg.some(carte => carte.nom === "Tir croisé"), false);
});

test("les outils de l’Arsenal calculent correctement les lignées et écarts", () => {
  // Isole les fonctions d’analyse sans dépendre du DOM du navigateur.
  const arsenal = runInNewContext(
    source + readFileSync("js/arsenal.js", "utf8") + "\n({ detailsStatsArsenal, collecterCheminArsenal, comparerParentArsenal, parentsArsenal })",
    { document: { getElementById: () => null }, window: {}, ouvrirArsenal: {}, retourArsenal: {} }
  );
  const katana = jeu.armesParId.get("katana");
  const chemin = arsenal.collecterCheminArsenal(katana);
  assert.deepEqual([...chemin].sort(), ["aiguisee", "double", "epee", "katana", "laser"]);
  assert.equal(chemin.has("givre"), false);
  const comparaison = arsenal.comparerParentArsenal(katana, arsenal.parentsArsenal.get("katana"));
  assert.match(comparaison, /\+5 dégâts/);
  assert.match(comparaison, /−85 ms de délai/);
  const statsLaser = arsenal.detailsStatsArsenal(jeu.armesParId.get("laser"));
  assert.ok(statsLaser.includes("Double lame") && statsLaser.includes("Portée 112 px"));
});

test("la console ne propose que les récompenses disponibles pour chaque équipement", () => {
  // Essaie chaque arme de chaque famille, y compris une case vide.
  const terminal = readFileSync("js/terminal.js", "utf8");
  const donner = runInNewContext(source + terminal + "\ndonnerObjet");
  const familles = jeu.famillesArmes.map(famille => [
    null, ...jeu.catalogueArmes.filter(arme => arme.famille === famille),
  ]);
  for (const epee of familles[0]) {
    for (const batte of familles[1]) {
      for (const pistolet of familles[2]) {
        const armes = [epee, batte, pistolet];
        const nouvelle = armes.includes(null);
        const evolution = armes.some(arme => arme && arme.suites.length > 0);
        for (const [commande, type, possible] of [
          ["/roll", "toutes", nouvelle || evolution],
          ["/nouvelle", "nouvelle", nouvelle],
          ["/evolution", "evolution", evolution],
        ]) {
          const scene = { emplacements: { epee, batte, pistolet }, lots: [], revelerLot: false };
          const message = donner(scene, commande);
          assert.equal(scene.revelerLot, possible);
          assert.equal(scene.lots.length, possible ? 1 : 0);
          if (possible) {
            assert.equal(scene.lots[0].type, type);
            assert.equal(scene.lots[0].choix, null);
            assert.match(message, /^1 récompense/);
          } else {
            assert.equal(message, "Aucune option disponible.");
          }
        }
      }
    }
  }
});
