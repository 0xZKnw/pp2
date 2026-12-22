function placerIcone(dessin, index) {
  // Repère la case de 24 pixels dans la planche commune au tirage et aux raccourcis.
  // Le pourcentage va de la première à la dernière case, soit 9 intervalles pour 10 colonnes.
  dessin.style.backgroundPositionX = 100 * (index % 10) / 9 + "%";
  dessin.style.backgroundPositionY = 100 * Math.floor(index / 10) / 6 + "%";
}

// Temps de rotation en millisecondes, de commune à mythique.
const dureesTirage = [230, 420, 720, 1100, 1800, 2700];

function dessinerArme(scene, carte) {
  // En file://, le navigateur autorise le dessin de la texture Phaser sans l’exporter.
  const image = scene.textures.get(carte.id).getSourceImage();
  const dessin = document.createElement("canvas");
  dessin.width = image.width;
  dessin.height = image.height;
  dessin.getContext("2d").drawImage(image, 0, 0);
  return dessin;
}

function touchePrevue(carte, scene) {
  // Donne la touche du sort : celle qu’il occupe déjà, sinon la première case libre. Sans place, il va en réserve.
  const equipees = scene?.equipees || [];
  const place = equipees.indexOf(carte);
  if (place >= 0) return touchesActives[place];
  return touchesActives[equipees.length] || "";
}

// Décor animé derrière chaque compétence, de commune à mythique, avec les couches des tableaux d’armes.
const tableauxTirage = [
  { ciel: ["#262c48", "#566086", "#a3adc8"],
    couches: [["relief", 116, 16, "#30385a", 3], ["points", 16, ["#ffffff", "#cdd6ee"], 3, -9, 1]] },
  { ciel: ["#0f332d", "#2c7a58", "#a4e2a0"],
    couches: [["relief", 104, 18, "#1e5a44", 6], ["relief", 120, 14, "#123c31", 2], ["points", 24, ["#e8ffd8", "#88dc9c"], 4, -14, 1]] },
  { ciel: ["#0f1d4b", "#2c5cb0", "#97d6ff"],
    couches: [["anneaux", 60, 62, 3, 78, "#b8e4ff", .3], ["points", 32, ["#ffffff", "#86c4ff"], 6, -20, 1]] },
  { ciel: ["#190d3a", "#56279a", "#c98cff"],
    couches: [["rayons", 60, 62, 8, "#d5a4ff", .1], ["nebuleuse", 60, 62, 46, "#f0c8ff"], ["points", 40, ["#ffffff", "#e7b8ff", "#b06bff"], 10, -24, 1]] },
  { ciel: ["#4c1a1c", "#c2601d", "#ffd766"],
    couches: [["rayons", 60, 62, 11, "#fff0a0", .22], ["points", 56, ["#ffffff", "#ffe066", "#ff9d3c"], 14, -42, 2]] },
  { ciel: ["#120514", "#650e32", "#ff4f68"],
    couches: [["rayons", 60, 62, 7, "#ff5a78", -.3], ["faille", "#ff3d5c", "#fff0e6"], ["points", 64, ["#ffffff", "#ff9091", "#ff3d5c"], -20, -50, 2]] },
];

function creerCarte(carte, scene) {
  // Montre le symbole en grand devant le décor de sa rareté, puis son nom et une phrase courte.
  const bouton = document.createElement("button");
  const rarete = raretes[carte.rang];
  const niveau = (scene?.competences?.[carte.nom] || 0) + 1;
  bouton.className = "carte-tirage";
  if (carte.rang >= 4) bouton.classList.add("jackpot");
  bouton.dataset.rang = carte.rang;
  bouton.dataset.categorie = categorieDeCompetence(carte, carte.arme || "universelle");
  if (carte.arme) bouton.dataset.famille = carte.arme;
  bouton.style.setProperty("--rarete", rarete.couleur);

  // L’emblème rappelle la famille d’arme. Une compétence active montre plutôt sa touche.
  let repere = carte.arme ? '<span class="embleme"></span>' : "";
  if (carte.recharge) {
    let touche = touchePrevue(carte, scene) || "Réserve";
    // En duo, seul l’hôte lance les sorts.
    if (scene?.coop?.hote === false) touche = "J1";
    repere = "<kbd>" + touche + "</kbd>";
  }
  bouton.innerHTML = `
    <span class="cadre"><span class="tableau rouleau"><span class="bande"></span></span></span>
    ${niveau > 1 ? `<span class="palier">Niv. ${niveau}</span>` : ""}
    ${repere}
    <span class="infos">
      <span class="gemmes">${"<b></b>".repeat(carte.rang + 1)}</span>
      <strong>${carte.nom}</strong>
      <span class="effet">${resumerEffet(carte, niveau)}</span>
    </span>`;
  // Le lecteur d’écran annonce avec des mots ce que l’image montre, puis l’effet complet.
  let description = carte.nom + ", " + rarete.nom + ", " + familleCarte(carte);
  if (carte.arme) description += " : " + lienCarte(carte);
  bouton.setAttribute("aria-label", description);
  bouton.setAttribute("aria-description", decrireEffet(carte, niveau));

  bouton.tableau = creerTableau(tableauxTirage[carte.rang]);
  dessinerTableau(bouton.tableau, 2.65);
  const bande = bouton.querySelector(".bande");
  bande.before(bouton.tableau.toile);
  const nombre = Math.ceil(dureesTirage[carte.rang] / 82);
  // Un symbole de chaque côté reste visible au bord du cadre pendant la rotation.
  for (let i = -1; i <= nombre + 1; i++) {
    const dessin = document.createElement("span");
    const index = ((carte.icone ?? 0) + i * 17 + catalogue.length) % catalogue.length;
    placerIcone(dessin, index);
    bande.append(dessin);
  }
  return bouton;
}

function pluieJetons(bouton, mythique) {
  // Lance les pièces depuis le rouleau, sans consommer de tirage aléatoire.
  const nombre = mythique ? 24 : 12;
  for (let i = 0; i < nombre; i++) {
    const piece = document.createElement("i");
    piece.setAttribute("aria-hidden", "true");
    const sens = i % 2 ? 1 : -1;
    piece.style.setProperty("--x", sens * (1 + (i * 7 % 13) * 0.62) + "em");
    piece.style.setProperty("--y", -(2 + (i * 3 % 7) * 0.72) + "em");
    piece.style.animationDelay = (i % 6) * 38 + "ms";
    bouton.append(piece);
    piece.onanimationend = () => {
      // Retire la pièce dès qu’elle est sortie du champ.
      piece.remove();
    };
  }
}

function positionRouleau(nombre, progression) {
  // Freine sur le dernier tiers du trajet et immobilise exactement le symbole gagné.
  // À deux tiers du temps, les deux formules donnent 20 % du trajet restant, sans saut visible.
  const reste = 1 - progression;
  if (reste < 1 / 3) return nombre * 1.8 * reste * reste;
  return nombre * (1 - 1.2 * progression);
}

function animerTirage(choix, cartes, audio) {
  // Les rouleaux tournent dans le menu HTML pendant que Phaser est en pause.
  const debut = performance.now();
  const rouleaux = [];
  let image;
  let dernierClic = -100;
  let dernierTableau = -Infinity;
  const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
  for (let i = 0; i < cartes.length; i++) {
    const bouton = choix.children[i];
    const bande = bouton.querySelector(".bande");
    const rang = cartes[i].rang;
    const duree = dureesTirage[rang] + i * 85;
    const nombre = bande.childElementCount - 3;
    rouleaux.push({ bouton, bande, rang, duree, nombre, cran: -1 });
    if (!reduit) {
      bouton.classList.add("tourne");
      bande.style.transform = "translateY(-" + (nombre + 1) * 100 + "%)";
    }
  }

  function nettoyer() {
    // Retire les effets avant l’inventaire ou à la fermeture de la scène.
    cancelAnimationFrame(image);
    choix.classList.remove("tirage");
    for (const roue of rouleaux) {
      roue.bouton.classList.remove("tourne", "charge", "revele");
      for (const eclat of roue.bouton.querySelectorAll("i")) eclat.remove();
      roue.bande.style.removeProperty("transform");
    }
  }

  function avancer(maintenant) {
    // Ralentit chaque bande à l’approche du dernier symbole et synchronise ses sons.
    const temps = Math.max(0, maintenant - debut);
    let enCours = false;
    for (const roue of rouleaux) {
      const { bouton, bande, duree, rang, nombre } = roue;
      if (!bouton.classList.contains("tourne")) continue;
      const progression = Math.min(1, temps / duree);
      const position = positionRouleau(nombre, progression);
      bande.style.transform = "translateY(-" + (1 + position) * 100 + "%)";
      if (progression === 1) {
        bande.style.removeProperty("transform");
        bouton.classList.remove("tourne", "charge");
        bouton.classList.add("revele");
        if (rang >= 4) pluieJetons(bouton, rang === 5);
        sonRevelation(audio, rang);
        continue;
      }
      enCours = true;
      if (rang >= 4 && duree - temps < 650) bouton.classList.add("charge");
      const cran = Math.round(nombre - position);
      if (cran !== roue.cran && temps - dernierClic > 46) {
        dernierClic = temps;
        sonCran(audio, cran);
        if (rang >= 4 && duree - temps < 650) {
          noteTirage(audio, 220 * 2 ** (cran % 8 / 6), 0.16, 0.13, 0, "triangle");
        }
      }
      roue.cran = cran;
    }
    if (!enCours) choix.classList.remove("tirage");
    // Les décors bougent 15 fois par seconde jusqu’à ce que les cartes soient retirées.
    if (maintenant - dernierTableau > 66) {
      dernierTableau = maintenant;
      for (const { bouton } of rouleaux) {
        if (!bouton.classList.contains("tourne")) dessinerTableau(bouton.tableau, maintenant / 1000);
      }
    }
    if (rouleaux[0].bouton.isConnected) image = requestAnimationFrame(avancer);
  }

  if (!reduit) {
    choix.classList.add("tirage");
    image = requestAnimationFrame(avancer);
  }
  return nettoyer;
}
