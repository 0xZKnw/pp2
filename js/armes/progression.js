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

function proposerArme(etat, inventaire, hasard = Math.random) {
  // Tire d'abord si une arme est proposée : la chance vient du compteur de pitié de l'état.
  // Le compteur grimpe à chaque niveau sans arme choisie et retombe à zéro quand une arme est choisie.
  const chance = chanceArmePourcentage(etat);
  if (hasard() * 100 >= chance) return null;

  const rang = tirerRangArmeDisponible(etat, inventaire, hasard);
  if (rang === null) return null;
  // Le rang est déjà choisi. Chaque objet encore libre de ce rang a la même chance.
  const possibles = [];
  for (const arme of catalogueArmes) {
    if (arme.rang === rang && !inventaire.includes(arme)) {
      possibles.push(arme);
    }
  }
  return possibles[Math.floor(hasard() * possibles.length)];
}

function degatsMelee(scene, arme = epeeMetal) {
  // L’épée de départ bénéficie aussi de Tranchant ; les autres mêlées ajoutent seulement Puissance.
  if (arme === epeeMetal) return degatsLame(scene);
  return arme.degats + 3 * (scene.competences?.Puissance || 0);
}

function degatsBalle(scene, arme) {
  // Partage la valeur par balle entre le tir réel et les cartes.
  return arme.degats + 3 * (scene.competences.Puissance || 0);
}

function degatsArme(scene, arme) {
  // Choisit le calcul du jeu pour une explosion, une balle ou une frappe.
  if (arme.zone) return arme.degats;
  if (arme.balle) return degatsBalle(scene, arme);
  return degatsMelee(scene, arme);
}

function detailsArme(scene, arme, multiplicateur = 1) {
  // Le tirage montre les dégâts habituels, l’inventaire ajoute les bonus en cours.
  const degats = degatsArme(scene, arme) * multiplicateur;
  if (arme.zone) return degats + " dégâts par explosion dans un rayon de " + arme.zone + " px.";
  if (!arme.balle) return degats + " dégâts par coup.";
  const bonus = scene.competences;
  let nombre = 1;
  if (arme === mitraillette && bonus["Tir croisé"]) nombre += 2;
  if (arme === pistolet) {
    if (bonus["Double détente"]) nombre++;
    if (bonus["Tir arrière"]) nombre++;
    if (bonus.Rosace) nombre += 8;
  }
  const balles = nombre === 1 ? "1 balle" : nombre + " balles";
  return degats + " dégâts par balle · " + balles + " par tir";
}
