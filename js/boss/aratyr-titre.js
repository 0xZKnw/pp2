// Carte de titre d’Aratyr : une lame de lumière grave son nom dans le noir, l’acier chauffé à blanc refroidit,
// le chaos le fissure, puis la brume l’avale par le bas. Elle suit le même principe que celle d’Anubis :
// l’image est calculée en gros pixels sur un petit canvas, posé par-dessus le jeu et ses indicateurs.
const ARATYR_CARTE = { noir: 120, entaille: 250, gravure: 650, fissures: 1150, brume: 2100, fin: 3400 }; // En millisecondes.
// Les mêmes couleurs que l’acier et le chaos de ses dessins (outils/aratyr.py), du plus sombre au plus clair.
const ARATYR_CARTE_ACIER = [[20, 18, 28], [34, 32, 46], [52, 50, 68], [80, 80, 102], [128, 128, 152], [186, 188, 208]];
const ARATYR_CARTE_CHAOS = [[14, 6, 22], [52, 16, 80], [112, 40, 176], [172, 88, 250], [226, 170, 255], [255, 238, 255]];
// Un éclat de cristal coiffe le filet du haut, une épée pend sous celui du bas.
const ARATYR_CARTE_MOTIFS = {
  cristal: ["..1..", ".111.", ".111.", "11111", ".111.", "..1.."],
  epee: ["...1...", "..111..", "...1...", "1111111", "..111..", "..111..", "..111..", "..111..", "...1..."],
};

function creerCarteAratyr(scene, boss) {
  // Dessine le nom une seule fois, puis transforme chaque pixel plein en éclat de métal.
  const { width, height } = scene.scale;
  const pas = Math.max(2, Math.round(width / 400));
  const largeur = Math.ceil(width / pas);
  const hauteur = Math.ceil(height / pas);
  const toile = document.createElement("canvas");
  toile.id = "carte-aratyr";
  toile.width = largeur;
  toile.height = hauteur;
  toile.setAttribute("role", "img");
  toile.setAttribute("aria-label", "Aratyr du Chaos");
  document.getElementById("partie").append(toile);
  const pinceau = toile.getContext("2d");
  const { eclats, cadre } = graverTitreAratyr(largeur, hauteur);
  boss.carte = { toile, pinceau, image: pinceau.createImageData(largeur, hauteur), eclats, cadre, braises: [] };
}

function graverTitreAratyr(largeur, hauteur) {
  // Lit le dessin du nom et donne à chaque éclat sa couleur, l’instant où la lame le grave, sa fissure et son envol.
  const modele = document.createElement("canvas");
  modele.width = largeur;
  modele.height = hauteur;
  const pinceau = modele.getContext("2d", { willReadFrequently: true });
  const cadre = tracerTitreAratyr(pinceau, largeur, hauteur);
  const points = pinceau.getImageData(0, 0, largeur, hauteur).data;
  const plein = (x, y) => x >= 0 && y >= 0 && x < largeur && y < hauteur && points[4 * (y * largeur + x) + 3] > 127;
  const { fissures, halos } = tracerFissures(cadre, largeur);
  const eclats = [];
  for (let y = 0; y < hauteur; y++) {
    for (let x = 0; x < largeur; x++) {
      if (!plein(x, y)) continue;
      // La lame passe de gauche à droite. La brume monte du bas : le bas du nom disparaît le premier.
      const avance = Math.max(0, Math.min(1, (x - cadre.gauche) / (cadre.droite - cadre.gauche)));
      const enfoui = Math.max(0, Math.min(1, (cadre.bas - y) / (cadre.bas - cadre.haut)));
      eclats.push({
        x, y, ton: tonAcier(plein, cadre, x, y), fissure: fissures.get(y * largeur + x), halo: halos.get(y * largeur + x),
        gravure: ARATYR_CARTE.entaille + (ARATYR_CARTE.gravure - ARATYR_CARTE.entaille) * avance,
        envol: ARATYR_CARTE.brume + 500 * enfoui + 200 * Math.random(),
        montee: 14 + 30 * Math.random(), houle: 6.3 * Math.random(),
      });
    }
  }
  return { eclats, cadre };
}

function tracerTitreAratyr(pinceau, largeur, hauteur) {
  // Écrit le nom en grand et son titre en petit, entre deux filets qui s’amincissent vers l’extérieur.
  const nom = "ARATYR";
  pinceau.font = '100px "Jersey 10", monospace';
  const taille = Math.floor(Math.min(largeur * 0.7 / pinceau.measureText(nom).width, hauteur * 0.0042) * 100);
  pinceau.font = taille + 'px "Jersey 10", monospace';
  pinceau.fillStyle = "#ffffff";
  const mesure = pinceau.measureText(nom);
  const haut = mesure.actualBoundingBoxAscent;
  const centre = Math.round(largeur / 2);
  const base = Math.round(hauteur / 2 + haut / 2 - taille * 0.1);
  pinceau.fillText(nom, Math.round(centre - mesure.width / 2), base);
  const petite = Math.round(taille * 0.3);
  pinceau.font = petite + 'px "Jersey 10", monospace';
  const titre = "DU CHAOS";
  const baseTitre = base + Math.round(petite * 1.1);
  pinceau.fillText(titre, Math.round(centre - pinceau.measureText(titre).width / 2), baseTitre);
  const demi = Math.round(mesure.width / 2);
  const trait = Math.max(1, Math.round(taille / 70));
  const marge = Math.round(taille * 0.2);
  const unite = Math.max(1, Math.round(taille / 45));
  const filetHaut = Math.round(base - haut - marge);
  const filetBas = baseTitre + marge;
  for (const cote of [-1, 1]) {
    for (const [portion, epaisseur] of [[0.55, 2 * trait], [1, trait]]) {
      const ecart = 5 * unite;
      const longueur = Math.round((demi - ecart) * portion);
      for (const y of [filetHaut, filetBas]) {
        pinceau.fillRect(cote > 0 ? centre + ecart : centre - ecart - longueur, y, longueur, epaisseur);
      }
    }
  }
  // Les motifs sont dessinés case par case. L’épée pend sous le filet : sa garde est posée dessus.
  for (const [motif, milieu] of [[ARATYR_CARTE_MOTIFS.cristal, filetHaut], [ARATYR_CARTE_MOTIFS.epee, filetBas + 3 * unite]]) {
    for (let j = 0; j < motif.length; j++) {
      for (let i = 0; i < motif[j].length; i++) {
        if (motif[j][i] !== "1") continue;
        pinceau.fillRect(centre + Math.round((i - motif[j].length / 2) * unite), milieu + Math.round((j - motif.length / 2) * unite), unite, unite);
      }
    }
  }
  return { haut: base - haut, bas: base, gauche: centre - demi, droite: centre + demi };
}

function tracerFissures(cadre, largeur) {
  // Trace quatre fissures de deux pixels qui descendent en zigzag à travers le nom, bordées d’un halo d’un pixel.
  // Chaque point garde son rang depuis le haut : la fissure s’ouvre du haut vers le bas.
  const fissures = new Map();
  const halos = new Map();
  const etendue = cadre.droite - cadre.gauche;
  for (let i = 0; i < 4; i++) {
    let x = Math.round(cadre.gauche + etendue * (i + 0.3 + 0.4 * Math.random()) / 4);
    for (let y = cadre.haut; y <= cadre.bas; y++) {
      const rang = y - cadre.haut;
      fissures.set(y * largeur + x, rang);
      fissures.set(y * largeur + x + 1, rang);
      halos.set(y * largeur + x - 1, rang);
      halos.set(y * largeur + x + 2, rang);
      const ecart = Math.random();
      if (ecart < 0.3) x--;
      else if (ecart > 0.7) x++;
    }
  }
  return { fissures, halos };
}

function tonAcier(plein, cadre, x, y) {
  // Éclaire les lettres comme une plaque d’armure : un haut clair, un creux sombre, un reflet près du bas et une arête de lune.
  let ton = 3;
  if (y >= cadre.haut && y <= cadre.bas) {
    const v = (y - cadre.haut) / (cadre.bas - cadre.haut);
    ton = 4.6 - 3.4 * v + 2.2 * Math.exp(-(((v - 0.78) / 0.1) ** 2));
  }
  if (!plein(x, y + 1) || !plein(x + 1, y)) ton -= 1.5;
  if (!plein(x - 1, y)) ton += 0.7;
  if (!plein(x, y - 1)) ton = 5;
  return Math.max(0, Math.min(5, Math.round(ton)));
}

function avancerCarteAratyr(scene, boss, temps, delta) {
  // Affiche la carte pendant sa durée, puis la retire : le noir s’est levé sur la cathédrale.
  if (temps < 0 || temps >= ARATYR_CARTE.fin) return retirerCarteAratyr(boss);
  if (!boss.carte) creerCarteAratyr(scene, boss);
  if (passeInstant(temps, delta, ARATYR_CARTE.entaille)) scene.sonCombat?.("aratyrRacle");
  if (passeInstant(temps, delta, ARATYR_CARTE.fissures)) scene.sonCombat?.("aratyrPas");
  if (passeInstant(temps, delta, ARATYR_CARTE.brume)) scene.sonCombat?.("aratyrBrume");
  const { pinceau, image, eclats } = boss.carte;
  const noir = part(temps, 0, ARATYR_CARTE.noir) * (1 - part(temps, ARATYR_CARTE.fin - 500, ARATYR_CARTE.fin));
  const points = image.data;
  for (let i = 0; i < points.length; i += 4) {
    points[i] = points[i + 1] = points[i + 2] = 0;
    points[i + 3] = 255 * noir;
  }
  for (const eclat of eclats) {
    if (temps < eclat.gravure) continue;
    const envol = part(temps, eclat.envol, eclat.envol + 550);
    if (envol >= 1) continue;
    // Gravé par la lame, l’acier est chauffé à blanc, puis refroidit.
    const chaleur = 1 - part(temps, eclat.gravure, eclat.gravure + 500);
    let couleur = melangerCouleurs(ARATYR_CARTE_ACIER[eclat.ton], ARATYR_CARTE_CHAOS[5], chaleur);
    // La fissure s’ouvre de haut en bas, puis palpite de lumière violette. Son halo teinte le métal autour d’elle.
    if (eclat.fissure !== undefined && temps >= ARATYR_CARTE.fissures + eclat.fissure * 6) {
      couleur = ARATYR_CARTE_CHAOS[Math.sin(temps / 90 + eclat.fissure * 0.4) > 0 ? 4 : 3];
    } else if (eclat.halo !== undefined && temps >= ARATYR_CARTE.fissures + eclat.halo * 6) {
      couleur = melangerCouleurs(couleur, ARATYR_CARTE_CHAOS[2], 0.6);
    }
    // Avalé par la brume, l’éclat vire au violet, ondule et monte en s’effaçant.
    couleur = melangerCouleurs(couleur, ARATYR_CARTE_CHAOS[2], Math.min(1, envol * 2));
    const x = Math.round(eclat.x + Math.sin(eclat.houle + temps / 110) * envol * 5);
    const y = Math.round(eclat.y - envol * envol * eclat.montee);
    peindrePixelAratyr(image, x, y, couleur, 1 - envol);
  }
  dessinerEntaille(image, boss.carte.cadre, temps);
  avancerBraises(boss.carte, temps, delta);
  pinceau.putImageData(image, 0, 0);
}

function dessinerEntaille(image, cadre, temps) {
  // La lame de lumière fend le noir de gauche à droite, un peu en biais, et laisse une traînée qui s’éteint.
  const debut = ARATYR_CARTE.entaille;
  const duree = ARATYR_CARTE.gravure - debut;
  const extinction = 1 - part(temps, ARATYR_CARTE.gravure, ARATYR_CARTE.gravure + 350);
  if (temps < debut || extinction <= 0) return;
  const depart = cadre.gauche - 14;
  const tete = depart + (cadre.droite + 14 - depart) * part(temps, debut, debut + duree);
  const milieu = (cadre.haut + cadre.bas) / 2;
  const centre = (cadre.gauche + cadre.droite) / 2;
  for (let x = depart; x <= tete; x++) {
    const y = Math.round(milieu + (centre - x) * 0.08);
    const force = extinction * (0.35 + 0.65 * Math.max(0, 1 - (tete - x) / 120));
    peindrePixelAratyr(image, x, y, ARATYR_CARTE_CHAOS[5], force);
    peindrePixelAratyr(image, x, y - 1, ARATYR_CARTE_CHAOS[3], force * 0.8);
    peindrePixelAratyr(image, x, y + 1, ARATYR_CARTE_CHAOS[3], force * 0.8);
  }
}

function avancerBraises(carte, temps, delta) {
  // Des braises du chaos s’échappent des fissures et montent, tant que le nom tient.
  const { eclats, braises, image } = carte;
  if (temps > ARATYR_CARTE.fissures && temps < ARATYR_CARTE.brume + 300) {
    for (let i = 0; i < 3; i++) {
      const source = eclats[Math.floor(Math.random() * eclats.length)];
      if (source.fissure !== undefined) braises.push({ x: source.x, y: source.y, vitesse: 18 + 30 * Math.random(), age: 0, houle: 6.3 * Math.random() });
    }
  }
  for (let i = braises.length - 1; i >= 0; i--) {
    const braise = braises[i];
    braise.age += delta;
    braise.y -= braise.vitesse * delta / 1000;
    if (braise.age > 1000) {
      braises.splice(i, 1);
      continue;
    }
    const x = Math.round(braise.x + 2 * Math.sin(braise.houle + braise.age / 140));
    const vie = 1 - braise.age / 1000;
    peindrePixelAratyr(image, x, Math.round(braise.y), ARATYR_CARTE_CHAOS[vie > 0.5 ? 4 : 3], vie);
  }
}

function melangerCouleurs(depart, arrivee, dosage) {
  // Donne une couleur entre deux autres : dosage vaut 0 pour la première et 1 pour la seconde.
  const couleur = [];
  for (let i = 0; i < 3; i++) couleur.push(depart[i] + (arrivee[i] - depart[i]) * dosage);
  return couleur;
}

function peindrePixelAratyr(image, x, y, couleur, opacite) {
  // Mélange une couleur au pixel déjà peint, selon son opacité. Ne déborde jamais sur la ligne voisine.
  if (x < 0 || y < 0 || x >= image.width || y >= image.height || opacite <= 0) return;
  const place = 4 * (y * image.width + x);
  // Le noir de la carte devient transparent à la fin : le pixel déjà peint ne compte que pour sa propre opacité.
  const dessous = image.data[place + 3] / 255;
  const total = opacite + dessous * (1 - opacite);
  for (let i = 0; i < 3; i++) {
    image.data[place + i] = (couleur[i] * opacite + image.data[place + i] * dessous * (1 - opacite)) / total;
  }
  image.data[place + 3] = 255 * total;
}

function retirerCarteAratyr(boss) {
  // Enlève la carte de la page. Sans effet si elle n’est pas affichée.
  boss.carte?.toile.remove();
  boss.carte = null;
}
