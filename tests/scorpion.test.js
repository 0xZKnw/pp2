const { test } = require("node:test");
const assert = require("node:assert/strict");
const { existsSync, readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");
const { lireScripts } = require("./sources.js");

const sources = lireScripts("boss/scorpion-planches", "boss/scorpion-queue", "boss/scorpion-traces", "boss/scorpion", "boss/scorpion-attaques", "boss/scorpion-scenes");
const jeu = runInNewContext(sources + `
  ({ SCORPION_ATTAQUES, SCORPION_CYCLES, SCORPION_GESTES, SCORPION_CASE, SCORPION_PLONGEON, choisirAttaqueScorpion,
    SCORPION_PLANCHES, avancerGesteQueue, dureeGeste, pointsGeste, fauchePasseSur, choisirCoupNid, NID_QUEUE, COUP_RUADE, COUP_TOURBILLON, textureQueue, avancerMurs, tendreMur, surveillerCorpsACorps, blesserQueueScorpion, SCORPION_PART_BASE, SCORPION_PART_QUEUE, COUP_FAUCHE, COUP_DOS, relayerQueue, finirAttaqueScorpion })`, { Math });

function creerCombat(reglages = {}) {
  // Place le joueur devant le scorpion, trop haut pour ses pinces.
  const boss = { x: 900, y: 0, sens: -1, dansLeDos: 0, phase2: false, ordre: [], rang: 0, ...reglages };
  return { scene: { joueur: { x: 0, y: -400 } }, boss };
}

function creerCoup() {
  // Garde le vrai calcul des dégâts et remplace seulement les effets visuels.
  const combat = runInNewContext(sources + lireScripts("ennemis/combat") + `
    var multiplicateurJoueur = () => 1;
    var encaisserCoupBoss = (scene, boss) => { boss.coups = (boss.coups || 0) + 1; };
    var dissiperEffet = () => {};
    ({ blesserEnnemi })`, { Math });
  const eclat = { setDepth: () => eclat, setRotation: () => eclat };
  const boss = { scorpion: true, estBoss: true, active: true, etat: "combat", x: 900, y: 0, pv: 1000, pvMax: 1000 };
  const queue = { dard: true, estBoss: true, x: 100, y: 0 };
  const scene = { boss, ennemis: [boss, queue], joueur: { x: 0, y: 0 }, time: { now: 1000 }, add: { star: () => eclat } };
  return { ...combat, scene, boss, queue };
}

test("la carapace arrête presque tout et la queue prend les vrais dégâts", () => {
  const { blesserEnnemi, scene, boss, queue } = creerCoup();
  blesserEnnemi(boss, 30, scene);
  assert.equal(boss.pv, 997);
  assert.equal(boss.coups, undefined);
  blesserEnnemi(queue, 30, scene);
  assert.equal(boss.pv, 952);
  assert.equal(boss.coups, 1);
  // Le corps n’a pas bougé, même si l’éclat est apparu sur la queue.
  assert.equal(boss.x, 900);
});

test("un coup énorme sur la queue ne saute pas la mue", () => {
  const { blesserEnnemi, scene, boss, queue } = creerCoup();
  blesserEnnemi(queue, 99999, scene);
  assert.equal(boss.pv, 500);
});

test("la queue ne reçoit rien pendant les scènes", () => {
  const { blesserEnnemi, scene, boss, queue } = creerCoup();
  boss.etat = "enrage";
  blesserEnnemi(queue, 30, scene);
  assert.equal(boss.pv, 1000);
});

test("chaque attaque du cycle existe et revient une fois par tour", () => {
  for (const phase of [0, 1]) {
    const { scene, boss } = creerCombat({ phase2: phase === 1 });
    const cycle = jeu.SCORPION_CYCLES[phase];
    const tour = cycle.map(() => jeu.choisirAttaqueScorpion(scene, boss));
    assert.equal(tour.join(), cycle.join());
    for (const type of cycle) assert.equal(typeof jeu.SCORPION_ATTAQUES[type], "function", type);
    const suivant = cycle.map(() => jeu.choisirAttaqueScorpion(scene, boss));
    assert.equal([...suivant].sort().join(), [...cycle].sort().join());
    assert.notEqual(suivant[0], tour.at(-1));
  }
});

test("les pinces relaient la queue sans l’interrompre", () => {
  const { scene, boss } = creerCombat({ y: -70, sens: -1, x: 1000, renfort: null });
  const attaque = { type: "pique", compte: 0 };
  scene.joueur.y = -40;
  // Le joueur est à portée : il mord. Un relais déjà parti n’est pas remplacé.
  jeu.relayerQueue(scene, boss, attaque);
  assert.equal(boss.renfort.type, "cisaille");
  const relais = boss.renfort;
  jeu.relayerQueue(scene, boss, attaque);
  assert.equal(boss.renfort, relais);
  boss.attaque = attaque;
  jeu.finirAttaqueScorpion(scene, boss, 0, relais);
  assert.equal(boss.renfort, null);
  assert.equal(boss.attaque, attaque);
  // Hors de portée, il envoie des bosses de sable. Un coup non prévu ne déclenche rien.
  scene.joueur.y = -500;
  jeu.relayerQueue(scene, boss, attaque);
  assert.equal(boss.renfort.type, "marteau");
  boss.renfort = null;
  jeu.relayerQueue(scene, boss, { type: "pique", compte: 1 });
  assert.equal(boss.renfort, null);
});

test("rester collé au scorpion déclenche une ruade, même pendant une attaque de queue", () => {
  const { scene, boss } = creerCombat({ y: -70, sens: -1, x: 200, enfoui: 0, age: 0, renfort: null, queue: { geste: null } });
  scene.joueur.y = -40;
  boss.attaque = { type: "pique" };
  jeu.surveillerCorpsACorps(scene, boss, jeu.COUP_RUADE.patience - 1);
  assert.equal(boss.renfort, null);
  jeu.surveillerCorpsACorps(scene, boss, 20);
  assert.equal(boss.renfort.type, "ruade");
  // Le joueur s’est éloigné : la patience repart de zéro.
  boss.renfort = null;
  scene.joueur.x = -900;
  jeu.surveillerCorpsACorps(scene, boss, 5000);
  assert.equal(boss.renfort, null);
  assert.equal(boss.colle, 0);
});

test("la queue qui traverse l’écran défile en boucle puis rentre quand on la rappelle", () => {
  const boss = { queue: { murs: [] } };
  const { boucle, rentre } = jeu.SCORPION_PLANCHES.traversee;
  const mur = jeu.tendreMur(boss, "traversee", 0, 0, 1);
  for (let i = 0; i < 400; i++) jeu.avancerMurs(boss, 16);
  assert.ok(mur.image >= boucle && mur.image < rentre);
  mur.rappel = true;
  jeu.avancerMurs(boss, 16);
  assert.ok(mur.image >= rentre);
  for (let i = 0; i < 400; i++) jeu.avancerMurs(boss, 16);
  assert.equal(boss.queue.murs.length, 0);
});

test("la grande fauche épargne qui se colle au scorpion", () => {
  const { coup, fin } = jeu.SCORPION_PLANCHES.dosfauche;
  const d = jeu.COUP_DOS;
  const touche = (angle, rayon, sens) => {
    const joueur = { x: -sens * (d.croupe + Math.cos(angle) * rayon), y: Math.sin(angle) * rayon * 0.72 - 40 };
    for (let image = coup; image <= fin; image++) {
      const geste = creerGeste("dosfauche", image, { avant: image - 1, sens });
      if (jeu.fauchePasseSur(geste, joueur, d.exterieur, { pivot: -d.croupe / 2, interieur: d.interieur, depuis: d.ouverture[0] })) return true;
    }
    return false;
  };
  for (const sens of [1, -1]) {
    for (let angle = -0.9; angle < 0.95; angle += 0.15) {
      assert.ok(touche(angle, 900, sens), String(angle));
      assert.ok(!touche(angle, d.interieur - 20, sens));
    }
    assert.ok(!touche(Math.PI, 900, sens));
  }
});

test("il plonge quand le joueur reste dans son dos", () => {
  const { scene, boss } = creerCombat({ dansLeDos: jeu.SCORPION_PLONGEON.patience + 1 });
  assert.equal(jeu.choisirAttaqueScorpion(scene, boss), "plonge");
});

test("les gestes se suivent et tiennent dans les deux planches", () => {
  let debut = 0;
  for (const [nom, [premiere, nombre]] of Object.entries(jeu.SCORPION_GESTES)) {
    assert.equal(premiere, debut, nom);
    debut += nombre;
  }
  const { largeur, hauteur, parPlanche } = jeu.SCORPION_CASE;
  let images = 0;
  for (const numero of [0, 1]) {
    // La taille d’un PNG est écrite aux octets 16 à 23.
    const fichier = readFileSync(`assets/images/scorpion-${numero}.png`);
    images += fichier.readUInt32BE(16) / largeur * fichier.readUInt32BE(20) / hauteur;
    if (!numero) assert.equal(images, parPlanche);
  }
  assert.ok(debut <= images);
  for (const nom of ["eboulis", "trou", "fissure", "gerbe", "grande-gerbe", "motte", "poussiere"]) {
    assert.ok(existsSync(`assets/images/scorpion-${nom}.png`), nom);
  }
});

function creerGeste(nom, image, reglages = {}) {
  // Pose une planche au centre du terrain, à l’image voulue.
  return { nom, x: 0, y: 0, sens: 1, image, avant: image, fin: jeu.SCORPION_PLANCHES[nom].total, rythme: 1, temps: 0, ...reglages };
}

test("chaque page de la queue tient dans sa planche et connaît son trou", () => {
  for (const [nom, { images, points, total, coup, morceaux }] of Object.entries(jeu.SCORPION_PLANCHES)) {
    const tailles = (morceaux || [0]).map((premiere) => {
      const fichier = readFileSync(`assets/images/${jeu.textureQueue(nom, premiere)}.png`);
      return [fichier.readUInt32BE(16), fichier.readUInt32BE(20)];
    });
    assert.equal(images.length, total, nom);
    assert.equal(points.length, total, nom);
    if (coup !== undefined) assert.ok(coup < total, nom);
    for (const [numero, [x, y, largeur, hauteur, , , duree]] of images.entries()) {
      const taille = tailles[morceaux ? morceaux.findLastIndex((premiere) => premiere <= numero) : 0];
      assert.ok(x + largeur <= taille[0] && y + hauteur <= taille[1] && duree > 0, nom);
    }
  }
});

test("la queue sort et rentre par étapes, jamais d’un coup", () => {
  for (const nom of ["pique", "percee", "claque", "fauche", "traversee", "spirale", "nid", "tourbillon"]) {
    const { images, total } = jeu.SCORPION_PLANCHES[nom];
    const plusHaute = Math.max(...images.map((image) => image[2] * image[3]));
    assert.ok(images[0][2] * images[0][3] < plusHaute / 3, nom + " : première page");
    assert.ok(images[total - 1][2] * images[total - 1][3] < plusHaute / 3, nom + " : dernière page");
  }
});

test("la mort enchaîne ses moments dans l’ordre et ne laisse presque rien au sol", () => {
  const { tord, tombe, choc, gres, croule, vent, total, images } = jeu.SCORPION_PLANCHES.fin;
  const moments = [0, tord, tombe, choc, gres, croule, vent, total];
  for (let i = 1; i < moments.length; i++) assert.ok(moments[i] - moments[i - 1] >= 4, "moment " + i);
  // La planche doit durer assez pour être vue, sans retenir le joueur.
  const duree = images.reduce((somme, image) => somme + image[6], 0);
  assert.ok(duree > 4500 && duree < 7500);
});

test("le tourbillon s’ouvre, tourne et se referme en assez d’images", () => {
  const { boucle, rentre, total, aspire } = jeu.SCORPION_PLANCHES.tourbillon;
  assert.ok(aspire < boucle);
  assert.ok(boucle >= 14 && rentre - boucle >= 20 && total - rentre >= 16);
  // Il finit de se combler au moment exact où le dard jaillit.
  assert.equal(jeu.dureeGeste("tourbillon", rentre, total), jeu.COUP_TOURBILLON.final);
});

test("un geste tourne toutes ses pages sans en sauter la durée", () => {
  const geste = creerGeste("pique", 0);
  const duree = jeu.dureeGeste("pique", 0, geste.fin);
  let temps = 0;
  while (!jeu.avancerGesteQueue(geste, 16)) temps += 16;
  assert.ok(Math.abs(temps - duree) <= 32);
  assert.equal(geste.image, geste.fin - 1);
});

test("le balayage n’oublie personne entre deux pages", () => {
  // Tous les joueurs placés dans la demi-ellipse sont touchés une fois au moins. Au-dessus du trou, aucun.
  const { coup, fin } = jeu.SCORPION_PLANCHES.fauche;
  const touche = (angle, rayon) => {
    const joueur = { x: Math.cos(angle) * rayon, y: Math.sin(angle) * rayon * 0.72 - 40 };
    for (let image = coup + 1; image <= fin; image++) {
      if (jeu.fauchePasseSur(creerGeste("fauche", image, { avant: image - 1 }), joueur, jeu.COUP_FAUCHE.rayon)) return true;
    }
    return false;
  };
  for (let angle = 0.3; angle < 2.8; angle += 0.1) assert.ok(touche(angle, 400), String(angle));
  assert.ok(!touche(-Math.PI / 2, 200));
  assert.ok(!touche(1.5, jeu.COUP_FAUCHE.rayon + 30));
});

test("le nid vise le joueur et fauche tout autour quand il est hors d’angle", () => {
  const boss = { queue: { geste: creerGeste("nid", 20) } };
  const choisir = (x, y, compte = 0) => jeu.choisirCoupNid({ joueur: { x, y: y - 40 } }, boss, { compte });
  assert.equal(choisir(600, 0).direction, 2);
  assert.equal(choisir(600, -170).direction, 1);
  assert.equal(choisir(600, 170).direction, 3);
  assert.equal(choisir(-600, 0).type, "tour");
  assert.equal(choisir(600, 0, 2).type, "tour");
});
