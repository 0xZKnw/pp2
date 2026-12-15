function creerMarche(scene) {
  // Crée les animations de marche, de course et d’arrêt. Chaque ligne des planches contient 16 images.
  const joueur = scene.joueur;
  const vues = ["bas", "bas-cote", "cote", "haut-cote", "haut"];
  for (let i = 0; i < vues.length; i++) {
    const premiere = i * 16;
    joueur.anims.create({
      key: "marche-" + vues[i],
      frames: joueur.anims.generateFrameNumbers("joueur-marche-sans-bras", { start: premiere, end: premiere + 15 }),
      duration: 640, // En millisecondes, pour deux pas.
      repeat: -1,
    });
    joueur.anims.create({
      key: "course-" + vues[i],
      frames: joueur.anims.generateFrameNumbers("joueur-course-sans-bras", { start: premiere, end: premiere + 15 }),
      duration: 480, // En millisecondes, pour deux foulées.
      repeat: -1,
    });
    // De côté, l’arrêt utilise déjà l’animation « attente ».
    if (vues[i] !== "cote") {
      joueur.anims.create({
        key: "arret-" + vues[i],
        // Sur la septième image, le personnage se tient droit.
        frames: joueur.anims.generateFrameNumbers("joueur-marche-sans-bras", { frames: [premiere + 6] }),
      });
    }
  }
  joueur.marcheX = 0;
  joueur.marcheY = 0;
  joueur.regardX = 0;
  joueur.regardY = 0;

  function apresDeplacement() {
    // Passe après l’arme, qui tourne le joueur vers la souris.
    if (!scene.estMort) {
      animerMarche(joueur);
    }
  }
  scene.events.on("postupdate", apresDeplacement);
  scene.events.once("shutdown", () => {
    // Évite de garder l’animation de la partie quittée.
    scene.events.off("postupdate", apresDeplacement);
  });
}

function choisirAnimation(x, y, action) {
  // Associe l’action et la direction du regard à un dessin. La gauche et la droite utilisent le même.
  if (y === 0) {
    return action === "arret" ? "attente" : action + "-cote";
  }
  const vertical = y < 0 ? "haut" : "bas";
  if (x === 0) {
    return action + "-" + vertical;
  }
  return action + "-" + vertical + "-cote";
}

function animerMarche(joueur) {
  // Joue l’animation du déplacement et garde la dernière direction verticale à l’arrêt.
  let action = "arret";
  if (joueur.marcheX !== 0 || joueur.marcheY !== 0) {
    action = joueur.court ? "course" : "marche";
    joueur.regardX = joueur.marcheX;
    joueur.regardY = joueur.marcheY;
  }
  const animation = choisirAnimation(joueur.regardX, joueur.regardY, action);
  if (animation !== "attente") {
    joueur.flipX = joueur.regardX < 0;
  }
  if (joueur.anims.getName() !== animation) {
    let image = 0;
    if (!animation.startsWith("arret-")) {
      // Reprend au même numéro d’image pour que le pas continue dans un virage.
      image = joueur.anims.currentFrame.index - 1;
    }
    joueur.play({ key: animation, startFrame: image });
  }
}
