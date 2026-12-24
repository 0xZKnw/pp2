const { test } = require("node:test");
const assert = require("node:assert/strict");
const { lireScripts } = require("./sources.js");
const { runInNewContext } = require("node:vm");

const source = lireScripts("competences/competences", "ennemis/opti", "competences/experience");
const { gagnerExperience, ramasserCristaux } = runInNewContext(
  source + "\n({ gagnerExperience, ramasserCristaux })",
  { document: { querySelector: Object }, dessinerBarreVie: Object }
);

function nouvellePartie() {
  // Prépare une partie indépendante avec un compteur de récompenses.
  return {
    joueur: { x: 0, y: 0, pv: 100, pvMax: 100 }, tempsSurvie: 0,
    add: {
      image(x, y, texture) {
        // Remplace le dessin de Phaser et note sa suppression.
        return {
          x, y, texture,
          setScale: Object.prototype.valueOf, setDepth: Object.prototype.valueOf,
          destroy() {
            // Un dessin ne peut pas être supprimé deux fois.
            assert.equal(this.detruit, undefined);
            this.detruit = true;
          },
        };
      },
    },
    niveau: 1, xp: 0, seuil: 30, cristaux: [], choix: 0,
    proposerCompetences(gains) {
      // Compte les choix qui seraient présentés dans le navigateur.
      this.choix += gains;
    },
  };
}

function cristalEn(x, y, points = 10) {
  // Vérifie que le même cristal ne peut pas être supprimé deux fois.
  return {
    x, y, points, attire: false, detruit: false, depart: 0,
    destroy() {
      // Signale la disparition du cristal dans la scène.
      assert.equal(this.detruit, false);
      this.detruit = true;
    },
  };
}

test("un cristal est attiré à 100 pixels et ne donne de l’XP qu’à son arrivée", () => {
  // Teste la limite, un éloignement du joueur et la collecte unique.
  const scene = nouvellePartie();
  const proche = cristalEn(0, 100);
  const loin = cristalEn(80, 80);
  scene.cristaux.push(proche, loin);
  ramasserCristaux(scene, 10);
  assert.ok(proche.attire);
  assert.ok(!loin.attire);
  assert.equal(scene.xp, 0);
  scene.joueur.y = -150;
  ramasserCristaux(scene, 400);
  ramasserCristaux(scene, 400);
  assert.ok(proche.detruit);
  assert.deepEqual(scene.cristaux, [loin]);
  assert.equal(scene.xp, 10);
  assert.equal(scene.choix, 0);
});

test("un cristal hors champ perd son dessin, garde ses points et le retrouve à l’approche", () => {
  // Éloigne puis rapproche la caméra, et suit le flottement de 6 pixels pendant une montée de 600 ms.
  const { deposerCristal, ramasserCristaux } = runInNewContext(
    source + "\n({ deposerCristal, ramasserCristaux })", { document: { querySelector: Object } });
  const scene = nouvellePartie();
  const vue = { left: -400, right: 400, top: -300, bottom: 300 };
  scene.cameras = { main: { worldView: vue } };
  deposerCristal(scene, 200, 0);
  const cristal = scene.cristaux[0];
  ramasserCristaux(scene, 16);
  const dessin = cristal.dessin;
  assert.deepEqual([dessin.x, dessin.y, dessin.texture], [200, 0, "cristal"]);
  scene.tempsSurvie = 600;
  ramasserCristaux(scene, 16);
  assert.equal(dessin.y, -6);
  vue.left = 1000;
  vue.right = 1800;
  ramasserCristaux(scene, 16);
  assert.ok(dessin.detruit);
  assert.equal(cristal.dessin, null);
  assert.deepEqual([scene.cristaux.length, cristal.points], [1, 10]);
  vue.left = -400;
  ramasserCristaux(scene, 16);
  assert.ok(cristal.dessin);
  scene.joueur.x = 200;
  ramasserCristaux(scene, 16);
  assert.equal(scene.cristaux.length, 0);
  assert.equal(scene.xp, 10);
});

test("neuf cristaux simultanés donnent deux choix et conservent 10 XP", () => {
  // Vérifie les paliers de 30 puis 50 XP et le reste sur la barre suivante.
  const scene = nouvellePartie();
  for (let i = 0; i < 9; i++) {
    scene.cristaux.push(cristalEn(0, 0));
  }
  ramasserCristaux(scene, 16);
  assert.equal(scene.cristaux.length, 0);
  assert.equal(scene.niveau, 3);
  assert.equal(scene.choix, 2);
  assert.equal(scene.xp, 10);
  assert.equal(scene.seuil, 70);
});

test("chaque palier coûte 20 XP de plus que le précédent", () => {
  // Compare les gains groupés et progressifs pour tous les totaux de 0 à 2 000 XP.
  const progressive = nouvellePartie();
  for (let xp = 0; xp <= 2000; xp++) {
    const groupee = nouvellePartie();
    const gains = gagnerExperience(groupee, xp);
    const depense = 30 * gains + 10 * gains * (gains - 1);
    assert.equal(groupee.niveau, progressive.niveau);
    assert.equal(groupee.niveau, gains + 1);
    assert.equal(groupee.seuil, 30 + 20 * gains);
    assert.equal(groupee.xp, xp - depense);
    assert.ok(groupee.xp >= 0 && groupee.xp < groupee.seuil);
    gagnerExperience(progressive, 1);
  }
});

test("Savoir donne le bon total, même quand les cristaux arrivent un par un", () => {
  // Les 48 orbes d’un boss valent 56 points. Avec Savoir, le total ne doit rien gagner ni perdre aux arrondis.
  for (const niveau of [0, 1, 2, 3]) {
    const scene = { niveau: 1, xp: 0, seuil: 10000 };
    for (let i = 0; i < 48; i++) gagnerExperience(scene, (i % 6 ? 1 : 2) * (1 + 0.05 * niveau));
    assert.equal(scene.xp, Math.round(560 * (1 + 0.05 * niveau)) / 10);
  }
});

test("un coup non mortel ne donne rien et la mort ne produit qu’un cristal", () => {
  // Applique deux coups puis simule un deuxième signal de mort du même ennemi.
  const ennemis = lireScripts("ennemis/combat");
  const blesser = runInNewContext(source + "\n" + ennemis + "\nblesserEnnemi");
  const cible = {
    x: 12, y: 25, pv: 30,
    setFillStyle() {
      // La couleur est vérifiée dans le navigateur.
    },
  };
  const scene = nouvellePartie();
  scene.ennemis = [cible];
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
  scene.competences = {};
  cible.typeNom = "Tireur";
  cible.pvMax = 100;
  assert.equal(blesser(cible, 5, scene), false);
  assert.equal(cible.pv, 25);
  assert.equal(scene.cristaux.length, 0);
  assert.equal(blesser(cible, 25, scene), true);
  assert.equal(blesser(cible, 30, scene), false);
  assert.equal(scene.cristaux.length, 1);
  assert.equal(scene.cristaux[0].points, 10);
  const { x, y, image } = scene.cristaux[0];
  assert.deepEqual([x, y, image], [12, 25, "cristal"]);
  assert.equal(detruit, false);
  finAnimation();
  assert.equal(detruit, true);
  assert.equal(scene.ennemis.length, 0);
});

test("XP des vagues, des élites et du mode Enfer", () => {
  // Élimine un ennemi de chaque type et relève le dessin et la valeur du cristal.
  const ennemis = lireScripts("ennemis/combat");
  const blesser = runInNewContext(source + "\n" + ennemis + "\nblesserEnnemi");
  const scene = nouvellePartie();
  for (const [numero, elite, valeurs] of [[0, false, [20, 10, 10]], [24, false, [10, 1, 5]], [26, true, [15, 6, 10]], [50, false, [5, 1, 3]]]) {
    scene.vague = numero ? { numero, elimines: 0, total: 10 } : null;
    const bilan = [];
    for (const typeNom of ["Standard", "Rapide", "Tireur"]) {
      const cible = { x: 0, y: 0, pv: 10, typeNom, espece: { elite, danger: { Standard: 10, Rapide: 1, Tireur: 5 }[typeNom] } };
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
      bilan.push([cristal.image, cristal.points]);
    }
    assert.deepEqual(bilan, [["cristal-jaune", valeurs[0]], ["cristal", valeurs[1]], ["cristal", valeurs[2]]]);
  }
});

test("Aimant et Secouriste cumulent portée et soins pour plusieurs niveaux", () => {
  // Huit cristaux à la limite du quatrième boost donnent deux niveaux, soit 2 × (20 + 5) PV.
  const scene = nouvellePartie();
  scene.competences = { Aimant: 4, Secouriste: 2 };
  scene.joueur.pv = 40;
  scene.joueur.pvMax = 100;
  const ramasser = runInNewContext(source + "\nramasserCristaux", {
    document: { querySelector: Object },
    dessinerBarreVie(joueur) {
      // Vérifie que le jeu redessine la barre après avoir soigné le joueur.
      assert.deepEqual([joueur.pv, joueur.pvMax], [90, 100]);
    },
  });
  for (let i = 0; i < 8; i++) scene.cristaux.push(cristalEn(220, 0));
  scene.cristaux.push(cristalEn(221, 0));
  ramasser(scene, 500);
  assert.deepEqual([scene.choix, scene.joueur.pv, scene.cristaux.length], [2, 90, 1]);
});

test("Magnétisme ramène aussi les cristaux hors écran et donne leur XP uniquement à l’arrivée", () => {
  // Compare une attraction normale, le déclenchement légendaire et la fin de l’effet.
  const scene = nouvellePartie();
  scene.competences = { Aimant: 1, Magnétisme: 3 };
  scene.cameras = { main: { worldView: { left: -500, right: 500, top: -300, bottom: 300 } } };
  scene.seuil = 100;
  const proche = cristalEn(120, 0);
  const visible = cristalEn(450, 0);
  const loin = cristalEn(5000, 0);
  scene.cristaux.push(proche, visible, loin);
  scene.tempsAimant = 29980;
  ramasserCristaux(scene, 10);
  assert.ok(proche.attire && !proche.magnetise);
  assert.ok(!visible.attire && scene.ageMagnetisme == null);
  ramasserCristaux(scene, 10);
  assert.equal(scene.ageMagnetisme, 0);
  assert.ok(visible.magnetise && visible.attire);
  assert.ok(loin.magnetise && loin.attire && !loin.dessin);
  assert.equal(scene.xp, 0);
  const nouveau = cristalEn(900, 0);
  scene.cristaux.push(nouveau);
  let imagesVisibles = 0;
  for (let i = 0; i < 150; i++) {
    ramasserCristaux(scene, 16);
    if (!loin.detruit && loin.x <= 500) {
      assert.ok(loin.dessin);
      assert.ok(scene.xp <= 20);
      imagesVisibles++;
    }
  }
  assert.ok(imagesVisibles > 25);
  assert.equal(scene.ageMagnetisme, null);
  assert.equal(scene.xp, 30);
  assert.ok(loin.detruit && !nouveau.attire);
});

test("Magnétisme ralentit aussi les cristaux qui commencent près du joueur", () => {
  // Compare deux pas de même durée de chaque côté de l’ancien seuil.
  for (const distance of [120, 300, 900]) {
    const scene = nouvellePartie();
    scene.competences = { Magnétisme: 1 };
    scene.tempsAimant = 49990;
    const cristal = cristalEn(distance, 0);
    scene.cristaux.push(cristal);
    ramasserCristaux(scene, 16);
    const x = cristal.x;
    ramasserCristaux(scene, 16);
    assert.ok(x > cristal.x && distance - x > x - cristal.x);
  }
});

test("Savoir donne 5 % d’XP en plus par cristal, y compris au passage de niveau", () => {
  // Trois cristaux bleus dépassent de six points le premier seuil. Un jaune ajoute 24 XP.
  const scene = nouvellePartie();
  scene.competences = { Savoir: 1 };
  for (let i = 0; i < 3; i++) scene.cristaux.push(cristalEn(0, 0));
  ramasserCristaux(scene, 16);
  assert.deepEqual([scene.choix, scene.xp], [1, 1.5]);
  scene.cristaux.push(cristalEn(0, 0, 20));
  ramasserCristaux(scene, 16);
  assert.deepEqual([scene.choix, scene.xp], [1, 22.5]);
});
