const { test } = require("node:test");
const assert = require("node:assert/strict");
const { existsSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");
const { lireScripts } = require("./sources.js");

function creerMusiques() {
  // Remplace les balises audio par des objets qui retiennent leur lecture.
  const document = { getElementById: () => ({ paused: true, volume: 0, departs: 0, pause() { this.paused = true; } }) };
  const jouerSon = (son, reprendre) => {
    // Compte les départs depuis le début, pas les reprises.
    son.paused = false;
    if (!reprendre) son.departs++;
  };
  return runInNewContext(lireScripts("musiques") + `
    ({ choisirMusiquePartie, avancerMusiquesPartie, preparerMusiquesPartie, musiqueDesert, musiqueAnubis1, musiqueAnubis2, musiqueStanley1, musiqueStanley2, musiqueChevalier1, musiqueChevalier2, musiquePredateur1, musiquePredateur2, musiquePredateur3, musiquePilon })`,
  { document, jouerSon, volumeMusique: { valueAsNumber: 25 }, ANUBIS_FAUX: { coupe: 6350 }, STANLEY_SCELLAGE: 4150, NID_ENTREE: { carte: 11900 }, CARTE_COUPLE: { forme: 1950 }, CARTE_COLOSSE: { nom: 2550 }, DEVORATION: { carte: 18400 }, PILON_ARRIVEE: { chute: 1100 } });
}

function creerPartie(sol, boss = null) {
  // Réunit ce que la musique regarde dans une partie.
  return { estMort: false, boss, prairie: { texture: { key: "sol-" + sol } } };
}

test("le désert a sa musique et les autres époques restent silencieuses", () => {
  const jeu = creerMusiques();
  assert.equal(jeu.choisirMusiquePartie(creerPartie("antiquite")), jeu.musiqueDesert);
  assert.equal(jeu.choisirMusiquePartie(creerPartie("antiquite", { spinosaure: true })), jeu.musiqueDesert);
  for (const sol of ["moderne", "industrie", "moyen-age", "prehistoire", "jurassique"]) {
    assert.equal(jeu.choisirMusiquePartie(creerPartie(sol)), null);
  }
});

test("la musique d’Anubis suit les étapes de son combat", () => {
  const jeu = creerMusiques();
  const { musiqueAnubis1: un, musiqueAnubis2: deux } = jeu;
  for (const [etat, etatTemps, attendue] of [
    ["arrivee", 3000, null], ["arrivee", 6949, null], ["arrivee", 6950, un], ["combat", 0, un],
    ["fausseMort", 6349, null], ["fausseMort", 6350, deux], ["venueSphinx", 0, deux], ["poursuite", 0, deux],
    ["effondrement", 0, deux], ["saisie", 0, deux], ["exil", 0, deux], ["jugement", 0, deux], ["expulsion", 0, deux],
    ["execution", 0, null],
  ]) {
    assert.equal(jeu.choisirMusiquePartie(creerPartie("antiquite", { anubis: true, etat, etatTemps, aube: { musique: 6950 } })), attendue, etat);
  }
});

test("la musique de Stanley change quand son armure se ferme", () => {
  const jeu = creerMusiques();
  const { musiqueStanley1: un, musiqueStanley2: deux } = jeu;
  for (const [etat, blindageTemps, attendue] of [
    ["arrivee", 0, un], ["combat", 0, un], ["blindage", 4149, null], ["blindage", 4150, deux], ["carapace", 4900, deux], ["vaincu", 4900, null],
  ]) {
    assert.equal(jeu.choisirMusiquePartie(creerPartie("antiquite", { stanley: true, etat, blindageTemps })), attendue, etat);
  }
});

test("la musique du Pilon part à son impact et s’arrête quand il est détruit", () => {
  const jeu = creerMusiques();
  for (const [etat, etatTemps, attendue] of [
    ["arrivee", 1099, null], ["arrivee", 1100, jeu.musiquePilon], ["combat", 0, jeu.musiquePilon], ["surchauffe", 0, jeu.musiquePilon],
    ["touche", 0, jeu.musiquePilon], ["vaincu", 0, null],
  ]) {
    assert.equal(jeu.choisirMusiquePartie(creerPartie("moderne", { pilon: true, etat, etatTemps })), attendue, etat);
  }
});

test("la musique du Chevalier s’emballe avec son cri de mi-vie", () => {
  const jeu = creerMusiques();
  const { musiqueChevalier1: un, musiqueChevalier2: deux } = jeu;
  for (const [etat, phase2, enrageTemps, attendue] of [
    ["arrivee", false, 0, un], ["repos", false, 0, un], ["attaque", false, 0, un], ["enrage", true, 699, null],
    ["enrage", true, 700, deux], ["attaque", true, 1700, deux], ["repos", true, 1700, deux], ["vaincu", true, 1700, null],
  ]) {
    assert.equal(jeu.choisirMusiquePartie(creerPartie("moyen-age", { chevalier: true, etat, phase2, enrageTemps })), attendue, etat);
  }
});

test("la musique du Prédateur part avec son nom, puis laisse place à la tempête quand il crie", () => {
  const jeu = creerMusiques();
  const { musiquePredateur1: un, musiquePredateur2: deux, musiquePredateur3: trois } = jeu;
  for (const [etat, etatTemps, finale, tempete, attendue] of [
    ["couple", 0, false, false, un], ["devoration", 20900, false, false, null], ["devoration", 20960, false, false, deux],
    ["colosse", 0, false, false, deux], ["colosse", 0, true, false, null], ["colosse", 0, true, true, trois],
    ["agonie", 0, true, true, null],
  ]) {
    assert.equal(jeu.choisirMusiquePartie(creerPartie("jurassique", { predateur: true, etat, etatTemps, finale, tempete })), attendue, etat + etatTemps);
  }
});

test("une musique s’éteint en fondu, reprend après une coupure et se tait à la mort", () => {
  const jeu = creerMusiques();
  const { son } = jeu.musiqueDesert;
  const partie = creerPartie("antiquite");
  jeu.avancerMusiquesPartie(partie, 16);
  assert.deepEqual([son.paused, son.volume, son.departs], [false, 0.25, 1]);
  // L’onglet masqué suspend le son : il reprend sans repartir du début.
  son.pause();
  jeu.avancerMusiquesPartie(partie, 16);
  assert.deepEqual([son.paused, son.departs], [false, 1]);
  partie.estMort = true;
  jeu.avancerMusiquesPartie(partie, 500);
  assert.deepEqual([son.paused, son.volume], [false, 0.125]);
  jeu.avancerMusiquesPartie(partie, 500);
  assert.deepEqual([son.paused, son.volume], [true, 0]);
});

test("quitter la partie coupe la musique et retire ses écouteurs", () => {
  const jeu = creerMusiques();
  const actions = {};
  const evenements = {
    on(nom, action) { actions[nom] = action; }, once(nom, action) { actions[nom] = action; }, off(nom) { delete actions[nom]; },
  };
  const partie = { ...creerPartie("antiquite"), events: evenements, game: { events: evenements } };
  jeu.preparerMusiquesPartie(partie);
  actions.update(0, 16);
  // Un choix d’arme met la partie en pause sans couper la musique.
  actions.pause();
  assert.equal(jeu.musiqueDesert.son.paused, false);
  actions.shutdown();
  assert.equal(jeu.musiqueDesert.son.paused, true);
  assert.equal(jeu.musiqueDesert.presence, 0);
  assert.deepEqual([actions.update, actions.pause, actions.hidden], [undefined, undefined, undefined]);
});

test("les musiques du jeu sont bien fournies", () => {
  for (const nom of ["musique-desert", "musique-anubis-1", "musique-anubis-2", "musique-stanley-1", "musique-stanley-2",
    "musique-chevalier-1", "musique-chevalier-2", "musique-pilon", "musique-scorpion-1", "musique-scorpion-2"]) {
    assert.ok(existsSync(join(__dirname, "..", "assets", "audio", nom + ".m4a")), nom);
  }
});
