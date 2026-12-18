const { test } = require("node:test");
const assert = require("node:assert/strict");
const { lireScripts } = require("./sources.js");
const { runInNewContext } = require("node:vm");

// Garde les règles du combat de Nekhâros et remplace les dessins, les sons et les dégâts par des relevés.
const coups = [];
const jeu = runInNewContext(lireScripts("boss/nekharos") + `
  ({ nombreLancers, choisirAttaqueNekharos, lancerAttaqueNekharos, avancerBlocNekharos, avancerBlocsLances,
    avancerBandeNekharos, projeterJoueur, distanceAuRayon, creerTornades, placerTornade, NEKHAROS_TORNADES })`, {
  infligerDegatsJoueur(joueur, degats) {
    // Relève chaque coup reçu et retire les points de vie.
    coups.push(degats);
    joueur.pv -= degats;
  },
  degatsBoss: (scene, degats) => degats,
  deplacerCarre(joueur, dx, dy) {
    // Déplace le joueur en terrain libre.
    joueur.x += dx;
    joueur.y += dy;
  },
  joueurDansCercle: (joueur, x, y, rayon) => Math.hypot(joueur.x - x, joueur.y - y) <= rayon,
  MALMENE: { plie: 0, cambre: 4, etale: 6, genou: 7 },
  dessinerCercleDanger: Object, dessinerEclatsBoss: Object, noteBoss: Object,
  BOSS_REACTION_DUREE: 150,
});

const { lancerAttaqueNekharos, placerTornade } = jeu;

function objetFactice() {
  // Un objet Phaser vide : chaque réglage renvoie l’objet lui-même.
  const objet = {};
  for (const nom of ["setScale", "setDepth", "setVisible", "setPosition", "setRotation", "setFrame", "destroy", "fillStyle", "fillRect", "lineStyle", "lineBetween", "fillEllipse"]) {
    objet[nom] = () => objet;
  }
  return objet;
}

function combat(joueurX, joueurY, phase2 = false) {
  // Place le boss en (0, 0), tourné vers la droite, et le joueur à l’endroit demandé.
  coups.length = 0;
  const joueur = { x: joueurX, y: joueurY, pv: 1000, prochainDegat: 0, marcheX: 0, marcheY: 0 };
  const boss = {
    x: 0, y: 0, sens: 1, hauteurSaut: 0, age: 0, rang: 0, proches: 0, attaquesBloc: 0, phase2,
    blocs: [], tornades: [], grains: [], sprite: objetFactice(), dessin: objetFactice(), effets: objetFactice(), ombre: objetFactice(),
  };
  const scene = {
    joueur, ennemis: [boss], sonCombat: Object,
    cameras: { main: { shake: Object, flash: Object } },
    add: { image: () => objetFactice() },
  };
  return { boss, scene, joueur };
}

function jouerAttaque(scene, boss, type, joueurBouge) {
  // Fait avancer une attaque image par image jusqu’à ce que le boss reprenne sa garde.
  lancerAttaqueNekharos(boss, type);
  let blocsLances = 0;
  // Les blocs encore en vol continuent après la fin du geste.
  for (let temps = 0; temps < 20000 && (boss.attaque || boss.blocs.length > 0); temps += 16) {
    boss.age += 16;
    const avant = boss.blocs.length;
    if (boss.attaque) {
      boss.attaque.temps += 16;
      if (type === "bloc") jeu.avancerBlocNekharos(scene, boss, boss.attaque, 16, temps);
      else jeu.avancerBandeNekharos(scene, boss, boss.attaque, 16, temps);
    }
    if (boss.blocs.length > avant) blocsLances++;
    jeu.avancerBlocsLances(scene, boss, 16, temps);
    jeu.projeterJoueur(scene, boss, 16);
    if (joueurBouge) joueurBouge(scene.joueur, temps);
  }
  return blocsLances;
}


test("un bloc la première fois, puis deux, puis trois, jamais plus", () => {
  // Compare la règle seule puis quatre attaques complètes.
  assert.deepEqual([1, 2, 3, 4, 9].map(jeu.nombreLancers), [1, 2, 3, 3, 3]);
  const { boss, scene } = combat(420, 0);
  const lances = [];
  for (let i = 0; i < 4; i++) lances.push(jouerAttaque(scene, boss, "bloc"));
  assert.deepEqual(lances, [1, 2, 3, 3]);
});

test("un bloc blesse le joueur resté dans la zone annoncée, pas celui qui l’a quittée", () => {
  // Le premier joueur reste immobile. Le second s’éloigne pendant que le bloc vole.
  const reste = combat(420, 0);
  jouerAttaque(reste.scene, reste.boss, "bloc");
  assert.deepEqual(coups, [16]);
  const fuit = combat(420, 0);
  jouerAttaque(fuit.scene, fuit.boss, "bloc", (joueur, temps) => {
    if (temps > 900) joueur.y += 6;
  });
  assert.deepEqual(coups, []);
});

test("la bande attrape le joueur immobile, le ramène et le projette loin d’un coup de poing", () => {
  // Le joueur est sur la trajectoire de la première bande.
  const { boss, scene, joueur } = combat(380, -200);
  jouerAttaque(scene, boss, "bande");
  assert.deepEqual(coups, [24]);
  assert.ok(joueur.x > 450, "le coup de poing envoie le joueur au loin");
  assert.equal(boss.cinematique, false);
  assert.equal(boss.marionnette, null);
});

test("si le joueur esquive la première bande, l’autre main en lance une seconde", () => {
  // Le joueur court vers le bas sans s’arrêter : chaque bande arrive là où il n’est plus.
  const { boss, scene } = combat(380, -200);
  const departs = [];
  lancerAttaqueNekharos(boss, "bande");
  for (let temps = 0; temps < 8000 && boss.attaque; temps += 16) {
    boss.attaque.temps += 16;
    jeu.avancerBandeNekharos(scene, boss, boss.attaque, 16, temps);
    if (boss.attaque?.depart && !departs.includes(boss.attaque.compte)) departs.push(boss.attaque.compte);
    if (temps > 300) scene.joueur.y += 8;
  }
  assert.deepEqual(departs, [0, 1]);
  assert.deepEqual(coups, []);
});

test("le boss alterne piétinement et saisie au corps à corps, et saisit souvent à distance", () => {
  // De près : piétine, puis empoigne, puis piétine. En phase 1 : bande, bloc, bande.
  // En phase 2 : rayons, bande, tornades, bande ; pas de nouvelles tornades si les autres tournent encore.
  const { boss } = combat(0, 0);
  assert.equal(jeu.choisirAttaqueNekharos(boss, 150), "pietine");
  assert.equal(jeu.choisirAttaqueNekharos(boss, 150), "bande");
  assert.equal(jeu.choisirAttaqueNekharos(boss, 150), "pietine");
  assert.equal(jeu.choisirAttaqueNekharos(boss, 400), "bande");
  assert.equal(jeu.choisirAttaqueNekharos(boss, 400), "bloc");
  assert.equal(jeu.choisirAttaqueNekharos(boss, 400), "bande");
  assert.equal(jeu.choisirAttaqueNekharos(boss, 700), null);
  boss.phase2 = true;
  boss.rang = 0;
  assert.equal(jeu.choisirAttaqueNekharos(boss, 400), "rayons");
  assert.equal(jeu.choisirAttaqueNekharos(boss, 400), "bande");
  boss.tornades = [{}];
  assert.equal(jeu.choisirAttaqueNekharos(boss, 400), "rayons");
});

test("un joueur collé au boss est empoigné sans lancer de bande", () => {
  // Le joueur reste à 120 pixels des pieds : la main le saisit dès la fin de l’élan.
  const { scene, boss } = combat(-120, 0);
  jeu.lancerAttaqueNekharos(boss, "bande");
  for (let temps = 0; temps < 400 && !boss.attaque.prise; temps += 16) {
    jeu.avancerBandeNekharos(scene, boss, boss.attaque, 16, temps);
    boss.attaque.temps += 16;
  }
  assert.ok(boss.attaque.prise);
  assert.equal(boss.attaque.depart, undefined);
});

test("le rayon ne touche que le long de sa ligne", () => {
  // Rayon horizontal vers la droite depuis (0, 0), long de 500 pixels.
  assert.equal(jeu.distanceAuRayon({ x: 200, y: 10 }, { x: 0, y: 0 }, 0, 500), 10);
  assert.equal(jeu.distanceAuRayon({ x: -30, y: 40 }, { x: 0, y: 0 }, 0, 500), 50);
  assert.equal(jeu.distanceAuRayon({ x: 600, y: 0 }, { x: 0, y: 0 }, 0, 500), 100);
});

test("quatre tornades tournent autour du joueur et se resserrent à mi-parcours", () => {
  // Compare la distance au centre au début et au milieu de leur vie.
  const tornades = jeu.creerTornades(100, 100);
  assert.equal(tornades.length, 4);
  placerTornade(tornades[0]);
  const debut = Math.hypot(tornades[0].x - 100, (tornades[0].y - 100) / 0.7);
  tornades[0].temps = jeu.NEKHAROS_TORNADES.duree / 2;
  placerTornade(tornades[0]);
  const milieu = Math.hypot(tornades[0].x - 100, (tornades[0].y - 100) / 0.7);
  assert.ok(Math.abs(debut - 330) < 0.001);
  assert.ok(Math.abs(milieu - 120) < 0.001);
});

