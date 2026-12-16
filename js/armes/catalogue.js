// Un lien vers un enfant représente une récompense spéciale à dépenser.
const famillesArmes = ["epee", "batte", "pistolet"];
const epeeMetal = {
  id: "epee", nom: "Épée", famille: "epee", rang: 0, degats: 30, delai: 500,
  effet: "Balayage alterné vers la cible la plus proche.", suites: ["aiguisee", "givre"]
};

const catalogueArmes = [
  epeeMetal,
  { id: "aiguisee", nom: "Épée aiguisée", famille: "epee", rang: 1, degats: 39, delai: 455,
    modele: "epee", effet: "Fil doré, coups plus forts et plus rapides.", suites: ["katana"] },
  { id: "katana", nom: "Katana", famille: "epee", rang: 2, degats: 44, delai: 370,
    effet: "Coupe rapide avec une traînée violette.", suites: ["double"] },
  { id: "double", nom: "Katana double", famille: "epee", rang: 4, degats: 52, delai: 360,
    modele: "katana", double: true, effet: "Deux extrémités opposées, une seule touche par cible et par coup.", suites: ["laser"] },
  { id: "laser", nom: "Épée laser double", famille: "epee", rang: 5, degats: 62, delai: 320,
    modele: "laserBase", double: true, portee: 112, effet: "Deux faisceaux de longue portée sur le même axe.", suites: [] },
  { id: "givre", nom: "Lame de givre", famille: "epee", rang: 3, degats: 66, delai: 550,
    portee: 131, givre: 2000, effet: "Balayage lent et long. Ralentit les ennemis ordinaires pendant 2 s.", suites: [] },
  { id: "batte", nom: "Batte", famille: "batte", rang: 0, degats: 26, delai: 550,
    arc: .96, recul: 1.5, effet: "Balayage avec 50 % de recul supplémentaire.", suites: ["hache", "marteau"] },
  { id: "hache", nom: "Hache", famille: "batte", rang: 2, degats: 44, delai: 475,
    arc: 1.07, recul: 1.25, effet: "Coupe large et rapide avec 25 % de recul supplémentaire.", suites: ["poings"] },
  { id: "poings", nom: "Poings divins", famille: "batte", rang: 4, degats: 54, delai: 390,
    arc: .2, recul: 2, effet: "Frappes frontales rapprochées, recul doublé.", suites: [] },
  { id: "marteau", nom: "Marteau sismique", famille: "batte", rang: 3, degats: 92, delai: 950,
    recul: 2.5, onde: 115, effet: "Onde circulaire autour du joueur. Recul multiplié par 2,5.", suites: [] },
  pistolet, mitraillette, rpg
];

const armesParId = new Map();
for (const arme of catalogueArmes) {
  if (armesParId.has(arme.id)) throw new Error("Arme en double " + arme.id);
  armesParId.set(arme.id, arme);
  arme.compatibilites = arme.compatibilites || [arme.famille];
}

function fichierImageArme(arme) {
  // Renvoie le PNG de base d’une arme ; le modèle laserBase réutilise laser.png.
  const nom = arme.modele || arme.id;
  return "assets/images/" + (nom === "laserBase" ? "laser" : nom) + ".png";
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
