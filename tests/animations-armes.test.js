const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");

const fichiers = ["gacha", "armes/pistolet", "armes/mitraillette", "armes/rpg", "armes/progression",
  "armes/animations", "armes/projectile"];
let source = "";
for (const fichier of fichiers) source += readFileSync("js/" + fichier + ".js", "utf8") + "\n";
const jeu = runInNewContext(source + "({ catalogueArmes, gesteMelee, noterImpact, animerImpacts })");

test("chaque mêlée secondaire atteint l’axe à 120 ms et disparaît à 240 ms", () => {
  // Contrôle chaque milliseconde des sept gestes, sans imposer leur forme entre les bornes.
  const gestes = new Set();
  for (const arme of jeu.catalogueArmes) {
    if (arme.balle || arme.id === "epee") continue;
    const poses = [];
    for (let age = 0; age <= 240; age++) {
      const pose = jeu.gesteMelee(arme.id, age);
      assert.ok(Math.abs(pose.angle) <= Math.PI / 2);
      assert.ok(pose.allonge > 0 && pose.allonge <= 1);
      assert.ok(pose.alpha >= 0 && pose.alpha <= 1);
      if (age === 0 || age === 240) assert.equal(pose.alpha, 0);
      if (age === 120) {
        assert.ok(pose.angle === 0);
        assert.equal(pose.allonge, 1);
        assert.equal(pose.alpha, 1);
      }
      poses.push(pose.angle);
    }
    gestes.add(JSON.stringify(poses));
  }
  assert.equal(gestes.size, 7);
});

test("l’animation ne répète pas la frappe quand la cible disparaît", () => {
  // Simule deux passages à mi-course et une fin de geste sans cible pour chaque arme.
  const scene = { coups: [], cible: 0 };
  const animer = runInNewContext(source + `
    function directionEnnemiProche(scene) {
      // Vise la droite tant que la cible existe.
      return scene.cible;
    }
    function toucherEnnemis(scene, debut, fin) {
      // Retient les bornes réellement envoyées au calcul des dégâts.
      scene.coups.push(debut, fin);
    }
    animerFrappe = function () {
      // Le rendu est contrôlé avec Phaser dans le parcours Chrome.
    };
    animerArmes`);
  for (const arme of jeu.catalogueArmes) {
    if (arme.balle || arme.id === "epee") continue;
    const objet = { arme, attente: 0 };
    scene.armesActives = [objet];
    scene.coups = [];
    scene.cible = 0;
    animer(scene, 119);
    assert.deepEqual(scene.coups, []);
    animer(scene, 1);
    assert.deepEqual(scene.coups, [-.9, .9]);
    animer(scene, arme.delai - 120);
    assert.equal(objet.sens, -1);
    animer(scene, 133);
    scene.cible = undefined;
    animer(scene, 110);
    animer(scene, 1000);
    assert.deepEqual(scene.coups, [-.9, .9, -.9, .9]);
    assert.ok(objet.age > 240);
  }
});

test("les impacts restent bornés et disparaissent après la dernière image", () => {
  // Vérifie la durée de vie de l’effet le plus long, même en cas de foule.
  const scene = { impacts: [], etincelles: {
    lineStyle() {}, strokeCircle() {}, fillTriangle() {}, fillStyle() {},
  } };
  for (let i = 0; i < 180; i++) jeu.noterImpact(scene, { x: i, y: 0 }, 0, "marteau");
  assert.equal(scene.impacts.length, 32);
  assert.equal(scene.impacts[0].x, 148);
  jeu.animerImpacts(scene, 325);
  jeu.animerImpacts(scene, 1);
  assert.equal(scene.impacts.length, 0);
});

test("le sillage d’Excalibur reste visible à chaque inversion et suit les deux lames", () => {
  // Contrôle le dessin à l’instant exact où le compteur de tour repasse à zéro.
  const dessiner = runInNewContext(source + readFileSync("js/epee.js", "utf8") + "\ndessinerTrace");
  for (const sens of [-1, 1]) {
    const arcs = [];
    const scene = {
      joueur: { x: 0, y: 0 }, epee: { rotation: Math.PI }, lameJumelle: {},
      competences: { Excalibur: 1 }, tempsCoup: 0, ageExcalibur: 500, sensCoup: sens, visee: 0,
      trace: {
        fillStyle(couleur, alpha) {
          // Ne compte que les bandes visibles.
          this.alpha = alpha;
        },
        fillTriangle() {},
        fillPoints(points) {
          // Le début et la fin doivent décrire un véritable arc.
          if (this.alpha > 0 && Math.abs(points[0].y) > 10) arcs.push(points[0].y);
        },
      },
    };
    dessiner(scene, -Math.PI, 0);
    assert.ok(arcs.some(y => y > 0) && arcs.some(y => y < 0));
  }
});

test("le dragon se déploie derrière la tête sans décaler le point d’impact", () => {
  // Contrôle le départ et le vol dans huit directions, y compris les diagonales.
  const sillage = runInNewContext(source + "\nsillageRoquette");
  for (let i = 0; i < 8; i++) {
    const direction = i * Math.PI / 4;
    const dx = Math.cos(direction);
    const dy = Math.sin(direction);
    const tir = {
      direction, x: -40, y: 121, rayon: 5,
      setAlpha(valeur) {
        // Enregistre la visibilité envoyée à Phaser.
        this.alpha = valeur;
      },
      setScale(valeur) {
        // Mesure la taille à chaque étape du vol.
        this.taille = valeur;
      },
    };
    let bandes = 0;
    const trace = {
      fillRect() {}, fillStyle() {},
      fillPoints(points) {
        // La projection sur le sens de vol doit rester derrière le point de contact.
        bandes++;
        for (const point of points) {
          assert.ok((point.x + 40) * dx + (point.y - 121) * dy < 0);
        }
      },
    };
    for (const distance of [0, 28, 29, 68, 78, 79, 162, 183, 600]) {
      bandes = 0;
      sillage(trace, tir, distance);
      assert.equal(tir.alpha === 0, distance <= 28);
      assert.equal(tir.alpha === 1, distance >= 68);
      assert.equal(bandes > 0, distance > 78);
      if (distance >= 162) assert.equal(tir.taille, 1);
      assert.deepEqual([tir.x, tir.y, tir.rayon], [-40, 121, 5]);
    }
  }
});
