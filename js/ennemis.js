const tailleEnnemi = 20;
const espace = 2;

function positionLibre(x, y, ennemis) {
  // Vérifie avec Phaser que le nouveau carré laisse une marge autour de chaque voisin.
  const rayon = tailleEnnemi / 2 + espace;
  const zone = new Phaser.Geom.Rectangle(x - rayon, y - rayon, rayon * 2, rayon * 2);
  for (const ennemi of ennemis) {
    if (Phaser.Geom.Intersects.RectangleToRectangle(zone, ennemi.getBounds())) {
      return false;
    }
  }
  return true;
}

function ajouterEnnemi(scene) {
  // Cherche une place libre entre 220 et 380 pixels du joueur.
  if (scene.ennemis.length >= 20) {
    return;
  }

  for (let essai = 0; essai < 10; essai++) {
    const angle = Math.random() * 2 * Math.PI;
    const distance = 220 + Math.random() * 160;
    const x = scene.joueur.x + Math.cos(angle) * distance;
    const y = scene.joueur.y + Math.sin(angle) * distance;
    if (positionLibre(x, y, scene.ennemis)) {
      const ennemi = scene.add.rectangle(x, y, tailleEnnemi, tailleEnnemi, 0xffffff);
      scene.ennemis.push(ennemi);
      return;
    }
  }
}

function ecartMinimum(a, b, axe) {
  // Utilise la hauteur pour les contacts verticaux et la largeur pour les autres.
  if (axe === "y") {
    return (a.displayHeight + b.displayHeight) / 2 + espace;
  }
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

function deplacerEnnemis(ennemis, joueur, delta, personnages) {
  // Chaque ennemi avance vers le joueur à 100 pixels par seconde, sans pousser les autres.
  for (const ennemi of ennemis) {
    const dx = joueur.x - ennemi.x;
    const dy = joueur.y - ennemi.y;
    const distance = Math.hypot(dx, dy);
    if (distance > 0) {
      const pas = Math.min(100 * delta / 1000, distance);
      deplacerCarre(ennemi, dx / distance * pas, dy / distance * pas, personnages);
    }
  }
}

function repousserJoueur(joueur, ennemis, delta, personnages) {
  // À l’arrêt, additionne les pressions opposées et limite le recul à 18 pixels par seconde.
  let x = 0;
  let y = 0;
  for (const ennemi of ennemis) {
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
    const recul = 18 * delta / 1000;
    deplacerCarre(joueur, x / longueur * recul, y / longueur * recul, personnages);
  }
}
