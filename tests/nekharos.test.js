const test = require("node:test");
const assert = require("node:assert/strict");
const { runInNewContext } = require("node:vm");
const { lireScripts } = require("./sources");

test("la jambe sort seule, puis les deux mains précèdent le torse", () => {
  // Enregistre les images réellement demandées pendant le coup et les appuis.
  const sortie = runInNewContext(lireScripts("boss/nekharos", "boss/animation-nekharos") + `
    imageNekharos = (c, scene, nom, numero) => c.images.push(nom + "/" + numero);
    sortieNekharos;`);
  const c = { images: [] };
  for (const nom of ["save", "restore", "beginPath", "rect", "clip", "translate", "scale", "moveTo", "lineTo", "closePath"]) {
    c[nom] = () => {};
  }
  sortie(c, {}, { age: 1900 });
  assert.deepEqual(c.images, ["nekharos-pied/7"]);
  c.images.length = 0;
  sortie(c, {}, { age: 2630 });
  assert.deepEqual(c.images, ["nekharos-pied/8", "nekharos-pied/9"]);
  c.images.length = 0;
  sortie(c, {}, { age: 3100 });
  assert.ok(c.images[0].startsWith("nekharos-1/"));
  assert.equal(c.images.length, 3);
});

test("le couvercle traverse plus de la moitié de l’écran et reste planté loin du boss", () => {
  // Déplace le boss après le lancer et contrôle la position au sol jusqu’à la disparition.
  const envol = runInNewContext(lireScripts("boss/nekharos", "boss/animation-nekharos") + `
    dessinerEclatsBoss = () => {};
    envolDalleNekharos;`);
  const dalle = {};
  for (const nom of ["setDepth", "setFrame", "setScale", "setCrop", "setVisible", "fillStyle", "fillEllipse", "fillRect", "destroy"]) {
    dalle[nom] = () => dalle;
  }
  dalle.setPosition = (x,y) => { dalle.x = x; dalle.y = y; };
  const boss = { x: 0, y: 0, age: 1550, couvercle: dalle, ombre: dalle, dessin: dalle };
  const scene = { scale: { width: 1152 } };
  envol(scene, boss, 1);
  const depart = dalle.y;
  boss.age = 1800;
  envol(scene, boss, 1);
  assert.ok(dalle.y < depart);
  boss.age = 1870;
  envol(scene, boss, 1);
  const haut = dalle.y;
  boss.age = 2030;
  envol(scene, boss, 1);
  const milieu = dalle.y;
  boss.age = 2190;
  envol(scene, boss, 1);
  // Sur deux intervalles égaux, la dalle accélère jusqu’au contact avec le sable.
  assert.ok(milieu > haut && dalle.y - milieu > milieu - haut);
  const impact = dalle.x;
  assert.ok(impact > scene.scale.width / 2);
  boss.x = -100;
  boss.age = 4700;
  envol(scene, boss, 1);
  assert.equal(dalle.x, impact);
  boss.age = 5520;
  envol(scene, boss, 1);
  assert.equal(boss.couvercle, null);
});

function duelNekharos() {
  // Simule le temps du combat en enregistrant les sons, les zones et les coups.
  const sons = [];
  const zones = [];
  const dessin = {};
  for (const nom of ["lineStyle", "lineBetween", "strokeCircle", "strokeEllipse", "fillStyle", "fillCircle", "fillEllipse"]) {
    dessin[nom] = () => dessin;
  }
  const avancer = runInNewContext(lireScripts("boss/boss", "boss/nekharos") + `
    dessinerCercleDanger = (g, x, y, rayon) => zones.push({ x, y, rayon });
    dessinerEclatsBoss = () => {};
    combattreNekharos;`, {
    zones,
    infligerDegatsJoueur(j, degats) {
      // Retire les dégâts sans déclencher les effets de caméra de Phaser.
      j.pv -= degats;
    },
  });
  const joueur = { x: 260, y: 0, pv: 100, prochainDegat: 0 };
  const scene = { joueur, scale: { width: 1152 }, sonCombat: son => sons.push(son), cameras: { main: { shake() {} } } };
  scene.add = { image: () => dessin };
  for (const nom of ["setOrigin", "setDepth", "setScale", "setFrame", "setPosition", "destroy"]) {
    dessin[nom] = () => dessin;
  }
  const boss = { x: 0, y: 0, age: 6000, dernierPied: 0, pas: 0, tour: 0, repos: 0, salve: 0, dessin, ombre: dessin };
  function jouer(duree) {
    // Avance par pas de dix millisecondes.
    for (let t = 0; t < duree; t += 10) {
      boss.age += 10;
      avancer(scene, boss, 10, boss.age);
    }
  }
  return { boss, joueur, sons, zones, jouer };
}

test("Nekhâros arrache un, deux puis trois blocs au maximum", () => {
  // Compte les impacts de quatre salves entières.
  const { boss, jouer, sons, joueur } = duelNekharos();
  joueur.x = 515;
  for (const nombre of [1, 2, 3, 3]) {
    boss.tour = 0;
    boss.repos = 0;
    sons.length = 0;
    jouer(1440 * nombre);
    assert.equal(sons.filter(son => son === "anubisImpact").length, nombre);
    assert.equal(boss.attaque, null);
  }
});

test("une esquive déclenche la seconde main, une prise réussie finit par une projection", () => {
  // Quitte la première cible puis reste à la deuxième.
  const { boss, jouer, joueur, sons } = duelNekharos();
  boss.tour = 1;
  jouer(300);
  joueur.y = 130;
  jouer(820);
  assert.equal(boss.attaque.reste, 1);
  assert.equal(boss.attaque.y, 130);
  jouer(1840);
  assert.deepEqual(sons, ["anubisTranche", "anubisTranche", "anubisSaisie", "anubisTraine", "anubisPoing"]);
  assert.equal(joueur.pv, 72);
  assert.ok(joueur.x > 430);
  assert.equal(boss.attaque, null);
});

test("la première prise évite le deuxième lancer et deux esquives évitent le poing", () => {
  // Compare une cible immobile avec une cible sortie des deux trajectoires.
  const immobile = duelNekharos();
  immobile.boss.tour = 1;
  immobile.jouer(1900);
  assert.equal(immobile.joueur.pv, 72);
  assert.equal(immobile.boss.attaque, null);
  const mobile = duelNekharos();
  mobile.boss.tour = 1;
  mobile.jouer(200);
  mobile.joueur.y = 150;
  mobile.jouer(1110);
  mobile.joueur.y = -150;
  mobile.jouer(920);
  assert.equal(mobile.boss.attaque, null);
  assert.equal(mobile.joueur.pv, 100);
});

test("la gemme tire cinq fois avant les quatre tornades", () => {
  // Vérifie chaque impulsion et les quatre centres distincts du premier avertissement.
  const { boss, jouer, sons, zones } = duelNekharos();
  boss.phase2 = true;
  jouer(3450);
  assert.equal(sons.filter(son => son === "anubisRayon").length, 5);
  jouer(540);
  assert.equal(boss.attaque.type, "tempete");
  assert.equal(zones.length, 4);
  assert.equal(new Set(zones.map(z => Math.round(z.x) + "," + Math.round(z.y))).size, 4);
});

test("Nekhâros court sans dégâts de contact puis piétine dans les deux phases", () => {
  // Contrôle la poursuite, puis rapproche le joueur pour le coup de pied.
  for (const phase2 of [false, true]) {
    const { boss, joueur, jouer } = duelNekharos();
    boss.phase2 = phase2;
    joueur.x = 700;
    jouer(1000);
    assert.ok(boss.course && boss.x > 300);
    assert.equal(joueur.pv, 100);
    joueur.x = boss.x + 150;
    jouer(780);
    assert.equal(boss.attaque.type, "pied");
    assert.equal(joueur.pv, 76);
  }
});

test("la poursuite aboutit à deux écrasements avant la prise de distance pour le bloc", () => {
  // Un joueur immobile reste à portée après la course et déclenche les deux talons.
  const { boss, joueur, jouer } = duelNekharos();
  joueur.x = 700;
  jouer(1800);
  assert.equal(boss.attaque.type, "pied");
  jouer(1540);
  assert.equal(boss.attaque.type, "pied");
  assert.equal(boss.pietinements, 2);
  jouer(2050);
  assert.equal(boss.attaque.type, "bloc");
  assert.equal(joueur.x - boss.x, 515);
});
