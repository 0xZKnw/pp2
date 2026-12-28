// Le désert de l’Antiquité est plongé dans la nuit jusqu’à ce qu’Anubis arrive avec le soleil.
// Chaque image de sable existe en deux versions : « nom » le jour et « nom-nuit » la nuit.

function imagesDesert() {
  // Le sol, le sable autour du tombeau de Nekhâros et celui que soulève Serkhât.
  return [
    "sol-antiquite", "nekharos-monticule", "nekharos-tombeau", "scorpion-trou", "scorpion-gerbe", "scorpion-grande-gerbe",
    "scorpion-poussiere", "scorpion-motte", "scorpion-fissure", "scorpion-eboulis", ...fichiersQueue(),
  ];
}

function eclairerDesert(scene, jour) {
  // Met les images de jour ou de nuit sous leur nom habituel. Le reste du jeu dessine donc toujours les mêmes noms.
  scene.desertEclaire = jour;
  for (const nom of imagesDesert()) {
    const source = scene.textures.get(nom).source[0];
    // Phaser garde ses images d’une partie à l’autre : celle de jour est notée avant le premier échange.
    if (!source.imageJour) source.imageJour = source.image;
    source.image = jour ? source.imageJour : scene.textures.get(nom + "-nuit").getSourceImage();
  }
  // Le sol garde une copie de son image, que Phaser ne refait pas de lui-même quand le nom reste le même.
  if (scene.prairie.texture.key === "sol-antiquite") {
    scene.prairie.updateTileTexture();
    scene.prairie.dirty = true;
  }
}
