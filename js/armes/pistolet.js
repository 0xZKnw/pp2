const pistolet = {
  famille: "pistolet", suites: ["mp5", "magnum", "carabine"], effet: "Tir précis à distance.",
  id: "pistolet",
  nom: "Pistolet",
  rang: 0, // Index dans raretes, où le rang 0 correspond à Commune.
  delai: 375, // Millisecondes entre deux tirs.
  degats: 30,
  balle: "balle", // Nom du fichier PNG sans son extension.
  rayon: 3,
};

function pistoletSeul(scene) {
  // Vrai quand le joueur a choisi le pistolet au départ et n’a encore ni épée ni batte.
  return !scene.lameEquipee && Boolean(scene.emplacements?.pistolet);
}
