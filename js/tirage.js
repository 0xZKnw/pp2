function placerIcone(dessin, index) {
  // Repère la case de 24 pixels dans la planche commune au tirage et aux raccourcis.
  dessin.style.backgroundPositionX = 100 * (index % 10) / 9 + "%";
  dessin.style.backgroundPositionY = 100 * Math.floor(index / 10) / 6 + "%";
}

// Temps de rotation en millisecondes, de commune à mythique.
const dureesTirage = [230, 420, 720, 1100, 1800, 2700];

function creerCarte(carte, scene) {
  // Réserve la place du résultat final avant de faire tourner les symboles.
  const bouton = document.createElement("button");
  const rarete = raretes[carte.rang];
  if (carte.id) bouton.className = "carte-arme";
  bouton.dataset.rang = carte.rang;
  bouton.dataset.categorie = carte.id ? "arme" : categorieDeCompetence(carte, carte.arme || "universelle");
  bouton.style.setProperty("--couleur", rarete.couleur);
  const prises = scene?.competences?.[carte.nom] || 0;
  const cumul = carte.gain ? (prises > 0 ? "Déjà ×" + prises + " · cumulable sans plafond" : "Cumulable sans plafond") : "";
  let effet = carte.id ? detailsArme(scene, carte) : decrireEffet(carte, prises + 1);
  if (carte.gain && prises) effet = "Après ce choix, " + effet[0].toLowerCase() + effet.slice(1);
  bouton.innerHTML = `
    <span class="rouleau" aria-hidden="true"><span class="bande"></span></span>
    <span class="categorie">${familleCarte(carte)}</span>
    <strong>${carte.nom}</strong>
    <span class="rarete">${carte.arme ? lienCarte(carte) + " · " : ""}${rarete.nom}</span>
    <span class="effet">${effet}</span>
    ${cumul ? `<span class="cumul">${cumul}</span>` : ""}`;
  const bande = bouton.querySelector(".bande");
  const nombre = Math.ceil(dureesTirage[carte.rang] / 95);
  for (let i = nombre; i >= 0; i--) {
    const dessin = document.createElement("span");
    if (carte.id && i === 0) {
      const cle = carte.balle ? carte.id : textureMelee(scene, carte);
      const image = scene.textures.get(cle).getSourceImage();
      // En file://, le navigateur peut bloquer l’export de l’image, mais autorise son dessin.
      const imageDessin = document.createElement("canvas");
      imageDessin.width = image.width;
      imageDessin.height = image.height;
      imageDessin.getContext("2d").drawImage(image, 0, 0);
      dessin.style.backgroundImage = "none";
      dessin.append(imageDessin);
    } else {
      const index = ((carte.icone ?? 0) + i * 17) % catalogue.length;
      placerIcone(dessin, index);
    }
    bande.append(dessin);
  }
  bande.style.transform = "translateY(-" + nombre * 100 + "%)";
  return bouton;
}

function eclatsCarte(bouton, mythique) {
  // Projette des étincelles depuis le centre du rouleau, sans modifier le hasard du jeu.
  const nombre = mythique ? 36 : 20;
  for (let i = 0; i < nombre; i++) {
    const angle = 2 * Math.PI * i / nombre;
    const rayon = 5 + i % 4 * 1.6;
    const eclat = document.createElement("i");
    eclat.style.setProperty("--x", Math.cos(angle) * rayon + "em");
    eclat.style.setProperty("--y", Math.sin(angle) * rayon + "em");
    eclat.style.animationDuration = 480 + i % 5 * 80 + "ms";
    bouton.append(eclat);
    eclat.onanimationend = () => {
      // Retire chaque particule une fois sa course terminée.
      eclat.remove();
    };
  }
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
    rouleaux.push({ bouton, bande, rang, duree, cran: -1 });
    if (!reduit) {
      bouton.classList.add("tourne");
      bande.style.transform = "translateY(0)";
    }
  }

  function passer() {
    // Révèle immédiatement les vrais choix et empêche tout nouveau son de rotation.
    cancelAnimationFrame(image);
    choix.classList.remove("tirage");
    for (const roue of rouleaux) {
      roue.bouton.classList.remove("tourne", "charge", "revele");
      for (const eclat of roue.bouton.querySelectorAll("i")) eclat.remove();
      roue.bande.style.transform = "translateY(-" + (roue.bande.childElementCount - 1) * 100 + "%)";
    }
  }

  function avancer(maintenant) {
    // Ralentit chaque bande à l’approche du dernier symbole et synchronise ses sons.
    const temps = Math.max(0, maintenant - debut);
    let enCours = false;
    for (const roue of rouleaux) {
      const { bouton, bande, duree, rang } = roue;
      if (!bouton.classList.contains("tourne")) continue;
      const progression = Math.min(1, temps / duree);
      const position = (bande.childElementCount - 1) * (1 - (1 - progression) ** 1.45);
      bande.style.transform = "translateY(-" + position * 100 + "%)";
      if (progression === 1) {
        bouton.classList.remove("tourne", "charge");
        bouton.classList.add("revele");
        if (rang >= 4) eclatsCarte(bouton, rang === 5);
        sonRevelation(audio, rang);
        continue;
      }
      enCours = true;
      if (rang >= 4 && duree - temps < 650) bouton.classList.add("charge");
      const cran = Math.floor(position);
      if (cran !== roue.cran && temps - dernierClic > 46) {
        dernierClic = temps;
        noteTirage(audio, 510 + 510 * progression, 0.045, 0.1, 0, "triangle");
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
  return passer;
}
