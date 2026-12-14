const epee = {
  id: "epee",
  nom: "Épée",
  delai: 650,

  attaquer(scene, directionX, directionY) {
    // Balaye 60 degrés de chaque côté de la direction visée.
    const angle = Math.atan2(directionY, directionX);
    const demiArc = Math.PI / 3;
    const lame = scene.add.image(scene.joueur.x, scene.joueur.y, "epee");
    // Le point de rotation est 14 pixels avant le manche, au centre du joueur.
    lame.setOrigin(-14 / lame.width, 0.5);
    lame.rotation = angle - demiArc;

    scene.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 260,
      onUpdate: (animation) => {
        // Calcule l’angle depuis le début du coup pour traverser 180° sans changer de sens.
        lame.rotation = angle - demiArc + 2 * demiArc * animation.getValue();
        lame.setPosition(scene.joueur.x, scene.joueur.y);
        if (scene.arme !== epee) {
          lame.setVisible(false);
        }
      },
      onComplete: () => {
        // Retire la lame à la fin du balayage.
        lame.destroy();
      },
    });
  },
};
