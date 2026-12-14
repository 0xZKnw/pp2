const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");

const source = readFileSync("js/experience.js", "utf8");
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

function cristalEn(x, y) {
  // Vérifie que le même cristal ne peut pas être supprimé deux fois.
  return {
    x, y, attire: false, detruit: false,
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
  scene.tweens = {
    add(animation) {
      // L’éclat de disparition doit viser l’ennemi éliminé.
      assert.equal(animation.targets, cible);
    },
  };
  assert.equal(blesser(cible, 10, scene), false);
  assert.equal(cible.pv, 20);
  assert.equal(scene.cristaux.length, 0);
  assert.equal(blesser(cible, 30, scene), true);
  assert.equal(blesser(cible, 30, scene), false);
  assert.equal(scene.cristaux.length, 1);
  assert.equal(scene.ennemis.length, 0);
});
