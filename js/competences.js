const raretes = [
  { nom: "Commune", poids: 45, couleur: "#eeeeee" },
  { nom: "Peu commune", poids: 28, couleur: "#88dc9c" },
  { nom: "Rare", poids: 15, couleur: "#86c4ff" },
  { nom: "Épique", poids: 8, couleur: "#d5a4ff" },
  { nom: "Légendaire", poids: 3.5, couleur: "#ffc568" },
  { nom: "Mythique", poids: 0.5, couleur: "#ff8080" },
];

// Les icônes de rouleaux.png sont numérotées de gauche à droite, dix par ligne.
const boosts = [
  { categorie: "boostStat", niveauMax: null, rang: 0, icone: 0, nom: "Sprint", gain: 15, stat: "% de vitesse" },
  { categorie: "boostStat", niveauMax: null, rang: 0, icone: 1, nom: "Vitalité", gain: 10, stat: "PV max" },
  { categorie: "boostStat", niveauMax: null, rang: 0, icone: 2, nom: "Puissance", gain: 3, stat: "dégâts par impact" },
  { categorie: "boostStat", niveauMax: null, rang: 1, icone: 3, nom: "Ruée", gain: 25, stat: "% de vitesse du dash" },
  { categorie: "boostStat", niveauMax: null, rang: 1, icone: 4, nom: "Aimant", gain: 24, stat: "px d’attraction des cristaux" },
  { categorie: "boostStat", niveauMax: null, rang: 1, icone: 5, nom: "Recharge rapide", gain: 25, stat: "% de vitesse de recharge du dash" },
  { categorie: "boostStat", niveauMax: null, rang: 2, icone: 6, nom: "Agilité", gain: 20, stat: "% de vitesse d’attaque" },
  { categorie: "boostStat", niveauMax: null, rang: 2, icone: 7, nom: "Dash prolongé", gain: 60, stat: "px de dash" },
  { categorie: "boostStat", niveauMax: null, rang: 2, arme: "epee", icone: 8, nom: "Grande lame", gain: 30, stat: "% de portée de lame" },
  { categorie: "boostStat", niveauMax: null, rang: 2, arme: "epee", icone: 9, nom: "Tranchant", gain: 15, stat: "dégâts à l’épée" },
  { categorie: "boostStat", niveauMax: null, rang: 2, arme: "epee", icone: 10, nom: "Knockback", gain: 50, stat: "% de vitesse de recul" },
];

const passives = [
  { categorie: "passive", niveauMax: 1, rang: 2, icone: 11, nom: "Réflexes", effet: "1 s d’invulnérabilité après un coup reçu" },
  { categorie: "passive", niveauMax: 1, rang: 2, icone: 12, nom: "Secouriste", effet: "Récupère 5 PV à chaque montée de niveau" },
  { categorie: "passive", niveauMax: 1, rang: 2, icone: 13, nom: "Carapace", effet: "Réduit chaque coup reçu de 2 dégâts, minimum 1" },
  { categorie: "passive", niveauMax: 1, rang: 2, icone: 14, nom: "Élan", effet: "Récupère 2 PV au départ du dash" },
  { categorie: "passive", niveauMax: 1, rang: 2, icone: 15, nom: "Savoir", effet: "Chaque cristal rapporte 12 XP au lieu de 10" },
  { categorie: "passive", niveauMax: 1, rang: 3, icone: 16, nom: "Vampire", effet: "Récupère 3 PV toutes les 5 éliminations" },
  { categorie: "passive", niveauMax: 1, rang: 3, icone: 17, nom: "Adrénaline", effet: "Dégâts doublés à 30 % de vie ou moins" },
  { categorie: "passive", niveauMax: 1, rang: 3, icone: 18, nom: "Esquive", effet: "Invulnérable pendant le dash" },
  { categorie: "passive", niveauMax: 1, rang: 3, icone: 19, nom: "Chasseur", effet: "Dégâts doublés contre les tireurs" },
  { categorie: "passive", niveauMax: 1, rang: 4, icone: 20, nom: "Bénédiction", effet: "Double les chances de légendaire et de mythique" },
  { categorie: "passive", niveauMax: 1, rang: 4, icone: 21, nom: "Seconde vie", effet: "Survis à un coup mortel avec tous tes PV, une fois par partie" },
  { categorie: "passive", niveauMax: 1, rang: 4, icone: 22, nom: "Exécution", effet: "Achève les ennemis à 10 % de vie ou moins après un impact" },
  { categorie: "passive", niveauMax: 1, rang: 4, icone: 23, nom: "Bastion", effet: "Un coup ne peut pas te coûter plus de 8 PV" },
  { categorie: "passive", niveauMax: 1, rang: 5, icone: 24, nom: "Supernova", effet: "Chaque dash inflige 100 dégâts dans un rayon de 200 px au départ" },
  { categorie: "passive", niveauMax: 1, rang: 5, icone: 25, nom: "Chronos", effet: "Divise par deux la vitesse des ennemis et de leurs projectiles" },
];

const capacites = [
  { categorie: "capaciteArme", niveauMax: 1, arme: "epee", rang: 2, icone: 26, nom: "Onde de choc", effet: "Chaque troisième coup lance une vague vers la cible" },
  { categorie: "capaciteArme", niveauMax: 1, arme: "epee", rang: 2, icone: 27, nom: "Brise-garde", effet: "La lame double ses dégâts sur les ennemis à pleine vie" },
  { categorie: "capaciteArme", niveauMax: 1, arme: "epee", rang: 3, icone: 28, nom: "Contre-attaque", effet: "La lame renvoie les tirs vers l’ennemi le plus proche" },
  { categorie: "capaciteArme", niveauMax: 1, arme: "epee", rang: 3, icone: 29, nom: "Bourrasque", effet: "Les ennemis frappés reculent deux fois plus longtemps" },
  { categorie: "capaciteArme", niveauMax: 1, arme: "epee", rang: 4, icone: 30, nom: "Lames fantômes", effet: "Deux épées supplémentaires tournent autour de toi" },
  { categorie: "capaciteArme", niveauMax: 1, arme: "epee", rang: 4, icone: 31, nom: "Lame jumelle", effet: "Une deuxième lame frappe dans ton dos à chaque coup" },
  { categorie: "capaciteArme", niveauMax: 1, arme: "epee", rang: 5, icone: 32, nom: "Excalibur", effet: "Chaque coup balaie 360° autour de toi" },
  { categorie: "capaciteArme", niveauMax: 1, arme: "epee", rang: 5, icone: 33, nom: "Tempête", effet: "Chaque troisième coup lance 8 vagues autour de toi" },

  { categorie: "capaciteArme", niveauMax: 1, arme: "pistolet", rang: 2, icone: 34, nom: "Tir arrière", effet: "Une balle supplémentaire part dans ton dos" },
  { categorie: "capaciteArme", niveauMax: 1, arme: "pistolet", rang: 2, icone: 35, nom: "Tir lointain", effet: "Dégâts doublés si la cible est à 300 px ou plus du départ" },
  { categorie: "capaciteArme", niveauMax: 1, arme: "pistolet", rang: 3, icone: 36, nom: "Double détente", effet: "Tire deux balles vers la cible au lieu d’une" },
  { categorie: "capaciteArme", niveauMax: 1, arme: "pistolet", rang: 3, icone: 37, nom: "Balle lourde", effet: "Chaque impact immobilise sa cible pendant 0,4 s" },
  { categorie: "capaciteArme", niveauMax: 1, arme: "pistolet", rang: 4, icone: 38, nom: "Jugement", effet: "Dégâts doublés sur les ennemis à pleine vie" },
  { categorie: "capaciteArme", niveauMax: 1, arme: "pistolet", rang: 4, icone: 39, nom: "Rosace", effet: "Ajoute une couronne de 8 balles à chaque tir" },
  { categorie: "capaciteArme", niveauMax: 1, arme: "pistolet", rang: 5, icone: 40, nom: "Singularité", effet: "La balle principale attire les ennemis dans un rayon de 160 px" },
  { categorie: "capaciteArme", niveauMax: 1, arme: "pistolet", rang: 5, icone: 41, nom: "Ricochet", effet: "Chaque balle rebondit une fois vers un autre ennemi" },

  { categorie: "capaciteArme", niveauMax: 1, arme: "minigun", rang: 2, icone: 42, nom: "Gros calibre", effet: "Double la taille des balles et repousse les cibles" },
  { categorie: "capaciteArme", niveauMax: 1, arme: "minigun", rang: 2, icone: 43, nom: "Balles rapides", effet: "Double la vitesse des balles" },
  { categorie: "capaciteArme", niveauMax: 1, arme: "minigun", rang: 3, icone: 44, nom: "Tir croisé", effet: "Ajoute deux balles en éventail" },
  { categorie: "capaciteArme", niveauMax: 1, arme: "minigun", rang: 3, icone: 45, nom: "Givre", effet: "Chaque impact ralentit la cible de moitié pendant 2 s" },
  { categorie: "capaciteArme", niveauMax: 1, arme: "minigun", rang: 4, icone: 46, nom: "Frénésie", effet: "Chaque cinquième salve inflige des dégâts triples" },
  { categorie: "capaciteArme", niveauMax: 1, arme: "minigun", rang: 4, icone: 47, nom: "Saturation", effet: "Chaque dixième salve ajoute 12 balles autour de toi" },
  { categorie: "capaciteArme", niveauMax: 1, arme: "minigun", rang: 5, icone: 48, nom: "Infinité", effet: "Les balles traversent tous les ennemis" },
  { categorie: "capaciteArme", niveauMax: 1, arme: "minigun", rang: 5, icone: 49, nom: "Guidage", effet: "Les balles corrigent leur trajectoire vers la cible la plus proche" },
];

const catalogue = [...boosts, ...passives, ...capacites];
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
  let ticket = Math.floor(hasard() * 10000);
  for (let rang = 0; rang < tickets.length; rang++) {
    if (ticket < tickets[rang]) return rang;
    ticket -= tickets[rang];
  }
}

function tirerCompetences(armes, niveaux, hasard = Math.random, etat) {
  // Regroupe les cartes disponibles avant de tirer trois raretés indépendantes.
  if (!Array.isArray(armes)) armes = [armes];
  const groupes = [[], [], [], [], [], []];
  for (const carte of catalogue) {
    if (carte.arme && !armes.includes(carte.arme)) continue;
    if (estAuMaximum(carte, niveaux[carte.nom] || 0)) continue;
    groupes[carte.rang].push(carte);
  }

  const choix = [];
  for (let i = 0; i < 3; i++) {
    let rang = tirerRang(hasard, niveaux.Bénédiction, etat);
    // Descend sans rendre les cartes rares plus fréquentes. Trois boosts communs restent cumulables.
    while (groupes[rang].length === 0) {
      rang--;
    }
    const groupe = groupes[rang];
    const poids = [];
    let total = 0;
    for (const carte of groupe) {
      const valeur = poidsGachaCompetence(carte, carte.arme || "universelle", niveaux, etat).poids;
      poids.push(valeur);
      total += valeur;
    }
    let ticket = hasard() * total;
    let index = 0;
    while (index < groupe.length - 1 && ticket >= poids[index]) {
      ticket -= poids[index];
      index++;
    }
    choix.push(groupe[index]);
    groupe.splice(index, 1);
  }
  return choix;
}

function familleCarte(carte) {
  // Affiche la catégorie gacha de la carte : arme, capacité d’arme, passive, active ou boost de stats.
  // Le symbole infini signale les boosts sans plafond, cumulables à chaque prise.
  if (carte.id) return "Arme";
  const categorie = nomsCategoriesGacha[categorieDeCompetence(carte, carte.arme || "universelle")];
  return carte.niveauMax === null ? categorie + " ∞" : categorie;
}

function lienCarte(carte) {
  // Affiche l’arme liée à la carte, pour les capacités et boosts d’une arme précise.
  return carte.arme ? nomsArmes[carte.arme] : "";
}

function decrireEffet(carte, quantite) {
  // Montre le gain d’une carte au tirage et le cumul dans l’inventaire.
  if (carte.nom === "Vitalité" && quantite === 1) return "+10 PV max et soin de 10 PV";
  if (carte.gain) return "+" + carte.gain * quantite + " " + carte.stat;
  return carte.effet;
}

function preparerCompetences(scene) {
  // Prépare l’inventaire et les choix gagnés en montant de niveau.
  const niveaux = {};
  scene.etatGacha = creerEtatGacha();
  scene.secondeVieUtilisee = false;
  scene.competences = niveaux;
  let choixRestants = 0;
  let passerTirage;
  const palier = document.querySelector("#palier");
  const inventaire = document.querySelector("#inventaire");
  const menu = document.querySelector("dialog");
  const titre = document.querySelector("#titre");
  const choix = document.querySelector("#choix");
  const acquises = document.querySelector("#acquises");
  const basculer = document.querySelector("#basculer");
  const fermer = document.querySelector("#fermer");
  choix.replaceChildren();

  function afficherInventaire(conteneur = acquises) {
    // Regroupe chaque compétence apprise sur une ligne avec son effet total.
    conteneur.replaceChildren();
    for (const objet of scene.armesPossedees) {
      const ligne = document.createElement("div");
      const rarete = raretes[objet.rang];
      ligne.style.color = rarete.couleur;
      ligne.textContent = objet.nom + " · " + familleCarte(objet) + " · " + rarete.nom + " · " + detailsArme(scene, objet);
      conteneur.append(ligne);
    }
    for (const competence of catalogue) {
      const niveau = niveaux[competence.nom];
      if (niveau) {
        const ligne = document.createElement("div");
        const nom = document.createElement("strong");
        nom.style.color = raretes[competence.rang].couleur;
        nom.textContent = competence.nom + " · " + familleCarte(competence) + (lienCarte(competence) ? " · " + lienCarte(competence) : "") + " · " + raretes[competence.rang].nom;
        if (competence.gain) nom.textContent += " ×" + niveau;
        let effet = decrireEffet(competence, niveau);
        if (competence.nom === "Seconde vie" && scene.secondeVieUtilisee) effet = "Déjà utilisée";
        ligne.append(nom, effet);
        conteneur.append(ligne);
      }
    }
    if (conteneur.childElementCount === 0) {
      conteneur.textContent = "Aucune compétence apprise. Ramasse les cristaux pour monter de niveau.";
    }
  }
  scene.afficherInventaire = afficherInventaire;

  function apprendre(competence) {
    // Ajoute une prise et applique immédiatement les points de vie gagnés.
    noterNiveauGacha(scene.etatGacha, Boolean(competence.id));
    if (competence.id) {
      scene.obtenirArme(competence);
    } else {
      niveaux[competence.nom] = (niveaux[competence.nom] || 0) + 1;
    }
    if (competence.nom === "Vitalité") {
      scene.joueur.pvMax += competence.gain;
      scene.joueur.pv += competence.gain;
      dessinerBarreVie(scene.barreVie, scene.joueur.pv, scene.joueur.pvMax);
    }
    choix.replaceChildren();
    choixRestants--;
    if (choixRestants > 0) {
      afficher(false);
    } else {
      menu.close();
    }
  }

  scene.proposerCompetences = (gains) => {
    // Chaque niveau gagné donne un choix, même après avoir appris toutes les capacités.
    choixRestants = gains;
    if (choixRestants > 0) {
      afficher(false);
    }
  };

  function afficherChoix() {
    // Conserve les mêmes propositions tant que le joueur n’en a pas choisi une.
    if (choix.childElementCount > 0) {
      return;
    }
    const armes = scene.armesPossedees.map(arme => arme.id);
    const cartes = tirerCompetences(armes, niveaux, Math.random, scene.etatGacha);
    const offre = proposerArme(scene.etatGacha, scene.armesPossedees);
    if (offre) cartes[2] = offre;
    noterOffreGacha(scene.etatGacha, cartes);
    for (const competence of cartes) {
      const bouton = creerCarte(competence, scene);
      bouton.onclick = () => {
        // Un premier clic pendant le tirage révèle les trois cartes sans en choisir une.
        if (choix.classList.contains("tirage")) {
          passerTirage();
          return;
        }
        apprendre(competence);
      };
      choix.append(bouton);
    }
    passerTirage = animerTirage(choix, cartes, scene.sound.context);
  }

  function afficher(voirInventaire) {
    // Passe d’une vue à l’autre sans reprendre la partie entre les deux.
    choix.hidden = voirInventaire;
    acquises.hidden = !voirInventaire;
    palier.hidden = voirInventaire;
    basculer.hidden = choixRestants === 0;
    fermer.hidden = choixRestants > 0;
    if (voirInventaire) {
      if (passerTirage) passerTirage();
      titre.textContent = "Inventaire";
      basculer.textContent = "Retour au choix";
      afficherInventaire();
    } else {
      palier.textContent = "Niveau " + (scene.niveau - choixRestants + 1);
      basculer.textContent = "Inventaire (I)";
      afficherChoix();
      titre.textContent = choix.querySelector(".carte-arme") ? "Choisis une récompense" : "Choisis une compétence";
    }
    if (!menu.open) {
      scene.scene.pause();
      menu.showModal();
    }
    if (voirInventaire && choixRestants > 0) {
      basculer.focus();
    } else if (voirInventaire) {
      fermer.focus();
    } else {
      choix.firstElementChild.focus();
    }
  }

  menu.oncancel = (event) => {
    // Échap peut quitter l’inventaire mais ne doit pas abandonner un niveau gagné.
    if (choixRestants > 0) {
      event.preventDefault();
      afficher(false);
    }
  };
  inventaire.onclick = () => {
    // Consulte les bonus de la partie en cours.
    afficher(true);
  };
  basculer.onclick = () => {
    // Affiche l’autre vue du menu.
    afficher(acquises.hidden);
  };
  fermer.onclick = () => {
    // Ferme l’inventaire ouvert pendant la partie.
    menu.close();
  };
  menu.onclose = () => {
    // La pause peut déjà être ouverte quand le navigateur signale la fermeture.
    if (!document.querySelector("dialog[open]")) {
      scene.scene.resume();
    }
  };
  menu.onkeydown = (event) => {
    // Pendant la pause, I alterne entre le choix et l’inventaire.
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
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
}
