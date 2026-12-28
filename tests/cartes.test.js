const { test } = require("node:test");
const assert = require("node:assert/strict");
const { lireScripts } = require("./sources.js");
const { runInNewContext } = require("node:vm");

const passages = [];
const sonPassageEpoque = {};
const source = lireScripts("monde/cartes");
const { carteDeVague, avancerCartes } = runInNewContext(source + `
  dessinerPassage = Object;
  ({ carteDeVague, avancerCartes })`, {
  sonPassageEpoque,
  jouerSon(son) {
    // Mémorise le bruitage demandé à chaque début de passage.
    passages.push(son);
  },
  matchMedia() {
    // Conserve l’animation circulaire pour vérifier sa durée.
    return { matches: false };
  },
});

test("les 999 vagues de la console respectent le cycle et la priorité de l’époque", () => {
  // Essaie chaque époque explicite et deux cas sans identifiant reconnu.
  const noms = ["moderne", "industrie", "moyen-age", "antiquite", "prehistoire", "jurassique"];
  for (let numero = 1; numero <= 999; numero++) {
    for (const epoque of noms) assert.equal(carteDeVague({ numero, epoque }), epoque);
    assert.equal(carteDeVague({ numero }), noms[(numero - 1) % 6]);
    assert.equal(carteDeVague({ numero, epoque: "inconnue" }), noms[(numero - 1) % 6]);
  }
});

test("le passage finit sans coupure même si la console change de vague entre deux images", () => {
  // Simule la texture Phaser et vérifie que seule la dernière demande est reprise.
  const textures = [];
  const scene = {
    vague: { numero: 1 },
    cartes: {
      epoque: "moderne",
      toile: { getContext: () => ({ createPattern: Object }) },
      image: { setVisible: Object },
    },
    textures: { get: () => ({ getSourceImage: Object }) },
    prairie: { setTexture(nom) {
      // Note chaque changement définitif de terrain.
      textures.push(nom);
    } },
  };
  avancerCartes(scene, 5000);
  assert.deepEqual(textures, []);
  assert.equal(passages.length, 0);
  scene.vague.numero = 2;
  avancerCartes(scene, 1349);
  assert.equal(scene.cartes.destination, "industrie");
  assert.deepEqual(textures, []);
  assert.deepEqual(passages, [sonPassageEpoque]);
  scene.vague.numero = 3;
  avancerCartes(scene, 1);
  assert.deepEqual(textures, ["sol-industrie"]);
  assert.equal(passages.length, 1);
  scene.vague.numero = 6;
  avancerCartes(scene, 1500);
  assert.deepEqual(textures, ["sol-industrie", "sol-jurassique"]);
  assert.equal(scene.cartes.destination, null);
  assert.deepEqual(passages, [sonPassageEpoque, sonPassageEpoque]);
});

test("le cercle reste sur le joueur, grandit sans recul et dépasse les quatre coins", () => {
  // Relève le masque réel chaque milliseconde, même quand la caméra cadre le boss.
  const dessiner = runInNewContext(source + "\ndessinerCadran = Object; dessinerPassage");
  let centreX, centreY, interieur, exterieur;
  const crayon = {
    clearRect: Object, save: Object, restore: Object, translate: Object, fillRect: Object,
    createRadialGradient(x, y, debut, finX, finY, fin) {
      // Note les rayons de la zone opaque et de la zone transparente.
      assert.equal(finX, x);
      assert.equal(finY, y);
      centreX = x;
      centreY = y;
      interieur = debut;
      exterieur = fin;
      return { addColorStop: Object };
    },
  };
  for (const [width, height] of [[360, 640], [844, 390], [1200, 720], [1920, 1080]]) {
    for (const x of [-120, 0, 120]) {
      const scene = {
        prairie: { width, height, tilePositionX: -1300, tilePositionY: 2350 },
        cameras: { main: { followOffset: { x } } },
        cartes: { toile: { width, height, getContext: () => crayon, refresh: Object } },
      };
      let precedent = 0;
      for (let temps = 0; temps <= 1350; temps++) {
        dessiner(scene, temps / 1350);
        assert.equal(centreX, width / 2 + x);
        assert.equal(centreY, height / 2);
        assert.ok(interieur >= 0 && exterieur > precedent);
        precedent = exterieur;
      }
      for (const bord of [0, width]) {
        assert.ok(interieur >= Math.hypot(bord - centreX, height / 2));
      }
    }
  }
});

const herbes = lireScripts("monde/herbes");
const decors = runInNewContext(herbes + lireScripts("monde/decors") + `
  ({ premierMotif, preparerDecors, animerDecors })`, {
  matchMedia() {
    // Démarre avec toutes les animations activées.
    return { matches: false };
  },
});

test("le premier motif reste aligné sur deux répétitions du sol dans chaque sens", () => {
  // Essaie tous les décalages entiers, y compris les dessins à cheval sur le bord gauche.
  for (let ecart = -4096; ecart <= 4096; ecart++) {
    const x = decors.premierMotif(100, 100 - ecart);
    assert.ok(x >= -64 && x < 1984);
    assert.ok(Number.isInteger((x - ecart) / 2048));
  }
});

test("les décors de chaque sol bougent, se figent et libèrent la zone du joueur", () => {
  // Simule uniquement les images Phaser, sans moteur de collision ni liste de cibles.
  const scene = {
    joueur: { x: 0, y: 0 },
    prairie: { x: 0, y: 0, tilePositionX: -600, tilePositionY: -360, width: 1200, height: 720 },
    add: {
      image() {
        // Enregistre les changements visibles sur chaque dessin.
        return {
          setScrollFactor() {
            // Conserve l’enchaînement des réglages de Phaser.
            return this;
          },
          setDepth() {
            // Le parcours dans Chrome vérifie la profondeur réelle.
            return this;
          },
          setScale: Object,
          setTexture(texture, pose) {
            // Retient la planche et le numéro du dessin.
            this.texture = texture;
            this.pose = pose;
            return this;
          },
          setPosition(x, y) {
            // Mémorise le centre du dessin à l’écran.
            this.x = x;
            this.y = y;
            return this;
          },
          setAlpha(alpha) {
            // Relève l’opacité près du joueur.
            this.alpha = alpha;
            return this;
          },
          setVisible(visible) {
            // Distingue les dessins actifs de ceux en réserve.
            this.visible = visible;
          },
        };
      },
    },
  };
  decors.preparerDecors(scene);
  const images = scene.decors.images;
  for (const epoque of ["moderne", "industrie", "moyen-age", "antiquite", "prehistoire", "jurassique"]) {
    scene.prairie.texture = { key: "sol-" + epoque };
    decors.animerDecors(scene, 350);
    const visibles = images.filter(image => image.visible && image.alpha > 0);
    assert.ok(visibles.length > 0, epoque);
    const poses = visibles.map(image => image.pose);
    scene.tempsFige = true;
    decors.animerDecors(scene, 200);
    assert.deepEqual(visibles.map(image => image.pose), poses);
    scene.tempsFige = false;
    decors.animerDecors(scene, 200);
    for (const [i, image] of visibles.entries()) {
      assert.notEqual(image.pose, poses[i]);
      const limite = image.texture === "herbes" ? 3072 : 224;
      assert.ok(image.pose >= 0 && image.pose < limite);
    }
    const avecHerbe = ["moyen-age", "prehistoire", "jurassique"].includes(epoque);
    assert.equal(visibles.some(image => image.texture === "herbes"), avecHerbe);
    // Seules les plantes du désert ont une planche de nuit.
    assert.equal(visibles.some(image => image.texture === "decors-nuit"), epoque === "antiquite");
  }
  scene.prairie.texture.key = "sol-antiquite";
  scene.desertEclaire = true;
  decors.animerDecors(scene, 350);
  assert.ok(images.every(image => !image.visible || image.texture === "decors"));
  scene.prairie.texture.key = "sol-jurassique";
  decors.animerDecors(scene, 350);
  const arbre = images.find(image => image.visible && image.texture === "decors" && image.pose < 96);
  scene.joueur.x = arbre.x - 600;
  scene.joueur.y = arbre.y + 48 - 360;
  decors.animerDecors(scene, 16);
  assert.equal(arbre.alpha, 0);
  scene.decors.mouvementReduit.matches = true;
  decors.animerDecors(scene, 350);
  assert.ok(images.every(image => !image.visible || image.texture !== "herbes"));
  scene.prairie.texture.key = "sol-industrie";
  decors.animerDecors(scene, 350);
  assert.ok(images.every(image => !image.visible));
});
