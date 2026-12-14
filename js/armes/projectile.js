function lancerProjectile(scene, directionX, directionY, image) {
  // Déplace le projectile en ligne droite, même si le joueur change de direction.
  const joueur = scene.joueur;
  const balle = scene.add.image(joueur.x, joueur.y, image);
  balle.rotation = Math.atan2(directionY, directionX);
  balle.setDepth(-1);
  const portee = Math.hypot(scene.scale.width, scene.scale.height);
  const vitesse = 600;

  scene.tweens.add({
    targets: balle,
    x: joueur.x + directionX * portee,
    y: joueur.y + directionY * portee,
    duration: (portee / vitesse) * 1000,
    onComplete: () => {
      // Retire la balle après un trajet de la longueur de la diagonale du terrain.
      balle.destroy();
    },
  });
}
