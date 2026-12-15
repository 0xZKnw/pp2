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

// Une chance sur 1 000 pour le mythique, même quand les autres rangs sont déjà acquis.
const chancesArmes = [500, 280, 140, 60, 19, 1];

function tirerRangArme(hasard = Math.random) {
  // Répartit les 1 000 résultats possibles entre les six raretés.
  let tirage = Math.floor(hasard() * 1000);
  for (let rang = 0; rang < chancesArmes.length; rang++) {
    if (tirage < chancesArmes[rang]) {
      return rang;
    }
    tirage -= chancesArmes[rang];
  }
}

function proposerArme(niveau, inventaire, premiereOffre, hasard = Math.random) {
  // Augmente la chance de tirage de 8 % au niveau 2 à 32 % au niveau 8.
  const chance = Math.min(8 + 4 * (niveau - 2), 32);
  const garantie = premiereOffre && niveau >= 7;
  if (!garantie && hasard() * 100 >= chance) {
    return null;
  }

  const rang = tirerRangArme(hasard);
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
  // Tranchant ajoute 50 % aux dégâts de chaque arme de mêlée.
  const base = arme.degats;
  if (scene.competences?.Tranchant) {
    return Math.round(base * 1.5);
  }
  return base;
}

function detailsArme(scene, arme) {
  // Affiche les dégâts d’un coup ou d’un projectile dans les menus.
  if (arme.zone) {
    return arme.degats + " dégâts de zone";
  }
  if (arme.balle) {
    return arme.degats + " dégâts par tir";
  }
  return degatsMelee(scene, arme) + " dégâts par coup";
}
