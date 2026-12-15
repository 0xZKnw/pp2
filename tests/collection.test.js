const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");

const fichiers = ["gacha", "armes/pistolet", "armes/mitraillette", "armes/rpg", "armes/progression", "collection"];
let source = "";
for (const nom of fichiers) source += readFileSync("js/" + nom + ".js", "utf8") + "\n";
let sauvegarde;
const jeu = runInNewContext(source + `
  ({ catalogueArmes, nouvelArsenal, debloquee, chargerArsenal, rangInvocation, invoquer,
     echangerFragments, presage, preparerVoyage, puissanceCollection, proposerArme, creerEtatGacha })`, {
  localStorage: {
    getItem() {
      // Isole les sauvegardes des données du navigateur.
      return sauvegarde;
    },
  },
});

function suite(...valeurs) {
  // Rejoue les mêmes choix jusqu’à la fin du tirage.
  let position = 0;
  return function () {
    // Reprend au début quand toutes les valeurs ont servi.
    return valeurs[position++ % valeurs.length];
  };
}

test("les 1 000 tickets respectent les six taux et couvrent les 37 armes à gagner", () => {
  // Essaie chaque arme accessible à partir de chaque ticket.
  const effectifs = [0, 0, 0, 0, 0, 0];
  const disponibles = new Set();
  for (let ticket = 0; ticket < 1000; ticket++) {
    const rang = jeu.rangInvocation(ticket);
    effectifs[rang]++;
    const armes = jeu.catalogueArmes.filter(arme => {
      // Vérifie la sélection séparément des trois objets offerts.
      return arme.rang === rang && !["epee", "pistolet", "minigun"].includes(arme.id);
    });
    for (let i = 0; i < armes.length; i++) {
      const valeurs = [(ticket + .5) / 1000, (i + .5) / armes.length];
      const lot = jeu.invoquer(jeu.nouvelArsenal(), 1, suite(...valeurs))[0];
      assert.equal(lot.arme, armes[i]);
      disponibles.add(lot.arme.id);
    }
  }
  assert.deepEqual(effectifs, [450, 300, 170, 60, 18, 2]);
  assert.equal(disponibles.size, 37);
});

test("une nouvelle partie ne propose que les objets débloqués", () => {
  // Épuise les offres avec et sans un déblocage, même en forçant les rangs extrêmes.
  const profil = jeu.nouvelArsenal();
  for (const hasard of [0, .99999]) {
    const etat = jeu.creerEtatGacha();
    etat.niveauxSansArme = 10;
    etat.armesDebloquees = jeu.catalogueArmes.filter(arme => {
      // Reconstitue les choix accessibles en début de partie.
      return jeu.debloquee(profil, arme);
    });
    const prises = [jeu.catalogueArmes[0]];
    let offre;
    while ((offre = jeu.proposerArme(etat, prises, suite(hasard)))) prises.push(offre);
    const attendues = ["epee", "minigun", "pistolet"];
    if (hasard) attendues.push("batte");
    const ids = [];
    for (const arme of prises) ids.push(arme.id);
    assert.deepEqual(ids.sort(), attendues.sort());
    jeu.invoquer(profil, 1, suite(0));
  }
});

test("coûts exacts, garanties cumulées et compteurs persistants", () => {
  // Force la plus petite rareté pendant 300 tirages, puis recharge le profil.
  const profil = jeu.nouvelArsenal();
  assert.equal(profil.pieces, 10000000);
  for (let i = 1; i <= 30; i++) {
    const lots = jeu.invoquer(profil, 10, suite(0));
    assert.equal(lots.length, 10);
    assert.equal(lots[9].arme.rang, i === 30 ? 5 : i % 5 === 0 ? 4 : 3);
    assert.equal(profil.pieces, 10000000 - i * 1000);
    assert.equal(profil.legendaire, (i * 10) % 50);
    assert.equal(profil.mythique, (i * 10) % 300);
    sauvegarde = JSON.stringify(profil);
    assert.deepEqual(jeu.chargerArsenal(), profil);
  }
  profil.pieces = 100;
  for (const n of [10, 0, -1, 2, NaN, "1"]) assert.equal(jeu.invoquer(profil, n).length, 0);
  assert.equal(jeu.invoquer(profil, 1).length, 1);
  assert.equal(profil.pieces, 0);
  const avant = JSON.stringify(profil);
  assert.equal(jeu.invoquer(profil, 1).length, 0);
  assert.equal(JSON.stringify(profil), avant);
});

test("doublons, étoiles, échange unique et sauvegarde incomplète", () => {
  // Contrôle le passage de la sixième à la septième copie.
  const profil = jeu.nouvelArsenal();
  const lots = jeu.invoquer(profil, 10, suite(0));
  assert.equal(lots[0].nouveau, true);
  assert.equal(lots[5].etoiles, 5);
  assert.equal(lots[5].fragment, false);
  assert.equal(lots[6].fragment, true);
  assert.equal(profil.fragments, 3);
  assert.equal(jeu.puissanceCollection({ collection: profil }, lots[0].arme), 1.25);
  assert.equal(jeu.echangerFragments(profil, jeu.catalogueArmes[2]), true);
  assert.equal(jeu.echangerFragments(profil, jeu.catalogueArmes[2]), false);
  assert.equal(profil.fragments, 1);
  assert.equal(jeu.echangerFragments(profil, jeu.catalogueArmes[10]), false);
  sauvegarde = "{";
  assert.deepEqual(jeu.chargerArsenal(), jeu.nouvelArsenal());
  sauvegarde = '{"pieces":0,"depart":"laser","copies":{"batte":500,"laser":-1}}';
  const restaure = jeu.chargerArsenal();
  assert.equal(restaure.depart, "epee");
  assert.equal(restaure.pieces, 0);
  assert.equal(restaure.copies.batte, 6);
});

test("les signes du portail correspondent aux gains réels", () => {
  // Explore chaque paire de rangs, avec et sans mythique inédite.
  for (let a = 0; a < 6; a++) {
    for (let b = 0; b < 6; b++) {
      for (const nouveau of [true, false]) {
        const lots = [{ arme: { rang: a }, nouveau }, { arme: { rang: b }, nouveau }];
        const meilleur = Math.max(a, b);
        const scene = jeu.presage(lots, suite(.9));
        assert.equal(scene.vedette.arme.rang, meilleur);
        if (Math.min(a, b) === 5) assert.equal(scene.signe, "Paradoxe");
        else if (Math.min(a, b) === 4) assert.equal(scene.signe, "Double impact");
        else if (meilleur === 5) {
          assert.equal(scene.signe, nouveau ? "Time Travel" : "Visiteur du futur");
          assert.equal(jeu.presage(lots, suite(0)).signe, "Rewind");
        } else assert.equal(scene.signe, ["", "", "Un double", "Deux doubles", "Météore"][meilleur]);
      }
    }
  }
});

test("chaque rareté prolonge le voyage et les temps de révélation restent continus", () => {
  // Compare les durées des six rangs, puis la phase spéciale du rembobinage.
  let duree = 6;
  for (let rang = 0; rang < 6; rang++) {
    const lot = { arme: { rang }, nouveau: true };
    const voyage = jeu.preparerVoyage([lot], suite(.9));
    assert.ok(voyage.duree > duree);
    duree = voyage.duree;
    assert.equal(voyage.scenes.length, 4);
    let debut = 0;
    for (let i = 0; i < 4; i++) {
      const plan = voyage.scenes[i];
      assert.equal(plan.phase, i);
      assert.equal(plan.debut, debut);
      assert.ok(plan.secondes > 0);
      debut += plan.secondes;
    }
    assert.equal(debut, duree);
    assert.equal(voyage.scenes.at(-1).arme, lot.arme);
  }
  const rewind = jeu.preparerVoyage([{ arme: { rang: 5 } }], suite(0));
  assert.equal(rewind.signe, "Rewind");
  assert.ok(rewind.duree > duree);
});

test("une multi révèle chaque légendaire et mythique une seule fois, le meilleur lot en dernier", () => {
  // Énumère les 1 024 répartitions de lots spéciaux sur dix emplacements.
  for (let masque = 0; masque < 1024; masque++) {
    const lots = [];
    const attendus = [];
    for (let i = 0; i < 10; i++) {
      const special = masque & (1 << i);
      const arme = { id: i, rang: special ? 4 + i % 2 : 3 };
      lots.push({ arme });
      if (special) attendus.push(i);
    }
    if (!attendus.length) attendus.push(0);
    const avant = JSON.stringify(lots);
    const voyage = jeu.preparerVoyage(lots, suite(.9));
    const reveles = [];
    for (const plan of voyage.scenes) {
      if (plan.phase === 3) reveles.push(plan.arme.id);
    }
    assert.deepEqual(reveles.sort(), attendus);
    assert.equal(JSON.stringify(lots), avant);
    for (const lot of lots) assert.ok(voyage.scenes.at(-1).arme.rang >= lot.arme.rang);
  }
});
