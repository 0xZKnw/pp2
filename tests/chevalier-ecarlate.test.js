const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");

const source = readFileSync("js/boss.js", "utf8") + "\n" + readFileSync("js/chevalier-ecarlate.js", "utf8");
const jeu = runInNewContext(source + `
  // Le test suit les décisions du boss sans produire de dessin.
  laisserFantome = Object;
  viderCombat = Object;
  ({
    dureeCoupChevalier, choisirCoupChevalier, joueurDansCouloir, joueurDansEntaille, angleTitan, choisirAbri,
    preparerCoupChevalier, declencherGrandeAttaque, CHEVALIER_DUREES, ESTOCADE_DEMI_LARGEUR, CHUTE_RAYON,
    TAILLADE_PORTEE, TAILLADE_DEMI_ANGLE, TITAN_ALLER, TITAN_ARRET, ARENE_RAYON, ABRI_RAYON, JUGEMENT_PLUIE,
  })`);
const VITESSE_JOUEUR = 240 / 1000;

function creerScene(pv = 2400) {
  // Place un boss et un joueur face à face, sans la scène de Phaser.
  const scene = { joueur: { x: 0, y: 0 }, projectiles: [] };
  scene.boss = {
    x: 300, y: 0, pv, pvMax: 2400, phase2: false, jugementLance: false, hauteurSaut: 0, solide: true,
    etat: "repos", attaque: null, sprite: {},
  };
  return scene;
}

test("l’estocade et la chute laissent le temps de sortir de la zone en marchant", () => {
  // Compare la marche possible après le verrouillage avec la zone, même pour un coup enchaîné en phase 2.
  const boss = { phase2: true, attaque: { type: "estocade", phase: "annonce", reste: 0, enchaine: true } };
  const resteEstocade = jeu.dureeCoupChevalier(boss) * 0.55;
  assert.ok(resteEstocade * VITESSE_JOUEUR > jeu.ESTOCADE_DEMI_LARGEUR);
  boss.attaque.type = "chute";
  const resteChute = jeu.dureeCoupChevalier(boss) * 0.4 + jeu.CHEVALIER_DUREES.chute.actif;
  assert.ok(resteChute * VITESSE_JOUEUR > jeu.CHUTE_RAYON);
});

test("la phase 2 accélère les coups ordinaires sans changer les grandes attaques", () => {
  // Mesure la même annonce avant et après la rage.
  for (const type of Object.keys(jeu.CHEVALIER_DUREES)) {
    const attaque = { type, phase: "annonce", reste: 0, enchaine: false };
    const normale = jeu.dureeCoupChevalier({ phase2: false, attaque });
    const rapide = jeu.dureeCoupChevalier({ phase2: true, attaque });
    if (type === "titan" || type === "jugement") {
      assert.equal(rapide, normale);
    } else {
      assert.ok(rapide < normale);
    }
  }
});

test("le chevalier ne répète jamais un coup et réserve ceux de mêlée aux joueurs proches", () => {
  // Essaie chaque position du tirage pour chaque coup précédent, des deux côtés de la limite.
  const tous = ["taillade", "cyclone", "estocade", "lames", "chute"];
  const loin = ["estocade", "lames", "chute"];
  for (const distance of [100, 330, 331, 500]) {
    const possibles = distance <= 330 ? tous : loin;
    for (const dernierCoup of [null, ...tous]) {
      const attendus = new Set(possibles);
      attendus.delete(dernierCoup);
      const obtenus = new Set();
      for (let i = 0; i < attendus.size; i++) {
        const tirage = (i + 0.5) / attendus.size;
        obtenus.add(jeu.choisirCoupChevalier({ dernierCoup }, distance, () => tirage));
      }
      assert.deepEqual(obtenus, attendus);
    }
  }
});

test("la taillade compte trois coups et la phase 2 double les trois autres", () => {
  // Vérifie le nombre de coups encore à enchaîner au début de chaque attaque.
  for (const [type, normale, phase2] of [["taillade", 2, 2], ["estocade", 0, 1], ["lames", 0, 1], ["chute", 0, 1], ["cyclone", 0, 0]]) {
    const scene = creerScene();
    jeu.preparerCoupChevalier(scene, scene.boss, type);
    assert.equal(scene.boss.attaque.reste, normale, type);
    scene.boss.phase2 = true;
    jeu.preparerCoupChevalier(scene, scene.boss, type);
    assert.equal(scene.boss.attaque.reste, phase2, type);
  }
});

test("les zones blessent devant la lame, jamais derrière ni sur les côtés", () => {
  // Essaie un couloir vertical, puis un arc tourné vers la gauche où l’angle passe de 180 à -180 degrés.
  const bas = Math.PI / 2;
  assert.ok(jeu.joueurDansCouloir({ x: 30, y: 400 }, 0, 0, bas, 690, 38));
  assert.ok(!jeu.joueurDansCouloir({ x: 39, y: 400 }, 0, 0, bas, 690, 38));
  assert.ok(!jeu.joueurDansCouloir({ x: 0, y: -1 }, 0, 0, bas, 690, 38));
  assert.ok(!jeu.joueurDansCouloir({ x: 0, y: 691 }, 0, 0, bas, 690, 38));
  const boss = { x: 0, y: 0 };
  assert.ok(jeu.joueurDansEntaille({ x: -150, y: 20 }, boss, Math.PI));
  assert.ok(jeu.joueurDansEntaille({ x: -150, y: -20 }, boss, Math.PI));
  assert.ok(!jeu.joueurDansEntaille({ x: 150, y: 0 }, boss, Math.PI));
  assert.ok(!jeu.joueurDansEntaille({ x: -jeu.TAILLADE_PORTEE - 1, y: 0 }, boss, Math.PI));
});

test("la lame titanesque tourne, s’arrête, puis revient dans l’autre sens", () => {
  // Lit l’angle à chaque étape du balayage, dans les deux sens de départ.
  for (const sens of [-1, 1]) {
    const attaque = { phase: "actif", angle: 0, sens, temps: jeu.TITAN_ALLER };
    const extreme = jeu.angleTitan(attaque);
    assert.equal(Math.sign(extreme), sens);
    attaque.temps = jeu.TITAN_ALLER + jeu.TITAN_ARRET;
    assert.equal(jeu.angleTitan(attaque), extreme);
    attaque.temps += 1000;
    assert.ok(Math.abs(jeu.angleTitan(attaque)) < Math.abs(extreme));
    attaque.phase = "annonce";
    assert.equal(jeu.angleTitan(attaque), 0);
  }
});

test("le cercle sûr du jugement reste dans l’arène, hors du boss et à portée de marche", () => {
  // Essaie des positions du joueur du contact du boss jusqu’au bord de l’arène.
  const boss = { x: 0, y: 0 };
  const delai = jeu.CHEVALIER_DUREES.jugement.actif - jeu.JUGEMENT_PLUIE;
  for (let distance = 85; distance <= jeu.ARENE_RAYON; distance += 5) {
    const joueur = { x: distance, y: 0 };
    const abri = jeu.choisirAbri(joueur, boss);
    const trajet = Math.hypot(abri.x - joueur.x, abri.y - joueur.y) - jeu.ABRI_RAYON;
    assert.ok(Math.hypot(abri.x, abri.y) <= jeu.ARENE_RAYON);
    assert.ok(Math.hypot(abri.x, abri.y) >= 146);
    // Garde au moins une demi-seconde pour repérer le cercle.
    assert.ok(trajet / VITESSE_JOUEUR <= delai - 500);
  }
});

test("chaque grande attaque part une seule fois et attend que le boss soit au sol", () => {
  // Descend la vie du boss par étapes, comme pendant un combat.
  const scene = creerScene(1201);
  const boss = scene.boss;
  jeu.declencherGrandeAttaque(scene, boss);
  assert.equal(boss.etat, "repos");
  boss.pv = 1200;
  boss.hauteurSaut = 400;
  jeu.declencherGrandeAttaque(scene, boss);
  assert.equal(boss.etat, "repos");
  boss.hauteurSaut = 0;
  jeu.declencherGrandeAttaque(scene, boss);
  assert.equal(boss.etat, "enrage");
  assert.ok(boss.phase2);

  // Un coup très puissant ne doit pas couper la lame titanesque.
  jeu.preparerCoupChevalier(scene, boss, "titan");
  boss.pv = 480;
  jeu.declencherGrandeAttaque(scene, boss);
  assert.equal(boss.attaque.type, "titan");
  boss.attaque = null;
  boss.etat = "repos";
  jeu.declencherGrandeAttaque(scene, boss);
  assert.equal(boss.attaque.type, "jugement");
  boss.attaque = null;
  boss.etat = "repos";
  jeu.declencherGrandeAttaque(scene, boss);
  assert.equal(boss.etat, "repos");
});

test("chaque bruitage demandé par le boss a son fichier et sa balise", () => {
  // Compare les noms écrits dans le code avec la liste de sons.js, index.html et le dossier audio.
  const sons = readFileSync("js/sons.js", "utf8");
  const page = readFileSync("index.html", "utf8");
  const liste = sons.slice(sons.indexOf("for (const nom of ["), sons.indexOf("]) {"));
  const noms = [...liste.matchAll(/"([^"]+)"/g)].map((resultat) => resultat[1]);
  const demandes = [...source.matchAll(/sonChevalier\?\.\("([^"]+)"/g)].map((resultat) => resultat[1]);
  assert.equal(noms.length, 17);
  for (const nom of noms) {
    const fichier = "assets/audio/chevalier-" + nom + ".wav";
    assert.ok(page.includes('id="chevalier-' + nom + '" src="' + fichier + '"'), nom);
    assert.equal(readFileSync(fichier).toString("latin1", 0, 4), "RIFF");
    // Le numéro de la taillade est ajouté au moment du coup.
    assert.ok(demandes.includes(nom.replace(/\d$/, "")), nom);
  }
  for (const nom of demandes) assert.ok(noms.includes(nom) || nom === "taillade-", nom);
});

test("les bruitages se relaient sans se couper et suivent la pause", () => {
  // Remplace les éléments audio par des objets qui retiennent seulement s’ils jouent.
  const sons = readFileSync("js/sons.js", "utf8");
  const code = sons.slice(sons.indexOf("function preparerSonsChevalier"), sons.indexOf("const volumeMusique"));
  const creerSon = () => ({ paused: true, volume: 0.45, lectures: 0, pause() { this.paused = true; } });
  const sonsChevalier = { cyclone: [creerSon(), creerSon()], defaite: [creerSon(), creerSon()] };
  const actions = {};
  const scene = { boss: {}, events: {
    on(nom, action) { actions[nom] = action; }, once(nom, action) { actions[nom] = action; }, off(nom) { delete actions[nom]; },
  } };
  runInNewContext(code + "\npreparerSonsChevalier", { sonsChevalier, jouerSon(son) {
    // Note le départ ou la reprise de ce son.
    son.paused = false;
    son.lectures++;
  } })(scene);
  const [premier, second] = sonsChevalier.cyclone;
  for (let i = 0; i < 3; i++) scene.sonChevalier("cyclone");
  assert.deepEqual([premier.lectures, second.lectures], [1, 1]);

  // Le premier est fini avant la pause : seul le second doit reprendre.
  premier.paused = true;
  actions.pause();
  assert.ok(second.paused);
  actions.resume();
  assert.deepEqual([premier.paused, second.paused], [true, false]);

  // La défaite coupe le coup en cours et garde son propre son.
  scene.sonChevalier("defaite");
  assert.deepEqual([second.paused, sonsChevalier.defaite[0].paused], [true, false]);

  // Le choix de l’arme suspend la partie après la défaite, sans couper le dernier écho.
  scene.boss = null;
  actions.pause();
  actions.resume();
  assert.deepEqual([sonsChevalier.defaite[0].paused, sonsChevalier.defaite[0].lectures], [false, 1]);
  actions.shutdown();
  assert.ok(sonsChevalier.defaite[0].paused);
  assert.equal(actions.resume, undefined);
  for (const son of sonsChevalier.cyclone) son.volume = 0;
  scene.sonChevalier("cyclone");
  assert.ok(premier.paused);
});
