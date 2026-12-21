// Un lien vers un enfant représente une récompense spéciale à dépenser.
// Deux armes peuvent mener à la même suite : le givre et le feu se rejoignent dans la Lame élémentaire.
const famillesArmes = ["epee", "batte", "pistolet"];
// Le joueur tient une seule de ces deux familles à la fois.
const famillesMelee = ["epee", "batte"];
const epeeMetal = {
  id: "epee", nom: "Épée", famille: "epee", rang: 0, degats: 30, delai: 500,
  effet: "Balayage alterné vers la cible la plus proche.", suites: ["aiguisee", "fine", "longue"]
};

const catalogueArmes = [
  epeeMetal,
  { id: "aiguisee", nom: "Épée aiguisée", famille: "epee", rang: 1, degats: 39, delai: 455,
    modele: "epee", effet: "Fil doré, coups plus forts et plus rapides.", suites: ["katana"] },
  { id: "katana", nom: "Katana", famille: "epee", rang: 2, degats: 44, delai: 370,
    effet: "Coupe rapide avec une traînée violette.", suites: ["double"] },
  { id: "double", nom: "Katana double", famille: "epee", rang: 4, degats: 52, delai: 360,
    modele: "katana", double: true, effet: "Deux extrémités opposées, une seule touche par cible et par coup.", suites: ["laser"] },
  { id: "laser", nom: "Épée laser double", famille: "epee", rang: 5, degats: 75, delai: 320,
    modele: "laser", double: true, portee: 130,
    unique: "Cyclone",
    effet: "Combo en trois coups : grand slash et vague d’énergie, moulinet des deux lames, lames lancées autour du joueur. Ultime : Cyclone.", suites: [] },
  { id: "fine", nom: "Lame fine", famille: "epee", rang: 1, degats: 36, delai: 440,
    modele: "epee", effet: "Lame légère et rapide. Ouvre le choix entre le givre et le feu.", suites: ["givre", "feu"] },
  { id: "givre", nom: "Lame de givre", famille: "epee", rang: 3, degats: 70, delai: 510,
    portee: 150, givre: 3000, effet: "Ralentit les ennemis ordinaires pendant 3 s à longue portée.", suites: ["elementaire"] },
  { id: "feu", nom: "Lame de feu", famille: "epee", rang: 3, degats: 61, delai: 450,
    modele: "epee", portee: 110, incendie: 18,
    effet: "Inflige 18 dégâts toutes les 0,5 s pendant 2 s. Les coups renouvellent la durée sans cumul.", suites: ["elementaire"] },
  { id: "elementaire", nom: "Lame élémentaire", famille: "epee", rang: 4, degats: 80, delai: 470,
    modele: "epee", portee: 150, givre: 3000, incendie: 22,
    effet: "Unit la glace et le feu : ralentit pendant 3 s et inflige 22 dégâts toutes les 0,5 s pendant 2 s.", suites: ["chaos"] },
  { id: "chaos", nom: "Lame du chaos", famille: "epee", rang: 5, degats: 96, delai: 400,
    modele: "epee", portee: 160, unique: "Constellation",
    effet: "Lame taillée dans le vide étoilé. Un combo de six gestes qui laisse une traînée d’étoiles. Ultime : Constellation.", suites: [] },
  { id: "batte", nom: "Batte", famille: "batte", rang: 0, degats: 45, delai: 800,
    recul: 1.5, effet: "Frappe lentement sur un demi-cercle. Le troisième coup projette les ennemis.", suites: ["hache", "masse", "tonfa"] },
  { id: "hache", nom: "Hache", famille: "batte", rang: 2, degats: 39, delai: 475,
    recul: 1.25, effet: "Coupe rapide. Le troisième coup projette les ennemis.", suites: ["bipenne"] },
  { id: "poings", nom: "Poings divins", famille: "batte", rang: 5, degats: 62, delai: 375,
    arc: .2, recul: 2, effet: "Frappes droites et rapprochées. Le troisième coup envoie les ennemis très loin.", suites: [] },
  { id: "marteau", nom: "Masse sismique", famille: "batte", rang: 3, degats: 99, delai: 950,
    recul: 2.5, onde: 115, effet: "Chaque coup frappe aussi tout autour du joueur. Le troisième projette le plus loin.", suites: ["tambour"] },
  { id: "tambour", nom: "Marteau tambour", famille: "batte", rang: 5, degats: 150, delai: 1000,
    modele: "marteau", recul: 3, onde: 150, effet: "Chaque coup fait trembler le sol sur 150 px. Le troisième projette très loin.", suites: [] },
  { id: "longue", nom: "Épée longue", famille: "epee", rang: 2, degats: 65, delai: 650,
    modele: "epee", portee: 115, effet: "Frappe lourde à distance.", suites: ["claymore"] },
  { id: "claymore", nom: "Claymore", famille: "epee", rang: 3, degats: 88, delai: 700,
    modele: "epee", portee: 139, effet: "Coupe puissante à deux mains.", suites: ["espadon"] },
  { id: "espadon", nom: "Espadon colossal", famille: "epee", rang: 4, degats: 132, delai: 760,
    modele: "epee", portee: 163, effet: "Très gros dégâts en un seul coup lent.", suites: ["langue"] },
  { id: "langue", nom: "Langue de dragon", famille: "epee", rang: 5, degats: 170, delai: 780,
    modele: "epee", portee: 180, incendie: 30, unique: "Mue du dragon",
    effet: "Lame veinée de lave. Inflige 30 dégâts toutes les 0,5 s pendant 2 s. Ultime : Mue du dragon.", suites: [] },
  { id: "bipenne", nom: "Hache bipenne", famille: "batte", rang: 3, degats: 49, delai: 465,
    modele: "hache", arc: 1.8, recul: 1.3, effet: "Balayage élargi à 205 degrés.", suites: ["berserker"] },
  { id: "berserker", nom: "Hache berserker", famille: "batte", rang: 4, degats: 57, delai: 450,
    modele: "hache", arc: 2.1, recul: 1.4, effet: "Fauche les groupes sur 240 degrés.", suites: ["doublehache"] },
  // Son image contient deux haches : une dans chaque main du joueur.
  { id: "doublehache", nom: "Double hache", famille: "batte", rang: 5, degats: 76, delai: 430, paire: true,
    modele: "hache", arc: 2.4, recul: 1.6, unique: "Saignée",
    effet: "Combo de huit coups. Les deux haches projettent les ennemis au dernier coup. Ultime : Saignée.", suites: [] },
  { id: "masse", nom: "Marteau", famille: "batte", rang: 1, degats: 49, delai: 700,
    modele: "marteau", recul: 2, effet: "Coup lourd. Le troisième projette les ennemis plus loin.", suites: ["massue"] },
  { id: "massue", nom: "Marteau de guerre", famille: "batte", rang: 2, degats: 72, delai: 820,
    modele: "marteau", recul: 2.2, onde: 90, effet: "Chaque coup frappe aussi sur un cercle de 90 px.", suites: ["marteau"] },
  { id: "tonfa", nom: "Tonfa", famille: "batte", rang: 1, degats: 28, delai: 355,
    modele: "batte", portee: 76, recul: 1.6, effet: "Coups courts et rapides.", suites: ["matraque"] },
  { id: "matraque", nom: "Matraque de combat", famille: "batte", rang: 2, degats: 36, delai: 320,
    modele: "batte", portee: 79, recul: 1.8, effet: "Enchaînement très rapide.", suites: ["tonfadente"] },
  { id: "tonfadente", nom: "Tonfa denté", famille: "batte", rang: 3, degats: 44, delai: 330,
    modele: "batte", portee: 82, recul: 1.8, effet: "Tonfa armé d’une lame dentée. Coups courts, rapides et tranchants.", suites: ["poings"] },
  pistolet, mitraillette, rpg,
  { id: "mp5", nom: "MP5", famille: "pistolet", rang: 1, degats: 18, delai: 175,
    modele: "minigun", balle: "tir-mp5", rayon: 2, effet: "Tir automatique léger.", suites: ["assaut"] },
  { id: "assaut", nom: "Fusil d’assaut", famille: "pistolet", rang: 2, degats: 17, delai: 140,
    modele: "minigun", balle: "tir-assaut", rayon: 2, effet: "Tir automatique soutenu.", suites: ["mitrailleuse"] },
  { id: "mitrailleuse", nom: "Mitrailleuse", famille: "pistolet", rang: 3, degats: 16, delai: 120,
    modele: "minigun", balle: "tir-mitrailleuse", rayon: 2, effet: "Tire plus de huit balles par seconde.", suites: ["minigun"] },
  { id: "explosif", nom: "Pistolet explosif", famille: "pistolet", rang: 1, degats: 47, delai: 500,
    modele: "pistolet", balle: "tir-explosif", rayon: 4, zone: 36, effet: "Explose à l’impact sur 36 px.", suites: ["grenade"] },
  { id: "magnum", nom: "Magnum", famille: "pistolet", rang: 1, degats: 48, delai: 500,
    modele: "pistolet", balle: "tir-magnum", rayon: 4, cibles: 1, effet: "Balle de gros calibre sur une cible.", suites: ["carabine"] },
  { id: "grenade", nom: "Lance-grenades", famille: "pistolet", rang: 2, degats: 70, delai: 650,
    modele: "rpg", balle: "tir-grenade", rayon: 4, zone: 58, effet: "Explose à l’impact sur 58 px.", suites: ["rpg"] },
  { id: "magma", nom: "Canon à magma", famille: "pistolet", rang: 4, degats: 105, delai: 800,
    modele: "rpg", balle: "tir-magma", rayon: 5, zone: 90, effet: "Projette un noyau de lave qui éclate dans un rayon de 90 px.", suites: [] },
  { id: "carabine", nom: "Carabine", famille: "pistolet", rang: 2, degats: 68, delai: 600,
    modele: "pistolet", balle: "tir-carabine", rayon: 3, cibles: 2, effet: "Traverse une cible et touche la suivante à 55 % de puissance.", suites: ["precision"] },
  { id: "precision", nom: "Fusil de précision", famille: "pistolet", rang: 3, degats: 116, delai: 800,
    modele: "minigun", balle: "tir-precision", rayon: 3, cibles: 3, effet: "Touche jusqu’à 3 cibles alignées. Perd 45 % de puissance par cible.", suites: ["antimateriel"] },
  { id: "antimateriel", nom: "Sniper laser", famille: "pistolet", rang: 4, degats: 190, delai: 1000,
    modele: "minigun", balle: "tir-antimateriel", rayon: 4, cibles: 4, rayonLaser: true,
    effet: "Un rayon par seconde, jusqu’à 4 cibles alignées. Perd 45 % de puissance par cible.", suites: [] }
];

const armesParId = new Map();
for (const arme of catalogueArmes) {
  if (armesParId.has(arme.id)) throw new Error("Arme en double " + arme.id);
  armesParId.set(arme.id, arme);
  // Les compétences de corps à corps portent le nom « epee » et conviennent aussi à la batte.
  const famille = arme.famille === "batte" ? "epee" : arme.famille;
  arme.compatibilites = arme.compatibilites || [famille];
}

function fichierImageArme(arme) {
  // Les lames doubles assemblent deux exemplaires du même dessin. L’épée laser est déjà dessinée en entier.
  const nom = arme.double ? arme.modele : arme.id;
  return "assets/images/" + nom + ".png";
}

function verifierArbres(racines, index) {
  // Chaque arme est accessible depuis la racine de sa famille. Deux chemins peuvent se rejoindre.
  const vues = new Set();
  function visiter(id, famille, ancetres) {
    // Refuse les boucles, les liens en double et les liens entre familles.
    const arme = index.get(id);
    if (!arme || arme.famille !== famille || ancetres.includes(id)) throw new Error("Lien invalide vers " + id);
    if (new Set(arme.suites).size !== arme.suites.length) throw new Error("Suite en double dans " + id);
    vues.add(id);
    for (const enfant of arme.suites) visiter(enfant, famille, [...ancetres, id]);
  }
  for (const id of racines) visiter(id, id, []);
  if (vues.size !== index.size) throw new Error("Arme inaccessible");
}
verifierArbres(famillesArmes, armesParId);
