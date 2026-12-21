// Dessin de Nekhâros, dans le style d’Anubis : des volumes ombrés par aplats et cernés d’un trait sombre.
// Ils sont posés à chaque image sur les articulations de nekharos-corps.js. Rien n’est tourné après coup, donc les pixels restent nets.
const NEKHAROS_CONTOUR = couleurNekharos("#0e0814");

// Les six teintes vont de l’ombre au reflet. L’or et le tissu sont ceux d’Anubis.
const NEKHAROS_MATIERES = {
  lin: teintesNekharos(["#3f2130", "#7a4a35", "#b57f50", "#deb67e", "#f6dfae", "#fffbe4"]),
  peau: teintesNekharos(["#0d0a18", "#181229", "#291f42", "#40325f", "#63528c", "#ac9ad8"]),
  or: teintesNekharos(["#3a1c16", "#703c1a", "#b06a22", "#e4a034", "#ffd464", "#fff6c4"]),
  tissu: teintesNekharos(["#1d1122", "#2f1c34", "#462b46", "#62405a", "#825c70", "#a67d8c"]),
  turquoise: teintesNekharos(["#0f2c3a", "#17495a", "#1f7a80", "#3fb4b0", "#89ffd9", "#e4fff0"]),
  gemme: teintesNekharos(["#033a34", "#04634e", "#00a965", "#10d88c", "#76ffaf", "#f4ffce"]),
};

function couleurNekharos(code) {
  // Convertit une couleur #rrvvbb en nombre, dans l’ordre des octets d’une image du navigateur.
  const rouge = parseInt(code.slice(1, 3), 16);
  const vert = parseInt(code.slice(3, 5), 16);
  const bleu = parseInt(code.slice(5, 7), 16);
  return (255 << 24 | bleu << 16 | vert << 8 | rouge) >>> 0;
}

function teintesNekharos(codes) {
  // Prépare les teintes d’une matière.
  return codes.map(couleurNekharos);
}

function creerGrilleNekharos() {
  // Prépare une fois la grille de pixels et la toile qui la recopie dans le jeu.
  const { largeur, hauteur } = NEKHAROS_CASE;
  const toile = document.createElement("canvas");
  toile.width = largeur;
  toile.height = hauteur;
  const contexte = toile.getContext("2d");
  const image = contexte.createImageData(largeur, hauteur);
  return {
    toile, contexte, image, pixels: new Uint32Array(image.data.buffer),
    // Numéro du dernier membre peint sur chaque pixel.
    membres: new Uint32Array(largeur * hauteur), membre: 0,
    // Première et dernière ligne visibles de chaque colonne.
    haut: new Int16Array(largeur), bas: new Int16Array(largeur).fill(hauteur),
  };
}

function colorierNekharos(grille, x, y, couleur) {
  // Colorie un pixel s’il est dans la partie visible de sa colonne.
  if (x < 0 || x >= NEKHAROS_CASE.largeur || y < grille.haut[x] || y >= grille.bas[x]) return;
  grille.pixels[y * NEKHAROS_CASE.largeur + x] = couleur;
}

function peindreZoneNekharos(grille, centre, angle, rayon, choisir, hauteur = rayon) {
  // Parcourt un rectangle autour du centre. « choisir » reçoit la position dans le repère incliné et donne une couleur, ou null.
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  for (let y = Math.floor(centre.y - hauteur); y <= centre.y + hauteur; y++) {
    for (let x = Math.floor(centre.x - rayon); x <= centre.x + rayon; x++) {
      const dx = x + 0.5 - centre.x;
      const dy = y + 0.5 - centre.y;
      const couleur = choisir(dx * cos + dy * sin, dy * cos - dx * sin);
      if (couleur !== null) colorierNekharos(grille, x, y, couleur);
    }
  }
}

function volumeNekharos(a, b, rayons, matiere, options = {}) {
  // Décrit un volume arrondi entre deux points. Les rayons sont répartis de « a » vers « b ».
  return { a, b, rayons, matiere, ...options };
}

function poserVolumesNekharos(grille, volumes) {
  // Pose les volumes d’un même membre. Ils partagent un numéro et se fondent sans trait entre eux.
  grille.membre++;
  for (const volume of volumes) peindreVolumeNekharos(grille, volume);
}

function peindreVolumeNekharos(grille, volume) {
  // Peint le bord sombre et l’intérieur éclairé d’un volume. Le bord ne recouvre jamais son propre membre.
  const { a, b, rayons, matiere, repere, plat, rond } = volume;
  const teintes = NEKHAROS_MATIERES[matiere];
  const longueur = Math.sqrt((b.x - a.x) ** 2 + (b.y - a.y) ** 2) || 0.001;
  const axeX = (b.x - a.x) / longueur;
  const axeY = (b.y - a.y) / longueur;
  const marge = Math.max(...rayons) + 1.25;
  const gauche = Math.floor(Math.min(a.x, b.x) - marge);
  const droite = Math.max(a.x, b.x) + marge;
  const bas = Math.max(a.y, b.y) + marge;
  for (let ligne = Math.floor(Math.min(a.y, b.y) - marge); ligne <= bas; ligne++) {
    const y = ligne + 0.5 - a.y;
    let debut = gauche;
    let fin = droite;
    if (Math.abs(axeY) > 0.05) {
      // Sur un membre penché, saute les colonnes trop loin de l’axe.
      const milieu = a.x + y * axeX / axeY;
      const ecart = marge / Math.abs(axeY);
      debut = Math.max(gauche, Math.floor(milieu - ecart) - 1);
      fin = Math.min(droite, milieu + ecart + 1);
    }
    for (let colonne = debut; colonne <= fin; colonne++) {
      const x = colonne + 0.5 - a.x;
      // Place le point le long de l’axe (avance) et de côté, puis mesure sa distance à cet axe.
      const cote = y * axeX - x * axeY;
      const avance = x * axeX + y * axeY;
      const depasse = avance < 0 ? avance : avance > longueur ? avance - longueur : 0;
      const place = (avance - depasse) / longueur * (rayons.length - 1);
      const i = Math.min(rayons.length - 2, Math.floor(place));
      const rayon = rayons[i] + (rayons[i + 1] - rayons[i]) * (place - i);
      // Un bracelet a des bouts plats. Les muscles ont des bouts taillés à huit pans. Seul le crâne est rond.
      const largeur = Math.abs(cote);
      const bout = Math.abs(depasse);
      const coupe = plat ? bout : 0;
      let distance = plat ? largeur : Math.max(largeur, bout, 0.74 * (largeur + bout));
      if (rond) distance = Math.sqrt(largeur * largeur + bout * bout);
      if (distance >= rayon || coupe > 0) {
        if (distance < rayon + 1.25 && coupe < 1.25 && grille.membres[ligne * NEKHAROS_CASE.largeur + colonne] !== grille.membre) {
          colorierNekharos(grille, colonne, ligne, NEKHAROS_CONTOUR);
        }
        continue;
      }
      grille.membres[ligne * NEKHAROS_CASE.largeur + colonne] = grille.membre;
      let u = depasse / rayon;
      let v = cote / rayon;
      if (matiere === "peau") {
        u = facetteNekharos(u);
        v = facetteNekharos(v);
      }
      let lumiere = lumiereNekharos(u * axeX - v * axeY, u * axeY + v * axeX);
      // Un creux d’un pixel sépare les faisceaux de la peau nue, sauf sur les doigts, trop fins.
      if (matiere === "peau" && rayon > 5 && distance > rayon - 1) lumiere = Math.max(0, lumiere - 2);
      if (matiere === "lin") {
        const biais = repere ? repere(colonne, ligne) : avance + 0.45 * cote + 0.018 * cote * cote;
        colorierNekharos(grille, colonne, ligne, bandeletteNekharos(biais, lumiere));
      } else colorierNekharos(grille, colonne, ligne, teintes[lumiere]);
    }
  }
}

function lumiereNekharos(x, y) {
  // La lumière vient d’en haut à gauche, comme sur Anubis. Six paliers donnent des aplats au lieu d’un dégradé.
  const face = Math.sqrt(Math.max(0, 1 - x * x - y * y));
  const force = -0.48 * x - 0.6 * y + 0.64 * face;
  if (force > 0.955) return 5;
  if (force > 0.72) return 4;
  if (force > 0.36) return 3;
  if (force > 0.02) return 2;
  return force > -0.32 ? 1 : 0;
}

function facetteNekharos(ecart) {
  // Remplace l’arrondi d’un muscle par trois méplats de chaque côté : face, biseau et bord.
  const force = Math.abs(ecart);
  if (force < 0.24) return 0;
  return Math.sign(ecart) * (force < 0.66 ? 0.5 : 0.86);
}

// Faisceaux de chaque muscle de la peau nue. Départ puis arrivée : part de la longueur du membre et écart sur le côté.
// Les derniers nombres sont les rayons. Le côté positif est tourné vers le milieu du corps.
const NEKHAROS_MUSCLES = {
  bras: [[0, 0, 1, 0, 11, 11, 8], [0.25, -6, 0.9, -3, 4, 8, 4], [0.3, 5, 0.95, 3, 4, 9, 5]],
  epaule: [[-0.3, 0, 0.2, 0, 10, 14], [-0.25, 8, 0.6, 5, 7, 9, 2.5], [-0.25, -8, 0.6, -6, 7, 10, 2.5], [-0.35, 0, 0.8, 0, 7, 9, 2]],
  avantBras: [[0, 0, 1, 0, 9, 10, 8], [-0.05, -5, 0.75, -3, 5, 9, 3], [0, 5, 0.7, 3, 5, 8, 3]],
  cuisse: [[0, 0, 1, 0, 14, 14, 9], [0.05, -7, 0.92, -5, 7, 10, 4], [0.5, 7, 0.95, 5, 5, 8, 4], [-0.05, 1, 0.85, 0, 7, 9, 3]],
  mollet: [[0, 0, 1, 0, 9, 9, 7.5], [0.1, -5, 0.7, -3, 4, 8, 3], [0.1, 5, 0.62, 3, 4, 7, 3], [-0.06, 0, 0.06, 0, 6, 6]],
};

function musclerNekharos(a, b, nom, sens) {
  // Place les faisceaux d’un muscle entre deux articulations, en miroir pour l’autre côté du corps.
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const longueur = Math.hypot(dx, dy) || 1;
  const p = (t, cote) => ({ x: a.x + dx * t - dy / longueur * cote * sens, y: a.y + dy * t + dx / longueur * cote * sens });
  const volumes = [];
  for (const [t1, cote1, t2, cote2, ...rayons] of NEKHAROS_MUSCLES[nom]) {
    volumes.push(volumeNekharos(p(t1, cote1), p(t2, cote2), rayons, "peau"));
  }
  return volumes;
}

function bandeletteNekharos(biais, lumiere) {
  // Chaque bandelette fait onze pixels : une fente sombre, un bord clair, puis une ombre sous la bandelette suivante.
  const rang = Math.floor(biais / 11);
  const pli = biais - rang * 11;
  const { lin } = NEKHAROS_MATIERES;
  if (pli < 1.1) return lin[Math.max(0, lumiere - 3)];
  if (pli < 2.4) return lin[Math.min(5, lumiere + 1)];
  if (pli > 9) return lin[Math.max(0, lumiere - 1)];
  return lin[lumiere];
}

function pointTorseNekharos(pose, x, y) {
  // Place un point du torse, mesuré depuis le bassin, en suivant l’inclinaison et la respiration.
  const hauteur = y * (1 + pose.souffle / 56);
  const cos = Math.cos(pose.angle);
  const sin = Math.sin(pose.angle);
  return { x: pose.bassin.x + x * cos - hauteur * sin, y: pose.bassin.y + x * sin + hauteur * cos };
}

function dessinerTorseNekharos(grille, pose, nu) {
  // Assemble le ventre, les flancs et les pectoraux, puis pose le collier et la ceinture.
  const p = (x, y) => pointTorseNekharos(pose, x, y);
  const matiere = nu ? "peau" : "lin";
  const cos = Math.cos(pose.angle);
  const sin = Math.sin(pose.angle);
  const repere = (x, y) => {
    // Les bandelettes se croisent : elles montent vers la droite sur la poitrine et vers la gauche sur le ventre.
    const dx = x - pose.bassin.x;
    const dy = y - pose.bassin.y;
    const cote = dx * cos + dy * sin;
    const hauteur = dy * cos - dx * sin;
    return hauteur + (hauteur < -27 ? -0.32 : 0.38) * cote;
  };
  const volumes = [volumeNekharos(p(0, -32), p(0, -4), [29, 22, 19], matiere, { repere })];
  volumes.push(volumeNekharos(p(-14, -45), p(14, -45), [11, 14, 11], matiere, { repere }));
  for (const cote of [-1, 1]) {
    if (!nu) {
      volumes.push(volumeNekharos(p(cote * 10 + 1, -40), p(cote * 17 + 1, -42), [13.5, 13.5], matiere, { repere }));
      continue;
    }
    // Trapèze, flanc, trois rangs d’abdominaux puis pectoral, du plus profond au plus saillant.
    volumes.push(volumeNekharos(p(cote * 5, -60), p(cote * 24, -51), [5, 7, 4], matiere));
    volumes.push(volumeNekharos(p(cote * 22, -34), p(cote * 14, -5), [6, 7, 4], matiere));
    for (const y of [-6, -15, -24]) volumes.push(volumeNekharos(p(cote * 4, y), p(cote * 8, y - 1), [4.6, 4.4], matiere));
    volumes.push(volumeNekharos(p(cote * 7 + 1, -41), p(cote * 25 + 1, -46), [9.5, 12, 7], matiere));
  }
  poserVolumesNekharos(grille, volumes);
  dessinerCollierNekharos(grille, pose);
}

function dessinerCeintureNekharos(grille, pose) {
  // La ceinture bombée porte une boucle ronde, comme celle d’Anubis.
  const p = (x, y) => pointTorseNekharos(pose, x, y);
  const { or } = NEKHAROS_MATIERES;
  peindreZoneNekharos(grille, p(0, 0), pose.angle, 26, (x, y) => {
    // Ombre le ruban d’or du haut vers le bas et creuse une rainure toutes les sept cases.
    const bas = 5 - x * x / 220;
    if (Math.abs(x) > 23 || Math.abs(y + 0.5 - 2 + x * x / 220) > 6.2) return null;
    if (Math.abs(x) > 22 || Math.abs(y + 0.5 - 2 + x * x / 220) > 5.2) return NEKHAROS_CONTOUR;
    if (y > bas) return or[1];
    if (Math.abs(Math.abs(x) - 15) < 0.6) return or[1];
    if (y < bas - 6.5) return or[x < 6 ? 5 : 4];
    return x < -4 ? or[4] : x < 12 ? or[3] : or[2];
  }, 10 + 24 * Math.abs(Math.sin(pose.angle)));
  poserVolumesNekharos(grille, [volumeNekharos(p(0, 1), p(0, 2), [7.5, 7.5], "or")]);
  poserVolumesNekharos(grille, [volumeNekharos(p(0, 1), p(0, 2), [4, 4], "turquoise")]);
}

function dessinerCollierNekharos(grille, pose) {
  // Pose les rangs du collier en demi-lune : or, perles turquoise, or. La teinte suit l’arrondi des épaules.
  const { or, turquoise } = NEKHAROS_MATIERES;
  peindreZoneNekharos(grille, pointTorseNekharos(pose, 2, -62), pose.angle, 34, (x, y) => {
    const rang = Math.sqrt(x * x / 784 + y * y / 529);
    if (y < -3 || rang > 1.05) return null;
    if (rang > 1 || y < -2) return NEKHAROS_CONTOUR;
    const lumiere = x < -12 ? 5 : x < 4 ? 4 : x < 18 ? 3 : 2;
    if (rang > 0.86) return or[lumiere];
    if (rang > 0.82) return or[1];
    if (rang > 0.6) {
      const perle = (Math.atan2(y, x) * 11 + 40) % 2;
      return perle < 0.55 ? or[1] : turquoise[Math.max(1, lumiere - 1)];
    }
    if (rang > 0.56) return or[1];
    return or[Math.max(1, lumiere - 1)];
  });
}

// Détails du visage posés sur le crâne arrondi, tourné vers la droite. Le point laisse voir le volume.
const NEKHAROS_VISAGES = {
  lin: [
    "...............................",
    "..kkkkkkkkkkkkkkkkkkkkkkkkkkkk.",
    ".kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk",
    ".kkkkkkkkkrrrrkkkkkkkkrrrrkkkkk",
    ".kkkkkkkkrRyyRrkkkkkkrRyyRrkkkk",
    "..kkkkkkkrRRRRrkkkkkkrRRRRrkkk.",
    "....kkkkkkrrrrkkk..kkkrrrrkkk..",
    ".......kkkkkkkk.....kkkkkk.....",
  ],
  peau: [
    "...............................",
    "...kkkkkkk............kkkkkk...",
    "....kkkkkkkkk......kkkkkkkkk...",
    "....kkkvvkkkkkk..kkkkkkvvkkk...",
    "....kkvVGVvkkkk..kkkkvVGVvkk...",
    ".....kkvVVvvkk....kkvvVVvkk....",
    "......kkkkkkk..kk..kkkkkkk.....",
    "..............kkkk.............",
    "..............k..k.............",
    "...............................",
    ".......kkkkkkkkkkkkkkkkkkk.....",
    "......kktktktktktktktktktkk....",
    "......kktktktktktktktktktkk....",
    "......kkkkkkkkkkkkkkkkkkkkk....",
    "......kktktktktktktktktktkk....",
    ".......kkkkkkkkkkkkkkkkkkk.....",
  ],
};
// Le cobra se dresse au milieu du bandeau d’or. Les chiffres sont les teintes de l’or.
const NEKHAROS_COBRA = [
  "...kkkkk..",
  "..k55443k.",
  "..k5kk443k",
  "..k55433k.",
  "...k543k..",
  "..k55432k.",
  ".k5544332k",
  ".k5b44b32k",
  ".k5544332k",
  "..k55432k.",
  "...k543k..",
  "...k543k..",
  "...k543k..",
];
const NEKHAROS_ENCRES = {
  k: NEKHAROS_CONTOUR, r: couleurNekharos("#78180c"), R: couleurNekharos("#f83818"), y: couleurNekharos("#ffffe6"),
  v: couleurNekharos("#04634e"), V: couleurNekharos("#10d88c"), G: couleurNekharos("#f4ffce"), t: couleurNekharos("#d6c8a8"),
  b: NEKHAROS_MATIERES.turquoise[3], 2: NEKHAROS_MATIERES.or[2], 3: NEKHAROS_MATIERES.or[3], 4: NEKHAROS_MATIERES.or[4], 5: NEKHAROS_MATIERES.or[5],
};

function poserDessinNekharos(grille, centre, angle, dessin, encres = NEKHAROS_ENCRES) {
  // Copie un petit dessin écrit case par case, incliné autour de son centre.
  const largeur = dessin[0].length;
  peindreZoneNekharos(grille, centre, angle, Math.max(largeur, dessin.length) / 2 + 3, (x, y) => {
    const case_ = dessin[Math.floor(y + dessin.length / 2)]?.[Math.floor(x + largeur / 2)];
    return encres[case_] ?? null;
  });
}

function dessinerTeteNekharos(grille, pose, nu) {
  // Arrondit le crâne et la mâchoire, pose le regard puis le bandeau d’or et son cobra.
  const cou = pointTorseNekharos(pose, 3, -54);
  // La tête tourne par crans : ses yeux et ses dents gardent des lignes droites.
  const angle = Math.round((pose.angle + pose.cou) / 0.12) * 0.12;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const p = (x, y) => ({ x: cou.x + x * cos - y * sin, y: cou.y + x * sin + y * cos });
  const matiere = nu ? "peau" : "lin";
  const repere = (x, y) => (y - cou.y) * cos - (x - cou.x) * sin + 0.2 * (x - cou.x) + 4;
  const visage = [
    volumeNekharos(p(3, -8), p(6, -7), [12, 11], matiere, { repere }),
    volumeNekharos(p(-1, -21), p(2, -20), [16.5, 16], matiere, { repere, rond: true }),
  ];
  if (nu) visage.push(volumeNekharos(p(-1, -11), p(1, -10), [6, 5], matiere), volumeNekharos(p(13, -11), p(14, -10), [4.5, 4], matiere));
  poserVolumesNekharos(grille, visage);
  if (nu) poserDessinNekharos(grille, p(1.5, -15), angle, NEKHAROS_VISAGES.peau);
  else poserDessinNekharos(grille, p(1.5, -19), angle, NEKHAROS_VISAGES.lin);
  const { or } = NEKHAROS_MATIERES;
  peindreZoneNekharos(grille, p(-0.5, -21), angle, 21, (x, y) => {
    // Le bandeau fait le tour du crâne : il descend sur le front et remonte vers les tempes.
    const crane = Math.sqrt(x * x + y * y);
    const ligne = y + 12 - 5 * Math.sqrt(Math.max(0, 1 - x * x / 330));
    if (crane > 19.4 || ligne < -1 || ligne > 7) return null;
    if (crane > 18.2 || ligne < 0 || ligne > 6) return NEKHAROS_CONTOUR;
    if (ligne > 2.4 && ligne < 3.6) return or[1];
    const lumiere = x < -13 ? 3 : x < -4 ? 5 : x < 7 ? 4 : x < 13 ? 3 : 2;
    return or[ligne > 3 ? lumiere - 1 : lumiere];
  });
  poserDessinNekharos(grille, p(5, -37), angle, NEKHAROS_COBRA);
}

function basPagneNekharos(x, longueur) {
  // Le bas du tissu est déchiré : chaque lanière de quatre pixels a sa longueur.
  const dents = [9, 2, 6, 0, 0, 0, 0, 4, 1, 7];
  return longueur - (dents[Math.floor((x + 20) / 4)] ?? 9);
}

function pagneNekharos(x, y, longueur) {
  // Dit si un point est dans le tissu.
  return y >= 2 && Math.abs(x) < 19 - 3 * y / 56 && y < basPagneNekharos(x, longueur);
}

function dessinerPagneNekharos(grille, pose) {
  // Deux pans plissés encadrent une tresse d’or. Le tissu se décale ligne par ligne, sans tourner ses pixels.
  const { tissu, or } = NEKHAROS_MATIERES;
  const pente = Math.tan(-pose.angle * 0.35 + (pose.pagne || 0));
  const longueur = Math.min(58, 263 - pose.bassin.y);
  const centre = { x: pose.bassin.x, y: pose.bassin.y + 30 };
  peindreZoneNekharos(grille, centre, 0, 21 + 60 * Math.abs(pente), (px, py) => {
    const y = py + 30;
    const x = px + y * pente;
    if (!pagneNekharos(x, y, longueur)) {
      const bord = pagneNekharos(x - 1, y, longueur) || pagneNekharos(x + 1, y, longueur) || pagneNekharos(x, y - 1, longueur);
      return bord ? NEKHAROS_CONTOUR : null;
    }
    const cote = Math.abs(x);
    if (cote < 6.5) {
      // Les chevrons de la tresse s’éclairent à gauche.
      if (cote > 5.5) return NEKHAROS_CONTOUR;
      const maille = (y + cote * 0.9) % 6;
      if (maille < 1.2) return or[1];
      return or[maille < 3 ? (x < 0 ? 5 : 4) : (x < 0 ? 3 : 2)];
    }
    if (y + 3 >= basPagneNekharos(x, longueur)) return or[x < 0 ? 4 : 3];
    if (y < 8) return tissu[0];
    const plis = [1, 3, 4, 2, 1, 3, 3, 2, 0];
    return tissu[plis[Math.floor((x + 19 + y / 14) / 4.5) % plis.length]];
  }, 31);
}

function dessinerJambeNekharos(grille, pose, sens, nu) {
  // Relie la hanche, le genou et la cheville. Le talon reste sur la trajectoire donnée par le squelette.
  const hanche = { x: pose.bassin.x + sens * 14, y: pose.bassin.y + 9 };
  const pied = sens < 0 ? pose.arriere : pose.avant;
  const chute = pose.chute?.[sens < 0 ? 0 : 1] || 0;
  const matiere = nu ? "peau" : "lin";
  const genou = articulationNekharos(hanche, pied, 32, -sens);
  if (pose.marche) {
    // De trois quarts, le genou proche passe devant la hanche lorsque le talon décolle.
    const pli = Math.max(0, 249 - pied.y);
    deplacerPoseNekharos(genou, (hanche.x + pied.x) / 2 + 7 + sens * 5 + pli * 0.85,
      (hanche.y + pied.y) / 2, pose.marche);
  }
  // À genoux, la rotule touche le sol et le tibia se couche derrière la cuisse.
  if (chute) deplacerPoseNekharos(genou, genouAuSolNekharos(sens).x, genouAuSolNekharos(sens).y, chute);
  dessinerPiedNekharos(grille, pied, matiere);
  poserVolumesNekharos(grille, nu ? musclerNekharos(genou, pied, "mollet", sens) : [volumeNekharos(genou, pied, [11, 13.5, 9], matiere)]);
  if (chute < 0.5) poserBraceletNekharos(grille, genou, pied, 0.62, 0.98, 10.5);
  poserVolumesNekharos(grille, nu ? musclerNekharos(hanche, genou, "cuisse", sens) : [volumeNekharos(hanche, genou, [16, 17, 14, 11], matiere)]);
}

// Pied tourné vers la droite. Les chiffres sont les teintes du bandage ou de la peau, les lettres majuscules celles des orteils.
const NEKHAROS_PIED = [
  "..........55444333kk...........",
  "..........555444433333kk.......",
  "...kkkkkk55544444433333kk......",
  "..k554443k1111144444433332kk...",
  ".k5544433255551111114444332kk..",
  ".k54443322444555551111133322kk.",
  ".k444333214444444555555111122k.",
  ".k1114332134444444444555544321k",
  ".k5541112133444444444433kkkkkk.",
  ".k54444311kkkkk3333kkkkkkEFEEDk",
  ".k44444332kEDCkkkkkkEEDDkEEEDDk",
  ".k34444332kEDCkEEDCkEEDDkEEDDCk",
  ".kk3333322kDCBkEDCCkEDDCkEDDCCk",
  "..k2222211kgBBkgGCBkgGCBkGgDCBk",
  "..kkkkkkkkkkkkkkkkkkkkkkkkkkkkk",
];

function dessinerPiedNekharos(grille, pied, matiere) {
  // Pose le pied sous la cheville : talon bandé, cou-de-pied, puis quatre orteils aux griffes d’or.
  const teintes = NEKHAROS_MATIERES[matiere];
  const { peau, or } = NEKHAROS_MATIERES;
  const encres = {
    k: NEKHAROS_CONTOUR, 1: teintes[1], 2: teintes[2], 3: teintes[3], 4: teintes[4], 5: teintes[5],
    B: peau[1], C: peau[2], D: peau[3], E: peau[4], F: peau[5], g: or[4], G: or[5],
  };
  const angle = pied.angle || 0;
  const centre = {
    x: Math.round(pied.x) + 4.5 * Math.cos(angle) - 10.5 * Math.sin(angle),
    y: Math.round(pied.y) + 4.5 * Math.sin(angle) + 10.5 * Math.cos(angle),
  };
  poserDessinNekharos(grille, centre, angle, NEKHAROS_PIED, encres);
}

function poserBraceletNekharos(grille, a, b, debut, fin, rayon) {
  // Entoure une partie du membre d’un tube d’or, marqué d’un cartouche.
  const p = t => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  const longueur = Math.hypot(b.x - a.x, b.y - a.y) * (fin - debut);
  if (longueur < 4) return;
  poserVolumesNekharos(grille, [volumeNekharos(p(debut), p(fin), [rayon + 1, rayon], "or", { plat: true })]);
  if (longueur < 9) return;
  const { or, turquoise } = NEKHAROS_MATIERES;
  peindreZoneNekharos(grille, p((debut + fin) / 2), Math.atan2(b.y - a.y, b.x - a.x), rayon + 2, (x, y) => {
    // Deux rainures ferment le tube. Le cartouche reste au milieu.
    if (Math.abs(y) < rayon - 0.5 && Math.abs(Math.abs(x) - longueur / 2 + 2.2) < 0.6) return or[1];
    if (Math.abs(x) > 2.6 || Math.abs(y) > 4.6) return null;
    return Math.abs(x) > 1.6 || Math.abs(y) > 3.6 ? NEKHAROS_CONTOUR : turquoise[y < 0 ? 4 : 3];
  });
}

function dessinerBrasNekharos(grille, pose, sens, nu) {
  // Dessine le biceps puis l’épaule. Renvoie le coude, utilisé ensuite par l’avant-bras.
  const epaule = epauleNekharos(pose, sens);
  const main = sens < 0 ? pose.gauche : pose.droite;
  const coude = coudeNekharos(epaule, main, sens, pose);
  if (nu) {
    poserVolumesNekharos(grille, musclerNekharos(epaule, coude, "bras", sens));
    poserVolumesNekharos(grille, musclerNekharos(epaule, coude, "epaule", sens));
    return coude;
  }
  poserVolumesNekharos(grille, [volumeNekharos(epaule, coude, [13, 14, 11], "lin")]);
  // Le bandage de l’épaule s’affine vers le biceps au lieu de former une boule.
  const p = t => ({ x: epaule.x + (coude.x - epaule.x) * t, y: epaule.y + (coude.y - epaule.y) * t });
  poserVolumesNekharos(grille, [volumeNekharos(p(-0.15), p(0.5), [15, 17.5, 12], "lin")]);
  return coude;
}

function dessinerAvantBrasNekharos(grille, pose, sens, coude, boss, nu) {
  // Les poignets passent devant le torse pendant le revers et la préparation du coup de poing.
  const main = sens < 0 ? pose.gauche : pose.droite;
  if ((boss.geste === "garde" || pose.marche) && !nu) {
    const bout = { x: main.x + sens * 16 - 21 * (pose.marche || 0), y: main.y + 40 };
    rubanNekharos(grille, main, bout, boss.age + sens * 150, 6);
  }
  poserVolumesNekharos(grille, nu ? musclerNekharos(coude, main, "avantBras", sens) : [volumeNekharos(coude, main, [12, 14, 10], "lin")]);
  poserBraceletNekharos(grille, coude, main, 0.18, 0.66, 13);
  orienterMainNekharos(main, coude, sens, pose);
  if (!pose.prisePierre && !main.devant) dessinerMainNekharos(grille, main, nu);
}

// Paume, quatre doigts puis pouce de chaque vue : x et y du départ, x et y de l’arrivée, puis rayon du poignet et de la paume, ou rayon du doigt.
// La paume fait toujours face à l’écran : le pouce est vers l’extérieur bras baissé, au-dessus bras tendu et vers la tête bras levé.
const NEKHAROS_DOIGTS = {
  garde: [[0, -8, 0, 4, 9, 12], [-9, 11, -9, 5, 4.2], [-3, 13, -3, 5, 4.6], [3, 13, 3, 5, 4.6], [9, 11, 9, 5, 4.4], [12, -3, 3, 1, 4.4]],
  haute: [[0, 8, 0, -4, 9, 12], [9, -11, 9, -5, 4.2], [3, -13, 3, -5, 4.6], [-3, -13, -3, -5, 4.6], [-9, -11, -9, -5, 4.4], [-12, 3, -3, -1, 4.4]],
  direct: [[-8, 0, 4, 0, 9, 12], [11, 9, 5, 9, 4.2], [13, 3, 5, 3, 4.6], [13, -3, 5, -3, 4.6], [11, -9, 5, -9, 4.4], [-3, -12, 1, -3, 4.4]],
  ouverte: [[0, -8, 0, 5, 8, 11], [-9, 5, -16, 19, 3.8], [-4, 8, -7, 24, 4], [2, 8, 3, 25, 4.2], [8, 6, 12, 21, 4], [10, -2, 21, 7, 4.4]],
};

function dessinerMainNekharos(grille, main, nu) {
  // Pose la paume bandée puis les doigts un par un. Chaque doigt garde son propre contour.
  const cos = Math.cos(main.rotation);
  const sin = Math.sin(main.rotation);
  const placer = (x, y) => ({
    x: main.x + x * main.direction * cos - y * sin,
    y: main.y + x * main.direction * sin + y * cos,
  });
  NEKHAROS_DOIGTS[main.vue].forEach(([x1, y1, x2, y2, rayon, paume], i) => {
    const matiere = i > 0 || nu ? "peau" : "lin";
    const bout = paume ?? (main.vue === "ouverte" ? rayon - 1.4 : rayon);
    poserVolumesNekharos(grille, [volumeNekharos(placer(x1, y1), placer(x2, y2), [rayon, bout], matiere)]);
  });
}

function agripperNekharos(grille, main, sens) {
  // Le dos de la main reste sur la corniche. Les doigts se rabattent sur la face avant en serrant.
  if (main.decolle >= 0.45) {
    dessinerMainNekharos(grille, main, false);
    return;
  }
  const pression = 2 * main.pression;
  poserVolumesNekharos(grille, [volumeNekharos({ x: main.x - 3, y: main.y - 3 + pression },
    { x: main.x + 3, y: main.y - 3 + pression }, [12, 12], "lin")]);
  for (let i = 0; i < 4; i++) {
    const pli = progressionNekharos(main.serrage, [0.28, 0.1, 0, 0.06][i], 1);
    const x = main.x - sens * (i - 1.5) * (6.6 + 1.4 * (1 - pli));
    const y = main.y + [3, 1, 0, 1][i] + pression;
    poserVolumesNekharos(grille, [volumeNekharos({ x, y }, { x, y: y + 4 + [7, 11, 13, 11][i] * pli }, [4.8, 4.2], "peau")]);
  }
  poserVolumesNekharos(grille, [volumeNekharos({ x: main.x - sens * 12, y: main.y - 4 + pression },
    { x: main.x - sens * 17, y: main.y + 3 + pression }, [4.6, 4], "peau")]);
}

function tenirPierreNekharos(grille, pose) {
  // Les doigts se referment devant la pierre, puis s’ouvrent après le lancer.
  const { serrage } = pose.prisePierre;
  for (const cote of [-1, 1]) {
    const main = cote < 0 ? pose.gauche : pose.droite;
    poserVolumesNekharos(grille, [volumeNekharos({ x: main.x + cote * 3, y: main.y - 2 },
      { x: main.x + cote * 3, y: main.y + 3 }, [12, 12], "lin")]);
    for (let i = 0; i < 4; i++) {
      const y = main.y - 9 + 6 * i;
      const depart = { x: main.x - cote * 2, y };
      const arrivee = { x: main.x - cote * (10 + 3 * serrage), y: y - (1 - serrage) * (10 - 4 * i) };
      poserVolumesNekharos(grille, [volumeNekharos(depart, arrivee, [4.6, 4], "peau")]);
    }
  }
}

function dessinerGemmeNekharos(grille, pose, age) {
  // Taille la gemme en losange dans sa monture d’or. Un reflet la traverse régulièrement.
  const centre = pointTorseNekharos(pose, 5, -29);
  const { gemme, or } = NEKHAROS_MATIERES;
  const reflet = Math.floor(age / 55) % 42 - 12;
  peindreZoneNekharos(grille, centre, pose.angle, 21, (x, y) => {
    const bord = Math.abs(x) / 8 + Math.abs(y) / 12;
    if (bord > 1.6) return null;
    if (bord > 1.35) return NEKHAROS_CONTOUR;
    if (bord > 1) return x + y < 0 ? or[5] : or[2];
    if (Math.abs(x + y - reflet) < 1) return gemme[5];
    if (bord < 0.4) return gemme[y < 0 ? 5 : 4];
    return gemme[(y < 0 ? 2 : 1) + (x < 0 ? 1 : 0)];
  });
}

// Fissures vertes de la poitrine, depuis la gemme. Elles restent courtes en combat et s’étendent à la mort.
const NEKHAROS_FISSURES = [
  [[-4, -35], [-9, -33], [-18, -38], [-29, -36], [-34, -42]],
  [[12, -37], [19, -35], [22, -39], [31, -41], [39, -48]],
  [[10, -23], [17, -20], [14, -14], [21, -7], [18, -2]],
  [[-2, -24], [-11, -20], [-8, -17], [-12, -11], [-18, -7]],
  [[12, -29], [19, -26], [24, -30], [33, -26], [38, -28]],
];

function fissurerNekharos(grille, pose, mort) {
  // Trace la lumière le long des cassures du torse, sans déborder sur le décor.
  const m = NEKHAROS_MORT;
  let p = 0.46;
  if (mort) p += 0.1 * progressionNekharos(mort.temps, m.lancer + m.vol, m.saut) + 0.44 * progressionNekharos(mort.temps, m.pied, m.explosion);
  for (const chemin of NEKHAROS_FISSURES) {
    let depart = [5, -29];
    for (let i = 0; i < chemin.length && i < p * 5; i++) {
      const longueur = Math.min(1, p * 5 - i);
      for (let j = 0; j <= 12 * longueur; j++) {
        const x = depart[0] + (chemin[i][0] - depart[0]) * j / 12;
        const y = depart[1] + (chemin[i][1] - depart[1]) * j / 12;
        const point = pointTorseNekharos(pose, x, y);
        const colonne = Math.floor(point.x);
        const ligne = Math.floor(point.y);
        if (grille.pixels[ligne * NEKHAROS_CASE.largeur + colonne]) {
          colorierNekharos(grille, colonne, ligne, NEKHAROS_MATIERES.gemme[i < 2 ? 4 : 3]);
        }
      }
      depart = chemin[i];
    }
  }
}

function rubanNekharos(grille, depart, fin, t, ampleur) {
  // Trace le contour du ruban, puis son lin clair. L’ondulation avance vers le bout libre.
  const dx = fin.x - depart.x;
  const dy = fin.y - depart.y;
  const longueur = Math.hypot(dx, dy) || 1;
  for (const contour of [true, false]) {
    for (let i = 0; i <= longueur; i++) {
      const p = i / longueur;
      const pli = Math.sin(p * 7 - t / 96);
      const onde = ampleur * pli * Math.sin(Math.PI * p);
      const colonne = Math.floor(depart.x + p * dx - dy / longueur * onde);
      const ligne = Math.floor(depart.y + p * dy + dx / longueur * onde);
      const marge = contour ? 3 : 2;
      for (let a = -marge; a <= marge; a++) {
        for (let b = -marge; b <= marge; b++) {
          // Le bas du ruban est dans l’ombre et ses replis sont plus foncés.
          const couleur = contour ? NEKHAROS_CONTOUR : NEKHAROS_MATIERES.lin[(pli > 0 ? 4 : 3) + (b < 0 ? 1 : b > 1 ? -1 : 0)];
          colorierNekharos(grille, colonne + a, ligne + b, couleur);
        }
      }
    }
  }
}

function dessinerSilhouetteNekharos(grille, boss, pose, nu) {
  // Pose les membres du plus éloigné au plus proche.
  if (!nu) {
    // Deux pans du bandage flottent derrière le crâne.
    const nuque = pointTorseNekharos(pose, -8, -70);
    rubanNekharos(grille, nuque, { x: nuque.x - 38, y: nuque.y - 4 }, boss.age, 7);
    rubanNekharos(grille, nuque, { x: nuque.x - 29, y: nuque.y + 14 }, boss.age + 260, 6);
  }
  dessinerJambeNekharos(grille, pose, 1, nu);
  dessinerJambeNekharos(grille, pose, -1, nu);
  const droit = dessinerBrasNekharos(grille, pose, 1, nu);
  dessinerTorseNekharos(grille, pose, nu);
  if (nu) {
    fissurerNekharos(grille, pose, boss.mort);
    dessinerGemmeNekharos(grille, pose, boss.age);
  }
  dessinerTeteNekharos(grille, pose, nu);
  dessinerPagneNekharos(grille, pose);
  dessinerCeintureNekharos(grille, pose);
  dessinerAvantBrasNekharos(grille, pose, 1, droit, boss, nu);
  const gauche = dessinerBrasNekharos(grille, pose, -1, nu);
  dessinerAvantBrasNekharos(grille, pose, -1, gauche, boss, nu);
}

function copierGrilleNekharos(grille, contexte) {
  // Ajoute la grille à l’image du jeu, puis la vide pour le plan suivant.
  grille.contexte.putImageData(grille.image, 0, 0);
  contexte.drawImage(grille.toile, 0, 0);
  grille.pixels.fill(0);
}

function limiterCostumeNekharos(boss, pose, nu) {
  // Pendant la mue, le lin se défait de haut en bas avec un bord irrégulier. Dans le tombeau, la pierre cache le bas du corps.
  const { largeur, hauteur } = NEKHAROS_CASE;
  const { haut, bas } = boss.grille;
  const mue = boss.geste === "mue";
  const limite = 84 + 192 * progressionNekharos(boss.etatTemps, NEKHAROS_MUE.tremble, NEKHAROS_MUE.cri);
  for (let x = 0; x < largeur; x++) {
    haut[x] = 0;
    bas[x] = pose.rebord ?? hauteur;
    if (!mue) continue;
    const bord = Math.max(0, Math.min(hauteur, Math.round(limite + 6 * Math.sin(x / 18 + limite / 24) + 3 * Math.sin(x / 7))));
    if (nu) bas[x] = bord;
    else haut[x] = bord;
  }
}

function dessinerCorpsNekharos(boss) {
  // Dessine la pose du moment dans la texture du boss, avec les deux costumes pendant la mue.
  boss.grille ??= creerGrilleNekharos();
  const { grille } = boss;
  const c = boss.toile.context;
  c.clearRect(0, 0, NEKHAROS_CASE.largeur, NEKHAROS_CASE.hauteur);
  const pose = squeletteNekharos(boss);
  const nu = boss.phase2 || boss.geste === "cri2" || boss.geste === "genoux";
  for (const costume of boss.geste === "mue" ? [false, true] : [nu]) {
    limiterCostumeNekharos(boss, pose, costume);
    dessinerSilhouetteNekharos(grille, boss, pose, costume);
  }
  copierGrilleNekharos(grille, c);
  if (boss.mort) eblouirNekharos(c, boss.mort.temps);
  if (pose.blocTenu) dessinerBlocTenu(c, boss.imageBloc, pose.blocTenu, boss.sens);
  if (!pose.prisePierre && !pose.droite.devant && !pose.gauche.devant) return;
  // Les mains posées sur la pierre passent devant elle et ne sont pas coupées par le rebord.
  grille.bas.fill(NEKHAROS_CASE.hauteur);
  if (pose.prisePierre) tenirPierreNekharos(grille, pose);
  if (pose.droite.devant) agripperNekharos(grille, pose.droite, 1);
  if (pose.gauche.devant) agripperNekharos(grille, pose.gauche, -1);
  copierGrilleNekharos(grille, c);
}

function eblouirNekharos(c, temps) {
  // Le corps entier blanchit juste avant l’explosion.
  const p = progressionNekharos(temps, NEKHAROS_MORT.pied, NEKHAROS_MORT.explosion);
  if (!p) return;
  c.save();
  c.globalCompositeOperation = "source-atop";
  c.fillStyle = "rgba(201,255,170," + p ** 5 + ")";
  c.fillRect(0, 0, NEKHAROS_CASE.largeur, NEKHAROS_CASE.hauteur);
  c.restore();
}

function dessinerBlocTenu(c, image, bloc, sens) {
  // Garde le bloc dans le même sens que le projectile Phaser au moment du lâcher.
  c.save();
  c.translate(Math.round(bloc.x), Math.round(bloc.y));
  c.scale(sens, 1);
  c.drawImage(image, -image.width / 2, -image.height / 2);
  c.restore();
}
