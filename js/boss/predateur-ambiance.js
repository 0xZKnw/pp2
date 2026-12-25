// L’arène du Prédateur vit avec le combat : soleil et lucioles, puis nuit noire, puis orage.
// Le sol garde les traces des coups : cratères, griffures et sang. Rien ici ne blesse le joueur.
const NID_TRACES = { l: 700, h: 540 }; // Taille du calque des traces. Il est affiché à l’échelle 2, comme le sol.
const LUCIOLES = 26;
const LUCIOLE_FUITE = 0.55; // En radians : près de la cachette du raptor, les lucioles s’éteignent.

const PIXEL_SOL = 6; // Taille des marches des ombres et des zones dessinées au sol, en pixels du jeu.

function creerAmbiance(scene, boss) {
  // Prépare les calques de lumière et le sol qui se marque.
  const { arene } = boss;
  if (scene.textures.exists("nid-traces")) scene.textures.remove("nid-traces");
  const traces = scene.textures.createCanvas("nid-traces", NID_TRACES.l, NID_TRACES.h);
  arene.traces = traces.getContext();
  arene.surface = traces;
  const image = (cle, echelle, profondeur) => scene.add.image(arene.x, arene.y, cle).setScale(echelle).setDepth(profondeur).setAlpha(0);
  arene.images.push(image("nid-traces", 2, -2.4).setAlpha(1));
  arene.rayons = image(texturePeinte(scene, "nid-rayons", 360, 260, peindreRayonsNid), 4, 4.72).setBlendMode(Phaser.BlendModes.ADD);
  arene.nuit = image(texturePeinte(scene, "nid-nuit", 340, 220, peindreNuitNid), 9, 4.68);
  arene.brumes = [0, 1, 2].map((i) => image(texturePeinte(scene, "nid-brume", 220, 70, peindreBrumeNid), 5 + i, 4.66));
  arene.images.push(arene.rayons, arene.nuit, ...arene.brumes);
  arene.lucioles = Array.from({ length: LUCIOLES }, (vide, i) => ({ angle: i / LUCIOLES * 2 * Math.PI, part: 0.35 + 0.6 * Math.random(), phase: 9 * Math.random(), eclat: 0 }));
  arene.foudre = 5000;
  arene.pluie = 0;
}

function texturePeinte(scene, cle, largeur, hauteur, opacite) {
  // Peint une seule fois un calque de lumière, avec une trame de points comme dans les vieux jeux.
  if (scene.textures.exists(cle)) return cle;
  const toile = scene.textures.createCanvas(cle, largeur, hauteur);
  const pinceau = toile.getContext();
  const image = pinceau.createImageData(largeur, hauteur);
  const trame = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let y = 0; y < hauteur; y++) {
    for (let x = 0; x < largeur; x++) {
      const [r, v, b, force] = opacite(x / largeur * 2 - 1, y / hauteur * 2 - 1);
      const niveau = Math.floor(force * 8 + trame[(y & 3) * 4 + (x & 3)] / 16) / 8;
      image.data.set([r, v, b, 255 * Math.max(0, Math.min(1, niveau))], 4 * (y * largeur + x));
    }
  }
  pinceau.putImageData(image, 0, 0);
  toile.refresh();
  return cle;
}

function peindreRayonsNid(x, y) {
  // Des rayons de soleil percent la canopée en biais.
  const travers = x + 0.55 * y;
  const force = [[-0.62, 0.1], [-0.2, 0.17], [0.3, 0.08], [0.62, 0.14]].reduce((total, [place, large]) => total + Math.max(0, 1 - Math.abs(travers - place) / large), 0);
  return [255, 226, 140, 0.55 * force * Math.max(0, 1 - Math.abs(x) ** 3) * Math.max(0, 0.95 - 0.55 * (y + 1))];
}

function peindreNuitNid(x, y) {
  // Le noir se referme autour du joueur : on ne voit clair que près de lui.
  return [2, 6, 12, Math.min(1, Math.max(0, (Math.hypot(x * 1.15, y * 1.25) - 0.17) * 1.9))];
}

function peindreBrumeNid(x, y) {
  // Un banc de brume plat, plus épais en bas.
  const bosse = 0.5 + 0.28 * Math.sin(x * 7) + 0.22 * Math.sin(x * 13 + 2);
  return [150, 190, 180, 0.8 * Math.max(0, 1 - Math.abs(x) ** 2) * Math.max(0, bosse - Math.abs(y * 1.3))];
}

function marquerNid(boss, type, x, y, taille = 1, angle = 0) {
  // Grave une trace dans le sol du nid. Elle reste jusqu’à la fin du combat.
  const { arene } = boss;
  if (!arene?.traces) return;
  const pinceau = arene.traces;
  const px = (x - arene.x) / 2 + NID_TRACES.l / 2;
  const py = (y - arene.y) / 2 + NID_TRACES.h / 2;
  const trait = (couleur, longueur, epaisseur, cap, depart = 0) => {
    // Un sillon carré par carré, plus fin aux deux bouts.
    pinceau.fillStyle = couleur;
    for (let i = 0; i < longueur; i++) {
      const large = Math.max(1, Math.round(epaisseur * Math.sin(Math.PI * (i + 1) / (longueur + 1))));
      pinceau.fillRect(Math.round(px + Math.cos(cap) * (depart + i) + 2 * Math.sin(i * 0.7)), Math.round(py + Math.sin(cap) * (depart + i) * 0.7), large, large);
    }
  };
  if (type === "sang") {
    // Une flaque au bord déchiré, puis des gouttes projetées tout autour.
    peindreFlaque(pinceau, Math.round(px), Math.round(py), 17 * taille, 7 * taille);
    for (let i = 0; i < 9; i++) {
      const cap = Math.random() * 2 * Math.PI;
      const loin = (17 + 20 * Math.random()) * taille;
      peindreFlaque(pinceau, Math.round(px + Math.cos(cap) * loin), Math.round(py + Math.sin(cap) * loin * 0.5), 1 + 3 * Math.random(), 1 + 1.5 * Math.random());
    }
  }
  if (type === "cratere") {
    creuserTerre(pinceau, Math.round(px), Math.round(py), 46 * taille, 25 * taille);
    for (let i = 0; i < 9; i++) trait("#140d0acc", (12 + 22 * Math.random()) * taille, 3, i / 9 * 2 * Math.PI + Math.random() * 0.5, 40 * taille);
  }
  if (type === "sillon") for (let i = 0; i < taille; i++) {
    // Un morceau de sillon continu : un creux sombre, une lèvre claire à droite et des mottes rejetées.
    const cote = Math.round(px + 2 * Math.sin((py + i) * 0.11 + px) + Math.sin((py + i) * 0.37));
    const large = 3 + Math.round(1.5 * Math.abs(Math.sin((py + i) * 0.053 + px)));
    pinceau.fillStyle = "#150e0acc";
    pinceau.fillRect(cote - large, Math.round(py) + i, 2 * large, 1);
    pinceau.fillStyle = "#7d5f3f99";
    pinceau.fillRect(cote + large, Math.round(py) + i, 1 + (i % 3 === 0), 1);
    if (Math.random() > 0.13) continue;
    pinceau.fillStyle = Math.random() < 0.5 ? "#5e4630cc" : "#2c1f16cc";
    pinceau.fillRect(cote + (Math.random() < 0.5 ? -1 : 1) * (large + 2 + Math.floor(5 * Math.random())), Math.round(py) + i, 2, 2);
  }
  if (type === "griffes") for (const cote of [-1, 0, 1]) {
    pinceau.save();
    pinceau.translate(Math.round(-Math.sin(angle) * cote * 9), Math.round(Math.cos(angle) * cote * 7));
    trait("#0f0a08cc", 58 * taille, 4, angle, -29 * taille);
    trait("#7a5e3e77", 50 * taille, 1, angle, -25 * taille);
    pinceau.restore();
  }
  arene.surface.refresh();
}

function peindreFlaque(pinceau, cx, cy, rx, ry) {
  // Remplit une tache de sang pixel par pixel. Son bord ondule au hasard.
  const decalage = 9 * Math.random();
  for (let j = -Math.ceil(ry * 1.4); j <= ry * 1.4; j++) {
    for (let i = -Math.ceil(rx * 1.4); i <= rx * 1.4; i++) {
      const angle = Math.atan2(j / ry, i / rx);
      const ecart = Math.hypot(i / rx, j / ry) / (1 + 0.22 * Math.sin(3 * angle + decalage) + 0.14 * Math.sin(5 * angle + 2 * decalage));
      if (ecart > 1) continue;
      pinceau.fillStyle = ecart < 0.62 && j < 0 ? "#6a0f18d0" : ecart < 0.8 ? "#4c0910d0" : "#33060cc0";
      pinceau.fillRect(cx + i, cy + j, 1, 1);
    }
  }
}

function creuserTerre(pinceau, cx, cy, rx, ry) {
  // Un creux de terre au bord irrégulier : le haut est dans l’ombre, le bord du bas accroche la lumière.
  const decalage = 9 * Math.random();
  for (let j = -Math.ceil(ry * 1.2); j <= ry * 1.2; j++) {
    for (let i = -Math.ceil(rx * 1.2); i <= rx * 1.2; i++) {
      const angle = Math.atan2(j / ry, i / rx);
      const bord = 1 + 0.08 * Math.sin(3 * angle + decalage) + 0.06 * Math.sin(7 * angle + 2 * decalage);
      const ecart = Math.hypot(i / rx, j / ry) / bord + 0.09 * (Math.random() - 0.5);
      if (ecart > 1) continue;
      if (ecart > 0.86) pinceau.fillStyle = j > 0 ? "#80613f99" : "#120c0999";
      else pinceau.fillStyle = ecart + 0.5 * j / ry < 0.45 ? "#17100c80" : "#2a1d1580";
      pinceau.fillRect(cx + i, cy + j, 1, 1);
    }
  }
}

function animerAmbiance(scene, boss, delta) {
  // Choisit la lumière de l’étape : jour, nuit de chasse, puis orage.
  const { arene } = boss;
  if (!arene) return;
  const chasse = boss.etat === "chasse";
  const orage = boss.etat === "colosse" || boss.etat === "agonie";
  const suivi = 1 - Math.exp(-delta / 700);
  const viser = (image, but) => image.setAlpha(image.alpha + (but - image.alpha) * suivi);
  viser(arene.rayons, boss.etat === "couple" ? 0.34 + 0.08 * Math.sin(boss.age / 1300) : 0);
  viser(arene.nuit, chasse ? 0.86 : boss.colosse?.noir ? (boss.colosse.suite[0]?.type === "charger" ? NOIR.charge : NOIR.nuit) : 0);
  arene.nuit.setPosition(scene.joueur.x, scene.joueur.y);
  arene.brumes.forEach((brume, i) => {
    // Tant que la bête guette en silence, la brume reste épaisse.
    viser(brume, chasse ? 0.42 : orage ? (boss.finale ? 0.16 : 0.3) : 0);
    brume.setPosition(arene.x + 1500 * Math.sin(boss.age / (15000 + 4000 * i) + i * 2.1), arene.y - 260 + 280 * i);
  });
  const air = boss.air.clear();
  dessinerLucioles(scene, boss, air, chasse, orage);
  // Des feuilles se détachent de la canopée. Dans l’orage, le vent les emporte.
  const vue = scene.cameras.main.worldView;
  if (delta > 0 && Math.random() < delta / (orage ? 90 : 420)) {
    semerGrains(boss, vue.x + Math.random() * vue.width, vue.y + Math.random() * vue.height * 0.7, 1, { couleurs: PREDATEUR_FEUILLES, force: orage ? 420 : 70, angle: orage ? 2.7 : 1.9, ouverture: 0.8, gravite: 46, duree: 1900, taille: 8 });
  }
  // La pluie reste fine jusqu’à la furie de la bête.
  arene.pluie += ((orage ? (boss.finale ? 1 : 0.45) : 0) - arene.pluie) * suivi;
  if (arene.pluie > 0.05) dessinerPluie(scene, boss, air);
  if (boss.etat === "agonie") boss.colosse.fond.clear();
  if (boss.etat !== "colosse") return;
  avancerTempete(scene, boss, delta);
}

function dessinerLucioles(scene, boss, air, chasse, orage) {
  // Des points dorés flottent. Pendant la chasse, ils se rangent contre les feuilles et s’éteignent là où le raptor passe.
  const { arene } = boss;
  for (const [i, luciole] of arene.lucioles.entries()) {
    const errance = 0.16 * Math.sin(boss.age / 2100 + luciole.phase * 3);
    const place = placerSurNid(arene, luciole.angle + errance, chasse ? 0.99 : luciole.part);
    const y = place.y - 46 - 22 * Math.sin(boss.age / 760 + luciole.phase);
    const cache = chasse && boss.vengeur.cache && Math.abs(Phaser.Math.Angle.Wrap(luciole.angle + errance - boss.chasse.angle)) < LUCIOLE_FUITE;
    const but = orage || cache ? 0 : boss.etat === "couple" && i % 2 ? 0 : 0.55 + 0.45 * Math.sin(boss.age / 420 + luciole.phase * 5);
    luciole.eclat += (but - luciole.eclat) * (cache ? 0.2 : 0.05);
    if (luciole.eclat < 0.05) continue;
    const x = 2 * Math.round(place.x / 2);
    const haut = 2 * Math.round(y / 2);
    air.fillStyle(0xc8e070, 0.16 * luciole.eclat).fillRect(x - 8, haut - 8, 20, 20);
    air.fillStyle(0xeaff9a, luciole.eclat).fillRect(x, haut, 4, 4);
  }
}

function dessinerPluie(scene, boss, air) {
  // La pluie tombe en biais. Elle éclate au sol en petites gouttes.
  const { x, y, width, height } = scene.cameras.main.worldView;
  const { pluie, orage = 0 } = boss.arene;
  const vent = orage && forceVent(boss.arene, x + width / 2);
  // Plus l’orage est fort, plus la pluie est serrée et couchée par le vent.
  const nombre = matchMedia("(prefers-reduced-motion: reduce)").matches ? 14 : Math.round(58 + 92 * orage);
  const penche = 0.22 + 1.1 * vent;
  const long = 9 + 9 * orage;
  for (let i = 0; i < nombre; i++) {
    const vitesse = 1.5 + i % 5 * 0.16;
    const haut = (boss.age * vitesse + i * 397) % (height + 160) - 80;
    const cote = ((i * 211.7 - haut * penche) % width + width) % width;
    air.fillStyle(i % 3 ? 0x8fb4c4 : 0xc8e2ea, ((i % 3 ? 0.24 : 0.36) + 0.14 * orage) * pluie);
    for (let k = 0; k < 4; k++) air.fillRect(Math.round(x + cote - k * long * penche), Math.round(y + haut + k * long), 2 + Math.round(1.4 * orage), long);
    if (i % 3) continue;
    // La goutte change de place à chaque éclaboussure.
    const tour = Math.floor(boss.age / 260 + i * 0.37);
    const age = (boss.age / 260 + i * 0.37) % 1;
    const gx = x + (tour * 173 + i * 89) % width;
    const gy = y + (tour * 97 + i * 151) % height;
    air.fillStyle(0xb4d2dc, 0.4 * pluie * (1 - age)).fillRect(gx - 3 - 7 * age, gy - 5 * age, 3, 3).fillRect(gx + 3 + 7 * age, gy - 5 * age, 3, 3);
  }
}

function enMarches(points, pas, ferme = true, x = 0, y = 0) {
  // Remplace les bords lisses d’une forme par des marches de pixels, comme sur les dessins. x et y donnent le départ de la grille.
  const marches = [];
  for (let i = 0; i < points.length - (ferme ? 0 : 1); i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const nombre = Math.max(1, Math.ceil(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) / pas));
    for (let k = 0; k < nombre; k++) {
      const point = { x: x + pas * Math.round((a.x + (b.x - a.x) * k / nombre - x) / pas), y: y + pas * Math.round((a.y + (b.y - a.y) * k / nombre - y) / pas) };
      const avant = marches[marches.length - 1];
      if (avant && avant.x === point.x && avant.y === point.y) continue;
      if (avant && avant.x !== point.x && avant.y !== point.y) marches.push({ x: point.x, y: avant.y });
      marches.push(point);
    }
  }
  return marches;
}

function arcAuSol(x, y, rx, ry, debut = 0, fin = 2 * Math.PI) {
  // Donne les points d’un arc posé à plat sur le sol.
  const nombre = Math.max(8, Math.ceil((fin - debut) * Math.max(rx, ry) / 14));
  return Array.from({ length: nombre + 1 }, (_, i) => ({ x: x + Math.cos(debut + (fin - debut) * i / nombre) * rx, y: y + Math.sin(debut + (fin - debut) * i / nombre) * ry }));
}

function remplirOvale(dessin, x, y, largeur, hauteur) {
  // Remplit un ovale en gros pixels, avec la couleur déjà choisie.
  if (largeur < 8 || hauteur < 8) return;
  dessin.fillPoints(enMarches(arcAuSol(x, y, largeur / 2, hauteur / 2), PIXEL_SOL, true, x, y), true);
}

function tracerOvale(dessin, x, y, largeur, hauteur) {
  // Trace le bord d’un ovale en gros pixels, avec le trait déjà choisi.
  dessin.strokePoints(enMarches(arcAuSol(x, y, largeur / 2, hauteur / 2), PIXEL_SOL, true, x, y), true, true);
}

function grifferSol(dessin, a, b, taille) {
  // Remplit une griffure en gros pixels, avec la couleur déjà choisie : large au milieu, fine aux deux bouts, jamais coupée.
  const couche = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y);
  const [u, v] = couche ? ["x", "y"] : ["y", "x"];
  const nombre = Math.max(1, Math.round(Math.abs(b[u] - a[u]) / 8));
  const bords = [[], []];
  for (let i = 0; i < nombre; i++) {
    const milieu = 4 * Math.round((a[v] + (b[v] - a[v]) * (i + 0.5) / nombre) / 4);
    const demi = Math.max(2, 2 * Math.round(taille * Math.sin(Math.PI * (i + 0.5) / nombre) / 2));
    bords.forEach((bord, cote) => {
      for (const k of [i, i + 1]) bord.push({ [u]: a[u] + (b[u] - a[u]) * k / nombre, [v]: milieu + (cote ? demi : -demi) });
    });
  }
  dessin.fillPoints([...bords[0], ...bords[1].reverse()], true);
}

function avancerOndesNid(boss, delta) {
  // Dessine les ondes de choc en gros pixels : elles s’élargissent et pâlissent.
  boss.ondes = boss.ondes.filter((onde) => (onde.age += delta) < onde.duree);
  for (const { x, y, rayon, duree, couleur, aplat, age } of boss.ondes) {
    const p = age / duree;
    const taille = 2 * rayon * (1 - (1 - p) * (1 - p));
    boss.dessin.lineStyle(16 * (1 - p) + 2, couleur, (1 - p) * 0.9);
    tracerOvale(boss.dessin, x, y, taille, taille * aplat);
    boss.dessin.lineStyle(5 * (1 - p) + 1, ANUBIS_BLANC, 1 - p);
    tracerOvale(boss.dessin, x, y, 0.85 * taille, 0.85 * taille * aplat);
  }
}
