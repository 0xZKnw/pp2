// Les trois coups de l’épée laser, tenue dans la main mécanique.
// Les temps sont en unités du combo : 500 pour un coup ordinaire, 1000 pour le troisième coup laser.
const degre = Math.PI / 180;
const rayonOrbiteLaser = 200; // Distance au joueur atteinte par les lames lancées au troisième coup.
const grossissementVolLaser = 0.6; // En plein vol, les lames lancées grandissent de 60 %.
// Longueur de la lame d’énergie qui prolonge la pointe pendant les coups 1 et 2, en pixels.
const allongesLaser = [130, 80];
const porteeVagueLaser = 400; // Distance parcourue par la vague d’énergie du premier coup, en pixels.
const rayonVagueLaser = 60; // Demi-hauteur de la zone touchée par la vague, en pixels.
const lancerLaser = 0.12; // Part du troisième coup où les lames quittent la poignée.
const retourLaser = 0.88; // Part du troisième coup où elles s’y raccrochent.
// Dans laser.png, chaque lame va de 13 à 50 pixels du centre de la poignée.
const centreLameLaser = 31.5;
const demiLameLaser = 18.5;

// Les effets sont dessinés sur une grille de 210 × 210 cases, chacune affichée en bloc de 3 × 3 pixels.
// Elle couvre 315 pixels autour du joueur, assez pour la traînée du grand slash.
const tailleEffetsLaser = 210;
// Numéros de couleur, du plus sombre au plus clair : une case garde toujours la couleur la plus claire reçue.
const paletteEffetsLaser = [
  null,
  [143, 0, 72], [10, 79, 214], // sombres : magenta, cyan
  [255, 42, 127], [31, 200, 255], // vives
  [255, 163, 204], [166, 246, 255], // claires
  [255, 255, 255], // blanc
];
// Pour chaque lame : sombre, vive, claire, blanc.
const teintesLaser = [[1, 3, 5, 7], [2, 4, 6, 7]];

function creerTexturesLaser(scene) {
  // Découpe la poignée et les deux lames dans laser.png, et prépare la toile des effets.
  const texture = scene.textures.get("laser");
  if (!texture.has("poignee")) {
    texture.add("poignee", 0, 37, 0, 26, 21);
    texture.add("lame-0", 0, 63, 0, 37, 21);
    texture.add("lame-1", 0, 0, 0, 37, 21);
  }
  if (!scene.textures.exists("laser-effets")) {
    scene.textures.createCanvas("laser-effets", tailleEffetsLaser, tailleEffetsLaser);
  }
}

function lisser(debut, fin, valeur) {
  // Passe de 0 à 1 quand valeur va de debut à fin, en douceur aux deux bouts.
  const p = Math.min(1, Math.max(0, (valeur - debut) / (fin - debut)));
  return p * p * (3 - 2 * p);
}

function anglesLaser(scene, temps) {
  // Donne l’angle du bras et celui de la poignée, par rapport à la cible et dans le sens du coup.
  // Chaque coup commence à −100° et finit à +100° : le coup suivant, de sens opposé, repart du même endroit.
  const u = temps / dureeCoupActuel(scene);
  let lame;
  let bras;
  if (scene.coupCombo === 0) {
    // Recul de 15°, puis un arc de 215° qui part très vite et freine en fin de course.
    const p = Math.min(1, Math.max(0, (u - 0.08) / 0.34));
    lame = -100 - 15 * lisser(0, 0.08, u) + 215 * (1 - (1 - p) ** 3);
    bras = 0.75 * lame;
  } else if (scene.coupCombo === 1) {
    // La poignée fait un tour et demi dans la main (560°) pendant que le bras balaie devant le joueur.
    lame = -100 + 560 * lisser(0.04, 0.86, u);
    bras = -75 + 150 * u;
  } else {
    // Le bras lance les lames d’un revers, puis tend la poignée vide.
    lame = -100 + 200 * lisser(0, 0.2, u);
    bras = 0.75 * lame;
  }
  return { lame: scene.sensCoup * lame * degre, bras: scene.sensCoup * bras * degre };
}

function allongeLaser(scene, temps, numero) {
  // Pendant qu’elle coupe, la lame projette une lame d’énergie au-delà de sa pointe : elle jaillit vite puis se retire.
  const u = temps / dureeCoupActuel(scene);
  if (scene.coupCombo === 0 && numero === 0) {
    return allongesLaser[0] * lisser(0.04, 0.14, u) * (1 - lisser(0.46, 0.6, u));
  }
  if (scene.coupCombo === 1) {
    return allongesLaser[1] * lisser(0, 0.1, u) * (1 - lisser(0.8, 0.92, u));
  }
  return 0;
}

function lamesTenues(scene, temps) {
  // Place les deux lames dans le prolongement de la poignée tenue par la main mécanique.
  const main = positionLame(scene, postureDuCoup(scene, temps));
  // La texture mesure 50 pixels du centre de la poignée à la pointe.
  const echelle = longueurLame(scene) / 50;
  const lames = [];
  for (let i = 0; i < 2; i++) {
    const angle = main.angle + i * Math.PI;
    lames.push({
      x: main.x + centreLameLaser * echelle * Math.cos(angle),
      y: main.y + centreLameLaser * echelle * Math.sin(angle),
      angle,
      demi: demiLameLaser * echelle,
      allonge: allongeLaser(scene, temps, i),
    });
  }
  return { main, lames, lancees: false };
}

function poseLaser(scene, temps) {
  // Donne la main et les deux lames à cet instant. Le dessin et les collisions utilisent ce même calcul.
  const tenue = lamesTenues(scene, temps);
  const duree = dureeCoupActuel(scene);
  const u = temps / duree;
  if (scene.coupCombo !== 2 || u <= lancerLaser || u >= retourLaser) return tenue;
  const depart = lamesTenues(scene, lancerLaser * duree).lames;
  const arrivee = lamesTenues(scene, retourLaser * duree).lames;
  const p = (u - lancerLaser) / (retourLaser - lancerLaser);
  const avance = lisser(0, 1, p);
  const { x, y } = scene.joueur;
  const tour = scene.sensCoup * 2 * Math.PI;
  const lames = [];
  for (let i = 0; i < 2; i++) {
    // Chaque lame part de sa place sur la poignée, s’éloigne jusqu’à 200 px en grandissant, fait le tour du joueur et revient.
    const a = depart[i];
    const b = arrivee[i];
    const angleDepart = Math.atan2(a.y - y, a.x - x);
    const ecart = Phaser.Math.Angle.Wrap(Math.atan2(b.y - y, b.x - x) - angleDepart) + tour;
    const distance = Phaser.Math.Linear(Math.hypot(a.x - x, a.y - y), Math.hypot(b.x - x, b.y - y), p);
    const rayon = distance + (rayonOrbiteLaser - distance) * Math.sin(Math.PI * p);
    const angle = angleDepart + ecart * avance;
    // Pendant ce tour, chaque lame tournoie deux fois sur elle-même.
    const rotation = a.angle + (Phaser.Math.Angle.Wrap(b.angle - a.angle) + 2 * tour) * avance;
    const demi = a.demi * (1 + grossissementVolLaser * Math.sin(Math.PI * p));
    lames.push({ x: x + rayon * Math.cos(angle), y: y + rayon * Math.sin(angle), angle: rotation, demi, allonge: 0 });
  }
  return { main: tenue.main, lames, lancees: true };
}

function lamesTranchantes(scene, temps) {
  // Seules les lames lancées à pleine vitesse coupent : pas pendant la garde ni pendant le retour au calme.
  const u = temps / dureeCoupActuel(scene);
  if (scene.coupCombo === 0) return u >= 0.08 && u <= 0.46 ? [0] : [];
  if (scene.coupCombo === 1) return u >= 0.04 && u <= 0.86 ? [0, 1] : [];
  return u > lancerLaser && u < retourLaser ? [0, 1] : [];
}

function trajectoireLaser(scene, debut, fin) {
  // Relève les segments coupants toutes les 3 unités, pour ne sauter aucun ennemi entre deux images.
  const segments = [];
  const etapes = Math.max(1, Math.ceil((fin - debut) / 3));
  for (let i = 0; i <= etapes; i++) {
    const temps = debut + (fin - debut) * i / etapes;
    const pose = poseLaser(scene, temps);
    for (const numero of lamesTranchantes(scene, temps)) {
      const lame = pose.lames[numero];
      if (pose.lancees) {
        // Une lame lancée coupe sur toute sa longueur, de part et d’autre de son centre.
        segments.push({
          x: lame.x - lame.demi * Math.cos(lame.angle),
          y: lame.y - lame.demi * Math.sin(lame.angle),
          angle: lame.angle,
          longueur: 2 * lame.demi,
        });
      } else {
        // Une lame tenue coupe dès la main, comme les autres épées, et jusqu’au bout de sa lame d’énergie.
        segments.push({ x: pose.main.x, y: pose.main.y, angle: lame.angle, longueur: longueurLame(scene) + lame.allonge });
      }
    }
  }
  return segments;
}

function frapperLaser(scene, avant, apres) {
  // Touche les ennemis sur le trajet des lames, lance la vague du premier coup et secoue l’écran aux coups 1 et 3.
  const segments = trajectoireLaser(scene, avant, apres);
  // Le troisième coup frappe deux fois plus fort, car il dure deux fois plus longtemps.
  const puissance = scene.coupCombo === 2 ? 2 : 1;
  if (segments.length > 0) toucherEnnemis(scene, 0, 0, false, null, scene.joueur, puissance, segments);
  const duree = dureeCoupActuel(scene);
  if (scene.coupCombo === 0 && avant < 0.1 * duree && apres >= 0.1 * duree) secouerLaser(scene, 80, 4);
  if (scene.coupCombo === 0 && avant < 0.22 * duree && apres >= 0.22 * duree) lancerVagueLaser(scene);
  if (scene.coupCombo === 2) {
    if (avant < lancerLaser * duree && apres >= lancerLaser * duree) secouerLaser(scene, 90, 4);
    if (avant < retourLaser * duree && apres >= retourLaser * duree) secouerLaser(scene, 140, 7);
  }
}

function secouerLaser(scene, duree, pixels) {
  // Secoue la caméra, sauf si le joueur a demandé de réduire les mouvements.
  const camera = scene.cameras?.main;
  if (!camera?.shake || scene.decors?.mouvementReduit.matches) return;
  camera.shake(duree, pixels / Math.max(camera.width, camera.height));
}

function lancerVagueLaser(scene) {
  // Le grand slash projette un croissant d’énergie qui traverse tous les ennemis sur 400 px.
  if (directionEnnemiProche(scene, scene.joueur) === undefined) return;
  const direction = scene.visee;
  const x = scene.joueur.x + 40 * Math.cos(direction);
  const y = scene.joueur.y + 40 * Math.sin(direction);
  const vague = scene.add.graphics().setPosition(x, y).setRotation(direction).setDepth(2.5);
  lancerTir(scene, vague, direction, rayonVagueLaser);
  vague.traverses = new Set();
  vague.porteeMax = porteeVagueLaser;
  vague.vagueLaser = true;
  vague.idImpact = "laser";
  dessinerVagueLaser(vague);
}

function couleurHex(numero) {
  // Convertit une couleur de la palette en nombre 0xRRGGBB, le format attendu par Phaser.
  const [r, v, b] = paletteEffetsLaser[numero];
  return r * 65536 + v * 256 + b;
}

function dessinerVagueLaser(vague) {
  // Croissant en blocs de 3 pixels : bord avant blanc, puis rose, magenta et une queue cyan qui scintille.
  // Il s’effrite en damier sur son dernier tiers.
  const image = Math.floor(vague.distanceParcourue / 12);
  if (vague.imageLaser === image) return;
  vague.imageLaser = image;
  vague.clear();
  const reste = 1 - vague.distanceParcourue / porteeVagueLaser;
  const niveau = Math.min(4, Math.ceil(reste * 6));
  const bandes = [7, 7, 5, 5, 3, 3, 3, 1];
  // 22 lignes de 3 pixels de chaque côté : le croissant mesure environ 130 pixels de haut.
  for (let ligne = -22; ligne <= 22; ligne++) {
    const h = Math.abs(ligne) / 22;
    const avant = Math.round(14 * (1 - h * h));
    const epaisseur = Math.max(1, Math.round(3 + 10 * (1 - h)));
    // Une lueur cyan en damier dépasse devant le bord blanc.
    for (let k = -2; k < 0; k++) {
      if (pixelGarde(avant - k + 40, ligne + 40, Math.min(niveau, 2))) {
        vague.fillStyle(couleurHex(k === -1 ? 6 : 4), 1).fillRect((avant - k) * 3, ligne * 3, 3, 3);
      }
    }
    for (let k = 0; k < epaisseur + 7; k++) {
      let couleur = k < epaisseur ? bandes[Math.min(7, Math.floor(k * 8 / epaisseur))] : 0;
      // Derrière le croissant, des traits cyan avancent d’une case à chaque image.
      if (k >= epaisseur && (ligne + image + k) % 4 === 0) couleur = k === epaisseur ? 6 : 4;
      if (couleur === 0) continue;
      const x = avant - k;
      if (!pixelGarde(x + 40, ligne + 40, k >= epaisseur ? Math.min(niveau, 2) : niveau)) continue;
      vague.fillStyle(couleurHex(couleur), 1).fillRect(x * 3, ligne * 3, 3, 3);
    }
  }
}

function hasard(n) {
  // Nombre entre 0 et 1 qui dépend seulement de n : les éclairs changent de forme sans tirage aléatoire.
  const s = Math.sin(n * 12.9898) * 43758.5453;
  return s - Math.floor(s);
}

function pixelGarde(x, y, niveau) {
  // Efface une partie des pixels en damier pour éteindre un effet sans transparence, comme en pixel art.
  // Niveau 4 : tout reste. 3 : un pixel sur quatre disparaît. 2 : damier. 1 : un pixel sur quatre reste.
  if (niveau >= 4) return true;
  if (niveau === 3) return x % 2 === 0 || y % 2 === 0;
  if (niveau === 2) return (x + y) % 2 === 0;
  if (niveau === 1) return x % 2 === 0 && y % 2 === 0;
  return false;
}

function allumer(grille, x, y, couleur, niveau = 4) {
  // Allume une case de la grille, sauf si elle a déjà reçu une couleur plus claire.
  x = Math.round(x);
  y = Math.round(y);
  if (x < 0 || y < 0 || x >= tailleEffetsLaser || y >= tailleEffetsLaser) return;
  if (!pixelGarde(x, y, niveau)) return;
  const i = y * tailleEffetsLaser + x;
  if (grille[i] < couleur) grille[i] = couleur;
}

function versGrille(scene, x, y) {
  // Convertit une position du monde en case de la grille, le joueur étant au centre.
  return {
    x: tailleEffetsLaser / 2 + (x - scene.joueur.x) / 3,
    y: tailleEffetsLaser / 2 + (y - scene.joueur.y) / 3,
  };
}

function tranchePixel(grille, pointe, base, age, teintes, niveau) {
  // Allume une position de la lame, de la pointe vers la base : blanc, clair, vif puis sombre.
  // Les positions anciennes ne gardent que le bout de la lame, plus sombre et en damier.
  const longueur = Math.hypot(base.x - pointe.x, base.y - pointe.y);
  if (longueur === 0) return;
  const ux = (base.x - pointe.x) / longueur;
  const uy = (base.y - pointe.y) / longueur;
  const visible = Math.ceil(longueur * (1 - age));
  for (let j = 0; j <= visible; j++) {
    const part = j / Math.max(1, visible);
    let bande = part < 0.2 ? 3 : part < 0.45 ? 2 : part < 0.8 ? 1 : 0;
    if (age > 0.55) bande = Math.max(0, bande - 1);
    const niveauPixel = age > 0.7 ? Math.min(niveau, 2) : niveau;
    allumer(grille, pointe.x + ux * j, pointe.y + uy * j, teintes[bande], niveauPixel);
  }
}

function traineePixel(scene, grille, debut, fin, numero, niveau = 4) {
  // Remplit tout l’espace balayé par la lame entre debut et fin, sans trou entre deux positions.
  if (fin - debut < 1) return;
  let avant = null;
  for (let i = 0; i <= 16; i++) {
    const lame = poseLaser(scene, debut + (fin - debut) * i / 16).lames[numero];
    const dx = Math.cos(lame.angle);
    const dy = Math.sin(lame.angle);
    // La traînée va de la base de la lame jusqu’au bout de la lame d’énergie.
    const bout = lame.demi + lame.allonge;
    const position = {
      pointe: versGrille(scene, lame.x + bout * dx, lame.y + bout * dy),
      base: versGrille(scene, lame.x - lame.demi * dx, lame.y - lame.demi * dy),
    };
    if (avant) {
      // Assez d’étapes pour que la pointe n’avance jamais de plus d’une case à la fois.
      const etapes = Math.max(1, Math.ceil(Math.hypot(position.pointe.x - avant.pointe.x, position.pointe.y - avant.pointe.y)));
      for (let k = 0; k < etapes; k++) {
        const m = k / etapes;
        const pointe = {
          x: avant.pointe.x + (position.pointe.x - avant.pointe.x) * m,
          y: avant.pointe.y + (position.pointe.y - avant.pointe.y) * m,
        };
        const base = {
          x: avant.base.x + (position.base.x - avant.base.x) * m,
          y: avant.base.y + (position.base.y - avant.base.y) * m,
        };
        tranchePixel(grille, pointe, base, 1 - (i - 1 + m) / 16, teintesLaser[numero], niveau);
      }
    }
    avant = position;
  }
}

function etincellePixel(grille, x, y, taille, teintes, niveau = 4) {
  // Croix de pixels : centre blanc, branches claires puis vives.
  allumer(grille, x, y, 7, niveau);
  for (let j = 1; j <= taille; j++) {
    const couleur = j <= taille / 2 ? teintes[2] : teintes[1];
    allumer(grille, x + j, y, couleur, niveau);
    allumer(grille, x - j, y, couleur, niveau);
    allumer(grille, x, y + j, couleur, niveau);
    allumer(grille, x, y - j, couleur, niveau);
  }
}

function eclatPixel(grille, x, y, t, taille, teintes) {
  // Explosion de huit rayons qui raccourcissent, entourée d’un anneau qui s’élargit en damier.
  const reste = 1 - t;
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const longueur = Math.round(taille * reste * (i % 2 === 0 ? 1 : 0.55));
    for (let j = 0; j <= longueur; j++) {
      const part = j / Math.max(1, longueur);
      const couleur = part < 0.35 ? 7 : part < 0.7 ? teintes[2] : teintes[1];
      allumer(grille, x + Math.cos(a) * j, y + Math.sin(a) * j, couleur);
    }
  }
  anneauPixel(grille, x, y, 3 + taille * 1.3 * t, teintes[1], t < 0.5 ? 3 : 1, 0);
}

function anneauPixel(grille, x, y, rayon, couleur, niveau, decalage) {
  // Cercle de pixels. Avec un décalage, des tirets tournent le long du cercle.
  const nombre = Math.max(8, Math.ceil(2 * Math.PI * rayon));
  for (let i = 0; i < nombre; i++) {
    if (decalage !== null && (i + decalage) % 6 >= 4) continue;
    const a = 2 * Math.PI * i / nombre;
    allumer(grille, x + rayon * Math.cos(a), y + rayon * Math.sin(a), couleur, niveau);
  }
}

function lueurLames(scene, grille, pose) {
  // Une lueur pulsante en damier entoure chaque lame, assez large pour déborder du dessin.
  const pulsation = Math.floor((scene.tempsSurvie || 0) / 70) % 2;
  for (let i = 0; i < 2; i++) {
    const lame = pose.lames[i];
    const dx = Math.cos(lame.angle);
    const dy = Math.sin(lame.angle);
    const centre = versGrille(scene, lame.x, lame.y);
    const demi = lame.demi / 3;
    for (let j = -demi - 2; j <= demi + 2; j++) {
      for (let k = 3; k <= 6; k++) {
        const couleur = k <= 4 ? teintesLaser[i][1] : teintesLaser[i][0];
        const niveau = k <= 4 ? 2 + pulsation : 1 + pulsation;
        allumer(grille, centre.x + dx * j - dy * k, centre.y + dy * j + dx * k, couleur, niveau);
        allumer(grille, centre.x + dx * j + dy * k, centre.y + dy * j - dx * k, couleur, niveau);
      }
    }
    faisceauLaser(grille, centre.x + dx * demi, centre.y + dy * demi, dx, dy, lame.allonge / 3, teintesLaser[i]);
  }
}

function faisceauLaser(grille, x, y, dx, dy, longueur, teintes) {
  // Dessine la lame d’énergie qui prolonge la pointe : cœur blanc, puis clair, vif et sombre, de plus en plus fin.
  for (let j = 0; j <= longueur; j++) {
    const largeur = Math.round(4 * (1 - j / (longueur + 1)));
    for (let k = -largeur; k <= largeur; k++) {
      const ecart = Math.abs(k);
      const bande = ecart === 0 ? 3 : ecart === 1 ? 2 : ecart === 2 ? 1 : 0;
      allumer(grille, x + dx * j - dy * k, y + dy * j + dx * k, teintes[bande], ecart >= 3 ? 2 : 4);
    }
  }
}

function eclairsLaser(scene, grille, pose) {
  // De petits éclairs en zigzag crépitent autour des lames. Leur forme change toutes les 50 ms.
  const tirage = Math.floor((scene.tempsSurvie || 0) / 50);
  for (let i = 0; i < 2; i++) {
    const lame = pose.lames[i];
    const dx = Math.cos(lame.angle);
    const dy = Math.sin(lame.angle);
    for (let e = 0; e < 2; e++) {
      const graine = tirage * 7 + i * 3 + e;
      const part = hasard(graine) * 2 - 1;
      const cote = hasard(graine + 0.5) < 0.5 ? -1 : 1;
      const depart = versGrille(scene, lame.x + dx * lame.demi * part, lame.y + dy * lame.demi * part);
      let x = depart.x;
      let y = depart.y;
      for (let pas = 0; pas < 4; pas++) {
        // Chaque segment s’écarte de la lame avec un décalage le long de celle-ci.
        const ecart = (hasard(graine + pas + 1) - 0.5) * 6;
        const fx = x - dy * cote * 3 + dx * ecart;
        const fy = y + dx * cote * 3 + dy * ecart;
        for (let t = 0; t <= 3; t++) {
          allumer(grille, x + (fx - x) * t / 3, y + (fy - y) * t / 3, pas === 0 ? 7 : teintesLaser[1 - i][2]);
        }
        x = fx;
        y = fy;
      }
    }
  }
}

function braisesLaser(scene, grille, temps, numero) {
  // Des braises partent des anciennes positions de la pointe et s’éloignent en s’éteignant.
  for (let k = 1; k <= 6; k++) {
    const ancien = temps - k * 18;
    if (ancien < 0) break;
    const lame = poseLaser(scene, ancien).lames[numero];
    const angle = lame.angle + (hasard(k + Math.floor(ancien / 18)) - 0.5);
    const distance = lame.demi + lame.allonge + 6 * k;
    const point = versGrille(scene, lame.x + distance * Math.cos(angle), lame.y + distance * Math.sin(angle));
    etincellePixel(grille, point.x, point.y, k < 3 ? 2 : 1, teintesLaser[(numero + k) % 2], k < 4 ? 4 : 2);
  }
}

function dessinerLaser(scene) {
  // Dessine les traînées, les éclats et les impacts du combo laser sur la grille, puis l’envoie à Phaser.
  const temps = scene.tempsCoup;
  const duree = dureeCoupActuel(scene);
  const u = temps / duree;
  const pose = poseLaser(scene, temps);

  // Pendant le vol des lames, la main ne tient plus que la poignée.
  const cadre = pose.lancees ? "poignee" : "__BASE";
  if (scene.epee.frame.name !== cadre) scene.epee.setFrame(cadre);
  placerLamesLancees(scene, pose);

  const effets = preparerEffetsLaser(scene);
  const grille = effets.grille;
  grille.fill(0);
  const centre = tailleEffetsLaser / 2;
  lueurLames(scene, grille, pose);
  eclairsLaser(scene, grille, pose);

  if (scene.coupCombo === 0) {
    // La traînée du grand coup reste en l’air, puis s’effrite en damier.
    const fin = Math.min(temps, 0.46 * duree);
    const niveau = 4 - Math.floor(4 * lisser(0.46, 0.8, u));
    traineePixel(scene, grille, Math.max(0, fin - 170), fin, 0, niveau);
    if (u < 0.5) braisesLaser(scene, grille, temps, 0);
    if (u > 0.3 && u < 0.85) {
      // Des éclats cyan et blancs se détachent du bord et filent vers l’extérieur.
      const lame = pose.lames[0];
      // Les éclats partent du bord extérieur de la traînée, tracé quand la lame d’énergie était entière.
      const portee = (Math.hypot(lame.x - scene.joueur.x, lame.y - scene.joueur.y) + lame.demi + allongesLaser[0]) / 3;
      const t = (u - 0.3) / 0.55;
      for (let i = 0; i < 9; i++) {
        const a = scene.visee + scene.sensCoup * (-95 + i * 23) * degre;
        const r = portee + 2 + 12 * t * (1 + (i % 3) / 2);
        const teintes = teintesLaser[i % 2 === 0 ? 1 : 0];
        etincellePixel(grille, centre + r * Math.cos(a), centre + r * Math.sin(a), i % 3 === 0 ? 3 : 2, teintes, 4 - Math.floor(4 * t));
      }
    }
  } else if (scene.coupCombo === 1) {
    for (let i = 0; i < 2; i++) {
      traineePixel(scene, grille, Math.max(0, temps - 110), temps, i);
      if (u < 0.9) braisesLaser(scene, grille, temps, i);
      if (u > 0.04 && u < 0.86) {
        // Une étincelle reste accrochée à chaque pointe pendant le moulinet.
        const lame = pose.lames[i];
        const bout = lame.demi + lame.allonge;
        const pointe = versGrille(scene, lame.x + bout * Math.cos(lame.angle), lame.y + bout * Math.sin(lame.angle));
        etincellePixel(grille, pointe.x, pointe.y, 3, teintesLaser[1 - i]);
      }
    }
  } else {
    for (let i = 0; i < 2; i++) {
      traineePixel(scene, grille, Math.max(0, temps - 150), temps, i);
      if (pose.lancees) braisesLaser(scene, grille, temps, i);
    }
    if (pose.lancees) {
      // Deux anneaux en tirets tournent avec les lames.
      const p = (u - lancerLaser) / (retourLaser - lancerLaser);
      const lame = pose.lames[0];
      const rayon = Math.hypot(lame.x - scene.joueur.x, lame.y - scene.joueur.y) / 3;
      const niveau = Math.min(4, Math.round(5 * Math.sin(Math.PI * p)));
      const decalage = Math.floor(temps / 15);
      anneauPixel(grille, centre, centre, rayon, 4, niveau, decalage);
      anneauPixel(grille, centre, centre, rayon + 3, 3, niveau, decalage + 3);
    }
    const main = versGrille(scene, pose.main.x, pose.main.y);
    if (u > 0.1 && u < 0.26) {
      // Éclat cyan : les lames quittent la poignée.
      eclatPixel(grille, main.x, main.y, (u - 0.1) / 0.16, 22, teintesLaser[1]);
    }
    if (u > 0.76 && u < 0.88) {
      // Juste avant le retour, trois anneaux se resserrent sur la poignée.
      const t = (u - 0.76) / 0.12;
      for (let k = 0; k < 3; k++) {
        const rayon = (rayonOrbiteLaser / 3) * (1 - t) + 4 + k * 5 * (1 - t);
        anneauPixel(grille, main.x, main.y, rayon, teintesLaser[k % 2][k === 0 ? 3 : 2], 3 - k, null);
      }
    }
    if (u > 0.86 && u < 1) {
      // Éclat magenta : les lames se raccrochent.
      eclatPixel(grille, main.x, main.y, (u - 0.86) / 0.14, 26, teintesLaser[0]);
    }
  }
  dessinerImpactsLaser(scene, grille);
  peindreEffetsLaser(scene, effets);
}

function dessinerImpactsLaser(scene, grille) {
  // Chaque ennemi touché par le laser reçoit un éclat en pixels, alternativement magenta et cyan.
  for (let i = 0; i < scene.impacts.length; i++) {
    const choc = scene.impacts[i];
    if (choc.id !== "laser") continue;
    const t = choc.age / 220;
    if (t >= 1) continue;
    const position = versGrille(scene, choc.x, choc.y);
    // Un impact trop loin du joueur sort de la grille : animerImpacts garde alors son dessin habituel.
    const marge = 20;
    choc.enPixels = position.x > marge && position.y > marge &&
      position.x < tailleEffetsLaser - marge && position.y < tailleEffetsLaser - marge;
    if (choc.enPixels) eclatPixel(grille, position.x, position.y, t, choc.frappe?.lourd ? 20 : 14, teintesLaser[i % 2]);
  }
}

function preparerEffetsLaser(scene) {
  // Crée une seule fois l’image affichée, la grille de couleurs et le tableau de pixels.
  if (!scene.effetsLaser) {
    const cle = scene.joueur.numero === 2 ? "laser-partenaire" : "laser-effets";
    if (!scene.textures.exists(cle)) scene.textures.createCanvas(cle, tailleEffetsLaser, tailleEffetsLaser);
    const texture = scene.textures.get(cle);
    const image = scene.add.image(0, 0, cle).setScale(3).setDepth(-1.5);
    const pixels = texture.getContext().createImageData(tailleEffetsLaser, tailleEffetsLaser);
    scene.effetsLaser = { texture, image, pixels, grille: new Uint8Array(tailleEffetsLaser * tailleEffetsLaser) };
  }
  return scene.effetsLaser;
}

function peindreEffetsLaser(scene, effets) {
  // Recopie la grille dans la toile. La toile ne contient que nos dessins : le navigateur autorise cette écriture.
  const donnees = effets.pixels.data;
  for (let i = 0; i < effets.grille.length; i++) {
    const couleur = paletteEffetsLaser[effets.grille[i]];
    if (couleur) {
      donnees[4 * i] = couleur[0];
      donnees[4 * i + 1] = couleur[1];
      donnees[4 * i + 2] = couleur[2];
      donnees[4 * i + 3] = 255;
    } else {
      donnees[4 * i + 3] = 0;
    }
  }
  effets.texture.getContext().putImageData(effets.pixels, 0, 0);
  effets.texture.refresh();
  effets.image.setVisible(true).setPosition(Math.round(scene.joueur.x), Math.round(scene.joueur.y));
}

function placerLamesLancees(scene, pose) {
  // Affiche les deux lames volantes seulement pendant leur tour du joueur.
  if (!scene.lamesLaser) {
    scene.lamesLaser = [];
    for (let i = 0; i < 2; i++) {
      scene.lamesLaser.push(scene.add.image(0, 0, "laser", "lame-" + i).setDepth(2).setVisible(false));
    }
  }
  for (let i = 0; i < 2; i++) {
    const image = scene.lamesLaser[i];
    const lame = pose.lames[i];
    image.setVisible(pose.lancees);
    if (pose.lancees) {
      // Le dessin de la lame 1 a sa pointe à gauche : un demi-tour de plus la remet dans le bon sens.
      // Le dessin grandit avec la lame en plein vol.
      const grandeur = lame.demi / (demiLameLaser * longueurLame(scene) / 50);
      image.setPosition(lame.x, lame.y).setRotation(lame.angle + i * Math.PI);
      image.setScale(grandeur * longueurLame(scene) / 50, grandeur * 2);
    }
  }
}

function rangerLaser(scene) {
  // Cache les lames volantes et les effets, par exemple quand Excalibur arrive en plein lancer.
  for (const image of scene.lamesLaser) image.setVisible(false);
  scene.effetsLaser?.image.setVisible(false);
  if (scene.epee.frame.name === "poignee") scene.epee.setFrame("__BASE");
}
