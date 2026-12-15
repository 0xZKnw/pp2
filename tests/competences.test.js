const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");

const source = readFileSync("js/gacha.js", "utf8") + "\n" + readFileSync("js/competences.js", "utf8");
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
      const choix = tirer(arme, {}, hasardFixe(valeur));
      assert.equal(choix.length, 3);
      const noms = new Set();
      for (const competence of choix) {
        noms.add(competence.nom);
      }
      assert.equal(noms.size, 3);
      assert.equal(choix[0].nom, valeur === 0 ? premier : dernier);
      if (arme === "epee") {
        assert.equal(choix[1].nom, valeur === 0 ? "Agilité" : "Lames fantômes");
      } else {
        assert.equal(choix[1].effet, arme);
      }
      assert.equal(choix[2].nom, valeur === 0 ? "Sprint" : "Dash prolongé");
    }
  }
});

test("répartition du premier choix sur 720 tirages régulièrement espacés", () => {
  // Compare le nombre de tirages de chaque rareté à son poids.
  const compte = {};
  for (let i = 0; i < 720; i++) {
    const [choix] = tirer(undefined, {}, hasardFixe(i / 720));
    const nom = choix.rarete.nom;
    compte[nom] = (compte[nom] || 0) + 1;
  }
  // Poids = rareté × catégorie (Sprint 45 × 2,5 ; Dash prolongé passif 0,5 × 2), d'où cette répartition.
  assert.deepEqual(compte, {
    Commune: 466, Rare: 155, Épique: 66, Légendaire: 29, Mythique: 4,
  });
});

test("les cinq compétences restent proposées jusqu’au niveau 3 sans doublons", () => {
  // Parcourt les 1 024 combinaisons de niveaux avec deux valeurs de tirage.
  const noms = ["Sprint", "Pas croisé", "Recharge rapide", "Bénédiction", "Dash prolongé"];
  for (let cas = 0; cas < 1024; cas++) {
    let code = cas;
    const niveaux = {};
    let disponibles = 0;
    for (const nom of noms) {
      niveaux[nom] = code % 4;
      code = Math.floor(code / 4);
      if (niveaux[nom] < 3) {
        disponibles++;
      }
    }
    for (const valeur of [0, 0.99999]) {
      const choix = tirer("inconnue", niveaux, hasardFixe(valeur));
      assert.equal(choix.length, Math.min(3, disponibles));
      const vus = new Set();
      for (const bonus of choix) {
        assert.ok(noms.includes(bonus.nom));
        assert.equal(bonus.niveau, niveaux[bonus.nom] + 1);
        assert.ok(bonus.niveau <= 3);
        assert.ok(bonus.effet);
        assert.ok(!vus.has(bonus.nom));
        vus.add(bonus.nom);
      }
    }
  }
});

test("Bénédiction double le poids des deux raretés les plus élevées", () => {
  // Vérifie les poids avec et sans bonus des compétences d’épée.
  const normal = tirer("epee", {}, hasardFixe(0.99999));
  const bonus = tirer("epee", { Bénédiction: 1 }, hasardFixe(0.99999));
  // Excalibur : mythique 0,5 × catégorie d'arme 4 = 2 ; Bénédiction niveau 1 double ce poids.
  assert.equal(normal[0].poids, 2);
  assert.equal(normal[1].poids, 2);
  assert.equal(bonus[0].poids, 4);
  assert.equal(bonus[1].poids, 4);
  const suivants = tirer("epee", { Bénédiction: 1, Excalibur: 1, "Lames fantômes": 1 }, hasardFixe(0.99999));
  assert.equal(suivants[0].poids, 28);
});

function creerScene() {
  // Prépare une partie sans navigateur pour tester les déplacements.
  const sourceJeu = source + "\n" + readFileSync("js/ennemis.js", "utf8") + "\n" + readFileSync("js/jeu.js", "utf8");
  const scene = {
    joueur: { x: 100, y: 100, displayWidth: 24, displayHeight: 24 },
    prairie: { width: 960, height: 540 },
    ennemis: [],
    competences: { Sprint: 1 },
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
  // Traverse chaque ancienne limite et vérifie que la prairie reste alignée sur la carte.
  for (const [touche, x, y] of [["Q", -1100, 100], ["D", 1300, 100], ["Z", 100, -1100], ["S", 100, 1300]]) {
    const scene = creerScene();
    scene.competences = {};
    scene.touches[touche].isDown = true;
    for (let i = 0; i < 50; i++) {
      scene.update(i * 100, 100);
    }
    assert.equal(scene.joueur.x, x);
    assert.equal(scene.joueur.y, y);
    assert.equal(scene.prairie.tilePositionX, x - 480);
    assert.equal(scene.prairie.tilePositionY, y - 270);
  }
});

test("la prairie reste alignée quand on franchit un raccord ou change de fenêtre", () => {
  // Contrôle le décalage sur plusieurs répétitions de la texture, y compris à gauche du départ.
  const scene = creerScene();
  for (const taille of [360, 961, 2560]) {
    scene.prairie.width = taille;
    for (const x of [-4097, -2048, -1, 0, 2047, 2048, 4097]) {
      scene.joueur.x = x;
      scene.update(0, 16);
      const centre = scene.prairie.tilePositionX + taille / 2;
      assert.ok(Math.abs(centre - x) <= 0.5);
    }
  }
});

test("les deux bonus du dash fonctionnent seuls et ensemble", () => {
  // Vérifie la distance en diagonale et la date du prochain dash.
  for (const [bonus, distance, delai] of [
    [{}, 120, 4000],
    [{ "Recharge rapide": 2, "Dash prolongé": 2 }, 240, 2500],
    [{ "Recharge rapide": 3, "Dash prolongé": 3 }, 300, 2000],
    [{ "Recharge rapide": 1 }, 120, 3000],
    [{ "Dash prolongé": 1 }, 180, 4000],
    [{ "Recharge rapide": 1, "Dash prolongé": 1 }, 180, 3000],
  ]) {
    const scene = creerScene();
    scene.competences = bonus;
    scene.touches.Q.isDown = true;
    scene.touches.Z.isDown = true;
    scene.touches.SHIFT.isDown = true;
    scene.update(500, 300);
    const trajet = Math.hypot(scene.joueur.x - 100, scene.joueur.y - 100);
    assert.ok(Math.abs(trajet - distance) < 0.000001);
    assert.equal(scene.prochainDash, 500 + delai);
  }
});

test("une file d’ennemis repousse doucement le joueur sans se superposer", () => {
  // Un ennemi au contact fait reculer le joueur de 1,8 pixel en un dixième de seconde.
  const scene = creerScene();
  scene.ennemis = [
    { x: 124, y: 100, displayWidth: 20, displayHeight: 20 },
    { x: 150, y: 100, displayWidth: 20, displayHeight: 20 },
  ];
  scene.update(100, 100);
  assert.equal(scene.joueur.x, 98.2);
  assert.equal(scene.ennemis[0].x, 124);
  assert.equal(scene.ennemis[1].x, 146);
});

test("le dash pousse l’ennemi devant le joueur dans les quatre directions", () => {
  // Vérifie la largeur et la hauteur du personnage avec un dash en une seule image.
  for (const [touche, x, y] of [["D", 1, 0], ["Q", -1, 0], ["Z", 0, -1], ["S", 0, 1]]) {
    for (const [largeur, hauteur] of [[64, 96], [24, 24]]) {
      const scene = creerScene();
      scene.joueur.displayWidth = largeur;
      scene.joueur.displayHeight = hauteur;
      scene.competences = { "Dash prolongé": 1 };
      scene.touches[touche].isDown = true;
      scene.touches.SHIFT.isDown = true;
      scene.ennemis.push({ x: 100 + x * 90, y: 100 + y * 90, displayWidth: 20, displayHeight: 20 });
      scene.update(180, 180);
      const ecart = (x === 0 ? hauteur : largeur) / 2 + 12;
      assert.equal(scene.joueur.x, 100 + x * 180);
      assert.equal(scene.joueur.y, 100 + y * 180);
      assert.equal(scene.ennemis[0].x, scene.joueur.x + x * ecart);
      assert.equal(scene.ennemis[0].y, scene.joueur.y + y * ecart);
    }
  }
});

test("un groupe de vingt ennemis reste séparé pendant la poursuite", () => {
  // Sur main, prolonge la poursuite avec des durées d’image variables et des dashs.
  const complet = process.env.CIBLE === "main";
  const durees = [8, 16, 33, 50, 100];
  const nombreImages = complet ? 18000 : 600;
  let temps = 0;
  const scene = creerScene();
  for (let i = 0; i < 20; i++) {
    const angle = i * Math.PI / 10;
    scene.ennemis.push({
      x: 100 + Math.cos(angle) * 220,
      y: 100 + Math.sin(angle) * 220,
      displayWidth: 20, displayHeight: 20,
    });
  }
  const groupe = scene.ennemis.concat(scene.joueur);
  for (let image = 0; image < nombreImages; image++) {
    const phase = image % 600;
    scene.touches.Q.isDown = phase >= 200 && phase < 400;
    scene.touches.S.isDown = phase >= 300;
    scene.touches.SHIFT.isDown = complet && image % 127 === 0;
    const delta = complet ? durees[image % durees.length] : 16;
    scene.update(temps, delta);
    temps += delta;
    for (let i = 0; i < groupe.length; i++) {
      for (let j = 0; j < i; j++) {
        const a = groupe[i];
        const b = groupe[j];
        const ecart = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
        const minimum = (a.displayWidth + b.displayWidth) / 2 + 2;
        assert.ok(ecart >= minimum - 0.000001, "Contact incorrect à l’image " + image);
      }
    }
  }
});

test("la marche pousse toute une file, dans les deux ordres de parcours", () => {
  // Essaie chaque longueur de file possible à gauche et à droite du joueur.
  for (const sens of [-1, 1]) {
    for (let nombre = 1; nombre <= 20; nombre++) {
      for (const inverse of [false, true]) {
        const scene = creerScene();
        scene.competences = {};
        scene.touches.D.isDown = sens === 1;
        scene.touches.Q.isDown = sens === -1;
        for (let i = 0; i < nombre; i++) {
          scene.ennemis.push({ x: 100 + sens * (24 + i * 22), y: 100, displayWidth: 20, displayHeight: 20 });
        }
        if (inverse) {
          scene.ennemis.reverse();
        }
        scene.update(100, 100);
        assert.equal(scene.joueur.x, 100 + sens * 24);
        if (inverse) {
          scene.ennemis.reverse();
        }
        for (let i = 0; i < nombre; i++) {
          assert.equal(scene.ennemis[i].x, scene.joueur.x + sens * (24 + i * 22));
        }
      }
    }
  }
});

test("les poussées opposées s’annulent et un ennemi éloigné ne pousse pas", () => {
  // Le joueur reste au centre puis peut s’échapper vers le haut.
  const scene = creerScene();
  scene.ennemis = [
    { x: 76, y: 100, displayWidth: 20, displayHeight: 20 },
    { x: 124, y: 100, displayWidth: 20, displayHeight: 20 },
    { x: 100, y: 200, displayWidth: 20, displayHeight: 20 },
  ];
  scene.update(100, 100);
  assert.equal(scene.joueur.x, 100);
  assert.equal(scene.joueur.y, 100);
  scene.touches.Z.isDown = true;
  scene.update(200, 100);
  assert.ok(scene.joueur.y < 100);
  assert.equal(scene.ennemis[0].x, 76);
  assert.equal(scene.ennemis[1].x, 124);
});

test("les trois niveaux améliorent la vitesse et le tirage des raretés", () => {
  // Compare chaque trajet diagonal et le poids mythique à la progression prévue.
  // Poids mythique : 0,5 × catégorie passive 2 × (1 + niveau de Bénédiction).
  for (const [niveau, vitesse, poids] of [[1, 345, 2], [2, 468, 3], [3, 609, 4]]) {
    const scene = creerScene();
    scene.competences = { Sprint: niveau, "Pas croisé": niveau, Bénédiction: niveau };
    scene.touches.D.isDown = true;
    scene.touches.S.isDown = true;
    scene.update(1000, 1000);
    const trajet = Math.hypot(scene.joueur.x - 100, scene.joueur.y - 100);
    assert.ok(Math.abs(trajet - vitesse) < 0.000001);
    const choix = tirer(undefined, scene.competences, hasardFixe(0.99999));
    assert.equal(choix[0].poids, poids);
  }
});

test("les 1 024 combinaisons de compétences d’épée respectent les niveaux maximums", () => {
  // Combine les 256 ensembles de bonus simples avec les quatre états de Knockback.
  const noms = ["Tranchant", "Agilité", "Grande lame", "Onde de choc", "Vampire",
    "Contre-attaque", "Lames fantômes", "Excalibur"];
  for (let masque = 0; masque < 256; masque++) {
    const niveaux = {};
    for (let i = 0; i < noms.length; i++) {
      if (masque & (1 << i)) {
        niveaux[noms[i]] = 1;
      }
    }
    const restants = noms.length - Object.keys(niveaux).length;
    for (let niveau = 0; niveau <= 3; niveau++) {
      niveaux.Knockback = niveau;
      for (const valeur of [0, 0.99999]) {
        const choix = tirer("epee", niveaux, hasardFixe(valeur));
        const armes = new Set();
        for (const bonus of choix) {
          if (bonus.nom === "Knockback") {
            assert.ok(niveau < 3);
            assert.equal(bonus.niveau, niveau + 1);
            assert.equal(bonus.effet, "+" + 50 * (niveau + 1) + " % de vitesse de recul des ennemis");
            armes.add(bonus.nom);
          } else if (noms.includes(bonus.nom)) {
            assert.ok(!niveaux[bonus.nom]);
            armes.add(bonus.nom);
          }
        }
        assert.equal(choix.length, 3);
        assert.equal(armes.size, Math.min(2, restants + (niveau < 3 ? 1 : 0)));
      }
    }
  }
});
