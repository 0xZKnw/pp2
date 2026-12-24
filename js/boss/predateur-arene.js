// L’arène s’abîme pendant la dernière phase : les branches du nid volent sous les coups, et deux arbres s’abattent sur le bord.
// Rien ici ne blesse le joueur et rien ne bloque son passage.
const NID_BRANCHES = { nombre: 230, l: 520, h: 420, case: [52, 40], angles: 16 }; // Les places sont en pixels du dessin, affiché deux fois plus grand.
const ARBRES = [{ cote: -1, x: 830, y: 165 }, { cote: 1, x: 870, y: 130 }]; // Pied de chaque arbre, depuis le centre du nid.
const ARBRE_CHUTE = { images: [0, 260, 420, 640, 840, 980, 1100, 1190, 1270, 1340, 1400, 1450, 1540, 1640, 1740, 1860], choc: 1400, origine: [190 / 700, 470 / 780] }; // Début de chaque image, en millisecondes.

function creerBranches(scene, arene) {
  // Tresse le nid : un anneau de branches. Chacune garde sa place, pour pouvoir voler plus tard.
  if (scene.textures.exists("nid-tresse")) scene.textures.remove("nid-tresse");
  const toile = scene.textures.createCanvas("nid-tresse", NID_BRANCHES.l, NID_BRANCHES.h);
  arene.tresse = { toile, branches: [] };
  for (let i = 0; i < NID_BRANCHES.nombre; i++) {
    const angle = i * 2.39996;
    const part = 0.36 + 0.034 * (Math.random() + Math.random() + Math.random() - 1.5) * 2;
    const sens = angle + Math.PI / 2 + 0.7 * (Math.random() - 0.5);
    arene.tresse.branches.push({ x: Math.cos(angle) * NID.x / 2 * part, y: Math.sin(angle) * NID.y / 2 * part - 8, image: rangBranche(sens) });
  }
  dessinerBranches(scene, arene);
  arene.images.push(scene.add.image(arene.x, arene.y, "nid-tresse").setScale(2).setDepth(-2.39));
}

function rangBranche(angle) {
  // Une branche tournée d’un demi-tour est la même : seize images suffisent.
  return Math.round(angle / Math.PI * NID_BRANCHES.angles + 64 * NID_BRANCHES.angles) % NID_BRANCHES.angles;
}

function dessinerBranches(scene, arene) {
  // Redessine toutes les branches à leur place actuelle.
  const { toile, branches } = arene.tresse;
  const pinceau = toile.getContext();
  const [l, h] = NID_BRANCHES.case;
  const source = scene.textures.get("nid-branches").getSourceImage();
  pinceau.clearRect(0, 0, NID_BRANCHES.l, NID_BRANCHES.h);
  for (const { x, y, image, vole } of branches) {
    if (!vole) pinceau.drawImage(source, image * l, 0, l, h, Math.round(x + NID_BRANCHES.l / 2 - l / 2), Math.round(y + NID_BRANCHES.h / 2 - h / 2), l, h);
  }
  toile.refresh();
}

function casserNid(scene, boss, x, y, rx, ry) {
  // Un coup lourd arrache les branches sous lui. Elles volent, puis retombent plus loin, en vrac.
  const { arene } = boss;
  if (!arene?.tresse || (boss.etat !== "colosse" && boss.etat !== "agonie")) return;
  const cx = (x - arene.x) / 2;
  const cy = (y - arene.y) / 2;
  let volees = 0;
  for (const branche of arene.tresse.branches) {
    const dx = branche.x - cx;
    const dy = branche.y - cy;
    if (branche.vole || Math.hypot(dx / rx, dy / ry) * 2 > 1) continue;
    const angle = Math.atan2(dy, dx) + 0.8 * (Math.random() - 0.5);
    const loin = 40 + 70 * Math.random();
    const depart = { x: arene.x + 2 * branche.x, y: arene.y + 2 * branche.y };
    branche.x = Math.max(-230, Math.min(230, branche.x + Math.cos(angle) * loin));
    branche.y = Math.max(-185, Math.min(185, branche.y + Math.sin(angle) * loin * 0.7));
    branche.image = Math.floor(NID_BRANCHES.angles * Math.random());
    // Seules quelques-unes sont suivies en l’air : assez pour l’œil, sans ralentir le jeu.
    if (volees++ < 14) lancerBranche(scene, boss, branche, depart, 480 + 200 * Math.random());
  }
  if (volees) dessinerBranches(scene, arene);
}

function lancerBranche(scene, boss, branche, depart, duree) {
  // Fait voler une branche jusqu’à sa nouvelle place.
  const { arene } = boss;
  branche.vole = true;
  const image = scene.add.image(depart.x, depart.y, "nid-branches", branche.image).setScale(2).setDepth(3.4);
  arene.volantes.push({ image, branche, depart, but: { x: arene.x + 2 * branche.x, y: arene.y + 2 * branche.y }, age: 0, duree, haut: 90 + 170 * Math.random(), tour: (Math.random() - 0.5) * 14 });
}

function creerArbres(scene, arene) {
  // Dresse un grand arbre de chaque côté du nid.
  arene.volantes = [];
  arene.arbres = ARBRES.map(({ cote, x, y }) => {
    const image = scene.add.image(arene.x + cote * x, arene.y + y, "").setScale(2).setDepth(4.67).setFlipX(cote > 0);
    poserImage(image, "nid-arbre", 0);
    image.setOrigin(cote > 0 ? 1 - ARBRE_CHUTE.origine[0] : ARBRE_CHUTE.origine[0], ARBRE_CHUTE.origine[1]);
    // Une touffe cache le pied du tronc.
    const pied = scene.add.image(image.x + cote * 10, image.y + 44, "nid-feuillage", cote > 0 ? 2 : 0).setOrigin(0.5, 0.96).setScale(2.2).setDepth(4.675);
    arene.images.push(image, pied);
    return { image, cote, chute: undefined };
  });
}

function abattreArbre(scene, boss, rang) {
  // La colère de la bête déracine un arbre. Il craque avant de tomber.
  const arbre = boss.arene.arbres[rang];
  if (!arbre || arbre.chute !== undefined) return;
  redresserArbre(arbre);
  arbre.chute = 0;
  scene.sonCombat?.("predateurArbre");
}

function ravagerArene(scene, boss) {
  // Pendant le film de la mort, finit d’abîmer le nid : au retour, il est comme dans le film.
  const { arene } = boss;
  for (const [x, y, taille] of [[-240, 180, 210], [300, -60, 180], [20, -240, 160]]) casserNid(scene, boss, arene.x + x, arene.y + y, taille, taille);
  for (const arbre of arene.arbres) {
    arbre.chute = Infinity;
    poserImage(arbre.image, "nid-arbre", 15);
  }
}

function animerArene(scene, boss, delta) {
  // Suit les branches en l’air et les arbres qui tombent.
  const { arene } = boss;
  if (!arene?.arbres) return;
  let posee = false;
  arene.volantes = arene.volantes.filter((vol) => {
    vol.age += delta;
    const p = Math.min(1, vol.age / vol.duree);
    vol.image.setPosition(vol.depart.x + (vol.but.x - vol.depart.x) * p, vol.depart.y + (vol.but.y - vol.depart.y) * p - vol.haut * 4 * p * (1 - p)).setRotation(vol.tour * (1 - p));
    if (p < 1) return true;
    vol.image.destroy();
    vol.branche.vole = false;
    posee = true;
    return false;
  });
  if (posee) dessinerBranches(scene, arene);
  for (const arbre of arene.arbres) if (arbre.chute !== undefined) avancerArbre(scene, boss, arbre, delta);
}

function avancerArbre(scene, boss, arbre, delta) {
  // Il tremble, penche, accélère, puis écrase les plantes. Il reste couché jusqu’à la fin.
  const { arene } = boss;
  const { images, choc } = ARBRE_CHUTE;
  if (arbre.chute > images[15]) return;
  const avant = arbre.chute;
  arbre.chute += delta;
  let numero = 0;
  while (numero < 15 && images[numero + 1] <= arbre.chute) numero++;
  poserImage(arbre.image, "nid-arbre", numero);
  const { x, y } = arbre.image;
  if (arbre.chute < choc) {
    if (Math.random() < delta / 60) arracherFeuilles(boss, x - arbre.cote * 40, y - 420, 2, 90);
    return;
  }
  if (avant >= choc) return;
  scene.cameras.main.shake(460, 0.016);
  // Le tronc va du pied de l’arbre vers le bas du nid.
  for (let i = 0; i < 8; i++) {
    const px = x - arbre.cote * 78 * i;
    const py = y + 50 * i;
    semerGrains(boss, px, py, 5, { couleurs: PREDATEUR_TERRES, force: 260, gravite: 360, etendue: 50, duree: 820, taille: 11 });
    arracherFeuilles(boss, px, py - 20, i < 5 ? 5 : 14, 340);
    for (const plante of arene.plantes) if (Math.abs(plante.objet.x - px) < 60 && Math.abs(plante.objet.y - 60 - py) < 130) plante.couchee = true;
  }
}
