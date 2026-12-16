const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");

const source = readFileSync("js/ennemis.js", "utf8");
const { tirerEnnemiEnfer, tirerEnnemiInfini, creerVague, statsInfini } = runInNewContext(source + "\n({ tirerEnnemiEnfer, tirerEnnemiInfini, creerVague, statsInfini })");

test("Enfer : les rats dominent au départ puis les snipers et les tanks deviennent plus fréquents", () => {
  // Vérifie les paliers, leurs milieux et le plafond après cinq minutes.
  for (const [temps, rats, snipers, tanks] of [
    [0, 62, 33, 5],
    [15000, 60, 34, 6],
    [30000, 58, 35, 7],
    [45000, 55.5, 36, 8.5],
    [60000, 53, 37, 10],
    [90000, 49, 38.5, 12.5],
    [120000, 45, 40, 15],
    [210000, 37.5, 42.5, 20],
    [300000, 30, 45, 25],
    [600000, 30, 45, 25],
  ]) {
    const comptes = { rat: 0, tireur: 0, colosse: 0 };
    for (let i = 0; i < 200; i++) {
      const type = tirerEnnemiEnfer(temps, (i + 0.5) / 200);
      comptes[type.image] += 0.5;
    }
    assert.deepEqual(comptes, { rat: rats, tireur: snipers, colosse: tanks });
  }
});

function simulerApparition() {
  // Remplace les sprites Phaser par leurs coordonnées sur un écran étroit.
  return runInNewContext(source + `
    creerEnnemi = function (scene, type, x, y) {
      // Enregistre la place réservée à chaque ennemi.
      scene.vague.restants[type.nom]--;
      scene.ennemis.push({ x, y });
    };
    faireEntrerVague`);
}

test("Les rats peuvent arriver sur un côté, deux voisins, deux opposés ou tout autour", () => {
  // Force chaque formation avec le haut comme premier côté sur un écran carré.
  const lancer = simulerApparition();
  for (const [tirage, attendus] of [[0, [0, 1, 2, 3]], [0.25, [0]], [0.5, [0, 1]], [0.75, [0, 2]]]) {
    const scene = {
      ennemis: [], vague: creerVague(1, () => 0), joueur: { x: 0, y: 0 },
      cameras: { main: { width: 600, height: 600, zoom: 1 } },
    };
    const choix = [tirage, 0];
    let graine = 42;
    lancer(scene, () => {
      // Rejoue le même tirage de cases à chaque exécution du test.
      if (choix.length) return choix.shift();
      graine = graine * 16807 % 2147483647;
      return graine / 2147483647;
    });
    const cotes = new Set();
    for (const ennemi of scene.ennemis) {
      const x = Math.round(ennemi.x / 48);
      const y = Math.round(ennemi.y / 48);
      if (Math.abs(x) > Math.abs(y)) cotes.add(x > 0 ? 1 : 3);
      else cotes.add(y > 0 ? 2 : 0);
    }
    assert.deepEqual(cotes, new Set(attendus));
    assert.equal(scene.ennemis.length, 40);
  }
});

test("Infini place toute la vague hors champ en une fois, sans superposition", () => {
  // Vérifie que même une vague entière d’un seul côté tient hors de la caméra.
  const lancer = simulerApparition();
  const scene = {
    ennemis: [], vague: creerVague(100, () => 0),
    joueur: { x: 120, y: -70 }, cameras: { main: { width: 360, height: 640, zoom: 1 } },
  };
  lancer(scene, () => 0.3);
  assert.equal(scene.ennemis.length, 2020);
  assert.equal(scene.prochainSpawnEnnemi, Infinity);
  const places = new Set();
  for (const { x, y } of scene.ennemis) {
    assert.ok(Math.abs(x - 120) >= 180 + 96 || Math.abs(y + 70) >= 320 + 96);
    places.add(Math.round((x - 120) / 48) + "," + Math.round((y + 70) / 48));
  }
  assert.equal(places.size, 2020);

  // Tire une place proche, puis une éloignée, pour des rats de même vitesse.
  scene.ennemis = [];
  scene.vague = creerVague(1, () => 0);
  lancer(scene, () => 0);
  const distances = new Set();
  for (const { x, y } of scene.ennemis) {
    const distance = Math.max(Math.abs(x - 120) - 180, Math.abs(y + 70) - 320);
    distances.add(distance);
  }
  assert.ok(Math.max(...distances) - Math.min(...distances) >= 200);
});

test("Infini fait avancer les tireurs hors champ même à portée du joueur", () => {
  // Sur un écran de 360 px, le bord droit est à 180 px du joueur.
  const avancer = runInNewContext(source + "\ndeplacerEnnemis");
  const scene = { vague: creerVague(1), projectiles: [], cameras: { main: { width: 360, height: 640 } } };
  const joueur = { x: 0, y: 0 };
  for (const typeNom of ["Tireur", "Standard"]) {
    const ennemi = { typeNom, x: 280, y: 0, porteeTir: 320, vitesse: 60, viseeRestante: 0, prochainTir: 0 };
    avancer([ennemi], joueur, 100, [ennemi], scene, 100);
    assert.equal(ennemi.x, 274);
    assert.equal(ennemi.viseeRestante, 0);
    ennemi.x = 150;
    avancer([ennemi], joueur, 100, [ennemi], scene, 200);
    assert.ok(ennemi.viseeRestante > 0);
  }
});

test("40 points permettent des vagues très différentes", () => {
  // Force plusieurs compositions, des rats seuls aux quatre tanks.
  for (const [pointsForts, tirage, rats, snipers, tanks] of [
    [0, 0, 40, 0, 0],
    [10, 0.9, 30, 0, 1],
    [30, 0.6, 10, 4, 1],
    [40, 0, 0, 8, 0],
    [40, 0.99, 0, 0, 4],
  ]) {
    const valeurs = [(pointsForts + 0.5) / 41, tirage];
    const vague = creerVague(1, () => valeurs.shift());
    assert.deepEqual({ ...vague.restants }, { Rapide: rats, Tireur: snipers, Standard: tanks });
  }
});

test("Infini dépense tout le budget et ajoute 20 points par vague sans plafond", () => {
  // Vérifie aussi les budgets partiels qui ne tombent pas juste pour un sniper.
  for (const numero of [1, 2, 5, 10, 50, 75, 100, 1000]) {
    const danger = 40 + 20 * (numero - 1);
    for (let i = 0; i < 100; i++) {
      const valeurs = [i / 100, (i * 37 % 100) / 100];
      const vague = creerVague(numero, () => valeurs.shift());
      const { Rapide, Tireur, Standard } = vague.restants;
      assert.equal(vague.danger, danger);
      assert.equal(Rapide + 5 * Tireur + 10 * Standard, danger);
      assert.equal(Rapide + Tireur + Standard, vague.total);
      assert.ok(Math.min(Rapide, Tireur, Standard) >= 0);
    }
  }
});

test("Infini épuise exactement chaque groupe sans dépasser son quota", () => {
  // Force le premier ou le dernier ticket encore disponible à chaque apparition.
  const vague = creerVague(10, () => 0.6);
  for (let i = 0; i < vague.total; i++) {
    const type = tirerEnnemiInfini(vague, i % 2 ? 0 : 0.99999);
    assert.ok(vague.restants[type.nom] > 0);
    vague.restants[type.nom]--;
  }
  assert.equal(tirerEnnemiInfini(vague), undefined);
});

test("Infini augmente les PV et les dégâts sans modifier le modèle de départ", () => {
  // Compare les trois ennemis à plusieurs vagues, y compris au-delà de la centième.
  const types = runInNewContext(source + "\ntypesEnnemis");
  for (const [numero, tank, rat, sniper] of [
    [1, [360, 25], [15, 6], [70, 15]],
    [10, [619, 28], [23, 7], [108, 17]],
    [50, [1771, 43], [59, 10], [276, 26]],
    [101, [3240, 63], [105, 15], [490, 38]],
  ]) {
    const valeurs = { Standard: tank, Rapide: rat, Tireur: sniper };
    for (const type of types) {
      const { pvMax, degats } = statsInfini(type, numero);
      assert.deepEqual([pvMax, degats], valeurs[type.nom]);
      assert.deepEqual({ ...statsInfini(type, 1) }, { pvMax: type.pvMax, degats: type.degats });
    }
  }
});
