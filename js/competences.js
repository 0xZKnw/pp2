const raretes = [
  { nom: "Commune", couleur: "#eeeeee" },
  { nom: "Peu commune", couleur: "#88dc9c" },
  { nom: "Rare", couleur: "#86c4ff" },
  { nom: "Épique", couleur: "#d5a4ff" },
  { nom: "Légendaire", couleur: "#ffc568" },
  { nom: "Mythique", couleur: "#ff8080" },
];

const boosts = [
  { rang: 0, nom: "Sprint", gain: 15, stat: "% de vitesse" },
  { rang: 0, nom: "Vitalité", gain: 10, stat: "PV max" },
  { rang: 0, nom: "Puissance", gain: 3, stat: "dégâts par impact" },
  { rang: 1, nom: "Pas croisé", gain: 25, stat: "% de vitesse en diagonale" },
  { rang: 1, nom: "Aimant", gain: 24, stat: "px d’attraction des cristaux" },
  { rang: 1, nom: "Recharge rapide", gain: 25, stat: "% de vitesse de recharge du dash" },
  { rang: 2, nom: "Agilité", gain: 20, stat: "% de vitesse d’attaque" },
  { rang: 2, nom: "Dash prolongé", gain: 60, stat: "px de dash" },
  { rang: 2, arme: "epee", nom: "Grande lame", gain: 30, stat: "% de portée de lame" },
  { rang: 2, arme: "epee", nom: "Tranchant", gain: 15, stat: "dégâts à l’épée" },
  { rang: 2, arme: "epee", nom: "Knockback", gain: 50, stat: "% de vitesse de recul" },
];

const passives = [
  { rang: 2, nom: "Réflexes", effet: "1 s d’invulnérabilité après un coup reçu" },
  { rang: 2, nom: "Secouriste", effet: "Récupère 5 PV à chaque montée de niveau" },
  { rang: 2, nom: "Carapace", effet: "Réduit chaque coup reçu de 2 dégâts, minimum 1" },
  { rang: 2, nom: "Élan", effet: "Récupère 2 PV au départ du dash" },
  { rang: 2, nom: "Savoir", effet: "Chaque cristal rapporte 12 XP au lieu de 10" },
  { rang: 3, nom: "Vampire", effet: "Récupère 3 PV toutes les 5 éliminations" },
  { rang: 3, nom: "Adrénaline", effet: "Dégâts doublés à 30 % de vie ou moins" },
  { rang: 3, nom: "Esquive", effet: "Invulnérable pendant le dash" },
  { rang: 3, nom: "Chasseur", effet: "Dégâts doublés contre les tireurs" },
  { rang: 4, nom: "Bénédiction", effet: "Double les chances de légendaire et de mythique" },
  { rang: 4, nom: "Seconde vie", effet: "Survis à un coup mortel avec tous tes PV, une fois par partie" },
  { rang: 4, nom: "Exécution", effet: "Achève les ennemis à 10 % de vie ou moins après un impact" },
  { rang: 4, nom: "Bastion", effet: "Un coup ne peut pas te coûter plus de 8 PV" },
  { rang: 5, nom: "Supernova", effet: "Chaque dash inflige 100 dégâts dans un rayon de 200 px au départ" },
  { rang: 5, nom: "Chronos", effet: "Divise par deux la vitesse des ennemis et de leurs projectiles" },
];

const capacites = [
  { arme: "epee", rang: 2, nom: "Onde de choc", effet: "Chaque troisième coup lance une vague vers la cible" },
  { arme: "epee", rang: 2, nom: "Brise-garde", effet: "La lame double ses dégâts sur les ennemis à pleine vie" },
  { arme: "epee", rang: 3, nom: "Contre-attaque", effet: "La lame renvoie les tirs vers l’ennemi le plus proche" },
  { arme: "epee", rang: 3, nom: "Bourrasque", effet: "Les ennemis frappés reculent deux fois plus longtemps" },
  { arme: "epee", rang: 4, nom: "Lames fantômes", effet: "Deux épées supplémentaires tournent autour de toi" },
  { arme: "epee", rang: 4, nom: "Lame jumelle", effet: "Une deuxième lame frappe dans ton dos à chaque coup" },
  { arme: "epee", rang: 5, nom: "Excalibur", effet: "Chaque coup balaie 360° autour de toi" },
  { arme: "epee", rang: 5, nom: "Tempête", effet: "Chaque troisième coup lance 8 vagues autour de toi" },

  { arme: "pistolet", rang: 2, nom: "Tir arrière", effet: "Une balle supplémentaire part dans ton dos" },
  { arme: "pistolet", rang: 2, nom: "Tir lointain", effet: "Dégâts doublés si la cible est à 300 px ou plus du départ" },
  { arme: "pistolet", rang: 3, nom: "Double détente", effet: "Tire deux balles vers la cible au lieu d’une" },
  { arme: "pistolet", rang: 3, nom: "Balle lourde", effet: "Chaque impact immobilise sa cible pendant 0,4 s" },
  { arme: "pistolet", rang: 4, nom: "Jugement", effet: "Dégâts doublés sur les ennemis à pleine vie" },
  { arme: "pistolet", rang: 4, nom: "Rosace", effet: "Ajoute une couronne de 8 balles à chaque tir" },
  { arme: "pistolet", rang: 5, nom: "Singularité", effet: "La balle principale attire les ennemis dans un rayon de 160 px" },
  { arme: "pistolet", rang: 5, nom: "Ricochet", effet: "Chaque balle rebondit une fois vers un autre ennemi" },

  { arme: "minigun", rang: 2, nom: "Gros calibre", effet: "Double la taille des balles et repousse les cibles" },
  { arme: "minigun", rang: 2, nom: "Balles rapides", effet: "Double la vitesse des balles" },
  { arme: "minigun", rang: 3, nom: "Tir croisé", effet: "Ajoute deux balles en éventail" },
  { arme: "minigun", rang: 3, nom: "Givre", effet: "Chaque impact ralentit la cible de moitié pendant 2 s" },
  { arme: "minigun", rang: 4, nom: "Frénésie", effet: "Chaque cinquième salve inflige des dégâts triples" },
  { arme: "minigun", rang: 4, nom: "Saturation", effet: "Chaque dixième salve ajoute 12 balles autour de toi" },
  { arme: "minigun", rang: 5, nom: "Infinité", effet: "Les balles traversent tous les ennemis" },
  { arme: "minigun", rang: 5, nom: "Guidage", effet: "Les balles corrigent leur trajectoire vers la cible la plus proche" },
];

const catalogue = [...boosts, ...passives, ...capacites];
const nomsArmes = { epee: "Épée", pistolet: "Pistolet", minigun: "Minigun" };

function tirerRang(hasard, benediction) {
  // Répartit 10 000 tickets du commun au mythique. Bénédiction prend 55 tickets communs.
  const tickets = benediction ? [4445, 3200, 1800, 445, 100, 10] : [4500, 3200, 1800, 445, 50, 5];
  let ticket = Math.floor(hasard() * 10000);
  for (let rang = 0; rang < tickets.length; rang++) {
    if (ticket < tickets[rang]) return rang;
    ticket -= tickets[rang];
  }
}

function tirerCompetences(arme, niveaux, hasard = Math.random) {
  // Regroupe les cartes disponibles avant de tirer trois raretés indépendantes.
  const groupes = [[], [], [], [], [], []];
  for (const carte of catalogue) {
    if (carte.arme && carte.arme !== arme) continue;
    if (!carte.gain && niveaux[carte.nom]) continue;
    groupes[carte.rang].push(carte);
  }

  const choix = [];
  for (let i = 0; i < 3; i++) {
    let rang = tirerRang(hasard, niveaux.Bénédiction);
    // Descend sans rendre les cartes rares plus fréquentes. Trois boosts communs restent cumulables.
    while (groupes[rang].length === 0) {
      rang--;
    }
    const groupe = groupes[rang];
    const index = Math.floor(hasard() * groupe.length);
    choix.push(groupe[index]);
    groupe.splice(index, 1);
  }
  return choix;
}

function titreCarte(carte) {
  // Distingue la famille et la rareté sans numéro de niveau.
  let type = "Passive";
  if (carte.gain) type = carte.arme ? "Stat épée" : "Stat";
  else if (carte.arme) type = nomsArmes[carte.arme];
  return carte.nom + " · " + type + " · " + raretes[carte.rang].nom;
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
  let choixRestants = 0;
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
    for (const competence of catalogue) {
      const niveau = niveaux[competence.nom];
      if (niveau) {
        const ligne = document.createElement("div");
        const nom = document.createElement("strong");
        nom.style.color = raretes[competence.rang].couleur;
        nom.textContent = titreCarte(competence);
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
    niveaux[competence.nom] = (niveaux[competence.nom] || 0) + 1;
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
    choix.classList.add("tirage");
    for (const competence of tirerCompetences(scene.joueur.arme, niveaux)) {
      const bouton = document.createElement("button");
      const nom = document.createElement("strong");
      nom.style.color = raretes[competence.rang].couleur;
      nom.textContent = titreCarte(competence);
      bouton.append(nom, decrireEffet(competence, 1));
      bouton.onclick = () => {
        // Applique uniquement le bonus sélectionné.
        apprendre(competence);
      };
      choix.append(bouton);
    }
  }

  function afficher(voirInventaire) {
    // Passe d’une vue à l’autre sans reprendre la partie entre les deux.
    choix.hidden = voirInventaire;
    acquises.hidden = !voirInventaire;
    palier.hidden = voirInventaire;
    basculer.hidden = choixRestants === 0;
    fermer.hidden = choixRestants > 0;
    if (voirInventaire) {
      choix.classList.remove("tirage");
      titre.textContent = "Inventaire";
      basculer.textContent = "Retour au choix";
      afficherInventaire();
    } else {
      palier.textContent = "Niveau " + (scene.niveau - choixRestants + 1);
      titre.textContent = "Choisis une compétence";
      basculer.textContent = "Inventaire (I)";
      afficherChoix();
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
