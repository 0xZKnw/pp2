const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");

const Phaser = { Math: {
  Wrap(valeur, minimum, maximum) {
    // Ramène la valeur dans l’intervalle comme la fonction de Phaser.
    const largeur = maximum - minimum;
    return minimum + (((valeur - minimum) % largeur) + largeur) % largeur;
  },
  Angle: {
    RotateTo(depart, arrivee, pas) {
      // Tourne par le chemin le plus court sans dépasser le pas demandé.
      const ecart = Math.atan2(Math.sin(arrivee - depart), Math.cos(arrivee - depart));
      return depart + Math.max(-pas, Math.min(pas, ecart));
    },
  },
} };

const source = ["epee", "corps", "lame"].map(nom => readFileSync("js/" + nom + ".js", "utf8")).join("\n");
const jeu = runInNewContext(source + `
  ({ vueVers, vuesCorps, angleMoulinet, choisirPosture, decalageLigne, vitessePivot })`, { Phaser });

function sceneDeTest() {
  // Prépare un joueur à l’arrêt face à un ennemi placé à sa droite.
  return {
    tempsCoup: 0, sensCoup: 1, coupCombo: 0, visee: 0, faceCorps: 0, competences: {},
    joueur: {
      x: 0, y: 0, marcheX: 0, marcheY: 0,
      texture: { key: "joueur-marche-sans-bras" }, anims: { currentFrame: { index: 4 } },
    },
  };
}

test("le corps dispose d’une vue et d’une épaule dans les huit directions", () => {
  // Vérifie aussi que seules les directions de gauche retournent le dessin.
  const attendues = ["cote", "bas-cote", "bas", "bas-cote", "cote", "haut-cote", "haut", "haut-cote"];
  for (let i = -8; i < 16; i++) {
    const { vue, retourne } = jeu.vueVers(i * Math.PI / 4);
    const direction = (i + 8) % 8;
    assert.equal(vue, attendues[direction]);
    assert.equal(retourne, direction >= 3 && direction <= 5);
    assert.ok(jeu.vuesCorps[vue]);
  }
});

test("le tour du troisième coup est complet et rejoint la frappe sans saut", () => {
  // Vérifie chaque milliseconde dans les deux sens, et l’absence de tour ailleurs.
  for (const sensCoup of [-1, 1]) {
    const scene = { coupCombo: 2, sensCoup, tempsCoup: 0, competences: {} };
    assert.equal(jeu.angleMoulinet(scene), -sensCoup * 2 * Math.PI);
    for (let temps = 1; temps <= 500; temps++) {
      const avant = jeu.angleMoulinet(scene);
      scene.tempsCoup = temps;
      const variation = (jeu.angleMoulinet(scene) - avant) * sensCoup;
      assert.ok(variation >= 0 && variation < 0.07);
      if (temps >= 240) assert.equal(jeu.angleMoulinet(scene), 0);
    }
  }
  assert.equal(jeu.angleMoulinet({ coupCombo: 1, sensCoup: 1, tempsCoup: 0 }), 0);
  assert.equal(jeu.angleMoulinet({ coupCombo: 2, sensCoup: 1, tempsCoup: 0, competences: { Excalibur: 1 } }), 0);
});

test("le corps s’étire, se jette vers la cible puis se baisse avec la lame", () => {
  // Contrôle le début, le milieu et la fin d’un coup qui descend vers la droite.
  const scene = sceneDeTest();
  const debut = jeu.choisirPosture(scene, 0);
  scene.tempsCoup = 250;
  const milieu = jeu.choisirPosture(scene, 0);
  scene.tempsCoup = 499;
  const fin = jeu.choisirPosture(scene, 0);
  assert.ok(debut.teteY < 0 && fin.teteY > 0);
  assert.ok(milieu.teteX > 0 && milieu.elanX > 0);
  assert.ok(debut.elanX === 0 && fin.elanX === 0);
  assert.deepEqual([debut.vue, milieu.vue, fin.vue], ["haut-cote", "cote", "bas-cote"]);
  assert.equal(jeu.decalageLigne(milieu, 0), milieu.teteX);
  assert.ok(jeu.decalageLigne(milieu, 47) === 0);
  scene.coupCombo = 2;
  scene.tempsCoup = 250;
  const final = jeu.choisirPosture(scene, 0);
  assert.ok(final.elanX > milieu.elanX && final.teteX > milieu.teteX);
});

test("les jambes alternent à l’arrêt et gardent le rythme des pas en marche", () => {
  // Compare les images choisies au milieu des coups.
  const scene = sceneDeTest();
  scene.tempsCoup = 250;
  const droite = jeu.choisirPosture(scene, 0);
  scene.sensCoup = -1;
  const gauche = jeu.choisirPosture(scene, 0);
  assert.equal(gauche.image - droite.image, 8);
  scene.joueur.marcheY = 1;
  const marche = jeu.choisirPosture(scene, 0);
  assert.equal(marche.image, 3);
  assert.equal(marche.vue, "bas");
  assert.equal(marche.planche, "joueur-course-sans-bras");
  scene.tempsCoup = 0;
  assert.equal(jeu.choisirPosture(scene, 0).planche, "joueur-marche-sans-bras");
});

test("toutes les poses existent dans les planches", () => {
  // Parcourt les trois coups, les deux sens et les huit directions de visée, avec et sans Excalibur.
  for (const Excalibur of [0, 1]) {
    for (let i = 0; i < 48; i++) {
      const scene = sceneDeTest();
      scene.competences.Excalibur = Excalibur;
      scene.coupCombo = i % 3;
      scene.sensCoup = i % 2 === 0 ? 1 : -1;
      scene.visee = scene.faceCorps = Math.floor(i / 6) * Math.PI / 4;
      for (scene.tempsCoup = 0; scene.tempsCoup <= 500; scene.tempsCoup += 5) {
        const posture = jeu.choisirPosture(scene, 0);
        assert.ok(Number.isInteger(posture.image) && posture.image >= 0 && posture.image < 16);
        assert.ok(jeu.vuesCorps[posture.vue]);
        assert.ok(Math.abs(posture.teteX) <= 6 && posture.teteY >= -2 && posture.teteY <= 6);
      }
    }
  }
});

test("le corps pivote sans à-coups quand la cible change à chaque image", () => {
  // Alterne deux ennemis opposés, puis garde le second jusqu’à la fin du demi-tour.
  const scene = sceneDeTest();
  for (let i = 0; i < 100; i++) {
    const avant = scene.faceCorps;
    scene.visee = i % 2 === 0 ? 3 : 0;
    const posture = jeu.choisirPosture(scene, 16);
    assert.ok(Math.abs(scene.faceCorps - avant) <= jeu.vitessePivot * 16 + 1e-12);
    assert.equal(posture.angleLame, scene.visee - Math.PI / 2);
  }
  scene.visee = 3;
  for (let temps = 0; temps < 270; temps += 10) jeu.choisirPosture(scene, 10);
  assert.equal(scene.faceCorps, 3);
});
