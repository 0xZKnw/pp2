function creerMarche(scene) {
  // Crée les animations de marche, de course, de dash et d’arrêt. Chaque ligne des planches contient 16 images.
  const joueur = scene.joueur;
  const vues = ["bas", "bas-cote", "cote", "haut-cote", "haut"];
  for (let i = 0; i < vues.length; i++) {
    const premiere = i * 16;
    // Les trois planches ont la même disposition. La marche lit les 16 images plus lentement.
    for (const action of ["marche", "course", "dash"]) {
      const planche = "joueur-" + action + "-sans-bras";
      joueur.anims.create({
        key: action + "-" + vues[i],
        frames: joueur.anims.generateFrameNumbers(planche, { start: premiere, end: premiere + 15 }),
        duration: action === "marche" ? 640 : 480,
        repeat: -1,
      });
    }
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
}

function choisirAnimation(x, y, action) {
  // Associe l’action et la direction du regard à un dessin. La gauche et la droite utilisent le même.
  if (y === 0) return action === "arret" ? "attente" : action + "-cote";
  const vertical = y < 0 ? "haut" : "bas";
  if (x === 0) return action + "-" + vertical;
  return action + "-" + vertical + "-cote";
}

function animerMarche(joueur) {
  // Joue l’animation du déplacement et garde la dernière direction verticale à l’arrêt.
  let action = "arret";
  if (joueur.marcheX !== 0 || joueur.marcheY !== 0) {
    action = joueur.court ? "course" : "marche";
    if (joueur.enDash) action = "dash";
    joueur.regardX = joueur.marcheX;
    joueur.regardY = joueur.marcheY;
  }
  const animation = choisirAnimation(joueur.regardX, joueur.regardY, action);
  if (animation !== "attente") joueur.flipX = joueur.regardX < 0;
  if (joueur.anims.getName() === animation) return;

  // Continuer le même pas dans un virage. Les poses d’arrêt n’ont qu’une seule image.
  const image = animation.startsWith("arret-") ? 0 : joueur.anims.currentFrame.index - 1;
  joueur.play({ key: animation, startFrame: image });
}
