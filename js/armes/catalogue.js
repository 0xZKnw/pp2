// Un lien vers un enfant représente une récompense spéciale à dépenser.
const famillesArmes = ["epee", "batte", "pistolet"];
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
  { id: "laser", nom: "Épée laser double", famille: "epee", rang: 5, degats: 62, delai: 320,
    modele: "laserBase", double: true, portee: 112, effet: "Deux faisceaux de longue portée sur le même axe.", suites: [] },
  { id: "elementaire", nom: "Lame élémentaire", famille: "epee", rang: 3, degats: 60, delai: 500,
    modele: "epee", teinte: "#b561ff88", portee: 110, effet: "Ouvre le choix entre le givre et le feu.", suites: ["givre", "feu"] },
  { id: "givre", nom: "Lame de givre", famille: "epee", rang: 4, degats: 85, delai: 510,
    portee: 150, givre: 3000, effet: "Ralentit les ennemis ordinaires pendant 3 s à longue portée.", suites: [] },
  { id: "feu", nom: "Lame de feu", famille: "epee", rang: 4, degats: 72, delai: 450,
    modele: "epee", teinte: "#ff3b00cc", portee: 110, incendie: 18,
    effet: "Inflige 18 dégâts toutes les 0,5 s pendant 2 s. Les coups renouvellent la durée sans cumul.", suites: [] },
  { id: "batte", nom: "Batte", famille: "batte", rang: 0, degats: 26, delai: 550,
    arc: .96, recul: 1.5, effet: "Balayage avec 50 % de recul supplémentaire.", suites: ["hache", "masse", "tonfa"] },
  { id: "hache", nom: "Hache", famille: "batte", rang: 2, degats: 44, delai: 475,
    arc: 1.07, recul: 1.25, effet: "Coupe large et rapide avec 25 % de recul supplémentaire.", suites: ["bipenne"] },
  { id: "poings", nom: "Poings divins", famille: "batte", rang: 4, degats: 54, delai: 390,
    arc: .2, recul: 2, effet: "Frappes frontales rapprochées, recul doublé.", suites: [] },
  { id: "marteau", nom: "Masse sismique", famille: "batte", rang: 3, degats: 92, delai: 950,
    recul: 2.5, onde: 115, effet: "Onde circulaire autour du joueur. Recul multiplié par 2,5.", suites: [] },
  { id: "longue", nom: "Épée longue", famille: "epee", rang: 2, degats: 65, delai: 650,
    modele: "epee", teinte: "#aabbff88", portee: 114, effet: "Frappe lourde à distance.", suites: ["claymore"] },
  { id: "claymore", nom: "Claymore", famille: "epee", rang: 3, degats: 98, delai: 700,
    modele: "epee", teinte: "#ff734988", portee: 125, effet: "Coupe puissante à deux mains.", suites: ["espadon"] },
  { id: "espadon", nom: "Espadon colossal", famille: "epee", rang: 5, degats: 152, delai: 760,
    modele: "epee", teinte: "#ff295599", portee: 137, effet: "Très gros dégâts en un seul coup lent.", suites: [] },
  { id: "bipenne", nom: "Hache bipenne", famille: "batte", rang: 3, degats: 54, delai: 465,
    modele: "hache", teinte: "#ff822977", arc: 1.24, recul: 1.3, effet: "Balayage élargi.", suites: ["berserker"] },
  { id: "berserker", nom: "Hache berserker", famille: "batte", rang: 4, degats: 59, delai: 450,
    modele: "hache", teinte: "#ff183999", arc: 1.4, recul: 1.4, effet: "Fauche les groupes en éventail.", suites: [] },
  { id: "masse", nom: "Marteau", famille: "batte", rang: 1, degats: 48, delai: 700,
    modele: "marteau", teinte: "#996644aa", recul: 2, effet: "Coup lourd à recul doublé.", suites: ["massue"] },
  { id: "massue", nom: "Marteau de guerre", famille: "batte", rang: 2, degats: 68, delai: 820,
    modele: "marteau", teinte: "#819bff88", recul: 2.2, onde: 90, effet: "Onde circulaire de 90 px.", suites: ["marteau"] },
  { id: "tonfa", nom: "Tonfa", famille: "batte", rang: 1, degats: 24, delai: 355,
    modele: "batte", teinte: "#478eff99", portee: 76, arc: .65, recul: 1.6, effet: "Coups courts et rapides.", suites: ["matraque"] },
  { id: "matraque", nom: "Matraque de combat", famille: "batte", rang: 2, degats: 32, delai: 320,
    modele: "batte", teinte: "#a53eff99", portee: 79, arc: .45, recul: 1.8, effet: "Enchaînement frontal rapide.", suites: ["poings"] },
  pistolet, mitraillette, rpg,
  { id: "mp5", nom: "MP5", famille: "pistolet", rang: 1, degats: 20, delai: 175,
    modele: "minigun", teinte: "#396699aa", balle: "balleRapide", rayon: 2, effet: "Tir automatique léger.", suites: ["assaut"] },
  { id: "assaut", nom: "Fusil d’assaut", famille: "pistolet", rang: 2, degats: 18, delai: 140,
    modele: "minigun", teinte: "#728731aa", balle: "balleRapide", rayon: 2, effet: "Tir automatique soutenu.", suites: ["minigun"] },
  { id: "magnum", nom: "Magnum", famille: "pistolet", rang: 1, degats: 56, delai: 500,
    modele: "pistolet", teinte: "#ffae3388", balle: "balle", rayon: 4, effet: "Balle de gros calibre.", suites: ["grenade"] },
  { id: "grenade", nom: "Lance-grenades", famille: "pistolet", rang: 2, degats: 78, delai: 650,
    modele: "rpg", teinte: "#80ae3299", balle: "roquette", rayon: 4, zone: 58, effet: "Explose à l’impact sur 58 px.", suites: ["rpg"] },
  { id: "carabine", nom: "Carabine", famille: "pistolet", rang: 1, degats: 72, delai: 600,
    modele: "pistolet", teinte: "#55ddff88", balle: "balle", rayon: 3, effet: "Tir précis et puissant.", suites: ["precision"] },
  { id: "precision", nom: "Fusil de précision", famille: "pistolet", rang: 2, degats: 120, delai: 800,
    modele: "minigun", teinte: "#55ddff88", balle: "balle", rayon: 3, effet: "Tir lourd sur une cible.", suites: ["antimateriel"] },
  { id: "antimateriel", nom: "Fusil antimatériel", famille: "pistolet", rang: 4, degats: 190, delai: 1000,
    modele: "minigun", teinte: "#af55ff99", balle: "balle", rayon: 4, effet: "Un tir dévastateur par seconde.", suites: [] }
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
