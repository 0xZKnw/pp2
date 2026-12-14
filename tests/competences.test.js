const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");

const source = readFileSync("js/competences.js", "utf8");
const tirer = runInNewContext(source + "\ntirerCompetences");

function hasardFixe(valeur) {
  // Remplace le hasard par une valeur connue pour reproduire le tirage.
  return function () {
    // Renvoie la même valeur à chaque appel du jeu.
    return valeur;
  };
}

test("deux choix liés à l’arme et un choix universel, sans doublon", () => {
  // Vérifie les deux extrêmes du tirage pour chaque arme.
  for (const [arme, premier, dernier] of [
    ["epee", "Tranchant", "Excalibur"],
    ["pistolet", "Puissance", "Singularité"],
    ["minigun", "Frénésie", "Infinité"],
  ]) {
    for (const valeur of [0, 0.99999]) {
      const choix = tirer(arme, [], hasardFixe(valeur));
      assert.equal(choix.length, 3);
      const noms = new Set();
      for (const competence of choix) {
        noms.add(competence.nom);
      }
      assert.equal(noms.size, 3);
      assert.equal(choix[0].nom, valeur === 0 ? premier : dernier);
      assert.equal(choix[1].effet, arme);
      assert.equal(choix[2].nom, valeur === 0 ? "Sprint" : "Dash prolongé");
    }
  }
});

test("répartition du premier choix sur 1000 tirages régulièrement espacés", () => {
  // Compare le nombre de tirages de chaque rareté à son poids.
  const compte = {};
  for (let i = 0; i < 1000; i++) {
    const [choix] = tirer(undefined, [], hasardFixe(i / 1000));
    const nom = choix.rarete.nom;
    compte[nom] = (compte[nom] || 0) + 1;
  }
  assert.deepEqual(compte, {
    Commune: 450, "Peu commune": 280, Rare: 150, Épique: 80, Légendaire: 35, Mythique: 5,
  });
});

test("sans arme reconnue, les compétences acquises sortent du tirage", () => {
  // Épuise les choix universels et vérifie que le dernier tirage est vide.
  const acquises = [];
  for (let i = 0; i <= 6; i++) {
    const choix = tirer("inconnue", acquises, hasardFixe(0));
    assert.equal(choix.length, Math.min(3, 6 - i));
    for (const competence of choix) {
      assert.equal(acquises.includes(competence.nom), false);
    }
    if (choix.length > 0) {
      acquises.push(choix[0].nom);
    }
  }
});

test("Bénédiction double le poids des deux raretés les plus élevées", () => {
  // Vérifie les poids avec et sans bonus sur les trois derniers rangs.
  const normal = tirer("epee", [], hasardFixe(0.99999));
  const bonus = tirer("epee", ["Bénédiction"], hasardFixe(0.99999));
  assert.equal(normal[0].poids, 0.5);
  assert.equal(normal[1].poids, 3.5);
  assert.equal(bonus[0].poids, 1);
  assert.equal(bonus[1].poids, 7);
  const suivants = tirer("epee", ["Bénédiction", "Excalibur", "Danse des lames"], hasardFixe(0.99999));
  assert.equal(suivants[0].poids, 8);
});

function creerScene() {
  // Prépare une partie sans navigateur pour tester les déplacements.
  const sourceJeu = readFileSync("js/jeu.js", "utf8");
  const scene = {
    joueur: { x: 100, y: 100, displayWidth: 24 },
    grille: {},
    competences: ["Sprint"],
    touches: {},
    rechargeDash: 4000,
    prochainDash: 0,
    dashRestant: 0,
  };
  for (const touche of ["Z", "Q", "S", "D", "UP", "LEFT", "DOWN", "RIGHT", "SHIFT"]) {
    scene.touches[touche] = { isDown: false };
  }

  function touchePressee(touche) {
    // Simule une nouvelle pression de Maj pour cette image.
    return touche.isDown;
  }

  function enregistrerRecharge(bulle, progression) {
    // Retient la progression transmise au dessin de l’anneau.
    scene.progression = progression;
  }

  const contexte = {
    window: {},
    document: { querySelector: Object },
    Phaser: { Input: { Keyboard: { JustDown: touchePressee } } },
    enregistrerRecharge,
  };
  scene.update = runInNewContext(sourceJeu + "\ndessinerRecharge = enregistrerRecharge; update", contexte);
  return scene;
}

test("Sprint conserve la distance du dash et sa recharge de quatre secondes", () => {
  // Vérifie la direction conservée et les deux côtés du délai de recharge.
  const scene = creerScene();
  scene.touches.D.isDown = true;
  scene.touches.SHIFT.isDown = true;
  scene.update(100, 50);
  assert.equal(scene.joueur.x, 150);
  scene.touches.D.isDown = false;
  scene.touches.SHIFT.isDown = false;
  scene.update(170, 70);
  assert.equal(scene.joueur.x, 220);
  scene.update(2100, 16);
  assert.equal(scene.progression, 0.5);
  scene.touches.D.isDown = true;
  scene.touches.SHIFT.isDown = true;
  scene.update(4099, 100);
  assert.equal(scene.joueur.x, 247.6);
  assert.equal(scene.prochainDash, 4100);
  scene.touches.SHIFT.isDown = false;
  scene.update(4099, 0);
  scene.touches.SHIFT.isDown = true;
  scene.update(4100, 120);
  assert.equal(scene.joueur.x, 367.6);
});

test("la carte continue dans les quatre directions au-delà de l’ancien écran", () => {
  // Traverse chaque ancienne limite et vérifie que la grille reste près du joueur.
  for (const [touche, x, y] of [["Q", -1100, 100], ["D", 1300, 100], ["Z", 100, -1100], ["S", 100, 1300]]) {
    const scene = creerScene();
    scene.competences = [];
    scene.touches[touche].isDown = true;
    for (let i = 0; i < 50; i++) {
      scene.update(i * 100, 100);
    }
    assert.equal(scene.joueur.x, x);
    assert.equal(scene.joueur.y, y);
    assert.equal(scene.grille.x, Math.floor(x / 64) * 64);
    assert.equal(scene.grille.y, Math.floor(y / 64) * 64);
  }
});

test("les deux bonus du dash fonctionnent seuls et ensemble", () => {
  // Vérifie la distance en diagonale et la date du prochain dash.
  for (const [bonus, distance, delai] of [
    [[], 120, 4000],
    [["Recharge rapide"], 120, 3000],
    [["Dash prolongé"], 180, 4000],
    [["Recharge rapide", "Dash prolongé"], 180, 3000],
  ]) {
    const scene = creerScene();
    scene.competences = bonus;
    scene.touches.Q.isDown = true;
    scene.touches.Z.isDown = true;
    scene.touches.SHIFT.isDown = true;
    scene.update(500, 200);
    const trajet = Math.hypot(scene.joueur.x - 100, scene.joueur.y - 100);
    assert.ok(Math.abs(trajet - distance) < 0.000001);
    assert.equal(scene.prochainDash, 500 + delai);
  }
});
