// Un lien vers un enfant représente une récompense spéciale à dépenser.
const famillesArmes = ["epee", "batte", "pistolet"];
// Le joueur tient une seule de ces deux familles à la fois.
const famillesMelee = ["epee", "batte"];
const epeeMetal = {
  id: "epee", nom: "Épée", famille: "epee", rang: 0, degats: 30, delai: 500,
  effet: "Balayage alterné vers la cible la plus proche.", suites: ["aiguisee", "elementaire", "longue"]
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
    effet: "Combo en trois coups : grand slash et vague d’énergie, moulinet des deux lames, lames lancées autour du joueur.", suites: [] },
  { id: "elementaire", nom: "Lame élémentaire", famille: "epee", rang: 3, degats: 48, delai: 500,
    modele: "epee", portee: 110, effet: "Ouvre le choix entre le givre et le feu.", suites: ["givre", "feu"] },
  { id: "givre", nom: "Lame de givre", famille: "epee", rang: 4, degats: 70, delai: 510,
    portee: 150, givre: 3000, effet: "Ralentit les ennemis ordinaires pendant 3 s à longue portée.", suites: [] },
  { id: "feu", nom: "Lame de feu", famille: "epee", rang: 4, degats: 61, delai: 450,
    modele: "epee", portee: 110, incendie: 18,
    effet: "Inflige 18 dégâts toutes les 0,5 s pendant 2 s. Les coups renouvellent la durée sans cumul.", suites: [] },
  { id: "batte", nom: "Batte", famille: "batte", rang: 0, degats: 45, delai: 800,
    recul: 1.5, effet: "Frappe lentement sur un demi-cercle. Le troisième coup projette les ennemis.", suites: ["hache", "masse", "tonfa"] },
  { id: "hache", nom: "Hache", famille: "batte", rang: 2, degats: 39, delai: 475,
    recul: 1.25, effet: "Coupe rapide. Le troisième coup projette les ennemis.", suites: ["bipenne"] },
  { id: "poings", nom: "Poings divins", famille: "batte", rang: 4, degats: 62, delai: 375,
    arc: .2, recul: 2, effet: "Frappes droites et rapprochées. Le troisième coup envoie les ennemis très loin.", suites: [] },
  { id: "marteau", nom: "Masse sismique", famille: "batte", rang: 3, degats: 99, delai: 950,
    recul: 2.5, onde: 115, effet: "Chaque coup frappe aussi tout autour du joueur. Le troisième projette le plus loin.", suites: [] },
  { id: "longue", nom: "Épée longue", famille: "epee", rang: 2, degats: 65, delai: 650,
    modele: "epee", portee: 115, effet: "Frappe lourde à distance.", suites: ["claymore"] },
  { id: "claymore", nom: "Claymore", famille: "epee", rang: 3, degats: 88, delai: 700,
    modele: "epee", portee: 139, effet: "Coupe puissante à deux mains.", suites: ["espadon"] },
  { id: "espadon", nom: "Espadon colossal", famille: "epee", rang: 5, degats: 132, delai: 760,
    modele: "epee", portee: 163, effet: "Très gros dégâts en un seul coup lent.", suites: [] },
  { id: "bipenne", nom: "Hache bipenne", famille: "batte", rang: 3, degats: 49, delai: 465,
    modele: "hache", arc: 1.8, recul: 1.3, effet: "Balayage élargi à 205 degrés.", suites: ["berserker"] },
  { id: "berserker", nom: "Hache berserker", famille: "batte", rang: 4, degats: 57, delai: 450,
    modele: "hache", arc: 2.1, recul: 1.4, effet: "Fauche les groupes sur 240 degrés.", suites: [] },
  { id: "masse", nom: "Marteau", famille: "batte", rang: 1, degats: 49, delai: 700,
    modele: "marteau", recul: 2, effet: "Coup lourd. Le troisième projette les ennemis plus loin.", suites: ["massue"] },
  { id: "massue", nom: "Marteau de guerre", famille: "batte", rang: 2, degats: 72, delai: 820,
    modele: "marteau", recul: 2.2, onde: 90, effet: "Chaque coup frappe aussi sur un cercle de 90 px.", suites: ["marteau"] },
  { id: "tonfa", nom: "Tonfa", famille: "batte", rang: 1, degats: 28, delai: 355,
    modele: "batte", portee: 76, recul: 1.6, effet: "Coups courts et rapides.", suites: ["matraque"] },
  { id: "matraque", nom: "Matraque de combat", famille: "batte", rang: 2, degats: 36, delai: 320,
    modele: "batte", portee: 79, recul: 1.8, effet: "Enchaînement très rapide.", suites: ["poings"] },
  pistolet, mitraillette, rpg,
  { id: "mp5", nom: "MP5", famille: "pistolet", rang: 1, degats: 18, delai: 175,
    modele: "minigun", balle: "balleRapide", rayon: 2, effet: "Tir automatique léger.", suites: ["assaut"] },
  { id: "assaut", nom: "Fusil d’assaut", famille: "pistolet", rang: 2, degats: 17, delai: 140,
    modele: "minigun", balle: "balleRapide", rayon: 2, effet: "Tir automatique soutenu.", suites: ["minigun"] },
  { id: "magnum", nom: "Magnum", famille: "pistolet", rang: 1, degats: 48, delai: 500,
    modele: "pistolet", balle: "balle", rayon: 4, effet: "Balle de gros calibre.", suites: ["grenade"] },
  { id: "grenade", nom: "Lance-grenades", famille: "pistolet", rang: 2, degats: 70, delai: 650,
    modele: "rpg", balle: "roquette", rayon: 4, zone: 58, effet: "Explose à l’impact sur 58 px.", suites: ["rpg"] },
  { id: "carabine", nom: "Carabine", famille: "pistolet", rang: 1, degats: 68, delai: 600,
    modele: "pistolet", balle: "balle", rayon: 3, effet: "Tir précis et puissant.", suites: ["precision"] },
  { id: "precision", nom: "Fusil de précision", famille: "pistolet", rang: 2, degats: 116, delai: 800,
    modele: "minigun", balle: "balle", rayon: 3, effet: "Tir lourd sur une cible.", suites: ["antimateriel"] },
  { id: "antimateriel", nom: "Fusil antimatériel", famille: "pistolet", rang: 4, degats: 190, delai: 1000,
    modele: "minigun", balle: "balle", rayon: 4, effet: "Un tir dévastateur par seconde.", suites: [] }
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
  // Un seul chemin doit conduire à chaque définition.
  const vues = new Set();
  function visiter(id, famille) {
    // Refuse les cycles, les parents multiples et les liens entre familles.
    const arme = index.get(id);
    if (!arme || arme.famille !== famille || vues.has(id)) throw new Error("Lien invalide vers " + id);
    vues.add(id);
    for (const enfant of arme.suites) visiter(enfant, famille);
  }
  for (const id of racines) visiter(id, id);
  if (vues.size !== index.size) throw new Error("Arme inaccessible");
}
verifierArbres(famillesArmes, armesParId);
