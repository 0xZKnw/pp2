const { test } = require("node:test");
const assert = require("node:assert/strict");
const { lireScripts } = require("./sources.js");
const { runInNewContext } = require("node:vm");

const source = lireScripts("ennemis/opti", "ennemis/bestiaire", "ennemis/vagues", "ennemis/combat");
const jeu = runInNewContext(source + "\n({ preparerCollisions, deplacerCarre, zoneDuTir, loinDuTir, regrouperCristal })");

function carre(x, y, taille = 20) {
  // Reproduit les dimensions utilisées par les collisions du jeu.
  return { x, y, displayWidth: taille, displayHeight: taille };
}

test("La grille retrouve les mêmes contacts que la liste complète pendant un dash", () => {
  // Traverse plusieurs cases négatives et positives, puis revient vers un boss.
  const scene = { joueur: carre(-140, 0), ennemis: [] };
  for (let i = 0; i < 80; i++) scene.ennemis.push(carre(-110 + 25 * i, 0, 18 + i % 4));
  scene.ennemis.push({ ...carre(-300, 0, 180), estBoss: true, solide: true });
  const reference = structuredClone(scene);
  const grille = jeu.preparerCollisions(scene);
  const liste = reference.ennemis.concat(reference.joueur);
  for (const [dx, dy] of [[150, 0], [80, 45], [-80, -45], [-450, 0]]) {
    jeu.deplacerCarre(scene.joueur, dx, dy, grille, true);
    jeu.deplacerCarre(reference.joueur, dx, dy, liste, true);
    assert.deepEqual(scene.joueur, reference.joueur);
    assert.deepEqual(scene.ennemis, reference.ennemis);
  }
  assert.equal(scene.joueur.x, -198);
});

test("Un contact à une fraction de pixel ne relance pas les poussées", () => {
  // Le déplacement termine juste au contact, à un arrondi près.
  const joueur = carre(0, 0);
  const voisin = carre(23 - 1e-12, 0);
  const avant = voisin.x;
  jeu.deplacerCarre(joueur, 1, 0, [voisin], true);
  assert.equal(voisin.x, avant);
});

test("Le tri des tirs garde la limite du trajet, les sauts et les boss", () => {
  // Tire de droite à gauche et teste une cible à la frontière de la zone.
  const limites = jeu.zoneDuTir({ x1: 120, y1: 0, x2: -60, y2: 0 }, 3);
  const cible = { x: -85, y: 88, hauteur: 88, espece: { taille: 20, echelle: 2 } };
  assert.equal(jeu.loinDuTir(cible, limites), false);
  cible.x--;
  assert.equal(jeu.loinDuTir(cible, limites), true);
  cible.estBoss = true;
  assert.equal(jeu.loinDuTir(cible, limites), false);
});

test("Le regroupement conserve les points et ignore les cristaux en mouvement", () => {
  // Un cristal proche de même couleur récupère tout le dépôt.
  const cristaux = [];
  for (let i = 0; i < 80; i++) cristaux.push({ x: i * 100, y: 0, image: "cristal", points: 2 });
  assert.equal(jeu.regrouperCristal(cristaux, 7910, 0, "cristal-jaune", 4), false);
  assert.equal(jeu.regrouperCristal(cristaux, 7910, 0, "cristal", 5), true);
  cristaux[79].attire = true;
  assert.equal(jeu.regrouperCristal(cristaux, 7910, 0, "cristal", 5), false);
  assert.equal(cristaux[79].points, 7);
  // Un ancien dépôt reste accessible, même après de nombreux autres.
  assert.equal(jeu.regrouperCristal(cristaux, 20, 0, "cristal", 5), true);
  assert.equal(cristaux[0].points, 7);
});

test("La grille de la vague 998 suit les déplacements et oublie les morts", () => {
  // Garde la même grille, puis vérifie la dernière case traversée et le retrait.
  const scene = { joueur: carre(0, 0), ennemis: [] };
  for (let i = 0; i < 14895; i++) scene.ennemis.push(carre(300 + i * 48, 0));
  const grille = jeu.preparerCollisions(scene);
  assert.equal(jeu.preparerCollisions(scene), grille);
  const premier = scene.ennemis[0];
  jeu.deplacerCarre(premier, -240, 0, grille);
  assert.equal(grille.autour(60, 0, 5)[0], premier);
  assert.equal(grille.autour(300, 0, 5).includes(premier), false);
  grille.oublier(premier);
  scene.ennemis.shift();
  assert.equal(grille.autour(60, 0, 5).length, 0);
  assert.equal(jeu.preparerCollisions(scene), grille);
});

test("Un survivant lointain avance puis retrouve son dessin même après un changement de vague", () => {
  // Simule huit images sans créer de dessin, puis rapproche la caméra.
  const { creerEnnemiLeger, actualiserHorde } = runInNewContext(source + "\n({ creerEnnemiLeger, actualiserHorde })");
  const rat = creerEnnemiLeger(1200, 0, 16);
  Object.assign(rat, { vitesse: 100, decalage: 0, espece: { image: "rat", echelle: 1.5 } });
  const scene = { joueur: carre(0, 0), ennemis: [rat], cameras: { main: { width: 800, height: 600, zoom: 1 } },
    competences: {}, add: { sprite: () => ({ setScale: Object.prototype.valueOf }) } };
  const grille = jeu.preparerCollisions(scene);
  for (let i = 0; i < 8; i++) actualiserHorde(scene, 16, grille);
  assert.equal(rat.x, 1187.2);
  assert.equal(rat.sprite, undefined);
  scene.joueur.x = 1000;
  scene.grilleHorde = null;
  assert.equal(actualiserHorde(scene, 16, jeu.preparerCollisions(scene))[0], rat);
  assert.ok(rat.sprite);
});

test("Un dessin hors champ est masqué puis réapparaît, même si l’ennemi est figé", () => {
  // Le joueur se déplace pendant l’Arrêt du temps et rejoint un ennemi qui n’était pas à l’écran.
  const { creerEnnemi, animerEnnemis } = runInNewContext(source + "\n({ creerEnnemi, animerEnnemis })");
  const vue = { left: -400, right: 400, top: -300, bottom: 300 };
  const dessin = { texture: { key: "rat" }, frame: { name: 0 }, setPosition: Object, setFrame: Object,
    setScale: Object.prototype.valueOf };
  const scene = { ennemis: [], tempsSurvie: 0, cameras: { main: { worldView: vue } }, add: { sprite: () => dessin } };
  const joueur = { ...carre(0, 0), scene };
  const ennemi = creerEnnemi(scene, { nom: "Rapide", image: "rat", taille: 16, echelle: 1.5, vitesse: 170 }, 1000, 0);
  assert.deepEqual([ennemi.displayWidth, ennemi.actifLeger, ennemi.sprite === dessin], [16, false, true]);
  animerEnnemis(scene.ennemis, joueur, 16);
  assert.equal(dessin.visible, false);
  scene.tempsFige = true;
  vue.right = 1200;
  animerEnnemis(scene.ennemis, joueur, 16);
  assert.equal(dessin.visible, true);
});

test("Une vague intermédiaire garde sa grille et simule tous les ennemis à chaque image", () => {
  // Compare les positions aux collisions sans grille, y compris au passage de la coordonnée zéro.
  const scene = { joueur: carre(-15, 15), ennemis: [] };
  for (let i = 0; i < 120; i++) scene.ennemis.push(carre(i % 12 * 32 - 200, Math.floor(i / 12) * 32 - 150));
  const copie = structuredClone(scene);
  const liste = copie.ennemis.concat(copie.joueur);
  const grille = jeu.preparerCollisions(scene);
  assert.equal(grille.horde, false);
  for (let t = 0; t < 32; t++) {
    assert.equal(jeu.preparerCollisions(scene), grille);
    for (let i = 0; i < scene.ennemis.length; i++) {
      const dx = i % 2 ? 3 : -2;
      jeu.deplacerCarre(scene.ennemis[i], dx, 1, grille);
      jeu.deplacerCarre(copie.ennemis[i], dx, 1, liste);
    }
  }
  assert.deepEqual(scene.ennemis, copie.ennemis);
  scene.ennemis.push(carre(400, 400));
  assert.notEqual(jeu.preparerCollisions(scene), grille);
});

test("Le tri des cibles conserve l’ordre après changement de case", () => {
  // Un tir traversant doit atteindre les mêmes cibles dans le même ordre.
  const scene = { joueur: carre(0, 0), ennemis: [] };
  for (let i = 0; i < 80; i++) {
    scene.ennemis.push({ ...carre(i * 30, 0), espece: { taille: 20, echelle: 1 } });
  }
  const grille = jeu.preparerCollisions(scene);
  scene.ennemis[0].x = 65;
  grille.placer(scene.ennemis[0]);
  const zone = jeu.zoneDuTir({ x1: 30, x2: 70, y1: 0, y2: 0 }, 3);
  assert.deepEqual([...grille.autour(70, 0, 180, zone)], scene.ennemis.slice(0, 3));
});
