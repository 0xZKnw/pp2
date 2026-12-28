const { test } = require("node:test");
const assert = require("node:assert/strict");
const { lireScripts } = require("./sources.js");
const { runInNewContext } = require("node:vm");

const source = lireScripts("interface/degats", "ennemis/combat");
const { afficherDegats, animerDegats, blesserEnnemi, regler } = runInNewContext(source +
  "\n({ afficherDegats, animerDegats, blesserEnnemi, regler(actif) { affichageDegats = actif; } })", { deposerCristal: Object });

function sceneDeTest() {
  // Remplace les textes de Phaser par des objets qui retiennent leur contenu et leur état.
  const scene = { nombresDegats: [], ennemis: [], competences: {}, totalEliminations: 0, joueur: { x: 0, y: 0 } };
  scene.add = {
    text(x, y) {
      // Crée un nombre encore vide.
      const nombre = {
        x, y, texte: "", visible: true,
        setText(valeur) { nombre.texte = String(valeur); },
        setAlpha(valeur) { nombre.alpha = valeur; },
        setOrigin: () => nombre,
        setDepth: () => nombre,
        destroy() { nombre.visible = false; },
      };
      return nombre;
    },
  };
  return scene;
}

function ennemiDeTest(pv) {
  // Crée une cible immobile de 30 pixels de côté.
  return { x: 50, y: 100, displayHeight: 30, pv, pvMax: pv };
}

test("un coup sur plusieurs ennemis affiche une somme par cible sans superposition", () => {
  // La lame touche deux fois une cible et une fois deux autres pendant le même passage.
  const scene = sceneDeTest();
  const cibles = [ennemiDeTest(1000), ennemiDeTest(1000), ennemiDeTest(1000)];
  for (const ennemi of [cibles[0], cibles[0], cibles[1], cibles[2]]) {
    afficherDegats(scene, ennemi, 30);
    animerDegats(scene, 80);
  }
  assert.deepEqual(scene.nombresDegats.map(nombre => nombre.texte), ["60", "30", "30"]);
  assert.equal(new Set(scene.nombresDegats.map(nombre => nombre.y)).size, 3);
  // Le coup suivant commence 500 ms après le premier et ouvre sa propre somme.
  animerDegats(scene, 180);
  afficherDegats(scene, cibles[0], 34.6);
  assert.deepEqual(scene.nombresDegats.map(nombre => nombre.texte), ["60", "30", "30", "35"]);
});

test("chaque nombre suit son ennemi, monte puis disparaît", () => {
  // Touche deux cibles, en repousse une de 40 pixels et attend la fin des 800 ms.
  const scene = sceneDeTest();
  const gauche = { ...ennemiDeTest(1000), x: 100 };
  const droite = { ...ennemiDeTest(1000), x: 200 };
  afficherDegats(scene, gauche, 30);
  afficherDegats(scene, droite, 30);
  const nombre = scene.nombresDegats[0];
  const depart = nombre.y;
  assert.equal(nombre.x, 100);
  assert.ok(depart < gauche.y - 15);
  droite.x += 40;
  animerDegats(scene, 400);
  assert.equal(nombre.x, 100);
  assert.equal(scene.nombresDegats[1].x, 240);
  assert.ok(nombre.y < depart && nombre.alpha === 1);
  animerDegats(scene, 380);
  assert.ok(nombre.alpha < 0.1 && nombre.visible);
  animerDegats(scene, 20);
  assert.equal(nombre.visible, false);
  assert.equal(scene.nombresDegats.length, 0);
});

test("une explosion montre les dégâts de chaque cible et laisse le joueur visible", () => {
  // Place cent ennemis en cercle et vérifie que chaque cible a son nombre.
  const scene = sceneDeTest();
  for (let i = 0; i < 100; i++) {
    const angle = i * Math.PI / 50;
    afficherDegats(scene, { ...ennemiDeTest(50), x: 200 * Math.cos(angle), y: 200 * Math.sin(angle) }, 10);
  }
  animerDegats(scene, 16);
  assert.equal(scene.nombresDegats.length, 100);
  assert.ok(scene.nombresDegats.every(nombre => nombre.texte === "10" && nombre.visible));
  for (const a of scene.nombresDegats) {
    for (const b of scene.nombresDegats) {
      if (a !== b) assert.ok(Math.abs(a.x - b.x) >= 32 || Math.abs(a.y - b.y) >= 26);
    }
  }
  // Un ennemi collé sous le joueur ne doit pas non plus placer le nombre sur lui.
  scene.nombresDegats.length = 0;
  afficherDegats(scene, { ...ennemiDeTest(50), x: 10, y: 80 }, 10);
  assert.ok(scene.nombresDegats[0].y < -48);
});

test("des dégâts sans pause n’affichent jamais plus de deux nombres", () => {
  // Une arme rapide touche à chaque image pendant trois secondes.
  const scene = sceneDeTest();
  const ennemi = ennemiDeTest(100000);
  for (let temps = 0; temps < 3000; temps += 16) {
    afficherDegats(scene, ennemi, 5);
    animerDegats(scene, 16);
    assert.ok(scene.nombresDegats.length <= 2);
  }
});

test("le nombre compte les bonus et reste visible quand l’ennemi meurt", () => {
  // La rage double les 30 dégâts du coup qui élimine la cible.
  const scene = sceneDeTest();
  const ennemi = ennemiDeTest(40);
  scene.rage = true;
  scene.ennemis.push(ennemi);
  assert.equal(blesserEnnemi(ennemi, 30, scene), true);
  assert.equal(scene.nombresDegats[0].texte, "60");
  assert.equal(scene.nombresDegats[0].visible, true);
});

test("le réglage coupe les nombres sans changer les dégâts", () => {
  // Désactive l’affichage pendant un coup, puis le réactive.
  const scene = sceneDeTest();
  const ennemi = ennemiDeTest(100);
  scene.ennemis.push(ennemi);
  regler(false);
  blesserEnnemi(ennemi, 30, scene);
  assert.equal(ennemi.pv, 70);
  assert.equal(scene.nombresDegats.length, 0);
  regler(true);
  blesserEnnemi(ennemi, 30, scene);
  assert.equal(ennemi.pv, 40);
  assert.equal(scene.nombresDegats[0].texte, "30");
});

test("un ennemi sous terre n’affiche aucun dégât", () => {
  // Le mineur ne peut pas être touché dans sa galerie.
  const scene = sceneDeTest();
  const ennemi = ennemiDeTest(40);
  ennemi.sousTerre = true;
  scene.ennemis.push(ennemi);
  blesserEnnemi(ennemi, 30, scene);
  assert.equal(scene.nombresDegats.length, 0);
});

test("les tirs et la Mue du dragon font moins mal aux boss, jamais aux autres ennemis", () => {
  // Compare le même coup de 100 sur un boss et sur un ennemi ordinaire.
  const outils = runInNewContext(source + "\n({ blesserEnnemi, partTirBoss, partMueBoss })", { deposerCristal: Object, encaisserCoupBoss: Object });
  const cas = [[{ tir: {} }, null, outils.partTirBoss], [{ direct: true }, { arme: "langue" }, outils.partMueBoss], [{ direct: true }, { arme: "laser" }, 1], [{ direct: true }, null, 1]];
  for (const [impact, ultime, part] of cas) {
    const scene = Object.assign(sceneDeTest(), { ultime });
    const ennemi = ennemiDeTest(1000);
    const boss = Object.assign(ennemiDeTest(1000), { estBoss: true, etat: "combat" });
    scene.ennemis.push(ennemi, boss);
    outils.blesserEnnemi(ennemi, 100, scene, false, impact);
    outils.blesserEnnemi(boss, 100, scene, false, impact);
    assert.equal(ennemi.pv, 900);
    assert.equal(boss.pv, 1000 - 100 * part);
  }
});
