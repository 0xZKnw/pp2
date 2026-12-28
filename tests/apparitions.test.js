const { test } = require("node:test");
const assert = require("node:assert/strict");
const { lireScripts } = require("./sources.js");
const { runInNewContext } = require("node:vm");

const source = lireScripts("ennemis/bestiaire", "ennemis/vagues", "ennemis/combat");
const { tirerEnnemiEnfer, creerVague, statsInfini } = runInNewContext(source + "\n({ tirerEnnemiEnfer, creerVague, statsInfini })");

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
      scene.ennemis.push({ x, y, type });
    };
    faireEntrerVague`);
}

test("Infini limite chaque vague aux espèces de son époque sans perdre de points", () => {
  // Force les six époques, y compris celles sans tanks ou sans tireurs.
  const lancer = simulerApparition();
  const mondes = ["moderne", "industrie", "moyen-age", "antiquite", "prehistoire", "jurassique"];
  for (const [index, epoque] of mondes.entries()) {
    const valeurs = [(index + 0.5) / mondes.length, 0.95, 0.7];
    const vague = creerVague(1, () => valeurs.shift() ?? 0.4);
    assert.equal(vague.epoque, epoque);
    const scene = {
      ennemis: [], vague, joueur: { x: 0, y: 0 },
      cameras: { main: { width: 800, height: 600, zoom: 1 } },
    };
    lancer(scene);
    assert.equal(scene.ennemis.length, vague.total);
    let danger = 0;
    for (const ennemi of scene.ennemis) {
      assert.equal(ennemi.type.epoque, epoque);
      danger += ennemi.type.danger;
    }
    assert.equal(danger, 30);
    assert.equal(vague.restants.length, 0);
  }
});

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
    assert.equal(scene.ennemis.length, scene.vague.total);
  }
});

test("Infini ajoute cinq secondes après chaque duel sans dépasser une minute", () => {
  // Vérifie aussi les sauts de vague depuis le terminal.
  const dureeVague = runInNewContext(source + "\ndureeVague");
  for (const [numero, secondes] of [[1, 22], [4, 22], [6, 27], [9, 27], [11, 32], [21, 42], [39, 57], [41, 60], [999, 60]]) {
    assert.equal(dureeVague(numero), secondes * 1000);
  }
});

test("la pause après une vague dure 3 secondes, et 10 avant un mini-boss ou un boss", () => {
  // Compare les vagues ordinaires à celles qui précèdent un duel.
  const pauseApresVague = runInNewContext(source + "\npauseApresVague");
  for (const [numero, pause] of [[1, 3000], [3, 3000], [4, 10000], [6, 3000], [9, 10000], [14, 10000]]) {
    assert.equal(pauseApresVague(numero), pause);
  }
});

test("Infini place toute la vague hors champ en une fois, sans superposition", () => {
  // Vérifie que même une vague entière d’un seul côté tient hors de la caméra.
  const lancer = simulerApparition();
  const scene = {
    ennemis: [], tempsSurvie: 500, vague: creerVague(101, () => 0),
    joueur: { x: 120, y: -70 }, cameras: { main: { width: 360, height: 640, zoom: 1 } },
  };
  // Conserve un test de charge de 1 440 ennemis malgré les nouveaux coûts.
  scene.vague.restants = Array(1440).fill(scene.vague.restants[0]);
  scene.vague.total = 1440;
  lancer(scene, () => 0.3);
  assert.equal(scene.ennemis.length, 1440);
  assert.equal(scene.prochainSpawnEnnemi, 60500);
  const places = new Set();
  for (const { x, y } of scene.ennemis) {
    assert.ok(Math.abs(x - 120) >= 180 + 96 || Math.abs(y + 70) >= 320 + 96);
    places.add(Math.round((x - 120) / 48) + "," + Math.round((y + 70) / 48));
  }
  assert.equal(places.size, 1440);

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

test("Coop répartit les entrées hors des deux écrans autour des joueurs debout", () => {
  // Croise les deux directions de séparation avec une chute de J1 ou de J2.
  const lancer = simulerApparition();
  for (const distance of [-5000, -650, 650, 5000]) {
    for (const tombe of [0, 1, 2]) {
      const scene = {
        ennemis: [], vague: creerVague(1, () => 0),
        membres: [{ x: 0, y: 0, aTerre: tombe === 1 }, { x: distance, y: 0, aTerre: tombe === 2 }],
        cameras: { main: { width: 800, height: 600, zoom: 1 } },
        vueInvite: { largeur: 1200, hauteur: 720 },
      };
      lancer(scene, () => .3);
      assert.equal(scene.ennemis.length, scene.vague.total);
      for (const joueur of scene.membres) {
        let proches = 0;
        for (const ennemi of scene.ennemis) {
          const dx = Math.abs(ennemi.x - joueur.x);
          assert.ok(dx >= 600 + 96 || Math.abs(ennemi.y) >= 360 + 96);
          if (dx < 2000) proches++;
        }
        if (Math.abs(distance) === 5000) {
          const attendus = tombe ? scene.vague.total : scene.vague.total / 2;
          assert.equal(proches, joueur.aTerre ? 0 : attendus);
        }
      }
    }
  }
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

test("30 points permettent des vagues modernes très différentes", () => {
  // Force plusieurs compositions, des ennemis de contact aux trois tanks.
  for (const [pointsForts, tirage, rapides, tireurs, tanks] of [
    [0, 0, 12, 0, 0],
    [10, 0.9, 8, 0, 1],
    [20, 0.6, 6, 1, 1],
    [30, 0, 10, 1, 0],
    [30, 0.99, 0, 0, 3],
  ]) {
    const valeurs = [0, (pointsForts + 0.5) / 31, tirage];
    const vague = creerVague(1, () => valeurs.shift() ?? 0);
    const quantites = { Rapide: 0, Tireur: 0, Standard: 0 };
    for (const espece of vague.restants) quantites[espece.nom]++;
    assert.deepEqual(quantites, { Rapide: rapides, Tireur: tireurs, Standard: tanks });
  }
});

test("Le nombre de tireurs reste plafonné, survivants compris", () => {
  // Essaie de nombreuses vagues dans toutes les époques, du début aux vagues tardives.
  const tireDeLoin = runInNewContext(source + "\ntireDeLoin");
  for (const [numero, presents, places] of [[1, 0, 1], [1, 1, 0], [4, 0, 2], [8, 1, 2], [16, 0, 5], [36, 0, 10], [101, 4, 6]]) {
    let maximum = 0;
    for (let i = 0; i < 200; i++) {
      const vague = creerVague(numero, Math.random, [], presents);
      maximum = Math.max(maximum, vague.restants.filter(tireDeLoin).length);
      assert.equal(vague.restants.reduce((somme, type) => somme + type.danger, 0), vague.danger);
    }
    assert.equal(maximum, places);
  }
});

test("Infini dépense tout le budget, avec +5, +10 puis +15 sans plafond", () => {
  // Vérifie les deux changements de rythme et les vagues tardives.
  for (const [numero, danger] of [[1, 30], [2, 35], [3, 40], [4, 45], [5, 0], [6, 60], [11, 110], [14, 140], [15, 0], [16, 165], [21, 240], [101, 1440], [1001, 14940]]) {
    // Une vague tardive compte des milliers d’ennemis : dix tirages répartis suffisent.
    for (let i = 0; i < 100; i += numero > 100 ? 10 : 1) {
      const valeurs = [i / 100, (i * 37 % 100) / 100, (i * 17 % 100) / 100];
      const vague = creerVague(numero, () => valeurs.shift() ?? 0.4);
      assert.equal(vague.danger, danger);
      assert.equal(vague.restants.reduce((somme, type) => somme + type.danger, 0), danger);
      assert.equal(vague.restants.length, vague.boss || vague.miniBoss ? 0 : vague.total);
    }
  }
});

test("Infini augmente les PV et les dégâts sans modifier le modèle de départ", () => {
  // Compare les trois ennemis à plusieurs vagues, y compris au-delà de la centième.
  const types = runInNewContext(source + "\ntypesEnnemis");
  for (const [numero, tank, rat, sniper] of [
    [1, [360, 25], [15, 6], [70, 15]],
    [10, [619, 28], [23, 7], [108, 17]],
    [50, [2347, 43], [83, 10], [388, 26]],
    [101, [4550, 63], [160, 15], [745, 38]],
  ]) {
    const valeurs = { Standard: tank, Rapide: rat, Tireur: sniper };
    for (const type of types) {
      const { pvMax, degats } = statsInfini(type, numero);
      assert.deepEqual([pvMax, degats], valeurs[type.nom]);
      assert.deepEqual({ ...statsInfini(type, 1) }, { pvMax: type.pvMax, degats: type.degats });
    }
  }
});

test("Les élites restent dans le budget et les combats de boss remplacent la vague dans chaque époque", () => {
  // Contrôle six cycles complets, même au-delà de la vague 100.
  for (let monde = 0; monde < 6; monde++) {
    for (let numero = 91; numero <= 110; numero++) {
      const vague = creerVague(numero, () => (monde + 0.5) / 6);
      if (numero % 10 === 0) {
        assert.ok(vague.boss && vague.total === 1 && vague.restants.length === 0);
        continue;
      }
      if (numero % 5 !== 0) {
        assert.ok(!vague.restants.some(type => type.miniBoss));
        const elites = vague.restants.filter(type => type.elite);
        assert.equal(elites.length, 4);
        const elite = elites[0];
        const normal = { ...elite, elite: false };
        assert.ok(statsInfini(elite, numero).pvMax > statsInfini(normal, numero).pvMax);
        assert.ok(statsInfini(elite, numero).degats > statsInfini(normal, numero).degats);
        continue;
      }
      assert.equal(vague.total, 1);
      assert.equal(vague.restants.length, 0);
      assert.ok(vague.miniBoss);
    }
  }
});

test("Les élites arrivent après la vague 5 et deviennent plus fréquentes", () => {
  // Compte les élites sur de nombreuses vagues de chaque palier.
  const chanceElite = runInNewContext(source + "\nchanceElite");
  for (const [numero, chance] of [[1, 0], [5, 0], [6, 0.2], [16, 0.7], [22, 1], [101, 1]]) {
    assert.ok(Math.abs(chanceElite(numero) - chance) < 0.000001);
  }
  for (let i = 0; i < 200; i++) {
    assert.ok(!creerVague(1 + i % 4).restants.some(type => type.elite));
    assert.ok(creerVague(22).restants.some(type => type.elite));
  }
});

test("Chaque élite résiste à au moins six coups de départ et progresse avec la vague", () => {
  // Compare toutes les espèces avec leur version normale sans modifier le bestiaire.
  const { bestiaire, creerElite } = runInNewContext(source + "\n({ bestiaire, creerElite })");
  for (const type of bestiaire) {
    const elite = creerElite(type);
    assert.ok(!type.elite && elite.echelle > type.echelle && elite.taille > type.taille);
    const debut = statsInfini(elite, 1);
    assert.ok(debut.pvMax >= 180);
    assert.ok(debut.degats > statsInfini(type, 1).degats);
    assert.ok(statsInfini(elite, 11).pvMax > debut.pvMax);
    assert.ok(statsInfini(elite, 101).degats > debut.degats);
  }
});

test("Les vagues 1 à 15 peuvent enchaîner les mondes 1, 3 puis 1", () => {
  // Force trois tirages et vérifie aussi les mini-boss et les retours du terminal.
  const mondes = [];
  const attendus = ["moderne", "moyen-age", "moderne"];
  for (let numero = 1; numero <= 15; numero++) {
    const tranche = Math.floor((numero - 1) / 5);
    const vague = creerVague(numero, () => tranche === 1 ? 0.25 : 0, mondes);
    assert.equal(vague.epoque, attendus[tranche]);
    assert.ok(vague.restants.every(type => type.epoque === vague.epoque));
    assert.equal(mondes.length, tranche + 1);
  }
  assert.equal(creerVague(10, () => 0.99, mondes).epoque, "moyen-age");
  assert.equal(creerVague(1, () => 0.99, []).epoque, "jurassique");
});

test("Anubis et le Prédateur n’arrivent qu’aux vagues 25, 50, 75…, chacun dans son époque", () => {
  // Joue de nombreuses parties de cent vagues avec le vrai hasard et compte les boss majeurs.
  const comptes = { anubis: 0, predateur: 0 };
  for (let partie = 0; partie < 200; partie++) {
    const mondes = [];
    for (let numero = 5; numero <= 100; numero += 5) {
      const vague = creerVague(numero, Math.random, mondes);
      assert.equal(Boolean(vague.majeur), numero % 25 === 0);
      if (!vague.majeur) continue;
      assert.ok(vague.boss && !vague.miniBoss && vague.total === 1);
      assert.equal(vague.majeur, { antiquite: "anubis", jurassique: "predateur" }[vague.epoque]);
      comptes[vague.majeur]++;
    }
    assert.ok(mondes.every((epoque, i) => epoque !== mondes[i - 1]));
  }
  assert.ok(comptes.anubis > 300 && comptes.predateur > 300, JSON.stringify(comptes));
});

test("Chaque monde de départ donne accès aux cinq autres à la vague 6", () => {
  // Parcourt les six départs et les cinq intervalles du second tirage.
  const departs = new Set();
  for (let i = 0; i < 6; i++) {
    const suivants = new Set();
    for (let j = 0; j < 5; j++) {
      const mondes = [];
      const debut = creerVague(1, () => (i + 0.5) / 6, mondes);
      const suite = creerVague(6, () => (j + 0.5) / 5, mondes);
      assert.notEqual(debut.epoque, suite.epoque);
      departs.add(debut.epoque);
      suivants.add(suite.epoque);
    }
    assert.equal(suivants.size, 5);
  }
  assert.equal(departs.size, 6);
});

test("les PV et dégâts progressent sur les 999 vagues accessibles depuis le terminal", () => {
  // L’arrondi peut laisser deux vagues consécutives à égalité, jamais faire baisser une valeur.
  const { bestiaire, creerElite } = runInNewContext(source + "\n({ bestiaire, creerElite })");
  for (const espece of bestiaire) {
    for (const type of [espece, creerElite(espece)]) {
      const debut = statsInfini(type, 1);
      let avant = debut;
      for (let numero = 2; numero <= 999; numero++) {
        const apres = statsInfini(type, numero);
        assert.ok(apres.pvMax >= avant.pvMax && apres.degats >= avant.degats, type.image);
        avant = apres;
      }
      assert.ok(avant.pvMax > debut.pvMax && avant.degats > debut.degats, type.image);
    }
  }
});

test("chaque époque contient une seule espèce ordinaire éliminée en un coup au départ", () => {
  // Compare les PV effectifs aux dégâts de la première épée.
  const { bestiaire, epoquesVagues } = runInNewContext(source + "\n({ bestiaire, epoquesVagues })");
  const fragiles = [];
  for (const epoque of epoquesVagues) {
    const especes = bestiaire.filter(type => type.epoque === epoque);
    const faibles = especes.filter(type => statsInfini(type, 1).pvMax <= 30);
    assert.equal(faibles.length, 1, epoque);
    assert.equal(faibles[0].danger, 1);
    fragiles.push(faibles[0].image);
    for (const type of especes) {
      assert.ok(statsInfini(type, 25).pvMax > 30);
      assert.ok(statsInfini(type, 25).pvMax > statsInfini(type, 10).pvMax);
    }
  }
  assert.deepEqual(fragiles, ["pigeon", "rat", "gobelin", "momie", "dodo", "compso"]);
});
