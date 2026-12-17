const agrandissementElite = 1.35;

const typesEnnemis = [
  { nom: "Standard", danger: 10, image: "colosse", echelle: 2, dureeImage: 50, taille: 20, vitesse: 55, pvMax: 360, pvEnfer: 100, degats: 25, porteeTir: 540 },
  { nom: "Rapide", danger: 1, image: "rat", echelle: 1.5, dureeImage: 26, taille: 16, vitesse: 170, pvMax: 15, pvEnfer: 20, degats: 6 },
  { nom: "Tireur", danger: 5, image: "tireur", echelle: 1.5, dureeImage: 45, taille: 22, vitesse: 60, pvMax: 70, pvEnfer: 40, degats: 15, porteeTir: 600 },
];

const [colosse, rat, tireur] = typesEnnemis;
const rapide = { ...rat, allure: "rapide", degats: 5 };
const lent = { ...rat, allure: "lente", dureeImage: 55, degats: 4 };
const bestiaire = [
  { ...tireur, epoque: "moderne", porteeInfini: 800 },
  { ...tireur, epoque: "moderne", image: "drone", volant: true, attaque: "rafale", vitesse: 130, porteeTir: 560, charge: 650, degats: 5, couleur: 0xff6945 },
  { ...rapide, epoque: "moderne", image: "pigeon", volant: true, vitesse: 152 },
  { ...lent, epoque: "moderne", image: "fantassin", danger: 4, infini: { pvMax: 80, degats: 12 }, attaque: "couteau", taille: 22, dureeImage: 45, vitesse: 88 },
  { ...colosse, epoque: "moderne", image: "policier", vitesse: 72, taille: 26, porteeTir: 0, melee: { debut: 16, dureePose: 65 } },
  { ...colosse, epoque: "moderne", porteeInfini: 660 },
  { ...rapide, epoque: "industrie", degats: 6 },
  { ...lent, epoque: "industrie", image: "automate", danger: 4, infini: { pvMax: 90, degats: 8 }, vitesse: 82 },
  { ...rapide, epoque: "industrie", image: "araignee", pvMax: 42, danger: 2, vitesse: 160 },
  { ...rapide, epoque: "industrie", image: "vesper", pvMax: 38, danger: 2, volant: true, vitesse: 178 },
  { ...lent, epoque: "industrie", image: "mineur", danger: 3, infini: { pvMax: 45, degats: 12 }, tunnel: true, vitesse: 92, melee: { debut: 16, dureePose: 55 } },
  { ...rat, epoque: "moyen-age", image: "mimique", pvMax: 66, danger: 3, attaque: "bond", dureeRuee: 280, vitesse: 112, porteeTir: 135, charge: 500 },
  { ...tireur, epoque: "moyen-age", image: "spectre", porteeTir: 480, volant: true, attaque: "eventail", salve: 3, orbe: 0, couleur: 0x54ffdf, charge: 850, degats: 10 },
  { ...lent, epoque: "moyen-age", image: "gobelin", attaque: "couteau", vitesse: 118 },
  { ...colosse, epoque: "moyen-age", image: "chevalier", attaque: "taille", echelle: 1.75, vitesse: 83, porteeTir: 82, charge: 620, degats: 18 },
  { ...tireur, epoque: "moyen-age", image: "archer", porteeInfini: 640, attaque: "fleche", vitesse: 82, porteeTir: 510, charge: 800, salve: 1, couleur: 0xffda73 },
  { ...rat, epoque: "antiquite", image: "scarabee", pvMax: 50, danger: 2, attaque: "sprint", vitesse: 145 },
  { ...tireur, epoque: "antiquite", image: "anubis", danger: 7, attaque: "couronne", salve: 8, orbe: 1, couleur: 0xffc33e, charge: 1100, porteeTir: 320, degats: 12 },
  { ...lent, epoque: "antiquite", image: "momie", vitesse: 58 },
  { ...rapide, epoque: "antiquite", image: "scorpion", pvMax: 44, danger: 2, vitesse: 146 },
  { ...lent, epoque: "antiquite", image: "cobra", pvMax: 48, danger: 2, vitesse: 101 },
  { ...rat, epoque: "prehistoire", image: "smilodon", pvMax: 76, danger: 3, attaque: "charge", dureeRuee: 280, vitesse: 140, porteeTir: 190, charge: 600 },
  { ...colosse, epoque: "prehistoire", image: "mammouth", danger: 11, attaque: "seisme", porteeTir: 280, rayonSeisme: 110, charge: 950, vol: 600 },
  { ...lent, epoque: "prehistoire", image: "dodo", vitesse: 88 },
  { ...tireur, epoque: "prehistoire", image: "lanceur", attaque: "pierre", vitesse: 92, porteeTir: 480, charge: 900, salve: 1, couleur: 0xffc882 },
  { ...lent, epoque: "prehistoire", image: "cromagnon", pvMax: 55, danger: 2, vitesse: 125, melee: { debut: 16, dureePose: 50 } },
  { ...rat, epoque: "jurassique", image: "raptor", pvMax: 65, danger: 3, attaque: "flanc", vitesse: 190 },
  { ...tireur, epoque: "jurassique", image: "dilopho", attaque: "eventail", salve: 5, orbe: 2, couleur: 0xd5ff47, charge: 1000, porteeTir: 370, degats: 9 },
  { ...colosse, epoque: "jurassique", image: "triceratops", attaque: "charge", taille: 30, vitesse: 72, porteeTir: 280, charge: 900, dureeRuee: 420, melee: { debut: 32, dureePose: 60 } },
  { ...rapide, epoque: "jurassique", image: "ptero", pvMax: 40, danger: 2, volant: true, vitesse: 168 },
  { ...rapide, epoque: "jurassique", image: "compso", vitesse: 198 },
];

const epoquesVagues = [...new Set(bestiaire.map(type => type.epoque))];

function choisirEspece(role, hasard = Math.random()) {
  // En Enfer, toutes les époques peuvent fournir le rôle tiré.
  const candidats = bestiaire.filter(type => type.nom === role.nom);
  return candidats[Math.floor(hasard * candidats.length)];
}

function creerElite(type) {
  // Agrandit le sprite plus que sa zone de collision pour laisser de la place à l’esquive.
  return {
    ...type, elite: true, echelle: type.echelle * agrandissementElite,
    taille: Math.round(type.taille * 1.2), vitesse: Math.round(type.vitesse * 1.1),
  };
}

function statsElite(type, numero) {
  // Chaque rôle part avec une réserve de vie suffisante, même pour un rat à 15 PV.
  const base = type.infini || type;
  const vaguesFinies = numero - 1;
  let pvMax = 180 + 22 * vaguesFinies;
  if (type.nom === "Tireur") pvMax = 270 + 30 * vaguesFinies;
  if (type.nom === "Standard") pvMax = 600 + 50 * vaguesFinies;
  const degats = Math.max(10, base.degats + 5);
  return { pvMax, degats: degats + Math.floor(degats * vaguesFinies / 50) };
}

function statsInfini(type, numero) {
  // Les statistiques restent identiques du premier au dernier ennemi de la vague.
  if (type.elite) return statsElite(type, numero);
  const base = type.infini || type;
  const vaguesFinies = numero - 1;
  const gainPv = type.nom === "Standard" ? 8 : 6;
  // Après le premier monde, les ennemis suivent la montée en puissance des armes.
  const bonusPv = gainPv * vaguesFinies + 4 * Math.max(0, numero - 10);
  const bonusDegats = 1.5 * vaguesFinies;
  return {
    pvMax: Math.round(base.pvMax * (100 + bonusPv) / 100),
    degats: Math.round(base.degats * (100 + bonusDegats) / 100),
  };
}
