const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");

const source = readFileSync("js/opti.js", "utf8") + "\n" + readFileSync("js/experience.js", "utf8");
const { gagnerExperience, ramasserCristaux } = runInNewContext(
  source + "\n({ gagnerExperience, ramasserCristaux })",
  { document: { querySelector: Object } }
);

function nouvellePartie() {
  // Prépare une partie indépendante avec un compteur de récompenses.
  return {
    joueur: { x: 0, y: 0 },
    niveau: 1, xp: 0, seuil: 30, cristaux: [], choix: 0,
    proposerCompetences(gains) {
      // Compte les choix qui seraient présentés dans le navigateur.
      this.choix += gains;
    },
  };
}

function cristalEn(x, y, points = 10) {
  // Vérifie que le même cristal ne peut pas être supprimé ni arrêté deux fois.
  return {
    x, y, points, attire: false, detruit: false,
    flottement: {
      stop() {
        // Remplace l’animation de Phaser et note son arrêt.
        assert.equal(this.arrete, undefined);
        this.arrete = true;
      },
    },
    destroy() {
      // Signale la disparition du cristal dans la scène.
      assert.equal(this.detruit, false);
      this.detruit = true;
    },
  };
}

test("un cristal est attiré à 64 pixels et ne donne de l’XP qu’à son arrivée", () => {
  // Teste la limite, un éloignement du joueur et la collecte unique.
  const scene = nouvellePartie();
  const proche = cristalEn(0, 64);
  const loin = cristalEn(50, 50);
  scene.cristaux.push(proche, loin);
  ramasserCristaux(scene, 10);
  assert.ok(proche.attire);
  assert.ok(proche.flottement.arrete);
  assert.ok(!loin.attire);
  assert.ok(!loin.flottement.arrete);
  assert.equal(scene.xp, 0);
  scene.joueur.y = -150;
  ramasserCristaux(scene, 400);
  ramasserCristaux(scene, 400);
  assert.ok(proche.detruit);
  assert.deepEqual(scene.cristaux, [loin]);
  assert.equal(scene.xp, 10);
  assert.equal(scene.choix, 0);
});

test("huit cristaux simultanés donnent deux choix et conservent 10 XP", () => {
  // Vérifie les paliers de 30 puis 40 XP et le reste sur la barre suivante.
  const scene = nouvellePartie();
  for (let i = 0; i < 8; i++) {
    scene.cristaux.push(cristalEn(0, 0));
  }
  ramasserCristaux(scene, 16);
  assert.equal(scene.cristaux.length, 0);
  assert.equal(scene.niveau, 3);
  assert.equal(scene.choix, 2);
  assert.equal(scene.xp, 10);
  assert.equal(scene.seuil, 50);
});

test("chaque palier coûte 10 XP de plus que le précédent", () => {
  // Compare les gains groupés et progressifs pour tous les totaux de 0 à 2 000 XP.
  const progressive = nouvellePartie();
  for (let xp = 0; xp <= 2000; xp++) {
    const groupee = nouvellePartie();
    const gains = gagnerExperience(groupee, xp);
    const depense = 30 * gains + 5 * gains * (gains - 1);
    assert.equal(groupee.niveau, progressive.niveau);
    assert.equal(groupee.niveau, gains + 1);
    assert.equal(groupee.seuil, 30 + 10 * gains);
    assert.equal(groupee.xp, xp - depense);
    assert.ok(groupee.xp >= 0 && groupee.xp < groupee.seuil);
    gagnerExperience(progressive, 1);
  }
});

test("un coup non mortel ne donne rien et la mort ne produit qu’un cristal", () => {
  // Applique deux coups puis simule un deuxième signal de mort du même ennemi.
  const ennemis = readFileSync("js/ennemis.js", "utf8");
  const blesser = runInNewContext(source + "\n" + ennemis + "\nblesserEnnemi");
  const cible = {
    x: 12, y: 25, pv: 30,
    setFillStyle() {
      // La couleur est vérifiée dans le navigateur.
    },
  };
  const scene = nouvellePartie();
  scene.ennemis = [cible];
  scene.add = {
    image(x, y, texture) {
      // Vérifie la position et le dessin transmis à Phaser.
      assert.deepEqual([x, y, texture], [12, 25, "cristal"]);
      return {
        setScale() {
          // Conserve l’objet pour le réglage de profondeur.
          return this;
        },
        setDepth() {
          // Retourne le cristal à enregistrer.
          return this;
        },
      };
    },
  };
  let finAnimation;
  let detruit = false;
  cible.espece = { image: "tireur" };
  cible.sprite = {
    once(evenement, action) {
      // Simule la fin de l’animation Phaser à la demande du test.
      assert.equal(evenement, "animationcomplete");
      finAnimation = action;
    },
    play(cle) {
      // Vérifie que le tireur reçoit bien sa propre animation.
      assert.equal(cle, "mort-tireur");
    },
  };
  cible.destroy = () => {
    // Mémorise le retrait du dessin.
    detruit = true;
  };
  const cibles = [];
  scene.tweens = {
    add(animation) {
      // Seul le cristal utilise une interpolation pour flotter.
      cibles.push(animation.targets);
    },
  };
  scene.competences = { Chasseur: 1, Exécution: 1 };
  cible.typeNom = "Tireur";
  cible.pvMax = 100;
  assert.equal(blesser(cible, 5, scene), false);
  assert.equal(cible.pv, 20);
  assert.equal(scene.cristaux.length, 0);
  assert.equal(blesser(cible, 5, scene), true);
  assert.equal(blesser(cible, 30, scene), false);
  assert.equal(scene.cristaux.length, 1);
  assert.equal(scene.cristaux[0].points, 10);
  assert.deepEqual(cibles, [scene.cristaux[0]]);
  assert.equal(detruit, false);
  finAnimation();
  assert.equal(detruit, true);
  assert.equal(scene.ennemis.length, 0);
});

test("XP des vagues, des élites et du mode Enfer", () => {
  // Élimine un ennemi de chaque type et relève le dessin et la valeur du cristal.
  const ennemis = readFileSync("js/ennemis.js", "utf8");
  const blesser = runInNewContext(source + "\n" + ennemis + "\nblesserEnnemi");
  const scene = nouvellePartie();
  scene.tweens = {
    add() {
      // Les animations sont vérifiées dans le navigateur.
    },
  };
  scene.add = {
    image(x, y, texture) {
      // Garde le nom du dessin demandé à Phaser.
      return {
        texture,
        setScale() {
          // Conserve l’objet pour le réglage de profondeur.
          return this;
        },
        setDepth() {
          // Retourne le cristal à enregistrer.
          return this;
        },
      };
    },
  };
  for (const [numero, elite, valeur] of [[0, false, 10], [24, false, 2], [25, false, 1], [26, true, 5]]) {
    scene.vague = numero ? { numero, elimines: 0, total: 10 } : null;
    const bilan = [];
    for (const typeNom of ["Standard", "Rapide", "Tireur"]) {
      const cible = { x: 0, y: 0, pv: 10, typeNom, espece: { elite } };
      scene.ennemis = [cible];
      if (elite) {
        scene.competences = { Exécution: 1 };
        blesser(cible, 0, scene);
        for (let coup = 1; coup <= 4; coup++) {
          assert.equal(blesser(cible, 1000, scene), false);
          assert.equal(cible.pv, 1);
          assert.equal(scene.cristaux.length, 0);
        }
      }
      assert.equal(blesser(cible, 10, scene), true);
      const cristal = scene.cristaux.pop();
      bilan.push([cristal.texture, cristal.points]);
    }
    assert.deepEqual(bilan, [["cristal-jaune", 2 * valeur], ["cristal", valeur], ["cristal", valeur]]);
  }
});

test("Aimant et Secouriste cumulent portée et soins pour plusieurs niveaux", () => {
  // Huit cristaux à la limite du quatrième boost donnent deux niveaux et dix PV.
  const scene = nouvellePartie();
  scene.competences = { Aimant: 4, Secouriste: 1 };
  scene.joueur.pv = 85;
  scene.joueur.pvMax = 100;
  const ramasser = runInNewContext(source + "\nramasserCristaux", {
    document: { querySelector: Object },
    dessinerBarreVie(barre, pv, max) {
      // Vérifie que le jeu redessine la barre après avoir soigné le joueur.
      assert.deepEqual([pv, max], [95, 100]);
    },
  });
  for (let i = 0; i < 8; i++) scene.cristaux.push(cristalEn(160, 0));
  scene.cristaux.push(cristalEn(161, 0));
  ramasser(scene, 500);
  assert.deepEqual([scene.choix, scene.joueur.pv, scene.cristaux.length], [2, 95, 1]);
});

test("Savoir donne 20 % d’XP en plus par cristal, y compris au passage de niveau", () => {
  // Trois cristaux bleus dépassent de six points le premier seuil. Un jaune ajoute 24 XP.
  const scene = nouvellePartie();
  scene.competences = { Savoir: 1 };
  for (let i = 0; i < 3; i++) scene.cristaux.push(cristalEn(0, 0));
  ramasserCristaux(scene, 16);
  assert.deepEqual([scene.choix, scene.xp], [1, 6]);
  scene.cristaux.push(cristalEn(0, 0, 20));
  ramasserCristaux(scene, 16);
  assert.deepEqual([scene.choix, scene.xp], [1, 30]);
});
