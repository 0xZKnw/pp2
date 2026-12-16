const mitraillette = {
  famille: "pistolet", suites: [], effet: "Tirs rapides et accès aux capacités de mitraillette.",
  id: "minigun", // Identifiant utilisé par les cartes, même si le nom affiché change.
  nom: "Mitraillette",
  compatibilites: ["pistolet", "minigun"],
  rang: 4,
  delai: 100, // Millisecondes entre deux tirs.
  degats: 14,
  balle: "balleRapide",
  rayon: 2, // Marge en pixels autour de la cible lors du test de contact.
};
