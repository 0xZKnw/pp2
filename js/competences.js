const raretes = [
  { nom: "Commune", poids: 45, couleur: "#eeeeee" },
  { nom: "Peu commune", poids: 28, couleur: "#88dc9c" },
  { nom: "Rare", poids: 15, couleur: "#86c4ff" },
  { nom: "Épique", poids: 8, couleur: "#d5a4ff" },
  { nom: "Légendaire", poids: 3.5, couleur: "#ffc568" },
  { nom: "Mythique", poids: 0.5, couleur: "#ff8080" },
];

// Chaque liste suit l'ordre des raretés, de commune à mythique.
const universelles = [
  { nom: "Sprint", effet: "+15 % de vitesse" },
  { nom: "Petit gabarit", effet: "Taille réduite de 25 %" },
  { nom: "Pas croisé", effet: "+25 % de vitesse en diagonale" },
  { nom: "Échappée", effet: "+40 % de vitesse à moins de 80 px du bord" },
  { nom: "Bénédiction", effet: "Poids des légendaires et mythiques doublé" },
  { nom: "Passe-muraille", effet: "Traverse les bords pour ressortir à l’opposé" },
];

const competencesParArme = {
  epee: ["Tranchant", "Agilité", "Grande lame", "Onde de choc", "Danse des lames", "Excalibur"],
  pistolet: ["Puissance", "Précision", "Ricochet", "Double détente", "Jugement", "Singularité"],
  minigun: ["Frénésie", "Réserve", "Perforation", "Incendiaire", "Saturation", "Infinité"],
};

function tirerCompetences(arme, acquises, hasard = Math.random) {
  // Propose jusqu’à trois compétences, dont deux de l’arme si possible.
  const choix = [];

  function piocher(liste, nombre) {
    // Tire les compétences selon leur poids et retire chaque choix de la liste.
    const disponibles = [];
    for (let rang = 0; rang < liste.length; rang++) {
      const competence = liste[rang];
      if (acquises.includes(competence.nom)) {
        continue;
      }

      const rarete = raretes[rang];
      let poids = rarete.poids;
      if (rang >= 4 && acquises.includes("Bénédiction")) {
        poids *= 2;
      }
      disponibles.push({
        nom: competence.nom,
        effet: competence.effet,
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

  if (Object.hasOwn(competencesParArme, arme)) {
    const competencesArme = [];
    for (const nom of competencesParArme[arme]) {
      competencesArme.push({ nom: nom, effet: arme });
    }
    piocher(competencesArme, 2);
  }

  piocher(universelles, 3 - choix.length);
  return choix;
}
