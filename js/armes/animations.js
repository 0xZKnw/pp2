function dessinerTextureArme(toile, arme, source) {
  // Assemble deux lames autour d’une poignée.
  const g = toile.getContext("2d");
  g.imageSmoothingEnabled = false;
  g.translate(50, Math.floor(toile.height / 2));
  for (let i = 0; i < 2; i++) {
    g.drawImage(source, 7, 0, source.width - 7, source.height, 5, -Math.floor(source.height / 2), 45, source.height);
    g.rotate(Math.PI);
  }
  // Deux bagues de cuivre entourent le cœur de la poignée commune.
  g.fillStyle = "#191437";
  g.fillRect(-7, -4, 14, 8);
  for (const x of [-6, 4]) {
    g.fillStyle = "#ac432e";
    g.fillRect(x, -3, 2, 6);
    g.fillStyle = "#ffca52";
    g.fillRect(x, -3, 2, 4);
    g.fillStyle = "#fff4b8";
    g.fillRect(x, -2, 2, 1);
  }
  g.fillStyle = arme.id === "laser" ? "#38deff" : "#b18cff";
  g.fillRect(-2, -1, 4, 2);
  g.fillRect(-1, -2, 2, 4);
  g.fillStyle = "#fff6db";
  g.fillRect(-1, -1, 2, 2);
}

function creerTexturesArmes(scene) {
  // Assemble les variantes en pixels à partir des PNG chargés par Phaser.
  for (const arme of catalogueArmes) {
    if (!arme.double || scene.textures.exists(arme.id)) continue;
    const source = scene.textures.get(arme.modele).getSourceImage();
    const toile = document.createElement("canvas");
    toile.width = 100;
    toile.height = source.height;
    // La texture est créée avant le dessin : Phaser lit la toile encore vide sans erreur.
    const texture = scene.textures.addCanvas(arme.id, toile);
    dessinerTextureArme(toile, arme, source);
    // Sous WebGL, Phaser n’envoie la toile au GPU qu’après ce rafraîchissement.
    texture.refresh();
  }
  creerTexturesLaser(scene);
}

// Deux teintes par arme pour garder une silhouette distincte quand les coups se croisent.
const couleursCoups = {
  epee: [0x1467d4, 0x66faff], batte: [0xbf5521, 0xffdf83],
  hache: [0xb11e38, 0xff8047], marteau: [0x553494, 0xffcb43],
  feu: [0xff3514, 0xffc72b], elementaire: [0x8622bf, 0xffacf8],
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
      // Le contour suit le bord extérieur à l’aller et le bord intérieur au retour pour fermer la forme.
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

function dessinerTrace(scene, angle) {
  // Suit les tours d’Excalibur et des Lames fantômes. Les entailles des coups simples sont dans lame.js.
  if (scene.garde > 0) {
    // Une lame rangée ne laisse aucun sillage.
    if (scene.lamesLaser) rangerLaser(scene);
    return;
  }
  const couleurs = scene.rage ? couleursCoups.hache : couleursCoups.epee;
  const arme = scene.lameEquipee;
  const laser = comboLaser(scene);
  if (laser) {
    dessinerLaser(scene);
  } else if (scene.lamesLaser) {
    rangerLaser(scene);
  }
  if (!laser && (arme?.double || arme?.id === "katana")) {
    const rayon = longueurLame(scene);
    for (const decalage of arme.double ? [0, Math.PI] : [0]) {
      const a = scene.epee.rotation + decalage;
      const laser = arme.id === "laser";
      croissant(scene, a, scene.sensCoup * .52, rayon, laser ? 20 : 10,
        laser ? couleursCoups.laser : couleursCoups.katana, .65);
      if (laser) {
        const x = scene.joueur.x + rayon * Math.cos(a);
        const y = scene.joueur.y + rayon * Math.sin(a);
        pointe(scene.trace, x, y, a + Math.PI, rayon, 13, 0xff257a, .55);
        etoileArme(scene.etincelles, x, y, a, 11, 0x87ffff, .9);
      }
    }
  }
  if (scene.competences?.Excalibur) {
    const rayon = (arme?.double ? 0 : distancePoignee(angle)) + longueurLame(scene);
    for (const decalage of scene.lameJumelle ? [0, Math.PI] : [0]) {
      sillageExcalibur(scene, scene.epee.rotation + decalage, rayon, decalage);
    }
  }
  for (const lame of scene.fantomes || []) {
    if (lame.visible === false) continue;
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
  } else if (id === "batte") {
    angle = -.96 * Math.sin(t * Math.PI / 2);
  }
  return { angle, allonge, alpha: Math.min(1, age / 27, (240 - age) / 45) };
}

function animerFrappe(scene, objet) {
  // Projette le geste autour de la main, avec un mouvement propre à chaque objet.
  const { image, arme, age, direction } = objet;
  image.setVisible(age < 240);
  objet.garde?.setVisible(age < 240);
  if (!image.visible) return;
  const id = arme.modele || arme.id;
  const sens = id === "marteau" ? (Math.cos(direction) < 0 ? -1 : 1) : objet.sens;
  const geste = gesteMelee(id, age);
  const a = direction + sens * geste.angle;
  const main = distancePoignee(a - scene.visee);
  const longueur = longueurLame(scene, arme) * geste.allonge;
  const r = main + longueur;
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  const { x, y } = scene.joueur;
  image.setAlpha(geste.alpha).setRotation(a).setFlipY(sens < 0);

  const couleurs = couleursCoups[id] || couleursCoups.batte;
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
  const lourd = !!arme.zone;
  if (lourd && objet.attente < 250 && cible !== undefined) return chargerRpg(scene, objet, cible);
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
    const { x, y, direction, distanceParcourue } = tir;
    const arriere = direction + Math.PI;
    if (tir.roquette) {
      sillageRoquette(g, tir, distanceParcourue);
    } else if (tir.degats) {
      const couleurs = tir.givre ? couleursCoups.givre : couleursCoups[tir.texture.key] || couleursCoups.epee;
      const d = Math.min(distanceParcourue, tir.rapide ? 58 : 36);
      pointe(g, x, y, arriere, d, tir.rayon * 1.8, couleurs[0], .78);
      pointe(g, x, y, arriere, d * .85, tir.rayon, couleurs[1], 1);
      pointe(g, x, y, arriere, d * .45, tir.rayon * .6, 0xfffce4, 1);
    }
  }
}

function marquerFrappe(scene, ennemi, impact) {
  // Un seul arrêt pour toute la foule, même si la lame touche sur plusieurs images.
  if (scene.decors?.mouvementReduit.matches) return;
  const lourd = impact.final || impact.id === "marteau" || impact.id === "poings";
  const frappe = { debut: scene.tempsSurvie, angle: impact.angle, lourd };
  if (!ennemi.estBoss) ennemi.choc = frappe;
  if (scene.tempsSurvie < scene.prochainChoc) return;
  scene.frappe = frappe;
  scene.arretImpact = lourd ? 40 : 35;
  scene.prochainChoc = scene.tempsSurvie + 320;
  const camera = scene.cameras?.main;
  if (camera?.shake && !ennemi.estBoss) {
    const pixels = lourd ? 6 : 4;
    camera.shake(lourd ? 96 : 72, pixels / Math.max(camera.width, camera.height));
  }
  return frappe;
}

function eclairerEnnemi(scene, sprite) {
  // Réutilise les silhouettes, y compris si plusieurs armes frappent la même cible.
  if (scene.flashs.some(f => f.cible === sprite)) return;
  let flash = scene.flashs.find(f => !f.cible);
  if (!flash) {
    if (scene.flashs.length >= 32) return;
    const cle = "flash-impact-" + scene.flashs.length;
    const toile = scene.textures.exists(cle) ? scene.textures.get(cle) : scene.textures.createCanvas(cle, 1, 1);
    flash = { toile, image: scene.add.image(0, 0, cle).setVisible(false) };
    scene.flashs.push(flash);
  }
  if (scene.coop?.hote) sprite.impactDuo = scene.tempsSurvie;
  flash.cible = sprite;
  flash.age = 0;
}

function animerFlashs(scene, delta) {
  // Sur Canvas, la couleur blanche doit suivre les pixels opaques de la pose courante.
  const reduit = scene.decors?.mouvementReduit.matches;
  const duree = reduit ? 50 : 150;
  for (const flash of scene.flashs) {
    const { cible, image, toile } = flash;
    if (!cible) continue;
    if (flash.age >= duree || !cible.active || !cible.visible || scene.estMort || scene.rembobinage) {
      image.setVisible(false);
      flash.cible = null;
      continue;
    }
    const pose = cible.frame;
    // Le Spinosaure et la trompe du Mammouth changent de dessin sur la même toile.
    if (flash.pose !== pose || pose.source?.image?.getContext) {
      const { cutX, cutY, cutWidth, cutHeight } = pose;
      if (toile.width !== cutWidth || toile.height !== cutHeight) toile.setSize(cutWidth, cutHeight);
      const g = toile.getContext();
      g.clearRect(0, 0, cutWidth, cutHeight);
      g.save();
      g.drawImage(pose.source.image, cutX, cutY, cutWidth, cutHeight, 0, 0, cutWidth, cutHeight);
      g.globalCompositeOperation = "source-in";
      g.fillStyle = "#fffbe5";
      g.fillRect(0, 0, cutWidth, cutHeight);
      g.restore();
      toile.refresh();
      image.setSizeToFrame();
      flash.pose = pose;
    }
    // Reste blanc pendant les 60 premières millisecondes, le temps que les éclats se dispersent.
    const intensite = reduit ? .28 * (1 - flash.age / duree) : .9 * Math.min(1, (duree - flash.age) / 90);
    image.setVisible(true).setAlpha(intensite);
    image.setOrigin(cible.originX, cible.originY).setPosition(cible.x, cible.y);
    image.setScale(cible.scaleX, cible.scaleY).setRotation(cible.rotation).setFlip(cible.flipX, cible.flipY);
    if (cible.isCropped) image.setCrop(cible._crop);
    else if (image.isCropped) image.setCrop();
    if (image.depth !== cible.depth + .01) image.setDepth(cible.depth + .01);
    flash.age += delta;
  }
}

function noterImpact(scene, cible, angle, id, rayon, frappe) {
  // Copie le point de contact avant la disparition de la cible, sans accumuler les effets.
  if (["epee", "aiguisee", "longue", "claymore", "espadon", "katana", "double",
      "elementaire", "feu", "givre", "hache", "laser"].includes(id)) {
    scene.sonCombat?.("lame");
    scene.sonCombat?.("impact", frappe?.lourd ? .78 : 1);
  } else if (id !== "rpg" && id !== "balle" && id !== "balleRapide") {
    scene.sonCombat?.(id === "marteau" ? "acier" : "impact");
  }
  if (scene.impacts.length >= 32) scene.impacts.shift();
  scene.impacts.push({ x: cible.x, y: cible.y - (cible.hauteur || 0), angle, id, rayon, age: 0, frappe });
}

function eclatFrappe(g, choc, t, couleur) {
  // Le trait de coupe traverse l’éclair. La couronne se détache pendant que le centre s’éteint.
  const { x, y, angle } = choc;
  const force = choc.frappe.lourd ? 1.3 : 1;
  const ouverture = Math.min(1, t * 1.7);
  const rayon = force * (12 + 44 * (1 - (1 - ouverture) ** 3));
  if (ouverture < 1) {
    g.lineStyle(5 * (1 - ouverture), 0xfff3bd, .85 * (1 - ouverture));
    g.strokeCircle(x, y, rayon);
  }
  if (t >= .32) return;
  const taille = force * (1 - t / .32);
  for (let i = 0; i < 8; i++) {
    const a = angle - .9 + i * Math.PI / 4;
    const longueur = (i % 4 === 0 ? 70 : i % 2 ? 30 : 46) * taille;
    pointe(g, x, y, a, longueur, 14 * taille, 0x401c39, .9);
    pointe(g, x, y, a, longueur * .94, 12 * taille, i % 2 ? couleur : 0xffa023, 1);
    pointe(g, x, y, a, longueur * .78, 8 * taille, 0xffffef, 1);
  }
}

function animerImpacts(scene, delta) {
  // Le choc initial laisse des éclats qui s’écartent et retombent.
  const g = scene.etincelles;
  for (let i = scene.impacts.length - 1; i >= 0; i--) {
    const choc = scene.impacts[i];
    const { x, y, angle, id } = choc;
    const lourd = id === "marteau" || id === "poings";
    const tir = id === "balle" || id === "balleRapide";
    // Ramène la durée de chaque impact à la même échelle, de 0 à 1.
    let duree = choc.frappe ? 245 : 172;
    if (id === "rpg") duree = 670;
    else if (lourd) duree = 325;
    else if (tir) duree = 110;
    const t = choc.age / duree;
    if (t >= 1) {
      scene.impacts.splice(i, 1);
      continue;
    }
    choc.age += delta;
    // Les impacts proches du joueur sont déjà dessinés en pixels par dessinerLaser.
    if (choc.enPixels) continue;
    if (id === "rpg") {
      souffleRpg(scene, x, y, t, choc.rayon);
      continue;
    }
    const couleurs = couleursCoups[id] || couleursCoups.epee;
    const reduit = scene.decors?.mouvementReduit.matches;
    const rayon = choc.frappe ? 94 : lourd ? 82 : tir ? 31 : 65;
    const d = (reduit ? .55 : 1) * ((tir ? 6 : 14) + rayon * (1 - (1 - t) ** 3));
    if (choc.frappe && !reduit) {
      eclatFrappe(g, choc, t, couleurs[1]);
    } else if (!reduit && id !== "laser" && t < .32) {
      const taille = lourd ? 42 : tir ? 16 : 32;
      etoileArme(g, x, y, angle - .85, taille * (1 - t / .32), couleurs[1], 1 - t);
    }
    if (lourd && !choc.frappe) {
      g.lineStyle(5 * (1 - t), couleurs[1], 1 - t);
      g.strokeCircle(x, y, d);
    }
    if (id === "laser") {
      const taille = (1 - t) ** 2;
      etoileArme(g, x, y, angle + .76, 62 * taille, 0xff1673, .9);
      etoileArme(g, x, y, angle - .51, 42 * taille, 0x64fcff, .9);
    }
    const nombre = reduit ? 4 : choc.frappe ? 17 : lourd ? 14 : tir ? 5 : 10;
    for (let j = 0; j < nombre; j++) {
      const a = angle + j * 2.4 + .18;
      const r = d * (.57 + j % 4 * .14);
      const px = x + Math.cos(a) * r + Math.cos(angle) * d * .33;
      const py = y + Math.sin(a) * r + Math.sin(angle) * d * .33 + (lourd ? 44 : 24) * t * t;
      const taille = (1 - t * t) * (tir ? 2 : j % 2 ? 3 : 4);
      if (choc.frappe && j % 3 === 0) {
        // De gros éclats chauds tournent en retombant au-delà des étincelles fines.
        const rotation = a + t * 5;
        const chute = py + 46 * t * t;
        pointe(g, px, chute, rotation, 5 * taille, 1.5 * taille, 0x401c39, 1 - t * t);
        pointe(g, px, chute, rotation, 4 * taille, taille, 0xffb526, 1 - t * t);
        pointe(g, px, chute, rotation + Math.PI, 2 * taille, taille, 0xffffda, 1 - t * t);
        continue;
      }
      pointe(g, px, py, a, taille * (3 + j % 3), taille, couleurs[j % 2], 1 - t * t);
      pointe(g, px, py, a, taille * 2.4, taille * .55, 0xffffea, 1 - t * t);
      if (!tir && !reduit) pointe(g, px, py, a + Math.PI, taille * 2, taille, couleurs[1], 1 - t);
    }
  }
}
