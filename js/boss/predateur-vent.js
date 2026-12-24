// Le vent de l’orage. Il se lève avec la colère du Prédateur : plantes et palmiers se couchent, et les feuilles arrachées traversent l’écran.
// Il souffle toujours de droite à gauche. C’est un décor : il ne pousse pas le joueur.
const VENT = { niveaux: 8, image: 85, monte: 260, tient: 1500, retombe: 620, vitesse: 2.6, repos: [2600, 900] }; // Nombre de courbures, puis des durées en millisecondes, la vitesse d’une rafale en pixels par milliseconde, et le temps entre deux rafales (du plus calme au plus violent).
const VENT_PLANTE = { marge: 96, large: 128, haut: 112, courbe: 88 }; // Taille d’une plante et recul de sa pointe, en pixels de l’image.
const VENT_ARBRE = { marge: 200, large: 220, haut: 393, pied: 138, courbe: 172 };
const VENT_FEUILLES = [0x4f8239, 0x2f6130, 0x6f8f3a, 0x838b3c, 0x9a7a34, 0x1d4527];
// Palmiers du fond, depuis le centre du nid. Ils sont là dès que la bête entre.
const PALMIERS = [{ x: -700, y: -270 }, { x: -270, y: -400 }, { x: 250, y: -420 }, { x: 680, y: -290 }, { x: -1160, y: 60 }, { x: 1200, y: 30 }, { x: 1260, y: 600 }, { x: -1220, y: 620 }];
const FOURRES = { nombre: 76, x: 1420, y: 1050 }; // Touffes sombres semées dans la forêt, pour qu’elle bouge tout entière, et leur étendue autour du nid.

function preparerVent(scene) {
  // Dessine une fois pour toutes chaque plante et chaque palmier, du plus droit au plus couché. Chaque rang de pixels recule un peu plus que celui du dessous.
  if (scene.textures.exists("vent-plantes")) return;
  const plante = scene.textures.get("nid-feuillage").getSourceImage();
  const { niveaux } = VENT;
  const p = VENT_PLANTE;
  const casePlante = p.marge + p.large + 8;
  const plantes = scene.textures.createCanvas("vent-plantes", casePlante * niveaux, p.haut * 12);
  for (let forme = 0; forme < 12; forme++) {
    for (let niveau = 0; niveau < niveaux; niveau++) {
      courberImage(plantes.context, plante, { x: forme % 6 * p.large, y: 0, large: p.large, haut: p.haut, miroir: forme > 5 }, niveau * casePlante + p.marge, forme * p.haut, (rang) => reculPlante(niveau, rang));
      plantes.add(forme * niveaux + niveau, 0, niveau * casePlante, forme * p.haut, casePlante, p.haut);
    }
  }
  plantes.refresh();
  const a = VENT_ARBRE;
  const [planche, x, y] = PREDATEUR_PLANCHES["nid-arbre"].places[0];
  const arbre = scene.textures.get("nid-arbre-" + planche).getSourceImage();
  const caseArbre = a.marge + a.large + 10;
  const arbres = scene.textures.createCanvas("vent-arbres", caseArbre * niveaux, a.haut * 2);
  for (let miroir = 0; miroir < 2; miroir++) {
    for (let niveau = 0; niveau < niveaux; niveau++) {
      courberImage(arbres.context, arbre, { x, y, large: a.large, haut: a.haut, miroir: miroir === 1 }, niveau * caseArbre + a.marge, miroir * a.haut, (rang) => reculArbre(niveau, rang) + ondeArbre(niveau, rang));
      arbres.add(miroir * niveaux + niveau, 0, niveau * caseArbre, miroir * a.haut, caseArbre, a.haut);
    }
  }
  arbres.refresh();
  // Ce qui pousse dans la forêt est plus sombre, comme tout ce qui l’entoure.
  copierSombre(scene, arbres, "vent-fond", caseArbre, a.haut, 0.5);
  copierSombre(scene, plantes, "vent-fourres", casePlante, p.haut, 0.55);
}

function copierSombre(scene, source, nom, large, haut, ombre) {
  // Fait une copie assombrie d’une planche, avec les mêmes cases.
  const { width, height } = source.getSourceImage();
  const copie = scene.textures.createCanvas(nom, width, height);
  copie.context.drawImage(source.getSourceImage(), 0, 0);
  copie.context.globalCompositeOperation = "source-atop";
  copie.context.fillStyle = `rgba(4, 14, 14, ${ombre})`;
  copie.context.fillRect(0, 0, width, height);
  const colonnes = Math.round(width / large);
  for (let i = 0; i < colonnes * Math.round(height / haut); i++) copie.add(i, 0, i % colonnes * large, Math.floor(i / colonnes) * haut, large, haut);
  copie.refresh();
}

function courberImage(pinceau, source, zone, x, y, recul) {
  // Recopie une image rang par rang, chacun décalé vers la gauche d’un nombre entier de pixels.
  for (let rang = 0; rang < zone.haut; rang++) {
    pinceau.save();
    pinceau.translate(x - Math.round(recul(zone.haut - rang)) + (zone.miroir ? zone.large : 0), y + rang);
    if (zone.miroir) pinceau.scale(-1, 1);
    pinceau.drawImage(source, zone.x, zone.y + rang, zone.large, 1, 0, 0, zone.large, 1);
    pinceau.restore();
  }
}

function reculPlante(niveau, hauteur) {
  // Donne le recul d’un rang de la plante, selon sa hauteur depuis le sol.
  return VENT_PLANTE.courbe * niveau / (VENT.niveaux - 1) * (hauteur / 84) ** 1.5;
}

function reculArbre(niveau, hauteur) {
  // Le tronc plie peu à son pied et beaucoup à son sommet.
  return VENT_ARBRE.courbe * niveau / (VENT.niveaux - 1) * (hauteur / VENT_ARBRE.haut) ** 1.8;
}

function ondeArbre(niveau, hauteur) {
  // Les palmes ondulent. Le tronc, lui, reste lisse.
  return hauteur < 210 ? 0 : 3.4 * Math.min(1, niveau / 3) * Math.sin(hauteur / 11 + niveau * 2.4) * Math.min(1, (hauteur - 210) / 60);
}

function planterPalmiers(scene, arene) {
  // Dresse les palmiers et les fourrés du fond avant l’entrée de la bête. Une touffe cache le pied de chaque palmier.
  preparerVent(scene);
  arene.fourres = [];
  for (let i = 0; i < FOURRES.nombre; i++) {
    // Deux suites de nombres sans répétition visible les sèment régulièrement, sauf dans le nid.
    const x = arene.x + FOURRES.x * (2 * (i * 0.7549 % 1) - 1);
    const y = arene.y + FOURRES.y * (2 * (i * 0.5698 % 1) - 1);
    if (Math.hypot((x - arene.x) / NID.x, (y - 70 - arene.y) / NID.y) < 1.5) continue;
    const { marge, large } = VENT_PLANTE;
    const objet = scene.add.image(x, y, "vent-fourres", i % 12 * VENT.niveaux).setOrigin((marge + large / 2) / (marge + large + 8), 0.96).setScale(2.1).setDepth(rangForet(y - arene.y, -2.4));
    arene.images.push(objet);
    arene.fourres.push({ objet, forme: i % 12, phase: i * 1.7 });
  }
  arene.palmiers = PALMIERS.map(({ x, y }, i) => {
    const miroir = i % 2;
    const { marge, large, pied, haut } = VENT_ARBRE;
    const place = marge + (miroir ? large - pied : pied);
    const image = scene.add.image(arene.x + x, arene.y + y, "vent-fond", miroir * VENT.niveaux).setOrigin(place / (marge + large + 10), 1).setScale(1.7 + 0.12 * (i % 3)).setDepth(rangForet(y, -2.3));
    const souche = scene.add.image(image.x, image.y + 40, "vent-fourres", i % 3 * VENT.niveaux).setScale(2.2).setDepth(rangForet(y, -2.2));
    souche.setOrigin((VENT_PLANTE.marge + VENT_PLANTE.large / 2) / (VENT_PLANTE.marge + VENT_PLANTE.large + 8), 0.96);
    arene.fourres.push({ objet: souche, forme: i % 3, phase: i });
    arene.images.push(image, souche);
    return { image, miroir, phase: i * 2.1, haut };
  });
}

function rangForet(y, fond) {
  // Ce qui pousse en bas de l’image passe devant la bête : elle traverse vraiment la forêt.
  return (y > 380 ? 4.56 : fond) + y / 20000;
}

function avancerVent(scene, boss, delta) {
  // Fait passer les rafales, courbe chaque plante et chaque arbre, puis emporte les feuilles.
  const { arene } = boss;
  if (arene.orage < 0.05) return;
  const calme = mouvementReduit();
  const { monte, tient, retombe, vitesse, repos } = VENT;
  arene.rafale = (arene.rafale ?? 99999) + delta;
  if (arene.rafale > monte + tient + retombe + 2600 / vitesse + repos[0] + (repos[1] - repos[0]) * arene.orage) leverRafale(scene, boss);
  // Le décor ne change que douze fois par seconde : on voit chaque image, comme sur les personnages.
  arene.pasVent = (arene.pasVent || 0) + delta;
  if (arene.pasVent > VENT.image) {
    arene.pasVent = 0;
    arene.imageVent = (arene.imageVent || 0) + 1;
    for (const plante of arene.plantes) courberPlante(arene, plante, calme);
    const { left, right, top, bottom } = scene.cameras.main.worldView;
    for (const { objet, forme, phase } of arene.fourres || []) {
      // Une touffe hors de l’écran n’est pas dessinée.
      objet.setVisible(objet.x > left - 250 && objet.x < right + 420 && objet.y > top && objet.y < bottom + 250);
      if (objet.visible) objet.setFrame(forme * VENT.niveaux + niveauVent(arene, objet.x, phase, calme), false, false);
    }
    for (const palmier of arene.palmiers || []) palmier.image.setFrame(palmier.miroir * VENT.niveaux + niveauVent(arene, palmier.image.x, palmier.phase, calme));
    for (const arbre of arene.arbres) if (arbre.chute === undefined) courberArbre(arene, arbre, calme);
  }
  emporterFeuilles(scene, boss, delta, calme);
}

function leverRafale(scene, boss) {
  // Lance une rafale depuis la droite. On l’entend passer d’un côté à l’autre dans les feuillages.
  boss.arene.rafale = 0;
  scene.sonCombat?.("predateurFeuillesDroite", 0.7);
  boss.arene.sonRafale = 420;
}

function forceVent(arene, x) {
  // Donne la force du vent à cet endroit, de 0 à 1. La rafale touche d’abord la droite du nid.
  const { monte, tient, retombe, vitesse } = VENT;
  const age = (arene.rafale ?? 99999) - (arene.x + 1300 - x) / vitesse;
  const rafale = age < 0 ? 0 : age < monte ? age / monte : age < monte + tient ? 1 : Math.exp(-(age - monte - tient) / retombe);
  return Math.min(1, Math.sqrt(arene.orage) * (0.3 + 0.85 * rafale));
}

function niveauVent(arene, x, phase, calme) {
  // Choisit l’image courbée. Dans le vent, une plante ne reste jamais deux images dans la même pose.
  const force = forceVent(arene, x);
  const tremble = calme ? 0 : 1.1 * force * Math.sin((arene.imageVent || 0) * 1.9 + phase);
  return Math.max(0, Math.min(VENT.niveaux - 1, Math.round((VENT.niveaux - 1) * force + tremble)));
}

function courberPlante(arene, plante, calme) {
  // Remplace la plante droite par son image courbée, et la couche un peu.
  const { objet } = plante;
  if (plante.forme === undefined) {
    plante.forme = Number(objet.frame.name) + (objet.flipX ? 6 : 0);
    const { marge, large } = VENT_PLANTE;
    objet.setTexture("vent-plantes", plante.forme * VENT.niveaux).setFlipX(false).setOrigin((marge + large / 2) / (marge + large + 8), 0.96);
  }
  const niveau = niveauVent(arene, objet.x, plante.phase, calme);
  objet.setFrame(plante.forme * VENT.niveaux + niveau, false, false);
  plante.penche = -0.06 * niveau;
}

function courberArbre(arene, arbre, calme) {
  // Fait plier un des deux grands arbres du nid.
  const miroir = arbre.cote > 0 ? 1 : 0;
  const { marge, large, pied, haut } = VENT_ARBRE;
  arbre.niveau = niveauVent(arene, arbre.image.x, 0.7, calme);
  arbre.image.setTexture("vent-arbres", miroir * VENT.niveaux + arbre.niveau).setFlipX(false).setOrigin((marge + (miroir ? large - pied : pied)) / (marge + large + 10), 1);
}

function redresserArbre(arbre) {
  // Rend à l’arbre sa place d’origine, juste avant sa chute.
  if (arbre.niveau === undefined) return;
  const [cote, pied] = ARBRE_CHUTE.origine;
  arbre.image.setFlipX(arbre.cote > 0);
  poserImage(arbre.image, "nid-arbre", 0);
  arbre.image.setOrigin(arbre.cote > 0 ? 1 - cote : cote, pied);
}

function emporterFeuilles(scene, boss, delta, calme) {
  // Les feuilles arrachées filent vers la gauche en tournoyant. De longs traits pâles montrent la vitesse de l’air.
  const { arene, air } = boss;
  const { x, y, width, height } = scene.cameras.main.worldView;
  const force = forceVent(arene, x + width / 2);
  if (arene.sonRafale > 0 && (arene.sonRafale -= delta) <= 0) scene.sonCombat?.("predateurFeuillesGauche", 0.65);
  arene.envol ??= [];
  arene.aNaitre = Math.min(12, (arene.aNaitre || 0) + delta * (calme ? 0.01 : 0.02 + 0.16 * force * force));
  while (arene.aNaitre > 1) {
    arene.aNaitre--;
    const grande = Math.random() < 0.12;
    arene.envol.push({ x: x + width + 40 + 200 * Math.random(), y: y + height * (1.15 * Math.random() - 0.15), vite: 0.75 + 0.6 * Math.random(), phase: 6 * Math.random(), taille: grande ? 9 : 4 + 3 * Math.random(), grande, couleur: VENT_FEUILLES[Math.floor(Math.random() * VENT_FEUILLES.length)] });
  }
  arene.envol = arene.envol.filter((feuille) => {
    const pousse = 0.35 + 1.25 * forceVent(arene, feuille.x);
    feuille.phase += delta * 0.011 * pousse;
    feuille.x -= feuille.vite * pousse * delta;
    feuille.y += (0.1 + 0.34 * Math.sin(feuille.phase)) * delta * 0.7;
    dessinerFeuille(air, feuille);
    return feuille.x > x - 80;
  });
  if (calme) return;
  for (let i = 0; i < 9; i++) {
    // Chaque trait traverse l’écran, puis repart d’une autre hauteur.
    const tour = boss.age * (1.9 + 0.13 * i) + i * 1371;
    const large = width + 900;
    const tx = x + width + 100 - tour % large;
    const local = forceVent(arene, tx + 200);
    if (local < 0.45) continue;
    const ty = y + ((Math.floor(tour / large) * 383 + i * 197) % 1000) / 1000 * height;
    air.fillStyle(0xb8d4cc, 0.2 * local);
    for (let k = 0; k < 7; k++) air.fillRect(4 * Math.round((tx + 62 * k) / 4), 4 * Math.round((ty + 10 * Math.sin(k / 2 + i)) / 4), 62, 4);
  }
}

function dessinerFeuille(air, feuille) {
  // Une feuille a quatre images : à plat, de biais, de côté, puis de biais dans l’autre sens.
  const { taille, couleur } = feuille;
  const c = 3 * Math.max(1, Math.round(taille / 3));
  const x = 3 * Math.round(feuille.x / 3);
  const y = 3 * Math.round(feuille.y / 3);
  const image = Math.floor(feuille.phase * 2) % 4;
  air.fillStyle(couleur, 0.95);
  if (image === 0) air.fillRect(x - 2 * c, y, 4 * c, c).fillRect(x - c, y - c / 3, 2 * c, c * 5 / 3);
  else if (image === 2) air.fillRect(x, y - c * 1.5, c, 3 * c);
  else for (let k = -2; k < 2; k++) air.fillRect(x + k * c, y + (image === 1 ? k : -k) * c * 0.7, c * 1.4, c);
  // Une grande palme déchirée garde sa nervure claire.
  if (feuille.grande && image !== 2) air.fillStyle(0xa8b85a, 0.8).fillRect(x - c, y, 2 * c, 3);
}
