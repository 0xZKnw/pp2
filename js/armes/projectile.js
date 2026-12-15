function preparerArmes(scene) {
  // Repart avec l’épée seule à chaque nouvelle partie.
  creerSpritesTir(scene);
  scene.armesPossedees = [];
  scene.armesActives = [];
  scene.inventaireArmes = scene.add.container(0, 0).setScrollFactor(0).setDepth(10);

  scene.obtenirArme = (arme) => {
    // Ajoute une seule fois l’icône et le délai indépendant de chaque objet.
    if (scene.armesPossedees.includes(arme)) {
      return;
    }
    const texture = arme.balle ? arme.id : textureMelee(scene, arme);
    // Décale les anciennes icônes d’une demi-case pour garder la barre centrée.
    for (const element of scene.inventaireArmes.list) {
      element.x -= 16;
    }
    const x = scene.armesPossedees.length * 16;
    const couleur = parseInt(raretes[arme.rang].couleur.slice(1), 16);
    const fond = scene.add.rectangle(x, 0, 29, 26, 0x211d51).setStrokeStyle(2, couleur);
    const icone = scene.add.image(x, 0, texture);
    icone.setScale(24 / icone.width);
    scene.inventaireArmes.add([fond, icone]);
    scene.armesPossedees.push(arme);

    // L’épée de départ conserve son animation et ses compétences dans epee.js.
    if (arme !== epeeMetal) {
      const image = scene.add.image(0, 0, texture).setDepth(2).setVisible(false);
      image.setOrigin(0.13, 0.5);
      scene.armesActives.push({ arme, image, attente: 0 });
    }
  };
  scene.obtenirArme(epeeMetal);
}

function animerArmes(scene, delta) {
  // Les objets supplémentaires visent ensemble, mais chacun garde sa cadence.
  if (scene.armesActives.length === 0) {
    return;
  }
  const angle = directionEnnemiProche(scene, scene.joueur);
  for (const objet of scene.armesActives) {
    objet.attente -= delta;
    const arme = objet.arme;
    if (objet.attente <= 0 && angle !== undefined) {
      objet.attente = arme.delai;
      objet.direction = angle;
      if (arme.balle) {
        const tir = scene.add.image(scene.joueur.x, scene.joueur.y, arme.balle);
        tir.setRotation(angle);
        tir.degats = arme.degats;
        tir.roquette = arme === rpg;
        lancerTir(scene, tir, angle, arme.rayon);
      }
    }
    const temps = arme.delai - objet.attente;
    if (arme.balle) {
      // Montre brièvement l’objet à chaque tir pour laisser le personnage visible.
      objet.image.setVisible(temps < 90);
      if (temps < 90) {
        objet.image.setPosition(scene.joueur.x, scene.joueur.y);
        objet.image.setRotation(objet.direction).setFlipY(Math.cos(objet.direction) < 0);
      }
    } else {
      animerFrappe(scene, objet, temps, delta);
    }
  }
}

function animerFrappe(scene, objet, temps, delta) {
  // Balaie un arc en 240 ms et applique ses dégâts une seule fois à mi-course.
  objet.image.setVisible(temps < 240);
  if (temps >= 120 && temps - delta < 120 && objet.direction !== undefined) {
    toucherEnnemis(scene, objet.direction - 0.9, objet.direction + 0.9, false, objet.arme);
  }
  if (temps < 240) {
    const angle = objet.direction + 1.8 * (temps / 240 - 0.5);
    const main = distancePoignee(angle - scene.visee);
    objet.image.scaleX = longueurLame(scene) / (objet.image.width - 6.5);
    objet.image.scaleY = 2;
    objet.image.setRotation(angle);
    objet.image.setPosition(scene.joueur.x + main * Math.cos(angle), scene.joueur.y + main * Math.sin(angle));
  }
}
