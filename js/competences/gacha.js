// Base du système de gacha : classification des récompenses et compteurs de pitié.
// Un gacha est un tirage aléatoire pondéré : chaque résultat possible reçoit un
// poids (son nombre de chances) et le tirage choisit proportionnellement aux poids.

// Les cinq catégories de récompenses. Toute récompense appartient à une seule catégorie.
const nomsCategoriesGacha = {
  arme: "Armes",
  capaciteArme: "Capacités d'armes",
  passive: "Capacités passives",
  active: "Capacités actives",
  boostStat: "Statistiques",
};

// Chances des armes par rang, sur 1 000 tirages d'arme : le mythique reste à 0,1 %.
const chancesRaretesArme = [500, 280, 140, 60, 19, 1];

// Poids de chaque catégorie de compétence, sur 100 tirages de compétences.
const poidsCategoriesGacha = {
  capaciteArme: 40,
  passive: 20,
  active: 15,
  boostStat: 25,
};

function creerEtatGacha() {
  // Prépare les compteurs de pitié d'une nouvelle partie.
  return { offresSansEpic: 0, derniereOffre: [], seulementStats: false };
}

function categorieDeCompetence(competence, origine) {
  // Les anciennes cartes sans catégorie distinguaient seulement les bonus communs et ceux d’une arme.
  if (competence.categorie) return competence.categorie;
  return origine === "universelle" ? "boostStat" : "capaciteArme";
}

function estAuMaximum(competence, niveau) {
  // Les boosts sans plafond restent disponibles à chaque tirage.
  return competence.niveauMax !== null && niveau >= competence.niveauMax;
}

function multiplicateurEpicGacha(etat) {
  // Adoucit la rareté après plusieurs offres sans épique ou mieux : leurs poids grossissent.
  // Exemple : 5 offres sans épique → × 1,5 ; plafond à × 3 à partir de 8 offres.
  if (!etat || etat.offresSansEpic < 5) return 1;
  return Math.min(1 + 0.5 * (etat.offresSansEpic - 4), 3);
}

function noterOffreGacha(etat, cartes) {
  // Met à jour la pitié de rareté après une offre : une carte épique ou mieux la remet à zéro.
  if (!etat) return;
  etat.derniereOffre = cartes.map(carte => carte.nom);
  etat.seulementStats = cartes.every(carte => carte.categorie === "boostStat");
  for (const carte of cartes) {
    const rang = carte.rang ?? raretes.indexOf(carte.rarete);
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
  if (competence.rang >= 4) poids *= 1 + 0.2 * (niveaux["Bénédiction"] || 0);
  if (competence.rang >= 3) poids *= multiplicateurEpicGacha(etat);
  return { poids, categorie };
}

function tirerIndicePondere(poids, hasard) {
  // Chaque poids réserve une plage. Avec [2, 0, 3], le premier choix prend [0, 2[ et le dernier [2, 5[.
  let total = 0;
  for (const valeur of poids) total += valeur;
  if (total === 0) return null;

  // On retire les plages dépassées. Un poids nul est toujours sauté, même si le tirage vaut zéro.
  let ticket = hasard() * total;
  for (let i = 0; i < poids.length; i++) {
    if (ticket < poids[i]) return i;
    ticket -= poids[i];
  }
  return poids.length - 1;
}
