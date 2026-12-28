const { test } = require("node:test");
const assert = require("node:assert/strict");
const { existsSync, readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");
const { lireScripts } = require("./sources.js");

const NOMS = ["predateur", "predateur-planches", "predateur-ambiance", "predateur-esquive", "predateur-rochers", "predateur-titre", "predateur-cinematique", "predateur-couple", "predateur-chasse", "predateur-colosse", "predateur-gestes", "predateur-bete", "predateur-corps", "predateur-orage", "predateur-vent", "predateur-arene", "predateur-mort"].map((nom) => "boss/" + nom);
const code = lireScripts(...NOMS);
const outils = `
  function passeInstant(temps, delta, instant) { return temps >= instant && temps - delta < instant; }
  function part(t, debut, fin) { return Math.max(0, Math.min(1, (t - debut) / (fin - debut))); }
  function adoucir(p) { return p * p * (3 - 2 * p); }
  function afficherDegats() {}
  function infligerDegatsJoueur(joueur, degats) { joueur.pv -= degats; }
  function degatsBoss(scene, degats) { return degats; }
  function encaisserCoupBoss() {}
  function semerGrains() {}
  function jouerSon() {}
  function ondeAnubis() {}
  function lancerEclat() {}
  function dissiperEffet() {}
  function adapterHudBoss() {}
  function marquerNid() {}
  function soulevement() {}
  const Phaser = { Math: { Angle: { Wrap: (angle) => Math.atan2(Math.sin(angle), Math.cos(angle)) } } };
  const document = { getElementById: () => ({ classList: { add() {}, remove() {}, toggle() {} } }), createElement: () => ({ src: "", currentTime: 0, ended: false, error: null, setAttribute() {} }) };
  const console = { warn() {} };
`;
// Ces fonctions du jeu ne font que dessiner : le test les remplace.
const muet = `
  marquerNid = () => {};
  soulevement = () => {};
`;
const jeu = runInNewContext(outils + code + muet + `
  // Le test suit les règles du combat sans dessin ni son.
  ({
    repousserDeColosse, placerSurNid, ecartNid, garderDansNid, sortieDuNid, dansEllipse, blesserPredateur, desarmerJoueur, rearmerJoueur, suivreFilm, PREDATEUR_PLANCHES, RAPTOR_DESSINS,
    NID, NID_ENTREE, DEVORATION, AGONIE, PASSAGES, BETE_ACTIONS, COLOSSE_MORSURE, COLOSSE_CHARGE, COLOSSE_QUEUE, annonceColosse, COLOSSE_BLESSURE, RAPTOR_GESTES, RAPTOR_LIAISONS, jouerGeste, detourRaptor,
    ESQUIVE, COUP_DASH, exigerDash, surveillerZone, surveillerCourse, jugerEsquive, exposerCouple, ralentirCombat, COLOSSE_SILLON, CATAPULTE, ROCHER, mordreRocher, percuterRochers, passagesDeChasse, COUPLE_CYCLE, COUPLE_ATTAQUES, choisirFigure, degagerCouple, COUPLE_BARRES, placeDeChute, CHUTE_ECART,
    preparerSuiteBete, BETE_CYCLES, BETE_BOND, FOUDRE, forceOrage, devancerJoueur, forceVent, niveauVent, VENT, reculArbre,
    BETE_TRANCHEE, BETE_BOURRASQUE, BETE_QUEUE, couloirsDuVent, couperAttaque, seuilFurie, glisserDansFeuilles,
    placesCiseaux, milieuCiseaux, RUEE_LARGEUR, BETE_PATTES, PREDATEUR_DEGATS, PROIE, hauteurProie, ASPIRATION, ABATTU, DEVORE, viserBouchee, bruitsDansLeNoir, emporterProie, angleDesFeuilles, NOIR, POURSUITE, tirerVersGueule, dureeBete,
  })`);
const VITESSE_JOUEUR = 240;
const arene = { x: 100, y: -50 };

test("personne ne traverse le mur de feuilles", () => {
  // Un point placé loin dehors revient au bord. Un point du nid ne bouge pas.
  for (let i = 0; i < 24; i++) {
    const loin = jeu.placerSurNid(arene, i / 24 * 2 * Math.PI, 3);
    const place = jeu.garderDansNid(arene, loin.x, loin.y);
    assert.ok(jeu.ecartNid(arene, place.x, place.y) < 1);
    const sortie = jeu.sortieDuNid(arene, arene.x + 80, arene.y - 40, Math.cos(i), Math.sin(i));
    assert.ok(Math.abs(jeu.ecartNid(arene, sortie.x, sortie.y) - 1) < 0.001);
  }
  assert.deepEqual({ ...jeu.garderDansNid(arene, 120, -20) }, { x: 120, y: -20 });
});

test("un joueur qui marche peut éviter chaque attaque du Prédateur sans dash", () => {
  // La zone se fige, le joueur réagit en 200 ms, puis marche vers le bord le plus proche. La furie ne change pas ce temps.
  const { COLOSSE_MORSURE: morsure, COLOSSE_CHARGE: charge } = jeu;
  const chemin = (libre) => VITESSE_JOUEUR * (libre - 200) / 1000;
  assert.ok(chemin(morsure.fige + morsure.chute) > morsure.ry, "morsure");
  assert.ok(chemin(charge.fige) > charge.demi, "charge");
  assert.ok(chemin(jeu.COLOSSE_SILLON.suite) > jeu.COLOSSE_SILLON.demi, "sillons");
  assert.ok(jeu.COLOSSE_SILLON.ecart - jeu.COLOSSE_SILLON.demi > 120, "un passage reste sûr au centre");
  assert.ok(chemin(jeu.ROCHER.annonce) > jeu.ROCHER.zone[1], "rocher");
  assert.ok(chemin(jeu.CATAPULTE.fige + jeu.CATAPULTE.chute) > jeu.CATAPULTE.rayon, "raptor projeté");
  assert.ok(chemin(jeu.COLOSSE_QUEUE.annonce) > jeu.BETE_QUEUE.demi, "queue");
  for (const rythme of [1, 0.78]) assert.ok(jeu.annonceColosse(morsure, rythme) >= morsure.fige, "furie");
});

test("les coups au dash sont hors de portée d’un marcheur, mais pas d’un dash, et le dash a le temps de revenir", () => {
  // Le dash parcourt 120 pixels en 120 ms et se recharge en 4 secondes.
  const { fige, rayon, repos } = jeu.COUP_DASH;
  const recharge = 4000;
  assert.ok(VITESSE_JOUEUR * fige / 1000 < rayon, "marcher ne suffit pas");
  assert.ok(120 + VITESSE_JOUEUR * (fige - 250 - 120) / 1000 > rayon, "dasher après 250 ms suffit");
  assert.ok(repos - fige > recharge + 600, "le dash est revenu avant que la zone se fige");
  const boss = { age: 10000 };
  const scene = { prochainDash: 0 };
  assert.equal(jeu.exigerDash(scene, boss, {}, 1000, 50000), true);
  // Un deuxième coup trop proche se laisse éviter en marchant. Plus tard, il redemande le dash.
  boss.age += repos - 100;
  assert.equal(jeu.exigerDash(scene, boss, {}, 1000, 50000), false);
  boss.age += 200;
  assert.equal(jeu.exigerDash({ prochainDash: 51000 }, boss, {}, 1000, 50000), false, "dash en recharge");
  assert.equal(jeu.exigerDash(scene, boss, {}, 1000, 50000), true);
});

test("le Prédateur chasse en silence, puis enchaîne sans augmenter ses dégâts", () => {
  // Avant la moitié de sa vie, elle ne crie jamais. Chaque suite laisse une ouverture, et aucun geste ne porte ses propres dégâts.
  for (const [pv, cycle] of [[3300, "froid"], [1600, "furie"]]) {
    const boss = { pv, pvMax: 3300, finale: cycle === "furie", colosse: { rang: 0, suite: [] } };
    for (const nom of jeu.BETE_CYCLES[cycle]) {
      jeu.preparerSuiteBete(boss);
      const { suite } = boss.colosse;
      assert.equal(suite.filter((geste) => geste.plante || geste.tombe).length, 1, nom);
      assert.ok(suite.length >= 4, nom);
      assert.equal(new Set(suite).size, suite.length, nom);
      if (cycle === "froid") assert.ok(suite.every((geste) => geste.type !== "rugir" && !geste.foudre), nom);
      assert.ok(suite.every((geste) => geste.degats === undefined), nom);
      // Un rocher peut arrêter n’importe quelle morsure ou charge : sans durée d’ouverture, la bête resterait plantée pour toujours.
      assert.ok(suite.every((geste) => !["mordre", "charger"].includes(geste.type) || geste.ouverture >= 3000), nom);
    }
  }
});

test("sa colère éclate une fois à mi-vie et l’orage monte avec elle", () => {
  // La vie perdue renforce l’orage, sans jamais dépasser 1.
  const boss = { pv: 1600, pvMax: 3300, colosse: { rang: 3, suite: [] } };
  assert.equal(jeu.forceOrage(boss), 0);
  jeu.preparerSuiteBete(boss);
  assert.equal(boss.finale, true);
  assert.equal(boss.colosse.suite[0].colere, true);
  jeu.preparerSuiteBete(boss);
  assert.ok(boss.colosse.suite.every((geste) => !geste.colere));
  const debut = jeu.forceOrage(boss);
  boss.pv = 200;
  assert.ok(jeu.forceOrage(boss) > debut);
  boss.pv = 0;
  assert.equal(jeu.forceOrage(boss), 1);
});

test("le vent se lève avec sa colère et les rafales arrivent par la droite", () => {
  // Sans orage, rien ne bouge. Une rafale couche les plantes, d’abord à droite, puis elle retombe.
  const calme = { x: 0, orage: 0, rafale: 1000 };
  assert.equal(jeu.forceVent(calme, 0), 0);
  const entre = { x: 0, orage: 0.62, rafale: 99999 };
  const rafale = { x: 0, orage: 0.62, rafale: 300 };
  assert.ok(jeu.forceVent(rafale, 1200) > 2 * jeu.forceVent(entre, 1200));
  assert.ok(jeu.forceVent(rafale, 1200) > jeu.forceVent(rafale, -1200));
  assert.ok(jeu.forceVent({ ...entre, orage: 1 }, 0) > jeu.forceVent(entre, 0));
  for (let phase = 0; phase < 20; phase++) assert.ok(jeu.niveauVent({ x: 0, orage: 1, rafale: 1500, imageVent: phase }, 0, phase, false) < jeu.VENT.niveaux);
  // Le pied d’un arbre reste en place.
  assert.equal(jeu.reculArbre(7, 0), 0);
});

test("le bond et la foudre de la bête s’évitent en marchant", () => {
  // La zone se fige, le joueur réagit en 200 ms, puis marche vers le bord le plus proche.
  const marche = (duree) => VITESSE_JOUEUR * (duree - 200) / 1000;
  assert.ok(marche(jeu.BETE_BOND.fige) > jeu.BETE_BOND.ry, "bond");
  assert.ok(marche(jeu.FOUDRE.annonce) > jeu.FOUDRE.zone[0], "foudre");
});

test("la chasse accélère à chaque passage et devient plus pressante", () => {
  // Compare chaque traversée à la précédente.
  for (let i = 1; i < jeu.PASSAGES.length; i++) {
    assert.ok(jeu.PASSAGES[i].vitesse > jeu.PASSAGES[i - 1].vitesse);
    assert.ok(jeu.PASSAGES[i].silence <= jeu.PASSAGES[i - 1].silence);
  }
});

test("sortir d’une zone en marchant n’est jamais une esquive parfaite", () => {
  // Le joueur sort 50 ms avant le choc, en marchant, puis dashe une fois dehors. Seule une sortie en dash compte.
  const scene = { joueur: { x: 0, y: 0, enDash: false }, prochainDash: 9000 };
  const boss = { age: 1000, etat: "couple", ralenti: 0 };
  const coup = {};
  jeu.surveillerZone(scene, boss, coup, true);
  boss.age += 16;
  jeu.surveillerZone(scene, boss, coup, false);
  scene.joueur.enDash = true;
  boss.age += 34;
  jeu.surveillerZone(scene, boss, coup, false);
  assert.equal(jeu.jugerEsquive(scene, boss, coup), false);
  assert.equal(boss.ralenti, 0);
  assert.equal(scene.prochainDash, 9000);
});

test("deux raptors qui se percutent en sortant des feuilles restent à la portée des armes", () => {
  // Un raptor visible est toujours une cible. Caché ou envolé, il ne l’est pas.
  const raptors = [{ partition: [{ type: "surgir" }], cache: true }, { partition: [{ type: "surgir" }], cache: true }];
  const scene = { ennemis: [...raptors] };
  jeu.exposerCouple(scene, { raptors });
  assert.equal(scene.ennemis.length, 0);
  for (const raptor of raptors) Object.assign(raptor, { cache: false, partition: [{ type: "souffler" }] });
  jeu.exposerCouple(scene, { raptors });
  assert.equal(scene.ennemis.length, 2);
  raptors[0].partition = [{ type: "catapulter" }];
  jeu.exposerCouple(scene, { raptors });
  assert.deepEqual(scene.ennemis, [raptors[1]]);
});

test("une esquive au dernier moment ralentit la bête et rend le dash, une esquive en avance non", () => {
  // Le joueur sort de la zone en dash une seconde, puis 200 ms, puis 100 ms avant le choc. Seule la dernière est parfaite.
  const scene = { joueur: { x: 0, y: 0, enDash: true }, prochainDash: 9000 };
  const boss = { age: 1000, etat: "couple", ralenti: 0 };
  const coup = {};
  jeu.surveillerZone(scene, boss, coup, true);
  boss.age = 2000;
  assert.equal(jeu.jugerEsquive(scene, boss, coup), false);
  jeu.surveillerZone(scene, boss, coup, true);
  boss.age = 2200;
  assert.equal(jeu.jugerEsquive(scene, boss, coup), false);
  jeu.surveillerZone(scene, boss, coup, true);
  jeu.surveillerZone(scene, boss, coup, false);
  boss.age = 2300;
  assert.equal(jeu.jugerEsquive(scene, boss, coup), true);
  assert.equal(scene.prochainDash, 0);
  assert.equal(jeu.ralentirCombat(boss, 16), 16 * jeu.ESQUIVE.lenteur);
  boss.ralenti = 0;
  assert.equal(jeu.ralentirCombat(boss, 16), 16);
  assert.equal(jeu.jugerEsquive(scene, boss, coup), false, "le même coup ne compte qu’une fois");
});

test("rester dans la course n’est pas une esquive", () => {
  // La bête passe sur le joueur protégé par un coup récent, puis à côté de lui.
  const scene = { joueur: { x: 100, y: 0, enDash: true } };
  const boss = { age: 500, etat: "couple", ralenti: 0 };
  const dedans = {};
  jeu.surveillerCourse(scene, boss, dedans, { x: 0, y: 0 }, 1, 0, 60);
  assert.equal(jeu.surveillerCourse(scene, boss, dedans, { x: 200, y: 0 }, 1, 0, 60), false);
  const sorti = {};
  jeu.surveillerCourse(scene, boss, sorti, { x: 0, y: 0 }, 1, 0, 60);
  scene.joueur.y = 90;
  assert.equal(jeu.surveillerCourse(scene, boss, sorti, { x: 200, y: 0 }, 1, 0, 60), true);
});

test("un rocher se fend sans arrêter le Prédateur", () => {
  // La charge continue et la suite reste entière. Le rocher se brise seulement au deuxième coup.
  const rocher = { x: -220, y: 10, image: { cadre: 0, setFrame(cadre) { this.cadre = cadre; return this; }, setDepth() { return this; } } };
  const charge = { type: "charger", sens: 1, ligne: 0, museau: -200 };
  const suite = [charge, { type: "charger", tombe: true }];
  const boss = { arene: { x: 0, y: 0 }, colosse: { rochers: [rocher], suite } };
  const scene = { joueur: { x: 0, y: 0 } };
  jeu.percuterRochers(scene, boss, charge);
  jeu.percuterRochers(scene, boss, charge);
  assert.equal(charge.tombe, undefined);
  assert.equal(suite.length, 2);
  assert.equal(rocher.image.cadre, 1);
  assert.equal(boss.colosse.rochers.length, 1);
  const morsure = { type: "mordre", but: { x: -220, y: 0 }, ouverture: 3400 };
  jeu.mordreRocher(scene, boss, morsure);
  assert.equal(morsure.plante, undefined);
  assert.equal(boss.colosse.rochers.length, 0);
});

test("à mi-vie, le Prédateur coupe son attaque et devient intouchable", () => {
  // Un coup énorme ne descend jamais sous la moitié. Ensuite, plus rien ne le blesse avant la fin de son cri.
  const boss = { predateur: true, pv: 3000, pvMax: 4800, ondes: [], colosse: { rang: 2, bete: { geste: "terre" }, suite: [{ type: "charger" }] } };
  const scene = { boss, ennemis: [boss], joueur: { x: 0, y: 0 }, cameras: { main: { shake() {} } } };
  jeu.blesserPredateur(scene, boss, 9000);
  assert.equal(boss.pv, jeu.seuilFurie(boss));
  assert.ok(boss.pv < boss.pvMax / 2 && !boss.tombe);
  jeu.couperAttaque(scene, boss);
  assert.equal(boss.colosse.suite.map((geste) => geste.type).join(), "sursauter,rugir");
  assert.equal(scene.ennemis.length, 0);
  jeu.blesserPredateur(scene, boss, 500);
  assert.equal(boss.pv, jeu.seuilFurie(boss));
  boss.intouchable = false;
  jeu.blesserPredateur(scene, boss, 100);
  assert.ok(boss.pv < jeu.seuilFurie(boss));
});

test("les attaques de rage laissent toujours une issue en marchant", () => {
  // 200 ms pour réagir, puis la marche suffit pour sortir de chaque zone.
  const chemin = (libre) => VITESSE_JOUEUR * (libre - 200) / 1000;
  const { BETE_TRANCHEE: tranchee, BETE_BOURRASQUE: vent } = jeu;
  assert.ok(chemin(tranchee.fige) > tranchee.demi, "tranchée");
  assert.ok(chemin(vent.annonce) > vent.large, "couloir voisin");
  for (let ici = 0; ici < vent.couloirs; ici++) for (let essai = 0; essai < 30; essai++) {
    const rangs = jeu.couloirsDuVent(ici, vent.couloirs);
    assert.equal(new Set(rangs).size, 4);
    assert.ok(rangs.includes(ici));
    assert.ok([ici - 1, ici + 1].some((rang) => rang >= 0 && rang < vent.couloirs && !rangs.includes(rang)), "un voisin est libre");
  }
});

test("rester immobile ne suffit plus contre les ruées côte à côte", () => {
  // Au moins deux passages sur trois visent le joueur, jamais deux fois du même côté, et un passage sûr reste assez large.
  const vus = new Set();
  for (let essai = 0; essai < 300; essai++) {
    const places = jeu.placesCiseaux();
    const y = -440 + 880 * Math.random();
    let danger = 0;
    places.forEach(({ place, ecart }, i) => {
      const milieu = jeu.milieuCiseaux({ x: 0, y: 0 }, y, place, ecart);
      if (Math.min(Math.abs(milieu - ecart - y), Math.abs(milieu + ecart - y)) < jeu.RUEE_LARGEUR) danger++;
      assert.ok(ecart - jeu.RUEE_LARGEUR >= 45, "le passage est assez large");
      assert.ok(i === 0 || place !== places[i - 1].place, "jamais deux fois la même place");
    });
    assert.ok(danger >= 2, "à la hauteur " + y);
    vus.add(places.map(({ place }) => place).join());
  }
  assert.ok(vus.size >= 6);
});

test("les pattes du Prédateur sentent à peine les coups, avec n’importe quelle arme", () => {
  // Une arme faible et une arme énorme retirent autant. Des coups très rapides ne comptent pas plus souvent.
  const { part, repos } = jeu.BETE_PATTES;
  const perdre = (degats, ecart) => {
    // Frappe ses pattes pendant dix secondes et donne la vie perdue.
    const boss = { predateur: true, age: 0, pv: 4800, pvMax: 4800, pattes: { x: 0, y: 0 } };
    const scene = { boss, ennemis: [boss.pattes] };
    for (; boss.age < 10000; boss.age += ecart) jeu.blesserPredateur(scene, boss.pattes, degats);
    return 4800 - boss.pv;
  };
  assert.equal(perdre(1, 10), perdre(9000, 10));
  assert.ok(perdre(9000, 10) <= Math.ceil(10000 / repos + 1) * 4800 * part);
  assert.ok(perdre(9000, 10) < 4800 * 0.02, "moins de 2 % de sa vie en dix secondes");
  // Elles ne peuvent ni sauter sa colère, ni l’achever, ni le blesser pendant son cri.
  const boss = { predateur: true, age: 0, pv: 2400, pvMax: 4800, pattes: { x: 0, y: 0 } };
  const scene = { boss, ennemis: [] };
  jeu.blesserPredateur(scene, boss.pattes, 500);
  assert.equal(boss.pv, jeu.seuilFurie(boss));
  Object.assign(boss, { finale: true, pv: 1, age: 9000 });
  jeu.blesserPredateur(scene, boss.pattes, 500);
  assert.equal(boss.pv, 1);
  assert.equal(boss.tombe, undefined);
  Object.assign(boss, { intouchable: true, pv: 900, age: 19000 });
  jeu.blesserPredateur(scene, boss.pattes, 500);
  assert.equal(boss.pv, 900);
  // Un coup sur sa tête garde toute sa force.
  Object.assign(boss, { intouchable: false, pv: 4000, x: 0, y: 0, arene: null, grains: [] });
  jeu.blesserPredateur(scene, boss, 100);
  assert.ok(boss.pv <= 3800);
});

test("les attaques de tout son corps s’évitent en marchant et ne font pas plus mal que les autres", () => {
  // 200 ms pour réagir, puis la marche suffit pour sortir de chaque zone.
  const chemin = (libre) => VITESSE_JOUEUR * (libre - 200) / 1000;
  const { PROIE: proie, ASPIRATION: air, ABATTU: corps, DEVORE: devore, PREDATEUR_DEGATS: degats } = jeu;
  assert.ok(chemin(proie.fige) > proie.demi, "bouchée");
  assert.ok(air.pres < VITESSE_JOUEUR, "on marche plus vite que l’air ne tire");
  assert.ok(chemin(jeu.dureeBete("dresse", "monte") + 0.78 * corps.suit + jeu.dureeBete("dresse", "tombe")) > corps.ry, "corps entier");
  assert.ok(degats.proie + degats.croque <= degats.morsure, "attrapé puis croqué");
  assert.ok(degats.devore <= degats.morsure);
  assert.ok(chemin(devore.annonce) > devore.ry + 14, "bouchée du sol");
  // Pendant le vol, il reste du temps entre son dernier pas et le moment où ses crocs se referment.
  const depart = 600;
  let p = 0.5;
  while (jeu.hauteurProie(depart, p) > proie.gueule.y) p += 0.001;
  assert.ok(chemin(p * proie.vol - proie.pas[2] - proie.foulee) > proie.ry - 20, "sa proie lui échappe");
});

test("quand il dévore le sol, il avance toujours et vise le joueur sans tordre son cou", () => {
  const boss = { arene: { x: 0, y: 0 } };
  for (const sens of [1, -1]) for (const y of [-400, 0, 400]) {
    const coups = [];
    for (let i = 0; i < jeu.DEVORE.coups; i++) coups.push({ but: jeu.viserBouchee(boss, { x: 0, y: y - 34 }, coups, sens) });
    coups.forEach(({ but }, i) => {
      assert.ok(jeu.ecartNid(boss.arene, but.x, but.y) < 1, "bouchée hors du nid");
      if (!i) return;
      assert.ok((but.x - coups[i - 1].but.x) * sens > 0);
      assert.ok(Math.abs(but.y - coups[i - 1].but.y) <= jeu.DEVORE.cou);
    });
    assert.ok(Math.abs(coups[2].but.y - y) < 40, "il vise la hauteur du joueur");
  }
});

test("une fois retombé au sol, le joueur peut de nouveau attaquer", () => {
  const boss = { desarme: null, colosse: { bete: { sens: 1 }, tete: {} } };
  const geste = { pris: 0, temps: 9000, pose: true, juge: 1500, zone: { x: 0, y: 0 }, hauteur: 600 };
  jeu.emporterProie({ joueur: { x: 0, y: 0, pv: 50 } }, boss, geste, 16, 9000);
  assert.equal(boss.desarme, null);
});

test("il emporte un joueur seul, mais en coop il mord sans emporter", () => {
  for (const autre of [undefined, {}]) {
    const bete = { x: -500, y: 44, sens: 1, geste: "happe" };
    const boss = { arene: { x: 0, y: 0 }, colosse: { bete, rochers: [] }, gel: 0 };
    const joueur = { x: 0, y: 0, pv: 100, prochainDegat: 0 };
    const scene = { joueur, autre, boss, cameras: { main: { shake() {} } } };
    const geste = { type: "happer", rythme: 1, but: { x: 0, y: 34 }, temps: jeu.PROIE.suit + jeu.PROIE.fige };
    for (let i = 0; i < 14; i++) {
      geste.temps += 16;
      if (geste.pris === undefined) jeu.BETE_ACTIONS.happer(scene, boss, geste, 16, geste.temps);
    }
    assert.equal(geste.pris !== undefined, !autre);
    assert.ok(joueur.pv < 100, "le coup blesse dans les deux cas");
  }
});

test("dans le noir, il charge du dernier buisson qui a bougé et laisse le temps d’en sortir", () => {
  for (let essai = 0; essai < 100; essai++) {
    const bruits = jeu.bruitsDansLeNoir();
    assert.ok(bruits.length >= 2 && bruits.length <= 3);
    assert.deepEqual(bruits.map((bruit) => bruit.vise), bruits.map((bruit, i) => i === bruits.length - 1));
    // Les bruits se suivent sans se mélanger.
    for (let i = 1; i < bruits.length; i++) assert.ok(bruits[i].debut > bruits[i - 1].debut + jeu.NOIR.bruit);
    const libre = jeu.NOIR.bruit + bruits[bruits.length - 1].silence;
    assert.ok(VITESSE_JOUEUR * (libre - 300) / 1000 > jeu.COLOSSE_CHARGE.demi, "le temps de sortir de sa route");
  }
  assert.ok(Math.cos(jeu.angleDesFeuilles({ x: 0, y: 0 }, 1, 100)) < 0, "s’il court vers la droite, il sort à gauche");
  assert.ok(Math.cos(jeu.angleDesFeuilles({ x: 0, y: 0 }, -1, 100)) > 0);
});

test("pendant la poursuite, un pas de côté dès qu’il ouvre la gueule suffit", () => {
  // Le joueur court, voit la gueule s’ouvrir, met 200 ms à réagir, puis tourne. Il ne sait pas si la morsure le devance.
  const { vise, rx, ry } = jeu.POURSUITE;
  const avant = VITESSE_JOUEUR * 0.2;
  const cote = VITESSE_JOUEUR * (vise - 200) / 1000;
  for (const devance of [0, 0.55 * VITESSE_JOUEUR]) {
    assert.ok(Math.hypot((devance - avant) / rx, cote / ry) > 1, "course de gauche à droite");
    assert.ok(Math.hypot(cote / rx, (devance - avant) / ry) > 1, "course de haut en bas");
  }
  assert.ok(jeu.PREDATEUR_DEGATS.poursuite < jeu.PREDATEUR_DEGATS.morsure);
});

test("un raptor sort là où ses feuilles se sont arrêtées", () => {
  // La vague part de sa cachette, avance sans saut et finit sur sa sortie.
  const boss = { arene: { x: 0, y: 0, plantes: [] } };
  const raptor = { cachette: 3 };
  const note = { angle: -2.4, attente: 400, temps: 0 };
  let ici = raptor.cachette;
  while (note.temps < note.attente) {
    note.temps += 16;
    const suite = jeu.glisserDansFeuilles({}, boss, raptor, note, 16);
    assert.ok(Math.abs(suite - ici) < 0.2, "pas de saut");
    ici = suite;
  }
  assert.ok(Math.abs(Math.sin((ici - note.angle) / 2)) < 0.001);
});

test("la caméra montre un raptor caché par les barres de vie sans perdre le joueur", () => {
  // On laisse la caméra se poser, puis on mesure la hauteur de chacun dans l’image.
  const scene = { scale: { width: 1280, height: 720 }, joueur: { x: 100, y: -20 } };
  const boss = { arene, vueLarge: 0.85, raptors: [{ y: -430 }, { y: -20 }] };
  for (let i = 0; i < 200; i++) {
    boss.cadre = { x: 100, y: -29, zoom: boss.vueLarge };
    jeu.degagerCouple(scene, boss, 16);
  }
  const place = (y) => (y - boss.cadre.y) * boss.cadre.zoom + scene.scale.height / 2;
  assert.ok(place(-430 - 150) > jeu.COUPLE_BARRES - 10, "raptor visible");
  assert.ok(place(scene.joueur.y + 60) < scene.scale.height, "joueur visible");
});

test("les pierres tirées au hasard laissent de la place autour du joueur", () => {
  const joueur = { x: arene.x, y: arene.y };
  for (let i = 0; i < 60; i++) {
    const place = jeu.placeDeChute({ arene, scene: { joueur }, colosse: { chutes: [] } });
    assert.ok(Math.hypot(place.x - joueur.x, 1.5 * (place.y - joueur.y - 34)) > jeu.CHUTE_ECART);
  }
});

test("Ronce et Cendre ne chassent pas de la même façon", () => {
  // Ronce revient sur ses pas aussitôt. Cendre change de sens pendant sa ronde, sans jamais revenir aussitôt.
  const ronce = jeu.passagesDeChasse(false);
  const cendre = jeu.passagesDeChasse(true);
  assert.ok(ronce.some((passage) => passage.retour) && !ronce.some((passage) => passage.virages));
  assert.ok(cendre.some((passage) => passage.virages) && !cendre.some((passage) => passage.retour));
  for (const passages of [ronce, cendre]) for (const { silence } of passages) assert.ok(silence >= 320);
});

test("les attaques gardent leur ordre au premier tour, puis se mélangent sans se répéter", () => {
  // Chaque tour contient toutes les figures, et jamais deux fois la même de suite.
  const cycle = jeu.COUPLE_CYCLE;
  const memoire = {};
  const vues = Array.from({ length: cycle.length * 30 }, (vide, rang) => jeu.choisirFigure(cycle, rang, memoire));
  assert.deepEqual(vues.slice(0, cycle.length), [...cycle]);
  for (let tour = 0; tour < 30; tour++) assert.equal(new Set(vues.slice(tour * cycle.length, (tour + 1) * cycle.length)).size, cycle.length);
  for (let i = 1; i < vues.length; i++) assert.notEqual(vues[i], vues[i - 1]);
  for (const nom of cycle) assert.equal(typeof jeu.COUPLE_ATTAQUES[nom], "function", nom);
});

test("un coup mortel attend l’image suivante et ne touche pas la liste des ennemis", () => {
  // L’épée parcourt encore cette liste au moment du dernier coup.
  const raptors = [{ raptor: true, x: 0, y: 0, pv: 20 }, { raptor: true, x: 0, y: 0, pv: 900 }];
  const boss = { predateur: true, raptors };
  const scene = { boss, ennemis: [...raptors] };
  jeu.blesserPredateur(scene, raptors[0], 30);
  assert.equal(raptors[0].pv, 0);
  assert.equal(boss.pv, 900);
  assert.equal(boss.tombe, raptors[0]);
  assert.equal(scene.ennemis.length, 2);
  jeu.blesserPredateur(scene, raptors[1], 30);
  assert.equal(raptors[1].pv, 900, "le survivant ne perd plus rien");
});

test("le Prédateur à terre reçoit des coups renforcés, pas pendant ses films", () => {
  // Le même coup est donné pendant le combat, puis pendant une scène.
  const boss = { predateur: true, x: 0, y: 0, pv: 4200, pvMax: 4200 };
  jeu.blesserPredateur({ boss, ennemis: [] }, boss, 30);
  assert.equal(boss.pv, 4200 - Math.round(30 * jeu.COLOSSE_BLESSURE));
  boss.cinematique = true;
  jeu.blesserPredateur({ boss, ennemis: [] }, boss, 30);
  assert.equal(boss.pv, 4200 - Math.round(30 * jeu.COLOSSE_BLESSURE));
});

test("le joueur retrouve exactement ses armes", () => {
  // Les armes quittent ses mains pendant la chasse, puis reviennent dans le même ordre.
  const visible = [];
  const arme = { image: { setVisible: (oui) => visible.push(oui) } };
  const scene = { armesPossedees: ["epee", "pistolet"], armesActives: [arme], tempsCoup: 80 };
  const boss = {};
  jeu.desarmerJoueur(scene, boss);
  assert.equal(scene.armesPossedees.length + scene.armesActives.length, 0);
  jeu.desarmerJoueur(scene, boss);
  jeu.rearmerJoueur(boss);
  assert.deepEqual(scene.armesPossedees, ["epee", "pistolet"]);
  assert.equal(scene.armesActives[0], arme);
  assert.equal(boss.desarme, null);
  assert.deepEqual(visible, [false]);
});

test("les films avancent toujours dans l’ordre", () => {
  // Une heure mal placée ferait sauter un plan.
  for (const heures of [Object.values(jeu.NID_ENTREE), Object.values(jeu.AGONIE).flat()]) {
    for (let i = 1; i < heures.length; i++) assert.ok(heures[i] > heures[i - 1], heures[i - 1] + " puis " + heures[i]);
  }
});

test("une vidéo guide la scène, et repart si elle se bloque", () => {
  // La scène suit l’heure de la vidéo. Terminée, elle laisse la place à la suite.
  const filmer = (defaut) => {
    // Prépare un boss dont la vidéo est à deux secondes.
    const video = { currentTime: 2, ended: false, error: null, replaceWith() {}, ...defaut };
    return { etatTemps: 0, cine: { toile: video, nom: "mort" } };
  };
  const boss = filmer();
  jeu.suivreFilm(boss, 900, 12200, 16);
  assert.equal(boss.etatTemps, 2900);
  const finie = filmer({ ended: true });
  jeu.suivreFilm(finie, 0, jeu.DEVORATION.carte, 16);
  assert.equal(finie.etatTemps, jeu.DEVORATION.carte);
  // Illisible ou bloquée, elle est rechargée deux fois au même endroit. Le combat continue seulement après ces deux essais.
  for (const bloquee of [boss, filmer({ error: {} })]) {
    for (let essai = 1; essai <= 2; essai++) {
      for (let i = 0; i < 9 && (bloquee.cine.essais || 0) < essai; i++) jeu.suivreFilm(bloquee, 900, 12200, 1000);
      assert.equal(bloquee.cine.essais, essai);
      assert.equal(bloquee.cine.toile.currentTime, 2);
      assert.notEqual(bloquee.etatTemps, 12200);
      bloquee.cine.toile.replaceWith = () => {};
    }
    for (let i = 0; i < 4; i++) jeu.suivreFilm(bloquee, 900, 12200, 1000);
    assert.equal(bloquee.etatTemps, 12200);
  }
  for (const nom of ["devoration-ronce", "devoration-cendre", "mort"]) assert.ok(existsSync("assets/videos/predateur-" + nom + "-pixel.mp4"), nom);
});

test("chaque geste des raptors a ses images et mène au geste voulu", () => {
  // Chaque dessin est dans les planches et chaque geste a une durée. Les liaisons finissent toujours par le geste demandé.
  for (const [planche, directions] of Object.entries(jeu.RAPTOR_DESSINS)) {
    const { places } = jeu.PREDATEUR_PLANCHES[planche];
    for (const gestes of Object.values(directions)) for (const [nom, dessins] of Object.entries(gestes)) {
      assert.ok(dessins.length > 0 && dessins.every((numero) => places[numero]), planche + " " + nom);
      assert.ok(jeu.RAPTOR_GESTES[nom][0] > 0, nom);
    }
  }
  for (const depart of Object.keys(jeu.RAPTOR_GESTES)) for (const voulu of ["court", "menace", "rue"]) {
    const raptor = { geste: depart, voulu: depart, gesteTemps: 0, femelle: false };
    for (let t = 0; t < 4000; t += 16) jeu.jouerGeste(raptor, voulu, 16);
    assert.equal(raptor.geste, voulu, depart + " vers " + voulu);
  }
});

test("un raptor qui change de place contourne le joueur", () => {
  // Au milieu du chemin, l’écart est assez grand pour ne pas passer sur le joueur.
  const debut = { x: -400, y: 0 };
  const fin = { x: 400, y: 0 };
  for (const y of [-150, -20, 20, 150]) {
    const detour = jeu.detourRaptor({ x: 0, y }, debut, fin);
    assert.ok(Math.abs(detour.y - y) >= 200, String(y));
  }
  assert.deepEqual({ ...jeu.detourRaptor({ x: 0, y: 500 }, debut, fin) }, { x: 0, y: 0 });
});

test("les images, les sons et les scripts du Prédateur existent", () => {
  // Chaque son joué a sa balise et son fichier. Les planches ont la taille annoncée dans jeu.js.
  const page = readFileSync("index.html", "utf8");
  for (const [, nom] of code.matchAll(/"(predateur[A-Z][A-Za-z]+)"/g)) assert.ok(page.includes(`data-combat="${nom}"`), nom);
  for (const [, chemin] of page.matchAll(/src="(assets\/audio\/(?:musique-)?predateur-[^"]+)"/g)) assert.ok(existsSync(chemin), chemin);
  let precedent = -1;
  for (const nom of NOMS) {
    const place = page.indexOf(`src="js/${nom}.js"`);
    assert.ok(place > precedent, nom);
    precedent = place;
  }
  const chargement = readFileSync("js/jeu.js", "utf8");
  for (const [, nom, largeur, hauteur] of chargement.matchAll(/planche\("((?:raptor|predateur|nid)-[^"]+)"(?: \+ i)?, (\d+), (\d+)\)/g)) {
    const image = readFileSync("assets/images/" + nom + (nom.endsWith("-") ? "0" : "") + ".png");
    assert.equal(image.readUInt32BE(16) % Number(largeur), 0, nom);
    assert.equal(image.readUInt32BE(20) % Number(hauteur), 0, nom);
  }
});

test("le joueur garde une position valide au bord de la tête du colosse quand l’image est figée", () => {
  // Un coup fige l’image : la poussée permise vaut alors zéro, et le joueur peut déjà être exactement au bord.
  for (let i = 0; i < 20000; i++) {
    const angle = i * Math.PI / 10000;
    const joueur = { active: true, pv: 100, x: 603.5 + Math.cos(angle) * 300, y: -26 + Math.sin(angle) * 64 };
    const depart = { x: joueur.x, y: joueur.y };
    jeu.repousserDeColosse({ joueur, joueurs: [joueur] }, 603.5, -26, 300, 64, 0);
    assert.deepEqual({ x: joueur.x, y: joueur.y }, depart);
  }
});
