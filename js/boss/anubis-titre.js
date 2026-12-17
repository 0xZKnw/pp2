// Carte de titre d’Anubis : son nom se forme dans le sable sur un fond noir, puis le vent l’emporte.
// L’image est calculée en gros pixels sur un petit canvas, posé par-dessus le jeu et ses indicateurs.
const ANUBIS_CARTE = { noir: 110, depart: 180, forme: 1150, vent: 2250, fin: 3000 }; // En millisecondes.
const ANUBIS_CARTE_TONS = [[74, 37, 24], [112, 62, 33], [157, 96, 45], [201, 142, 66], [233, 184, 99], [250, 220, 152], [255, 246, 214]];

function creerCarteAnubis(scene, boss) {
  // Dessine le nom une seule fois, puis transforme chaque pixel plein en grain de sable.
  const { width, height } = scene.scale;
  const pas = Math.max(2, Math.round(width / 400));
  const largeur = Math.ceil(width / pas);
  const hauteur = Math.ceil(height / pas);
  const toile = document.createElement("canvas");
  toile.id = "carte-anubis";
  toile.width = largeur;
  toile.height = hauteur;
  toile.setAttribute("role", "img");
  toile.setAttribute("aria-label", "Anubis");
  document.getElementById("partie").append(toile);
  const pinceau = toile.getContext("2d");
  boss.carte = { toile, pinceau, image: pinceau.createImageData(largeur, hauteur), grains: semerTitreAnubis(largeur, hauteur), coulees: [] };
}

function semerTitreAnubis(largeur, hauteur) {
  // Lit le dessin du nom et donne à chaque grain sa couleur, son heure d’arrivée et son envol.
  const modele = document.createElement("canvas");
  modele.width = largeur;
  modele.height = hauteur;
  const pinceau = modele.getContext("2d", { willReadFrequently: true });
  const cadre = tracerTitreAnubis(pinceau, largeur, hauteur);
  const points = pinceau.getImageData(0, 0, largeur, hauteur).data;
  const plein = (x, y) => x >= 0 && y >= 0 && x < largeur && y < hauteur && points[4 * (y * largeur + x) + 3] > 127;
  const grains = [];
  for (let y = 0; y < hauteur; y++) {
    for (let x = 0; x < largeur; x++) {
      if (!plein(x, y)) continue;
      const bas = !plein(x, y + 1);
      // Le bas des lettres s’effrite déjà un peu.
      if (bas && Math.random() < 0.3) continue;
      const retard = ANUBIS_CARTE.depart + 420 * x / largeur + 190 * Math.random();
      grains.push({
        x, y, bas, retard, couleur: ANUBIS_CARTE_TONS[tonSable(plein, cadre, x, y)],
        recul: 40 + 110 * Math.random(), houle: 6.3 * Math.random(), hauteurVol: 3 + 13 * Math.random(),
        envol: ANUBIS_CARTE.vent + 300 * x / largeur + 130 * Math.random(),
      });
    }
  }
  return grains;
}

function tracerTitreAnubis(pinceau, largeur, hauteur) {
  // Écrit le nom aussi grand que possible, entre deux filets. Un ankh coupe celui du bas.
  const nom = "ANUBIS";
  pinceau.font = '100px "Jersey 10", monospace';
  const taille = Math.floor(Math.min(largeur * 0.74 / pinceau.measureText(nom).width, hauteur * 0.0052) * 100);
  pinceau.font = taille + 'px "Jersey 10", monospace';
  pinceau.fillStyle = "#ffffff";
  const mesure = pinceau.measureText(nom);
  const haut = mesure.actualBoundingBoxAscent;
  const base = Math.round(hauteur / 2 + haut / 2 - taille * 0.04);
  const centre = Math.round(largeur / 2);
  pinceau.fillText(nom, Math.round(centre - mesure.width / 2), base);
  const demi = Math.round(mesure.width / 2);
  const trait = Math.max(1, Math.round(taille / 70));
  const marge = Math.round(taille * 0.2);
  const unite = Math.max(1, Math.round(taille / 45));
  const filetHaut = Math.round(base - haut - marge);
  const filetBas = base + marge + 4 * unite;
  for (const cote of [-1, 1]) {
    // Chaque filet s’amincit vers l’extérieur.
    for (const [part, epaisseur] of [[0.55, 2 * trait], [1, trait]]) {
      const ecart = 8 * unite;
      const longueur = Math.round((demi - ecart) * part);
      for (const [y, debut] of [[filetHaut, 3 * unite], [filetBas, ecart]]) {
        pinceau.fillRect(cote > 0 ? centre + debut : centre - debut - longueur, y, longueur, epaisseur);
      }
    }
  }
  // Un losange en haut et un ankh en bas, dessinés case par case.
  const motifs = [[["..1..", ".111.", "11111", ".111.", "..1.."], filetHaut], [["..111..", ".11.11.", ".1...1.", ".11.11.", "..111..", "1111111", "1111111", "..111..", "..111..", "..111.."], filetBas]];
  for (const [motif, milieu] of motifs) {
    motif.forEach((ligne, j) => [...ligne].forEach((case_, i) => {
      if (case_ === "1") pinceau.fillRect(centre + Math.round((i - ligne.length / 2) * unite), milieu + Math.round((j - motif.length / 2) * unite), unite, unite);
    }));
  }
  return { haut: base - haut, bas: base };
}

function tonSable(plein, cadre, x, y) {
  // Éclaire le haut des lettres, creuse leur bas et y trace des rides, comme le vent sur une dune.
  const v = Math.max(0, Math.min(1, (y - cadre.haut) / (cadre.bas - cadre.haut)));
  const ride = Math.sin(y * 0.62 + 2.4 * Math.sin(x * 0.045) + 1.1 * Math.sin(x * 0.13 + y * 0.05));
  let ton = 4.5 - 2.5 * v + 0.75 * ride + (Math.random() - 0.5) * 1.3;
  if (!plein(x, y + 1) || !plein(x + 1, y)) ton -= 1.7;
  if (!plein(x - 1, y)) ton += 0.8;
  if (!plein(x, y - 1)) ton = 6;
  return Math.max(0, Math.min(6, Math.round(ton)));
}

function avancerCarteAnubis(scene, boss, temps, delta) {
  // Affiche la carte pendant sa durée. Rend la main au soleil dès que le dernier grain s’est envolé.
  if (temps < 0 || temps >= ANUBIS_CARTE.fin) return retirerCarteAnubis(boss);
  if (!boss.carte) {
    creerCarteAnubis(scene, boss);
    scene.sonCombat?.("anubisImpact");
    scene.sonCombat?.("anubisTraine");
  }
  if (passeInstant(temps, delta, ANUBIS_CARTE.forme - 250)) scene.sonCombat?.("anubisPose");
  if (passeInstant(temps, delta, ANUBIS_CARTE.vent)) scene.sonCombat?.("anubisSable");
  const { pinceau, image, grains } = boss.carte;
  const noir = part(temps, 0, ANUBIS_CARTE.noir) * (1 - part(temps, ANUBIS_CARTE.fin - 420, ANUBIS_CARTE.fin));
  const points = image.data;
  for (let i = 0; i < points.length; i += 4) {
    points[i] = points[i + 1] = points[i + 2] = 0;
    points[i + 3] = 255 * noir;
  }
  // Un reflet balaie les lettres une fois formées.
  const reflet = image.width * (1.3 * part(temps, ANUBIS_CARTE.forme, ANUBIS_CARTE.forme + 800) - 0.15);
  for (const grain of grains) {
    const arrivee = part(temps, grain.retard, grain.retard + 420);
    const depart = part(temps, grain.envol, grain.envol + 380);
    if (arrivee <= 0 || depart >= 1) continue;
    const loin = (1 - arrivee) * (1 - arrivee);
    const vol = depart * depart;
    const x = Math.round(grain.x - loin * grain.recul + vol * grain.recul * 1.3);
    const y = Math.round(grain.y + loin * grain.hauteurVol * Math.sin(grain.houle + temps / 90) - vol * grain.hauteurVol * 1.8);
    const brille = Math.abs(grain.x - reflet + (grain.y - image.height / 2) * 0.5) < image.width * 0.022 ? 1.35 : 1;
    peindreGrain(image, x, y, grain.couleur, 1 - 0.8 * depart, brille);
  }
  coulerSable(boss.carte, temps, delta);
  pinceau.putImageData(image, 0, 0);
}

function peindreGrain(image, x, y, couleur, opacite, brille) {
  // Écrit un pixel dans l’image, sans jamais déborder sur la ligne voisine.
  if (x < 0 || y < 0 || x >= image.width || y >= image.height) return;
  const place = 4 * (y * image.width + x);
  for (let i = 0; i < 3; i++) image.data[place + i] = couleur[i] * brille;
  image.data[place + 3] = Math.max(image.data[place + 3], 255 * opacite);
}

function coulerSable(carte, temps, delta) {
  // De fins filets de sable tombent du bas des lettres tant que le nom tient.
  const { grains, coulees, image } = carte;
  if (temps > ANUBIS_CARTE.forme - 300 && temps < ANUBIS_CARTE.vent) {
    for (let i = 0; i < 4; i++) {
      const source = grains[Math.floor(Math.random() * grains.length)];
      if (source?.bas) coulees.push({ x: source.x, y: source.y + 1, vitesse: 8, age: 0, couleur: source.couleur });
    }
  }
  for (let i = coulees.length - 1; i >= 0; i--) {
    const grain = coulees[i];
    grain.age += delta;
    grain.vitesse += 110 * delta / 1000;
    grain.y += grain.vitesse * delta / 1000;
    if (grain.age > 900) coulees.splice(i, 1);
    else if (temps < ANUBIS_CARTE.fin - 420) peindreGrain(image, Math.round(grain.x), Math.round(grain.y), grain.couleur.map((ton) => ton * (1 - grain.age / 900)), 1, 1);
  }
}

function retirerCarteAnubis(boss) {
  // Enlève la carte de la page. Sans effet si elle n’est pas affichée.
  boss.carte?.toile.remove();
  boss.carte = null;
}
