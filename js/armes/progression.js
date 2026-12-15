const epeeMetal = { id: "epee", nom: "Épée en fer", rang: 0, degats: 30 };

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
  // Chaque variante conserve les compétences de sa famille et sa propre silhouette.
  variante("rouille", "Pistolet rouillé", "pistolet", 0, 34, 400, "brique", 0),
  variante("ferrailleur", "Ferrailleur", "minigun", 0, 13, 155, "acier", 0),
  variante("lance", "Lance de l’aube", "epee", 1, 38, 510, "ambre", 0),
  variante("antique", "Pistolet antique", "pistolet", 1, 55, 550, "ambre", 1),
  variante("industrie", "Industriel", "minigun", 1, 16, 150, "brique", 1),
  variante("volcan", "Lame volcanique", "epee", 2, 47, 470, "braise", 1),
  variante("cryo", "Cryoblaster", "pistolet", 2, 38, 310, "glace", 2),
  variante("soleil", "Pistolet solaire", "pistolet", 2, 62, 520, "ambre", 3),
  variante("sable", "Tempête de sable", "minigun", 2, 19, 150, "ambre", 2),
  variante("orage", "Minigun électrique", "minigun", 2, 12, 95, "foudre", 3),
  variante("faux", "Faux spectrale", "epee", 3, 70, 550, "spectre", 2),
  variante("maudit", "Katana maudit", "epee", 3, 44, 340, "ombre", 3),
  variante("eclipse", "Double éclipse", "pistolet", 3, 46, 300, "ombre", 4),
  variante("dragon", "Dragon rouge", "pistolet", 3, 80, 510, "braise", 5),
  variante("devoreur", "Dévoreur", "minigun", 3, 22, 145, "spectre", 4),
  variante("avalanche", "Avalanche", "minigun", 3, 16, 100, "glace", 5),
  variante("mjolnir", "Mjölnir", "epee", 4, 130, 700, "foudre", 4),
  variante("regent", "Jugement royal", "pistolet", 4, 108, 500, "ambre", 6),
  variante("nova", "Canon Supernova", "pistolet", 4, 60, 290, "aurore", 7),
  variante("apocalypse", "Minigun Apocalypse", "minigun", 4, 24, 110, "braise", 6),
  variante("leviathan", "Léviathan", "minigun", 4, 32, 150, "glace", 7),
  variante("chronos", "Lame de Chronos", "epee", 5, 95, 400, "aurore", 5, "Un double répète chaque frappe à mi-puissance."),
  variante("singularite", "Pistolet Singularité", "pistolet", 5, 90, 330, "ombre", 8, "Chaque impact attire les ennemis proches."),
  variante("paradoxe", "Paradoxe", "pistolet", 5, 88, 420, "spectre", 9, "Deux doubles tirent aussi à mi-puissance."),
  variante("infinity", "Infinity", "minigun", 5, 21, 95, "aurore", 8, "Tous les 6 tirs, 4 portails lancent une salve."),
  variante("bigbang", "Big Bang", "minigun", 5, 24, 115, "braise", 9, "Au 15ᵉ tir, une onde inflige 150 dégâts dans un rayon de 220 px."),
  variante("corail", "Rapière de corail", "epee", 1, 29, 350, "aurore", 6),
  variante("ronce", "Ronce", "epee", 2, 49, 490, "spectre", 7),
  variante("jade", "Serre de jade", "epee", 3, 62, 470, "jade", 8),
];

function variante(id, nom, famille, rang, degats, delai, palette, forme, effet = "") {
  // Partage les règles du type de base avec les variantes de la collection.
  const arme = { id, nom, famille, rang, degats, delai, palette, forme, effet };
  if (famille !== "epee") {
    const modele = famille === "pistolet" ? pistolet : mitraillette;
    arme.balle = modele.balle;
    arme.rayon = modele.rayon;
  }
  return arme;
}

function familleArme(arme) {
  // Regroupe aussi les objets du catalogue d’origine.
  if (!arme.balle) return "epee";
  return arme.famille || arme.id;
}

function puissanceCollection(scene, arme) {
  // Une étoile par doublon, cinq au maximum.
  const copies = scene.collection?.copies[arme.id] || 1;
  return 1 + (copies - 1) * 0.05;
}

// Les chances par rang vivent dans js/gacha.js (chancesRaretesArme), base commune des tirages.
const chancesArmes = chancesRaretesArme;

function proposerArme(etat, inventaire, hasard = Math.random) {
  // Tire d'abord si une arme est proposée : la chance vient du compteur de pitié de l'état.
  // Le compteur grimpe à chaque niveau sans arme choisie et retombe à zéro quand une arme est choisie.
  const chance = chanceArmePourcentage(etat);
  if (hasard() * 100 >= chance) {
    return null;
  }

  const disponibles = etat.armesDebloquees || catalogueArmes;
  const rang = tirerRangArmeDisponible(etat, inventaire, hasard);
  if (rang === null) {
    return null;
  }
  const possibles = [];
  for (const arme of disponibles) {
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
  if (arme === (scene.armeDepart || epeeMetal)) {
    return degatsLame(scene);
  }
  return Math.round(arme.degats * puissanceCollection(scene, arme)) + 3 * (scene.competences?.Puissance || 0);
}

function degatsBalle(scene, arme) {
  // Partage la valeur par balle entre le tir réel et les cartes.
  return Math.round(arme.degats * puissanceCollection(scene, arme)) + 3 * (scene.competences.Puissance || 0);
}

function detailsArme(scene, arme) {
  // Affiche les dégâts habituels avant les bonus conditionnels et temporaires.
  if (arme.zone) return Math.round(arme.degats * puissanceCollection(scene, arme)) + " dégâts par explosion dans un rayon de " + arme.zone + " px.";
  if (!arme.balle) return degatsMelee(scene, arme) + " dégâts par coup.";
  const bonus = scene.competences;
  const degats = degatsBalle(scene, arme);
  let nombre = 1;
  if (familleArme(arme) === "minigun" && bonus["Tir croisé"]) nombre += 2;
  if (familleArme(arme) === "pistolet") {
    if (bonus["Double détente"]) nombre++;
    if (bonus["Tir arrière"]) nombre++;
    if (bonus.Rosace) nombre += 8;
  }
  const balles = nombre === 1 ? "1 balle" : nombre + " balles";
  return degats + " dégâts par balle · " + balles + " par tir";
}
