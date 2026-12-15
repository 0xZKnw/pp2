const raretes = [
  { nom: "Commune", couleur: "#eeeeee" },
  { nom: "Peu commune", couleur: "#88dc9c" },
  { nom: "Rare", couleur: "#86c4ff" },
  { nom: "Épique", couleur: "#d5a4ff" },
  { nom: "Légendaire", couleur: "#ffc568" },
  { nom: "Mythique", couleur: "#ff8080" },
];

// Les icônes de rouleaux.png sont numérotées de gauche à droite, dix par ligne.
const boosts = [
  { rang: 0, icone: 0, nom: "Sprint", gain: 15, stat: "% de vitesse" },
  { rang: 0, icone: 1, nom: "Vitalité", gain: 10, stat: "PV max" },
  { rang: 0, icone: 2, nom: "Puissance", gain: 3, stat: "dégâts par impact" },
  { rang: 1, icone: 3, nom: "Ruée", gain: 25, stat: "% de vitesse du dash" },
  { rang: 1, icone: 4, nom: "Aimant", gain: 24, stat: "px d’attraction des cristaux" },
  { rang: 1, icone: 5, nom: "Recharge rapide", gain: 25, stat: "% de vitesse de recharge du dash" },
  { rang: 2, icone: 6, nom: "Agilité", gain: 20, stat: "% de vitesse d’attaque" },
  { rang: 2, icone: 7, nom: "Dash prolongé", gain: 60, stat: "px de dash" },
  { rang: 2, arme: "epee", icone: 8, nom: "Grande lame", gain: 30, stat: "% de portée de lame" },
  { rang: 2, arme: "epee", icone: 9, nom: "Tranchant", gain: 15, stat: "dégâts à l’épée" },
  { rang: 2, arme: "epee", icone: 10, nom: "Knockback", gain: 50, stat: "% de vitesse de recul" },
];

const passives = [
  { rang: 2, icone: 11, nom: "Réflexes", effet: "1 s d’invulnérabilité après un coup reçu" },
  { rang: 2, icone: 12, nom: "Secouriste", effet: "Récupère 5 PV à chaque montée de niveau" },
  { rang: 2, icone: 13, nom: "Carapace", effet: "Réduit chaque coup reçu de 2 dégâts, minimum 1" },
  { rang: 2, icone: 14, nom: "Élan", effet: "Récupère 2 PV au départ du dash" },
  { rang: 2, icone: 15, nom: "Savoir", effet: "Chaque cristal rapporte 12 XP au lieu de 10" },
  { rang: 3, icone: 16, nom: "Vampire", effet: "Récupère 3 PV toutes les 5 éliminations" },
  { rang: 3, icone: 17, nom: "Adrénaline", effet: "Dégâts doublés à 30 % de vie ou moins" },
  { rang: 3, icone: 18, nom: "Esquive", effet: "Invulnérable pendant le dash" },
  { rang: 3, icone: 19, nom: "Chasseur", effet: "Dégâts doublés contre les tireurs" },
  { rang: 4, icone: 20, nom: "Bénédiction", effet: "Double les chances de légendaire et de mythique" },
  { rang: 4, icone: 21, nom: "Seconde vie", effet: "Survis à un coup mortel avec tous tes PV, une fois par partie" },
  { rang: 4, icone: 22, nom: "Exécution", effet: "Achève les ennemis à 10 % de vie ou moins après un impact" },
  { rang: 4, icone: 23, nom: "Bastion", effet: "Un coup ne peut pas te coûter plus de 8 PV" },
  { rang: 5, icone: 24, nom: "Supernova", effet: "Chaque dash inflige 100 dégâts dans un rayon de 200 px au départ" },
  { rang: 5, icone: 25, nom: "Chronos", effet: "Divise par deux la vitesse des ennemis et de leurs projectiles" },
];

const capacites = [
  { arme: "epee", rang: 2, icone: 26, nom: "Onde de choc", effet: "Chaque troisième coup lance une vague vers la cible" },
  { arme: "epee", rang: 2, icone: 27, nom: "Brise-garde", effet: "La lame double ses dégâts sur les ennemis à pleine vie" },
  { arme: "epee", rang: 3, icone: 28, nom: "Contre-attaque", effet: "La lame renvoie les tirs vers l’ennemi le plus proche" },
  { arme: "epee", rang: 3, icone: 29, nom: "Bourrasque", effet: "Les ennemis frappés reculent deux fois plus longtemps" },
  { arme: "epee", rang: 4, icone: 30, nom: "Lames fantômes", effet: "Deux épées supplémentaires tournent autour de toi" },
  { arme: "epee", rang: 4, icone: 31, nom: "Lame jumelle", effet: "Une deuxième lame frappe dans ton dos à chaque coup" },
  { arme: "epee", rang: 5, icone: 32, nom: "Excalibur", effet: "Chaque coup balaie 360° autour de toi" },
  { arme: "epee", rang: 5, icone: 33, nom: "Tempête", effet: "Chaque troisième coup lance 8 vagues autour de toi" },

  { arme: "pistolet", rang: 2, icone: 34, nom: "Tir arrière", effet: "Une balle supplémentaire part dans ton dos" },
  { arme: "pistolet", rang: 2, icone: 35, nom: "Tir lointain", effet: "Dégâts doublés si la cible est à 300 px ou plus du départ" },
  { arme: "pistolet", rang: 3, icone: 36, nom: "Double détente", effet: "Tire deux balles vers la cible au lieu d’une" },
  { arme: "pistolet", rang: 3, icone: 37, nom: "Balle lourde", effet: "Chaque impact immobilise sa cible pendant 0,4 s" },
  { arme: "pistolet", rang: 4, icone: 38, nom: "Jugement", effet: "Dégâts doublés sur les ennemis à pleine vie" },
  { arme: "pistolet", rang: 4, icone: 39, nom: "Rosace", effet: "Ajoute une couronne de 8 balles à chaque tir" },
  { arme: "pistolet", rang: 5, icone: 40, nom: "Singularité", effet: "La balle principale attire les ennemis dans un rayon de 160 px" },
  { arme: "pistolet", rang: 5, icone: 41, nom: "Ricochet", effet: "Chaque balle rebondit une fois vers un autre ennemi" },

  { arme: "minigun", rang: 2, icone: 42, nom: "Gros calibre", effet: "Double la taille des balles et repousse les cibles" },
  { arme: "minigun", rang: 2, icone: 43, nom: "Balles rapides", effet: "Double la vitesse des balles" },
  { arme: "minigun", rang: 3, icone: 44, nom: "Tir croisé", effet: "Ajoute deux balles en éventail" },
  { arme: "minigun", rang: 3, icone: 45, nom: "Givre", effet: "Chaque impact ralentit la cible de moitié pendant 2 s" },
  { arme: "minigun", rang: 4, icone: 46, nom: "Frénésie", effet: "Chaque cinquième salve inflige des dégâts triples" },
  { arme: "minigun", rang: 4, icone: 47, nom: "Saturation", effet: "Chaque dixième salve ajoute 12 balles autour de toi" },
  { arme: "minigun", rang: 5, icone: 48, nom: "Infinité", effet: "Les balles traversent tous les ennemis" },
  { arme: "minigun", rang: 5, icone: 49, nom: "Guidage", effet: "Les balles corrigent leur trajectoire vers la cible la plus proche" },
];

const catalogue = [...boosts, ...passives, ...capacites];
const nomsArmes = { epee: "Épée", pistolet: "Pistolet", minigun: "Minigun" };

function tirerRang(hasard, benediction, etat = null) {
  // Répartit 10 000 tickets du commun au mythique. Bénédiction prend 55 tickets communs.
  // La pitié épique du gacha déplace des tickets des communes vers les épiques et mieux,
  // et garantit une épique ou mieux après douze offres sans épique proposée.
  const tickets = benediction ? [4445, 3200, 1800, 445, 100, 10] : [4500, 3200, 1800, 445, 50, 5];
  if (etat && etat.offresSansEpic >= 12) {
    const epique = tickets[3] + tickets[4] + tickets[5];
    let ticketEpic = Math.floor(hasard() * epique);
    if (ticketEpic < tickets[3]) return 3;
    ticketEpic -= tickets[3];
    if (ticketEpic < tickets[4]) return 4;
    return 5;
  }
  if (etat) {
    const bonus = bonusEpicGacha(etat.offresSansEpic);
    if (bonus > 0) {
      const totalEpic = tickets[3] + tickets[4] + tickets[5];
      const ajout3 = Math.round(bonus * tickets[3] / totalEpic);
      const ajout4 = Math.round(bonus * tickets[4] / totalEpic);
      tickets[0] -= bonus;
      tickets[3] += ajout3;
      tickets[4] += ajout4;
      tickets[5] += bonus - ajout3 - ajout4;
    }
  }
  let ticket = Math.floor(hasard() * 10000);
  for (let rang = 0; rang < tickets.length; rang++) {
    if (ticket < tickets[rang]) return rang;
    ticket -= tickets[rang];
  }
}

function tirerCompetences(arme, niveaux, hasard = Math.random, etat = null) {
  // Regroupe les cartes disponibles avant de tirer trois raretés indépendantes.
  // Dans chaque groupe de même rareté, le gacha pondère le choix par la catégorie de la carte.
  const groupes = [[], [], [], [], [], []];
  for (const carte of catalogue) {
    if (carte.arme && carte.arme !== arme) continue;
    if (!carte.gain && niveaux[carte.nom]) continue;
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
    const index = choisirDansGroupe(groupe, etat, hasard);
    choix.push(groupe[index]);
    groupe.splice(index, 1);
  }
  return choix;
}

function familleCarte(carte) {
  // Identifie le type du bonus dans les choix et dans l’inventaire.
  if (carte.gain) return carte.arme ? "Stat épée" : "Stat";
  if (carte.arme) return nomsArmes[carte.arme];
  return "Passive";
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
  scene.secondeVieUtilisee = false;
  scene.competences = niveaux;
  scene.etatGacha = creerEtatGacha();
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
    for (const objet of scene.armesPossedees || []) {
      const ligne = document.createElement("div");
      const rarete = raretes[objet.rang];
      ligne.style.color = rarete.couleur;
      ligne.textContent = objet.nom + " · " + nomsCategoriesGacha.arme + " · " + rarete.nom + " · " + detailsArme(scene, objet);
      conteneur.append(ligne);
    }
    for (const competence of catalogue) {
      const niveau = niveaux[competence.nom];
      if (niveau) {
        const ligne = document.createElement("div");
        const nom = document.createElement("strong");
        nom.style.color = raretes[competence.rang].couleur;
        nom.textContent = competence.nom + " · " + familleCarte(competence) + " · " + raretes[competence.rang].nom;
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
    // Ajoute une prise, ou une arme si la carte en est une, et met à jour la pitié des armes.
    if (competence.id) {
      scene.obtenirArme(competence);
      noterNiveauGacha(scene.etatGacha, true);
    } else {
      niveaux[competence.nom] = (niveaux[competence.nom] || 0) + 1;
      noterNiveauGacha(scene.etatGacha, false);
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
    const offre = proposerArme(scene.etatGacha, scene.armesPossedees);
    const cartes = tirerCompetences(scene.joueur.arme, niveaux, Math.random, scene.etatGacha);
    if (offre && cartes.length === 3) {
      cartes.pop();
    }
    noterOffreGacha(scene.etatGacha, offre ? [...cartes, offre] : cartes);
    for (const competence of cartes) {
      const bouton = creerCarte(competence);
      bouton.onclick = () => {
        // Un premier clic pendant le tirage révèle les cartes sans en choisir une.
        if (choix.classList.contains("tirage")) {
          passerTirage();
          return;
        }
        apprendre(competence);
      };
      choix.append(bouton);
    }
    if (offre) {
      // L’arme proposée par la pitié remplace la troisième carte, sans passer par le rouleau.
      const boutonArme = document.createElement("button");
      boutonArme.className = "carte-arme";
      boutonArme.dataset.rang = offre.rang;
      boutonArme.style.setProperty("--couleur", raretes[offre.rang].couleur);
      const nomArme = document.createElement("strong");
      nomArme.style.color = raretes[offre.rang].couleur;
      nomArme.textContent = offre.nom + " · " + raretes[offre.rang].nom;
      boutonArme.append(nomArme, "Ajouter aux armes · " + detailsArme(scene, offre));
      boutonArme.onclick = () => {
        if (choix.classList.contains("tirage")) {
          passerTirage();
          return;
        }
        apprendre(offre);
      };
      choix.append(boutonArme);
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
      titre.textContent = "Choisis une compétence";
      basculer.textContent = "Inventaire (I)";
      afficherChoix();
      if (choix.querySelector(".carte-arme")) {
        titre.textContent = "Choisis une récompense";
      }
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
