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

function creerCarte(carte, scene) {
  // Réserve la place du résultat final avant de faire tourner les symboles.
  const bouton = document.createElement("button");
  const rarete = raretes[carte.rang];
  if (carte.rang >= 4) bouton.classList.add("jackpot");
  bouton.dataset.rang = carte.rang;
  bouton.dataset.categorie = categorieDeCompetence(carte, carte.arme || "universelle");
  bouton.style.setProperty("--couleur", rarete.couleur);
  const prises = scene?.competences?.[carte.nom] || 0;
  let cumul = "";
  if (carte.recharge || carte.valeurs) {
    cumul = "Niveau " + (prises + 1) + "/" + carte.niveauMax;
  } else if (carte.niveauMax) {
    cumul = "Max : " + carte.niveauMax;
  } else if (carte.gain) {
    cumul = prises ? "cumulable sans plafond" : "Cumulable sans plafond";
  }
  if (carte.gain && prises) cumul = "Déjà ×" + prises + " · " + cumul;
  let effet = decrireEffet(carte, prises + 1);
  if (carte.gain && prises) effet = "Après ce choix, " + effet[0].toLowerCase() + effet.slice(1);
  if (prises + 1 < carte.niveauMax && rangCompetence(carte, prises + 2) !== carte.rang) {
    effet += " Prochain niveau (" + (prises + 2) + ") : " + raretes[rangCompetence(carte, prises + 2)].nom + ".";
  }
  const arme = carte.arme ? " · " + lienCarte(carte) : "";
  let categorie = `<span class="categorie">${familleCarte(carte)}${arme}</span>`;
  if (carte.recharge) {
    const touche = touchePrevue(carte, scene);
    let commande = touche ? "Touche <kbd>" + touche + "</kbd>" : "En réserve : <kbd>I</kbd>";
    // En duo, seul l’hôte lance les sorts.
    if (scene?.coop?.hote === false) commande = "Lancée par J1";
    categorie = `<span class="categorie sort">Compétence active<span>${commande}</span></span>`;
  }
  bouton.innerHTML = `
    <span class="rouleau" aria-hidden="true"><span class="bande"></span></span>
    <span class="infos">
      <span class="rarete">${rarete.nom}</span>
      <strong>${carte.nom}</strong>
      ${categorie}
      <span class="effet">${effet}</span>
      ${cumul ? `<span class="cumul">${cumul}</span>` : ""}
    </span>`;
  const bande = bouton.querySelector(".bande");
  const nombre = Math.ceil(dureesTirage[carte.rang] / 82);
  // Un symbole de chaque côté reste visible dans la partie courbe du rouleau.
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
    if (enCours) image = requestAnimationFrame(avancer);
    else choix.classList.remove("tirage");
  }

  if (!reduit) {
    choix.classList.add("tirage");
    image = requestAnimationFrame(avancer);
  }
  return nettoyer;
}
