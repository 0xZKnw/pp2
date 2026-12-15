// Base du système de gacha : classification des récompenses et compteurs de pitié.
// Un gacha est un tirage aléatoire pondéré : chaque résultat possible reçoit un
// poids (son nombre de chances) et le tirage choisit proportionnellement aux poids.

// Les cinq catégories de récompenses. Toute récompense appartient à une seule catégorie.
const nomsCategoriesGacha = {
  arme: "Armes",
  capaciteArme: "Capacités d'armes",
  passive: "Capacités passives",
  active: "Capacités actives",
  boostStat: "Boosts de stats",
};

// Poids de chaque catégorie de compétence, sur 100 tirages de compétences.
// Les armes ne sont pas dans ce tableau : elles ont leur propre chance, pilotée par la pitié.
const poidsCategoriesGacha = {
  capaciteArme: 40,
  passive: 20,
  active: 15,
  boostStat: 25,
};

// Chances des armes par rang, sur 1 000 tirages d'arme : le mythique reste à 0,1 %.
const chancesRaretesArme = [500, 280, 140, 60, 19, 1];

// Pitié des armes : la chance grimpe à chaque niveau gagné sans nouvelle arme choisie.
const chanceArmeBase = 8; // Pourcentage au compteur 0, juste après une arme obtenue.
const chanceArmeParNiveau = 3; // Points de pourcentage gagnés par niveau sans arme.
const chanceArmePlafond = 38; // Pourcentage maximal avant la garantie.
const niveauxSansArmeGarantie = 10; // À ce compteur, une arme est proposée à coup sûr.

function creerEtatGacha() {
  // Prépare les compteurs de pitié d'une nouvelle partie.
  return {
    niveauxSansArme: 0,
    offresSansEpic: 0,
  };
}

function categorieDeCompetence(competence, origine) {
  // Lit la catégorie déclarée dans la définition de la compétence : c'est elle qui fait foi,
  // donc remplacer les capacités de test ne demande aucun changement ici.
  // Repli temporaire par origine seulement si une définition oublie encore le champ categorie.
  if (competence.categorie) {
    return competence.categorie;
  }
  if (origine === "universelle") {
    return "boostStat";
  }
  return "capaciteArme";
}

function classificationGacha() {
  // Liste chaque récompense existante avec sa catégorie, sa rareté et l'arme requise éventuelle.
  const entrees = [];
  if (typeof catalogueArmes !== "undefined") {
    for (const arme of catalogueArmes) {
      entrees.push({ id: arme.id, nom: arme.nom, categorie: "arme", rang: arme.rang, niveauMax: 1 });
    }
  }
  for (const competence of universelles) {
    entrees.push({ nom: competence.nom, categorie: categorieDeCompetence(competence, "universelle"), rang: competence.rang, niveauMax: competence.niveauMax });
  }
  for (const competence of competencesEpee) {
    entrees.push({ nom: competence.nom, categorie: categorieDeCompetence(competence, "epee"), rang: competence.rang, niveauMax: competence.niveauMax, armeRequise: "epee" });
  }
  for (const idArme of Object.keys(competencesParArme)) {
    for (const competence of competencesParArme[idArme]) {
      entrees.push({ nom: competence.nom, categorie: categorieDeCompetence(competence, idArme), rang: competence.rang, niveauMax: competence.niveauMax, armeRequise: idArme });
    }
  }
  return entrees;
}

function chanceArmePourcentage(etat) {
  // Calcule la chance en pourcentage de proposer une nouvelle arme à ce niveau.
  // Exemple : compteur 0 → 8 %, compteur 3 → 17 %, compteur 10 ou plus → garantie.
  if (etat.niveauxSansArme >= niveauxSansArmeGarantie) {
    return 100;
  }
  const chance = chanceArmeBase + chanceArmeParNiveau * etat.niveauxSansArme;
  return Math.min(chance, chanceArmePlafond);
}

function noterNiveauGacha(etat, armeChoisie) {
  // Met à jour la pitié des armes après un niveau résolu : seulement le choix d'une arme la remet à zéro.
  if (armeChoisie) {
    etat.niveauxSansArme = 0;
  } else {
    etat.niveauxSansArme++;
  }
}

function multiplicateurEpicGacha(etat) {
  // Adoucit la rareté après plusieurs offres sans épique ou mieux : leurs poids grossissent.
  // Exemple : 5 offres sans épique → × 1,5 ; plafond à × 3 à partir de 8 offres.
  if (!etat || etat.offresSansEpic < 5) {
    return 1;
  }
  return Math.min(1 + 0.5 * (etat.offresSansEpic - 4), 3);
}

function noterOffreGacha(etat, cartes) {
  // Met à jour la pitié de rareté après une offre : une carte épique ou mieux la remet à zéro.
  if (!etat) {
    return;
  }
  for (const carte of cartes) {
    const rang = carte.rang !== undefined ? carte.rang : raretes.indexOf(carte.rarete);
    if (rang >= 3) {
      etat.offresSansEpic = 0;
      return;
    }
  }
  etat.offresSansEpic++;
}

function poidsGachaCompetence(competence, origine, niveaux, etat) {
  // Calcule le poids d'une compétence : poids de sa rareté × poids de sa catégorie,
  // puis les bonus de Bénédiction (légendaire et mythique) et de pitié épique.
  const categorie = categorieDeCompetence(competence, origine);
  let poids = raretes[competence.rang].poids * (poidsCategoriesGacha[categorie] / 10);
  if (competence.rang >= 4) {
    poids *= 1 + (niveaux["Bénédiction"] || 0);
  }
  if (competence.rang >= 3) {
    poids *= multiplicateurEpicGacha(etat);
  }
  return { poids: poids, categorie: categorie };
}

function tirerRangArmeDisponible(etat, inventaire, hasard = Math.random) {
  // Choisit la rareté d'une nouvelle arme parmi les rangs qui ont encore une arme libre.
  // Les chances des rangs épuisés sont redistribuées aux autres rangs, jamais perdues.
  if (typeof catalogueArmes === "undefined") {
    return null;
  }
  const poidsParRang = [];
  let total = 0;
  for (let rang = 0; rang < chancesRaretesArme.length; rang++) {
    let disponible = false;
    for (const arme of catalogueArmes) {
      if (arme.rang === rang && !inventaire.includes(arme)) {
        disponible = true;
      }
    }
    let poids = disponible ? chancesRaretesArme[rang] : 0;
    if (rang >= 3) {
      poids *= multiplicateurEpicGacha(etat);
    }
    poidsParRang.push(poids);
    total += poids;
  }
  if (total === 0) {
    return null;
  }
  let tirage = hasard() * total;
  let rang = 0;
  while (rang < chancesRaretesArme.length - 1 && tirage >= poidsParRang[rang]) {
    tirage -= poidsParRang[rang];
    rang++;
  }
  return rang;
}
