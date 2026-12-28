const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync, existsSync } = require("node:fs");
const { lireScripts } = require("./sources.js");
const { runInNewContext } = require("node:vm");

const jeu = runInNewContext(lireScripts("monde/cartes", "monde/desert", "boss/scorpion-planches", "boss/scorpion-queue") +
  "\n({ imagesDesert, eclairerDesert, preparerCartes })");

function creerScene(sol = "sol-antiquite") {
  // Imite les images que Phaser garde d’une partie à l’autre et compte les copies du sol.
  const textures = new Map();
  for (const nom of jeu.imagesDesert()) {
    for (const cle of [nom, nom + "-nuit"]) {
      const source = { image: cle + ".png" };
      textures.set(cle, { source: [source], getSourceImage: () => source.image });
    }
  }
  const scene = { textures: { get: nom => textures.get(nom) }, copies: [], bossDemo: "ouvrir-nekharos-demo" };
  scene.prairie = { texture: { key: sol }, updateTileTexture: () => scene.copies.push(textures.get(sol).getSourceImage()) };
  scene.image = nom => textures.get(nom).getSourceImage();
  return scene;
}

test("chaque image du désert a sa version de nuit, de la même taille", () => {
  // La largeur et la hauteur d’un PNG occupent les octets 16 à 23 du fichier.
  for (const nom of [...jeu.imagesDesert(), "decors"]) {
    const jour = readFileSync(`assets/images/${nom}.png`);
    assert.ok(existsSync(`assets/images/${nom}-nuit.png`), nom);
    const nuit = readFileSync(`assets/images/${nom}-nuit.png`);
    assert.deepEqual(nuit.subarray(16, 24), jour.subarray(16, 24), nom);
  }
});

test("chaque partie commence de nuit, le soleil d’Anubis éclaire le désert, puis la suivante repart de nuit", () => {
  const scene = creerScene();
  jeu.preparerCartes(scene);
  assert.equal(scene.desertEclaire, false);
  for (const nom of jeu.imagesDesert()) assert.equal(scene.image(nom), nom + "-nuit.png");
  jeu.eclairerDesert(scene, true);
  assert.equal(scene.desertEclaire, true);
  for (const nom of jeu.imagesDesert()) assert.equal(scene.image(nom), nom + ".png");
  // Un second Anubis, à la vague 50, trouve le désert déjà éclairé.
  jeu.eclairerDesert(scene, true);
  jeu.preparerCartes(scene);
  for (const nom of jeu.imagesDesert()) assert.equal(scene.image(nom), nom + "-nuit.png");
  assert.deepEqual(scene.copies, ["sol-antiquite-nuit.png", "sol-antiquite.png", "sol-antiquite.png", "sol-antiquite-nuit.png"]);
});

test("les autres époques gardent leur sol quand la lumière du désert change", () => {
  const scene = creerScene("sol-moderne");
  jeu.eclairerDesert(scene, false);
  jeu.eclairerDesert(scene, true);
  assert.deepEqual(scene.copies, []);
});

test("Anubis éclaire le désert au moment où sa lumière couvre tout l’écran", () => {
  // L’appel se trouve dans l’instant du zénith de son arrivée, et nulle part ailleurs.
  const source = lireScripts("boss/anubis", "boss/anubis-sphinx", "boss/anubis-charge", "boss/anubis-jugement");
  assert.equal(source.split("eclairerDesert(").length, 2);
  const zenith = source.slice(source.indexOf("if (passeInstant(t, delta, aube.zenith))"));
  assert.ok(zenith.slice(0, zenith.indexOf("}")).includes("eclairerDesert(scene, true);"));
});

test("les grains de sable de Nekhâros reçoivent toujours la partie, pour connaître la lumière du désert", () => {
  // Une fonction qui sème du sable sans recevoir « scene » arrêterait le jeu en plein combat.
  const source = lireScripts("boss/nekharos", "boss/nekharos-scenes").replace(/\r/g, "");
  let appels = 0;
  for (const [, nom, parametres, corps] of source.matchAll(/^function (\w+)\((.*?)\) \{\n(.*?)^\}/gms)) {
    if (!corps.includes("semerSable(")) continue;
    appels++;
    assert.ok(!/semerSable\((?!scene, boss,)/.test(corps), nom);
    assert.ok(/\bscene\b/.test(parametres) || /(const|let) (scene\b|\{[^}]*\bscene\b)/.test(corps), nom);
  }
  assert.ok(appels > 5);
});
