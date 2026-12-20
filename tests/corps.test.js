const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { lireScripts } = require("./sources.js");
const { runInNewContext } = require("node:vm");

const Phaser = { Math: {
  Clamp(valeur, minimum, maximum) {
    // Garde la valeur entre les deux bornes comme la fonction de Phaser.
    return Math.max(minimum, Math.min(maximum, valeur));
  },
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

const source = lireScripts("armes/epee", "armes/choregraphie", "armes/double-hache", "armes/lame-chaos", "armes/langue-dragon", "armes/queue-dragon", "armes/pistolet", "joueur/corps", "joueur/lame");
const jeu = runInNewContext(source + `
  ({ trajectoireEpee, positionLame, vueVers, vuesCorps, angleMoulinet, choisirPosture, postureDash, laisserSilhouette, decalageLigne, vitessePivot,
    positionEpaule, placerSecondBras })`, { Phaser });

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

test("le second bras relie l’épaule à la poignée pendant tout le combo", () => {
  // Retrouve la main et l’épaule à partir de l’image choisie, même si le joueur marche à l’opposé de sa cible.
  const planche = readFileSync("assets/images/joueur-second-bras.png");
  assert.deepEqual([planche.readUInt32BE(16), planche.readUInt32BE(20)], [24 * 44, 8 * 44]);
  const bras = {
    setFrame(image) { this.image = image; },
    setPosition(x, y) { this.x = x; this.y = y; },
    setDepth() {},
    setVisible(visible) { this.visible = visible; },
  };
  for (let i = 0; i < 48 * 9; i++) {
    const scene = sceneDeTest();
    scene.bras = { depth: 2.1 };
    scene.secondBras = bras;
    scene.coupCombo = i % 3;
    scene.sensCoup = i % 2 === 0 ? 1 : -1;
    scene.visee = scene.faceCorps = Math.floor(i / 6) * Math.PI / 4;
    // Neuf déplacements : l’arrêt et les huit directions de marche.
    const pas = Math.floor(i / 48);
    scene.joueur.marcheX = pas % 3 - 1;
    scene.joueur.marcheY = Math.floor(pas / 3) - 1;
    for (scene.tempsCoup = 0; scene.tempsCoup < 500; scene.tempsCoup += 10) {
      const posture = jeu.choisirPosture(scene, 0);
      const poignee = jeu.positionLame(scene, posture);
      scene.epee = { x: poignee.x, y: poignee.y, scaleX: 2 };
      jeu.placerSecondBras(scene, posture);
      assert.ok(Number.isInteger(bras.image) && bras.image >= 0 && bras.image < 192);

      // La ligne de la planche donne la longueur du bras et la colonne donne son angle.
      const longueur = 2 * (3 + 2 * Math.floor(bras.image / 24));
      const angle = (bras.image % 24) * Math.PI / 12;
      const mainX = bras.x + longueur * Math.cos(angle);
      const mainY = bras.y + longueur * Math.sin(angle);
      assert.ok(Math.abs(mainX - (poignee.x - 15 * Math.cos(posture.angleLame))) < 1e-9);
      assert.ok(Math.abs(mainY - (poignee.y - 15 * Math.sin(posture.angleLame))) < 1e-9);
      const epaule = jeu.positionEpaule(scene, posture, jeu.vuesCorps[posture.vue].second);
      assert.ok(Math.hypot(bras.x - epaule.x, bras.y - epaule.y) < 8);
      assert.equal(bras.visible, true);
    }
    // La planche de dash contient déjà ce bras.
    scene.joueur.enDash = true;
    jeu.placerSecondBras(scene, jeu.choisirPosture(scene, 0));
    assert.equal(bras.visible, false);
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

test("le dash tourne le corps vers le déplacement sans changer le coup d’épée", () => {
  // Dashe vers la gauche et vers le haut pendant que la lame frappe un ennemi à droite.
  const scene = sceneDeTest();
  scene.tempsCoup = 250;
  scene.joueur.texture.key = "joueur-dash-sans-bras";
  for (const [x, y, vue, retourne] of [[-1, 0, "cote", true], [0, -1, "haut", false], [1, 1, "bas-cote", false]]) {
    scene.joueur.marcheX = x;
    scene.joueur.marcheY = y;
    const coup = jeu.choisirPosture(scene, 0);
    const dash = jeu.postureDash(scene.joueur, coup);
    scene.joueur.enDash = true;
    const positions = jeu.trajectoireEpee(scene, 240, 250);
    assert.deepEqual(positions.at(-1), jeu.positionLame(scene, dash));
    assert.deepEqual(jeu.choisirPosture(scene, 0), dash);
    scene.joueur.enDash = false;
    assert.deepEqual([dash.vue, dash.retourne], [vue, retourne]);
    assert.deepEqual([dash.planche, dash.image], ["joueur-dash-sans-bras", 3]);
    assert.deepEqual([dash.angleBras, dash.angleLame], [coup.angleBras, coup.angleLame]);
    assert.deepEqual([dash.teteX, dash.teteY, dash.elanX, dash.elanY], [0, 0, 0, 0]);
  }
});

test("le dash laisse une silhouette tous les 30 pixels environ puis les efface", () => {
  // Avance de 120 pixels, attend la fin des effets puis dashe à nouveau au même endroit.
  const silhouettes = [];
  const effets = [];
  const scene = {
    joueur: { x: 0, y: 0 },
    add: {
      image(x, y, planche, image) {
        // Retient la position et l’image, et accepte les réglages d’affichage enchaînés.
        const silhouette = { x, y, planche, image, active: true };
        for (const reglage of ["setScale", "setFlipX", "setAlpha", "setDepth"]) {
          silhouette[reglage] = () => silhouette;
        }
        silhouette.destroy = () => { silhouette.active = false; };
        silhouettes.push(silhouette);
        return silhouette;
      },
    },
    tweens: { add: effet => effets.push(effet) },
  };
  const posture = { vue: "cote", retourne: false, planche: "joueur-dash-sans-bras", image: 3 };
  for (let i = 0; i <= 15; i++) {
    // Un arrondi juste sous 8 pixels ne doit pas sauter une silhouette.
    scene.joueur.x = i * 7.9999;
    jeu.laisserSilhouette(scene, posture);
  }
  assert.deepEqual(silhouettes.map(image => Math.round(image.x)), [0, 32, 64, 96]);
  // Le profil est la troisième ligne de 16 images : 2 × 16 + 3.
  assert.ok(silhouettes.every(image => image.image === 35));
  for (const effet of effets) effet.onComplete();
  assert.ok(silhouettes.every(image => !image.active));
  scene.joueur.x = 96;
  jeu.laisserSilhouette(scene, posture);
  assert.equal(silhouettes.length, 5);
});

test("le joueur range sa lame, court les bras libres, puis dégaine pour reprendre le combat", () => {
  // Suit une poursuite du Sphinx sans navigateur, jusqu’à la reprise.
  const { avancerRepos, choisirPosture, caseDuCorps, pointRegarde } = runInNewContext(
    lireScripts("armes/epee", "armes/choregraphie", "armes/double-hache", "armes/lame-chaos", "armes/langue-dragon", "armes/queue-dragon", "armes/pistolet", "joueur/corps", "joueur/lame", "joueur/repos") + "\n({ avancerRepos, choisirPosture, caseDuCorps, pointRegarde })", { Phaser });
  const scene = { ...sceneDeTest(), garde: 0, tempsSurvie: 0, boss: { etat: "poursuite", x: 0, y: -500 } };
  scene.joueur.marcheY = 1;
  for (let i = 0; i < 40; i++) avancerRepos(scene, 16);
  assert.equal(scene.garde, 1);
  assert.ok(Math.abs(scene.visee - Math.PI / 2) < 0.01);
  assert.equal(scene.joueur.court, true);
  const course = choisirPosture(scene, 16);
  assert.equal(course.planche, "joueur-course");
  assert.equal(course.vue, "bas");

  // À l’arrêt pendant une scène, il se tourne vers le boss. L’attente n’a qu’une ligne d’images.
  scene.joueur.marcheY = 0;
  scene.boss = { etat: "vaincu", x: 500, y: 0 };
  for (let i = 0; i < 40; i++) {
    avancerRepos(scene, 16);
    choisirPosture(scene, 16);
  }
  const attente = choisirPosture(scene, 16);
  assert.equal(attente.planche, "joueur-attente");
  assert.ok(caseDuCorps(attente) < 16);

  // Il suit ce qui bouge, même si le dessin du boss n’a pas de point d’appui.
  const regarde = (boss) => ({ ...pointRegarde(boss) });
  const sprite = { visible: true, x: 10, y: -300 };
  assert.deepEqual(regarde({ x: 10, y: 0, sprite }), { x: 10, y: -300 });
  assert.deepEqual(regarde({ x: 10, y: 0, sprite: { ...sprite, displayHeight: 200, originY: 1 } }), { x: 10, y: -400 });
  assert.deepEqual(regarde({ x: 10, y: 0, sprite, pointAction: { x: -50, y: 60 } }), { x: -50, y: 60 });

  scene.boss = { etat: "execution", cinematique: true, x: 500, y: 0 };
  for (let i = 0; i < 10; i++) avancerRepos(scene, 16);
  assert.equal(scene.garde, 0);
});
