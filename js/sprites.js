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
    for (const x of [3, 8, 12]) {
      dessin.fillStyle = "#191533";
      dessin.fillRect(x, 6, 3, 7);
      dessin.fillStyle = "#92d2e8";
      dessin.fillRect(x, 6, 1, 5);
    }
    dessin.fillStyle = "#fc2658";
    dessin.fillRect(13, 2, 3, 15);
    dessin.fillStyle = "#fff6ec";
    dessin.fillRect(14, 3, 1, 13);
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
  for (let i = 0; i < 7; i++) {
    dessin.fillStyle = "#b4faff";
    dessin.fillRect(20 + i, 12 - i, 2, 1);
    dessin.fillRect(32 + i, 12 - i, 1, 1);
    dessin.fillStyle = "#187ae4";
    dessin.fillRect(12 + i, 2 + i, 3, 1);
    dessin.fillRect(12 + i, 16 - i, 3, 1);
  }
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
      bloc("#842e3a", x - 3, 4, 4, 12);
      bloc("#fff2a1", x - 2, 5, 2, 10);
      bloc("#80382c", x + 2, 7, 7, 7);
      bloc("#0586b8", x + 3, 8, 5, 5);
      bloc("#4ce8ff", x + 3, 8, 4, 4);
      bloc("#fff", x + 3, 8, 2, 2);
      bloc("#ffce57", x + 6, 1, 7, 3);
    }
    return;
  }
  bloc("#502839", 1, 7, 47, 5);
  bloc("#c67c40", 2, 8, 45, 3);
  for (let i = 1; i < 14; i += 3) {
    bloc("#42213b", i, 7, 2, 3);
    bloc("#ffcd84", i + 1, 10, 2, 1);
  }
  if (id === "batte") {
    bloc("#6a3021", 19, 5, 31, 9);
    bloc("#e8954d", 17, 7, 32, 5);
    bloc("#ffdb91", 21, 6, 27, 2);
    bloc("#ba6437", 25, 10, 11, 1);
    bloc("#b5353d", 36, 5, 6, 9);
    bloc("#ffead2", 38, 5, 2, 9);
  } else if (id === "hache") {
    bloc("#242440", 37, 1, 8, 13);
    bloc("#697391", 33, 10, 15, 7);
    bloc("#deeeff", 31, 15, 19, 3);
    bloc("#9aaccc", 38, 2, 6, 10);
    bloc("#fbba45", 38, 7, 6, 5);
    bloc("#402844", 40, 8, 2, 3);
    for (let i = 0; i < 5; i++) {
      bloc("#deeeff", 31 + i, 11 + i, 2, 2);
      bloc("#deeeff", 48 - i, 11 + i, 2, 2);
    }
  } else {
    bloc("#292343", 32, 0, 18, 19);
    bloc("#7387ab", 33, 2, 16, 15);
    bloc("#c8e3ff", 33, 2, 16, 3);
    bloc("#ffd06a", 39, 1, 4, 17);
    bloc("#25254a", 35, 7, 12, 5);
    bloc("#f9813a", 39, 7, 4, 5);
    bloc("#fff4d2", 40, 8, 2, 2);
  }
}

const teintesArsenal = {
  brique: ["#6e2941", "#d65339", "#ffba62"], acier: ["#394577", "#7686ac", "#c1edf2"],
  ambre: ["#8b3b24", "#f79a19", "#fff491"], braise: ["#93072f", "#ff3923", "#ffdb54"],
  glace: ["#144594", "#32cbf4", "#cbffff"], foudre: ["#3330a6", "#757cff", "#fff89d"],
  spectre: ["#116478", "#14b590", "#8effbc"], ombre: ["#591989", "#b739ef", "#ffa3e1"],
  aurore: ["#842859", "#ff567c", "#62ffff"], jade: ["#245934", "#7dcf3d", "#ffff82"],
};

function dessinerVariante(scene, arme) {
  // Construit la même icône en pixels pour l’arsenal, le tirage et le personnage.
  if (scene.textures.exists(arme.id)) return;
  const image = scene.textures.createCanvas(arme.id, 51, 19);
  const c = image.getContext();
  const [ombre, ton, reflet] = teintesArsenal[arme.palette];
  const noir = "#140f2b";
  const blanc = "#fff8d5";
  const forme = arme.forme;

  function bloc(x, y, l, h, couleur) {
    // Colore un bloc sans lisser les bords.
    c.fillStyle = couleur;
    c.fillRect(x, y, l, h);
  }

  function metal(x, y, l, h) {
    // Dessine un volume métallique avec une arête éclairée.
    bloc(x - 1, y - 1, l + 2, h + 2, noir);
    bloc(x, y, l, h, ombre);
    bloc(x, y, l, Math.ceil(h * .65), ton);
    bloc(x, y, l, 1, reflet);
  }

  function cristal(x, y, taille) {
    // Taille un losange à facettes autour du point indiqué.
    for (let i = -taille; i <= taille; i++) {
      const r = taille - Math.abs(i);
      bloc(x - r - 1, y + i, r * 2 + 3, 1, noir);
      bloc(x - r, y + i, r * 2 + 1, 1, i < 0 ? reflet : ton);
      bloc(x, y + i, 1, 1, blanc);
    }
  }

  const or = "#ffb532";
  const bronze = "#a74a28";
  const argent = "#bbe1ef";
  const acier = "#535880";
  const sombre = "#292343";

  function cercle(x, y, rayon, couleur) {
    // Construit un disque crénelé ligne par ligne.
    for (let i = -rayon; i <= rayon; i++) {
      const r = Math.floor(Math.sqrt(rayon * rayon - i * i));
      bloc(x - r, y + i, 2 * r + 1, 1, couleur);
    }
  }

  function bague(x, y, h) {
    // Sépare les parties de métal avec un liseré en laiton.
    bloc(x - 1, y - 1, 5, h + 2, noir);
    bloc(x, y, 3, h, bronze);
    bloc(x, y, 2, h - 2, or);
    bloc(x, y + 1, 2, 2, blanc);
  }

  function coeur(x, y, r) {
    // Sertit le cœur lumineux dans un boîtier à facettes.
    cercle(x, y, r, noir);
    cercle(x, y, r - 1, or);
    cercle(x, y + 1, r - 2, bronze);
    cercle(x, y, r - 2, sombre);
    cercle(x, y, r - 3, ton);
    cercle(x, y, r - 4, reflet);
    bloc(x - 1, y - 2, 2, 2, blanc);
  }

  if (!arme.balle) {
    metal(1, 8, 15, 3);
    for (let x = 3; x < 12; x += 3) {
      bloc(x, 8, 1, 2, noir);
      bloc(x - 1, 10, 1, 1, noir);
    }
    cristal(2, 9, 2);
    if ([0, 2, 4].includes(forme)) {
      metal(12, 8, 27, 3);
      bague(11, 7, 5);
      bague(28, 7, 5);
      if (forme === 4) {
        metal(32, 2, 16, 15);
        for (const y of [1, 14]) {
          metal(31, y, 18, 4);
          bloc(33, y, 14, 1, blanc);
          bloc(35, y + 1, 10, 1, argent);
        }
        for (const x of [33, 45]) bague(x, 5, 9);
        coeur(40, 9, 6);
        for (let j = 0; j < 5; j++) bloc(41 - j % 3, 7 + j, 2, 1, blanc);
      } else if (forme === 2) {
        metal(40, 4, 5, 12);
        for (let i = 0; i <= 30; i++) {
          const y = 1 + Math.floor(i * i / 62);
          const h = Math.max(1, 8 - Math.floor(i / 4));
          bloc(43 - i, y - 1, 1, h + 2, noir);
          bloc(43 - i, y, 1, h, ombre);
          bloc(43 - i, y, 1, Math.ceil(h / 2), ton);
          bloc(43 - i, y + h - 1, 1, 1, reflet);
        }
        coeur(41, 8, 6);
        bloc(39, 7, 5, 2, noir);
        bloc(41, 6, 1, 4, blanc);
        cristal(48, 9, 2);
      } else {
        for (let i = 0; i < 17; i++) {
          const h = Math.min(i, 16 - i, 5);
          bloc(34 + i, 9 - h, 1, h * 2 + 1, ton);
          bloc(34 + i, 9 - h, 1, h + 1, reflet);
          bloc(34 + i, 9, 1, 1, blanc);
        }
        cristal(35, 9, 3);
      }
    } else {
      for (let x = 13; x <= 50; x++) {
        const y = forme === 3 ? 9 - Math.floor(((x - 13) / 16) ** 2) : 9;
        let h = [0, 5, 0, 2, 0, 4, 1, 3, 4][forme];
        if (forme === 7) h += Math.max(0, 4 - x % 8);
        if (forme === 8) h = Math.floor(2 + 4 * Math.sin((x - 13) / 37 * Math.PI));
        if (forme === 5 && x > 32) h += Math.min(2, Math.floor((x - 32) / 4));
        h = Math.min(h, 50 - x);
        bloc(x, y - h - 1, 1, h * 2 + 3, noir);
        bloc(x, y - h, 1, h * 2 + 1, ombre);
        bloc(x, y - h, 1, h + 1, ton);
        bloc(x, y - h, 1, 1, reflet);
        bloc(x, y, 1, 1, blanc);
        if (forme === 1 && x < 45) {
          bloc(x, 7 + Math.round(2 * Math.sin(x)), 1, 2, or);
          if (x % 6 < 3) bloc(x, 11, 1, 3, sombre);
        }
        if (forme === 5 && h > 2) {
          bloc(x, 7 - Math.floor(h / 4), 1, 6, sombre);
          bloc(x, 8, 1, 2, reflet);
          if (x % 5 === 0) bloc(x, 7, 1, 4, blanc);
        }
        if (forme === 8 && h > 2) bloc(x, 10, 1, h - 1, x % 6 < 2 ? or : ombre);
      }
      bague(12, 2, 15);
      for (const sens of [-1, 1]) {
        for (let i = 0; i < 9; i++) {
          const decalage = Math.floor(i / 2);
          const y = 9 + sens * (4 + decalage);
          if (forme === 6) bloc(12 - i, y, 3, 2, reflet);
          else if (forme !== 3) {
            bloc(13 + i, y - 1, 3, 3, noir);
            bloc(13 + i, y, 2, 1, i < 7 ? or : blanc);
          }
        }
      }
      if (forme === 5) {
        coeur(15, 9, 8);
        cercle(15, 9, 5, noir);
        for (let i = 0; i < 12; i++) {
          const a = i * Math.PI / 6;
          bloc(15 + Math.round(4 * Math.cos(a)), 9 + Math.round(4 * Math.sin(a)), 1, 1, reflet);
        }
        bloc(15, 6, 1, 4, blanc);
        bloc(15, 9, 3, 1, or);
      } else cristal(14, 9, 3);
    }
  } else {
    const lourd = arme.famille === "minigun";
    const fin = lourd ? 49 : 43;
    // Le corps massif des miniguns contraste avec les pistolets recourbés.
    if (lourd) {
      metal(2, 5, 19, 9);
      metal(4, 3, 8, 13);
      metal(16, 12, 8, 5);
      for (const y of [4, 8, 12]) {
        bloc(21, y - 1, 28, 5, noir);
        bloc(21, y, 28, 3, acier);
        bloc(21, y, 28, 1, argent);
        bloc(26, y + 1, 19, 1, ton);
      }
      for (let x = 5; x < 13; x += 3) bloc(x, 6, 1, 7, sombre);
      metal(21, 3, 4, 13);
      metal(44, 3, 5, 13);
    } else {
      for (let i = 0; i < 10; i++) {
        const x = 10 - Math.floor(i * .6);
        bloc(x - 1, 8 + i, 9, 1, noir);
        bloc(x, 8 + i, 6, 1, i % 3 ? ombre : ton);
        bloc(x, 8 + i, 1, 1, or);
      }
      bloc(13, 13, 7, 1, or);
      bloc(19, 9, 1, 4, or);
      metal(6, 4, 16, 7);
      metal(21, 5, fin - 20, 5);
      bloc(23, 8, 15, 1, sombre);
      bloc(25, 6, 13, 1, blanc);
      if (forme === 1 || forme === 6) bague(40, 4, 7);
    }

    if (forme === 1) {
      metal(8, 1, 12, 2);
      bague(20, 4, 8);
    } else if (forme === 2 || forme === 5) {
      for (let i = 0; i < 5; i++) {
        const h = 2 + (i * 3 + forme) % 4;
        const x = 21 + i * 5;
        for (let j = 0; j < h; j++) {
          bloc(x + j, 5 - j, 2, 1, ton);
          bloc(x + j + 2, 5 - j, 1, 1, reflet);
        }
      }
      if (lourd) bague(38, 4, 11);
      else cristal(39, 8, 5);
    } else if (forme === 3) {
      for (let x = 24; x < 42; x++) {
        const y = 5 + Math.floor((x - 24) / 3) + x % 4;
        bloc(x, y - 2, 1, 3, sombre);
        bloc(x, y - 2, 1, 2, reflet);
      }
      cristal(43, 9, 5);
    } else if (forme === 4) {
      metal(18, 3, 27, 3);
      metal(21, 10, 24, 3);
      for (const x of [25, 38]) bague(x, 3, 10);
    } else if (forme >= 6) {
      for (let i = 0; i < 16; i++) {
        const y = 1 + Math.floor(i / 4);
        const x = forme === 7 ? 35 + i : 3 + i;
        bloc(x, y, 1, 5, ombre);
        bloc(x, y, 1, 2, i % 6 < 4 ? reflet : blanc);
        if (lourd) bloc(x, 17 - y, 1, 2, or);
      }
      if (forme === 6) {
        for (let x = 26; x < 42; x += 5) {
          bague(x, 4, lourd ? 11 : 6);
          bloc(x, 1, 2, 3, or);
        }
      } else if (forme === 7) {
        for (let x = 26; x < 39; x += 4) cristal(x, 9, 3);
      } else {
        const y = lourd ? 9 : 8;
        coeur(fin - 8, y, 8);
        cercle(fin - 8, y, 4, noir);
        if (forme === 8 && lourd) {
          for (let i = 0; i < 36; i++) {
            const a = i * Math.PI / 18;
            bloc(17 + Math.round(8 * Math.cos(a)), 9 + Math.round(3 * Math.sin(2 * a)), 2, 2, reflet);
          }
        } else if (forme === 9) {
          cristal(fin - 8, y, 4);
          for (let i = 0; i < 12; i++) bloc(fin - 14 + i, y + 3 - Math.floor(i / 2), 3, 1, blanc);
        } else {
          for (let i = 0; i < 19; i++) bloc(fin - 17 + i, y + 4 - Math.floor(i / 2), 2, 1, reflet);
        }
      }
    }
    if (forme < 3) cristal(14, 8, 3);
    else if (!lourd || forme !== 8) coeur(15, 8, forme < 6 ? 5 : 7);
    if (forme >= 5) bloc(14, 6, 2, 2, blanc);
  }
  image.refresh();
}
