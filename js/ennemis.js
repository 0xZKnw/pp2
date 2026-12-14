const tailleEnnemi = 20;
const espace = 2;

const typesEnnemis = [
  { nom: "Standard", couleur: 0xffffff, taille: 20, vitesse: 100, pvMax: 30, degats: 10 },
  { nom: "Rapide", couleur: 0xffcc33, taille: 16, vitesse: 150, pvMax: 15, degats: 6 },
  { nom: "Costaud", couleur: 0xe04f4f, taille: 26, vitesse: 70, pvMax: 70, degats: 18 },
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

// Cherche une place libre entre 280 et 480 pixels du joueur pour un des 3 types d’ennemis.
function ajouterEnnemi(scene) {
  if (scene.ennemis.length >= 20) {
    return;
  }

  const type = typesEnnemis[Math.floor(Math.random() * typesEnnemis.length)];
  for (let essai = 0; essai < 10; essai++) {
    const angle = Math.random() * 2 * Math.PI;
    const distance = 280 + Math.random() * 200;
    const x = scene.joueur.x + Math.cos(angle) * distance;
    const y = scene.joueur.y + Math.sin(angle) * distance;
    if (positionLibre(x, y, type.taille, scene.ennemis)) {
      const ennemi = scene.add.rectangle(x, y, type.taille, type.taille, type.couleur);
      ennemi.typeNom = type.nom;
      ennemi.vitesse = type.vitesse;
      ennemi.pvMax = type.pvMax;
      ennemi.pv = type.pvMax;
      ennemi.degats = type.degats;
      scene.ennemis.push(ennemi);
      return;
    }
  }
}

// Retire des PV à un ennemi et le supprime s’il n’en a plus.
function blesserEnnemi(ennemi, degats, ennemis) {
  ennemi.pv -= degats;
  if (ennemi.pv > 0) {
    return false;
  }

  const index = ennemis.indexOf(ennemi);
  if (index !== -1) {
    ennemis.splice(index, 1);
  }
  ennemi.destroy();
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

// Chaque ennemi avance vers le joueur selon sa vitesse propre, sans pousser les autres.
function deplacerEnnemis(ennemis, joueur, delta, personnages) {
  for (const ennemi of ennemis) {
    const dx = joueur.x - ennemi.x;
    const dy = joueur.y - ennemi.y;
    const distance = Math.hypot(dx, dy);
    if (distance > 0) {
      const vitesse = ennemi.vitesse || 100;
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

// Inflige des dégâts au joueur si un ennemi est au contact, avec un court délai d’invulnérabilité.
function verifierContactEnnemis(joueur, ennemis, temps, scene) {
  if (typeof joueur.pv !== "number" || temps < joueur.prochainDegat) {
    return false;
  }

  for (const ennemi of ennemis) {
    const margeX = Math.abs(joueur.x - ennemi.x) - ecartMinimum(joueur, ennemi, "x");
    const margeY = Math.abs(joueur.y - ennemi.y) - ecartMinimum(joueur, ennemi, "y");
    if (margeX <= 1 && margeY <= 1) {
      joueur.pv = Math.max(0, joueur.pv - (ennemi.degats || 10));
      joueur.prochainDegat = temps + 500;
      if (typeof joueur.setTint === "function" && scene.time && scene.time.delayedCall) {
        joueur.setTint(0xff5555);
        scene.time.delayedCall(120, () => {
          if (joueur.active) {
            joueur.clearTint();
          }
        });
      }
      return true;
    }
  }
  return false;
}
