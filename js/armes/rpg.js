const rpg = {
  famille: "pistolet", suites: ["magma"], effet: "Roquette à ailettes, explosion sur 74 px.",
  id: "rpg",
  nom: "RPG",
  rang: 3,
  delai: 750,
  degats: 90,
  balle: "tir-rpg",
  rayon: 5,
  zone: 74, // Rayon de l’effet en pixels, distinct de la taille du dessin.
};

function explosionRpg(scene, cible, puissance = 1, degats = rpg.degats * puissance, rayon = rpg.zone, impact) {
  // La même portée détermine les dégâts et le cercle visible.
  blesserDansRayon(scene, cible, rayon, degats, impact);
  exploserMissile(scene, cible, rayon);
  noterImpact(scene, cible, 0, "rpg", rayon);
}

function chargerRpg(scene, objet, direction) {
  // Les braises convergent pendant le dernier quart de seconde avant le tir suivant.
  const { image, attente } = objet;
  const charge = 1 - attente / 250;
  const dx = Math.cos(direction);
  const dy = Math.sin(direction);
  const cote = dx < 0 ? 6 : -6;
  const x = scene.joueur.x + 37 * dx - cote * dy;
  const y = scene.joueur.y + 37 * dy + cote * dx;
  image.setPosition(x, y).setRotation(direction).setFlipY(dx < 0);
  image.setVisible(true).setScale(1.52);
  const bout = image.displayWidth * (1 - image.originX);
  const px = x + dx * bout;
  const py = y + dy * bout;
  if (objet.arme.id === "magma") {
    // Le noyau s’allume entre les griffes juste avant le départ.
    const coeur = scene.etincelles;
    coeur.fillStyle(0xff4312, .4 * charge).fillCircle(px, py, 19 * charge);
    coeur.fillStyle(0xffdf53, charge).fillCircle(px, py, 11 * charge);
    coeur.fillStyle(0xfffee6, charge).fillCircle(px, py, 6 * charge);
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 2 * Math.PI / 9 + charge;
    const r = 43 - 38 * charge;
    pointe(scene.etincelles, px + r * Math.cos(a), py + r * Math.sin(a), a, 11, 2, 0xffe88a, charge);
  }
  etoileArme(scene.etincelles, px, py, direction, 23 * charge, 0xff8a15, charge);
}

function animerExplosif(g, tir) {
  // La grenade tourne sur elle-même, tandis que les ailettes stabilisent la roquette.
  const { x, y, direction, distanceParcourue, arme } = tir;
  if (arme === rpg) {
    const flamme = 20 + 6 * Math.sin(distanceParcourue * .21);
    const px = x - 33 * Math.cos(direction);
    const py = y - 33 * Math.sin(direction);
    pointe(g, px, py, direction + Math.PI, flamme, 7, 0xff5316, .9);
    pointe(g, px, py, direction + Math.PI, flamme * .7, 4, 0xfff695, 1);
    return;
  }
  const grenade = arme.id === "grenade";
  if (grenade) tir.setRotation(direction + distanceParcourue / 17);
  pointe(g, x, y, direction + Math.PI, Math.min(distanceParcourue, grenade ? 26 : 15),
    grenade ? 6 : 4, grenade ? 0xffc72b : 0xff5616, .7);
}

function sillageRoquette(g, tir, trajet) {
  // La crinière se déploie derrière le dragon puis ondule selon la distance parcourue.
  const { x, y, direction } = tir;
  const dx = Math.cos(direction);
  const dy = Math.sin(direction);
  const sortie = Math.min(1, Math.max(0, (trajet - 28) / 40));
  tir.setAlpha(sortie);
  if (!sortie) return;
  const taille = .44 + .56 * Math.min(1, (trajet - 28) / 134);
  tir.setScale(taille);
  const envol = Math.min(1, Math.max(0, (trajet - 78) / 105));
  if (!envol) return;
  const phase = trajet * .052;

  function point(d, cote) {
    // Ramène les coordonnées du dessin dans le repère du terrain.
    return { x: x - dx * d - dy * cote, y: y - dy * d + dx * cote };
  }

  function flamme(sens, longueur, largeur, couleur) {
    // Chaque bande suit la même vague, avec une extrémité plus fine et découpée.
    const bord = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const d = 37 * taille + t * longueur * envol;
      const onde = Math.sin(phase - d * .079 + sens * .9);
      const depart = Math.min(1, t * 5) * envol;
      const axe = depart * (sens * (7 + 11 * Math.sin(t * Math.PI)) + (5 + 6 * t) * onde);
      const epaisseur = largeur * (1 - t) * (.44 + .56 * depart) * (1 + .26 * Math.sin(phase * 2 - i * 1.6));
      bord.push(point(d, Math.round((axe + epaisseur) * taille / 2) * 2));
      bord.unshift(point(d, Math.round((axe - epaisseur) * taille / 2) * 2));
    }
    g.fillStyle(couleur, .98);
    g.fillPoints(bord, true);
  }

  for (let i = 0; i < 16; i++) {
    const d = 48 + trajet % 8 + i * 8;
    if (d > trajet - 80) break;
    const age = (d - 48) / 128;
    const graine = Math.floor(trajet / 8) - i;
    const sens = graine % 2 ? -1 : 1;
    const ecart = sens * (15 + 21 * age + 11 * Math.sin(graine * 4.12));
    const p = point(d, ecart);
    const cote = 5 - 3 * age;
    g.fillStyle(0xd4401c, 1 - age);
    g.fillRect(Math.round(p.x), Math.round(p.y), cote + 2, cote + 2);
    g.fillStyle(0xffed76, 1 - age);
    g.fillRect(Math.round(p.x) + 1, Math.round(p.y) + 1, cote, cote);
  }
  for (const sens of [-1, 1, 0]) {
    const longueur = (sens ? 90 : 135) + 12 * Math.sin(phase * 1.8 + sens * 2);
    const largeur = sens ? 9 : 15;
    flamme(sens, longueur, largeur + 4, 0x9b1838);
    flamme(sens, longueur * .94, largeur + 2, 0xff4b13);
    flamme(sens, longueur * .82, largeur, 0xffac0d);
    flamme(sens, longueur * .62, largeur * .58, 0xfff198);
    if (!sens) flamme(0, longueur * .45, 5, 0xffffef);
  }
}

function souffleRpg(scene, x, y, t, rayon = rpg.zone) {
  // Le cercle marque la zone réelle. Les fragments retombent après la boule de feu.
  const sol = scene.trace;
  const g = scene.etincelles;
  const choc = Math.min(1, t * 3);
  const distance = rayon * (1 - (1 - choc) ** 3);
  const alpha = 1 - t;
  sol.fillStyle(0x35162b, .52 * alpha);
  sol.fillCircle(x, y, distance * .84);
  sol.lineStyle(3, 0xffb32a, alpha);
  sol.strokeCircle(x, y, rayon);
  g.lineStyle(8 - 7 * choc, 0xfff9bf, 1 - choc);
  g.strokeCircle(x, y, distance);
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    const longueur = (i % 3 === 0 ? 88 : 56) * (1 - choc);
    const px = x + dx * distance * .74;
    const py = y + dy * distance * .74;
    pointe(sol, px, py, a, longueur, 17 * (1 - choc), 0xf6430c, 1 - choc);
    pointe(sol, px, py, a, longueur * .85, 8, 0xffdf42, 1 - choc);
    // Fissures encore incandescentes sous la fumée.
    const r = distance * (.59 + (i * 7 % 5) * .07);
    sol.lineStyle(3, 0xff6a10, alpha);
    sol.beginPath();
    sol.moveTo(x + dx * r, y + dy * r);
    sol.lineTo(x + dx * r * .52 - 6 * dy, y + dy * r * .52 + 6 * dx);
    sol.lineTo(x + dx * r * .3, y + dy * r * .3);
    sol.strokePath();
    const vol = Math.min(1, t * (1 + i % 4 * .11));
    const d = rayon * (1 + (i % 5) * .12) * (1 - (1 - vol) ** 3);
    const fx = Math.round(x + dx * d);
    const fy = Math.round(y + dy * d - (46 + i % 3 * 19) * 4 * vol * (1 - vol));
    const taille = 3 + i % 5;
    g.fillStyle(0x3c1b31, 1 - vol);
    g.fillRect(fx - 1, fy - 1, taille + 2, taille + 2);
    g.fillStyle(0xff9419, 1 - vol);
    g.fillRect(fx, fy, taille, taille);
    pointe(g, fx, fy, a + Math.PI, 20 * (1 - vol), 3, 0xfff67d, 1 - vol);
  }
  if (t < .18) etoileArme(g, x, y, -.12, 118 * (1 - t / .18), 0xffcd39, .95);
}
