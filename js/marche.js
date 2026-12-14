function creerMarche(scene) {
  // Crée une animation par ligne de la planche. Chaque ligne contient 16 images.
  const joueur = scene.joueur;
  const vues = ["bas", "bas-cote", "cote", "haut-cote", "haut"];
  for (let i = 0; i < vues.length; i++) {
    const premiere = i * 16;
    joueur.anims.create({
      key: "marche-" + vues[i],
      frames: joueur.anims.generateFrameNumbers("joueur-marche", { start: premiere, end: premiere + 15 }),
      duration: 640, // En millisecondes, pour deux pas.
      repeat: -1,
    });
  }
  joueur.marcheX = 0;
  joueur.marcheY = 0;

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

function choisirAnimation(x, y) {
  // Associe une direction à un dessin. La gauche et la droite utilisent le même.
  if (x === 0 && y === 0) {
    return "attente";
  }
  if (y === 0) {
    return "marche-cote";
  }
  const vertical = y < 0 ? "haut" : "bas";
  if (x === 0) {
    return "marche-" + vertical;
  }
  return "marche-" + vertical + "-cote";
}

function animerMarche(joueur) {
  // Joue l’animation du déplacement et retourne le dessin vers la gauche si besoin.
  const animation = choisirAnimation(joueur.marcheX, joueur.marcheY);
  if (animation !== "attente") {
    joueur.flipX = joueur.marcheX < 0;
  }
  if (joueur.anims.getName() !== animation) {
    // Reprend au même numéro d’image pour que le pas continue dans un virage.
    const image = joueur.anims.currentFrame.index - 1;
    joueur.play({ key: animation, startFrame: image });
  }
}
