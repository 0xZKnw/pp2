// Deux teintes par arme pour garder une silhouette distincte quand les coups se croisent.
const couleursCoups = {
  epee: [0x1467d4, 0x66faff], batte: [0xbf5521, 0xffdf83],
  hache: [0xb11e38, 0xff8047], marteau: [0x553494, 0xffcb43],
  givre: [0x126eed, 0x84fffa], katana: [0x8622bf, 0xffacf8],
  poings: [0xe4760a, 0xffef79], laser: [0xda084c, 0xff5e9f],
  balle: [0xd75b18, 0xffdb55], balleRapide: [0xb43b14, 0xffac40],
  rpg: [0xd53820, 0xffb12e],
};

function pointe(g, x, y, angle, longueur, largeur, couleur, alpha) {
  // Effile l’éclat depuis sa base en direction du mouvement.
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  g.fillStyle(couleur, alpha);
  g.fillTriangle(x - dy * largeur, y + dx * largeur, x + dy * largeur, y - dx * largeur,
    x + dx * longueur, y + dy * longueur);
}

function etoileArme(g, x, y, angle, taille, couleur, alpha) {
  // Croise quatre rayons sur un cœur blanc.
  for (let i = 0; i < 4; i++) {
    const a = angle + i * Math.PI / 2;
    const d = i % 2 ? taille * .54 : taille;
    pointe(g, x, y, a, d, taille * .19, couleur, alpha);
    pointe(g, x, y, a, d * .8, taille * .09, 0xffffef, alpha);
  }
}

function croissant(scene, angle, balayage, rayon, largeur, couleurs, alpha) {
  // Superpose une ombre, un bord lumineux et un filet blanc jusqu’à la pointe.
  const g = scene.trace;
  const { x, y } = scene.joueur;
  for (const [bord, epaisseur, couleur, opacite] of [
    [0, largeur, couleurs[0], .48], [0, largeur * .46, couleurs[1], .85],
    [-1, 4, 0xffffea, 1], [6, 2, couleurs[1], .85],
  ]) {
    const points = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const a = angle - balayage * t;
      const r = rayon + bord - 12 * t * t;
      const interieur = r - epaisseur * (1 - t);
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      points.push({ x: x + dx * r, y: y + dy * r });
      points.unshift({ x: x + dx * interieur, y: y + dy * interieur });
    }
    g.fillStyle(couleur, alpha * opacite);
    g.fillPoints(points, true);
  }
}

function sillageExcalibur(scene, rotation, rayon, decalage) {
  // Le sillage se replie sur lui-même à l’inversion, comme les aiguilles d’une horloge.
  const { x, y } = scene.joueur;
  const sens = scene.sensCoup;
  const duree = Math.min(175, scene.ageExcalibur);
  const vitesse = 2 * Math.PI / dureeCoup;
  const couleurs = scene.rage ? couleursCoups.hache : [0x2d43b0, 0x52eeff];
  const or = [0xf78920, 0xffe568];
  if (scene.tempsCoup < duree) {
    const reste = duree - scene.tempsCoup;
    const depart = rotation - sens * scene.tempsCoup * vitesse;
    croissant(scene, depart, -sens * reste * vitesse, longueurLame(scene) + 26, 34, couleurs, reste / duree);
  }
  const arc = sens * vitesse * Math.min(duree, scene.tempsCoup);
  croissant(scene, rotation, arc, rayon, 37, couleurs, .95);
  croissant(scene, rotation, arc * .82, rayon - 19, 9, or, .92);
  const px = x + rayon * Math.cos(rotation);
  const py = y + rayon * Math.sin(rotation);
  etoileArme(scene.trace, px, py, rotation, 19, or[1], 1);
  if (decalage !== 0) return;
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    const eclat = Math.max(0, Math.cos(a - rotation)) ** 6;
    const r = longueurLame(scene) + distancePoignee(a - scene.visee);
    const tx = x + r * Math.cos(a);
    const ty = y + r * Math.sin(a);
    etoileArme(scene.trace, tx, ty, a, (i % 3 ? 5 : 10) + 4 * eclat, or[1], .45 + .55 * eclat);
  }
}

function dessinerTrace(scene, angle, longueur) {
  // Suit le fil de chaque lame, y compris lors de l’inversion et des tours complets.
  const rotation = scene.epee.rotation;
  const sens = scene.sensCoup;
  const rayon = distancePoignee(angle) + longueurLame(scene);
  const couleurs = scene.rage ? couleursCoups.hache : couleursCoups.epee;
  const alpha = Math.sin(Math.PI * scene.tempsCoup / dureeCoup);
  for (const decalage of scene.lameJumelle ? [0, Math.PI] : [0]) {
    const a = rotation + decalage;
    if (scene.competences?.Excalibur) {
      sillageExcalibur(scene, a, rayon, decalage);
      continue;
    }
    croissant(scene, a, sens * longueur, rayon, 37, couleurs, alpha);
    for (let i = 1; i <= 7; i++) {
      const b = a - sens * longueur * i / 7;
      const r = rayon - 6 - (i * 13) % 38;
      const x = scene.joueur.x + r * Math.cos(b);
      const y = scene.joueur.y + r * Math.sin(b);
      pointe(scene.trace, x, y, b - sens * 1.77, 18 - i * 2, 2, 0xe7fbff, alpha);
    }
  }
  for (const lame of scene.fantomes || []) {
    croissant(scene, lame.rotation, .61, 32 + longueurLame(scene), 15, couleurs, .48);
  }
}

function gesteMelee(id, age) {
  // Arme le geste, traverse l’axe à 120 ms puis amortit le retour.
  const t = (age - 120) / 120;
  const force = Math.cos(t * Math.PI / 2);
  let angle = .9 * Math.sin(t * Math.PI / 2);
  let allonge = .64 + .36 * force;
  if (id === "katana") {
    angle = .9 * Math.tanh(5 * t);
    allonge = .42 + .58 * force;
  } else if (id === "poings") {
    angle = -.13 * Math.sin(t * Math.PI);
    allonge = .34 + .66 * force ** 4;
  } else if (id === "marteau") {
    angle = t < 0 ? -1.2 * (1 - (1 + t) ** 3) : .22 * Math.sin(2 * Math.PI * t) * (1 - t);
  } else if (id === "hache") {
    angle = 1.07 * Math.tanh(2.4 * t);
  } else if (id === "laser") {
    angle = .97 * Math.tanh(2.85 * t);
    allonge = .17 + .83 * Math.min(1, force * 2);
  } else if (id === "batte") {
    angle = -.96 * Math.sin(t * Math.PI / 2);
  }
  return { angle, allonge, alpha: Math.min(1, age / 27, (240 - age) / 45) };
}

function failleLaser(scene, objet) {
  // La pointe ouvre une déchirure dont les deux bords se referment après le passage du sabre.
  const { age, sens, direction } = objet;
  const g = scene.trace;
  const { x, y } = scene.joueur;
  const porteeLaser = longueurLame(scene);
  const ouverture = (gesteMelee("laser", Math.min(240, age)).angle + .97) / 1.94;
  const alpha = Math.min(1, (320 - age) / 113);
  const amplitude = 1.94 * ouverture;
  const depart = direction - sens * .97;
  const largeur = 30 * Math.sin(ouverture * Math.PI / 2) * alpha;
  const rouge = 0xff195e;
  const cyan = 0x49fffe;

  function bord(t, ecart) {
    // Recourbe le centre de la faille et effile ses deux extrémités.
    const a = depart + sens * t * amplitude;
    const r = porteeLaser + 11 + (ecart * largeur - 12) * Math.sin(t * Math.PI);
    return { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r };
  }

  for (const [large, couleur, intensite] of [
    [1.32, 0x810b84, .27], [1.07, rouge, .95], [.92, 0xffddfa, 1],
    [.84, 0xbf0a70, 1], [.72, 0x2a0a52, 1], [.48, 0x10082d, 1],
  ]) {
    const points = [];
    for (let i = 0; i <= 24; i++) {
      points.push(bord(i / 24, large));
      points.unshift(bord(i / 24, -large));
    }
    g.fillStyle(couleur, alpha * intensite);
    g.fillPoints(points, true);
  }
  // Les fragments restent dans le vide pendant que le liseré bleu rattrape le rouge.
  for (let i = 1; i < 22; i++) {
    const t = i / 22;
    const a = depart + sens * t * amplitude;
    const p = bord(t, Math.sin(7 * i + age / 63) * .46);
    const taille = i % 4 === 0 ? 6 : 2;
    etoileArme(g, p.x, p.y, a, taille, i % 2 ? cyan : 0xffc7fa, alpha);
    if (i % 3 === 0) {
      const q = bord(t, 1.4 + (1 - alpha) * .8);
      pointe(g, q.x, q.y, a - sens * 1.4, 17 * alpha, 2, cyan, alpha);
      pointe(g, q.x, q.y, a + sens * 1.7, 6, 2, 0xfaffff, alpha);
    }
  }
  const front = bord(1, 0);
  etoileArme(g, front.x, front.y, direction - sens * .2, 32 * alpha, cyan, alpha);
}

function animerFrappe(scene, objet) {
  // Projette le geste autour de la main, avec un mouvement propre à chaque objet.
  const { image, arme, age, direction } = objet;
  if (arme.id === "laser" && age > 45 && age < 320) failleLaser(scene, objet);
  image.setVisible(age < 240);
  objet.garde?.setVisible(age < 240);
  if (!image.visible) return;
  const id = arme.id;
  const sens = id === "marteau" ? (Math.cos(direction) < 0 ? -1 : 1) : objet.sens;
  const geste = gesteMelee(id, age);
  const a = direction + sens * geste.angle;
  const main = distancePoignee(a - scene.visee);
  const longueur = longueurLame(scene) * geste.allonge;
  const r = main + longueur;
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  const { x, y } = scene.joueur;
  image.setAlpha(geste.alpha).setRotation(a).setFlipY(sens < 0);

  const couleurs = couleursCoups[id];
  const g = scene.trace;
  if (id === "poings") {
    const avance = (geste.allonge - .34) / .66;
    const distance = r - 21;
    const decalage = 16 * sens * (1 - avance);
    image.setScale(1.6 + .6 * avance);
    image.setPosition(x + dx * distance - dy * decalage, y + dy * distance + dx * decalage);
    objet.garde.setScale(1.65).setAlpha(geste.alpha).setRotation(direction - sens * .27);
    objet.garde.setPosition(x + dx * 42 + sens * dy * 17, y + dy * 42 - sens * dx * 17);
    for (const cote of [-1, 1]) {
      pointe(g, x + r * dx - cote * dy * 10, y + r * dy + cote * dx * 10,
        a + Math.PI, longueur * .92, 9, couleurs[1], .7 * geste.alpha);
    }
  } else {
    image.setPosition(x + main * dx, y + main * dy);
    image.setScale(longueur / (image.width - 6.5), 2);
    if (id === "laser") {
      const bout = { x: x + dx * r, y: y + dy * r };
      pointe(g, bout.x, bout.y, a + Math.PI, longueur, 17, 0xff1779, .38 * geste.alpha);
      etoileArme(scene.etincelles, bout.x, bout.y, a + .2, 18, 0xff4c94, geste.alpha);
      return;
    }
    const avant = gesteMelee(id, Math.max(0, age - 80));
    const arc = sens * (geste.angle - avant.angle);
    const largeur = id === "katana" ? 14 : id === "hache" ? 45 : 28;
    croissant(scene, a, arc, r, largeur, couleurs, geste.alpha);
    if (id === "katana" && age >= 110) {
      // La coupe traverse le bord du croissant, puis reste un instant dans l’air.
      const taille = Math.min(1, (age - 110) / 32);
      const px = x + Math.cos(direction) * .78 * longueurLame(scene);
      const py = y + Math.sin(direction) * .78 * longueurLame(scene);
      for (const cote of [-1, 1]) {
        const b = direction + cote * Math.PI / 2 - sens * .3;
        pointe(g, px, py, b, 96 * taille, 6, couleurs[0], geste.alpha * .7);
        pointe(g, px, py, b, 92 * taille, 2, 0xffefff, geste.alpha);
      }
    }
    if (id === "marteau" && age > 120) {
      const t = (age - 120) / 120;
      const px = x + Math.cos(direction) * (main + longueurLame(scene) * .78);
      const py = y + Math.sin(direction) * (main + longueurLame(scene) * .78);
      for (let i = 0; i < 9; i++) {
        const b = i * Math.PI * 2 / 9;
        const d = 48 * t;
        pointe(g, px + Math.cos(b) * d, py + Math.sin(b) * d, b, 23 * (1 - t), 4, couleurs[1], 1 - t);
      }
    }
    if (id === "givre" || id === "katana" || id === "hache") {
      for (let i = 1; i <= 8; i++) {
        const b = a - arc * i / 9;
        const d = r - (i * 17) % 39;
        const px = x + d * Math.cos(b);
        const py = y + d * Math.sin(b);
        if (id === "givre") {
          pointe(g, px, py, b, 8 + i % 3 * 5, 4, 0xbaffff, geste.alpha);
          pointe(g, px, py, b + Math.PI, 6, 4, 0x2aabff, geste.alpha);
        } else {
          pointe(g, px, py, b - sens * 1.6, 13, 2, couleurs[1], geste.alpha);
        }
      }
    }
  }
}

function animerRecul(scene, objet, cible) {
  // Distingue la détente du pistolet, la rotation du minigun et le départ de la roquette.
  const { arme, image, age, direction } = objet;
  const rapide = arme === mitraillette;
  const lourd = arme === rpg;
  if (lourd && objet.attente < 250 && cible !== undefined) {
    chargerRpg(scene, objet, cible);
    return;
  }
  const duree = rapide ? 170 : lourd ? 420 : 230;
  image.setVisible(age < duree);
  if (!image.visible) return;
  const sens = Math.cos(direction) < 0 ? -1 : 1;
  const recul = Math.max(0, 1 - age / (rapide ? 78 : 150)) ** 2;
  const angle = direction - sens * recul * (rapide ? .055 : lourd ? .22 : .32);
  const alpha = Math.min(1, (duree - age) / 65);
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const distance = (lourd ? 37 : 29) - recul * (rapide ? 5 : 9);
  const cote = sens * (rapide ? 1 : lourd ? -6 : 15);
  const x = scene.joueur.x + distance * dx - cote * dy;
  const y = scene.joueur.y + distance * dy + cote * dx;
  image.setAlpha(alpha).setPosition(x, y).setRotation(angle).setFlipY(sens < 0);
  image.setScale((rapide ? 1.32 : 1.52) * (.8 + .2 * alpha));
  const bout = image.displayWidth * (1 - image.originX);
  const g = scene.etincelles;
  if (rapide) {
    const rotation = Math.sin(age * Math.PI / 50) * 4;
    pointe(g, x + dx * bout - dy * rotation, y + dy * bout + dx * rotation,
      angle + Math.PI, 23, 2, 0xffecad, alpha);
  }
  const flash = Math.max(0, 1 - age / (lourd ? 120 : 70));
  if (flash > 0) {
    const px = x + dx * bout;
    const py = y + dy * bout;
    const taille = (lourd ? 44 : rapide ? 22 : 32) * flash;
    for (const ecart of [-.88, 0, .88]) {
      pointe(g, px, py, angle + ecart, taille * (ecart ? .7 : 1.3), taille * .34, 0xff801a, .9);
      pointe(g, px, py, angle + ecart, taille * (ecart ? .5 : 1), taille * .21, 0xfffbc4, 1);
    }
    if (lourd) {
      pointe(scene.trace, x, y, angle + Math.PI, 65 * flash, 15 * flash, 0xff7125, .82);
      etoileArme(g, px, py, angle + .45, 54 * flash, 0xffd642, .96);
    }
  }
  if (!lourd) {
    const t = age / duree;
    const px = x - sens * (12 + 30 * t);
    const py = y - 100 * t * (1 - t) + 10 * t;
    pointe(g, px, py, t * 11, 9, 3, 0x6a371e, alpha);
    pointe(g, px, py, t * 11, 7, 2, 0xffd75a, alpha);
  }
}

function dessinerTirs(scene) {
  // Dessine un sillage dans le sens réel du tir, même après guidage ou ricochet.
  const g = scene.trace;
  for (const tir of scene.tirsAllies) {
    const { x, y, direction, restant } = tir;
    const arriere = direction + Math.PI;
    const trajet = 600 - restant;
    if (tir.roquette) {
      sillageRoquette(g, tir, trajet);
    } else if (tir.degats) {
      const couleurs = tir.givre ? couleursCoups.givre : couleursCoups[tir.texture.key] || couleursCoups.epee;
      const d = Math.min(trajet, tir.rapide ? 58 : 36);
      pointe(g, x, y, arriere, d, tir.rayon * 1.8, couleurs[0], .78);
      pointe(g, x, y, arriere, d * .85, tir.rayon, couleurs[1], 1);
      pointe(g, x, y, arriere, d * .45, tir.rayon * .6, 0xfffce4, 1);
    }
  }
}

function noterImpact(scene, cible, angle, id) {
  // Copie le point de contact avant la disparition de la cible, sans accumuler les effets.
  if (scene.impacts.length >= 32) scene.impacts.shift();
  scene.impacts.push({ x: cible.x, y: cible.y, angle, id, age: 0 });
}

function animerImpacts(scene, delta) {
  // Le choc initial laisse des éclats qui s’écartent et retombent.
  const g = scene.etincelles;
  for (let i = scene.impacts.length - 1; i >= 0; i--) {
    const choc = scene.impacts[i];
    const { x, y, angle, id } = choc;
    const lourd = id === "marteau" || id === "poings";
    const tir = id === "balle" || id === "balleRapide";
    const t = choc.age / (id === "rpg" ? 670 : lourd ? 325 : tir ? 110 : 172);
    if (t >= 1) {
      scene.impacts.splice(i, 1);
      continue;
    }
    choc.age += delta;
    if (id === "rpg") {
      souffleRpg(scene, x, y, t);
      continue;
    }
    const couleurs = couleursCoups[id] || couleursCoups.epee;
    const rayon = lourd ? 55 : tir ? 23 : 38;
    const d = rayon * (1 - (1 - t) ** 3);
    if (lourd) {
      g.lineStyle(5 * (1 - t), couleurs[1], 1 - t);
      g.strokeCircle(x, y, d);
    }
    if (id === "laser") {
      const taille = (1 - t) ** 2;
      etoileArme(g, x, y, angle + .76, 62 * taille, 0xff1673, .9);
      etoileArme(g, x, y, angle - .51, 42 * taille, 0x64fcff, .9);
    }
    const nombre = lourd ? 12 : tir ? 4 : 7;
    for (let j = 0; j < nombre; j++) {
      const a = angle + j * 2.4;
      const r = d * (.57 + j % 4 * .14);
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r + 19 * t * t;
      const taille = (1 - t) * (tir ? 2 : 4);
      pointe(g, px, py, a, taille * (3 + j % 3), taille, couleurs[j % 2], 1 - t);
      pointe(g, px, py, a, taille * 2.4, taille * .55, 0xffffea, 1 - t);
    }
  }
}
