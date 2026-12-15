// Base du système de gacha : classification des récompenses et compteurs de pitié.
// Un gacha est un tirage aléatoire pondéré : chaque résultat possible reçoit un
// poids (son nombre de chances) et le tirage choisit proportionnellement aux poids.
// Tout est passif par défaut : les capacités d'armes sont des passifs liés à leur arme.
// Une catégorie "active" sera un nouveau bouton à appuyer, avec sa recharge.

// Les cinq catégories de récompenses. Toute récompense appartient à une seule catégorie.
const nomsCategoriesGacha = {
  arme: "Armes",
  capaciteArme: "Capacités d'armes",
  passive: "Capacités passives",
  active: "Capacités actives",
  boostStat: "Boosts de stats",
};

// Poids de chaque catégorie dans un tirage, sur 100.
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

function categorieDeCarte(carte) {
  // Classe une carte du catalogue : un gain chiffré est un boost, un bouton à appuyer est une active,
  // une carte sans gain mais liée à une arme est sa capacité, le reste est une passive du joueur.
  if (carte.bouton) {
    return "active";
  }
  if (carte.gain) {
    return "boostStat";
  }
  if (carte.arme) {
    return "capaciteArme";
  }
  return "passive";
}

function classificationGacha() {
  // Liste chaque récompense du catalogue avec sa catégorie, sa rareté, son plafond et l'arme requise.
  // Les boosts cumulables ont un plafond null : ils restent proposables à tout niveau.
  const entrees = [];
  if (typeof catalogueArmes !== "undefined") {
    for (const arme of catalogueArmes) {
      entrees.push({ id: arme.id, nom: arme.nom, categorie: "arme", rang: arme.rang, niveauMax: 1 });
    }
  }
  for (const carte of catalogue) {
    entrees.push({ nom: carte.nom, categorie: categorieDeCarte(carte), rang: carte.rang, niveauMax: carte.gain ? null : 1, armeRequise: carte.arme || null });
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

function bonusEpicGacha(offresSansEpic) {
  // Nombre de tickets déplacés des communes vers les épiques et mieux après plusieurs offres sans épique.
  // Exemple : 5 offres sans épique → 250 tickets ; plafond à 1 500 tickets à partir de 10 offres.
  if (offresSansEpic < 5) {
    return 0;
  }
  return Math.min((offresSansEpic - 4) * 250, 1500);
}

function noterOffreGacha(etat, cartes) {
  // Met à jour la pitié de rareté après une offre : une carte épique ou mieux la remet à zéro.
  if (!etat) {
    return;
  }
  for (const carte of cartes) {
    if (carte.rang >= 3) {
      etat.offresSansEpic = 0;
      return;
    }
  }
  etat.offresSansEpic++;
}

function poidsGachaCarte(carte, etat) {
  // Poids relatif d'une carte dans son groupe de même rareté : le poids de sa catégorie.
  // Les groupes sont déjà séparés par rareté, donc la rareté ne se multiplie pas une seconde fois.
  return poidsCategoriesGacha[categorieDeCarte(carte)] / 10;
}

function choisirDansGroupe(groupe, etat, hasard = Math.random) {
  // Tire un index dans le groupe proportionnellement aux poids de catégorie, sans jamais dépasser le groupe.
  let total = 0;
  for (const carte of groupe) {
    total += poidsGachaCarte(carte, etat);
  }
  let tirage = hasard() * total;
  let index = 0;
  while (index < groupe.length - 1 && tirage >= poidsGachaCarte(groupe[index], etat)) {
    tirage -= poidsGachaCarte(groupe[index], etat);
    index++;
  }
  return index;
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
    const poids = disponible ? chancesRaretesArme[rang] : 0;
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
