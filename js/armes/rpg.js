const rpg = {
  id: "rpg",
  nom: "RPG",
  rang: 4,
  delai: 1200,
  degats: 85,
  balle: "roquette",
  rayon: 5,
  zone: 90,
};

function explosionRpg(scene, cible, puissance = 1) {
  // Parcourt la liste à rebours car les ennemis éliminés en sont retirés.
  const x = cible.x;
  const y = cible.y;
  for (let i = scene.ennemis.length - 1; i >= 0; i--) {
    const ennemi = scene.ennemis[i];
    if (Math.hypot(ennemi.x - x, ennemi.y - y) <= rpg.zone) {
      blesserEnnemi(ennemi, rpg.degats * puissance, scene);
    }
  }

  exploserMissile(scene, cible, rpg.zone);
  noterImpact(scene, cible, 0, "rpg");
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
  image.setVisible(true).setScale(1.52).setAlpha(Math.min(1, charge * 4));
  const bout = image.displayWidth * (1 - image.originX);
  const px = x + dx * bout;
  const py = y + dy * bout;
  for (let i = 0; i < 9; i++) {
    const a = i * 2 * Math.PI / 9 + charge;
    const r = 43 - 38 * charge;
    pointe(scene.etincelles, px + r * Math.cos(a), py + r * Math.sin(a), a, 11, 2, 0xffe88a, charge);
  }
  etoileArme(scene.etincelles, px, py, direction, 23 * charge, 0xff8a15, charge);
}

function sillageRoquette(g, tir, trajet) {
  // La flamme se divise en deux langues de feu qui tournent autour des volutes de fumée.
  const { x, y, direction } = tir;
  const dx = Math.cos(direction);
  const dy = Math.sin(direction);
  const arriere = direction + Math.PI;
  const feu = Math.min(1, trajet / 80);
  for (let i = 0; i < 12; i++) {
    const d = 16 + 9 * i + trajet % 9;
    if (d > trajet) break;
    const phase = d * .087 - trajet * .052;
    const px = x - d * dx;
    const py = y - d * dy;
    const alpha = 1 - i / 12;
    const taille = 5 + i + 2 * Math.sin(i * 3);
    const fumee = py - d * d / 450 + 3 * Math.cos(phase);
    g.fillStyle(0x492642, alpha * .57);
    g.fillCircle(px, fumee, taille);
    g.fillStyle(0xffbf72, alpha * .55);
    g.fillCircle(px - 2, fumee - 3, taille * .68);
    for (const sens of [-1, 1]) {
      const cote = sens * (12 + i) * Math.sin(phase);
      const fx = px - dy * cote;
      const fy = py + dx * cote;
      pointe(g, fx, fy, arriere, 19, 3 * alpha, 0xff7a19, alpha);
      pointe(g, fx, fy, arriere, 13, 1.8 * alpha, 0xfff074, alpha);
      if (i % 3 === 1) etoileArme(g, fx - dy * cote, fy + dx * cote, direction, 6, 0xffd236, alpha);
    }
  }
  pointe(g, x, y, arriere, (79 + 9 * Math.sin(trajet * .2)) * feu, 13, 0xe43421, .87);
  pointe(g, x, y, arriere, 58 * feu, 9, 0xffac16, 1);
  pointe(g, x, y, arriere, 42 * feu, 5, 0xfffcaf, 1);
}

function souffleRpg(scene, x, y, t) {
  // Le cercle marque la zone réelle. Les fragments retombent après la boule de feu.
  const sol = scene.trace;
  const g = scene.etincelles;
  const rayon = rpg.zone;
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
