const tailleEnnemi = 20;
const espace = 2;
const chargeTank = 1100;
const rayonExplosion = 72;

const typesEnnemis = [
  { nom: "Standard", danger: 10, image: "colosse", echelle: 2, dureeImage: 50, taille: 20, vitesse: 55, pvMax: 360, pvEnfer: 100, degats: 25, porteeTir: 400 },
  { nom: "Rapide", danger: 1, image: "rat", echelle: 1.5, dureeImage: 26, taille: 16, vitesse: 170, pvMax: 15, pvEnfer: 20, degats: 6 },
  { nom: "Tireur", danger: 5, image: "tireur", echelle: 1.5, dureeImage: 45, taille: 22, vitesse: 60, pvMax: 70, pvEnfer: 40, degats: 15, porteeTir: 320 },
];

// Les chances sont en pourcentage. Le reste revient aux rats.
const paliersEnnemis = [
  { seconde: 0, sniper: 33, tank: 5 },
  { seconde: 30, sniper: 35, tank: 7 },
  { seconde: 60, sniper: 37, tank: 10 },
  { seconde: 120, sniper: 40, tank: 15 },
  { seconde: 300, sniper: 45, tank: 25 },
];

function tirerEnnemiEnfer(tempsSurvie, hasard = Math.random()) {
  // À mi-chemin entre deux paliers, chaque chance est à mi-chemin entre les deux valeurs.
  const secondes = tempsSurvie / 1000;
  const dernier = paliersEnnemis[paliersEnnemis.length - 1];
  let chanceTank = dernier.tank;
  let chanceSniper = dernier.sniper;
  for (let i = 1; i < paliersEnnemis.length; i++) {
    const debut = paliersEnnemis[i - 1];
    const fin = paliersEnnemis[i];
    if (secondes <= fin.seconde) {
      const progression = (secondes - debut.seconde) / (fin.seconde - debut.seconde);
      chanceTank = debut.tank + (fin.tank - debut.tank) * progression;
      chanceSniper = debut.sniper + (fin.sniper - debut.sniper) * progression;
      break;
    }
  }

  return tirerEnnemi(chanceTank, chanceSniper, hasard);
}

function tirerEnnemi(chanceTank, chanceSniper, hasard = Math.random()) {
  // Les deux premières plages du tirage donnent un tank ou un sniper, le reste un rat.
  const [tank, rat, sniper] = typesEnnemis;
  const tirage = hasard * 100;
  if (tirage < chanceTank) return tank;
  if (tirage < chanceTank + chanceSniper) return sniper;
  return rat;
}

function positionLibre(x, y, taille, ennemis) {
  // Vérifie avec Phaser que le nouveau carré laisse une marge autour de chaque voisin.
  const rayon = taille / 2 + espace;
  const zone = new Phaser.Geom.Rectangle(x - rayon, y - rayon, rayon * 2, rayon * 2);
  for (const ennemi of ennemis) {
    if (Phaser.Geom.Intersects.RectangleToRectangle(zone, ennemi.getBounds())) return false;
  }
  return true;
}

function bonusPvEnfer(temps) {
  // Les ennemis gagnent 10 PV par tranche de 30 secondes jouées.
  return 10 * Math.floor(temps / 30000);
}

function avancerEnfer(scene, delta) {
  // Conserve les dégâts déjà reçus quand la horde passe au palier suivant.
  const avant = bonusPvEnfer(scene.tempsEnfer);
  scene.tempsEnfer += delta;
  const gain = bonusPvEnfer(scene.tempsEnfer) - avant;
  if (gain > 0) {
    for (const ennemi of scene.ennemis) {
      ennemi.pvMax += gain;
      ennemi.pv += gain;
    }
  }
  while (scene.tempsEnfer >= scene.prochainSpawnEnnemi) {
    for (let i = 0; i < 10 && scene.ennemis.length < 180; i++) {
      ajouterEnnemiEnfer(scene);
    }
    scene.prochainSpawnEnnemi += 1000;
  }
}

function creerVague(numero, hasard = Math.random) {
  // Répartit le budget de la vague entre les trois types sans perdre de points.
  const [tank, rat, sniper] = typesEnnemis;
  const danger = 40 + 20 * (numero - 1);
  const pointsForts = Math.floor(hasard() * (danger + 1));

  // Le carré favorise les petits nombres de tanks tout en autorisant une vague entière.
  const maxTanks = Math.floor(pointsForts / tank.danger);
  const tanks = Math.floor(hasard() ** 2 * (maxTanks + 1));
  const coutTanks = tanks * tank.danger;
  const snipers = Math.floor((pointsForts - coutTanks) / sniper.danger);
  const rats = (danger - coutTanks - snipers * sniper.danger) / rat.danger;
  return {
    numero, danger, total: rats + snipers + tanks, elimines: 0,
    restants: { Rapide: rats, Tireur: snipers, Standard: tanks },
  };
}

function tirerEnnemiInfini(vague, hasard = Math.random()) {
  // Tire parmi les ennemis restants sans stocker toute la vague en mémoire.
  const restants = vague.restants;
  let ticket = hasard * (restants.Rapide + restants.Tireur + restants.Standard);
  for (const type of typesEnnemis) {
    ticket -= restants[type.nom];
    if (ticket < 0) return type;
  }
}

function commencerVague(scene, numero) {
  // Prépare la composition et lance la vague entière sur la même image.
  scene.vague = creerVague(numero);
  scene.indicateurVague.textContent = "Vague " + numero;
  if (!scene.bossDemo || numero > 1) {
    annoncerVague(scene, numero);
  }
  faireEntrerVague(scene);
}

function choisirCotesRats(hasard) {
  // Les côtés sont numérotés dans le sens horaire à partir du haut.
  const formation = Math.floor(hasard() * 4);
  const cote = Math.floor(hasard() * 4);
  if (formation === 0) return [0, 1, 2, 3];
  if (formation === 1) return [cote];
  if (formation === 2) return [cote, (cote + 1) % 4];
  return [cote, (cote + 2) % 4];
}

function prendrePlace(places, hasard) {
  // Retire la case tirée sans décaler toute la liste.
  const index = Math.floor(hasard() * places.length);
  const place = places[index];
  places[index] = places[places.length - 1];
  places.pop();
  return place;
}

function faireEntrerVague(scene, hasard = Math.random) {
  // Réserve des places hors champ à plusieurs distances du joueur.
  const camera = scene.cameras.main;
  const joueur = scene.joueur;
  const groupes = scene.vague.restants;
  const nombre = groupes.Rapide + groupes.Tireur + groupes.Standard;
  scene.prochainSpawnEnnemi = Infinity;

  const pas = 48;
  const decalage = 10;
  const marge = 96 + decalage;
  const largeur = Math.ceil((camera.width / camera.zoom / 2 + marge) / pas);
  const hauteur = Math.ceil((camera.height / camera.zoom / 2 + marge) / pas);
  // Conserve les directions de la vague si le boss interrompt le combat.
  if (!scene.vague.cotesRats) scene.vague.cotesRats = choisirCotesRats(hasard);
  const cotes = scene.vague.cotesRats;
  let places = [];
  const tireurs = [];
  const nombreTireurs = groupes.Tireur + groupes.Standard;
  let rang = 0;

  function ajouterRangee(cotesActifs) {
    // Attribue chaque coin à un seul côté pour éviter les superpositions.
    const bordX = largeur + rang;
    const bordY = hauteur + rang;
    for (let x = -bordX; x <= bordX; x++) {
      if (cotesActifs.includes(0)) places.push({ x, y: -bordY, cote: 0 });
      if (cotesActifs.includes(2)) places.push({ x, y: bordY, cote: 2 });
    }
    for (let y = -bordY + 1; y < bordY; y++) {
      if (cotesActifs.includes(1)) places.push({ x: bordX, y, cote: 1 });
      if (cotesActifs.includes(3)) places.push({ x: -bordX, y, cote: 3 });
    }
    rang++;
  }

  // Réserve les positions des tanks et snipers sur les quatre côtés comme avant.
  while (rang < 6 || places.length < nombre) ajouterRangee([0, 1, 2, 3]);
  for (let i = 0; i < nombreTireurs; i++) tireurs.push(prendrePlace(places, hasard));

  // Garde les côtés choisis et ajoute de la place pour les grandes vagues.
  places = places.filter(place => cotes.includes(place.cote));
  while (places.length < groupes.Rapide) ajouterRangee(cotes);
  for (let i = 0; i < nombre; i++) {
    const type = tirerEnnemiInfini(scene.vague);
    const place = type.nom === "Rapide" ? prendrePlace(places, hasard) : tireurs.pop();
    const x = joueur.x + place.x * pas + Math.round((2 * hasard() - 1) * decalage);
    const y = joueur.y + place.y * pas + Math.round((2 * hasard() - 1) * decalage);
    creerEnnemi(scene, type, x, y);
  }
}

function statsInfini(type, numero) {
  // Les bonus partent des valeurs de base pour éviter une hausse exponentielle.
  const vaguesFinies = numero - 1;
  const bonusPv = (type.nom === "Standard" ? 8 : 6) * vaguesFinies;
  const bonusDegats = 1.5 * vaguesFinies;
  return {
    pvMax: Math.round(type.pvMax * (100 + bonusPv) / 100),
    degats: Math.round(type.degats * (100 + bonusDegats) / 100),
  };
}

function ajouterEnnemiEnfer(scene) {
  // Conserve les apparitions progressives autour du joueur en Enfer.
  if (scene.ennemis.length >= 180) return;
  const type = tirerEnnemiEnfer(scene.tempsSurvie);
  for (let essai = 0; essai < 50; essai++) {
    const angle = Math.random() * 2 * Math.PI;
    const distance = 450 + Math.random() * 250;
    const x = scene.joueur.x + Math.cos(angle) * distance;
    const y = scene.joueur.y + Math.sin(angle) * distance;
    if (positionLibre(x, y, type.taille, scene.ennemis)) {
      creerEnnemi(scene, type, x, y);
      return;
    }
  }
}

function creerEnnemi(scene, type, x, y) {
  // Le dessin peut déborder sans agrandir la zone de collision.
  const ennemi = scene.add.rectangle(x, y, type.taille, type.taille).setVisible(false);
  ennemi.sprite = scene.add.image(x, y, type.image, 0).setScale(type.echelle);
  ennemi.dureeImage = type.dureeImage;
  ennemi.pose = scene.ennemis.length % 16;
  ennemi.once("destroy", () => {
    // Retire aussi le dessin si la partie se termine pendant une animation.
    ennemi.sprite.destroy();
  });
  ennemi.typeNom = type.nom;
  ennemi.vitesse = type.vitesse;
  if (scene.enfer) {
    ennemi.pvMax = type.pvEnfer + bonusPvEnfer(scene.tempsEnfer);
    ennemi.degats = type.degats;
  } else {
    scene.vague.restants[type.nom]--;
    const stats = statsInfini(type, scene.vague.numero);
    ennemi.pvMax = stats.pvMax;
    ennemi.degats = stats.degats;
  }
  ennemi.pv = ennemi.pvMax;
  ennemi.porteeTir = type.porteeTir || 0;
  ennemi.viseeRestante = 0;
  ennemi.prochainTir = 0;
  scene.ennemis.push(ennemi);
}

function animerEnnemis(ennemis, joueur) {
  // Les pattes et les chenilles suivent la distance parcourue entre deux images.
  for (const ennemi of ennemis) {
    const sprite = ennemi.sprite;
    if (!sprite || ennemi.estBoss) continue;
    const distance = Math.hypot(ennemi.x - sprite.x, ennemi.y - sprite.y);
    if (joueur.scene?.tempsFige && distance === 0) continue;
    const pixelsParPose = ennemi.vitesse * ennemi.dureeImage / 1000;
    if (pixelsParPose > 0) {
      ennemi.pose = (ennemi.pose + distance / pixelsParPose) % 16;
    }
    let image = Math.floor(ennemi.pose);
    const dx = joueur.x - ennemi.x;
    const dy = joueur.y - ennemi.y;
    sprite.flipX = ennemi.viseeRestante > 0 ? ennemi.cibleX < ennemi.x : dx < 0;
    if (ennemi.typeNom === "Rapide" && Math.abs(dy) > Math.abs(dx)) {
      // La première ligne montre le profil, la deuxième la face et la troisième le dos.
      image += dy > 0 ? 16 : 32;
      sprite.flipX = false;
    }
    sprite.setPosition(ennemi.x, ennemi.y);
    if (sprite.frame.name !== image) {
      sprite.setFrame(image);
    }
  }
}

function blesserDansRayon(scene, centre, rayon, degats) {
  // En partant de la fin, on peut retirer une cible éliminée sans sauter la suivante.
  for (let i = scene.ennemis.length - 1; i >= 0; i--) {
    const cible = scene.ennemis[i];
    const distance = Math.hypot(cible.x - centre.x, cible.y - centre.y);
    if (distance <= rayon) blesserEnnemi(cible, degats, scene);
  }
}

function blesserEnnemi(ennemi, degats, scene) {
  // Seul le coup qui élimine un ennemi encore en jeu dépose un cristal.
  const index = scene.ennemis.indexOf(ennemi);
  if (index === -1) return false;
  const bonus = scene.competences;
  if (scene.rage) degats *= 2;
  if (bonus?.Adrénaline && scene.joueur.pv <= scene.joueur.pvMax * 0.3) degats *= 2;
  if (bonus?.Chasseur && ennemi.typeNom === "Tireur") degats *= 2;
  ennemi.pv = Math.max(0, ennemi.pv - degats);
  if (ennemi.estBoss) {
    // Le boss ignore Exécution, les cristaux et le recul : sa défaite a sa propre séquence.
    if (ennemi.pv > 0) {
      encaisserCoupBoss(scene, ennemi, degats);
      return false;
    }
    scene.ennemis.splice(index, 1);
    scene.totalEliminations++;
    demarrerDefaiteBoss(scene, ennemi);
    return true;
  }
  if (bonus?.Exécution && ennemi.pv <= ennemi.pvMax * 0.1) ennemi.pv = 0;
  if (ennemi.pv > 0) return false;

  scene.ennemis.splice(index, 1);
  scene.totalEliminations++;
  if (scene.vague) {
    scene.vague.elimines++;
    if (scene.vague.elimines === scene.vague.total) {
      scene.prochainSpawnEnnemi = scene.tempsSurvie + 3000;
    }
  }
  if (scene.competences?.Vampire) {
    scene.eliminations++;
    if (scene.eliminations === 5) {
      scene.eliminations = 0;
      const joueur = scene.joueur;
      joueur.pv = Math.min(joueur.pvMax, joueur.pv + 3);
      dessinerBarreVie(scene.barreVie, joueur.pv, joueur.pvMax);
    }
  }
  // « Standard » est le nom du colosse dans typesEnnemis.
  deposerCristal(scene, ennemi.x, ennemi.y, ennemi.typeNom === "Standard");
  if (ennemi.sprite) {
    ennemi.sprite.setTint(0xffcd56);
  }
  scene.tweens.add({
    targets: ennemi.sprite || ennemi,
    angle: 45,
    scale: 0,
    alpha: 0,
    duration: 140,
    onComplete: () => {
      // Retire l’ennemi de l’affichage une fois l’éclat terminé.
      ennemi.destroy();
    },
  });
  return true;
}

function ecartMinimum(a, b, axe) {
  // Utilise la hauteur pour les contacts verticaux et la largeur pour les autres.
  if (axe === "y") return (a.displayHeight + b.displayHeight) / 2 + espace;
  return (a.displayWidth + b.displayWidth) / 2 + espace;
}

function deplacerCarre(carre, dx, dy, personnages, pousse = false) {
  // Avance par petits pas pour que même un dash en diagonale rencontre les obstacles.
  let etapes = 1;
  if (dx !== 0 && dy !== 0) {
    etapes = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 8);
  }
  for (let i = 0; i < etapes; i++) {
    deplacerSurAxe(carre, "x", "y", dx / etapes, personnages, pousse);
    deplacerSurAxe(carre, "y", "x", dy / etapes, personnages, pousse);
  }
}

function deplacerSurAxe(carre, axe, autreAxe, pas, personnages, pousse) {
  // Sur un seul axe, arrête un ennemi au contact ou dégage la place pour le joueur.
  if (pas === 0) return;
  const sens = Math.sign(pas);
  let position = carre[axe] + pas;
  for (const voisin of personnages) {
    if (voisin === carre) continue;
    // Un boss en plein saut passe au-dessus du joueur sans le bloquer.
    if (voisin.estBoss && !voisin.solide) continue;

    const ecart = ecartMinimum(carre, voisin, axe);
    // Une erreur d’arrondi au contact ne doit pas bloquer le glissement.
    if (Math.abs(carre[autreAxe] - voisin[autreAxe]) >= ecartMinimum(carre, voisin, autreAxe) - 0.000001) {
      continue;
    }

    // Multiplier par le sens ramène gauche et droite au même calcul. Une valeur positive indique un voisin devant nous.
    const devant = (voisin[axe] - carre[axe]) * sens;
    if (devant <= 0) continue;

    const placeLibre = devant - ecart;
    if (Math.abs(pas) <= placeLibre) continue;
    if (pousse && !voisin.estBoss) {
      // Si un autre ennemi est devant, il avance à son tour juste assez pour libérer la place.
      const manque = Math.abs(pas) - placeLibre;
      deplacerSurAxe(voisin, axe, autreAxe, sens * manque, personnages, true);
    } else if (sens > 0) {
      position = Math.min(position, voisin[axe] - ecart);
    } else {
      position = Math.max(position, voisin[axe] + ecart);
    }
  }
  carre[axe] = position;
}

function tirerProjectile(scene, ennemi) {
  // Garde la position annoncée pour que le joueur puisse esquiver.
  const dx = ennemi.cibleX - ennemi.x;
  const dy = ennemi.cibleY - ennemi.y;
  const distance = Math.hypot(dx, dy);
  if (distance === 0) return;

  let projectile;
  if (ennemi.typeNom === "Standard") {
    projectile = scene.add.image(ennemi.x, ennemi.y, "missile").setDepth(3);
    projectile.missile = true;
    projectile.cibleX = ennemi.cibleX;
    projectile.cibleY = ennemi.cibleY;
    projectile.vitesse = 240;
  } else {
    projectile = scene.add.image(ennemi.x, ennemi.y, "balleSniper").setScale(1.2).setDepth(3);
    const vitesse = 273;
    projectile.vx = (dx / distance) * vitesse;
    projectile.vy = (dy / distance) * vitesse;
  }
  projectile.setRotation(Math.atan2(dy, dx));
  projectile.degats = ennemi.degats || 12;
  projectile.distanceParcourue = 0;
  scene.projectiles.push(projectile);
}

function montrerImpact(dessin, x, y) {
  // La zone annoncée reste visible jusqu’à l’explosion.
  dessin.fillStyle(0xff8a18, 0.13);
  dessin.fillCircle(x, y, rayonExplosion);
  dessin.lineStyle(2, 0xffb52e, 0.9);
  dessin.strokeCircle(x, y, rayonExplosion);
}

function exploserMissile(scene, tir, rayon = rayonExplosion) {
  // L’animation couvre le diamètre du cercle annoncé, sans répéter les dégâts.
  const explosion = scene.add.sprite(tir.x, tir.y, "explosion-tank", 0);
  explosion.setDepth(3).setScale(2 * rayon / explosion.width);
  explosion.once("animationcomplete", () => {
    // Libère le dessin dès que la fumée disparaît.
    explosion.destroy();
  });
  explosion.play("explosion-tank");
}

function avancerMissile(scene, tir, delta) {
  // Accélère après le départ sans dépasser le point annoncé, même sur une image lente.
  const dx = tir.cibleX - tir.x;
  const dy = tir.cibleY - tir.y;
  const distance = Math.hypot(dx, dy);
  tir.vitesse = Math.min(780, tir.vitesse + 1800 * delta / 1000);
  const pas = tir.vitesse * delta / 1000;
  if (pas >= distance) {
    tir.setPosition(tir.cibleX, tir.cibleY);
    exploserMissile(scene, tir);
    return true;
  }
  tir.x += pas * dx / distance;
  tir.y += pas * dy / distance;
  const dessin = scene.telegraphes;
  montrerImpact(dessin, tir.cibleX, tir.cibleY);
  const longueur = tir.vitesse / 16;
  dessin.lineStyle(5, 0xff9023, 0.75);
  dessin.lineBetween(tir.x, tir.y, tir.x - longueur * dx / distance, tir.y - longueur * dy / distance);
  return false;
}

function dessinerVisee(dessin, ennemi, tank) {
  // La ligne pointe vers la position mémorisée, même si le joueur s’est déplacé depuis.
  if (!dessin) return;
  const { cibleX, cibleY } = ennemi;
  dessin.lineStyle(2, tank ? 0xffb52e : 0xff5555, 0.8);
  dessin.lineBetween(ennemi.x, ennemi.y, cibleX, cibleY);
  if (!tank) {
    dessin.strokeCircle(cibleX, cibleY, 10);
    return;
  }
  const charge = 1 - Math.max(0, ennemi.viseeRestante) / chargeTank;
  montrerImpact(dessin, cibleX, cibleY);
  dessin.fillStyle(0xffb52e, 0.25 + 0.55 * charge);
  dessin.fillCircle(ennemi.x, ennemi.y, 5 + 16 * charge);
  dessin.strokeCircle(cibleX, cibleY, rayonExplosion * charge);
}

function viserJoueur(scene, ennemi, joueur, distance, delta, temps = 0) {
  // Vrai signifie que le tireur reste sur place. Une visée commencée finit même si la cible sort de portée.
  const tank = ennemi.typeNom === "Standard";
  if (ennemi.viseeRestante > 0) {
    ennemi.viseeRestante -= delta;
    dessinerVisee(scene.telegraphes, ennemi, tank);
    if (ennemi.viseeRestante <= 0) tirerProjectile(scene, ennemi);
    return true;
  }
  if (distance > ennemi.porteeTir) return false;
  // En Normal, le tireur avance jusqu’à entrer dans le champ de la caméra.
  if (scene.vague) {
    const camera = scene.cameras.main;
    if (Math.abs(joueur.x - ennemi.x) >= camera.width / 2 || Math.abs(joueur.y - ennemi.y) >= camera.height / 2) return false;
  }
  if (temps >= ennemi.prochainTir) {
    ennemi.viseeRestante = tank ? chargeTank : 700;
    ennemi.cibleX = joueur.x;
    ennemi.cibleY = joueur.y;
    ennemi.prochainTir = temps + (tank ? 4200 : 2800);
  }
  return true;
}

function deplacerEnnemis(ennemis, joueur, delta, personnages, scene, temps) {
  // Chaque ennemi avance vers le joueur ou annonce son tir s’il est à distance.
  if (scene && scene.telegraphes) {
    scene.telegraphes.clear();
  }

  for (const ennemi of ennemis) {
    // Le boss gère lui-même ses déplacements et ignore gel, arrêt et recul.
    if (ennemi.estBoss || ennemi.gelFin > scene?.tempsSurvie) continue;
    const gele = ennemi.givreRestant > 0;
    if (gele) ennemi.givreRestant -= delta;
    if (ennemi.arretRestant > 0) {
      ennemi.arretRestant -= delta;
      continue;
    }
    if (ennemi.reculRestant > 0) {
      const duree = Math.min(delta, ennemi.reculRestant);
      ennemi.reculRestant -= duree;
      deplacerCarre(ennemi, (ennemi.reculX * duree) / 1000, (ennemi.reculY * duree) / 1000, personnages);
      continue;
    }

    const dx = joueur.x - ennemi.x;
    const dy = joueur.y - ennemi.y;
    const distance = Math.hypot(dx, dy);

    if (ennemi.porteeTir > 0 && scene?.projectiles && viserJoueur(scene, ennemi, joueur, distance, delta, temps)) continue;

    if (distance > 0) {
      let vitesse = ennemi.vitesse || 75;
      if (gele) vitesse /= 2;
      if (scene?.competences?.Chronos) vitesse /= 2;
      const pas = Math.min((vitesse * delta) / 1000, distance);
      deplacerCarre(ennemi, (dx / distance) * pas, (dy / distance) * pas, personnages);
    }
  }
}

function repousserJoueur(joueur, ennemis, delta, personnages) {
  // À l’arrêt, additionne les pressions opposées et limite le recul à 18 pixels par seconde.
  let x = 0;
  let y = 0;
  for (const ennemi of ennemis) {
    // Le déplacement forcé a déjà été traité dans deplacerEnnemis, et le boss ne repousse pas au contact.
    if (ennemi.estBoss || ennemi.gelFin > joueur.scene?.tempsSurvie || ennemi.reculRestant > 0 || ennemi.arretRestant > 0) continue;

    const dx = joueur.x - ennemi.x;
    const dy = joueur.y - ennemi.y;
    const margeX = Math.abs(dx) - ecartMinimum(joueur, ennemi, "x");
    const margeY = Math.abs(dy) - ecartMinimum(joueur, ennemi, "y");
    if (margeX <= 0.000001 && margeY <= 0.000001) {
      if (margeX >= margeY) {
        x += Math.sign(dx);
      } else {
        y += Math.sign(dy);
      }
    }
  }
  const longueur = Math.hypot(x, y);
  if (longueur > 0) {
    const recul = (18 * delta) / 1000;
    deplacerCarre(joueur, (x / longueur) * recul, (y / longueur) * recul, personnages);
  }
}

function infligerDegatsJoueur(joueur, degats, sourceX, sourceY, temps, scene) {
  // Applique les dégâts au joueur avec secousse d’écran, flash rouge et recul.
  if (scene.invincible) return;
  if (scene.competences?.Carapace) degats = Math.max(1, degats - 2);
  if (scene.competences?.Bastion) degats = Math.min(8, degats);
  joueur.pv = Math.max(0, joueur.pv - degats);
  if (joueur.pv === 0 && scene.competences?.["Seconde vie"] && !scene.secondeVieUtilisee) {
    joueur.pv = joueur.pvMax;
    scene.secondeVieUtilisee = true;
  }
  joueur.prochainDegat = temps + (scene.competences?.Réflexes ? 1000 : 500);

  if (typeof joueur.setTint === "function" && scene.time && scene.time.delayedCall) {
    joueur.setTint(0xff4444);
    scene.time.delayedCall(180, () => {
      // Retire la teinte seulement si le joueur existe encore à la fin du délai.
      if (joueur.active) {
        joueur.clearTint();
      }
    });
  }

  if (scene.cameras && scene.cameras.main) {
    if (typeof scene.cameras.main.shake === "function") {
      scene.cameras.main.shake(150, 0.012);
    }
    if (typeof scene.cameras.main.flash === "function") {
      scene.cameras.main.flash(150, 220, 40, 40);
    }
  }

  const dx = joueur.x - sourceX;
  const dy = joueur.y - sourceY;
  const distance = Math.hypot(dx, dy);
  if (distance > 0) {
    const recul = 16;
    joueur.x += (dx / distance) * recul;
    joueur.y += (dy / distance) * recul;
  }
}

function verifierContactEnnemis(joueur, ennemis, temps, scene) {
  // Inflige des dégâts au joueur si un ennemi est au contact, avec un court délai d’invulnérabilité.
  if (scene.tempsFige || typeof joueur.pv !== "number" || temps < joueur.prochainDegat) return false;

  for (const ennemi of ennemis) {
    // Le boss ne blesse pas au simple contact : seules ses attaques annoncées comptent.
    if (ennemi.estBoss || ennemi.gelFin > scene?.tempsSurvie) continue;
    const margeX = Math.abs(joueur.x - ennemi.x) - ecartMinimum(joueur, ennemi, "x");
    const margeY = Math.abs(joueur.y - ennemi.y) - ecartMinimum(joueur, ennemi, "y");
    if (margeX <= 1 && margeY <= 1) {
      infligerDegatsJoueur(joueur, ennemi.degats || 10, ennemi.x, ennemi.y, temps, scene);
      return true;
    }
  }
  return false;
}

function mettreAJourProjectiles(scene, delta, temps) {
  // Déplace les projectiles ennemis et vérifie s’ils touchent le joueur.
  if (scene.tempsFige || !scene.projectiles) return false;

  if (scene.competences?.Chronos) delta /= 2;
  let touche = false;
  for (let i = scene.projectiles.length - 1; i >= 0; i--) {
    const p = scene.projectiles[i];
    let impact;
    if (p.missile) {
      if (!avancerMissile(scene, p, delta)) continue;
      impact = Math.hypot(scene.joueur.x - p.x, scene.joueur.y - p.y) <= rayonExplosion;
    } else {
      const dx = (p.vx * delta) / 1000;
      const dy = (p.vy * delta) / 1000;
      p.x += dx;
      p.y += dy;
      p.distanceParcourue += Math.hypot(dx, dy);
      // La collision garde les dimensions d’origine de la balle malgré le zoom.
      const margeX = Math.abs(scene.joueur.x - p.x) - (scene.joueur.displayWidth + p.width) / 2 - espace;
      const margeY = Math.abs(scene.joueur.y - p.y) - (scene.joueur.displayHeight + p.height) / 2 - espace;
      impact = margeX <= 0 && margeY <= 0;
    }
    if (impact) {
      if (typeof scene.joueur.pv === "number" && temps >= scene.joueur.prochainDegat) {
        infligerDegatsJoueur(scene.joueur, p.degats, p.x, p.y, temps, scene);
        touche = true;
      }
    }
    if (impact || p.missile || p.distanceParcourue > (p.portee || 900)) {
      p.destroy();
      scene.projectiles.splice(i, 1);
    }
  }
  return touche;
}
