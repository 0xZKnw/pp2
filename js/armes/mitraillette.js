const mitraillette = {
  id: "minigun",
  nom: "Mitraillette",
  delai: 100,

  attaquer(scene, directionX, directionY) {
    // Tire de petits projectiles à cadence rapide.
    lancerProjectile(scene, directionX, directionY, "balleRapide");
  },
};
