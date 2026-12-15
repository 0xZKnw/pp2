function creerCarte(carte, scene) {
  // Affiche immédiatement la carte : icône, catégorie, rareté, effet et cumul éventuel.
  const bouton = document.createElement("button");
  const rarete = raretes[carte.rang];
  if (carte.id) bouton.className = "carte-arme";
  bouton.dataset.rang = carte.rang;
  bouton.dataset.categorie = carte.id ? "arme" : categorieDeCompetence(carte, carte.arme || "universelle");
  bouton.style.setProperty("--couleur", rarete.couleur);
  const prises = scene?.competences?.[carte.nom] || 0;
  const effet = carte.id ? detailsArme(scene, carte) : decrireEffet(carte, prises + 1);
  const cumul = carte.gain ? (prises > 0 ? "Déjà ×" + prises + " · cumulable sans plafond" : "Cumulable sans plafond") : "";
  bouton.innerHTML = `
    <span class="icone" aria-hidden="true"></span>
    <span class="categorie">${familleCarte(carte)}</span>
    <strong>${carte.nom}</strong>
    <span class="rarete">${carte.arme ? lienCarte(carte) + " · " : ""}${rarete.nom}</span>
    <span class="effet">${effet}</span>
    ${cumul ? `<span class="cumul">${cumul}</span>` : ""}`;
  const icone = bouton.querySelector(".icone");
  if (carte.id) {
    const cle = carte.balle ? carte.id : textureMelee(scene, carte);
    const image = scene.textures.get(cle).getSourceImage();
    // En file://, le navigateur peut bloquer l’export de l’image, mais autorise son dessin.
    const dessin = document.createElement("canvas");
    dessin.width = image.width;
    dessin.height = image.height;
    dessin.getContext("2d").drawImage(image, 0, 0);
    icone.append(dessin);
  } else {
    icone.style.backgroundPositionX = 100 * ((carte.icone ?? 0) % 10) / 9 + "%";
    icone.style.backgroundPositionY = 100 * Math.floor((carte.icone ?? 0) / 10) / 4 + "%";
  }
  return bouton;
}
