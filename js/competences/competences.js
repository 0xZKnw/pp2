const raretes = [
  { nom: "Commune", poids: 45, couleur: "#eeeeee" },
  { nom: "Peu commune", poids: 28, couleur: "#88dc9c" },
  { nom: "Rare", poids: 15, couleur: "#86c4ff" },
  { nom: "Épique", poids: 8, couleur: "#d5a4ff" },
  { nom: "Légendaire", poids: 3.5, couleur: "#ffc568" },
  { nom: "Mythique", poids: 0.5, couleur: "#ff8080" },
];

function definirCartes(categorie, niveauMax, cartes) {
  // La famille fixe le plafond par défaut. Une carte peut préciser le sien, comme Dash prolongé.
  for (const carte of cartes) {
    carte.categorie = categorie;
    if (carte.niveauMax === undefined) carte.niveauMax = niveauMax;
  }
  return cartes;
}

// Les icônes de rouleaux.png sont numérotées de gauche à droite, dix par ligne.
const boosts = definirCartes("boostStat", null, [
  { niveauMax: 4, rang: 0, icone: 0, nom: "Sprint", gain: 10, court: "+{n} % de vitesse", effet: "+{n} % de vitesse de déplacement hors dash." },
  { niveauMax: 10, rang: 0, icone: 1, nom: "Vitalité", gain: 10, court: "+{n} PV max", effet: "+{n} PV max. Chaque prise te rend aussi 10 PV." },
  { niveauMax: 10, rang: 0, icone: 2, nom: "Puissance", gain: 5, court: "+{n} % de dégâts des armes", effet: "+{n} % des dégâts de base de chaque arme." },
  { niveauMax: 3, rang: 1, icone: 3, nom: "Ruée", gain: 15, court: "Dash {n} % plus rapide", effet: "+{n} % de vitesse pendant le dash. La distance reste la même." },
  { niveauMax: 5, rang: 1, icone: 4, nom: "Aimant", gain: 30, court: "Cristaux attirés de plus loin", effet: "+{n} px de portée pour ramasser les cristaux." },
  { niveauMax: 5, rang: 1, icone: 5, nom: "Recharge rapide", gain: 10, court: "Dash rechargé {n} % plus vite", effet: "+{n} % de vitesse de recharge du dash." },
  { niveauMax: 4, rang: 2, icone: 6, nom: "Agilité", gain: 15, court: "Attaques {n} % plus rapides", effet: "Toutes tes armes attaquent {n} % plus vite." },
  { niveauMax: 3, rang: 2, icone: 7, nom: "Dash prolongé", gain: 40, court: "Dash plus long", effet: "Ton dash parcourt {n} px de plus." },
  { niveauMax: 4, rang: 1, icone: 62, nom: "Concentration", gain: 10, court: "Compétences rechargées {n} % plus vite", effet: "+{n} % de vitesse de recharge pour tes compétences actives." },
  { niveauMax: 5, rang: 2, icone: 63, nom: "Amplification", gain: 10, court: "+{n} % de dégâts des compétences", effet: "+{n} % de dégâts pour tes compétences actives." },
  { niveauMax: 3, rang: 2, icone: 13, nom: "Carapace", gain: 4,
    court: "−{n} % de dégâts reçus", effet: "Réduit les dégâts reçus de {n} %." },
  { niveauMax: 3, rang: 2, icone: 11, nom: "Réflexes", gain: 100,
    court: "Invincible plus longtemps après un coup", effet: "+{n} ms à la durée d’invincibilité après un impact." },
  { niveauMax: 3, rang: 2, icone: 19, nom: "Précision", gain: 5,
    court: "{n} % de coups critiques", effet: "Tes coups directs ont {n} % de chances d’infliger un coup critique qui fait 50 % de dégâts en plus." },
  { niveauMax: 3, rang: 2, icone: 15, nom: "Savoir", gain: 5,
    court: "+{n} % d’expérience", effet: "Tu gagnes {n} % d’expérience en plus." },
  { niveauMax: 3, rang: 4, icone: 20, nom: "Bénédiction", gain: 20,
    court: "Plus de cartes légendaires", effet: "Augmente de {n} % tes chances de tirer une carte légendaire ou mythique." },
]);

const passives = definirCartes("passive", 3, [
  { rang: 2, icone: 12, nom: "Secouriste", valeurs: [3, 5, 7],
    court: "+{n} PV à chaque niveau", effet: "Tu récupères {n} PV à chaque montée de niveau." },
  { rang: 2, icone: 14, nom: "Élan", valeurs: [10, 20, 30],
    court: "+{n} % de vitesse après un dash", effet: "Après un dash, tu te déplaces {n} % plus vite pendant 2 s." },
  { rang: 3, icone: 16, nom: "Vampire", valeurs: [2, 3, 4],
    court: "+{n} PV toutes les 20 éliminations", effet: "Tu récupères {n} PV toutes les 20 éliminations. Délai minimum entre deux soins : 5 s." },
  { rang: 3, icone: 17, nom: "Adrénaline", valeurs: [15, 25, 35],
    court: "+{n} % de dégâts sous 30 % de vie", effet: "Tant qu’il te reste moins de 30 % de tes PV max, tu infliges {n} % de dégâts en plus." },
  { rang: 3, icone: 18, nom: "Esquive", valeurs: [80, 130, 180],
    court: "Invincible au début du dash", effet: "Au début du dash, tu es invincible pendant {n} ms au maximum. L’effet cesse dès la fin du dash." },
  { rang: 3, icone: 22, nom: "Détermination", valeurs: [5, 10, 15],
    court: "+{n} % de dégâts aux élites et boss", effet: "+{n} % de dégâts contre les élites et boss." },
  { rang: 3, icone: 46, nom: "Momentum", cumuls: 5, valeurs: [1, 2, 3],
    court: "Chaque élimination accélère tes attaques", effet: "Chaque élimination augmente ta vitesse d’attaque de {n} %, jusqu’à {max} %. Tu perds tout le bonus après 3 s sans élimination." },
  { rang: 4, icone: 21, nom: "Seconde vie", valeurs: [25, 40, 60],
    court: "Reviens une fois avec {n} % de vie", effet: "Une fois par partie, si tes PV tombent à zéro, tu reviens avec {n} % de tes PV max." },
  { rang: 4, icone: 23, nom: "Bastion", valeurs: [10, 20, 30],
    court: "Bouclier de {n} après 12 s sans dégât", effet: "Après 12 s sans subir de dégâts, tu obtiens un bouclier qui absorbe {n} dégâts." },
  { rang: 5, icone: 25, nom: "Chronos", valeurs: [2, 3, 4],
    court: "Ralentit les ennemis toutes les 15 s", effet: "Toutes les 15 s, ralentit les ennemis ordinaires et leurs tirs de moitié pendant {n} s." },
  { rang: 5, icone: 24, nom: "Entropie", valeurs: [2, 4, 6],
    court: "Dégâts croissants sur une même cible", effet: "Sur la même cible, les coups directs de ton arme principale gagnent {n} % de dégâts par seconde pendant 5 s. Le bonus disparaît si tu touches une autre cible ou après 2 s sans coup direct." },
  { rang: 4, icone: 8, nom: "Magnétisme", valeurs: [50, 40, 30],
    court: "Attire tous les cristaux toutes les {n} s", effet: "Toutes les {n} s, tu attires tous les cristaux d’expérience visibles à l’écran." },
]);

const capacites = definirCartes("capaciteArme", 3, [
  { arme: "epee", rang: 2, icone: 9, nom: "Affûtage", valeurs: [8, 14, 20],
    court: "+{n} % de dégâts en fin de combo", effet: "Le dernier coup de ton combo inflige {n} % de dégâts en plus." },
  { arme: "epee", rang: 2, icone: 27, nom: "Dégainage", valeurs: [15, 25, 35],
    court: "+{n} % de dégâts après un dash", effet: "Ta première frappe après un dash inflige {n} % de dégâts en plus." },
  { arme: "epee", rang: 3, icone: 28, nom: "Riposte", valeurs: [25, 45, 65],
    court: "+{n} % de dégâts après un coup reçu", effet: "Après avoir reçu un coup, ta prochaine frappe inflige {n} % de dégâts en plus." },
  { arme: "epee", rang: 3, icone: 26, nom: "Onde de choc", valeurs: [30, 45, 60],
    court: "Une onde toutes les 3 frappes", effet: "Toutes les 3 frappes, tu projettes une onde qui inflige {n} % des dégâts de ton épée." },
  { arme: "epee", rang: 4, icone: 30, nom: "Lames fantômes", valeurs: [10, 17, 25],
    court: "Deux lames tournent autour de toi", effet: "Deux lames tournent à 100 px de toi. Chaque impact inflige {n} % des dégâts de base de ton épée. Une même cible ne peut être touchée que toutes les 0,6 s." },
  { arme: "epee", rang: 5, icone: 32, nom: "Danse des lames", cumuls: 4, valeurs: [3, 5, 7],
    court: "+{n} % par combo sans être touché", effet: "Chaque combo qui touche sans que tu subisses de coup augmente les dégâts de ton épée de {n} %, jusqu’à {max} %. Un coup reçu annule le bonus." },
  { arme: "batte", rang: 2, icone: 10, nom: "Fracture", valeurs: [10, 15, 20],
    court: "+{n} % de dégâts aux ennemis indemnes", effet: "Tes frappes infligent {n} % de dégâts en plus aux ennemis qui ont tous leurs PV." },
  { arme: "batte", rang: 2, icone: 33, nom: "Encerclement", valeurs: [5, 10, 15],
    court: "+{n} % de dégâts si tu es encerclé", effet: "Tes frappes infligent {n} % de dégâts en plus si au moins 3 ennemis sont à moins de 150 px de toi." },
  { arme: "batte", rang: 3, icone: 37, nom: "Commotion", valeurs: [10, 15, 20],
    court: "{n} % de chances d’étourdir", effet: "Chaque frappe a {n} % de chances d’étourdir un ennemi ordinaire pendant 0,5 s." },
  { arme: "batte", rang: 3, icone: 38, nom: "Coup de grâce", valeurs: [15, 25, 35],
    court: "+{n} % sur les ennemis affaiblis", effet: "Si la cible a moins de 25 % de ses PV max, le dernier coup du combo inflige {n} % de dégâts en plus. Bonus réduit de moitié contre les boss." },
  { arme: "batte", rang: 4, icone: 29, nom: "Bowling", valeurs: [20, 35, 50],
    court: "L’ennemi projeté percute les autres", effet: "Un ennemi projeté peut en percuter jusqu’à 3 autres. Chacun subit {n} % des dégâts de ta frappe." },
  { arme: "batte", rang: 5, icone: 31, nom: "Inébranlable", valeurs: [20, 35, 50],
    court: "−{n} % de dégâts reçus en fin de combo", effet: "Réduit les dégâts reçus de {n} % pendant le dernier coup du combo." },
  { arme: "pistolet", rang: 2, icone: 35, nom: "Tir lointain", valeurs: [8, 12, 18],
    court: "+{n} % de dégâts de loin", effet: "Ton tir inflige {n} % de dégâts en plus si la cible est à plus de 300 px du point de tir." },
  { arme: "pistolet", rang: 2, icone: 42, nom: "À bout portant", valeurs: [8, 12, 18],
    court: "+{n} % de dégâts de près", effet: "Ton tir inflige {n} % de dégâts en plus si la cible est à moins de 150 px du point de tir." },
  { arme: "pistolet", rang: 3, icone: 34, nom: "Sang-froid", valeurs: [10, 15, 20],
    court: "+{n} % de dégâts à l’arrêt", effet: "Après 1,5 s sans bouger, tes tirs infligent {n} % de dégâts en plus jusqu’à ce que tu bouges." },
  { arme: "pistolet", rang: 3, icone: 43, nom: "Traque", valeurs: [25, 50, 75],
    court: "Projectiles {n} % plus rapides", effet: "Tes projectiles se déplacent {n} % plus vite. La cadence de tir reste la même." },
  { arme: "pistolet", rang: 4, icone: 41, nom: "Changement de cible", valeurs: [20, 35, 50],
    court: "+{n} % de dégâts après une élimination", effet: "Après une élimination au tir, la première cible touchée par ton prochain tir subit {n} % de dégâts en plus." },
  { arme: "pistolet", rang: 5, icone: 49, nom: "Balle temporelle", valeurs: [30, 45, 60],
    court: "Un tir frappe deux fois toutes les 4 s", effet: "Toutes les 4 s, ton prochain tir marque la première cible touchée. Après 1 s, elle subit à nouveau {n} % des dégâts directs du tir." },
]);

function activeAuNiveau(carte, niveau) {
  // Copie les valeurs du niveau demandé pour préserver le catalogue et les sorts en cours.
  const index = Math.max(0, Math.min(niveau || 1, carte.niveauMax) - 1);
  const resultat = { ...carte };
  for (const [stat, valeurs] of Object.entries(carte.paliers)) {
    resultat[stat] = valeurs[index];
  }
  return resultat;
}

const actives = definirCartes("active", 3, [
  { rang: 2, icone: 50, nom: "Boule de feu", recharge: 6, brulures: 6,
    paliers: { degats: [70, 95, 120], brulure: [10, 14, 18] },
    court: "Explose et brûle l’ennemi", effet: "{n} dégâts à l’impact, puis {brulures} brûlures de {brulure} dégâts toutes les 0,5 s." },
  { rang: 2, icone: 51, nom: "Nova de glace", recharge: 10,
    paliers: { duree: [1200, 1600, 2000] },
    court: "Gèle les ennemis autour de toi", effet: "Gèle pendant {duree} s les ennemis dans un rayon de 265 px autour de toi." },
  { rang: 2, icone: 52, nom: "Éclair en chaîne", recharge: 8, perteRebond: 10,
    paliers: { degats: [60, 80, 100], ciblesMax: [4, 5, 6] },
    court: "Frappe jusqu’à {cibles} ennemis", effet: "{n} dégâts sur la première cible, puis {perte} de moins par rebond. Jusqu’à {cibles} cibles. Dégâts divisés par deux sur les boss." },
  { rang: 2, icone: 53, nom: "Tornade", recharge: 9,
    paliers: { degats: [22, 30, 40] },
    court: "Aspire et blesse les ennemis", effet: "Pendant 2,6 s, la tornade attire les ennemis et inflige {n} dégâts toutes les 0,2 s. Les boss subissent les dégâts sans être déplacés." },
  { rang: 3, icone: 54, nom: "Vague de mammouths", recharge: 15,
    paliers: { degats: [140, 190, 240] },
    court: "3 mammouths piétinent les ennemis", effet: "{n} dégâts par ennemi touché. Les 3 mammouths chargent et repoussent les ennemis." },
  { rang: 3, icone: 55, nom: "Pluie de météorites", recharge: 16,
    paliers: { degats: [90, 125, 165] },
    court: "8 météorites frappent les ennemis", effet: "8 météorites visent les groupes ennemis. Chaque impact inflige {n} dégâts de zone." },
  { rang: 3, icone: 56, nom: "Berserker", recharge: 20,
    paliers: { duree: [2500, 3750, 5000] },
    court: "Dégâts et cadence doublés {duree} s", effet: "Dégâts et vitesse d’attaque doublés pendant {duree} s." },
  { rang: 3, icone: 57, nom: "Égide", recharge: 18,
    paliers: { duree: [1500, 2250, 3000] },
    court: "Aucun dégât pendant {duree} s", effet: "Pendant {duree} s, tu ne subis aucun dégât." },
  { rang: 4, icone: 58, nom: "Trou noir", recharge: 25,
    paliers: { degats: [320, 430, 550] },
    court: "Aspire les ennemis puis explose", effet: "Aspire les ennemis pendant 3 s, puis inflige {n} dégâts de zone." },
  { rang: 4, icone: 59, nom: "Armée d’ombres", recharge: 30,
    paliers: { partOmbre: [.2, .3, .4] },
    court: "3 doubles combattent 8 s", effet: "Pendant 8 s, 3 doubles utilisent ta dernière arme à {part} % des dégâts chacun." },
  { rang: 4, icone: 60, nom: "Arrêt du temps", recharge: 30,
    paliers: { duree: [3000, 4000, 5000] },
    court: "Fige les ennemis {duree} s", effet: "Fige les ennemis et leurs tirs pendant {duree} s. Traverse-les et attaque." },
  { rang: 4, icone: 61, nom: "Apocalypse", recharge: 35,
    paliers: { degats: [700, 950, 1200] },
    court: "Un soleil ravage tout l’écran", effet: "Après 2,3 s, le soleil inflige {n} dégâts à tous les ennemis à l’écran." },
  { rang: 5, icone: 64, nom: "Time Travel", recharge: 45,
    paliers: { degats: [1800, 2400, 3000], degatsDouble: [75, 100, 125] },
    court: "Remonte 4 s et retrouve ta vie", effet: "Tu remontes 4 s en arrière, récupères tes PV les plus élevés de ces 4 s et deviens invincible pendant 7,7 s. Tes 6 doubles infligent {tir} dégâts par tir, puis {n} dégâts à l’explosion finale." },
]).map(carte => activeAuNiveau(carte, 1));

const catalogue = [...boosts, ...passives, ...capacites, ...actives];
const valeursPassives = Object.fromEntries([...passives, ...capacites].map(carte => [carte.nom, carte.valeurs]));

function valeurPassive(scene, nom) {
  // Lit le même palier que la fiche de la carte.
  return valeursPassives[nom][(scene.competences?.[nom] || 0) - 1] || 0;
}

function avancerPassifs(scene, delta) {
  // Les délais suivent le temps de jeu, y compris les pauses et les choix de cartes.
  const temps = scene.tempsSurvie;
  const joueur = scene.joueur;
  if (joueur.aTerre) return;
  if (joueur.x !== joueur.ancienX || joueur.y !== joueur.ancienY) joueur.immobileDepuis = temps;
  joueur.ancienX = joueur.x;
  joueur.ancienY = joueur.y;
  if (scene.competences.Bastion) {
    joueur.attenteBastion = (joueur.attenteBastion || 0) + delta;
    if (joueur.attenteBastion >= 12000) joueur.bouclier = valeurPassive(scene, "Bastion");
  }
  if (scene.competences.Chronos) {
    joueur.tempsChronos = (joueur.tempsChronos || 0) + delta;
    scene.chronosActif = joueur.tempsChronos >= 15000 &&
      joueur.tempsChronos % 15000 < 1000 * valeurPassive(scene, "Chronos");
  } else scene.chronosActif = false;
  if (joueur.finMomentum <= temps) joueur.momentum = 0;
  if (joueur.echo && temps >= joueur.echo.date) {
    const { cible, degats, naissance } = joueur.echo;
    joueur.echo = null;
    if (cible.naissance === naissance && scene.competences["Balle temporelle"]) {
      blesserEnnemi(cible, degats, scene, false, { differe: true });
    }
  }
}

const nomsArmes = { epee: "Épée", batte: "Batte", pistolet: "Arme à distance" };

function tirerRang(hasard, benediction, etat) {
  // Répartit 10 000 tickets du commun au mythique. Bénédiction transfère des tickets communs aux deux derniers rangs.
  // La pitié épique adoucit les tickets, puis garantit une épique ou mieux après douze offres sans épique.
  const bonusRare = benediction || 0;
  const tickets = [3600 - 11 * bonusRare, 3300, 2200, 750, 130 + 10 * bonusRare, 20 + bonusRare];
  if (etat && etat.offresSansEpic >= 12) {
    const epique = tickets[3] + tickets[4] + tickets[5];
    let ticketEpic = Math.floor(hasard() * epique);
    if (ticketEpic < tickets[3]) return 3;
    ticketEpic -= tickets[3];
    if (ticketEpic < tickets[4]) return 4;
    return 5;
  }
  const bonus = multiplicateurEpicGacha(etat);
  for (let rang = 3; rang < tickets.length; rang++) {
    tickets[0] -= tickets[rang] * (bonus - 1);
    tickets[rang] *= bonus;
  }
  // Ici les tickets sont entiers, même quand le bonus crée des poids fractionnaires.
  let ticket = Math.floor(hasard() * 10000);
  for (let rang = 0; rang < tickets.length; rang++) {
    if (ticket < tickets[rang]) return rang;
    ticket -= tickets[rang];
  }
}

function rangCompetence(carte, prise) {
  // La première prise de Sprint est commune, la quatrième est épique.
  if (carte.nom === "Sprint") return Math.min(3, Math.max(0, prise - 1));
  return carte.rang;
}

function compatiblePassif(carte, niveaux) {
  // Les deux bonus de distance sont exclusifs.
  if (carte.nom === "Tir lointain") return !niveaux["À bout portant"];
  if (carte.nom === "À bout portant") return !niveaux["Tir lointain"];
  return true;
}

function regrouperCompetences(armes, niveaux) {
  // Écarte les cartes inutilisables avant le tirage. Chaque rang a sa propre liste.
  if (!Array.isArray(armes)) armes = [armes];
  const groupes = [[], [], [], [], [], []];
  for (const carte of catalogue) {
    if (carte.arme && !armes.includes(carte.arme)) continue;
    if (!compatiblePassif(carte, niveaux)) continue;
    if (estAuMaximum(carte, niveaux[carte.nom] || 0)) continue;
    const rang = rangCompetence(carte, (niveaux[carte.nom] || 0) + 1);
    groupes[rang].push(rang === carte.rang ? carte : { ...carte, rang });
  }
  return groupes;
}

function tirerCompetences(armes, niveaux, hasard = Math.random, etat) {
  // Chaque carte a son propre tirage de rareté, puis un tirage pondéré dans ce rang.
  const groupes = regrouperCompetences(armes, niveaux);
  const choix = [];
  for (let i = 0; i < 3; i++) {
    let rang = tirerRang(hasard, niveaux.Bénédiction, etat);
    // Si les deux dernières propositions sont des stats après un tirage tout en stats,
    // la troisième carte peut faire découvrir une capacité rare encore disponible.
    const diversifier = i === 2 && etat?.seulementStats && choix.every(carte => carte.gain);
    const capacitesRares = diversifier ? groupes[2].filter(carte => !carte.gain) : [];
    if (capacitesRares.length && rang < 2) rang = 2;

    // Cherche d’abord au même rang ou en dessous, puis au-dessus si tout est épuisé.
    while (rang > 0 && !groupes[rang].length) rang--;
    while (rang < groupes.length && !groupes[rang].length) rang++;
    if (rang === groupes.length) break;
    let groupe = groupes[rang];
    if (rang === 2 && capacitesRares.length) groupe = capacitesRares;
    if (etat?.derniereOffre?.length) {
      const nouvelles = groupe.filter(carte => !etat.derniereOffre.includes(carte.nom));
      if (nouvelles.length) groupe = nouvelles;
      else if (rang <= 1) {
        const voisines = groupes[1 - rang].filter(carte => !etat.derniereOffre.includes(carte.nom));
        if (voisines.length) groupe = voisines;
      }
    }
    const poids = [];
    for (const carte of groupe) {
      const origine = carte.arme || "universelle";
      poids.push(poidsGachaCompetence(carte, origine, niveaux, etat).poids);
    }
    const index = tirerIndicePondere(poids, hasard);
    const carte = groupe[index];
    choix.push(carte);
    // Seule la copie locale perd cette carte. Le catalogue reste intact pour le niveau suivant.
    const disponibles = groupes[carte.rang];
    disponibles.splice(disponibles.indexOf(carte), 1);
  }
  return choix;
}

function familleCarte(carte) {
  // Affiche la catégorie gacha de la carte : arme, capacité d’arme, passive, active ou boost de stats.
  if (carte.id) return "Arme";
  return nomsCategoriesGacha[categorieDeCompetence(carte, carte.arme || "universelle")];
}

function lienCarte(carte) {
  // Affiche l’arme liée à la carte, pour les capacités et boosts d’une arme précise.
  return carte.arme ? nomsArmes[carte.arme] : "";
}

function effetActif(carte, puissance = 1) {
  // Le tirage montre les dégâts de base, la fiche applique les bonus du joueur.
  let effet = carte.effet;
  if (carte.duree) effet = effet.replace("{duree}", (carte.duree / 1000).toLocaleString("fr-FR"));
  if (carte.ciblesMax) effet = effet.replace("{cibles}", carte.ciblesMax);
  if (carte.partOmbre) effet = effet.replace("{part}", Math.round(carte.partOmbre * 100));
  if (carte.degatsDouble) effet = effet.replace("{tir}", (carte.degatsDouble * puissance).toLocaleString("fr-FR"));
  if (carte.degats) effet = effet.replace("{n}", (carte.degats * puissance).toLocaleString("fr-FR"));
  if (carte.perteRebond) effet = effet.replace("{perte}", (carte.perteRebond * puissance).toLocaleString("fr-FR"));
  if (carte.brulure) {
    effet = effet.replace("{brulures}", carte.brulures);
    effet = effet.replace("{brulure}", (carte.brulure * puissance).toLocaleString("fr-FR"));
  }
  return effet;
}

function resumerEffet(carte, niveau) {
  // Donne la phrase courte de la carte. Le détail complet se lit dans l’inventaire.
  if (carte.recharge) return effetActif({ ...activeAuNiveau(carte, niveau), effet: carte.court });
  // Une statistique annonce ce que ce choix ajoute, une capacité sa valeur au niveau proposé.
  return decrireEffet({ ...carte, effet: carte.court }, carte.gain ? 1 : niveau);
}

function decrireEffet(carte, quantite) {
  // Montre le gain d’une carte au tirage et le cumul dans l’inventaire.
  if (carte.valeurs) {
    const valeur = carte.valeurs[quantite - 1];
    return carte.effet.replaceAll("{n}", valeur).replace("{max}", valeur * (carte.cumuls || 1));
  }
  if (carte.gain) return carte.effet.replaceAll("{n}", carte.gain * quantite);
  if (carte.recharge) return effetActif(activeAuNiveau(carte, quantite)) + " Recharge de base de " + carte.recharge + " s.";
  return carte.effet;
}

function preparerCompetences(scene) {
  // Prépare l’inventaire et les choix gagnés en montant de niveau.
  const niveaux = {};
  const invite = scene.coop?.hote === false;
  scene.etatGacha = creerEtatGacha();
  scene.secondeVieUtilisee = false;
  // Phaser réutilise la scène quand le joueur relance une partie.
  scene.prochainVampire = 0;
  scene.tempsAimant = 0;
  scene.competences = niveaux;
  let choixRestants = 0;
  let selection = 0;
  let nettoyerTirage;
  const menu = document.querySelector("dialog");
  const titre = document.querySelector("#titre");
  const choix = document.querySelector("#choix");
  const acquises = document.querySelector("#acquises");
  const basculer = document.querySelector("#basculer");
  const fermer = document.querySelector("#fermer");
  const annonceNiveau = document.querySelector("#montee-niveau");
  let minuterieAnnonce;
  let annonceNiveauEnCours = false;
  let arreterAnnonce = Object;
  annonceNiveau.hidden = true;
  choix.replaceChildren();

  scene.afficherRecap = (conteneur) => {
    // Conserve un résumé compact pour la pause et la fin de partie.
    conteneur.replaceChildren();
    for (const carte of [...scene.armesPossedees, ...catalogue]) {
      const niveau = niveaux[carte.nom];
      if (!carte.id && !niveau) continue;

      const ligne = document.createElement("div");
      const rarete = raretes[rangCompetence(carte, niveau)];
      const nom = document.createElement(carte.id ? "span" : "strong");
      nom.style.color = rarete.couleur;
      const libelles = [carte.nom, familleCarte(carte)];
      if (carte.arme) libelles.push(lienCarte(carte));
      libelles.push(rarete.nom);
      nom.textContent = libelles.join(" · ");
      if (carte.niveauMax) {
        nom.textContent += " ×" + niveau;
        if (carte.niveauMax) nom.textContent += "/" + carte.niveauMax;
      }

      ligne.append(nom);
      if (carte.id) ligne.append(document.createElement("br"));
      let effet = carte.id ? detailsArme(scene, carte) : decrireEffet(carte, niveau);
      if (carte.nom === "Seconde vie") {
        if (scene.secondeVieUtilisee) effet = "Déjà utilisée";
        if (scene.membres) {
          const restants = scene.membres.filter(membre => !membre.secondeVieUtilisee);
          effet = restants.length ? "Disponible pour " + restants.map(membre => "J" + membre.numero).join(" et ") : "Déjà utilisée";
        }
      }
      ligne.append(effet);
      conteneur.append(ligne);
    }
    if (conteneur.childElementCount === 0) {
      conteneur.textContent = "Aucune compétence apprise. Ramasse les cristaux pour monter de niveau.";
    }
  };

  function afficherIndicateurs(visible) {
    // Ces éléments sont dessinés par Phaser derrière les commandes du tirage.
    for (const indicateur of [scene.barreVie, scene.etatActives]) {
      if (scene.coop && indicateur === scene.barreVie) continue;
      indicateur.setVisible(visible);
    }
  }

  scene.ajouterRecompense = (competence) => {
    // Applique la récompense de la même façon au tirage et dans la console de test.
    if (competence.id) {
      scene.obtenirArme(competence);
    } else {
      const niveau = niveaux[competence.nom] || 0;
      if (!compatiblePassif(competence, niveaux) || estAuMaximum(competence, niveau)) return;
      niveaux[competence.nom] = niveau + 1;
      if (competence.recharge && niveau === 0 && scene.equipees.length < 3) {
        equiperActive(scene, competence, scene.equipees.length);
      }
    }
    if (competence.nom === "Vitalité") {
      for (const membre of scene.membres || [scene.joueur]) {
        membre.pvMax += competence.gain;
        if (!membre.aTerre) membre.pv += competence.gain;
      }
      dessinerBarreVie(scene.barreVie, scene.joueur.pv, scene.joueur.pvMax);
    }
  };

  function apprendre(competence) {
    // Applique la carte et passe au niveau suivant si plusieurs choix sont en attente.
    scene.ajouterRecompense(competence);
    choix.replaceChildren();
    choixRestants--;
    if (choixRestants > 0) {
      afficher(false);
    } else {
      afficherIndicateurs(true);
      menu.close();
    }
  }

  function ouvrirMenu() {
    // Garde la partie en pause quand on change de vue.
    if (menu.open) return;
    if (!invite) scene.scene.pause();
    menu.showModal();
  }

  function annoncerMonteeNiveau() {
    // Fête le nouveau niveau puis s’efface vers les cartes en rotation.
    window.clearTimeout(minuterieAnnonce);
    arreterAnnonce();
    annonceNiveauEnCours = true;
    annonceNiveau.classList.remove("sortie");
    annonceNiveau.hidden = false;
    choix.replaceChildren();
    choix.hidden = true;
    acquises.hidden = true;
    basculer.hidden = true;
    fermer.hidden = true;
    ouvrirMenu();
    const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    arreterAnnonce = lancerAnnonceNiveau(scene, annonceNiveau, reduit);
    minuterieAnnonce = window.setTimeout(() => {
      // Lance les cartes pendant que l’annonce s’efface.
      annonceNiveau.classList.add("sortie");
      annonceNiveauEnCours = false;
      afficher(false);
      minuterieAnnonce = window.setTimeout(() => {
        // Masque l’annonce après la transition vers les cartes.
        arreterAnnonce();
        annonceNiveau.hidden = true;
        annonceNiveau.classList.remove("sortie");
      }, reduit ? 120 : 220);
    }, reduit ? 700 : finNiveau);
  }

  scene.proposerCompetences = (gains) => {
    // Chaque niveau gagné donne un choix, même après avoir appris toutes les capacités.
    choixRestants = gains;
    if (choixRestants > 0) {
      afficherIndicateurs(false);
      annoncerMonteeNiveau();
    }
  };

  if (invite) {
    scene.ouvrirOffre = message => {
      // Ne construit les cartes distantes qu’à partir du catalogue local.
      const cartes = lireOffreDuo(message, niveaux);
      if (!cartes || message.id <= scene.coop.dernierVote) return;
      scene.coop.dernierVote = message.id;
      if (pause.open) pause.close();
      commencerVote(scene, cartes, message.id);
      choixRestants = 1;
      choix.replaceChildren();
      afficher(false);
    };
    scene.fermerOffre = message => {
      // L’hôte ferme les deux menus après avoir montré le résultat.
      if (!scene.coop.vote || message.id !== scene.coop.vote.id) return;
      terminerVote(scene);
      choixRestants = 0;
      choix.replaceChildren();
      menu.close();
    };
  }

  function afficherChoix() {
    // Conserve les mêmes propositions tant que le joueur n’en a pas choisi une.
    if (choix.childElementCount > 0) return;
    selection = 0;
    let cartes;
    if (invite) {
      cartes = scene.coop.vote.cartes;
    } else {
      const armes = scene.armesPossedees.flatMap(arme => arme.compatibilites);
      cartes = tirerCompetences(armes, niveaux, Math.random, scene.etatGacha);
      if (!cartes.length) {
        choixRestants = 0;
        afficherIndicateurs(true);
        menu.close();
        return;
      }
      noterOffreGacha(scene.etatGacha, cartes);
      if (scene.coop) commencerVote(scene, cartes, ++scene.coop.dernierVote, apprendre);
    }
    for (const competence of cartes) {
      const bouton = creerCarte(competence, scene);
      bouton.onfocus = () => {
        // Retrouve la carte choisie après un détour par l’inventaire.
        selection = cartes.indexOf(competence);
      };
      bouton.onclick = () => {
        // Attend que les trois rouleaux soient arrêtés avant tout choix ou vote.
        if (choix.classList.contains("tirage")) return;
        if (scene.coop) voterDuo(scene, cartes.indexOf(competence));
        else apprendre(competence);
      };
      choix.append(bouton);
    }
    nettoyerTirage = animerTirage(choix, cartes, scene.sound.context);
  }

  function afficher(voirInventaire) {
    // Passe d’une vue à l’autre sans reprendre la partie entre les deux.
    choix.hidden = voirInventaire;
    acquises.hidden = !voirInventaire;
    basculer.hidden = choixRestants === 0 || invite || scene.coop?.vote?.votes[0] != null;
    fermer.hidden = choixRestants > 0;
    if (voirInventaire) {
      if (nettoyerTirage) nettoyerTirage();
      titre.textContent = "Inventaire";
      basculer.textContent = "Retour au choix";
      afficherInventaire(scene);
    } else {
      basculer.textContent = "Inventaire (I)";
      afficherChoix();
      if (!choixRestants) return;
      titre.textContent = scene.coop ? "Vote pour une compétence" : "Choisis une compétence";
    }
    ouvrirMenu();
    if (voirInventaire) {
      document.querySelector("#collection").scrollTop = 0;
      acquises.querySelector("button").focus({ preventScroll: true });
    } else {
      choix.children[selection].focus();
    }
  }

  menu.oncancel = (event) => {
    // Échap peut quitter l’inventaire mais ne doit pas abandonner un niveau gagné.
    const voteVisible = scene.coop?.vote && !choix.hidden;
    if (annonceNiveauEnCours || voteVisible || choix.classList.contains("tirage")) return event.preventDefault();
    if (choixRestants > 0) {
      event.preventDefault();
      afficher(false);
    }
  };
  scene.input.keyboard.on("keydown", (event) => {
    // En jeu, I ouvre directement l’inventaire de cette partie.
    if (invite || event.key.toLowerCase() !== "i" || event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
    if (annonceNiveauEnCours || scene.estMort || !scene.scene.isActive() || document.querySelector("dialog[open]")) return;
    afficher(true);
  });
  basculer.onclick = () => {
    // Affiche l’autre vue du menu, une fois l’annonce terminée.
    if (annonceNiveauEnCours || choix.classList.contains("tirage")) return;
    afficher(acquises.hidden);
  };
  fermer.onclick = () => {
    // Ferme l’inventaire ouvert pendant la partie.
    if (annonceNiveauEnCours) return;
    menu.close();
  };
  menu.onclose = () => {
    // La pause peut déjà être ouverte quand le navigateur signale la fermeture.
    if (!invite && !document.querySelector("dialog[open]")) scene.scene.resume();
  };
  menu.onkeydown = (event) => {
    // Pendant la pause, I alterne entre le choix et l’inventaire.
    if (annonceNiveauEnCours || choix.classList.contains("tirage")) {
      event.stopPropagation();
      return event.preventDefault();
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.repeat && (event.key === "Enter" || event.key === " ")) return event.preventDefault();
    const suivant = event.key === "ArrowRight" || event.key === "ArrowDown";
    const precedent = event.key === "ArrowLeft" || event.key === "ArrowUp";
    if ((suivant || precedent) && (!acquises.hidden || !choix.hidden)) {
      event.preventDefault();
      event.stopPropagation();
      if (!acquises.hidden) return parcourirInventaire(event.key);
      if (event.repeat) return;
      document.body.classList.add("au-clavier");
      const nombre = choix.childElementCount;
      const index = (selection + (suivant ? 1 : -1) + nombre) % nombre;
      choix.children[index].focus();
      return;
    }
    if (event.repeat) return;
    const place = touchesActives.indexOf(event.key.toUpperCase());
    if (!acquises.hidden && place !== -1) {
      // L’inventaire permet d’équiper le sort sélectionné sans le lancer.
      event.stopPropagation();
      acquises.querySelectorAll(".affectation button")[place]?.click();
      return;
    }
    if (scene.coop?.vote && (invite || scene.coop.vote.votes[0] !== null)) return;
    if (event.key === "Escape" && choixRestants > 0) {
      event.preventDefault();
      afficher(false);
    } else if (event.key.toLowerCase() === "i") {
      // Empêche le raccourci de la partie de rouvrir aussitôt l’inventaire.
      event.stopPropagation();
      if (choixRestants > 0) {
        afficher(acquises.hidden);
      } else {
        menu.close();
      }
    }
  };
  scene.events.once("shutdown", () => {
    // Annule l’annonce si la partie se termine pendant son affichage.
    if (scene.coop?.vote) terminerVote(scene);
    nettoyerTirage?.();
    window.clearTimeout(minuterieAnnonce);
    arreterAnnonce();
    annonceNiveauEnCours = false;
    annonceNiveau.classList.remove("sortie");
    annonceNiveau.hidden = true;
  });
}
