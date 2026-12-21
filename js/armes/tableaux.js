// Un tableau est le décor animé placé derrière une arme proposée par un boss.
// Il est dessiné sur une petite toile que la page agrandit en gros pixels.
const largeurTableau = 120;
const hauteurTableau = 132;

// Chaque décor empile des couches, de la plus lointaine à la plus proche.
// Une couche commence par le nom de sa fonction dans couchesTableau, suivi de ses réglages.
const tableauxArmes = {
  epee: {
    ciel: ["#17324f", "#2d6d86", "#e8b878"],
    couches: [["engrenage", 24, 40, 20, "#234b62", .3], ["engrenage", 92, 62, 30, "#1c3d55", -.2],
      ["ville", 104, 30, "#142c41", "#ffca52", 3], ["points", 22, ["#ffe9a8", "#ffca52"], 3, -14, 1]],
  },
  aiguisee: {
    ciel: ["#2c1638", "#8a3a3c", "#ffb84d"],
    couches: [["rayons", 60, 66, 9, "#ffd978", .12], ["relief", 112, 14, "#4a1f35", 5],
      ["points", 60, ["#ffffff", "#ffe066", "#ff9d3c"], 34, -46, 1]],
  },
  katana: {
    ciel: ["#150f3d", "#5a2d8c", "#e58fc9"],
    couches: [["astre", 78, 46, 27, "#f6e4ff"], ["relief", 108, 26, "#3a1f6b", 8], ["relief", 122, 14, "#1f1145", 2],
      ["points", 40, ["#ffc2e6", "#ff8cc8", "#ffffff"], -16, 20, 2]],
  },
  double: {
    ciel: ["#0d0a2b", "#3b1a78", "#9d4be0"],
    couches: [["anneaux", 60, 62, 4, 74, "#d9a6ff", .35], ["astre", 60, 62, 22, "#f3dcff"], ["astre", 68, 56, 19, "#4a2191"],
      ["points", 46, ["#e7b8ff", "#b06bff"], 26, 12, 2], ["relief", 124, 12, "#150b35", 4]],
  },
  laser: {
    ciel: ["#0a0420", "#3a0a5e", "#ff2a7f"],
    couches: [["astre", 60, 72, 32, "#ffcf5c"], ["stores", 72, 32, "#8b1468"], ["ville", 92, 26, "#12062e", "#38deff", 9],
      ["grille", 92, "#12062e", "#38deff"], ["traits", 9, "#a6f6ff", 150, 0, 16]],
  },
  fine: {
    ciel: ["#173b3a", "#4f9a78", "#f2f0c2"],
    couches: [["astre", 84, 36, 13, "#fffbe0"], ["nuages", 52, "#d9f2d6", 3], ["relief", 110, 22, "#2f6a52", 4],
      ["sapins", 132, 30, "#1c4a3c", 2], ["points", 26, ["#c8ffd0", "#6fd38a", "#ffffff"], 22, 12, 2]],
  },
  elementaire: {
    ciel: ["#1a1145", "#6b2a8f", "#ff9a5c"],
    couches: [["flammes", 132, 46, ["#b3263f", "#ff6a2b", "#ffd45c"], 60, 120], ["cristaux", 132, 48, ["#3d7fe0", "#8ee9ff"], 0, 60],
      ["spirale", 60, 62, 44, ["#8ee9ff", "#ffb03c", "#ff7ae0"]]],
  },
  chaos: {
    ciel: ["#030108", "#160a33", "#3d1466"],
    couches: [["nebuleuse", 28, 38, 34, "#7a2fd0"], ["nebuleuse", 96, 100, 30, "#ff6ad5"],
      ["points", 46, ["#ffffff", "#7ef7ff", "#ffd2f4"], 1, 2, 1], ["faille", "#ff6ad5", "#7ef7ff"],
      ["astre", 96, 28, 9, "#7ef7ff"], ["anneaux", 96, 28, 2, 18, "#ffd2f4", .4]],
  },
  givre: {
    ciel: ["#071a3f", "#1c5fa6", "#a8f0ff"],
    couches: [["aurore", 30, ["#58ffd0", "#5cb8ff"]], ["relief", 104, 34, "#2a6fb0", 11], ["cristaux", 132, 40, ["#4fa9ec", "#e9fdff"], 0, 120],
      ["points", 50, ["#ffffff", "#c9f6ff"], -8, 22, 2]],
  },
  feu: {
    ciel: ["#2a0816", "#8f1d22", "#ff7a1f"],
    couches: [["astre", 60, 60, 34, "#ffb02e"], ["flammes", 132, 74, ["#9c1b28", "#ff5a1f", "#ffd447"], 0, 120],
      ["points", 44, ["#fff2a8", "#ffb03c"], 6, -44, 2]],
  },
  longue: {
    ciel: ["#1d3f8f", "#5b9be6", "#ffe6b0"],
    couches: [["nuages", 44, "#f4f9ff", 5], ["relief", 98, 22, "#5a83bd", 6], ["tours", 112, "#2c4274", "#ffdb76"],
      ["points", 12, ["#ffffff"], 18, 3, 1]],
  },
  claymore: {
    ciel: ["#101a2c", "#31506a", "#92b8ac"],
    couches: [["nuages", 26, "#1e3346", 9], ["relief", 94, 40, "#274b4d", 13], ["eclair", 84, "#eafcff", 2.6], ["relief", 120, 18, "#14302e", 3],
      ["traits", 34, "#a9d2dc", -22, 170, 7]],
  },
  espadon: {
    ciel: ["#12060f", "#5a0f22", "#e0402f"],
    couches: [["astre", 60, 52, 38, "#ffd9a0"], ["astre", 60, 52, 33, "#1a0711"], ["lamesPlantees", 122, "#2c0c18"], ["relief", 128, 9, "#14050c", 7],
      ["points", 30, ["#ff8a5c", "#ffcf8a"], 5, -15, 1]],
  },
  langue: {
    ciel: ["#0a0306", "#3a0a10", "#a8261a"],
    couches: [["oeilDragon", 38, 30, 26, 10, "#ffb03c"], ["relief", 112, 30, "#1c070c", 9],
      ["flammes", 132, 34, ["#7a1018", "#ff5a1f", "#ffd45c"], 0, 120], ["points", 44, ["#ffd45c", "#ff7a2e", "#ff3a1f"], 6, -40, 2]],
  },
  batte: {
    ciel: ["#0c2a33", "#1f6a52", "#8ed06a"],
    couches: [["projecteurs", "#f8ffd0"], ["gradins", 84, "#123c3c"], ["balles", 3, "#fff6db", "#e0483c"]],
  },
  hache: {
    ciel: ["#143a3c", "#3f8a58", "#f2dc84"],
    couches: [["rayons", 92, 12, 11, "#fff2a6", .05], ["sapins", 106, 46, "#2a6a4c", 4], ["sapins", 130, 62, "#123a33", 9],
      ["points", 26, ["#f2a04a", "#d9653a", "#ffdc72"], -14, 18, 2]],
  },
  poings: {
    ciel: ["#e58a12", "#ffc94d", "#fff3b8"],
    couches: [["rayons", 60, 62, 12, "#ffffff", .22], ["anneaux", 60, 62, 3, 70, "#fffbe0", .5], ["nuages", 112, "#ffffff", 7], ["nuages", 128, "#ffe0a0", 12],
      ["points", 22, ["#ffffff", "#c9650f"], 0, -24, 2]],
  },
  marteau: {
    ciel: ["#130a2e", "#48227a", "#c565c9"],
    couches: [["anneaux", 60, 112, 5, 96, "#ffcb43", .55], ["relief", 112, 18, "#2a1450", 15], ["fissures", 118, "#1a0c36", "#ffcb43"],
      ["points", 18, ["#9a72d8", "#6a44a8"], 0, -20, 5]],
  },
  bipenne: {
    ciel: ["#1b2f5e", "#5f7fb8", "#ffc7a0"],
    couches: [["astre", 34, 74, 18, "#fff1c9"], ["relief", 88, 44, "#3c5590", 21], ["mer", 88, "#27447a", "#ffd9b8"], ["points", 24, ["#ffffff"], -14, 12, 1]],
  },
  berserker: {
    ciel: ["#190508", "#6e1414", "#ff5a24"],
    couches: [["volcan", 120, "#2a0a10", "#ff8a2e"], ["eclair", 26, "#ffd0b0", 1.9], ["points", 60, ["#ff5a24", "#ffc247", "#ff2f45"], 8, -38, 2]],
  },
  doublehache: {
    ciel: ["#12060c", "#4a1020", "#c0303a"],
    couches: [["astre", 60, 46, 28, "#ff8080"], ["eclair", 3.1, "#ffe0e0", 30], ["relief", 104, 40, "#260a14", 23],
      ["relief", 124, 18, "#14050a", 6], ["traits", 36, "#ffc0c0", 40, 120, 4]],
  },
  masse: {
    ciel: ["#241a30", "#6b4038", "#e8964a"],
    couches: [["engrenage", 18, 34, 22, "#4a2c38", .4], ["engrenage", 98, 46, 34, "#3d2433", -.26], ["engrenage", 30, 104, 28, "#2c1a2b", .32],
      ["points", 34, ["#ffd773", "#ff9d3c"], -30, 40, 1]],
  },
  massue: {
    ciel: ["#081433", "#1c3f86", "#63a7f0"],
    couches: [["nuages", 24, "#12295c", 10], ["eclair", 34, "#f0fbff", 1.5], ["eclair", 92, "#9fe0ff", 2.3], ["relief", 118, 24, "#0c1d47", 17],
      ["anneaux", 60, 118, 3, 70, "#8fd6ff", .6]],
  },
  tambour: {
    ciel: ["#1a0f08", "#5a3418", "#e0a040"],
    couches: [["rayons", 60, 62, 8, "#ffe27a", .1], ["colonnes", "#2c1810", "#ffd06a"],
      ["anneaux", 60, 62, 4, 90, "#fff2b0", .7], ["points", 20, ["#ffe27a", "#fff6db"], 0, -16, 2]],
  },
  tonfa: {
    ciel: ["#f0d9a8", "#f7b27a", "#e8634a"],
    couches: [["astre", 60, 58, 34, "#d8313c"], ["bambous", "#4f8a4a", "#2c5a3c"], ["points", 18, ["#6fae58", "#3f7a48"], 12, 18, 2]],
  },
  matraque: {
    ciel: ["#07061f", "#2a1a66", "#8a3fe0"],
    couches: [["ville", 118, 74, "#0d0a2c", "#38deff", 12], ["gyrophares", "#ff2f6a", "#38a8ff"], ["traits", 24, "#8fa8ff", -10, 150, 5]],
  },
  tonfadente: {
    ciel: ["#0e0a24", "#3a2466", "#b886f0"],
    couches: [["astre", 34, 32, 15, "#f3e8ff"], ["bambous", "#2a1a52", "#140c30"],
      ["traits", 30, "#d5a4ff", -18, 170, 6], ["points", 16, ["#ffffff", "#d5a4ff"], -30, 60, 1]],
  },
  pistolet: {
    ciel: ["#23305e", "#4a6aa8", "#c9dcf2"],
    couches: [["cible", 60, 62, 46], ["points", 16, ["#ffffff", "#ffdb76"], 10, -8, 1]],
  },
  minigun: {
    ciel: ["#1f0f1a", "#7a2c1c", "#ffa238"],
    couches: [["relief", 112, 20, "#3a1620", 19], ["traits", 30, "#fff0a0", 260, -22, 22], ["douilles", 22, "#ffca52", "#a0562c"]],
  },
  rpg: {
    ciel: ["#150b24", "#6a1f3c", "#ff7a3c"],
    couches: [["ville", 112, 44, "#200d22", "#ffb84d", 5], ["explosions", 4, ["#c9302c", "#ff8a2e", "#fff0a0"], 18], ["fusees", 3, "#fff6db", "#ff8a2e"]],
  },
  mp5: {
    ciel: ["#0a1424", "#1e4258", "#4fa3a0"],
    couches: [["ville", 116, 62, "#0b1a2a", "#ffe08a", 7], ["traits", 12, "#ffe08a", 220, 0, 12], ["traits", 34, "#78b8c4", -18, 190, 6]],
  },
  assaut: {
    ciel: ["#13301e", "#3f7a36", "#d5e07a"],
    couches: [["astre", 84, 44, 22, "#fbffc4"], ["palmiers", 124, "#1d4a2a"], ["relief", 128, 12, "#0d2416", 10], ["traits", 12, "#f6ff9c", 200, -14, 14]],
  },
  mitrailleuse: {
    ciel: ["#141835", "#474281", "#ff9472"],
    couches: [["ville", 116, 52, "#1c1638", "#ffc268", 6], ["traits", 18, "#ffea98", 240, -18, 18], ["douilles", 14, "#ffcd68", "#96502b"]],
  },
  explosif: {
    ciel: ["#27142c", "#8d3833", "#ffbc61"],
    couches: [["relief", 114, 22, "#351932", 16], ["explosions", 3, ["#cb3827", "#ff9330", "#fff4a8"], 10]],
  },
  magma: {
    ciel: ["#170d32", "#ae2242", "#ffad36"],
    couches: [["astre", 86, 35, 18, "#ffcb68"], ["volcan", 123, "#290f2a", "#ff601b"],
      ["points", 48, ["#ff5a14", "#ffed80"], 14, -52, 2]],
  },
  magnum: {
    ciel: ["#5a1f4a", "#e0563c", "#ffd470"],
    couches: [["astre", 60, 72, 32, "#fff0a8"], ["relief", 98, 20, "#9c3a3c", 22], ["cactus", 112, "#3d1a35"], ["points", 18, ["#ffe0a0"], 34, 2, 1]],
  },
  grenade: {
    ciel: ["#1c2420", "#4d5a34", "#e0b050"],
    couches: [["explosions", 6, ["#7a3020", "#f08030", "#ffe890"], 15], ["relief", 120, 16, "#1a2418", 14], ["points", 36, ["#e8c070", "#6a5a38"], 10, -30, 2]],
  },
  carabine: {
    ciel: ["#3a2350", "#c9604a", "#ffcf7a"],
    couches: [["oiseaux", 6, "#2b1838"], ["relief", 100, 26, "#7a3a4a", 16], ["sapins", 128, 40, "#2e1a36", 6], ["points", 14, ["#ffe9a0"], 4, -6, 1]],
  },
  precision: {
    ciel: ["#050d1c", "#12324a", "#3f8a86"],
    couches: [["astre", 92, 28, 11, "#e6fff4"], ["relief", 100, 34, "#0f2c3c", 25], ["sapins", 130, 34, "#071820", 3], ["viseur", 60, 62, 48, "#6dffd0"]],
  },
  antimateriel: {
    ciel: ["#05020f", "#1f0a44", "#5a1f9c"],
    couches: [["points", 50, ["#ffffff", "#c9a6ff"], 3, 0, 1], ["astre", 60, 60, 30, "#8a3fe0"], ["astre", 60, 60, 25, "#0a0418"],
      ["spirale", 60, 60, 56, ["#ff7ae0", "#b06bff", "#38deff"]], ["anneaux", 60, 60, 3, 80, "#d65cff", .7]],
  },
};

function hasardFixe(numero) {
  // Donne toujours la même valeur entre 0 et 1 pour un numéro. Le décor ne saute donc pas d’une image à l’autre.
  const valeur = Math.sin(numero * 127.1 + 11.7) * 43758.5453;
  return valeur - Math.floor(valeur);
}

function boucler(valeur, limite) {
  // Fait revenir de l’autre côté ce qui sort du tableau, avec 8 pixels de marge.
  const tour = limite + 16;
  return ((valeur % tour) + tour) % tour - 8;
}

function disque(g, x, y, rayon, couleur) {
  // Remplit un cercle ligne par ligne pour garder un bord net.
  g.fillStyle = couleur;
  for (let dy = -rayon; dy <= rayon; dy++) {
    const demi = Math.round(Math.sqrt(rayon * rayon - dy * dy));
    g.fillRect(Math.round(x) - demi, Math.round(y) + dy, demi * 2, 1);
  }
}

function cercle(g, x, y, rayon, couleur, aplati = 1) {
  // Trace un anneau en petits carrés. Un aplatissement de .3 le couche sur le sol.
  g.fillStyle = couleur;
  const nombre = Math.max(12, Math.round(rayon * 5));
  for (let i = 0; i < nombre; i++) {
    const angle = i * 2 * Math.PI / nombre;
    g.fillRect(Math.round(x + Math.cos(angle) * rayon), Math.round(y + Math.sin(angle) * rayon * aplati), 2, 2);
  }
}

function ligne(g, x1, y1, x2, y2, couleur, epaisseur = 1) {
  // Relie deux points avec des carrés sans lissage.
  g.fillStyle = couleur;
  const pas = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1))));
  for (let i = 0; i <= pas; i++) {
    g.fillRect(Math.round(x1 + (x2 - x1) * i / pas), Math.round(y1 + (y2 - y1) * i / pas), epaisseur, epaisseur);
  }
}

// Chaque couche reçoit le pinceau g et le temps t en secondes, puis ses propres réglages.
const couchesTableau = {
  astre(g, t, x, y, rayon, couleur) {
    // Dessine une lune, un soleil ou un disque sombre pour une éclipse.
    g.globalAlpha = .22;
    disque(g, x, y, rayon + 5 + Math.round(Math.sin(t * 2)), couleur);
    g.globalAlpha = 1;
    disque(g, x, y, rayon, couleur);
  },
  stores(g, t, y, rayon, couleur) {
    // Découpe le bas du soleil en bandes qui descendent.
    g.fillStyle = couleur;
    for (let i = 0; i < 5; i++) {
      const bande = (i * 7 + t * 5) % 35;
      const demi = Math.round(Math.sqrt(Math.max(0, rayon * rayon - (bande - 4) ** 2)));
      g.fillRect(60 - demi, Math.round(y - 4 + bande), demi * 2, 1 + Math.floor(bande / 10));
    }
  },
  rayons(g, t, x, y, nombre, couleur, vitesse) {
    // Fait tourner des rayons de lumière par blocs de deux pixels.
    g.fillStyle = couleur;
    g.globalAlpha = .34;
    for (let py = 0; py < hauteurTableau; py += 2) {
      for (let px = 0; px < largeurTableau; px += 2) {
        const tour = Math.atan2(py - y, px - x) / (2 * Math.PI) + 1 + t * vitesse / nombre;
        if (tour * nombre % 1 < .5) g.fillRect(px, py, 2, 2);
      }
    }
    g.globalAlpha = 1;
  },
  relief(g, t, base, hauteur, couleur, graine) {
    // Dessine une chaîne de montagnes ou des collines.
    g.fillStyle = couleur;
    for (let x = 0; x < largeurTableau; x += 2) {
      const grand = Math.abs((x + graine * 17) % 64 - 32) / 32;
      const petit = Math.abs((x + graine * 7) % 22 - 11) / 11;
      const haut = Math.round(base - hauteur * (.72 * grand + .28 * petit));
      g.fillRect(x, haut, 2, hauteurTableau - haut);
    }
  },
  ville(g, t, base, hauteur, couleur, lumiere, graine) {
    // Aligne des immeubles dont quelques fenêtres clignotent.
    let x = -3;
    for (let i = 0; x < largeurTableau; i++) {
      const largeur = 9 + Math.floor(hasardFixe(graine + i) * 10);
      const haut = Math.round(base - hauteur * (.35 + .65 * hasardFixe(graine * 3 + i)));
      g.fillStyle = couleur;
      g.fillRect(x, haut, largeur, hauteurTableau - haut);
      g.fillStyle = lumiere;
      for (let y = haut + 3; y < base; y += 5) {
        for (let fx = x + 2; fx < x + largeur - 2; fx += 4) {
          const numero = graine + fx * 7 + y * 13;
          if (hasardFixe(numero + Math.floor(t * .7 + hasardFixe(numero))) > .62) g.fillRect(fx, y, 2, 2);
        }
      }
      x += largeur;
    }
  },
  tours(g, t, base, couleur, lumiere) {
    // Dessine un château et ses deux bannières au vent.
    g.fillStyle = couleur;
    g.fillRect(0, base - 16, largeurTableau, 60);
    for (const [x, largeur, haut] of [[4, 18, 62], [98, 18, 54], [30, 14, 36], [78, 14, 32]]) {
      g.fillStyle = couleur;
      g.fillRect(x, base - haut, largeur, haut);
      for (let cx = x - 2; cx < x + largeur; cx += 6) g.fillRect(cx, base - haut - 4, 4, 6);
      g.fillStyle = lumiere;
      g.fillRect(x + largeur / 2 - 1, base - haut + 10, 3, 6);
      if (largeur < 18) continue;
      ligne(g, x + 9, base - haut - 18, x + 9, base - haut - 4, couleur);
      g.fillStyle = "#e0483c";
      for (let i = 0; i < 11; i++) {
        g.fillRect(x + 10 + i, Math.round(base - haut - 18 + Math.sin(t * 6 - i * .7)), 1, 6 - Math.floor(i / 3));
      }
    }
  },
  sapins(g, t, base, hauteur, couleur, graine) {
    // Plante une rangée de sapins qui bougent à peine.
    g.fillStyle = couleur;
    g.fillRect(0, base - 4, largeurTableau, hauteurTableau);
    for (let i = 0; i < 9; i++) {
      const x = i * 15 + hasardFixe(graine + i) * 8 - 4;
      const taille = Math.round(hauteur * (.6 + .4 * hasardFixe(graine * 5 + i)));
      for (let y = 0; y < taille; y++) {
        const demi = 1 + Math.floor(y % 12 * .4 + y * .09);
        const vent = Math.round(Math.sin(t * 1.5 + i) * (1 - y / taille));
        g.fillRect(Math.round(x) - demi + vent, base - taille + y, demi * 2, 1);
      }
    }
  },
  palmiers(g, t, base, couleur) {
    // Penche trois palmiers dont les feuilles suivent le vent.
    for (const [x, hauteur, sens] of [[8, 74, 1], [112, 88, -1], [94, 50, 1]]) {
      const hautX = x + sens * 9;
      ligne(g, x, base, hautX, base - hauteur, couleur, 4);
      for (let i = 0; i < 7; i++) {
        const angle = Math.PI + i * Math.PI / 6 + Math.sin(t * 1.6 + i) * .06;
        const boutX = hautX + Math.cos(angle) * 14;
        const boutY = base - hauteur + Math.sin(angle) * 9;
        ligne(g, hautX, base - hauteur, boutX, boutY, couleur, 3);
        ligne(g, boutX, boutY, boutX + Math.cos(angle) * 8, boutY + 8, couleur, 2);
      }
    }
  },
  bambous(g, t, clair, sombre) {
    // Dresse des tiges de bambou de chaque côté du soleil.
    for (const [x, largeur] of [[3, 7], [16, 5], [98, 5], [108, 8]]) {
      const vent = Math.round(Math.sin(t + x) * 1.2);
      g.fillStyle = clair;
      g.fillRect(x + vent, 0, largeur, hauteurTableau);
      g.fillStyle = sombre;
      g.fillRect(x + vent + largeur - 2, 0, 2, hauteurTableau);
      for (let y = x % 17; y < hauteurTableau; y += 26) g.fillRect(x + vent - 1, y, largeur + 2, 2);
    }
  },
  cactus(g, t, base, couleur) {
    // Pose deux cactus et le sol du désert devant le soleil couchant.
    g.fillStyle = couleur;
    g.fillRect(0, base, largeurTableau, hauteurTableau);
    for (const [x, hauteur] of [[17, 46], [102, 34]]) {
      const bras = Math.round(hauteur * .3);
      g.fillRect(x - 3, base - hauteur, 7, hauteur);
      g.fillRect(x - 13, base - bras * 2, 12, 5);
      g.fillRect(x - 13, base - bras * 3 + 2, 5, bras);
      g.fillRect(x + 2, base - bras - 4, 12, 5);
      g.fillRect(x + 9, base - bras * 2 - 2, 5, bras);
    }
  },
  nuages(g, t, y, couleur, vitesse) {
    // Fait passer des nuages ronds sur toute la largeur.
    for (let i = 0; i < 6; i++) {
      const x = boucler(i * 29 + t * vitesse, largeurTableau + 34) - 17;
      disque(g, x, y + i % 3 * 5, 11, couleur);
      disque(g, x + 13, y + 4 + i % 2 * 4, 8, couleur);
      disque(g, x - 12, y + 5, 7, couleur);
    }
  },
  aurore(g, t, y, couleurs) {
    // Ondule deux rideaux de lumière au-dessus des montagnes.
    for (let i = 0; i < couleurs.length; i++) {
      g.fillStyle = couleurs[i];
      for (let x = 0; x < largeurTableau; x += 2) {
        const haut = y + i * 13 + Math.round(Math.sin(x * .06 + t * .9 + i * 2) * 9);
        for (let bande = 0; bande < 4; bande++) {
          g.globalAlpha = .55 - bande * .13;
          g.fillRect(x, haut - bande * 7, 2, 7);
        }
      }
    }
    g.globalAlpha = 1;
  },
  mer(g, t, horizon, couleur, reflet) {
    // Étend la mer et fait scintiller le soleil dessus.
    g.fillStyle = couleur;
    g.fillRect(0, horizon, largeurTableau, hauteurTableau);
    g.fillStyle = reflet;
    for (let i = 0; i < 26; i++) {
      const largeur = 4 + hasardFixe(i + Math.floor(t * 4)) * (6 + i);
      const x = 34 - largeur / 2 + (hasardFixe(i * 3) - .5) * i;
      g.fillRect(Math.round(x), Math.round(horizon + 2 + i * 1.6), Math.round(largeur), 1);
    }
  },
  volcan(g, t, base, couleur, lave) {
    // Dresse un volcan et fait couler la lave depuis son cratère.
    for (let y = 0; y < 64; y++) {
      const demi = 11 + Math.round(y * .85);
      g.fillStyle = couleur;
      g.fillRect(60 - demi, base - 64 + y, demi * 2, 1);
      g.fillStyle = lave;
      if (y < 4) g.fillRect(51, base - 64 + y, 18, 1);
      // Décaler les trous vers le bas donne l’impression que la lave avance.
      if ((y + 64 - Math.floor(t * 16) % 64) % 16 > 11) continue;
      for (const pente of [-.5, .1, .62]) {
        g.fillRect(Math.round(60 + pente * y + Math.sin(y * .3) * 2), base - 64 + y, 3, 1);
      }
    }
    g.fillStyle = couleur;
    g.fillRect(0, base, largeurTableau, hauteurTableau);
  },
  flammes(g, t, base, hauteur, couleurs, debut, fin) {
    // Superpose trois rideaux de feu, du plus sombre au plus clair.
    for (let i = 0; i < couleurs.length; i++) {
      g.fillStyle = couleurs[i];
      for (let x = debut; x < fin; x += 2) {
        const onde = .5 + .28 * Math.sin(x * .21 + t * 4 + i * 2) + .22 * Math.sin(x * .47 - t * 6.5 + i);
        const haut = Math.round(hauteur * (1 - i * .3) * onde);
        g.fillRect(x, base - haut, 2, haut);
      }
    }
  },
  cristaux(g, t, base, hauteur, couleurs, debut, fin) {
    // Fait pousser des pointes de glace dont une face brille.
    for (let x = debut; x < fin; x += 11) {
      const taille = Math.round(hauteur * (.4 + .6 * hasardFixe(x + 3)));
      for (let y = 0; y < taille; y++) {
        const demi = Math.min(7, 1 + Math.floor(y * .22));
        g.fillStyle = couleurs[0];
        g.fillRect(x + 6 - demi, base - taille + y, demi * 2, 1);
        g.fillStyle = couleurs[1];
        g.fillRect(x + 6 - demi, base - taille + y, Math.ceil(demi * .7), 1);
      }
      if (hasardFixe(x + Math.floor(t * 3)) > .7) {
        ligne(g, x + 2, base - taille, x + 10, base - taille, "#ffffff");
        ligne(g, x + 6, base - taille - 4, x + 6, base - taille + 4, "#ffffff");
      }
    }
  },
  lamesPlantees(g, t, base, couleur) {
    // Plante des épées géantes dans le champ de bataille.
    for (const [x, hauteur, pente] of [[14, 58, 5], [32, 34, -4], [88, 40, 5], [108, 66, -6]]) {
      ligne(g, x, base, x + pente, base - hauteur, couleur, 5);
      ligne(g, x + pente - 6, base - hauteur + 12, x + pente + 8, base - hauteur + 12, couleur, 3);
      disque(g, x + pente + 2, base - hauteur - 2, 3, couleur);
    }
  },
  points(g, t, nombre, couleurs, vx, vy, taille) {
    // Déplace des flocons, des pétales, des braises ou des étincelles selon leur vitesse.
    for (let i = 0; i < nombre; i++) {
      const allure = .6 + .8 * hasardFixe(i + 40);
      const x = boucler(hasardFixe(i) * 136 + vx * allure * t + Math.sin(t * 2 + i) * 3, largeurTableau);
      const y = boucler(hasardFixe(i + 90) * 148 + vy * allure * t, hauteurTableau);
      const cote = Math.max(1, Math.round(taille * (.6 + .6 * hasardFixe(i + 20))));
      g.fillStyle = couleurs[i % couleurs.length];
      g.fillRect(Math.round(x), Math.round(y), cote, cote);
    }
  },
  traits(g, t, nombre, couleur, vx, vy, longueur) {
    // Trace la pluie ou des balles dans le sens de leur vitesse.
    const vitesse = Math.hypot(vx, vy);
    for (let i = 0; i < nombre; i++) {
      const x = boucler(hasardFixe(i + 7) * 136 + vx * t, largeurTableau);
      const y = boucler(hasardFixe(i + 61) * 148 + vy * t, hauteurTableau);
      ligne(g, x, y, x - vx / vitesse * longueur, y - vy / vitesse * longueur, couleur);
    }
  },
  anneaux(g, t, x, y, nombre, rayon, couleur, vitesse) {
    // Propage des ondes qui s’effacent en grandissant. Près du sol, elles sont aplaties.
    for (let i = 0; i < nombre; i++) {
      const age = (i / nombre + t * vitesse) % 1;
      g.globalAlpha = 1 - age;
      cercle(g, x, y, rayon * age + 2, couleur, y > 100 ? .34 : 1);
    }
    g.globalAlpha = 1;
  },
  spirale(g, t, x, y, rayon, couleurs) {
    // Enroule des éclats colorés autour de l’arme.
    for (let i = 0; i < 72; i++) {
      const part = i / 72;
      const angle = part * 7 + t * 2.4 + i % 3 * 2 * Math.PI / 3;
      const cote = part > .6 ? 3 : 2;
      g.fillStyle = couleurs[i % couleurs.length];
      g.fillRect(Math.round(x + Math.cos(angle) * rayon * part), Math.round(y + Math.sin(angle) * rayon * part), cote, cote);
    }
  },
  eclair(g, t, x, couleur, periode) {
    // Illumine doucement le ciel puis trace une ligne brisée pendant un court instant.
    const age = t % periode;
    if (age > .34) return;
    g.fillStyle = couleur;
    g.globalAlpha = .16;
    g.fillRect(0, 0, largeurTableau, hauteurTableau);
    g.globalAlpha = 1;
    const graine = Math.floor(t / periode) * 13;
    let depart = x;
    for (let i = 0; i < 9; i++) {
      const arrivee = x + (hasardFixe(graine + i) - .5) * 26;
      ligne(g, depart, i * 12, arrivee, (i + 1) * 12, couleur, i < 5 ? 3 : 2);
      depart = arrivee;
    }
  },
  grille(g, t, horizon, fond, couleur) {
    // Déroule un sol quadrillé vers le joueur.
    g.fillStyle = fond;
    g.fillRect(0, horizon, largeurTableau, hauteurTableau);
    for (let i = -6; i <= 6; i++) ligne(g, 60 + i * 7, horizon, 60 + i * 26, hauteurTableau, couleur);
    g.fillStyle = couleur;
    for (let i = 0; i < 6; i++) {
      const avance = (i + t * 1.6 % 1) / 6;
      g.fillRect(0, Math.round(horizon + 40 * avance * avance), largeurTableau, 1);
    }
  },
  engrenage(g, t, x, y, rayon, couleur, vitesse) {
    // Fait tourner une roue dentée autour de son axe en laiton.
    disque(g, x, y, rayon, couleur);
    for (let i = 0; i < 10; i++) {
      const angle = t * vitesse + i * Math.PI / 5;
      disque(g, x + Math.cos(angle) * (rayon + 2), y + Math.sin(angle) * (rayon + 2), Math.round(rayon * .17), couleur);
    }
    g.globalAlpha = .3;
    cercle(g, x, y, rayon * .68, "#ffca52");
    disque(g, x, y, Math.round(rayon * .3), "#ffca52");
    g.globalAlpha = 1;
  },
  fissures(g, t, base, sombre, clair) {
    // Ouvre dans le sol des crevasses dont la lueur bat lentement.
    for (const bout of [4, 30, 88, 116]) {
      let x = 60;
      let y = base - 6;
      for (let i = 1; i <= 5; i++) {
        const suivantX = 60 + (bout - 60) * i / 5;
        const suivantY = base - 6 + i * 3 + (hasardFixe(bout + i) - .5) * 8;
        ligne(g, x, y + 2, suivantX, suivantY + 2, sombre, 4);
        g.globalAlpha = .7 + .3 * Math.sin(t * 3);
        ligne(g, x, y, suivantX, suivantY, clair, 2);
        g.globalAlpha = 1;
        x = suivantX;
        y = suivantY;
      }
    }
  },
  projecteurs(g, t, couleur) {
    // Balaye le stade avec les faisceaux de deux projecteurs.
    g.globalAlpha = .26;
    for (const [x, sens] of [[8, 1], [112, -1]]) {
      const fin = 60 + sens * Math.sin(t * .9) * 26;
      for (let y = 8; y < hauteurTableau; y++) {
        const avance = (y - 8) / (hauteurTableau - 8);
        const demi = 3 + avance * 24;
        g.fillStyle = couleur;
        g.fillRect(Math.round(x + (fin - x) * avance - demi), y, Math.round(demi * 2), 1);
      }
    }
    g.globalAlpha = 1;
    for (const x of [8, 112]) disque(g, x, 8, 6, couleur);
  },
  gradins(g, t, haut, couleur) {
    // Remplit les gradins de spectateurs qui sautent tour à tour.
    const habits = ["#ffb84d", "#e0683c", "#f2e2b8", "#58b8a0"];
    for (let rang = 0; rang < 5; rang++) {
      const y = haut + rang * 11;
      g.fillStyle = couleur;
      g.fillRect(0, y, largeurTableau, hauteurTableau);
      g.globalAlpha = .5 + rang * .1;
      for (let x = rang % 2 * 4; x < largeurTableau; x += 8) {
        const saut = Math.sin(t * 6 - x * .12 + rang) > .5 ? 2 : 0;
        g.fillStyle = habits[Math.floor(hasardFixe(x + rang * 31) * 4)];
        g.fillRect(x, y - 4 - saut, 4, 4);
      }
      g.globalAlpha = 1;
    }
  },
  balles(g, t, nombre, couleur, couture) {
    // Envoie des balles de baseball en cloche.
    for (let i = 0; i < nombre; i++) {
      const age = (t * .45 + i / nombre) % 1;
      const x = -6 + 132 * age;
      const y = 84 - 190 * age * (1 - age) + i * 16;
      disque(g, x, y, 4, couleur);
      g.fillStyle = couture;
      g.fillRect(Math.round(x) - 1, Math.round(y) - 2, 1, 5);
    }
  },
  gyrophares(g, t, rouge, bleu) {
    // Éclaire tour à tour un côté de la rue en rouge puis l’autre en bleu, sans clignoter brutalement.
    const part = .5 + .5 * Math.sin(t * 4);
    for (const [x, couleur, force] of [[14, rouge, part], [106, bleu, 1 - part]]) {
      g.globalAlpha = .36 * force;
      disque(g, x, 112, 40, couleur);
      g.globalAlpha = .7 * force;
      disque(g, x, 112, 18, couleur);
    }
    g.globalAlpha = 1;
  },
  cible(g, t, x, y, rayon) {
    // Pose une cible de tir et y ouvre les impacts un par un.
    const couleurs = ["#fff6db", "#e0483c", "#fff6db", "#e0483c", "#ffca52"];
    for (let i = 0; i < couleurs.length; i++) disque(g, x, y, Math.round(rayon * (1 - i * .2)), couleurs[i]);
    const impacts = Math.floor(t * 2.5) % 9;
    for (let i = 0; i < impacts; i++) {
      const px = x + (hasardFixe(i + 2) - .5) * 60;
      const py = y + (hasardFixe(i + 33) - .5) * 60;
      disque(g, px, py, 3, "#8a5a4a");
      disque(g, px, py, 2, "#1a1230");
    }
  },
  viseur(g, t, x, y, rayon, couleur) {
    // Fait dériver la lunette de visée autour de l’arme.
    const centre = x + Math.round(Math.sin(t * .9) * 4);
    g.globalAlpha = .85;
    cercle(g, centre, y, rayon, couleur);
    cercle(g, centre, y, rayon * .55, couleur);
    ligne(g, centre - rayon - 8, y, centre + rayon + 8, y, couleur);
    ligne(g, centre, y - rayon - 8, centre, y + rayon + 8, couleur);
    for (let i = -4; i <= 4; i++) g.fillRect(centre + i * 10, y - 3, 1, 7);
    g.globalAlpha = 1;
  },
  douilles(g, t, nombre, clair, sombre) {
    // Fait retomber les douilles éjectées par le canon.
    for (let i = 0; i < nombre; i++) {
      const age = (t * .9 + hasardFixe(i)) % 1;
      const x = Math.round(40 - age * (20 + 50 * hasardFixe(i + 9)) + 50 * hasardFixe(i + 70));
      const y = Math.round(70 - 60 * age + 130 * age * age);
      const couchee = Math.floor(t * 14 + i) % 2;
      g.fillStyle = clair;
      g.fillRect(x, y, couchee ? 5 : 2, couchee ? 2 : 5);
      g.fillStyle = sombre;
      g.fillRect(x, y, couchee ? 1 : 2, couchee ? 2 : 1);
    }
  },
  explosions(g, t, nombre, couleurs, rayon) {
    // Fait éclore des explosions décalées dans le temps.
    for (let i = 0; i < nombre; i++) {
      const tour = t * .8 + i / nombre;
      const numero = i * 11 + Math.floor(tour) * 5;
      const x = 12 + hasardFixe(numero) * 96;
      const y = 26 + hasardFixe(numero + 3) * 76;
      const ouverture = Math.sin(Math.PI * Math.min(1, tour % 1 * 1.5));
      for (let c = 0; c < couleurs.length; c++) {
        const taille = Math.round(rayon * (1 - c * .28) * ouverture);
        if (taille > 0) disque(g, x, y, taille, couleurs[c]);
      }
    }
  },
  fusees(g, t, nombre, couleur, flamme) {
    // Fait traverser le ciel à des roquettes suivies de leur fumée.
    for (let i = 0; i < nombre; i++) {
      const age = (t * .6 + i / nombre) % 1;
      const x = -10 + 150 * age;
      const y = 96 - 70 * age - i * 20;
      g.globalAlpha = .6;
      for (let f = 1; f < 7; f++) disque(g, x - f * 7, y + f * 3.3, Math.ceil(f * .7), f < 3 ? flamme : "#b89aa8");
      g.globalAlpha = 1;
      ligne(g, x - 5, y + 2, x + 4, y - 2, couleur, 4);
    }
  },
  nebuleuse(g, t, x, y, rayon, couleur) {
    // Pose un nuage de gaz tramé qui ondule lentement : plus dense au centre, effiloché au bord.
    g.fillStyle = couleur;
    g.globalAlpha = .4;
    for (let py = y - rayon; py < y + rayon; py += 2) {
      for (let px = x - rayon; px < x + rayon; px += 2) {
        const angle = Math.atan2(py - y, px - x);
        const distance = Math.hypot(px - x, py - y) / rayon + .18 * Math.sin(angle * 3 + t * .7);
        if (distance < 1 && hasardFixe(px * 7 + py * 13) > distance * distance) g.fillRect(px, py, 2, 2);
      }
    }
    g.globalAlpha = 1;
  },
  faille(g, t, lueur, coeur) {
    // Déchire le ciel d’une faille brisée dont la lueur respire.
    let x = -4;
    let y = 22;
    const force = .5 + .5 * Math.sin(t * 2.2);
    for (let i = 1; i <= 8; i++) {
      const suivantX = i * 16;
      const suivantY = 22 + i * 11 + (hasardFixe(i * 5) - .5) * 18;
      g.globalAlpha = .18 + .2 * force;
      ligne(g, x, y - 2, suivantX, suivantY - 2, lueur, 5);
      g.globalAlpha = 1;
      ligne(g, x, y, suivantX, suivantY, lueur, 2);
      ligne(g, x, y, suivantX, suivantY, coeur);
      x = suivantX;
      y = suivantY;
    }
  },
  oeilDragon(g, t, x, y, largeur, hauteur, couleur) {
    // Ouvre un œil de dragon dans le ciel. Il cligne toutes les cinq secondes.
    const cycle = t % 5;
    const ouverture = cycle < .3 ? Math.abs(cycle - .15) / .15 : 1;
    const demiHauteur = Math.max(1, Math.round(hauteur * ouverture));
    for (let dy = -demiHauteur; dy <= demiHauteur; dy++) {
      const demi = Math.round(largeur * (1 - (dy / (demiHauteur + 1)) ** 2));
      g.fillStyle = "#1a0508";
      g.fillRect(x - demi - 2, y + dy, demi * 2 + 4, 1);
      g.fillStyle = Math.abs(dy) > demiHauteur * .6 ? "#c2410f" : couleur;
      g.fillRect(x - demi, y + dy, demi * 2, 1);
    }
    if (ouverture < .5) return;
    // La pupille fendue suit lentement le joueur de gauche à droite.
    const regard = x + Math.round(Math.sin(t * .6) * 6);
    g.fillStyle = "#1a0508";
    for (let dy = -demiHauteur + 1; dy < demiHauteur; dy++) {
      const demi = Math.abs(dy) < demiHauteur * .5 ? 2 : 1;
      g.fillRect(regard - demi, y + dy, demi * 2, 1);
    }
    g.fillStyle = "#fff0a0";
    g.fillRect(regard + 5, y - 4, 2, 2);
  },
  colonnes(g, t, couleur, clair) {
    // Dresse deux grandes colonnes cannelées dont le chapiteau capte la lumière.
    for (const x of [2, 100]) {
      g.fillStyle = couleur;
      g.fillRect(x, 14, 18, hauteurTableau);
      g.fillRect(x - 3, 8, 24, 7);
      g.fillStyle = clair;
      g.fillRect(x - 3, 8, 24, 2);
      g.globalAlpha = .35;
      for (let cannelure = x + 3; cannelure < x + 17; cannelure += 5) g.fillRect(cannelure, 16, 1, hauteurTableau);
      g.globalAlpha = 1;
    }
  },
  oiseaux(g, t, nombre, couleur) {
    // Fait voler un groupe d’oiseaux dont les ailes battent.
    for (let i = 0; i < nombre; i++) {
      const x = boucler(i * 13 + t * 13, largeurTableau);
      const y = 22 + Math.abs(i - 2) * 7 + Math.sin(t + i) * 2;
      const aile = Math.sin(t * 9 + i) > 0 ? -3 : 2;
      ligne(g, x - 5, y + aile, x, y, couleur, 2);
      ligne(g, x, y, x + 5, y + aile, couleur, 2);
    }
  },
};

function peindreCiel(couleurs) {
  // Mélange trois couleurs de haut en bas avec une trame, sans dégradé lisse.
  const toile = document.createElement("canvas");
  toile.width = largeurTableau;
  toile.height = hauteurTableau;
  const g = toile.getContext("2d");
  // Cette grille décide quels pixels prennent en premier la couleur suivante.
  const trame = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let y = 0; y < hauteurTableau; y++) {
    const position = y / hauteurTableau * (couleurs.length - 1);
    const rang = Math.floor(position);
    for (let x = 0; x < largeurTableau; x++) {
      const suivante = position - rang > (trame[y % 4 * 4 + x % 4] + .5) / 16;
      g.fillStyle = couleurs[rang + (suivante ? 1 : 0)];
      g.fillRect(x, y, 1, 1);
    }
  }
  return toile;
}

function creerTableau(arme) {
  // Prépare la toile d’une arme. Le ciel ne change pas et n’est peint qu’une fois.
  const toile = document.createElement("canvas");
  toile.className = "decor-arme";
  toile.width = largeurTableau;
  toile.height = hauteurTableau;
  const modele = tableauxArmes[arme.id];
  return { toile, ciel: peindreCiel(modele.ciel), couches: modele.couches };
}

function dessinerTableau(tableau, temps) {
  // Redessine toutes les couches à l’instant donné en secondes.
  const g = tableau.toile.getContext("2d");
  g.drawImage(tableau.ciel, 0, 0);
  for (const [nom, ...reglages] of tableau.couches) couchesTableau[nom](g, temps, ...reglages);
}
