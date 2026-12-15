const raretes = [
  { nom: "Commune", poids: 45, couleur: "#eeeeee" },
  { nom: "Peu commune", poids: 28, couleur: "#88dc9c" },
  { nom: "Rare", poids: 15, couleur: "#86c4ff" },
  { nom: "Épique", poids: 8, couleur: "#d5a4ff" },
  { nom: "Légendaire", poids: 3.5, couleur: "#ffc568" },
  { nom: "Mythique", poids: 0.5, couleur: "#ff8080" },
];

// Chaque capacité déclare sa catégorie gacha et son niveau maximum dans sa définition.
// Le rang désigne la rareté dans la liste ci-dessus, à partir de zéro.
// niveauMax vaut null pour un boost de stats infini : la capacité reste proposable à tout niveau.
// Tout est passif par défaut : les capacités d'armes sont des passifs liés à leur arme.
// Une catégorie "active" sera un nouveau bouton à appuyer, avec sa recharge ; il n'y en a aucune ici.
// Les capacités actuelles sont des exemples de test ; les vraies suivront le même patron.
const universelles = [
  { rang: 0, nom: "Sprint", effet: "+15 % de vitesse", categorie: "boostStat", niveauMax: 3 },
  { rang: 2, nom: "Pas croisé", effet: "+25 % de vitesse en diagonale", categorie: "boostStat", niveauMax: 3 },
  { rang: 3, nom: "Recharge rapide", effet: "Recharge du dash en 3 s au lieu de 4 s", categorie: "passive", niveauMax: 3 },
  { rang: 4, nom: "Bénédiction", effet: "Probas des compétences des légendaires et mythiques doublé", categorie: "passive", niveauMax: 3 },
  { rang: 5, nom: "Dash prolongé", effet: "Dash de 180 px au lieu de 120 px", categorie: "passive", niveauMax: 3 },
];

const competencesEpee = [
  { rang: 0, nom: "Tranchant", effet: "+50 % de dégâts de mêlée", categorie: "capaciteArme", niveauMax: 1 },
  { rang: 1, nom: "Agilité", effet: "+20 % de vitesse d’attaque", categorie: "capaciteArme", niveauMax: 1 },
  { rang: 2, nom: "Grande lame", effet: "+30 % de longueur de lame", categorie: "capaciteArme", niveauMax: 1 },
  { rang: 3, nom: "Onde de choc", effet: "Chaque troisième coup lance une vague vers l’ennemi le plus proche", categorie: "capaciteArme", niveauMax: 1 },
  { rang: 4, nom: "Vampire", effet: "Récupère 1 PV toutes les 5 éliminations", categorie: "capaciteArme", niveauMax: 1 },
  { rang: 4, nom: "Contre-attaque", effet: "La lame renvoie les tirs vers l’ennemi le plus proche", categorie: "capaciteArme", niveauMax: 1 },
  { rang: 4, nom: "Knockback", effet: "+50 % de vitesse de recul des ennemis", categorie: "capaciteArme", niveauMax: 3 },
  { rang: 5, nom: "Lames fantômes", effet: "Deux épées supplémentaires tournent autour de toi", categorie: "capaciteArme", niveauMax: 1 },
  { rang: 5, nom: "Excalibur", effet: "Chaque coup balaie 360° autour de toi", categorie: "capaciteArme", niveauMax: 1 },
];

const competencesParArme = {
  pistolet: [
    { rang: 0, nom: "Puissance", effet: "pistolet", categorie: "capaciteArme", niveauMax: 1 },
    { rang: 1, nom: "Précision", effet: "pistolet", categorie: "capaciteArme", niveauMax: 1 },
    { rang: 2, nom: "Ricochet", effet: "pistolet", categorie: "capaciteArme", niveauMax: 1 },
    { rang: 3, nom: "Double détente", effet: "pistolet", categorie: "capaciteArme", niveauMax: 1 },
    { rang: 4, nom: "Jugement", effet: "pistolet", categorie: "capaciteArme", niveauMax: 1 },
    { rang: 5, nom: "Singularité", effet: "pistolet", categorie: "capaciteArme", niveauMax: 1 },
  ],
  minigun: [
    { rang: 0, nom: "Frénésie", effet: "minigun", categorie: "capaciteArme", niveauMax: 1 },
    { rang: 1, nom: "Réserve", effet: "minigun", categorie: "capaciteArme", niveauMax: 1 },
    { rang: 2, nom: "Perforation", effet: "minigun", categorie: "capaciteArme", niveauMax: 1 },
    { rang: 3, nom: "Incendiaire", effet: "minigun", categorie: "capaciteArme", niveauMax: 1 },
    { rang: 4, nom: "Saturation", effet: "minigun", categorie: "capaciteArme", niveauMax: 1 },
    { rang: 5, nom: "Infinité", effet: "minigun", categorie: "capaciteArme", niveauMax: 1 },
  ],
};

// La première valeur correspond au joueur sans bonus, les suivantes aux niveaux 1 à 3.
const recharges = [4000, 3000, 2500, 2000];
const distancesDash = [120, 180, 240, 300];

function niveauMaximum(competence) {
  // Lit le plafond déclaré dans la définition ; null signifie infini, surtout pour les boosts de stats.
  return competence.niveauMax === undefined ? 1 : competence.niveauMax;
}

function estAuMaximum(competence, niveau) {
  // Une capacité infinie n’est jamais au maximum, une capacité finie l’est à partir de son plafond.
  const maximum = niveauMaximum(competence);
  return maximum !== null && niveau >= maximum;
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

function tirerCompetences(arme, niveaux, hasard = Math.random, etat = null) {
  // Propose jusqu’à trois compétences, dont deux de l’arme si possible.
  // Le poids de chaque carte combine sa rareté et sa catégorie gacha (voir js/gacha.js).
  const choix = [];

  function piocher(liste, nombre, origine) {
    // Tire les compétences selon leur poids et retire chaque choix de la liste.
    const disponibles = [];
    for (const competence of liste) {
      const rang = competence.rang;
      const niveau = niveaux[competence.nom] || 0;
      if (estAuMaximum(competence, niveau)) {
        continue;
      }

      const rarete = raretes[rang];
      const tirage = poidsGachaCompetence(competence, origine, niveaux, etat);
      disponibles.push({
        nom: competence.nom,
        niveau: niveau + 1,
        effet: decrireEffet(competence, niveau + 1),
        rarete: rarete,
        poids: tirage.poids,
        categorie: tirage.categorie,
        rang: rang,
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
    piocher(competencesEpee, 2, "epee");
  } else if (Object.hasOwn(competencesParArme, arme)) {
    piocher(competencesParArme[arme], 2, arme);
  }

  piocher(universelles, 3 - choix.length, "universelle");
  return choix;
}

function preparerCompetences(scene) {
  // Prépare l’inventaire et les choix gagnés en montant de niveau.
  const niveaux = {};
  const arme = scene.joueur.arme === "epee" ? competencesEpee : [];
  scene.competences = niveaux;
  scene.etatGacha = creerEtatGacha();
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
    // Regroupe chaque compétence apprise sur une ligne avec son niveau et son effet.
    conteneur.replaceChildren();
    for (const objet of scene.armesPossedees) {
      const ligne = document.createElement("div");
      const rarete = raretes[objet.rang];
      ligne.style.color = rarete.couleur;
      ligne.textContent = objet.nom + " · " + nomsCategoriesGacha.arme + " · " + rarete.nom + " · " + detailsArme(scene, objet);
      conteneur.append(ligne);
    }
    for (const competence of [...universelles, ...arme]) {
      const niveau = niveaux[competence.nom];
      if (niveau) {
        const ligne = document.createElement("div");
        const nom = document.createElement("strong");
        nom.style.color = raretes[competence.rang].couleur;
        const maximum = niveauMaximum(competence);
        nom.textContent = competence.nom + " · Niv. " + niveau + (maximum === null ? " (infini)" : "/" + maximum);
        const categorie = nomsCategoriesGacha[categorieDeCompetence(competence)];
        ligne.append(nom, " · " + categorie, decrireEffet(competence, niveau));
        conteneur.append(ligne);
      }
    }
  }
  scene.afficherInventaire = afficherInventaire;

  function choixSuivant() {
    // Chaque niveau garde son propre tirage, même si plusieurs niveaux arrivent ensemble.
    choix.replaceChildren();
    while (choixRestants > 0) {
      const offre = proposerArme(scene.etatGacha, scene.armesPossedees);
      const cartes = tirerCompetences(scene.joueur.arme, niveaux, Math.random, scene.etatGacha);
      if (offre) {
        if (cartes.length === 3) {
          cartes.splice(1, 1);
        }
        cartes.push(offre);
      }
      noterOffreGacha(scene.etatGacha, cartes);
      if (cartes.length > 0) {
        afficherChoix(cartes);
        afficher(false);
        return;
      }
      noterNiveauGacha(scene.etatGacha, false);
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
          noterNiveauGacha(scene.etatGacha, true);
        } else {
          niveaux[carte.nom] = carte.niveau;
          noterNiveauGacha(scene.etatGacha, false);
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
