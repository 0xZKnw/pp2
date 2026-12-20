// Ligne de chaque vue dans les planches et position des épaules à l’écran, depuis le centre du personnage.
// La première épaule porte le bras mécanique, « second » porte le bras en tissu.
const vuesCorps = {
  "bas": { ligne: 0, x: 11, y: -4, second: { x: -11, y: -4, derriere: false } },
  "bas-cote": { ligne: 1, x: 9, y: -5, second: { x: -7, y: -4, derriere: false } },
  "cote": { ligne: 2, x: 5, y: -5, second: { x: 3, y: -4, derriere: false } },
  "haut-cote": { ligne: 3, x: -6, y: -5, second: { x: 7, y: -5, derriere: false } },
  "haut": { ligne: 4, x: -12, y: -4, second: { x: 12, y: -4, derriere: true } },
};

// Les huit directions, dans le sens des aiguilles d’une montre à partir de la droite.
const vuesParDirection = ["cote", "bas-cote", "bas", "bas-cote", "cote", "haut-cote", "haut", "haut-cote"];

// Dix valeurs réparties sur la durée du coup. 0 garde le personnage debout, 5 à 7 sont les images de la fente.
const fenteSimple = [0, 5, 6, 7, 7, 7, 7, 6, 5, 0];
const fenteFinale = [0, 0, 0, 0, 6, 7, 7, 7, 7, 6];
const vitessePivot = 0.012; // En radians par milliseconde, soit un demi-tour en 260 ms.

function creerCorps(scene) {
  // Prépare une image de 64 × 64 pixels redessinée à chaque pose, à la place du personnage droit.
  const cle = scene.joueur.numero === 2 ? "partenaire-corps" : "joueur-corps";
  if (!scene.textures.exists(cle)) {
    scene.textures.createCanvas(cle, 64, 64);
  }
  scene.corpsJoueur = scene.add.image(0, 0, cle).setScale(2);
  scene.faceCorps = 0;
  // Le personnage d’origine reste la référence pour les animations et les collisions.
  scene.joueur.setVisible(false);
}

function vueVers(angle) {
  // Choisit la plus proche des huit directions. Les trois de gauche retournent le dessin.
  const direction = Phaser.Math.Wrap(Math.round(angle / (Math.PI / 4)), 0, 8);
  return { vue: vuesParDirection[direction], retourne: direction >= 3 && direction <= 5 };
}

function angleMoulinet(scene, temps = scene.tempsCoup) {
  // Au troisième coup d’épée, le personnage fait un tour sur lui-même puis rejoint l’angle de la frappe.
  if (scene.coupCombo !== 2 || batteEnMain(scene) || scene.competences?.Excalibur || temps >= dureeMoulinet) {
    return 0;
  }
  const reste = 1 - temps / dureeMoulinet;
  return -scene.sensCoup * 2 * Math.PI * reste * reste;
}

function choisirPosture(scene, delta) {
  // Le corps pivote une seule fois par image, même si on teste plusieurs positions de la lame.
  scene.faceCorps = Phaser.Math.Angle.RotateTo(scene.faceCorps, scene.visee, vitessePivot * delta);
  // Une compétence unique impose sa propre pose.
  if (scene.ultime && !scene.ultime.libre) return competencesUniques[scene.ultime.arme].posture(scene);
  // Sans épée ni batte, le joueur garde les bras libres. Le pistolet apparaît seulement pendant le tir.
  if (scene.garde === 1 || scene.armesPossedees?.length === 0 || pistoletSeul(scene)) return postureLibre(scene);
  const posture = postureDuCoup(scene, scene.tempsCoup);
  if (scene.frappe && !scene.joueur.enDash && !scene.rembobinage && !scene.lameEquipee?.double) {
    // L’épaule avance au contact puis revient en arrière, sans déplacer les pieds ni la zone de frappe.
    const t = (scene.tempsSurvie - scene.frappe.debut) / 150;
    if (t < 1) {
      const elan = (scene.frappe.lourd ? 5 : 3) * Math.cos(t * Math.PI * 1.5) * (1 - t);
      posture.teteX += Math.round(elan * Math.cos(scene.frappe.angle));
      posture.teteY += Math.round(elan * Math.sin(scene.frappe.angle));
    }
  }
  return posture;
}

function postureDuCoup(scene, temps) {
  // Réunit le dessin du corps, son inclinaison et son élan pour cet instant du coup.
  const joueur = scene.joueur;
  const tourComplet = scene.competences?.Excalibur;
  // L’épée laser a ses propres angles. Le corps suit alors le bras, pas la lame qui tourne dans la main.
  const laser = comboLaser(scene) ? anglesLaser(scene, temps) : null;
  // Les combos chorégraphiés aussi, comme la Double hache : chaque main suit son propre geste.
  const gestes = comboChoregraphie(scene) ? anglesChoregraphie(scene, temps) : null;
  let balayage = laser ? laser.bras : scene.sensCoup * angleActuel(scene, temps, tourComplet);
  if (gestes) balayage = gestes.bras;
  const moulinet = gestes ? gestes.tour : angleMoulinet(scene, temps);
  const duree = dureeCoupActuel(scene);
  const enMarche = joueur.marcheX !== 0 || joueur.marcheY !== 0;
  const final = scene.coupCombo === 2 && !tourComplet;
  const batte = batteEnMain(scene) && !tourComplet;

  // Le corps fait face à ses pas, ou à la cible à l’arrêt, et se tourne avec la lame.
  let direction = scene.faceCorps;
  if (enMarche) direction = Math.atan2(joueur.marcheY, joueur.marcheX);
  if (!tourComplet) direction += 0.35 * balayage + moulinet;
  const { vue, retourne } = vueVers(direction);

  // Tous les coups de batte se préparent debout avant la fente.
  let fente = (final || batte ? fenteFinale : fenteSimple)[Math.min(9, Math.floor(temps * 10 / duree))];
  if (gestes) fente = gestes.fente;
  let planche = joueur.texture.key;
  let image = joueur.anims.currentFrame.index - 1;
  if (!enMarche) {
    // Debout sur la septième image de marche, puis en fente avec une jambe différente à chaque coup.
    planche = "joueur-marche-sans-bras";
    image = fente === 0 ? 6 : fente + (scene.sensCoup < 0 ? 8 : 0);
  }
  if (fente > 0) {
    // La même image existe dans la planche de course, avec une foulée plus grande.
    planche = "joueur-course-sans-bras";
  }

  // La tête suit le mouvement de la lame. L’élan jette tout le corps vers la cible au milieu du coup.
  const angleTete = scene.faceCorps + balayage + moulinet;
  const force = final ? 6 : 5;
  let elan = 0;
  if (!tourComplet) {
    elan = batte ? elanBatte(scene, temps) : (final ? 6 : 4) * Math.sin(Math.PI * temps / duree);
  }
  if (gestes) elan = gestes.elan;
  const posture = {
    vue, retourne, planche, image,
    angleBras: scene.visee + (laser ? laser.bras : balayage * (tourComplet ? 1 : 0.75)) + moulinet,
    angleLame: scene.visee + (laser ? laser.lame : balayage) + moulinet,
    teteX: Math.round(force * Math.cos(angleTete)),
    teteY: Math.round(Math.max(-2, force * Math.sin(angleTete))),
    elanX: 2 * Math.round(elan * Math.cos(scene.faceCorps)),
    elanY: 2 * Math.round(elan * Math.sin(scene.faceCorps)),
  };
  if (gestes) {
    // La main mécanique tient la première lame, la seconde main tient l’autre, ou la lance.
    posture.angleBras = posture.angleLame = scene.visee + gestes.l0 + moulinet;
    posture.angleLame2 = scene.visee + gestes.l1 + moulinet;
    posture.flip = gestes.flip;
    posture.portee = gestes.portee;
    if (gestes.vol) {
      posture.vol = {
        x: joueur.x + gestes.vol.distance * Math.cos(scene.visee),
        y: joueur.y + gestes.vol.distance * Math.sin(scene.visee),
        angle: scene.visee + gestes.vol.rotation,
      };
    }
  }
  return joueur.enDash ? postureDash(joueur, posture) : posture;
}

function postureDash(joueur, posture) {
  // Tourne le corps vers le dash. Le bras et la lame gardent les angles du coup en cours.
  const { vue, retourne } = vueVers(Math.atan2(joueur.marcheY, joueur.marcheX));
  return {
    vue, retourne,
    planche: joueur.texture.key,
    image: joueur.anims.currentFrame.index - 1,
    angleBras: posture.angleBras,
    angleLame: posture.angleLame,
    angleLame2: posture.angleLame2,
    flip: posture.flip,
    portee: posture.portee,
    vol: posture.vol,
    // Le personnage est déjà penché dans la planche de dash.
    teteX: 0, teteY: 0, elanX: 0, elanY: 0,
  };
}

function caseDuCorps(posture) {
  // Les planches ont 16 images par vue. Celle de l’attente n’a qu’une seule ligne.
  return posture.planche === "joueur-attente" ? posture.image : vuesCorps[posture.vue].ligne * 16 + posture.image;
}

function laisserSilhouette(scene, posture) {
  // Dépose une copie du corps qui s’efface, tous les 30 pixels environ pendant le dash.
  const joueur = scene.joueur;
  const derniere = scene.derniereSilhouette;
  if (derniere?.active && Math.hypot(joueur.x - derniere.x, joueur.y - derniere.y) < 30) return;
  const image = caseDuCorps(posture);
  const silhouette = scene.add.image(joueur.x, joueur.y, posture.planche, image);
  // Le bras et la lame descendent jusqu’à la profondeur -1. Les silhouettes restent derrière eux.
  silhouette.setScale(2).setFlipX(posture.retourne).setAlpha(0.5).setDepth(-2);
  scene.derniereSilhouette = silhouette;
  scene.tweens.add({
    targets: silhouette, alpha: 0, duration: 250,
    onComplete() {
      // Libère le dessin une fois invisible.
      silhouette.destroy();
    },
  });
}

function decalageLigne(posture, ligne) {
  // La tête bouge d’un bloc, puis le décalage diminue jusqu’aux pieds, qui restent au sol.
  // À la ligne 16, les 31 lignes restantes donnent un facteur de 1. À la ligne 47, il vaut 0.
  return Math.round(posture.teteX * Math.min(1, (47 - ligne) / 31));
}

function dessinerCorps(scene, posture) {
  // Recopie le personnage ligne par ligne pour le pencher sans rendre ses pixels flous.
  const texture = scene.corpsJoueur.texture || scene.textures.get("joueur-corps");
  const pinceau = texture.getContext();
  const cadre = scene.textures.getFrame(posture.planche, caseDuCorps(posture));
  const cote = posture.retourne ? -1 : 1;
  pinceau.clearRect(0, 0, 64, 64);
  pinceau.save();
  if (posture.retourne) {
    pinceau.translate(64, 0);
    pinceau.scale(-1, 1);
  }
  // La tête et le buste gardent leur hauteur. Les jambes se plient ou s’étirent de la ligne 31 à la ligne 47.
  const hauteurJambes = 17 - posture.teteY;
  for (let y = posture.teteY; y < 48; y++) {
    let ligne = y - posture.teteY;
    if (ligne > 30) {
      ligne = 31 + Math.floor((ligne - 31 + 0.5) * 17 / hauteurJambes);
    }
    const x = 16 + cote * decalageLigne(posture, ligne);
    pinceau.drawImage(cadre.source.image, cadre.cutX, cadre.cutY + ligne, 32, 1, x, 8 + y, 32, 1);
  }
  pinceau.restore();
  texture.refresh();
  scene.corpsJoueur.setPosition(scene.joueur.x + posture.elanX, scene.joueur.y + posture.elanY);
}
