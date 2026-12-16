function creerSpritesTir(scene) {
  // Chaque lettre dessine une couleur de la palette, chaque point reste transparent.
  const palette = {
    N: "#101222", V: "#36345a", M: "#64688f", B: "#a7bfd9", W: "#fff7dc",
    T: "#345090", C: "#2ea8c7", G: "#ffc568", O: "#ce6638",
    R: "#b1314c", P: "#ffe6a8", K: "#41fff2",
  };

  function dessiner(nom, taille, lignes) {
    // Crée une image Phaser réutilisable à partir des lignes de pixels.
    if (scene.textures.exists(nom)) {
      return;
    }
    // Chaque caractère occupe un carré de taille × taille pixels. Toutes les lignes ont la même largeur prévue.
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
    ".........NNNN........NNNNN....",
    ".NNNN...NGPPGN....NNNGPPPGN...",
    "NGPGNNNNNOCCONNNNNGWPGGOOGNN..",
    "NPGONWBBNGGGGNBBBGPGONOONNPON.",
    "NGONNMMVNOPGONMVVGGONNRRRNGGN.",
    "NWGNOOORRNGNRRRRRGGONOGPPNPWN.",
    "NGONPPPGGOWOGGGGGGPONOWWWNPWN.",
    "NRONVVVVNRGRNVVVVOGONOGPPNGGN.",
    "NGPGNNNNNOGONMMMMOGONNRRRNOON.",
    "NOGON.NNNNNNNNNNNNOGGNOONNNN..",
    ".NNN..NRRN..NGGN..NNNGGGON....",
    ".....NRON...NON......NNNN.....",
    ".....NNN....NNN...............",
  ]);
  dessiner("roquette", 2, [
    "..NNNNN.......................",
    "...NWWPGNNNN.....NNN..........",
    "....NPPPGGGGNNNNNGPN..........",
    ".....NNOGPPPPGGGGPGNNNN.......",
    ".NNNN..NNROGGGGGGWWPGGNN......",
    "..NWPGNNNNNNOGPWWPPGGOGN......",
    "...NPPGGGOPPGNNOGGGGONN.NNNNN.",
    "....NNOGNGWGGOGNNNNNNGGNGPPPGN",
    "..NNNNNNNGGOONKWWKNNOGPGGGNNGN",
    ".NPGONRONONRGONKKCNOGGGGOOOOGN",
    "NNGWNOGONONNGGONNOGGPPGNNNNNNN",
    "NGPPNRRRNGRNNOGGGGONNNNWN..NWN",
    "NNGONOGONOONNNORONNWWNNN....N.",
    ".NRONNRNNNNPGNNNRRNNNNNNNNNN..",
    "..NNGNNNGPGGGGONNROOGPPPPPPGN.",
    "..NGGPPGGGONNGGOONNNNNNNNNNN..",
    ".NNGGGONNNN..NNOGN............",
    "NNNNNN.........NNN............",
  ]);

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
    dessin.clearRect(0, 0, image.width, image.height);
    dessin.fillStyle = "#731551";
    dessin.fillRect(11, 5, 33, 9);
    dessin.fillStyle = "#ff1465";
    dessin.fillRect(11, 6, 36, 7);
    dessin.fillRect(46, 7, 3, 5);
    dessin.fillStyle = "#ff8dbd";
    dessin.fillRect(12, 7, 35, 5);
    dessin.fillStyle = "#fffafa";
    dessin.fillRect(12, 8, 37, 3);
    dessin.fillRect(49, 9, 2, 1);
    // Garde dorée en deux crochets autour d’un cristal.
    dessin.fillStyle = "#140f33";
    dessin.fillRect(0, 6, 15, 7);
    dessin.fillRect(8, 3, 6, 13);
    dessin.fillRect(12, 1, 5, 4);
    dessin.fillRect(12, 14, 5, 4);
    dessin.fillStyle = "#ffb43d";
    dessin.fillRect(1, 7, 2, 5);
    dessin.fillRect(9, 4, 3, 11);
    dessin.fillRect(12, 2, 4, 2);
    dessin.fillRect(12, 15, 4, 2);
    dessin.fillStyle = "#fff1bd";
    dessin.fillRect(9, 4, 1, 11);
    dessin.fillStyle = "#fc297c";
    dessin.fillRect(8, 8, 5, 3);
    dessin.fillRect(10, 7, 2, 5);
    dessin.fillStyle = "#8cffff";
    dessin.fillRect(10, 9, 2, 1);
    dessin.fillRect(4, 7, 3, 1);
  } else {
    dessinerGivre(dessin);
  }
  // Le dessin complet reste dans l’inventaire. En jeu chaque gant bouge séparément.
  if (cle === "poings") image.add("gant", 0, 31, 0, 20, original.height);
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
  dessin.fillStyle = "#217bd8";
  for (let x = 16; x < 42; x += 8) {
    dessin.fillRect(x, 11, 4, 2);
    dessin.fillRect(x + 3, 9, 2, 2);
  }
  dessin.fillStyle = "#d9ffff";
  dessin.fillRect(19, 9, 13, 1);
  dessin.fillRect(41, 5, 3, 4);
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
      bloc("#452342", x - 1, 3, 19, 14);
      bloc("#452342", x + 3, 1, 14, 17);
      bloc("#bc5c12", x, 3, 16, 14);
      bloc("#ffc947", x + 1, 4, 14, 11);
      bloc("#fff4ac", x + 3, 5, 6, 3);
      for (let y = 2; y <= 14; y += 4) {
        bloc("#a74724", x + 10, y, 7, 4);
        bloc("#ffe584", x + 10, y, 6, 3);
      }
      bloc("#86391e", x + 2, 6, 6, 7);
      bloc("#1b5786", x + 3, 6, 4, 7);
      bloc("#4ce8ff", x + 2, 8, 6, 3);
      bloc("#f5fff8", x + 4, 7, 2, 3);
    }
    return;
  }
  bloc("#502839", 1, 7, 47, 5);
  bloc("#c67c40", 2, 8, 45, 3);
  for (let x = 1; x < 15; x += 3) {
    bloc("#382035", x, 7, 2, 5);
    bloc("#ffce88", x, 8, 1, 2);
  }
  if (id === "batte") {
    bloc("#6a3021", 19, 5, 31, 9);
    bloc("#e8954d", 17, 7, 32, 5);
    bloc("#ffdb91", 21, 6, 27, 2);
    bloc("#a64c27", 27, 10, 14, 1);
    bloc("#ffcb77", 39, 9, 7, 1);
    bloc("#6a3021", 49, 6, 2, 7);
  } else if (id === "hache") {
    bloc("#242440", 37, 1, 8, 13);
    bloc("#697391", 33, 10, 15, 7);
    bloc("#deeeff", 31, 15, 19, 3);
    bloc("#9aaccc", 38, 2, 6, 10);
    bloc("#303251", 34, 6, 12, 4);
    bloc("#ffb046", 36, 7, 8, 2);
    for (let i = 0; i < 5; i++) {
      bloc("#262344", 31 + i, 9 + i, 2, 5);
      bloc("#8299ba", 32 + i, 10 + i, 2, 4);
      bloc("#f0fbff", 31 + i, 12 + i, 2, 3);
    }
    bloc("#42496d", 38, 11, 6, 2);
    bloc("#232547", 33, 18, 16, 1);
  } else {
    bloc("#292343", 32, 0, 18, 19);
    bloc("#7387ab", 33, 2, 16, 15);
    bloc("#c8e3ff", 33, 2, 16, 3);
    bloc("#444069", 33, 11, 16, 6);
    bloc("#a5c1de", 33, 15, 16, 2);
    bloc("#ffd06a", 39, 1, 4, 17);
    bloc("#412854", 37, 6, 8, 7);
    bloc("#874592", 38, 7, 6, 5);
    bloc("#ffab33", 40, 6, 2, 7);
    bloc("#fff2b0", 39, 8, 4, 3);
  }
}
