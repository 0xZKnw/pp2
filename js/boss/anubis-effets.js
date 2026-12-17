// Effets communs aux trois phases d’Anubis : vagues de sable, rayons solaires, ankhs géants, éclats et voiles.
// Les listes vivent sur boss. avancerEffetsAnubis les fait avancer et dessine tout une fois par image.
const ANUBIS_OR = 0xffce5c;
const ANUBIS_BLANC = 0xfffbe6;
const ANUBIS_NUIT = 0x1a1030;
const ANUBIS_SABLES = [0xfff0c4, 0xf2c878, 0xd99a50, 0xa8683c];
const ANUBIS_BRAISES = [0xfffbe6, 0xffe07a, 0xffa733, 0xe2541c];
const VAGUE_TUILE = 128; // Un motif de 64 pixels, dessiné à l’échelle 2.
const VAGUE_EPAISSEUR = 30; // Moitié de l’épaisseur qui blesse, plus fine que le dessin.
const VAGUE_TOLERANCE = 12; // Le bord d’un trou pardonne cette distance, en pixels.

function adoucir(progression) {
  // Démarre et termine doucement entre 0 et 1.
  const p = Math.max(0, Math.min(1, progression));
  return p * p * (3 - 2 * p);
}

function part(temps, debut, fin) {
  // Donne l’avancement entre deux instants, de 0 à 1.
  return Math.max(0, Math.min(1, (temps - debut) / (fin - debut)));
}

function tirerTrou(precedent, ecartMax, limite, hasard = Math.random) {
  // Choisit le passage suivant assez près du précédent pour l’atteindre en marchant, sans dash.
  const cible = precedent + (hasard() * 2 - 1) * ecartMax;
  // Un déplacement trop court ferait traverser deux vagues sans bouger.
  const voisin = Math.abs(cible - precedent) < ecartMax * 0.35
    ? precedent + Math.sign(cible - precedent || 1) * ecartMax * 0.6 : cible;
  if (voisin > limite) return Math.max(-limite, precedent - ecartMax * 0.6);
  if (voisin < -limite) return Math.min(limite, precedent + ecartMax * 0.6);
  return voisin;
}

function creerVagueSable(scene, boss, reglage) {
  // Lève un mur de sable percé. direction : « bas », « haut », « droite » ou « gauche ».
  const horizontale = reglage.direction === "droite" || reglage.direction === "gauche";
  const vague = {
    ...reglage, horizontale,
    sens: reglage.direction === "bas" || reglage.direction === "droite" ? 1 : -1,
    age: 0, parcours: 0, images: [], touche: false,
  };
  // Chaque portion pleine s’étend d’un trou au suivant. Deux embouts arrondissent ses bords.
  let debut = reglage.debut;
  for (const trou of [...reglage.trous].sort((a, b) => a.centre - b.centre)) {
    ajouterPortionVague(scene, vague, debut, trou.centre - trou.taille / 2);
    debut = trou.centre + trou.taille / 2;
  }
  ajouterPortionVague(scene, vague, debut, reglage.fin);
  boss.vagues.push(vague);
  placerVagueSable(vague);
  return vague;
}

function ajouterPortionVague(scene, vague, debut, fin) {
  // Remplit une portion avec des motifs légèrement étirés pour tomber juste.
  const longueur = fin - debut;
  if (longueur < 40) return;
  const nombre = Math.max(2, Math.round(longueur / VAGUE_TUILE));
  const largeur = longueur / nombre;
  // Le motif d’origine descend. On le tourne pour les trois autres directions.
  const rotation = { bas: 0, haut: Math.PI, droite: -Math.PI / 2, gauche: Math.PI / 2 }[vague.direction];
  const inverse = vague.direction === "haut" || vague.direction === "droite";
  for (let i = 0; i < nombre; i++) {
    const image = scene.add.image(0, 0, "anubis-sable", 0).setDepth(0.8).setRotation(rotation);
    image.place = debut + largeur * (i + 0.5);
    image.embout = i === 0 || i === nombre - 1;
    const finAPlat = (i === nombre - 1) !== inverse;
    image.setFlipX(image.embout && !finAPlat);
    image.setScale(largeur / 64 + 0.02, 2);
    vague.images.push(image);
  }
}

function placerVagueSable(vague) {
  // Avance les images du mur et fait couler son sable.
  const levee = adoucir(vague.age / 320);
  const chute = adoucir((vague.portee - vague.parcours) / 130);
  const force = Math.min(levee, chute);
  for (const image of vague.images) {
    if (vague.horizontale) image.setPosition(vague.position, image.place);
    else image.setPosition(image.place, vague.position);
    const motif = Math.floor(vague.age / 70) % 8;
    image.setFrame(image.embout ? 8 + motif : motif);
    image.setAlpha(force);
    image.scaleY = 2 * (0.35 + 0.65 * force);
  }
}

function vagueTouche(vague, x, y) {
  // Vrai si ce point est dans le sable et pas dans un trou.
  const avance = vague.horizontale ? x : y;
  const travers = vague.horizontale ? y : x;
  if (vague.age < 220 || vague.portee - vague.parcours < 60) return false;
  if (Math.abs(avance - vague.position) > VAGUE_EPAISSEUR) return false;
  if (travers < vague.debut || travers > vague.fin) return false;
  return !vague.trous.some((trou) => Math.abs(travers - trou.centre) < trou.taille / 2 + VAGUE_TOLERANCE);
}

function avancerVagues(scene, boss, delta, temps) {
  // Déplace chaque mur, blesse une seule fois et soulève un peu de poussière sur son passage.
  const joueur = scene.joueur;
  for (let i = boss.vagues.length - 1; i >= 0; i--) {
    const vague = boss.vagues[i];
    vague.age += delta;
    const pas = vague.vitesse * delta / 1000 * adoucir(vague.age / 400);
    vague.parcours += pas;
    vague.position += pas * vague.sens;
    placerVagueSable(vague);
    if (vague.sonEnAttente && Math.abs((vague.horizontale ? joueur.x : joueur.y) - vague.position) < scene.scale.height * 0.8) {
      vague.sonEnAttente = false;
      scene.sonCombat?.("anubisSable");
    }
    if (!vague.touche && vagueTouche(vague, joueur.x, joueur.y + 14)) {
      const sourceX = vague.horizontale ? vague.position - vague.sens * 60 : joueur.x;
      const sourceY = vague.horizontale ? joueur.y : vague.position - vague.sens * 60;
      vague.touche = blesserParAnubis(scene, boss, vague.degats, sourceX, sourceY, temps);
    }
    if (Math.random() < delta / 45 && vague.images.length) {
      const image = vague.images[Math.floor(Math.random() * vague.images.length)];
      semerGrains(boss, image.x, image.y, 1, { force: 70, couleurs: ANUBIS_SABLES, duree: 420 });
    }
    if (vague.parcours >= vague.portee) {
      for (const image of vague.images) image.destroy();
      boss.vagues.splice(i, 1);
    }
  }
}

function dissiperVagues(scene, boss) {
  // Fait retomber tous les murs d’un coup, sans laisser de zone dangereuse.
  for (const vague of boss.vagues) {
    for (const image of vague.images) dissiperEffet(scene, image, 260, { scaleY: 0.4 });
  }
  boss.vagues.length = 0;
  boss.rayons.length = 0;
  for (const ankh of boss.ankhsGeants) dissiperEffet(scene, ankh.image, 220, { scale: 3 });
  boss.ankhsGeants.length = 0;
}

function creerRayonAnubis(boss, x, y, angle, reglage = {}) {
  // Annonce un rayon par un trait fin, puis l’allume. annonce et duree sont en millisecondes.
  boss.rayons.push({
    x, y, angle, longueur: 1700, annonce: 640, duree: 340, largeur: 34, degats: ANUBIS_DEGATS.rayon,
    age: 0, touche: false, ...reglage,
  });
}

function rayonTouche(rayon, x, y) {
  // Mesure la distance entre ce point et le rayon allumé.
  if (rayon.age < rayon.annonce || rayon.age > rayon.annonce + rayon.duree) return false;
  const dx = x - rayon.x;
  const dy = y - rayon.y;
  const avance = dx * Math.cos(rayon.angle) + dy * Math.sin(rayon.angle);
  if (avance < 0 || avance > rayon.longueur) return false;
  return Math.abs(dy * Math.cos(rayon.angle) - dx * Math.sin(rayon.angle)) < rayon.largeur / 2 + 10;
}

function avancerRayons(scene, boss, delta, temps) {
  // Fait mûrir les rayons, blesse le joueur et retire les rayons éteints.
  const joueur = scene.joueur;
  for (let i = boss.rayons.length - 1; i >= 0; i--) {
    const rayon = boss.rayons[i];
    const avant = rayon.age;
    rayon.age += delta;
    rayon.y += (boss.avance || 0) * delta / 1000;
    if (avant < rayon.annonce && rayon.age >= rayon.annonce) {
      scene.sonCombat?.("anubisRayon");
      scene.cameras.main.shake(140, 0.005);
    }
    if (!rayon.touche && rayonTouche(rayon, joueur.x, joueur.y + 8)) {
      rayon.touche = blesserParAnubis(scene, boss, rayon.degats, rayon.x, rayon.y, temps);
    }
    dessinerRayonAnubis(boss.bras, rayon);
    if (rayon.age > rayon.annonce + rayon.duree + 170) boss.rayons.splice(i, 1);
  }
}

function dessinerRayonAnubis(dessin, rayon) {
  // Superpose une lueur orange, un corps doré et un cœur blanc. Des nœuds de lumière filent le long du rayon.
  const cos = Math.cos(rayon.angle);
  const sin = Math.sin(rayon.angle);
  const finX = rayon.x + cos * rayon.longueur;
  const finY = rayon.y + sin * rayon.longueur;
  if (rayon.age < rayon.annonce) {
    const p = rayon.age / rayon.annonce;
    const battement = 0.7 + 0.3 * Math.sin(rayon.age / 34);
    dessin.lineStyle(rayon.largeur * (0.35 + 0.65 * p), 0xff6a1a, 0.16 + 0.24 * p);
    dessin.lineBetween(rayon.x, rayon.y, finX, finY);
    dessin.lineStyle(3 + 4 * p, 0xfff0a8, (0.45 + 0.55 * p) * battement);
    dessin.lineBetween(rayon.x, rayon.y, finX, finY);
    return;
  }
  const allume = rayon.age - rayon.annonce;
  // S’ouvre plus large que sa taille finale, se stabilise, puis se referme en un fil.
  const ouverture = allume < 60 ? 0.5 + allume / 75 : Math.max(1, 1.3 - (allume - 60) / 300);
  const fermeture = 1 - adoucir((allume - rayon.duree) / 170);
  const largeur = rayon.largeur * ouverture * fermeture * (1 + 0.08 * Math.sin(allume / 14));
  for (const [taille, couleur, opacite] of [[2.3, 0xff7a1a, 0.22], [1.6, 0xff9a2e, 0.55], [1.1, 0xffc93c, 1], [0.55, ANUBIS_BLANC, 1]]) {
    dessin.lineStyle(Math.max(1, largeur * taille), couleur, opacite * Math.min(1, fermeture * 1.5));
    dessin.lineBetween(rayon.x, rayon.y, finX, finY);
  }
  dessin.fillStyle(ANUBIS_BLANC, fermeture);
  dessin.fillCircle(rayon.x, rayon.y, largeur * 0.8);
  for (let i = 0; i < 7; i++) {
    const distance = (i * 260 + allume * 2.6) % rayon.longueur;
    const cote = Math.sin(i * 4 + allume / 30) * largeur * 0.9;
    dessin.fillStyle(i % 2 ? ANUBIS_BLANC : 0xffd76a, fermeture);
    dessin.fillRect(rayon.x + cos * distance - sin * cote - 4, rayon.y + sin * distance + cos * cote - 4, 8, 8);
  }
}

function lancerAnkhGeant(scene, boss, retenue, vitesse) {
  // Forme un ankh énorme au-dessus de sa main. Il part vers le joueur après la durée de retenue.
  const image = scene.add.image(boss.x, boss.y, "anubis-ankh-geant", 0).setScale(0.2).setDepth(3);
  boss.ankhsGeants.push({ image, retenue, vitesse, x: boss.x, y: boss.y, age: 0, touche: false, angle: undefined });
}

function dessinerCouloirAnkh(dessin, ankh, progression) {
  // Montre la trajectoire de l’ankh : un couloir aussi large que lui, parcouru par des chevrons.
  const cos = Math.cos(ankh.angle);
  const sin = Math.sin(ankh.angle);
  dessin.fillStyle(0xff8a2e, 0.08 + 0.16 * progression);
  dessin.fillPoints([[0, 88], [1300, 88], [1300, -88], [0, -88]].map(([avance, cote]) => (
    { x: ankh.x + cos * avance - sin * cote, y: ankh.y + sin * avance + cos * cote }
  )), true);
  for (const cote of [-88, 88]) {
    dessin.lineStyle(4, ANUBIS_OR, 0.35 + 0.5 * progression);
    dessin.lineBetween(ankh.x - sin * cote, ankh.y + cos * cote, ankh.x + cos * 1300 - sin * cote, ankh.y + sin * 1300 + cos * cote);
  }
  for (let i = 0; i < 9; i++) {
    const avance = 130 + (i * 130 + ankh.age * 0.35) % 1170;
    const [pointeX, pointeY] = [ankh.x + cos * (avance + 34), ankh.y + sin * (avance + 34)];
    dessin.lineStyle(7, 0xffe07a, 0.2 + 0.5 * progression);
    for (const cote of [-46, 46]) dessin.lineBetween(pointeX, pointeY, ankh.x + cos * avance - sin * cote, ankh.y + sin * avance + cos * cote);
  }
}

function avancerAnkhsGeants(scene, boss, delta, temps) {
  // Fait grossir les ankhs dans sa main, les lance, puis les retire loin sous l’écran.
  const joueur = scene.joueur;
  for (let i = boss.ankhsGeants.length - 1; i >= 0; i--) {
    const ankh = boss.ankhsGeants[i];
    ankh.age += delta;
    const vol = ankh.age - ankh.retenue;
    const forme = adoucir(ankh.age / ankh.retenue);
    if (vol < 0) {
      ankh.x = boss.x - boss.sens * 70 * forme;
      ankh.y = boss.y + ANUBIS_PIEDS - 215;
      // La visée se verrouille tôt : le joueur a le temps de quitter le couloir.
      if (ankh.angle === undefined && ankh.age > 260) ankh.angle = Math.atan2(joueur.y - ankh.y, joueur.x - ankh.x);
      if (ankh.angle !== undefined) dessinerCouloirAnkh(boss.dessin, ankh, forme);
    } else {
      if (vol - delta < 0) {
        scene.sonCombat?.("anubisBond");
        ondeAnubis(boss, ankh.x, ankh.y, 150, 320, ANUBIS_OR, 1);
      }
      ankh.x += Math.cos(ankh.angle) * ankh.vitesse * delta / 1000;
      // Sur le Sphinx, il garde le même couloir même si tout l’écran descend.
      ankh.y += (Math.sin(ankh.angle) * ankh.vitesse + (boss.avance || 0)) * delta / 1000;
      boss.ombre.fillStyle(0x24102c, 0.3);
      boss.ombre.fillEllipse(ankh.x, ankh.y + 110, 170, 46);
      if (Math.random() < delta / 14) semerGrains(boss, ankh.x, ankh.y, 2, { force: 130, couleurs: ANUBIS_BRAISES, duree: 420, etendue: 60, taille: 9 });
      if (!ankh.touche && Math.hypot(joueur.x - ankh.x, joueur.y - ankh.y) < 96) {
        ankh.touche = blesserParAnubis(scene, boss, ANUBIS_DEGATS.ankh, ankh.x, ankh.y, temps);
      }
    }
    ankh.image.setPosition(ankh.x, ankh.y).setScale(0.2 + 1.8 * forme).setFrame(Math.floor(ankh.age / 60) % 8);
    ankh.image.setRotation(vol < 0 ? 0 : vol / 130);
    boss.dessin.fillStyle(0xffa733, 0.17);
    boss.dessin.fillCircle(ankh.x, ankh.y, forme * (122 + 8 * Math.sin(ankh.age / 40)));
    if (vol > 2600) {
      ankh.image.destroy();
      boss.ankhsGeants.splice(i, 1);
    }
  }
}

function semerGrains(boss, x, y, nombre, reglage = {}) {
  // Projette des grains carrés. Un seul calque les dessine tous, même par centaines.
  const { force = 160, angle = null, ouverture = Math.PI, gravite = 0, duree = 600, taille = 6, couleurs = ANUBIS_SABLES, etendue = 14 } = reglage;
  for (let i = 0; i < nombre && boss.grains.length < 900; i++) {
    const direction = angle === null ? Math.random() * 2 * Math.PI : angle + (Math.random() - 0.5) * ouverture;
    const vitesse = force * (0.35 + 0.85 * Math.random());
    boss.grains.push({
      x: x + (Math.random() - 0.5) * 2 * etendue, y: y + (Math.random() - 0.5) * 2 * etendue,
      vx: Math.cos(direction) * vitesse, vy: Math.sin(direction) * vitesse, gravite,
      age: 0, duree: duree * (0.6 + 0.7 * Math.random()), taille: taille * (0.6 + 0.8 * Math.random()),
      couleur: couleurs[Math.floor(Math.random() * couleurs.length)],
    });
  }
}

function avancerGrains(boss, delta) {
  // Ralentit les grains, les fait retomber et les dessine en carrés posés sur la grille de pixels.
  const dessin = boss.calqueGrains;
  dessin.clear();
  let place = 0;
  for (const grain of boss.grains) {
    grain.age += delta;
    if (grain.age >= grain.duree) continue;
    grain.vy += grain.gravite * delta / 1000;
    const frein = Math.exp(-delta / 620);
    grain.vx *= frein;
    if (!grain.gravite) grain.vy *= frein;
    grain.x += grain.vx * delta / 1000;
    grain.y += grain.vy * delta / 1000;
    const reste = 1 - grain.age / grain.duree;
    const cote = Math.max(2, 2 * Math.round(grain.taille * Math.min(1, reste * 1.6) / 2));
    dessin.fillStyle(grain.couleur, Math.min(1, reste * 2));
    dessin.fillRect(2 * Math.round(grain.x / 2), 2 * Math.round(grain.y / 2), cote, cote);
    boss.grains[place++] = grain;
  }
  boss.grains.length = place;
}

function lancerEclat(scene, boss, image, x, y, reglage) {
  // Fait voler un morceau dessiné : pierre, membre ou ankh. hauteur est sa distance au sol.
  const objet = scene.add.image(x, y, image, reglage.frame || 0).setScale(reglage.echelle || 2).setDepth(reglage.profondeur || 2.2);
  boss.eclats.push({ objet, x, y, hauteur: 0, vx: 0, vy: 0, vz: 260, tour: 4, age: 0, duree: 1500, rebonds: 2, ...reglage });
  return objet;
}

function avancerEclats(scene, boss, delta) {
  // Suit chaque morceau en l’air, le fait rebondir puis l’efface.
  for (let i = boss.eclats.length - 1; i >= 0; i--) {
    const eclat = boss.eclats[i];
    const duree = delta / 1000;
    eclat.age += delta;
    eclat.x += eclat.vx * duree;
    eclat.y += eclat.vy * duree;
    eclat.vz -= 1150 * duree;
    eclat.hauteur += eclat.vz * duree;
    if (eclat.hauteur <= 0 && eclat.vz < 0) {
      eclat.hauteur = 0;
      if (eclat.rebonds > 0) {
        eclat.rebonds--;
        semerGrains(boss, eclat.x, eclat.y, 5, { force: 110, duree: 380 });
        eclat.auSol?.(eclat);
        eclat.vz *= -0.42;
        eclat.vx *= 0.5;
        eclat.vy *= 0.5;
        eclat.tour *= 0.45;
      } else {
        eclat.vz = eclat.vx = eclat.vy = eclat.tour = 0;
      }
    }
    eclat.objet.rotation += eclat.tour * duree;
    eclat.objet.setPosition(eclat.x, eclat.y - eclat.hauteur);
    eclat.objet.setAlpha(Math.min(1, (eclat.duree - eclat.age) / 300));
    if (eclat.hauteur > 4) {
      boss.ombre.fillStyle(0x24102c, 0.22);
      boss.ombre.fillEllipse(eclat.x, eclat.y + 8, 26 * eclat.objet.scaleX, 7 * eclat.objet.scaleX);
    }
    eclat.suivi?.(eclat);
    if (eclat.age >= eclat.duree) {
      eclat.objet.destroy();
      boss.eclats.splice(i, 1);
    }
  }
}

function briserPierre(scene, boss, x, y, nombre, force) {
  // Disperse des blocs de grès et un nuage de sable.
  for (let i = 0; i < nombre; i++) {
    const angle = Math.random() * 2 * Math.PI;
    lancerEclat(scene, boss, "sphinx-debris", x + (Math.random() - 0.5) * 70, y + (Math.random() - 0.5) * 40, {
      frame: Math.floor(Math.random() * 8), echelle: 3 + Math.floor(Math.random() * 2),
      vx: Math.cos(angle) * force * Math.random(), vy: Math.sin(angle) * force * 0.5 * Math.random(),
      vz: 180 + Math.random() * force, tour: (Math.random() - 0.5) * 14, duree: 900 + Math.random() * 700,
    });
  }
  semerGrains(boss, x, y, nombre * 4, { force: force * 1.1, etendue: 46, taille: 9, duree: 800 });
}

function ondeAnubis(boss, x, y, rayon, duree, couleur = ANUBIS_OR, aplat = 0.42, angle = 0) {
  // Ajoute un anneau au sol qui s’élargit et pâlit.
  boss.ondes.push({ x, y, rayon, duree, couleur, aplat, angle, age: 0 });
}

function avancerOndesAnubis(boss, delta) {
  // Dessine les anneaux, posés à plat sur le sable.
  for (let i = boss.ondes.length - 1; i >= 0; i--) {
    const onde = boss.ondes[i];
    onde.age += delta;
    const p = onde.age / onde.duree;
    if (p >= 1) {
      boss.ondes.splice(i, 1);
      continue;
    }
    const taille = onde.rayon * (1 - (1 - p) * (1 - p));
    boss.dessin.lineStyle(16 * (1 - p) + 2, onde.couleur, (1 - p) * 0.9);
    tracerAnneau(boss.dessin, onde, taille);
    boss.dessin.lineStyle(5 * (1 - p) + 1, ANUBIS_BLANC, 1 - p);
    tracerAnneau(boss.dessin, onde, 0.85 * taille);
  }
}

function tracerAnneau(dessin, onde, taille) {
  // Trace l’anneau à plat, ou point par point quand il est incliné : Phaser ne sait pas pencher une ellipse.
  if (!onde.angle) {
    dessin.strokeEllipse(onde.x, onde.y, 2 * taille, 2 * taille * onde.aplat);
    return;
  }
  const cos = Math.cos(onde.angle);
  const sin = Math.sin(onde.angle);
  const points = [];
  for (let i = 0; i < 32; i++) {
    const x = Math.cos(i / 16 * Math.PI) * taille;
    const y = Math.sin(i / 16 * Math.PI) * taille * onde.aplat;
    points.push({ x: onde.x + x * cos - y * sin, y: onde.y + x * sin + y * cos });
  }
  dessin.strokePoints(points, true);
}

function trancher(boss, x, y, angle, longueur, duree = 260, largeur = 16) {
  // Ajoute un coup de lame : un fuseau blanc qui s’étire puis s’amincit.
  boss.tranches.push({ x, y, angle, longueur, duree, largeur, age: 0 });
}

function avancerTranches(boss, delta) {
  // Dessine les coups de lame au-dessus de tout le décor.
  for (let i = boss.tranches.length - 1; i >= 0; i--) {
    const coup = boss.tranches[i];
    coup.age += delta;
    const p = coup.age / coup.duree;
    if (p >= 1) {
      boss.tranches.splice(i, 1);
      continue;
    }
    const moitie = coup.longueur / 2 * Math.min(1, 0.4 + p * 5);
    const epaisseur = coup.largeur * (1 - p) * (1 - p);
    const cos = Math.cos(coup.angle);
    const sin = Math.sin(coup.angle);
    for (const [taille, couleur] of [[1.9, 0xff9a2e], [1, 0xffffff]]) {
      boss.calqueLames.fillStyle(couleur, 1 - p * 0.5);
      boss.calqueLames.fillPoints([
        { x: coup.x - cos * moitie, y: coup.y - sin * moitie },
        { x: coup.x - sin * epaisseur * taille, y: coup.y + cos * epaisseur * taille },
        { x: coup.x + cos * moitie, y: coup.y + sin * moitie },
        { x: coup.x + sin * epaisseur * taille, y: coup.y - cos * epaisseur * taille },
      ], true);
    }
  }
}

function couvrirEcran(boss, calque, couleur, opacite) {
  // Teinte tout l’écran. La marge cache les bords pendant un zoom ou une secousse.
  if (opacite <= 0.003) return;
  const { width, height } = boss.scene.scale;
  calque.fillStyle(couleur, Math.min(1, opacite));
  calque.fillRect(-width, -height, 3 * width, 3 * height);
}

function dessinerEcranAnubis(scene, boss, delta) {
  // Dessine ce qui appartient à l’écran : voile, éclair, bandes de cinéma et vitre brisée.
  const { width: largeur, height: hauteur } = scene.scale;
  boss.voile.clear();
  boss.ecran.clear();
  couvrirEcran(boss, boss.voile, boss.voileCouleur, boss.voileOpacite);
  // Un zoom agrandit aussi ce calque : on rapproche les bandes du centre pour qu’elles restent visibles.
  const marge = (1 - 1 / scene.cameras.main.zoom) * hauteur / 2;
  const cible = boss.cinematique ? 1 : 0;
  boss.bandes += (cible - boss.bandes) * (1 - Math.exp(-delta / 160));
  if (boss.traits > 0.01) dessinerTraitsVitesse(boss, largeur, hauteur);
  if (boss.bandes > 0.01) {
    const bande = Math.round(hauteur * 0.075 * boss.bandes);
    boss.ecran.fillStyle(0x08040f, 1);
    boss.ecran.fillRect(-largeur, marge - 90, 3 * largeur, bande + 90);
    boss.ecran.fillRect(-largeur, hauteur - bande - marge, 3 * largeur, bande + 90);
  }
  if (boss.vitre) {
    boss.vitre.age += delta;
    const opacite = 1 - part(boss.vitre.age, 900, 2100);
    for (const fissure of boss.vitre.fissures) {
      const longueur = Math.min(fissure.length, 2 + Math.floor(boss.vitre.age / 18));
      for (const [decalage, couleur, force] of [[2, 0x1b1230, 0.55], [0, 0xffffff, 0.95]]) {
        boss.ecran.lineStyle(decalage ? 5 : 3, couleur, opacite * force);
        for (let i = 1; i < longueur; i++) {
          boss.ecran.lineBetween(fissure[i - 1].x + decalage, fissure[i - 1].y + decalage, fissure[i].x + decalage, fissure[i].y + decalage);
        }
      }
    }
    if (opacite <= 0) boss.vitre = null;
  }
  boss.eclair = Math.max(0, boss.eclair - delta / 260);
  couvrirEcran(boss, boss.ecran, boss.eclairCouleur, boss.eclair);
}

function dessinerTraitsVitesse(boss, largeur, hauteur) {
  // Fait filer des traits sur les côtés : verticaux pendant la poursuite, inclinés dans le sens de la charge.
  const incline = typeof boss.traitsAngle === "number";
  if (incline) {
    boss.ecran.save();
    boss.ecran.translateCanvas(largeur / 2, hauteur / 2);
    boss.ecran.rotateCanvas(boss.traitsAngle - Math.PI / 2);
    // Un carré aussi grand que la diagonale couvre tout l’écran une fois tourné.
    const cote = Math.hypot(largeur, hauteur) / Math.min(1, boss.scene.cameras.main.zoom);
    boss.ecran.translateCanvas(-cote / 2, -cote / 2);
    largeur = cote;
    hauteur = cote;
  }
  for (let i = 0; i < 46; i++) {
    const cote = i % 2 ? 1 : -1;
    const x = largeur / 2 + cote * (largeur * 0.13 + (i * 97 % 100) / 100 * largeur * 0.38);
    const longueur = 180 + i * 53 % 340;
    const y = hauteur - (boss.age * (2.2 + i % 5 * 0.35) + i * 311) % (hauteur + 2 * longueur);
    boss.ecran.fillStyle(i % 3 ? 0xffe9b0 : 0xffffff, 0.55 * boss.traits);
    boss.ecran.fillRect(x, y, 2 + 2 * (i % 4), longueur);
  }
  if (incline) boss.ecran.restore();
}

function fendreVitre(boss, x, y) {
  // Trace les fissures d’une vitre invisible, comme si l’écran lui-même avait reçu le coup.
  const fissures = [];
  for (let i = 0; i < 15; i++) {
    let angle = i / 15 * 2 * Math.PI + Math.random() * 0.3;
    const points = [{ x, y }];
    const pas = 8 + Math.floor(Math.random() * 9);
    for (let j = 0; j < pas; j++) {
      angle += (Math.random() - 0.5) * 0.65;
      const precedent = points[points.length - 1];
      const distance = 22 + Math.random() * 46;
      points.push({ x: precedent.x + Math.cos(angle) * distance, y: precedent.y + Math.sin(angle) * distance });
    }
    fissures.push(points);
  }
  // Deux toiles relient les fissures entre elles autour du point d’impact.
  for (const rang of [2, 4]) {
    for (let i = 0; i < 15; i++) {
      const a = fissures[i][rang];
      const b = fissures[(i + 1) % 15][rang];
      if (Math.random() < 0.7) fissures.push([a, { x: (a.x + b.x) / 2 + 5, y: (a.y + b.y) / 2 - 5 }, b]);
    }
  }
  boss.vitre = { age: 0, fissures };
}

function avancerEffetsAnubis(scene, boss, delta, temps) {
  // Fait avancer tous les effets dans l’ordre de leur dessin.
  avancerOndesAnubis(boss, delta);
  avancerVagues(scene, boss, delta, temps);
  avancerRayons(scene, boss, delta, temps);
  avancerAnkhsGeants(scene, boss, delta, temps);
  avancerEclats(scene, boss, delta);
  avancerGrains(boss, delta);
  boss.calqueLames.clear();
  avancerTranches(boss, delta);
}
