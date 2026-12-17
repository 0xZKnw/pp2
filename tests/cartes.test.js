const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");

const passages = [];
const sonPassageEpoque = {};
const source = readFileSync("js/cartes.js", "utf8");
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
