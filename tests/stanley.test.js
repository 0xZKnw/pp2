const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { lireScripts } = require("./sources.js");
const { runInNewContext } = require("node:vm");

const jeu = runInNewContext(lireScripts("boss/stanley") + `
  // Le test suit les décisions du boss sans produire de dessin ni de son.
  const bestiaire = [{ image: "tireur", epoque: "moderne" }, { image: "fantassin", epoque: "moderne" }];
  const explosions = [];
  const exploserMissile = (scene, tir) => explosions.push({ x: tir.x, y: tir.y });
  const animerCercle = Object;
  const souffleBoss = Object;
  const montrerImpact = Object;
  const Phaser = { Math: { Angle: { RotateTo: (angle, cible) => cible } } };
  ({
    choisirManoeuvreStanley, dashPossible, composerPeloton, stanleyVulnerable, usureCarapace, inclinaisonStanley,
    placeAtterrissage, avancerRoquetteStanley, commencerFuiteStanley, explosions, STANLEY_INTRO, STANLEY_PV,
    STANLEY_VERROU, STANLEY_VERROU_CARAPACE, STANLEY_VOL_MINIMUM, STANLEY_PLAQUES, STANLEY_SCELLAGE,
    STANLEY_EPAULES, STANLEY_PAUSE_RAFALE, STANLEY_VOIX, bavarderStanley,
  })`);
const RAYON_EXPLOSION = 72;
const DISTANCE_DASH = 120;

function creerRoquette(x) {
  // Place une roquette à droite du joueur, dirigée vers lui.
  return {
    x, y: 0, age: 0, verrouillee: true, angleVol: Math.PI, cibleX: 0, cibleY: 0, prochaineFumee: Infinity,
    setFrame: Object, setRotation: Object,
    setPosition(nouveauX, nouveauY) {
      // Copie la position finale, comme le dessin de Phaser.
      this.x = nouveauX;
      this.y = nouveauY;
    },
  };
}

function volerJusquaExplosion(distance, distanceDash) {
  // Dashe vers le haut dès que la roquette est assez proche. Donne la durée du vol et l’écart à l’explosion.
  const joueur = { x: 0, y: 0, enDash: false };
  const scene = { joueur };
  const roquette = creerRoquette(distance);
  let dashRestant = 0;
  let dashUtilise = false;
  for (let temps = 0; temps < 5000; temps += 16) {
    if (!dashUtilise && Math.hypot(roquette.x - joueur.x, roquette.y - joueur.y) <= distanceDash) {
      dashUtilise = true;
      dashRestant = DISTANCE_DASH;
    }
    joueur.enDash = dashRestant > 0;
    const pas = Math.min(16, dashRestant);
    joueur.y -= pas;
    dashRestant -= pas;
    if (jeu.avancerRoquetteStanley(scene, roquette, 16)) {
      return { temps, ecart: Math.hypot(roquette.x - joueur.x, roquette.y - joueur.y) };
    }
  }
  return null;
}

test("un dash proche esquive la roquette, même tirée à bout portant", () => {
  // La roquette doit exploser hors de portée du joueur, quelle que soit sa distance de départ.
  for (const distance of [60, 120, 250, 500, 800]) {
    const vol = volerJusquaExplosion(distance, 300);
    assert.ok(vol.ecart > RAYON_EXPLOSION, distance + " px : " + vol.ecart);
  }
});

test("sans dash ou avec un dash trop précoce, la roquette touche le joueur", () => {
  // Le guidage continue après un dash utilisé de trop loin.
  assert.ok(volerJusquaExplosion(300, 0).ecart <= RAYON_EXPLOSION);
  assert.ok(volerJusquaExplosion(800, 700).ecart <= RAYON_EXPLOSION);
});

test("la roquette laisse un temps de réaction au plus près du canon", () => {
  // Elle ne peut pas exploser avant l’allumage de son moteur.
  assert.ok(volerJusquaExplosion(60, 0).temps >= 300);
});

test("le marqueur attend que le dash soit prêt à l’arrivée de la roquette", () => {
  // Compare une recharge presque finie et une recharge trop longue, dans les deux phases.
  for (const { visee } of [jeu.STANLEY_VERROU, jeu.STANLEY_VERROU_CARAPACE]) {
    const impact = 1000 + visee + jeu.STANLEY_VOL_MINIMUM;
    assert.ok(jeu.dashPossible({ prochainDash: impact }, 1000, visee));
    assert.ok(!jeu.dashPossible({ prochainDash: impact + 1 }, 1000, visee));
  }
  // La seconde phase verrouille plus vite et plus souvent.
  assert.ok(jeu.STANLEY_VERROU_CARAPACE.visee < jeu.STANLEY_VERROU.visee);
  assert.ok(jeu.STANLEY_VERROU_CARAPACE.attente < jeu.STANLEY_VERROU.attente);
});

test("seul le corps à corps blesse Stanley dans sa carapace", () => {
  // Essaie un tir puis un coup d’épée dans chaque état du combat.
  const boss = { pv: jeu.STANLEY_PV, pvMax: jeu.STANLEY_PV };
  for (const [etat, tir, epee] of [
    ["combat", true, true], ["blindage", false, false], ["carapace", false, true], ["vaincu", false, false],
  ]) {
    boss.etat = etat;
    assert.equal(jeu.stanleyVulnerable(boss, false), tir, etat);
    assert.equal(jeu.stanleyVulnerable(boss, true), epee, etat);
  }
  // À mi-vie, il attend son armure sans rien perdre de plus.
  boss.etat = "combat";
  boss.pv = boss.pvMax / 2;
  assert.ok(!jeu.stanleyVulnerable(boss, true));
});

test("un peloton compte trois ou quatre soldats et deux snipers au plus", () => {
  // Compose assez de pelotons pour voir les deux tailles, puis vérifie les places limitées.
  const tailles = new Set();
  for (let i = 0; i < 300; i++) {
    const peloton = jeu.composerPeloton(10);
    tailles.add(peloton.length);
    assert.ok(peloton.filter((soldat) => soldat.image === "tireur").length <= 2);
    assert.ok(peloton.every((soldat) => soldat.epoque === "moderne"));
  }
  assert.deepEqual([...tailles].sort(), [3, 4]);
  assert.equal(jeu.composerPeloton(2).length, 2);
  assert.equal(jeu.composerPeloton(0).length, 0);
});

test("les soldats se posent loin du joueur et hors de la carapace", () => {
  // Teste tous les côtés alors que la carapace occupe la droite du joueur.
  const scene = { joueur: { x: 0, y: 0 } };
  const boss = { x: 250, y: 0, parachutistes: [] };
  for (let i = 0; i < 200; i++) {
    const { x, y } = jeu.placeAtterrissage(scene, boss, i);
    assert.ok(Math.hypot(x, y) > 170);
    assert.ok(Math.abs(x - boss.x) > 190 || Math.abs(y - boss.y) > 180);
  }
});

test("Stanley change de manœuvre à chaque fois et fuit à l’opposé du joueur", () => {
  // Vérifie les enchaînements, puis la direction de plusieurs fuites.
  for (const precedente of ["contourner", "sprint", "genou"]) {
    for (let i = 0; i < 50; i++) assert.notEqual(jeu.choisirManoeuvreStanley(precedente), precedente);
  }
  const boss = { x: 100, y: 0, manoeuvre: { sens: 1 } };
  for (let i = 0; i < 50; i++) {
    jeu.commencerFuiteStanley({ joueur: { x: 0, y: 0 } }, boss);
    assert.equal(boss.manoeuvre.type, "fuite");
    assert.ok(Math.cos(boss.manoeuvre.angle) > 0.8);
  }
});

test("les armes suivent l’angle de visée de chaque côté", () => {
  // Haut, horizontal et bas. La gauche reprend les mêmes images retournées.
  assert.equal(jeu.inclinaisonStanley(-Math.PI / 2), 0);
  assert.equal(jeu.inclinaisonStanley(0), 6);
  assert.equal(jeu.inclinaisonStanley(Math.PI), 6);
  assert.equal(jeu.inclinaisonStanley(Math.PI / 2), 12);
  assert.equal(jeu.STANLEY_EPAULES.length, 40);
});

test("Stanley ne se coupe pas la parole et change de phrase", () => {
  // Enchaîne des bavardages, puis vérifie que la pause entre deux rafales laisse entendre une phrase.
  const boss = { age: 0, finVoix: 0, voix: null };
  for (let i = 0; i < 50; i++) {
    const precedente = boss.voix;
    jeu.bavarderStanley({}, boss);
    assert.notEqual(boss.voix, precedente);
    assert.equal(boss.finVoix, boss.age + jeu.STANLEY_VOIX[boss.voix]);
    const enCours = boss.voix;
    boss.age = boss.finVoix - 1;
    jeu.bavarderStanley({}, boss);
    assert.equal(boss.voix, enCours);
    boss.age = boss.finVoix;
  }
  assert.ok(jeu.STANLEY_PAUSE_RAFALE > jeu.STANLEY_VOIX.stanleyVoix2);
});

test("les durées des voix sont celles des fichiers", () => {
  // Les fichiers WAV contiennent 44 octets d’en-tête puis 22 050 échantillons de deux octets par seconde.
  const page = readFileSync("index.html", "utf8");
  const fichiers = new Map();
  for (const [, chemin, nom] of page.matchAll(/src="([^"]+)" data-combat="(stanley\w+)"/g)) {
    fichiers.set(nom, chemin);
  }
  for (const [voix, duree] of Object.entries(jeu.STANLEY_VOIX)) {
    const octets = readFileSync(fichiers.get(voix)).length - 44;
    assert.ok(Math.abs(octets / 44.1 - duree) < 10, voix);
  }
});

test("les quatre plaques viennent des quatre côtés avant la fermeture", () => {
  // Chaque côté apparaît une seule fois et la dernière plaque précède l’éclair.
  const cotes = new Set(jeu.STANLEY_PLAQUES.map((plaque) => plaque.x + "," + plaque.y));
  assert.equal(cotes.size, 4);
  for (const plaque of jeu.STANLEY_PLAQUES) assert.ok(plaque.arrivee < jeu.STANLEY_SCELLAGE);
});

test("la carapace se fissure en deux étapes", () => {
  // Lit l’état de la carapace entre la moitié de la vie et zéro.
  const boss = { pvMax: 2000 };
  const etats = [];
  for (const pv of [1000, 700, 600, 340, 300, 1]) {
    boss.pv = pv;
    etats.push(jeu.usureCarapace(boss));
  }
  assert.deepEqual(etats, [0, 0, 1, 1, 2, 2]);
});
