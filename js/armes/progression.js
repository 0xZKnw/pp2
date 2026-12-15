const epeeMetal = { id: "epee", nom: "Épée en métal", rang: 0, degats: 30 };

// Chaque objet a une rareté fixe et son propre délai en millisecondes.
const catalogueArmes = [
  epeeMetal,
  { id: "batte", nom: "Batte", rang: 0, degats: 22, delai: 550 },
  { id: "hache", nom: "Hache", rang: 0, degats: 36, delai: 900 },
  pistolet,
  { id: "marteau", nom: "Marteau", rang: 1, degats: 60, delai: 950 },
  { id: "givre", nom: "Lame de givre", rang: 2, degats: 50, delai: 650 },
  { id: "katana", nom: "Katana", rang: 3, degats: 45, delai: 400 },
  mitraillette,
  rpg,
  { id: "poings", nom: "Poings divins", rang: 4, degats: 85, delai: 500 },
  { id: "laser", nom: "Épée laser", rang: 5, degats: 100, delai: 320 },
];

// Les chances par rang vivent dans js/gacha.js (chancesRaretesArme), base commune des tirages.
const chancesArmes = chancesRaretesArme;

function proposerArme(etat, inventaire, hasard = Math.random) {
  // Tire d'abord si une arme est proposée : la chance vient du compteur de pitié de l'état.
  // Le compteur grimpe à chaque niveau sans arme choisie et retombe à zéro quand une arme est choisie.
  const chance = chanceArmePourcentage(etat);
  if (hasard() * 100 >= chance) {
    return null;
  }

  const rang = tirerRangArmeDisponible(etat, inventaire, hasard);
  if (rang === null) {
    return null;
  }
  const possibles = [];
  for (const arme of catalogueArmes) {
    if (arme.rang === rang && !inventaire.includes(arme)) {
      possibles.push(arme);
    }
  }
  if (possibles.length === 0) {
    return null;
  }
  return possibles[Math.floor(hasard() * possibles.length)];
}

function degatsMelee(scene, arme = epeeMetal) {
  // L’épée de départ suit les boosts de develop ; les autres mêlées ajoutent seulement Puissance.
  if (arme === epeeMetal) {
    return degatsLame(scene);
  }
  return arme.degats + 3 * (scene.competences?.Puissance || 0);
}

function detailsArme(scene, arme) {
  // Affiche les dégâts d’un coup ou d’un projectile dans les menus.
  if (arme.zone) {
    return arme.degats + " dégâts de zone";
  }
  if (arme.balle) {
    return (arme.degats + 3 * (scene.competences?.Puissance || 0)) + " dégâts par tir";
  }
  return degatsMelee(scene, arme) + " dégâts par coup";
}
