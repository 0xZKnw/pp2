const raretes = [
  { nom: "Commune", poids: 45, couleur: "#eeeeee" },
  { nom: "Peu commune", poids: 28, couleur: "#88dc9c" },
  { nom: "Rare", poids: 15, couleur: "#86c4ff" },
  { nom: "Épique", poids: 8, couleur: "#d5a4ff" },
  { nom: "Légendaire", poids: 3.5, couleur: "#ffc568" },
  { nom: "Mythique", poids: 0.5, couleur: "#ff8080" },
];

// Le rang désigne la rareté dans la liste ci-dessus, à partir de zéro.
const universelles = [
  { rang: 0, nom: "Sprint", effet: "+15 % de vitesse" },
  { rang: 2, nom: "Pas croisé", effet: "+25 % de vitesse en diagonale" },
  { rang: 3, nom: "Recharge rapide", effet: "Recharge du dash en 3 s au lieu de 4 s" },
  { rang: 4, nom: "Bénédiction", effet: "Probas des compétences des légendaires et mythiques doublé" },
  { rang: 5, nom: "Dash prolongé", effet: "Dash de 180 px au lieu de 120 px" },
];

const competencesEpee = [
  { rang: 0, nom: "Tranchant", effet: "+50 % de dégâts de mêlée" },
  { rang: 1, nom: "Agilité", effet: "+20 % de vitesse d’attaque" },
  { rang: 2, nom: "Grande lame", effet: "+30 % de longueur de lame" },
  { rang: 3, nom: "Onde de choc", effet: "Chaque troisième coup lance une vague vers l’ennemi le plus proche" },
  { rang: 4, nom: "Vampire", effet: "Récupère 1 PV toutes les 5 éliminations" },
  { rang: 4, nom: "Contre-attaque", effet: "La lame renvoie les tirs vers l’ennemi le plus proche" },
  { rang: 4, nom: "Knockback", effet: "+50 % de vitesse de recul des ennemis" },
  { rang: 5, nom: "Lames fantômes", effet: "Deux épées supplémentaires tournent autour de toi" },
  { rang: 5, nom: "Excalibur", effet: "Chaque coup balaie 360° autour de toi" },
];

const competencesParArme = {
  pistolet: ["Puissance", "Précision", "Ricochet", "Double détente", "Jugement", "Singularité"],
  minigun: ["Frénésie", "Réserve", "Perforation", "Incendiaire", "Saturation", "Infinité"],
};

// La première valeur correspond au joueur sans bonus, les suivantes aux niveaux 1 à 3.
const recharges = [4000, 3000, 2500, 2000];
const distancesDash = [120, 180, 240, 300];

function niveauMaximum(competence) {
  // Knockback est la seule compétence d’arme qui progresse comme les bonus universels.
  if (competence.nom === "Knockback" || universelles.includes(competence)) {
    return 3;
  }
  return 1;
}

function decrireEffet(competence, niveau) {
  // Affiche le bonus total du niveau, sans additionner les anciens bonus.
  if (niveau === 1) {
    return competence.effet;
  }
  switch (competence.nom) {
    case "Knockback":
      return "+" + 50 * niveau + " % de vitesse de recul des ennemis";
    case "Sprint":
      return "+" + 15 * niveau + " % de vitesse";
    case "Pas croisé":
      return "+" + 25 * niveau + " % de vitesse en diagonale";
    case "Recharge rapide":
      return "Recharge du dash en " + (recharges[niveau] / 1000).toLocaleString("fr") + " s";
    case "Bénédiction":
      return "Chances relatives des légendaires et mythiques × " + (niveau + 1);
    case "Dash prolongé":
      return "Dash de " + distancesDash[niveau] + " px";
  }
}

function tirerCompetences(arme, niveaux, hasard = Math.random) {
  // Propose jusqu’à trois compétences, dont deux de l’arme si possible.
  const choix = [];

  function piocher(liste, nombre) {
    // Tire les compétences selon leur poids et retire chaque choix de la liste.
    const disponibles = [];
    for (const competence of liste) {
      const rang = competence.rang;
      const niveau = niveaux[competence.nom] || 0;
      if (niveau >= niveauMaximum(competence)) {
        continue;
      }

      const rarete = raretes[rang];
      let poids = rarete.poids;
      if (rang >= 4) {
        poids *= 1 + (niveaux["Bénédiction"] || 0);
      }
      disponibles.push({
        nom: competence.nom,
        niveau: niveau + 1,
        effet: decrireEffet(competence, niveau + 1),
        rarete: rarete,
        poids: poids,
      });
    }

    for (let i = 0; i < nombre && disponibles.length > 0; i++) {
      let total = 0;
      for (const competence of disponibles) {
        total += competence.poids;
      }

      let tirage = hasard() * total;
      let index = 0;
      while (index < disponibles.length - 1 && tirage >= disponibles[index].poids) {
        tirage -= disponibles[index].poids;
        index++;
      }
      choix.push(disponibles[index]);
      disponibles.splice(index, 1);
    }
  }

  if (arme === "epee") {
    piocher(competencesEpee, 2);
  } else if (Object.hasOwn(competencesParArme, arme)) {
    const competencesArme = [];
    for (const nom of competencesParArme[arme]) {
      competencesArme.push({ nom: nom, effet: arme, rang: competencesArme.length });
    }
    piocher(competencesArme, 2);
  }

  piocher(universelles, 3 - choix.length);
  return choix;
}

function preparerCompetences(scene) {
  // Prépare l’inventaire et les choix gagnés en montant de niveau.
  const niveaux = {};
  const arme = scene.joueur.arme === "epee" ? competencesEpee : [];
  scene.competences = niveaux;
  let choixRestants = 0;
  let premiereOffre = true;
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
    // Regroupe chaque compétence apprise sur une ligne avec son niveau et son effet.
    conteneur.replaceChildren();
    for (const objet of scene.armesPossedees) {
      const ligne = document.createElement("div");
      const rarete = raretes[objet.rang];
      ligne.style.color = rarete.couleur;
      ligne.textContent = objet.nom + " · " + rarete.nom + " · " + detailsArme(scene, objet);
      conteneur.append(ligne);
    }
    for (const competence of [...universelles, ...arme]) {
      const niveau = niveaux[competence.nom];
      if (niveau) {
        const ligne = document.createElement("div");
        const nom = document.createElement("strong");
        nom.style.color = raretes[competence.rang].couleur;
        nom.textContent = competence.nom + " · Niv. " + niveau + "/" + niveauMaximum(competence);
        ligne.append(nom, decrireEffet(competence, niveau));
        conteneur.append(ligne);
      }
    }
  }
  scene.afficherInventaire = afficherInventaire;

  function choixSuivant() {
    // Chaque niveau garde son propre tirage, même si plusieurs niveaux arrivent ensemble.
    choix.replaceChildren();
    while (choixRestants > 0) {
      const niveau = scene.niveau - choixRestants + 1;
      const offre = proposerArme(niveau, scene.armesPossedees, premiereOffre);
      const cartes = tirerCompetences(scene.joueur.arme, niveaux);
      if (offre) {
        premiereOffre = false;
        if (cartes.length === 3) {
          cartes.splice(1, 1);
        }
        cartes.push(offre);
      }
      if (cartes.length > 0) {
        afficherChoix(cartes);
        afficher(false);
        return;
      }
      choixRestants--;
    }
    if (menu.open) {
      menu.close();
    }
  }

  scene.proposerCompetences = (gains) => {
    // Prépare une récompense pour chaque niveau gagné.
    choixRestants = gains;
    choixSuivant();
  };

  function afficherChoix(cartes) {
    // Distingue les nouvelles armes des compétences.
    choix.classList.add("tirage");
    for (const carte of cartes) {
      const bouton = document.createElement("button");
      const nom = document.createElement("strong");
      if (carte.id) {
        const rang = carte.rang;
        nom.style.color = raretes[rang].couleur;
        nom.textContent = carte.nom + " · " + raretes[rang].nom;
        bouton.className = "carte-arme";
        bouton.append(nom, "Ajouter aux armes · " + detailsArme(scene, carte));
      } else {
        nom.style.color = carte.rarete.couleur;
        nom.textContent = carte.nom + " · " + carte.rarete.nom + " · Niv. " + carte.niveau;
        bouton.append(nom, carte.effet);
      }
      bouton.onclick = () => {
        // Une seule des cartes proposées est validée pour ce niveau.
        if (carte.id) {
          scene.obtenirArme(carte);
        } else {
          niveaux[carte.nom] = carte.niveau;
        }
        choixRestants--;
        choixSuivant();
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
      titre.textContent = choix.querySelector(".carte-arme") ? "Choisis une récompense" : "Choisis une compétence";
      basculer.textContent = "Inventaire (I)";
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
