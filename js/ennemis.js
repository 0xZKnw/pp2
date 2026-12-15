const tailleEnnemi = 20;
const espace = 2;

const typesEnnemis = [
  { nom: "Standard", couleur: 0xffffff, taille: 20, vitesse: 55, pvMax: 200, degats: 10 },
  { nom: "Rapide", couleur: 0xffcc33, taille: 16, vitesse: 115, pvMax: 15, degats: 6 },
  { nom: "Tireur", couleur: 0xe04f4f, taille: 22, vitesse: 60, pvMax: 50, degats: 12, porteeTir: 320 },
];

// Vérifie avec Phaser que le nouveau carré laisse une marge autour de chaque voisin.
function positionLibre(x, y, taille, ennemis) {
  const rayon = taille / 2 + espace;
  const zone = new Phaser.Geom.Rectangle(x - rayon, y - rayon, rayon * 2, rayon * 2);
  for (const ennemi of ennemis) {
    if (Phaser.Geom.Intersects.RectangleToRectangle(zone, ennemi.getBounds())) {
      return false;
    }
  }
  return true;
}

function pvEnfer(temps) {
  // Les ennemis gagnent 10 PV par tranche de 30 secondes jouées.
  return 20 + 10 * Math.floor(temps / 30000);
}

function avancerEnfer(scene, delta) {
  // Conserve les dégâts déjà reçus quand la horde passe au palier suivant.
  const avant = pvEnfer(scene.tempsEnfer);
  scene.tempsEnfer += delta;
  const gain = pvEnfer(scene.tempsEnfer) - avant;
  if (gain > 0) {
    for (const ennemi of scene.ennemis) {
      ennemi.pvMax += gain;
      ennemi.pv += gain;
    }
  }
  while (scene.tempsEnfer >= scene.prochainSpawnEnnemi) {
    for (let i = 0; i < 10 && scene.ennemis.length < 180; i++) {
      ajouterEnnemi(scene);
    }
    scene.prochainSpawnEnnemi += 1000;
  }
}

function ajouterEnnemi(scene) {
  // Cherche une place libre entre 450 et 700 pixels du joueur.
  if (scene.ennemis.length >= (scene.enfer ? 180 : 20)) {
    return;
  }

  const type = typesEnnemis[Math.floor(Math.random() * typesEnnemis.length)];
  const essais = scene.enfer ? 50 : 10;
  for (let essai = 0; essai < essais; essai++) {
    const angle = Math.random() * 2 * Math.PI;
    const distance = 450 + Math.random() * 250;
    const x = scene.joueur.x + Math.cos(angle) * distance;
    const y = scene.joueur.y + Math.sin(angle) * distance;
    if (positionLibre(x, y, type.taille, scene.ennemis)) {
      const ennemi = scene.add.rectangle(x, y, type.taille, type.taille, type.couleur);
      ennemi.typeNom = type.nom;
      ennemi.vitesse = type.vitesse;
      ennemi.pvMax = scene.enfer ? pvEnfer(scene.tempsEnfer) : type.pvMax;
      ennemi.pv = ennemi.pvMax;
      ennemi.degats = type.degats;
      ennemi.porteeTir = type.porteeTir || 0;
      ennemi.viseeRestante = 0;
      ennemi.prochainTir = 0;
      scene.ennemis.push(ennemi);
      return;
    }
  }
}

function blesserEnnemi(ennemi, degats, scene) {
  // Seul le coup qui élimine un ennemi encore en jeu dépose un cristal.
  const index = scene.ennemis.indexOf(ennemi);
  if (index === -1) {
    return false;
  }
  const bonus = scene.competences;
  if (bonus?.Adrénaline && scene.joueur.pv <= scene.joueur.pvMax * 0.3) degats *= 2;
  if (bonus?.Chasseur && ennemi.typeNom === "Tireur") degats *= 2;
  ennemi.pv = Math.max(0, ennemi.pv - degats);
  if (bonus?.Exécution && ennemi.pv <= ennemi.pvMax * 0.1) ennemi.pv = 0;
  if (ennemi.pv > 0) {
    return false;
  }

  scene.ennemis.splice(index, 1);
  scene.totalEliminations++;
  if (scene.competences?.Vampire) {
    scene.eliminations++;
    if (scene.eliminations === 5) {
      scene.eliminations = 0;
      const joueur = scene.joueur;
      joueur.pv = Math.min(joueur.pvMax, joueur.pv + 3);
      dessinerBarreVie(scene.barreVie, joueur.pv, joueur.pvMax);
    }
  }
  deposerCristal(scene, ennemi.x, ennemi.y);
  ennemi.setFillStyle(0xffcd56);
  scene.tweens.add({
    targets: ennemi,
    angle: 45,
    scale: 0,
    alpha: 0,
    duration: 140,
    onComplete: () => {
      // Retire le carré de l’affichage une fois l’éclat terminé.
      ennemi.destroy();
    },
  });
  return true;
}

// Utilise la hauteur pour les contacts verticaux et la largeur pour les autres.
function ecartMinimum(a, b, axe) {
  if (axe === "y") {
    return (a.displayHeight + b.displayHeight) / 2 + espace;
  }
  return (a.displayWidth + b.displayWidth) / 2 + espace;
}

// Avance par petits pas pour que même un dash en diagonale rencontre les obstacles.
function deplacerCarre(carre, dx, dy, personnages, pousse = false) {
  let etapes = 1;
  if (dx !== 0 && dy !== 0) {
    etapes = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 8);
  }
  for (let i = 0; i < etapes; i++) {
    deplacerSurAxe(carre, "x", "y", dx / etapes, personnages, pousse);
    deplacerSurAxe(carre, "y", "x", dy / etapes, personnages, pousse);
  }
}

// Sur un seul axe, arrête un ennemi au contact ou dégage la place pour le joueur.
function deplacerSurAxe(carre, axe, autreAxe, pas, personnages, pousse) {
  if (pas === 0) {
    return;
  }
  const sens = Math.sign(pas);
  let position = carre[axe] + pas;
  for (const voisin of personnages) {
    if (voisin === carre) {
      continue;
    }

    const ecart = ecartMinimum(carre, voisin, axe);
    // Une erreur d’arrondi au contact ne doit pas bloquer le glissement.
    if (Math.abs(carre[autreAxe] - voisin[autreAxe]) >= ecartMinimum(carre, voisin, autreAxe) - 0.000001) {
      continue;
    }

    const devant = (voisin[axe] - carre[axe]) * sens;
    if (devant <= 0) {
      continue;
    }

    const placeLibre = devant - ecart;
    if (Math.abs(pas) <= placeLibre) {
      continue;
    }
    if (pousse) {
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

// Tire un projectile rouge depuis un ennemi vers la position mémorisée.
function tirerProjectile(scene, ennemi) {
  const dx = ennemi.cibleX - ennemi.x;
  const dy = ennemi.cibleY - ennemi.y;
  const distance = Math.hypot(dx, dy);
  if (distance === 0) {
    return;
  }

  const projectile = scene.add.rectangle(ennemi.x, ennemi.y, 10, 10, 0xff7755);
  projectile.vx = (dx / distance) * 260;
  projectile.vy = (dy / distance) * 260;
  projectile.degats = ennemi.degats || 12;
  projectile.distanceParcourue = 0;
  scene.projectiles.push(projectile);
}

// Chaque ennemi avance vers le joueur ou télégraphe son tir s’il est à distance.
function deplacerEnnemis(ennemis, joueur, delta, personnages, scene, temps) {
  if (scene && scene.telegraphes) {
    scene.telegraphes.clear();
  }

  for (const ennemi of ennemis) {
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

    if (ennemi.typeNom === "Tireur" && scene && scene.projectiles) {
      if (ennemi.viseeRestante > 0) {
        ennemi.viseeRestante -= delta;
        if (scene.telegraphes) {
          scene.telegraphes.lineStyle(2, 0xff5555, 0.8);
          scene.telegraphes.lineBetween(ennemi.x, ennemi.y, ennemi.cibleX, ennemi.cibleY);
          scene.telegraphes.strokeCircle(ennemi.cibleX, ennemi.cibleY, 10);
        }
        if (ennemi.viseeRestante <= 0) {
          tirerProjectile(scene, ennemi);
        }
        continue;
      }

      if (distance <= ennemi.porteeTir) {
        if ((temps || 0) >= ennemi.prochainTir) {
          ennemi.viseeRestante = 700;
          ennemi.cibleX = joueur.x;
          ennemi.cibleY = joueur.y;
          ennemi.prochainTir = (temps || 0) + 2800;
        }
        continue;
      }
    }

    if (distance > 0) {
      let vitesse = ennemi.vitesse || 75;
      if (gele) vitesse /= 2;
      if (scene?.competences?.Chronos) vitesse /= 2;
      const pas = Math.min((vitesse * delta) / 1000, distance);
      deplacerCarre(ennemi, (dx / distance) * pas, (dy / distance) * pas, personnages);
    }
  }
}

// À l’arrêt, additionne les pressions opposées et limite le recul à 18 pixels par seconde.
function repousserJoueur(joueur, ennemis, delta, personnages) {
  let x = 0;
  let y = 0;
  for (const ennemi of ennemis) {
    // Le déplacement forcé a déjà été traité dans deplacerEnnemis.
    if (ennemi.reculRestant > 0 || ennemi.arretRestant > 0) continue;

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

// Applique les dégâts au joueur avec secousse d’écran, flash rouge et recul.
function infligerDegatsJoueur(joueur, degats, sourceX, sourceY, temps, scene) {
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

// Inflige des dégâts au joueur si un ennemi est au contact, avec un court délai d’invulnérabilité.
function verifierContactEnnemis(joueur, ennemis, temps, scene) {
  if (typeof joueur.pv !== "number" || temps < joueur.prochainDegat) {
    return false;
  }

  for (const ennemi of ennemis) {
    const margeX = Math.abs(joueur.x - ennemi.x) - ecartMinimum(joueur, ennemi, "x");
    const margeY = Math.abs(joueur.y - ennemi.y) - ecartMinimum(joueur, ennemi, "y");
    if (margeX <= 1 && margeY <= 1) {
      infligerDegatsJoueur(joueur, ennemi.degats || 10, ennemi.x, ennemi.y, temps, scene);
      return true;
    }
  }
  return false;
}

// Déplace les projectiles ennemis et vérifie s’ils touchent le joueur.
function mettreAJourProjectiles(scene, delta, temps) {
  if (!scene.projectiles) {
    return false;
  }

  if (scene.competences?.Chronos) delta /= 2;
  let touche = false;
  for (let i = scene.projectiles.length - 1; i >= 0; i--) {
    const p = scene.projectiles[i];
    const dx = (p.vx * delta) / 1000;
    const dy = (p.vy * delta) / 1000;
    p.x += dx;
    p.y += dy;
    p.distanceParcourue += Math.hypot(dx, dy);

    const margeX = Math.abs(scene.joueur.x - p.x) - ecartMinimum(scene.joueur, p, "x");
    const margeY = Math.abs(scene.joueur.y - p.y) - ecartMinimum(scene.joueur, p, "y");
    if (margeX <= 0 && margeY <= 0) {
      if (typeof scene.joueur.pv === "number" && temps >= scene.joueur.prochainDegat) {
        infligerDegatsJoueur(scene.joueur, p.degats, p.x, p.y, temps, scene);
        touche = true;
      }
      p.destroy();
      scene.projectiles.splice(i, 1);
    } else if (p.distanceParcourue > 900) {
      p.destroy();
      scene.projectiles.splice(i, 1);
    }
  }
  return touche;
}
