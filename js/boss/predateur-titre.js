// Cartes de titre du Prédateur, peintes en gros pixels sur une petite toile posée par-dessus le jeu.
// La première écrit Ronce et Cendre sur un fond noir, dans l’esprit de celle d’Anubis. La seconde la remontre, puis une griffe la déchire.
const CARTE_COUPLE = { yeux: 120, filets: 620, ronce: 640, cendre: 900, forme: 1950, griffe: 2900, leve: 3150, fin: 3750 }; // En millisecondes.
const RONCE_TONS = [[10, 23, 17], [19, 39, 26], [32, 59, 33], [52, 83, 42], [84, 112, 56], [136, 148, 84], [222, 214, 160]];
const CENDRE_TONS = [[27, 22, 27], [44, 37, 43], [66, 58, 63], [94, 85, 88], [130, 119, 118], [176, 164, 158], [240, 230, 216]];
const BRAISE_TONS = [[104, 20, 18], [206, 54, 28], [255, 158, 66]];
const OS_TONS = [[70, 58, 44], [122, 102, 74], [178, 154, 112], [232, 212, 168]];
const CARTE_COLOSSE = { titre: 120, frisson: 1050, griffe: 1500, chute: 1620, nom: 2550, sang: 2700, noir: 5150, fin: 5650, leve: 6700 }; // leve : fin de la carte, où l’arène apparaît derrière le nom.
const TITRE_OS = [[58, 6, 12], [112, 12, 20], [168, 32, 32], [206, 160, 128], [236, 214, 180], [255, 248, 226]];
const TITRE_R = ["######.", "#######", "##...##", "##...##", "#######", "######.", "##.##..", "##.###.", "##..###", "##...##"]; // Le R de la police ressemble à un A : on dessine le nôtre.
const TITRE_DECHIRURES = [-0.17, 0.02, 0.2]; // Place de chaque griffe, en part de la largeur.

function creerCartePredateur(scene, boss, numero) {
  // Prépare la toile et les dessins qui ne changent plus : le titre du couple, puis celui du Prédateur.
  const { width, height } = scene.scale;
  const pas = Math.max(2, Math.round(Math.max(width, height * 0.8) / 420));
  const largeur = Math.ceil(width / pas);
  const hauteur = Math.ceil(height / pas);
  const toile = document.createElement("canvas");
  toile.id = "carte-predateur";
  toile.width = largeur;
  toile.height = hauteur;
  toile.setAttribute("role", "img");
  toile.setAttribute("aria-label", numero === 1 ? "Ronce et Cendre" : "Le Prédateur");
  document.getElementById("partie").append(toile);
  const pinceau = toile.getContext("2d");
  pinceau.imageSmoothingEnabled = false;
  boss.carte = { toile, pinceau, numero, largeur, hauteur, secousse: 0, image: pinceau.createImageData(largeur, hauteur), couple: composerCouple(largeur, hauteur) };
  if (numero === 2) {
    boss.carte.morceaux = dechirerTitre(boss.carte);
    boss.carte.colosse = composerTitreColosse(largeur, hauteur);
  }
}

function toileVide(largeur, hauteur) {
  // Crée une toile de travail qui n’est jamais affichée directement.
  const toile = document.createElement("canvas");
  toile.width = largeur;
  toile.height = hauteur;
  const pinceau = toile.getContext("2d", { willReadFrequently: true });
  pinceau.imageSmoothingEnabled = false;
  return { toile, pinceau };
}

function hasardTitre(graine) {
  // Donne une suite de nombres toujours identique : les deux cartes montrent exactement le même titre.
  let valeur = graine;
  return () => {
    valeur = (valeur * 16807) % 2147483647;
    return valeur / 2147483647;
  };
}

function ecrireMot(largeur, hauteur, mot, taille, x, y) {
  // Écrit un mot en blanc et renvoie ses pixels pleins, avec le haut et le bas des lettres.
  const { pinceau } = toileVide(largeur, hauteur);
  pinceau.font = taille + 'px "Jersey 10", monospace';
  pinceau.textAlign = "center";
  pinceau.fillStyle = "#ffffff";
  const mesure = pinceau.measureText(mot);
  const base = Math.round(y + mesure.actualBoundingBoxAscent / 2);
  pinceau.fillText(mot, Math.round(x), base);
  pinceau.textAlign = "left";
  for (let place = 0; place < mot.length; place++) {
    if (mot[place] === "R") dessinerR(pinceau, Math.round(x) - mesure.width / 2 + pinceau.measureText(mot.slice(0, place)).width, base);
  }
  const points = pinceau.getImageData(0, 0, largeur, hauteur).data;
  const plein = (px, py) => px >= 0 && py >= 0 && px < largeur && py < hauteur && points[4 * (py * largeur + px) + 3] > 127;
  return { plein, haut: base - Math.ceil(mesure.actualBoundingBoxAscent), bas: base, largeur: mesure.width };
}

function dessinerR(pinceau, gauche, base) {
  // Remplace un R de la police par le nôtre, à la même place et à la même taille : une boucle, puis une jambe en biais.
  const mesure = pinceau.measureText("R");
  const debut = gauche - mesure.actualBoundingBoxLeft;
  const large = (mesure.actualBoundingBoxRight + mesure.actualBoundingBoxLeft) / 7;
  const haut = mesure.actualBoundingBoxAscent / TITRE_R.length;
  const sommet = base - mesure.actualBoundingBoxAscent;
  const bord = (depart, cases, rang) => Math.round(depart + cases * rang);
  pinceau.clearRect(Math.floor(debut), Math.floor(sommet), Math.ceil(7 * large) + 1, base - Math.floor(sommet) + 1);
  TITRE_R.forEach((ligne, j) => [...ligne].forEach((signe, i) => {
    if (signe !== "#") return;
    const px = bord(debut, large, i);
    const py = bord(sommet, haut, j);
    pinceau.fillRect(px, py, bord(debut, large, i + 1) - px, bord(sommet, haut, j + 1) - py);
  }));
}

function composerCouple(largeur, hauteur) {
  // Écrit les deux noms l’un sous l’autre, à la même largeur, puis transforme chaque pixel plein en grain.
  const hasard = hasardTitre(4242);
  const mesureur = toileVide(8, 8).pinceau;
  mesureur.font = '100px "Jersey 10", monospace';
  const mesures = ["RONCE", "CENDRE"].map((mot) => mesureur.measureText(mot));
  // Le bloc occupe la même place que le nom d’Anubis, sans dépasser en hauteur.
  const place = Math.min(largeur * 0.6, hauteur * 0.95, 0.27 * hauteur * mesures[0].width / mesures[0].actualBoundingBoxAscent);
  const tailles = mesures.map((mesure) => Math.floor(100 * place / mesure.width));
  const hauts = mesures.map((mesure, rang) => mesure.actualBoundingBoxAscent * tailles[rang] / 100);
  const vide = Math.round(hauteur * 0.105);
  const debut = (hauteur - hauts[0] - hauts[1] - vide) / 2;
  const centre = Math.round(largeur / 2);
  const mots = [
    ecrireMot(largeur, hauteur, "RONCE", tailles[0], centre, debut + hauts[0] / 2),
    ecrireMot(largeur, hauteur, "CENDRE", tailles[1], centre, debut + hauts[0] + vide + hauts[1] / 2),
  ];
  const grains = [...semerRonce(mots[0], largeur, hauteur, hasard), ...semerCendre(mots[1], largeur, hauteur, hasard)];
  const milieu = Math.round((mots[0].bas + mots[1].haut) / 2);
  grains.push(...ornerCouple(centre, Math.round(place / 2), mots, milieu, largeur, hauteur));
  // Trois griffures barreront la carte. Les grains les plus proches s’envolent les premiers.
  for (const grain of grains) grain.envol = CARTE_COUPLE.griffe + 60 + 330 * Math.abs(grain.x - centre + (grain.y - hauteur / 2) * 0.8) / centre + 130 * hasard();
  return { grains, largeur, hauteur, milieu };
}

function semerRonce(mot, largeur, hauteur, hasard) {
  // Le bois vert de Ronce : des veines courent dans les lettres et des épines sortent des bords.
  const grains = [];
  const pousse = (x, y) => CARTE_COUPLE.ronce + 720 * (0.62 * x / largeur + 0.38 * (mot.bas - y) / hauteur * 3) + 90 * Math.sin(x * 0.11) * Math.sin(y * 0.17);
  const poser = (x, y, ton, retard = pousse(x, y)) => grains.push({ x, y, retard, couleur: RONCE_TONS[Math.max(0, Math.min(6, Math.round(ton)))], feuille: true, recul: hasard(), houle: 6.3 * hasard() });
  for (let y = mot.haut - 1; y <= mot.bas + 1; y++) {
    for (let x = 0; x < largeur; x++) {
      if (!mot.plein(x, y)) continue;
      const v = (y - mot.haut) / (mot.bas - mot.haut);
      const veine = Math.sin(x * 0.55 + 2.2 * Math.sin(y * 0.13) + 1.2 * Math.sin(x * 0.07));
      let ton = 4.1 - 2.6 * v + 0.55 * veine + (hasard() - 0.5) * 0.9;
      if (!mot.plein(x, y + 1) || !mot.plein(x + 1, y)) ton -= 1.6;
      if (!mot.plein(x - 1, y)) ton += 0.7;
      if (!mot.plein(x, y - 1)) ton = 6;
      poser(x, y, ton);
      // Une épine : trois lignes de plus en plus courtes, courbées vers le haut.
      const cote = !mot.plein(x + 1, y) ? 1 : !mot.plein(x - 1, y) ? -1 : 0;
      if (!cote || y % 11 !== (x * 7) % 11 || hasard() < 0.35) continue;
      for (let i = 1; i <= 5; i++) {
        for (let j = 0; j < (i < 3 ? 2 : 1); j++) {
          const py = y + j - Math.floor(i * i / 7);
          if (!mot.plein(x + cote * i, py)) poser(x + cote * i, py, i > 3 ? 6 : 4.5 - j * 2, pousse(x, y) + 260 + 45 * i);
        }
      }
    }
  }
  return grains;
}

function semerCendre(mot, largeur, hauteur, hasard) {
  // La cendre grise de sa compagne : elle tombe, se pose, et des braises rougeoient encore dans ses fissures.
  const grains = [];
  for (let y = mot.haut - 1; y <= mot.bas + 1; y++) {
    for (let x = 0; x < largeur; x++) {
      if (!mot.plein(x, y)) continue;
      const bas = !mot.plein(x, y + 1);
      if (bas && hasard() < 0.3) continue;
      const v = (y - mot.haut) / (mot.bas - mot.haut);
      const fissure = Math.abs(Math.sin(x * 0.12 + 1.7 * Math.sin(y * 0.21)) + Math.sin(y * 0.16 + 2 * Math.sin(x * 0.055)));
      let ton = 4.6 - 2.5 * v + (hasard() - 0.5) * 1.5;
      if (bas || !mot.plein(x + 1, y)) ton -= 1.6;
      if (!mot.plein(x - 1, y)) ton += 0.7;
      const crete = !mot.plein(x, y - 1);
      if (crete) ton = 6;
      grains.push({
        x, y, couleur: CENDRE_TONS[Math.max(0, Math.min(6, Math.round(ton)))], braise: !crete && fissure < 0.03 + 0.1 * v * v,
        retard: CARTE_COUPLE.cendre + 560 * (1 - x / largeur) + 210 * hasard(), chute: 26 + 70 * hasard(), recul: hasard(), houle: 6.3 * hasard(),
      });
    }
  }
  return grains;
}

function ornerCouple(centre, demi, mots, milieu, largeur, hauteur) {
  // De fins filets entourent les noms, comme sur la carte d’Anubis. Deux griffes de raptor croisées les séparent.
  const grains = [];
  const os = (x, y, ton, retard) => {
    if (x >= 0 && x < largeur && y >= 0 && y < hauteur) grains.push({ x, y, retard, couleur: OS_TONS[ton], recul: 0.5, houle: x, filet: true });
  };
  const marge = Math.round(hauteur * 0.07);
  for (const [y, creux] of [[mots[0].haut - marge, 7], [milieu, 17], [mots[1].bas + marge, 7]]) {
    for (let i = creux; i < demi; i++) {
      // Chaque filet s’amincit vers l’extérieur.
      const retard = CARTE_COUPLE.filets + 420 * i / demi;
      for (const cote of [-1, 1]) for (let j = 0; j < (i < demi * 0.5 ? 2 : 1); j++) os(centre + cote * i, y + j, i > demi * 0.86 ? 0 : 1 + (j ? 0 : 1), retard);
    }
    if (creux === 17) continue;
    // Une pupille fendue de reptile, au milieu du filet.
    for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (Math.abs(i) * 1.2 + Math.abs(j) <= 4.4 && (i || Math.abs(j) > 3)) os(centre + i, y + j, i < 0 ? 3 : 2, CARTE_COUPLE.filets);
  }
  for (const cote of [-1, 1]) {
    for (let i = 0; i <= 44; i++) {
      // Chaque griffe part épaisse d’un côté, se courbe et finit en pointe de l’autre.
      const p = i / 44;
      const x = centre + cote * (-9 * (1 - p) ** 2 + 18 * p * (1 - p) + 9 * p * p);
      const y = milieu + 7 * (1 - p) ** 2 + 13 * p * (1 - p) - 9 * p * p;
      for (let j = 0; j <= 3.4 * (1 - p); j++) os(Math.round(x), Math.round(y - j), j ? 2 : 3, CARTE_COUPLE.filets + 380 * p);
    }
  }
  return grains;
}

function peindreCouple(image, couple, temps) {
  // Place chaque grain à cet instant : il pousse ou se pose, brille au passage du reflet, puis s’envole.
  const { grains, largeur, hauteur } = couple;
  const etapes = CARTE_COUPLE;
  const reflet = largeur * (1.3 * part(temps, etapes.forme, etapes.forme + 800) - 0.15);
  for (const grain of grains) {
    const age = temps - grain.retard;
    const depart = part(temps, grain.envol, grain.envol + 460);
    if (age < 0 || depart >= 1) continue;
    let { x, y, couleur } = grain;
    const vol = depart * depart;
    if (grain.feuille) {
      // La pointe de la ronce est claire. À la fin, le bois se défait en feuilles qui tombent.
      if (age < 100) couleur = age < 50 ? RONCE_TONS[6] : RONCE_TONS[5];
      x += vol * (30 * grain.recul - 8) + 5 * depart * Math.sin(grain.houle + temps / 80);
      y += vol * (26 + 54 * grain.recul);
    } else if (!grain.filet) {
      const loin = (1 - part(age, 0, 460)) ** 2;
      x += loin * 9 * Math.sin(grain.houle + temps / 110) + vol * (26 + 44 * grain.recul);
      y -= loin * grain.chute + vol * (18 + 60 * grain.recul);
      if (grain.braise || loin > 0.05 && grain.recul > 0.8 || depart > 0 && grain.recul > 0.62) {
        const chaleur = Math.sin(temps / 170 + grain.houle + grain.x * 0.09) + 0.9 * (depart > 0);
        couleur = BRAISE_TONS[chaleur > 0.75 ? 2 : chaleur > -0.35 ? 1 : 0];
      }
    }
    const brille = Math.abs(grain.x - reflet + (grain.y - hauteur / 2) * 0.5) < largeur * 0.022 ? 1.35 : 1;
    peindreGrain(image, Math.round(x), Math.round(y), couleur, 1 - 0.85 * depart, brille);
  }
}

function peindreCarteCouple(scene, carte, temps, delta) {
  // Deux regards dans le noir, puis les deux noms. Trois coups de griffe les dispersent et la clairière apparaît.
  const { pinceau, largeur, hauteur, couple, image } = carte;
  const etapes = CARTE_COUPLE;
  // Les ronces poussent dans un bruit de feuilles. Un pas énorme pose les deux noms.
  if (passeInstant(temps, delta, etapes.ronce)) scene.sonCombat?.("predateurFeuillesCentre");
  if (passeInstant(temps, delta, etapes.cendre + 300)) scene.sonCombat?.("predateurCoeur");
  if (passeInstant(temps, delta, etapes.forme - 200)) scene.sonCombat?.("predateurPasLourd");
  if (passeInstant(temps, delta, etapes.griffe)) {
    scene.sonCombat?.("predateurCarte");
    scene.sonCombat?.("predateurRage");
    carte.secousse = 260;
  }
  const noir = 1 - part(temps, etapes.leve, etapes.fin);
  const points = image.data;
  for (let i = 0; i < points.length; i += 4) {
    points[i] = points[i + 1] = points[i + 2] = 0;
    points[i + 3] = 255 * noir;
  }
  peindreCouple(image, couple, temps);
  pinceau.putImageData(image, 0, 0);
  peindreRegards(pinceau, couple, temps);
  const coup = part(temps, etapes.griffe, etapes.griffe + 90);
  const reste = 1 - part(temps, etapes.griffe + 90, etapes.griffe + 300);
  if (coup > 0 && reste > 0) {
    for (const rang of [-1, 0, 1]) {
      for (let y = 0; y < hauteur * coup; y++) {
        const demi = Math.ceil(4 * reste * Math.sin(Math.PI * Math.min(0.96, Math.max(0.04, y / hauteur))));
        const x = Math.round(largeur / 2 + rang * largeur * 0.13 - (y - hauteur / 2) * 0.8);
        pinceau.fillStyle = "#8a121a";
        pinceau.fillRect(x - demi, y, 2 * demi + 1, 1);
        pinceau.fillStyle = "#fff4d8";
        pinceau.fillRect(x - Math.floor(demi / 2), y, Math.max(1, demi), 1);
      }
    }
  }
  if (carte.secousse > 0) decalerToile(carte, 2);
}

function peindreRegards(pinceau, couple, temps) {
  // Avant les noms, deux paires d’yeux s’ouvrent à leur place : ambre pour Ronce, rouge pour Cendre.
  const { largeur, hauteur } = couple;
  for (const [rang, tons] of [["#7a4a10", "#ffc23e"], ["#5a0c10", "#ff4a34"]].entries()) {
    const debut = CARTE_COUPLE.yeux + rang * 170;
    const ouverture = part(temps, debut, debut + 120) * (1 - part(temps, debut + 400, debut + 470));
    const haut = Math.round(5 * ouverture);
    if (haut < 1) continue;
    const centre = Math.round(largeur / 2 + (rang ? 1 : -1) * largeur * 0.13);
    const y = Math.round(hauteur * (rang ? 0.63 : 0.35));
    for (const cote of [-1, 1]) {
      const x = centre + cote * 13;
      pinceau.fillStyle = tons[0];
      pinceau.fillRect(x - 5, y - Math.ceil(haut / 2), 10, haut + 1);
      pinceau.fillStyle = tons[1];
      pinceau.fillRect(x - 4, y - Math.floor(haut / 2), 8, haut);
      pinceau.fillStyle = "#000000";
      pinceau.fillRect(x, y - Math.ceil(haut / 2), 1, haut + 1);
      // Le sourcil tombe vers le milieu : le regard est mauvais.
      pinceau.fillRect(cote < 0 ? x + 1 : x - 5, y - Math.ceil(haut / 2), 4, 1);
    }
  }
}

function couperCarte(carte, bords) {
  // Découpe l’image affichée le long de plusieurs lignes. Renvoie les morceaux, de gauche à droite.
  // Chaque ligne donne un nombre négatif à sa gauche. La tranche des morceaux garde un liseré clair.
  const { toile, largeur, hauteur } = carte;
  const morceaux = [];
  for (let rang = 0; rang <= bords.length; rang++) {
    const masque = toileVide(largeur, hauteur);
    const lisere = toileVide(largeur, hauteur);
    lisere.pinceau.fillStyle = "#f0d6a4";
    for (let y = 0; y < hauteur; y++) {
      for (let x = 0; x < largeur; x++) {
        const gauche = rang ? bords[rang - 1](x, y) : 99;
        const droite = rang < bords.length ? -bords[rang](x, y) : 99;
        if (gauche < 0 || droite <= 0) continue;
        masque.pinceau.fillRect(x, y, 1, 1);
        if (gauche < 2 || droite < 2) lisere.pinceau.fillRect(x, y, 1, 1);
      }
    }
    masque.pinceau.globalCompositeOperation = "source-in";
    masque.pinceau.drawImage(toile, 0, 0);
    masque.pinceau.globalCompositeOperation = "source-over";
    masque.pinceau.drawImage(lisere.toile, 0, 0);
    morceaux.push(masque.toile);
  }
  return morceaux;
}

function dechirerTitre(carte) {
  // Découpe l’ancienne carte en quatre lambeaux, prêts à tomber.
  const { largeur, hauteur, couple } = carte;
  const modele = toileVide(largeur, hauteur);
  const image = modele.pinceau.createImageData(largeur, hauteur);
  for (let i = 3; i < image.data.length; i += 4) image.data[i] = 255;
  peindreCouple(image, couple, CARTE_COUPLE.griffe - 1);
  modele.pinceau.putImageData(image, 0, 0);
  const bords = TITRE_DECHIRURES.map((_, rang) => (x, y) => x - bordDechirure(carte, rang, y).milieu);
  return { entier: modele.toile, morceaux: couperCarte({ ...carte, toile: modele.toile }, bords) };
}

function avancerCartePredateur(scene, boss, numero, temps, delta) {
  // Affiche la carte demandée pendant sa durée, puis l’enlève.
  const fin = numero === 1 ? CARTE_COUPLE.fin : CARTE_COLOSSE.leve;
  if (temps < 0 || temps >= fin) return retirerCarteAnubis(boss);
  if (!boss.carte) creerCartePredateur(scene, boss, numero);
  const carte = boss.carte;
  carte.secousse = Math.max(0, carte.secousse - delta);
  // À la fin, elle laisse voir le nid derrière elle.
  carte.ouverte = numero === 1 ? temps >= CARTE_COUPLE.leve : temps >= CARTE_COLOSSE.noir;
  carte.pinceau.setTransform(1, 0, 0, 1, 0, 0);
  if (numero === 1) peindreCarteCouple(scene, carte, temps, delta);
  else peindreCarteColosse(scene, carte, temps, delta);
}

function decalerToile(carte, force) {
  // Secoue la carte de quelques pixels entiers.
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const copie = toileVide(carte.largeur, carte.hauteur);
  copie.pinceau.drawImage(carte.toile, 0, 0);
  // L’image reste dessous : sinon le jeu apparaîtrait au bord de l’écran.
  carte.pinceau.drawImage(copie.toile, Math.round((Math.random() - 0.5) * 2 * force), Math.round((Math.random() - 0.5) * 2 * force));
}

function bordDechirure(carte, rang, y) {
  // Donne le milieu et la demi-largeur d’une déchirure à cette hauteur. Ses bords sont irréguliers.
  const v = y / carte.hauteur;
  const milieu = carte.largeur * (0.5 + TITRE_DECHIRURES[rang]) - (v - 0.5) * carte.hauteur * 0.42;
  const dents = 2.2 * Math.sin(y * 0.9 + rang * 2) + 1.7 * Math.sin(y * 0.37 + rang) + 1.4 * Math.sin(y * 2.3);
  return { milieu: milieu + dents, demi: Math.max(1, carte.largeur * 0.022 * Math.sin(Math.PI * Math.max(0.05, Math.min(0.95, v)))) };
}

function composerTitreColosse(largeur, hauteur) {
  // Écrit « LE PRÉDATEUR » en os brisé, aussi large que l’écran, et prépare le sang qui en coule.
  const hasard = hasardTitre(1313);
  const mesureur = toileVide(8, 8).pinceau;
  mesureur.font = '100px "Jersey 10", monospace';
  const taille = Math.floor(Math.min(largeur * 0.9 / mesureur.measureText("PRÉDATEUR").width, hauteur * 0.0062) * 100);
  const nom = ecrireMot(largeur, hauteur, "PRÉDATEUR", taille, largeur / 2, hauteur / 2 + taille * 0.12);
  const article = ecrireMot(largeur, hauteur, "LE", Math.round(taille * 0.42), largeur / 2 - nom.largeur / 2 + taille * 0.22, nom.haut - taille * 0.16);
  const { toile, pinceau } = toileVide(largeur, hauteur);
  const image = pinceau.createImageData(largeur, hauteur);
  const coulures = [];
  for (const mot of [article, nom]) {
    const hauteurMot = mot.bas - mot.haut;
    for (let y = Math.max(0, mot.haut - 1); y <= Math.min(hauteur - 1, mot.bas + 1); y++) {
      for (let x = 0; x < largeur; x++) {
        if (!mot.plein(x, y)) continue;
        const v = (y - mot.haut) / hauteurMot;
        // Quatre coups de griffe traversent les lettres.
        const fente = (x + v * hauteurMot * 0.5) % (taille * 1.15);
        if (mot === nom && fente < 2.2 * Math.sin(Math.PI * v) + 0.6 * hasard()) continue;
        const bord = !mot.plein(x - 1, y) || !mot.plein(x + 1, y) || !mot.plein(x, y - 1) || !mot.plein(x, y + 1);
        if (bord && hasard() < 0.28) continue;
        const fibre = Math.sin(x * 1.3 + 1.5 * Math.sin(y * 0.16)) * 0.5;
        let ton = 5.2 - 4.6 * v + fibre + (hasard() - 0.5) * 1.1;
        if (bord && !mot.plein(x, y - 1)) ton = 5;
        if (!mot.plein(x + 1, y) || !mot.plein(x, y + 1)) ton -= 1.4;
        peindreGrain(image, x, y, TITRE_OS[Math.max(0, Math.min(5, Math.round(ton)))], 1, 1);
        if (mot === nom && !mot.plein(x, y + 1) && v > 0.8 && hasard() < 0.13) coulures.push({ x, y: y + 1, longueur: hauteur * (0.05 + 0.24 * hasard() * hasard()), retard: 900 * hasard(), vitesse: 0.6 + hasard(), large: hasard() < 0.35 ? 2 : 1 });
      }
    }
  }
  pinceau.putImageData(image, 0, 0);
  return { toile, coulures, centre: hauteur / 2 };
}

function peindreCarteColosse(scene, carte, temps, delta) {
  // Le vieux titre revient, tremble, se fait éventrer. Deux yeux s’allument derrière, puis le vrai nom s’abat.
  const { pinceau, largeur, hauteur, morceaux, colosse } = carte;
  const etapes = CARTE_COLOSSE;
  const instant = (moment) => passeInstant(temps, delta, moment);
  pinceau.fillStyle = "#000000";
  pinceau.fillRect(0, 0, largeur, hauteur);
  if (temps < etapes.griffe) {
    if (instant(etapes.titre)) scene.sonCombat?.("predateurCarte");
    if (instant(etapes.frisson)) scene.sonCombat?.("predateurSouffle");
    pinceau.globalAlpha = Math.round(part(temps, etapes.titre, etapes.titre + 320) * 5) / 5;
    pinceau.drawImage(morceaux.entier, 0, 0);
    pinceau.globalAlpha = 1;
    if (temps > etapes.frisson) decalerToile(carte, 1);
    return;
  }
  if (instant(etapes.griffe)) {
    scene.sonCombat?.("predateurJaillit");
    scene.sonCombat?.("predateurTranche");
    carte.secousse = 520;
  }
  if (instant(etapes.nom)) {
    // Le nom tombe sans un cri.
    scene.sonCombat?.("predateurHeurt");
    carte.secousse = 900;
  }
  // Le fond rougeoie d’en bas, tramé, comme une gueule ouverte sous l’écran.
  const lueur = part(temps, etapes.griffe, etapes.nom) * (1 - part(temps, etapes.noir, etapes.fin));
  if (lueur > 0) pinceau.drawImage(lueurCarte(carte, Math.ceil(lueur * 12)), 0, 0);
  peindreYeuxCarte(pinceau, carte, temps);
  if (temps < etapes.nom + 60) {
    // Les quatre lambeaux s’écartent puis tombent, chacun à son rythme.
    for (const [rang, lambeau] of morceaux.morceaux.entries()) {
      const ecart = part(temps, etapes.griffe, etapes.griffe + 90) * (rang - 1.5) * largeur * 0.022;
      const chute = Math.max(0, temps - etapes.chute - 70 * ((rang * 2) % 3)) / 1000;
      pinceau.setTransform(1, 0, 0, 1, Math.round(ecart * (1 + chute * 2)), Math.round(900 * chute * chute));
      pinceau.drawImage(lambeau, 0, 0);
    }
    pinceau.setTransform(1, 0, 0, 1, 0, 0);
  }
  if (temps >= etapes.nom) {
    // Le nom s’abat de très près, en quatre images nettes.
    const choc = [1.9, 1.35, 1.12, 1.04][Math.floor((temps - etapes.nom) / 45)] || 1;
    const x = Math.round(largeur * (1 - choc) / 2);
    const y = Math.round(hauteur * (1 - choc) / 2);
    pinceau.drawImage(colosse.toile, x, y, Math.round(largeur * choc), Math.round(hauteur * choc));
    for (const coulure of colosse.coulures) {
      const longueur = Math.min(coulure.longueur, Math.max(0, temps - etapes.sang - coulure.retard) * 0.03 * coulure.vitesse);
      if (longueur < 1) continue;
      pinceau.fillStyle = "#8a121a";
      pinceau.fillRect(coulure.x, coulure.y, coulure.large, Math.round(longueur));
      pinceau.fillStyle = "#c02a24";
      pinceau.fillRect(coulure.x, coulure.y + Math.round(longueur), coulure.large + 1, 2);
    }
  }
  if (temps > etapes.noir) ouvrirCarteColosse(carte, temps);
  if (carte.secousse > 0) decalerToile(carte, 1 + Math.round(carte.secousse / 190));
}

function ouvrirCarteColosse(carte, temps) {
  // Le fond s’efface point par point et laisse voir la forêt noire. Le nom reste un instant devant elle, puis s’efface à son tour.
  const { pinceau, largeur, hauteur, colosse } = carte;
  const { noir, leve } = CARTE_COLOSSE;
  const fond = part(temps, noir, noir + 500) * 16;
  const nom = part(temps, noir + 750, leve - 100) * 16;
  colosse.masque ??= colosse.toile.getContext("2d").getImageData(0, 0, largeur, hauteur).data;
  for (let y = 0; y < hauteur; y++) {
    for (let x = 0; x < largeur; x++) {
      const seuil = CINE_BAYER[(y & 3) * 4 + (x & 3)];
      if (seuil < (colosse.masque[4 * (y * largeur + x) + 3] ? nom : fond)) pinceau.clearRect(x, y, 1, 1);
    }
  }
}

function lueurCarte(carte, niveau) {
  // Donne le fond rouge à cette force, de 1 à 12. Il n’est redessiné que quand elle change.
  if (carte.lueur?.niveau === niveau) return carte.lueur.toile;
  const { largeur, hauteur } = carte;
  const { toile, pinceau } = toileVide(largeur, hauteur);
  for (let y = Math.floor(hauteur * 0.35); y < hauteur; y++) {
    // Chaque teinte se mélange à la suivante, point par point : aucune ligne ne coupe l’écran.
    const force = (y / hauteur - 0.35) / 0.65 * niveau / 12;
    for (const [rang, teinte] of ["#1c0408", "#3a060c", "#5c0a10"].entries()) {
      pinceau.fillStyle = teinte;
      for (let x = 0; x < largeur; x++) if (CINE_BAYER[(y & 3) * 4 + (x & 3)] / 16 < force * 2.6 - rang) pinceau.fillRect(x, y, 1, 1);
    }
  }
  carte.lueur = { niveau, toile };
  return toile;
}

function peindreYeuxCarte(pinceau, carte, temps) {
  // Deux yeux minuscules et fixes, très écartés : on mesure la taille de la tête dans le noir.
  const ouverture = part(temps, CARTE_COLOSSE.chute + 130, CARTE_COLOSSE.chute + 330) * (1 - part(temps, CARTE_COLOSSE.nom - 60, CARTE_COLOSSE.nom));
  if (ouverture <= 0) return;
  const demi = Math.min(carte.largeur * 0.2, 90);
  const y = Math.round(carte.hauteur * 0.45);
  for (const cote of [-1, 1]) {
    const x = Math.round(carte.largeur / 2 + cote * demi);
    const haut = Math.max(1, Math.round(5 * ouverture));
    pinceau.fillStyle = "#7a4a10";
    pinceau.fillRect(x - 6, y - Math.ceil(haut / 2), 12, haut + 1);
    pinceau.fillStyle = "#ffe278";
    pinceau.fillRect(x - 5, y - Math.ceil(haut / 2), 10, haut);
    pinceau.fillStyle = "#000000";
    pinceau.fillRect(x - 1, y - Math.ceil(haut / 2), 2, haut);
  }
}
