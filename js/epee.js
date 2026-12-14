const dureeCoup = 500;
const debutFrappe = 70;
const finFrappe = dureeCoup - debutFrappe;
const amplitude = Math.PI / 2;
const portee = 89;

function creerEpee(scene) {
  // Place le point de rotation sur la poignée du dessin, à 6,5 pixels du bord gauche.
  scene.trace = scene.add.graphics().setDepth(-2);
  scene.epee = scene.add.image(0, 0, "epee").setScale(2).setDepth(2);
  scene.epee.setOrigin(6.5 / scene.epee.width, 0.5);
  scene.visee = 0;
  scene.tempsCoup = 0;
  scene.sensCoup = 1;
  function apresDeplacement(temps, delta) {
    // Attend la fin des déplacements pour que la poignée suive le joueur pendant le dash.
    if (!scene.estMort) {
      animerEpee(scene, delta);
    }
  }
  scene.events.on("postupdate", apresDeplacement);
  scene.events.once("shutdown", () => {
    // Évite de cumuler les attaques quand on relance une partie.
    scene.events.off("postupdate", apresDeplacement);
  });
}

function angleDuCoup(temps) {
  // Le coup suivant repart du même angle, avec une vitesse nulle aux deux extrémités.
  return -amplitude * Math.cos(Math.PI * temps / dureeCoup);
}

function distancePoignee(angle) {
  // La main se rapproche du corps aux extrémités et avance au milieu du geste.
  return 15 + 11 * Math.cos(angle);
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
      const rayon = distancePoignee(a) + portee;
      const interieur = rayon - largeur * (1 - fraction);
      points.push({ x: Math.cos(a) * rayon, y: Math.sin(a) * rayon });
      points.unshift({ x: Math.cos(a) * interieur, y: Math.sin(a) * interieur });
    }
    trace.fillStyle(couleur, opacite);
    trace.fillPoints(points, true);
  }
}

function toucherEnnemis(scene, debut, fin) {
  // Vérifie tout le passage de la lame entre deux images, par intervalles de 5 degrés au plus.
  const lame = new Phaser.Geom.Line();
  const etapes = Math.max(1, Math.ceil(Math.abs(fin - debut) / (Math.PI / 36)));
  for (let i = scene.ennemis.length - 1; i >= 0; i--) {
    const ennemi = scene.ennemis[i];
    const zone = ennemi.getBounds();
    Phaser.Geom.Rectangle.Inflate(zone, 4, 4);
    for (let j = 0; j <= etapes; j++) {
      const angle = debut + (fin - debut) * j / etapes;
      const main = distancePoignee(angle - scene.visee);
      const x = scene.joueur.x + main * Math.cos(angle);
      const y = scene.joueur.y + main * Math.sin(angle);
      Phaser.Geom.Line.SetToAngle(lame, x, y, angle, portee);
      if (Phaser.Geom.Intersects.LineToRectangle(lame, zone)) {
        const elimine = blesserEnnemi(ennemi, 30, scene);
        if (!elimine && scene.joueur) {
          const dx = ennemi.x - scene.joueur.x;
          const dy = ennemi.y - scene.joueur.y;
          const distance = Math.hypot(dx, dy);
          if (distance > 0) {
            const recul = 28;
            const personnages = scene.ennemis.concat(scene.joueur);
            deplacerCarre(ennemi, (dx / distance) * recul, (dy / distance) * recul, personnages);
          }
        }
        break;
      }
    }
  }
}

function animerEpee(scene, delta) {
  // Vise depuis le centre de l’écran car la caméra reste centrée sur le joueur.
  const souris = scene.input.activePointer;
  const dx = souris.x - scene.scale.width / 2;
  const dy = souris.y - scene.scale.height / 2;
  if (Math.hypot(dx, dy) > 2) {
    scene.visee = Math.atan2(dy, dx);
  }
  const joueur = scene.joueur;
  joueur.flipX = Math.cos(scene.visee) < 0;
  // Une image lente peut contenir la fin d’un coup et le début du suivant.
  while (delta > 0) {
    const avant = scene.tempsCoup;
    const apres = Math.min(avant + delta, dureeCoup);
    if (avant < finFrappe && apres >= debutFrappe) {
      const debut = angleDuCoup(Math.max(avant, debutFrappe));
      const fin = angleDuCoup(Math.min(apres, finFrappe));
      toucherEnnemis(scene, scene.visee + scene.sensCoup * debut, scene.visee + scene.sensCoup * fin);
    }
    scene.tempsCoup = apres;
    if (apres < dureeCoup) {
      break;
    }
    delta -= dureeCoup - avant;
    scene.sensCoup *= -1;
    scene.tempsCoup = 0;
  }
  const angle = angleDuCoup(scene.tempsCoup);
  const rotation = scene.visee + scene.sensCoup * angle;
  const main = distancePoignee(angle);
  scene.epee.x = joueur.x + main * Math.cos(rotation);
  scene.epee.y = joueur.y + main * Math.sin(rotation);
  scene.epee.rotation = rotation;
  const derriere = Math.sin(rotation) < -0.5;
  scene.epee.setDepth(derriere ? -1 : 2);
  scene.trace.clear();

  // La traînée couvre les 140 dernières millisecondes et se dissipe au changement de sens.
  const precedent = angleDuCoup(Math.max(0, scene.tempsCoup - 140));
  if (scene.tempsCoup > 0) {
    scene.trace.alpha = Math.sin(Math.PI * scene.tempsCoup / dureeCoup);
    dessinerTrace(scene, angle, angle - precedent);
  }
}
