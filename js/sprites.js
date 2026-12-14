function creerSprites(scene) {
  // Chaque lettre dessine une couleur de la palette, chaque point reste transparent.
  const palette = {
    N: "#101222", V: "#36345a", M: "#64688f", B: "#a7bfd9", W: "#fff7dc",
    T: "#345090", C: "#2ea8c7", A: "#80f8ef", G: "#ffc568", O: "#ce6638",
    R: "#b1314c", F: "#ff6651", P: "#ffe6a8",
  };

  function dessiner(nom, taille, lignes) {
    // Crée une image Phaser réutilisable à partir des lignes de pixels.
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

  dessiner("joueur", 2, [
    "....NNNNN...",
    "..NNCAACCN..",
    ".NCACCCCTTN.",
    ".NCCNNNNNTN.",
    ".NTNNWNNWNN.",
    ".NTNNANNANN.",
    "..NTRFFFFRN.",
    ".NFRRTGTTN..",
    "NFNCTWGTCON.",
    ".NONGGGGNNN.",
    "..NVMNNMVN..",
    "..NNN..NNN..",
  ]);

  dessiner("epee", 3, [
    "....NNN.................",
    "....NGON................",
    ".....NGNNNNNNNNNNNNN....",
    ".NNNNNGOWWWWWWWWWWWANN..",
    "NGOVVOGACAAAACAAAACCAANN",
    ".NNNNNGOTCCCCCCCCCCBNN..",
    ".....NONNNNNNNNNNNNN....",
    "....NGON................",
    "....NNN.................",
  ]);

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

  dessiner("balle", 2, [".GGG.", "OGWWG", ".GGG."]);
  dessiner("balleRapide", 2, ["PPP", "OPW"]);
}
