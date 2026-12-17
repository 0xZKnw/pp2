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
  { niveauMax: 4, rang: 0, icone: 0, nom: "Sprint", gain: 15, effet: "+{n} % de vitesse de déplacement hors dash." },
  { rang: 0, icone: 1, nom: "Vitalité", gain: 10, effet: "+{n} PV max. Chaque prise te rend aussi 10 PV." },
  { rang: 0, icone: 2, nom: "Puissance", gain: 7, effet: "+{n} % des dégâts de base de chaque arme." },
  { niveauMax: 3, rang: 1, icone: 3, nom: "Ruée", gain: 25, effet: "+{n} % de vitesse pendant le dash. La distance reste la même." },
  { niveauMax: 4, rang: 1, icone: 4, nom: "Aimant", gain: 24, effet: "+{n} px de portée pour ramasser les cristaux." },
  { niveauMax: 4, rang: 1, icone: 5, nom: "Recharge rapide", gain: 25, effet: "+{n} % de vitesse de recharge du dash." },
  { niveauMax: 4, rang: 2, icone: 6, nom: "Agilité", gain: 20, effet: "+{n} % de cadence pour toutes les armes." },
  { niveauMax: 3, rang: 2, icone: 7, nom: "Dash prolongé", gain: 60, effet: "Ton dash parcourt {n} px de plus." },
  { niveauMax: 5, rang: 2, arme: "epee", icone: 9, nom: "Tranchant", gain: 15, effet: "+{n} % des dégâts de base de l’épée et de ses vagues." },
  { niveauMax: 3, rang: 2, arme: "epee", icone: 10, nom: "Knockback", gain: 50, effet: "Les coups de mêlée repoussent les ennemis {n} % plus vite." },
  { niveauMax: 5, rang: 1, icone: 62, nom: "Concentration", gain: 10, effet: "+{n} % de vitesse de recharge pour tes compétences actives." },
  { rang: 2, icone: 63, nom: "Amplification", gain: 15, effet: "+{n} % de dégâts pour tes compétences actives." },
]);

const passives = definirCartes("passive", 1, [
  { rang: 2, icone: 11, nom: "Réflexes", effet: "Après un coup reçu, tu es invincible pendant 1 s au lieu de 0,5 s." },
  { rang: 2, icone: 12, nom: "Secouriste", effet: "Tu récupères 5 PV à chaque niveau gagné." },
  { rang: 2, icone: 13, nom: "Carapace", effet: "Tu subis 2 dégâts de moins par coup, avec un minimum de 1." },
  { rang: 2, icone: 14, nom: "Élan", effet: "Tu récupères 2 PV au début de chaque dash." },
  { rang: 2, icone: 15, nom: "Savoir", effet: "Chaque cristal rapporte 20 % d’XP en plus." },
  { rang: 3, icone: 16, nom: "Vampire", effet: "Toutes les 5 éliminations, tu récupères 3 PV." },
  { rang: 3, icone: 17, nom: "Adrénaline", effet: "À 30 % de tes PV ou moins, tu infliges le double de dégâts." },
  { rang: 3, icone: 18, nom: "Esquive", effet: "Tu es invincible pendant le dash." },
  { rang: 3, icone: 19, nom: "Chasseur", effet: "Tu infliges le double de dégâts aux tireurs." },
  { rang: 4, icone: 20, nom: "Bénédiction", effet: "Tes chances de tirer une compétence légendaire ou mythique doublent." },
  { rang: 4, icone: 21, nom: "Seconde vie", effet: "Une fois par partie, un coup fatal te rend tous tes PV." },
  { rang: 4, icone: 22, nom: "Exécution", effet: "Après un impact, tout ennemi à 10 % de ses PV ou moins est éliminé." },
  { rang: 4, icone: 23, nom: "Bastion", effet: "Tu subis 50 % de dégâts en moins, arrondis au supérieur." },
  { rang: 5, icone: 24, nom: "Supernova", effet: "Au départ du dash, tu infliges 100 dégâts aux ennemis dans un rayon de 200 px." },
  { rang: 5, icone: 25, nom: "Chronos", effet: "Les ennemis et leurs projectiles se déplacent deux fois moins vite." },
]);

const capacites = definirCartes("capaciteArme", 1, [
  { arme: "epee", rang: 2, icone: 26, nom: "Onde de choc", effet: "Tous les 3 coups d’épée, une vague part vers l’ennemi le plus proche." },
  { arme: "epee", rang: 2, icone: 27, nom: "Brise-garde", effet: "Un coup de mêlée inflige 20 % de dégâts en plus à une cible qui a tous ses PV." },
  { arme: "epee", rang: 3, icone: 28, nom: "Contre-attaque", effet: "Tes épées et battes renvoient les tirs des ennemis ordinaires vers la cible la plus proche." },
  { arme: "epee", rang: 3, icone: 29, nom: "Bourrasque", effet: "Après un coup de mêlée, les ennemis reculent pendant 0,36 s au lieu de 0,18 s." },
  { arme: "epee", rang: 4, icone: 30, nom: "Lames fantômes", effet: "Deux lames tournent autour de toi et frappent les ennemis sur leur passage." },
  { arme: "epee", rang: 4, icone: 31, nom: "Lame jumelle", effet: "À chaque coup d’épée, une lame frappe derrière toi. Sur une arme double, +20 % de dégâts." },
  { arme: "epee", rang: 5, icone: 32, nom: "Excalibur", effet: "Ton épée frappe tout autour de toi à chaque coup." },
  { arme: "epee", rang: 5, icone: 33, nom: "Tempête", effet: "Tous les 3 coups d’épée, tu projettes 8 vagues autour de toi." },

  { arme: "pistolet", rang: 2, icone: 34, nom: "Tir arrière", effet: "À chaque tir, une balle supplémentaire part derrière toi." },
  { arme: "pistolet", rang: 2, icone: 35, nom: "Tir lointain", effet: "Chaque balle inflige 30 % de dégâts en plus à partir de 300 px." },
  { arme: "pistolet", rang: 3, icone: 36, nom: "Double détente", effet: "Un deuxième tir vise la cible avec 60 % des dégâts." },
  { arme: "pistolet", rang: 3, icone: 37, nom: "Balle lourde", effet: "Chaque balle immobilise sa cible pendant 0,4 s." },
  { arme: "pistolet", rang: 4, icone: 38, nom: "Jugement", effet: "Une balle inflige 40 % de dégâts en plus si sa cible a tous ses PV." },
  { arme: "pistolet", rang: 4, icone: 39, nom: "Rosace", effet: "Chaque tir envoie aussi 8 balles à 40 % des dégâts autour de toi." },
  { arme: "pistolet", rang: 5, icone: 40, nom: "Singularité", effet: "À l’impact, la balle principale attire les ennemis dans un rayon de 160 px." },
  { arme: "pistolet", rang: 5, icone: 41, nom: "Ricochet", effet: "Après l’impact, chaque balle peut rebondir une fois vers un autre ennemi." },

  { arme: "minigun", rang: 2, icone: 42, nom: "Gros calibre", effet: "Tes balles sont deux fois plus grosses et repoussent les ennemis touchés." },
  { arme: "minigun", rang: 2, icone: 43, nom: "Balles rapides", effet: "Tes balles se déplacent deux fois plus vite. La cadence ne change pas." },
  { arme: "minigun", rang: 3, icone: 44, nom: "Tir croisé", effet: "Chaque tir ajoute 2 balles latérales à 60 % des dégâts." },
  { arme: "minigun", rang: 3, icone: 45, nom: "Givre", effet: "Chaque balle réduit de moitié la vitesse de sa cible pendant 2 s." },
  { arme: "minigun", rang: 4, icone: 46, nom: "Frénésie", effet: "Un tir sur cinq inflige le triple de dégâts par balle." },
  { arme: "minigun", rang: 4, icone: 47, nom: "Saturation", effet: "Tous les 10 tirs, 12 balles à 40 % des dégâts partent autour de toi." },
  { arme: "minigun", rang: 5, icone: 48, nom: "Infinité", effet: "Tes balles traversent les ennemis et touchent chaque cible une seule fois." },
  { arme: "minigun", rang: 5, icone: 49, nom: "Guidage", effet: "En vol, la balle principale dévie vers l’ennemi le plus proche." },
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
    effet: "{n} dégâts à l’impact, puis {brulures} brûlures de {brulure} dégâts toutes les 0,5 s." },
  { rang: 2, icone: 51, nom: "Nova de glace", recharge: 10,
    paliers: { duree: [1200, 1600, 2000] },
    effet: "Gèle pendant {duree} s les ennemis dans un rayon de 265 px autour de toi." },
  { rang: 2, icone: 52, nom: "Éclair en chaîne", recharge: 8, perteRebond: 10,
    paliers: { degats: [60, 80, 100], ciblesMax: [4, 5, 6] },
    effet: "{n} dégâts sur la première cible, puis {perte} de moins par rebond. Jusqu’à {cibles} cibles. Dégâts divisés par deux sur les boss." },
  { rang: 2, icone: 53, nom: "Tornade", recharge: 9,
    paliers: { degats: [22, 30, 40] },
    effet: "Le tourbillon inflige {n} dégâts toutes les 0,2 s et attire les ennemis ordinaires." },
  { rang: 3, icone: 54, nom: "Vague de mammouths", recharge: 15,
    paliers: { degats: [140, 190, 240] },
    effet: "{n} dégâts par ennemi touché. Les 3 mammouths chargent et repoussent les ennemis." },
  { rang: 3, icone: 55, nom: "Pluie de météorites", recharge: 16,
    paliers: { degats: [90, 125, 165] },
    effet: "8 météorites visent les groupes ennemis. Chaque impact inflige {n} dégâts de zone." },
  { rang: 3, icone: 56, nom: "Berserker", recharge: 20,
    paliers: { duree: [2500, 3750, 5000] },
    effet: "Dégâts et vitesse d’attaque doublés pendant {duree} s." },
  { rang: 3, icone: 57, nom: "Égide", recharge: 18,
    paliers: { duree: [1500, 2250, 3000] },
    effet: "Pendant {duree} s, tu ne subis aucun dégât." },
  { rang: 4, icone: 58, nom: "Trou noir", recharge: 25,
    paliers: { degats: [320, 430, 550] },
    effet: "Aspire les ennemis pendant 3 s, puis inflige {n} dégâts de zone." },
  { rang: 4, icone: 59, nom: "Armée d’ombres", recharge: 30,
    paliers: { partOmbre: [.2, .3, .4] },
    effet: "Pendant 8 s, 3 doubles utilisent ta dernière arme à {part} % des dégâts chacun." },
  { rang: 4, icone: 60, nom: "Arrêt du temps", recharge: 30,
    paliers: { duree: [3000, 4000, 5000] },
    effet: "Fige les ennemis et leurs tirs pendant {duree} s. Traverse-les et attaque." },
  { rang: 4, icone: 61, nom: "Apocalypse", recharge: 35,
    paliers: { degats: [700, 950, 1200] },
    effet: "Après 2,3 s, le soleil inflige {n} dégâts à tous les ennemis à l’écran." },
  { rang: 5, icone: 64, nom: "Time Travel", recharge: 45,
    paliers: { degats: [1800, 2400, 3000], degatsDouble: [75, 100, 125] },
    effet: "Remonte 4 s, retrouve tes meilleurs PV et deviens invincible. Tes 6 doubles infligent {tir} dégâts par tir, puis {n} dégâts à l’explosion finale." },
]).map(carte => activeAuNiveau(carte, 1));

const catalogue = [...boosts, ...passives, ...capacites, ...actives];
const nomsArmes = { epee: "Épée", pistolet: "Pistolet", minigun: "Minigun" };

function tirerRang(hasard, benediction, etat) {
  // Répartit 10 000 tickets du commun au mythique. Bénédiction prend 55 tickets communs.
  // La pitié épique adoucit les tickets, puis garantit une épique ou mieux après douze offres sans épique.
  const tickets = benediction ? [4445, 3200, 1800, 445, 100, 10] : [4500, 3200, 1800, 445, 50, 5];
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

function regrouperCompetences(armes, niveaux) {
  // Écarte les cartes inutilisables avant le tirage. Chaque rang a sa propre liste.
  if (!Array.isArray(armes)) armes = [armes];
  const groupes = [[], [], [], [], [], []];
  for (const carte of catalogue) {
    if (carte.arme && !armes.includes(carte.arme)) continue;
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

function decrireEffet(carte, quantite) {
  // Montre le gain d’une carte au tirage et le cumul dans l’inventaire.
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
  scene.competences = niveaux;
  let choixRestants = 0;
  let selection = 0;
  let passerTirage;
  const menu = document.querySelector("dialog");
  const titre = document.querySelector("#titre");
  const choix = document.querySelector("#choix");
  const acquises = document.querySelector("#acquises");
  const basculer = document.querySelector("#basculer");
  const fermer = document.querySelector("#fermer");
  const annonceNiveau = document.querySelector("#montee-niveau");
  let minuterieAnnonce;
  let annonceNiveauEnCours = false;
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
      if (carte.gain || carte.recharge) {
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
    for (const indicateur of [scene.barreVie, scene.inventaireArmes, scene.indicateurDash, scene.etatActives]) {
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
      if (estAuMaximum(competence, niveau)) return;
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
    // Affiche « Niveau supérieur » puis s’efface vers les cartes en rotation.
    window.clearTimeout(minuterieAnnonce);
    annonceNiveauEnCours = true;
    annonceNiveau.classList.remove("sortie");
    // Réécrit le texte pour que les lecteurs d’écran annoncent la zone affichée.
    annonceNiveau.textContent = "";
    annonceNiveau.hidden = false;
    annonceNiveau.textContent = "Niveau supérieur";
    choix.replaceChildren();
    choix.hidden = true;
    acquises.hidden = true;
    basculer.hidden = true;
    fermer.hidden = true;
    ouvrirMenu();
    const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    minuterieAnnonce = window.setTimeout(() => {
      // Lance les cartes pendant que l’annonce s’efface.
      annonceNiveau.classList.add("sortie");
      annonceNiveauEnCours = false;
      afficher(false);
      minuterieAnnonce = window.setTimeout(() => {
        // Masque le texte après la transition vers les cartes.
        annonceNiveau.hidden = true;
        annonceNiveau.classList.remove("sortie");
      }, reduit ? 120 : 220);
    }, reduit ? 400 : 900);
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
        // Un premier clic pendant le tirage révèle les trois cartes sans en choisir une.
        if (choix.classList.contains("tirage")) {
          passerTirage();
          return;
        }
        if (scene.coop) voterDuo(scene, cartes.indexOf(competence));
        else apprendre(competence);
      };
      choix.append(bouton);
    }
    passerTirage = animerTirage(choix, cartes, scene.sound.context);
  }

  function afficher(voirInventaire) {
    // Passe d’une vue à l’autre sans reprendre la partie entre les deux.
    choix.hidden = voirInventaire;
    acquises.hidden = !voirInventaire;
    basculer.hidden = choixRestants === 0 || invite || scene.coop?.vote?.votes[0] != null;
    fermer.hidden = choixRestants > 0;
    if (voirInventaire) {
      if (passerTirage) passerTirage();
      titre.textContent = "Inventaire";
      basculer.textContent = "Retour au choix";
      afficherInventaire(scene);
    } else {
      basculer.textContent = "Inventaire (I)";
      afficherChoix();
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
    if (annonceNiveauEnCours || (scene.coop?.vote && !choix.hidden)) {
      event.preventDefault();
      return;
    }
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
    if (annonceNiveauEnCours) return;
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
    if (annonceNiveauEnCours) {
      event.preventDefault();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.repeat && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      return;
    }
    const suivant = event.key === "ArrowRight" || event.key === "ArrowDown";
    const precedent = event.key === "ArrowLeft" || event.key === "ArrowUp";
    if ((suivant || precedent) && (!acquises.hidden || !choix.hidden)) {
      event.preventDefault();
      event.stopPropagation();
      if (!acquises.hidden) {
        parcourirInventaire(event.key);
        return;
      }
      if (event.repeat) return;
      if (choix.classList.contains("tirage")) passerTirage();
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
    passerTirage?.();
    window.clearTimeout(minuterieAnnonce);
    annonceNiveauEnCours = false;
    annonceNiveau.classList.remove("sortie");
    annonceNiveau.hidden = true;
  });
}
