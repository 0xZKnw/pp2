const dureeCoup = 500;
const debutFrappe = 70;
const finFrappe = dureeCoup - debutFrappe;
const amplitude = Math.PI / 2;
const portee = 89;

function creerEpee(scene) {
  // Place le point de rotation sur la poignée du dessin, à 6,5 pixels du bord gauche.
  scene.joueur.arme = "epee";
  scene.trace = scene.add.graphics().setDepth(-2);
  scene.epee = scene.add.image(0, 0, "epee").setScale(2).setDepth(2);
  scene.epee.setOrigin(6.5 / scene.epee.width, 0.5);
  scene.eliminations = 0;
  scene.coupsOnde = 0;
  scene.tirsAllies = [];
  scene.fantomes = [];
  scene.angleFantomes = 0;
  scene.visee = 0;
  scene.tempsCoup = 0;
  scene.sensCoup = 1;
  function apresDeplacement(temps, delta) {
    // Attend la fin des déplacements pour que la poignée suive le joueur pendant le dash.
    if (scene.estMort) {
      return;
    }
    if (scene.joueur.arme === "epee") {
      animerEpee(scene, delta);
    } else {
      animerTir(scene, delta);
    }
  }
  scene.events.on("postupdate", apresDeplacement);
  scene.events.once("shutdown", () => {
    // Évite de cumuler les attaques quand on relance une partie.
    scene.events.off("postupdate", apresDeplacement);
  });
}

function angleDuCoup(temps, tourComplet) {
  // Un tour complet garde une vitesse constante pendant le coup.
  if (tourComplet) {
    return Math.PI * (2 * temps / dureeCoup - 1);
  }
  // Le coup suivant repart du même angle, avec une vitesse nulle aux deux extrémités.
  return -amplitude * Math.cos(Math.PI * temps / dureeCoup);
}

function distancePoignee(angle) {
  // La main se rapproche du corps aux extrémités et avance au milieu du geste.
  return 15 + 11 * Math.abs(Math.cos(angle));
}

function longueurLame(scene) {
  // Utilise la même portée pour le dessin et les collisions.
  return scene.competences?.["Grande lame"] ? portee * 1.3 : portee;
}

function dessinerTrace(scene, angle, longueur) {
  // Chaque bande suit la trajectoire de la pointe et s’affine vers l’arrière.
  const trace = scene.trace;
  trace.setPosition(scene.joueur.x, scene.joueur.y);
  trace.setRotation(scene.visee);
  for (const [largeur, couleur, opacite] of [
    [38, 0x228dd9, 0.22], [17, 0x50eaff, 0.55], [5, 0xfffce9, 0.95],
  ]) {
    const points = [];
    for (let i = 0; i <= 32; i++) {
      const fraction = i / 32;
      const a = scene.sensCoup * (angle - longueur * fraction);
      const rayon = distancePoignee(a) + longueurLame(scene);
      const interieur = rayon - largeur * (1 - fraction);
      points.push({ x: Math.cos(a) * rayon, y: Math.sin(a) * rayon });
      points.unshift({ x: Math.cos(a) * interieur, y: Math.sin(a) * interieur });
    }
    trace.fillStyle(couleur, opacite);
    trace.fillPoints(points, true);
  }
}

function toucherEnnemis(scene, debut, fin, fantome = false) {
  // Vérifie tout le passage de la lame entre deux images, par intervalles de 5 degrés au plus.
  const lame = new Phaser.Geom.Line();
  const etapes = Math.max(1, Math.ceil(Math.abs(fin - debut) / (Math.PI / 36)));
  function touche(cible) {
    // Compare la zone de la cible à chaque position de la lame.
    const zone = cible.getBounds();
    Phaser.Geom.Rectangle.Inflate(zone, 4, 4);
    for (let j = 0; j <= etapes; j++) {
      const angle = debut + (fin - debut) * j / etapes;
      const main = fantome ? 32 : distancePoignee(angle - scene.visee);
      const x = scene.joueur.x + main * Math.cos(angle);
      const y = scene.joueur.y + main * Math.sin(angle);
      Phaser.Geom.Line.SetToAngle(lame, x, y, angle, longueurLame(scene));
      if (Phaser.Geom.Intersects.LineToRectangle(lame, zone)) {
        return true;
      }
    }
    return false;
  }

  const degats = scene.competences?.Tranchant ? 45 : 30;
  for (let i = scene.ennemis.length - 1; i >= 0; i--) {
    const ennemi = scene.ennemis[i];
    if (touche(ennemi)) {
      const elimine = blesserEnnemi(ennemi, degats, scene);
      if (!elimine && scene.joueur) {
        const dx = ennemi.x - scene.joueur.x;
        const dy = ennemi.y - scene.joueur.y;
        const distance = Math.hypot(dx, dy);
        if (distance > 0) {
          const niveau = scene.competences?.Knockback || 0;
          const vitesseRecul = 240 + 120 * niveau;
          ennemi.reculX = (dx / distance) * vitesseRecul;
          ennemi.reculY = (dy / distance) * vitesseRecul;
          ennemi.reculRestant = 180;
        }
      }
    }
  }
  if (scene.competences?.["Contre-attaque"]) {
    for (let i = scene.projectiles.length - 1; i >= 0; i--) {
      const projectile = scene.projectiles[i];
      if (touche(projectile)) {
        renvoyerTir(scene, projectile);
        scene.projectiles.splice(i, 1);
      }
    }
  }
}

function animerEpee(scene, delta) {
  // Oriente la frappe vers l’ennemi le plus proche après les impacts des tirs précédents.
  const joueur = scene.joueur;
  if (scene.tirsAllies) {
    avancerTirs(scene, delta);
  }
  const direction = directionEnnemiProche(scene, joueur);
  const tourComplet = scene.competences?.Excalibur;
  if (direction !== undefined) {
    joueur.flipX = Math.cos(direction) < 0;
    // Excalibur garde un axe fixe pour terminer son tour même si la cible change.
    if (!tourComplet) {
      scene.visee = direction;
    }
  }
  if (scene.competences?.Agilité) {
    delta *= 1.2;
  }
  if (scene.competences?.["Lames fantômes"]) {
    tournerFantomes(scene, delta);
  }
  // Une image lente peut contenir la fin d’un coup et le début du suivant.
  const debutActif = tourComplet ? 0 : debutFrappe;
  const finActive = tourComplet ? dureeCoup : finFrappe;
  while (delta > 0) {
    const avant = scene.tempsCoup;
    const apres = Math.min(avant + delta, dureeCoup);
    if (avant < finActive && apres >= debutActif) {
      const debut = angleDuCoup(Math.max(avant, debutActif), tourComplet);
      const fin = angleDuCoup(Math.min(apres, finActive), tourComplet);
      toucherEnnemis(scene, scene.visee + scene.sensCoup * debut, scene.visee + scene.sensCoup * fin);
    }
    if (scene.competences?.["Onde de choc"] && avant < dureeCoup / 2 && apres >= dureeCoup / 2) {
      scene.coupsOnde++;
      if (scene.coupsOnde === 3) {
        scene.coupsOnde = 0;
        const directionOnde = directionEnnemiProche(scene, joueur);
        if (directionOnde !== undefined) {
          const vague = scene.add.arc(joueur.x, joueur.y, 36, -65, 65);
          vague.setStrokeStyle(6, 0x50eaff).setRotation(directionOnde);
          lancerTir(scene, vague, directionOnde, 36);
        }
      }
    }
    scene.tempsCoup = apres;
    if (apres < dureeCoup) {
      break;
    }
    delta -= dureeCoup - avant;
    scene.sensCoup *= -1;
    scene.tempsCoup = 0;
  }
  const angle = angleDuCoup(scene.tempsCoup, tourComplet);
  const rotation = scene.visee + scene.sensCoup * angle;
  const main = distancePoignee(angle);
  scene.epee.scaleX = 2 * longueurLame(scene) / portee;
  scene.epee.x = joueur.x + main * Math.cos(rotation);
  scene.epee.y = joueur.y + main * Math.sin(rotation);
  scene.epee.rotation = rotation;
  const derriere = Math.sin(rotation) < -0.5;
  scene.epee.setDepth(derriere ? -1 : 2);
  scene.trace.clear();

  // La traînée couvre les 140 dernières millisecondes et se dissipe au changement de sens.
  const precedent = angleDuCoup(Math.max(0, scene.tempsCoup - 140), tourComplet);
  if (scene.tempsCoup > 0) {
    scene.trace.alpha = Math.sin(Math.PI * scene.tempsCoup / dureeCoup);
    dessinerTrace(scene, angle, angle - precedent);
  }
}

function tournerFantomes(scene, delta) {
  // Les deux lames restent opposées et font un tour par seconde.
  const debut = scene.angleFantomes;
  const fin = debut + 2 * Math.PI * delta / 1000;
  for (let i = 0; i < 2; i++) {
    if (!scene.fantomes[i]) {
      const lame = scene.add.image(0, 0, "epee").setScale(2).setAlpha(0.65);
      lame.setOrigin(6.5 / lame.width, 0.5).setTint(0x80eaff);
      scene.fantomes.push(lame);
    }
    const lame = scene.fantomes[i];
    const angle = fin + i * Math.PI;
    lame.scaleX = 2 * longueurLame(scene) / portee;
    lame.setPosition(scene.joueur.x + 32 * Math.cos(angle), scene.joueur.y + 32 * Math.sin(angle));
    lame.setRotation(angle);
    toucherEnnemis(scene, debut + i * Math.PI, angle, true);
  }
  scene.angleFantomes = fin % (2 * Math.PI);
}

function directionEnnemiProche(scene, origine) {
  // Cherche depuis le joueur ou le projectile et garde la première cible en cas d’égalité.
  let distance = Infinity;
  let direction;
  for (const ennemi of scene.ennemis) {
    const dx = ennemi.x - origine.x;
    const dy = ennemi.y - origine.y;
    const ecart = Math.hypot(dx, dy);
    if (ecart < distance) {
      distance = ecart;
      direction = Math.atan2(dy, dx);
    }
  }
  return direction;
}

function renvoyerTir(scene, tir) {
  // Réoriente le projectile vers la cible la plus proche ou le supprime sans cible.
  const direction = directionEnnemiProche(scene, tir);
  if (direction === undefined) {
    tir.destroy();
    return;
  }
  tir.setRotation(direction);
  if (tir.texture?.key === "balleSniper") {
    tir.setTexture("balle").setScale(1);
  }
  lancerTir(scene, tir, direction, 5);
}

function lancerTir(scene, tir, direction, rayon) {
  // Les tirs alliés restent séparés des projectiles qui blessent le joueur.
  tir.direction = direction;
  tir.rayon = rayon;
  tir.restant = 600;
  scene.tirsAllies.push(tir);
}

function avancerTirs(scene, delta) {
  // Vérifie tout le trajet pour éviter de traverser une cible entre deux images.
  for (let i = scene.tirsAllies.length - 1; i >= 0; i--) {
    const tir = scene.tirsAllies[i];
    const pas = Math.min(tir.restant, delta * 0.5);
    const trajet = new Phaser.Geom.Line();
    Phaser.Geom.Line.SetToAngle(trajet, tir.x, tir.y, tir.direction, pas);
    tir.setPosition(trajet.x2, trajet.y2);
    tir.restant -= pas;
    for (let j = scene.ennemis.length - 1; j >= 0; j--) {
      const ennemi = scene.ennemis[j];
      const zone = ennemi.getBounds();
      Phaser.Geom.Rectangle.Inflate(zone, tir.rayon, tir.rayon);
      if (Phaser.Geom.Intersects.LineToRectangle(trajet, zone)) {
        const degatsEpee = scene.competences.Tranchant ? 45 : 30;
        if (tir.missile) {
          // Un missile renvoyé ne touche que les ennemis autour de l’impact.
          tir.setPosition(ennemi.x, ennemi.y);
          exploserMissile(scene, tir);
          for (let k = scene.ennemis.length - 1; k >= 0; k--) {
            const cible = scene.ennemis[k];
            if (Math.hypot(cible.x - tir.x, cible.y - tir.y) <= rayonExplosion) {
              blesserEnnemi(cible, tir.degats, scene);
            }
          }
        } else {
          blesserEnnemi(ennemi, tir.degats ?? degatsEpee, scene);
        }
        tir.restant = 0;
        break;
      }
    }
    if (tir.restant <= 0) {
      tir.destroy();
      scene.tirsAllies.splice(i, 1);
    }
  }
}
