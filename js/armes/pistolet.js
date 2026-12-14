const pistolet = {
  id: "pistolet",
  nom: "Pistolet",
  delai: 300, // Millisecondes entre deux tirs.

  attaquer(scene, directionX, directionY) {
    // Tire une balle en ligne droite depuis le centre du joueur.
    lancerProjectile(scene, directionX, directionY, "balle");
  },
};
