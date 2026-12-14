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
  { nom: "Recharge rapide", effet: "Recharge du dash en 3 s au lieu de 4 s" },
  { nom: "Bénédiction", effet: "Poids des légendaires et mythiques doublé" },
  { nom: "Dash prolongé", effet: "Dash de 180 px au lieu de 120 px" },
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

function toutesUniversellesAcquises(acquises) {
  // Ignore les éventuelles compétences d’arme pour vérifier ce qui reste à choisir.
  for (const competence of universelles) {
    if (!acquises.includes(competence.nom)) {
      return false;
    }
  }
  return true;
}

function preparerCompetences(scene) {
  // Prépare le menu de la partie et conserve le tirage si on ferme sans choisir.
  scene.competences = [];
  const ouvrir = document.querySelector("#ouvrir");
  const menu = document.querySelector("dialog");
  const liste = document.querySelector("#choix");
  liste.replaceChildren();
  ouvrir.textContent = "Compétences (C)";
  ouvrir.disabled = false;

  function afficherChoix() {
    // Crée un bouton par compétence tirée et applique celle que le joueur sélectionne.
    const choix = tirerCompetences(scene.joueur.arme, scene.competences);
    for (const competence of choix) {
      const bouton = document.createElement("button");
      const titre = document.createElement("strong");
      titre.style.color = competence.rarete.couleur;
      titre.textContent = competence.nom + " · " + competence.rarete.nom;
      bouton.append(titre, competence.effet);
      bouton.onclick = () => {
        // Applique le choix et met à jour le nombre de compétences acquises.
        scene.competences.push(competence.nom);
        if (competence.nom === "Petit gabarit") {
          scene.joueur.setScale(0.75);
        }
        liste.replaceChildren();
        menu.close();
        ouvrir.textContent = "Compétences (C) · " + scene.competences.length;
        ouvrir.disabled = toutesUniversellesAcquises(scene.competences);
      };
      liste.append(bouton);
    }
  }

  ouvrir.onclick = () => {
    // Met le jeu en pause et affiche les choix conservés ou un nouveau tirage.
    if (menu.open) {
      return;
    }
    if (liste.childElementCount === 0) {
      afficherChoix();
    }
    scene.scene.pause();
    menu.showModal();
  };
  menu.onclose = () => {
    // Relance le jeu à la fermeture du menu, même sans sélection.
    scene.scene.resume();
  };
  scene.input.keyboard.on("keydown-C", () => {
    // Utilise le même bouton pour ouvrir le menu au clavier.
    ouvrir.click();
  });
}
