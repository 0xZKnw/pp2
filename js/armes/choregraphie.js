// Les combos chorégraphiés des armes mythiques, comme la Double hache, la Lame du chaos ou la Langue de dragon.
// Chaque coup est décrit par des clés : à tel moment du coup (u, de 0 à 1), le bras est à tel angle.
// Entre deux clés, le mouvement s’élance en douceur, part d’un coup sec ou reste figé.
// Les angles sont en degrés, par rapport à la cible. Main 0 : la main mécanique. Main 1 : la seconde main.
// mouvement : « arme » s’élance en douceur, « frappe » part d’un coup sec, « tenue » ne bouge pas,
// « lineaire » tourne à vitesse constante.
// coupes : moments où la lame blesse. nouveau : ce passage peut toucher de nouveau les mêmes ennemis.
// portee : longueur apparente de la lame, de 0 à 1. Une lame pointée vers nous paraît plus courte :
// on simule ainsi un coup qui monte du sol vers le ciel.
// ligne : [normale, ecart] sur une clé. Jusqu’à cette clé, la lame raccourcit juste ce qu’il faut pour que sa pointe
// file en ligne droite. La droite passe à « ecart » longueurs de lame du joueur, du côté de l’angle « normale ».
// miroir (option du combo) : si la cible est à gauche, le geste est retourné, pour que la lame monte toujours
// du bas de l’écran (le sol) vers le haut (le ciel). Les angles peuvent alors faire plus d’un tour.

function completerCoups(coups, repos) {
  // Chaque clé ne donne que ce qui change : on complète avec la clé précédente.
  // « depart » fait partir un coup de la pose où le précédent s’est arrêté, pour enchaîner sans à-coup.
  for (const coup of coups) {
    let avant = { u: 0, l0: repos[0], l1: repos[1], tour: 0, elan: 0, fente: 0, portee: 1, ...coup.depart };
    const pleines = [avant];
    for (const cle of coup.cles) {
      avant = { ...avant, mouvement: "arme", ...cle };
      pleines.push(avant);
    }
    coup.cles = pleines;
    coup.evenements ||= [];
  }
}

function choregraphie(scene) {
  // Donne le combo chorégraphié de l’arme tenue, ou rien si elle n’en a pas.
  // Excalibur garde son tour complet autour du joueur.
  if (scene.competences?.Excalibur || !scene.corpsJoueur) return null;
  const id = scene.lameEquipee?.id;
  if (id === "doublehache") return choregraphieHaches;
  if (id === "chaos") return choregraphieChaos;
  // Pendant la Mue du dragon, la Langue de dragon devient une queue et suit un autre combo.
  if (id === "langue") return scene.ultime?.phase === "queue" ? choregraphieQueue : choregraphieLangue;
  return null;
}

function comboChoregraphie(scene) {
  // Vrai quand l’arme tenue suit un combo chorégraphié.
  return choregraphie(scene) !== null;
}

function coupChoregraphie(scene) {
  // Donne la description du coup en cours.
  const coups = choregraphie(scene).coups;
  return coups[scene.coupCombo % coups.length];
}

function courbeChoregraphie(mouvement, p) {
  // Un coup sec atteint presque toute sa course dans le premier quart du temps.
  if (mouvement === "frappe") return 1 - (1 - p) ** 4;
  if (mouvement === "lineaire") return p;
  return p * p * (3 - 2 * p);
}

function anglesChoregraphie(scene, temps) {
  // Donne, à cet instant du coup, l’angle de chaque main, le pivot du corps, l’élan et la fente.
  const combo = choregraphie(scene);
  const repos = combo.repos;
  const coup = coupChoregraphie(scene);
  const u = Math.min(1, temps / dureeCoupActuel(scene));
  const cles = coup.cles;
  let i = 1;
  while (i < cles.length - 1 && u > cles[i].u) i++;
  const a = cles[i - 1];
  const b = cles[i];
  const k = courbeChoregraphie(b.mouvement, Math.min(1, Math.max(0, (u - a.u) / (b.u - a.u))));
  const valeur = nom => a[nom] + (b[nom] - a[nom]) * k;
  let l0 = valeur("l0") * degre;
  let l1 = valeur("l1") * degre;
  // Le bras qui frappe entraîne le haut du corps.
  let meneuse = coup.cles.some(cle => cle.l0 !== repos[0]) ? l0 - repos[0] * degre : 0;
  let seconde = coup.cles.some(cle => cle.l1 !== repos[1]) ? l1 - repos[1] * degre : 0;
  let portee = valeur("portee");
  if (b.ligne) {
    // Sur une droite, la distance au joueur vaut l’écart divisé par le cosinus de l’angle avec la normale.
    const cosinus = Math.cos(l0 - b.ligne[0] * degre);
    portee = cosinus > b.ligne[1] ? b.ligne[1] / cosinus : 1;
  }
  let miroir = 1;
  if (combo.miroir) {
    miroir = Math.cos(scene.visee) < 0 ? -1 : 1;
    l0 *= miroir;
    l1 *= miroir;
    // Un angle qui a fait un tour de plus ne doit pas faire sauter le corps : il suit le sinus de l’écart.
    meneuse = Math.sin(meneuse);
    seconde = Math.sin(seconde);
  }
  let vol = null;
  if (coup.vol && u > coup.vol[0] && u < coup.vol[1]) {
    // L’arme lancée s’éloigne puis revient, en faisant quatre tours sur elle-même.
    const p = (u - coup.vol[0]) / (coup.vol[1] - coup.vol[0]);
    vol = { distance: 30 + combo.longueurVol * Math.sin(Math.PI * p), rotation: 8 * Math.PI * p };
  }
  return {
    l0, l1, vol,
    bras: .5 * miroir * (meneuse + seconde),
    tour: miroir * valeur("tour") * degre,
    portee,
    elan: valeur("elan"),
    fente: valeur("fente") > .5 ? 7 : valeur("fente") > .2 ? 5 : 0,
    flip: coup.sens.map(sens => sens < 0),
  };
}

function poseChoregraphie(scene, temps) {
  // Place les deux lames à cet instant. Le dessin, la traînée et les collisions utilisent ce même calcul.
  const posture = postureDuCoup(scene, temps);
  const main = positionLame(scene, posture);
  const lames = [{ x: main.x, y: main.y, angle: posture.angleLame, portee: posture.portee ?? 1 }];
  if (posture.vol) {
    lames.push({ x: posture.vol.x, y: posture.vol.y, angle: posture.vol.angle, volante: true });
  } else {
    const epaule = positionEpaule(scene, posture, vuesCorps[posture.vue].second);
    const angle = posture.angleLame2;
    lames.push({ x: epaule.x + longueurBras * Math.cos(angle), y: epaule.y + longueurBras * Math.sin(angle), angle });
  }
  return lames;
}

function segmentsChoregraphie(scene, debut, fin, mains) {
  // Relève les tranchants toutes les 3 unités pour ne sauter aucun ennemi entre deux images.
  const segments = [];
  const longueur = longueurLame(scene);
  const etapes = Math.max(1, Math.ceil((fin - debut) / 3));
  for (let i = 0; i <= etapes; i++) {
    const lames = poseChoregraphie(scene, debut + (fin - debut) * i / etapes);
    for (const numero of mains) {
      const lame = lames[numero];
      if (lame.volante) {
        // En vol, toute l’arme coupe, de part et d’autre de son centre.
        const demi = .5 * longueur;
        segments.push({ x: lame.x - demi * Math.cos(lame.angle), y: lame.y - demi * Math.sin(lame.angle), angle: lame.angle, longueur: 2 * demi });
      } else {
        segments.push({ x: lame.x, y: lame.y, angle: lame.angle, longueur: longueur * (lame.portee ?? 1) });
      }
    }
  }
  return segments;
}

function frapperChoregraphie(scene, avant, apres) {
  // Touche les ennemis sur le passage des lames et déclenche les effets propres à chaque coup.
  const coup = coupChoregraphie(scene);
  const combo = choregraphie(scene);
  const effets = combo.effets;
  const duree = dureeCoupActuel(scene);
  for (const coupe of coup.coupes) {
    const debut = coupe.de * duree;
    const fin = coupe.a * duree;
    if (avant >= fin || apres < debut) continue;
    // Un nouveau passage peut toucher de nouveau les ennemis du passage précédent.
    if (coupe.nouveau && avant <= debut) scene.coupLame++;
    // Une arme souple, comme la queue de dragon, donne elle-même les tranchants de sa forme courbée.
    const segments = (combo.segments || segmentsChoregraphie)(scene, Math.max(avant, debut), Math.min(apres, fin), coupe.mains);
    toucherEnnemis(scene, 0, 0, false, null, scene.joueur, coup.force, segments);
  }
  for (const evenement of coup.evenements) {
    const moment = evenement.u * duree;
    if (avant < moment && apres >= moment) effets[evenement.effet](scene);
  }
}

function segmentsRayonnants(x, y, rayon, nombre) {
  // Couvre un disque avec des rayons partant du centre : chaque ennemi touché par un rayon est dans le disque.
  const segments = [];
  for (let i = 0; i < nombre; i++) segments.push({ x, y, angle: i * 2 * Math.PI / nombre, longueur: rayon });
  return segments;
}

function viserChoregraphie(scene, direction, delta) {
  // Vise pendant que la lame s’arme, puis garde l’axe : chaque coup part sec dans une direction figée.
  const duree = dureeCoupActuel(scene);
  if (scene.tempsCoup >= coupChoregraphie(scene).coupes[0].de * duree && scene.tempsCoup < .85 * duree) return;
  scene.visee = Phaser.Math.Angle.RotateTo(scene.visee, direction, .03 * delta);
}

function preparerGrilleEffets(scene, nom, cle) {
  // Crée une seule fois l’image affichée, la grille de couleurs et le tableau de pixels d’une traînée.
  // La grille a la taille de celle du laser : 210 cases de 3 pixels autour du joueur.
  if (!scene[nom]) {
    if (!scene.textures.exists(cle)) scene.textures.createCanvas(cle, tailleEffetsLaser, tailleEffetsLaser);
    const texture = scene.textures.get(cle);
    const image = scene.add.image(0, 0, cle).setScale(3).setDepth(-1.5);
    const pixels = texture.getContext().createImageData(tailleEffetsLaser, tailleEffetsLaser);
    scene[nom] = { texture, image, pixels, grille: new Uint8Array(tailleEffetsLaser * tailleEffetsLaser) };
  }
  return scene[nom];
}

function peindreGrilleEffets(scene, effets, palette) {
  // Recopie la grille dans la toile avec les couleurs de la palette, puis la centre sur le joueur.
  const donnees = effets.pixels.data;
  for (let i = 0; i < effets.grille.length; i++) {
    const couleur = palette[effets.grille[i]];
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
