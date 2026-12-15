function creerSpritesTir(scene) {
  // Chaque lettre dessine une couleur de la palette, chaque point reste transparent.
  const palette = {
    N: "#101222", V: "#36345a", M: "#64688f", B: "#a7bfd9", W: "#fff7dc",
    T: "#345090", C: "#2ea8c7", G: "#ffc568", O: "#ce6638",
    R: "#b1314c", P: "#ffe6a8",
  };

  function dessiner(nom, taille, lignes) {
    // Crée une image Phaser réutilisable à partir des lignes de pixels.
    if (scene.textures.exists(nom)) {
      return;
    }
    const largeur = lignes[0].length * taille;
    const hauteur = lignes.length * taille;
    const image = scene.textures.createCanvas(nom, largeur, hauteur);
    const dessin = image.getContext();
    for (let y = 0; y < lignes.length; y++) {
      for (let x = 0; x < lignes[y].length; x++) {
        const couleur = lignes[y][x];
        if (couleur !== ".") {
          dessin.fillStyle = palette[couleur];
          dessin.fillRect(x * taille, y * taille, taille, taille);
        }
      }
    }
    image.refresh();
  }

  dessiner("pistolet", 2, [
    "...NNNNNNNNNNN.",
    ".NNWBBBBBBBGGN.",
    "NMMMMMMMMMMOONN",
    "NVVVVGGVVVVVNNN",
    ".NNRRNNNBNNN...",
    "..NRON.NN......",
    ".NVRRN.........",
    ".NNNN..........",
  ]);

  dessiner("minigun", 2, [
    "....NNNNN............",
    "..NNNBBBNNNNNNNNNNNN.",
    ".NBMBMMMGGNBBBBBBNGN.",
    "NNMVMVVVGGNMMMMMMNONN",
    "NGOVGCCCGONNNNNNNNVVN",
    "NNNVVTTTGONBBBBBBNGNN",
    "...NRNNNNNNNNNNNNNNN.",
    "..NRON.NGON..........",
    "..NNN..NNNN..........",
  ]);

  dessiner("rpg", 2, [
    ".......NNN..............",
    "NNN....NGN.....NNNNN....",
    "NGNNNNNNNNNNNNNGGGGONN..",
    "NOMWBMMMMMBMMMNOGGWWGGNN",
    "NONVVVVVVVMVVVNROOOONN..",
    "NNNNNNNRNNNVNNNNNNNN....",
    "......NRN.NVN...........",
    "......NNN.NNN...........",
  ]);
  dessiner("roquette", 2, [".NNNN.", "OGWWGN", ".NNNN."]);

  // Les lignes transparentes conservent la zone de contact de 10 × 10 pixels.
  dessiner("balleSniper", 1, [
    "..........",
    "..........",
    ".NNNNNN...",
    "NGNWWWWNN.",
    "NGNPGGGGRN",
    "NONOGOORRN",
    "NRNRRRRNN.",
    ".NNNNNN...",
    "..........",
    "..........",
  ]);

  dessiner("missile", 2, [
    "....NNN..........",
    "....NRRNNNNNN....",
    ".OG.NMWBWWWWRNN..",
    "OGWGNMBGWWBBROON.",
    ".OG.NMMGMMMMRNN..",
    "....NRRNNNNNN....",
    "....NNN..........",
  ]);

  dessiner("balle", 2, [".GGG.", "OGWWG", ".GGG."]);
  dessiner("balleRapide", 2, ["PPP", "OPW"]);
}

function textureMelee(scene, arme) {
  // Garde la taille et la poignée de l’image du groupe pour toutes les lames.
  const cle = arme.id;
  if (scene.textures.exists(cle)) {
    return cle;
  }
  const original = scene.textures.get("epee").getSourceImage();
  const image = scene.textures.createCanvas(cle, original.width, original.height);
  const dessin = image.getContext();
  dessin.drawImage(original, 0, 0);
  dessin.clearRect(12, 0, 39, original.height);

  if (cle === "batte" || cle === "hache" || cle === "marteau" || cle === "poings") {
    dessin.clearRect(0, 0, original.width, original.height);
    dessinerObjet(dessin, cle);
  } else if (cle === "katana") {
    dessinerKatana(dessin);
  } else if (cle === "laser") {
    dessin.fillStyle = "#ff2264";
    dessin.fillRect(12, 6, 37, 7);
    dessin.fillRect(49, 7, 2, 5);
    dessin.fillStyle = "#fff6ec";
    dessin.fillRect(12, 8, 37, 3);
  } else {
    dessinerGivre(dessin);
  }
  image.refresh();
  return cle;
}

function dessinerKatana(dessin) {
  // Décale la pointe par petits paliers pour dessiner une courbe en pixel art.
  dessin.fillStyle = "#351945";
  dessin.fillRect(0, 7, 12, 5);
  dessin.fillRect(10, 4, 3, 11);
  dessin.fillStyle = "#ee70ba";
  for (let x = 1; x < 10; x += 3) {
    dessin.fillRect(x, 8, 1, 3);
  }
  for (let x = 13; x <= 50; x++) {
    const y = 8 - Math.floor(((x - 13) / 17) ** 2);
    const epaisseur = Math.min(4, 51 - x);
    dessin.fillStyle = "#4d246b";
    dessin.fillRect(x, y - 1, 1, epaisseur + 2);
    dessin.fillStyle = "#c185ff";
    dessin.fillRect(x, y, 1, epaisseur);
    dessin.fillStyle = "#fff2ff";
    dessin.fillRect(x, y, 1, 1);
  }
}

function dessinerGivre(dessin) {
  // Superpose l’ombre, le corps et le reflet de la lame.
  dessin.fillStyle = "#1557a8";
  dessin.fillRect(12, 5, 33, 9);
  dessin.fillRect(45, 7, 4, 5);
  dessin.fillRect(49, 9, 2, 1);
  dessin.fillStyle = "#57ccff";
  dessin.fillRect(12, 6, 32, 7);
  dessin.fillRect(44, 8, 4, 3);
  dessin.fillStyle = "#efffff";
  dessin.fillRect(12, 6, 31, 2);
  dessin.fillRect(43, 8, 3, 1);
}

function dessinerObjet(dessin, id) {
  // Les objets partagent le même point de rotation que l’animation d’origine.
  function bloc(couleur, x, y, largeur, hauteur) {
    // Pose une bande de pixels de couleur unie.
    dessin.fillStyle = couleur;
    dessin.fillRect(x, y, largeur, hauteur);
  }

  if (id === "poings") {
    for (const x of [6, 32]) {
      bloc("#bc5c12", x, 3, 16, 14);
      bloc("#ffc947", x + 1, 4, 14, 11);
      bloc("#fff4ac", x + 3, 5, 6, 3);
      for (let y = 2; y <= 14; y += 4) {
        bloc("#a74724", x + 10, y, 7, 4);
        bloc("#ffe584", x + 10, y, 6, 3);
      }
      bloc("#4ce8ff", x + 3, 9, 4, 4);
    }
    return;
  }
  bloc("#502839", 1, 7, 47, 5);
  bloc("#c67c40", 2, 8, 45, 3);
  if (id === "batte") {
    bloc("#6a3021", 19, 5, 31, 9);
    bloc("#e8954d", 17, 7, 32, 5);
    bloc("#ffdb91", 21, 6, 27, 2);
  } else if (id === "hache") {
    bloc("#242440", 37, 1, 8, 13);
    bloc("#697391", 33, 10, 15, 7);
    bloc("#deeeff", 31, 15, 19, 3);
    bloc("#9aaccc", 38, 2, 6, 10);
  } else {
    bloc("#292343", 32, 0, 18, 19);
    bloc("#7387ab", 33, 2, 16, 15);
    bloc("#c8e3ff", 33, 2, 16, 3);
    bloc("#ffd06a", 39, 1, 4, 17);
  }
}
