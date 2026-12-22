function effetAcquis(scene, carte) {
  // Indique les dégâts actuels avant les effets propres à la cible.
  if (carte.id) return detailsArme(scene, carte, multiplicateurJoueur(scene));
  if (carte.recharge) {
    const active = activeAuNiveau(carte, scene.competences[carte.nom]);
    const effet = effetActif(active, puissanceActive(scene) * multiplicateurJoueur(scene));
    if (carte.degats) return effet + " Chaque lancement retire au plus 30 % des PV max d’un boss.";
    return effet;
  }
  if (carte.nom === "Seconde vie" && scene.secondeVieUtilisee) return "Déjà utilisée";
  return decrireEffet(carte, scene.competences[carte.nom]);
}

function degatsAffiches(scene, carte) {
  // Pour le feu, additionne l’impact et toutes les brûlures sur une même cible.
  if (carte.id) return degatsArme(scene, carte) * multiplicateurJoueur(scene);
  if (carte.recharge) carte = activeAuNiveau(carte, scene.competences[carte.nom]);
  let degats = carte.degats;
  if (carte.brulure) degats += carte.brulure * carte.brulures;
  return degats * puissanceActive(scene) * multiplicateurJoueur(scene);
}

function dureeRecharge(scene, carte) {
  // Affiche les secondes avec deux décimales au maximum.
  const secondes = carte.recharge / vitesseRecharge(scene);
  return secondes.toLocaleString("fr-FR", { maximumFractionDigits: 2 }) + " s";
}

function statistiquesObjet(scene, carte) {
  // Complète la description avec les valeurs après amélioration.
  if (carte.id) {
    let cadence = 1000 / (carte.delai || dureeCoup);
    cadence *= cadenceArmes(scene);
    if (scene.rage) cadence *= 2;
    let texte = "Cadence " + cadence.toLocaleString("fr-FR", { maximumFractionDigits: 2 }) + " / s";
    if (!carte.balle) texte += " · Portée " + longueurLame(scene, carte).toLocaleString("fr-FR") + " px";
    return texte;
  }
  if (!carte.recharge) return "";
  carte = activeAuNiveau(carte, scene.competences[carte.nom]);
  let texte = "Recharge " + dureeRecharge(scene, carte);
  if (carte.degats && !carte.brulure && !carte.degatsDouble) {
    let unite = carte.perteRebond ? "au premier impact" : "par cible";
    if (carte.nom === "Tornade") unite = "toutes les 0,2 s";
    if (carte.nom === "Pluie de météorites") unite = "par impact";
    texte = degatsAffiches(scene, carte).toLocaleString("fr-FR") + " dégâts " + unite + " · " + texte;
  }
  if (carte.brulure) texte += " · Total " + degatsAffiches(scene, carte).toLocaleString("fr-FR") + " dégâts";
  if (carte.degatsDouble) {
    const tir = carte.degatsDouble * puissanceActive(scene) * multiplicateurJoueur(scene);
    texte += " · Tir " + tir.toLocaleString("fr-FR") + " · Explosion " + degatsAffiches(scene, carte).toLocaleString("fr-FR");
  }
  if (carte.nom === "Armée d’ombres") {
    const arme = scene.armesPossedees.at(-1);
    const degats = degatsAffiches(scene, arme) * puissanceActive(scene) * carte.partOmbre;
    texte += " · " + arme.nom + " · " + degats.toLocaleString("fr-FR") + " dégâts";
  }
  return texte;
}

function afficherInventaire(scene) {
  // Lit les statistiques au moment où le jeu se met en pause.
  document.querySelector("#niveau-inventaire").textContent = "Niveau " + scene.niveau;
  document.querySelector("#vie-inventaire").textContent = scene.joueur.pv + " / " + scene.joueur.pvMax;
  document.querySelector("#barre-vie").max = scene.joueur.pvMax;
  document.querySelector("#barre-vie").value = scene.joueur.pv;

  const armes = document.querySelector("#armes");
  const passifs = document.querySelector("#passifs");
  const sorts = document.querySelector("#capacites");
  document.querySelector("#fiche").replaceChildren();
  for (const grille of [armes, passifs, sorts]) grille.replaceChildren();
  for (const arme of scene.armesPossedees) {
    ajouterCase(scene, armes, arme);
  }
  for (const carte of catalogue) {
    if (!scene.competences[carte.nom]) continue;
    if (carte.recharge) ajouterCase(scene, sorts, carte);
    else ajouterCase(scene, passifs, carte);
  }
  for (const grille of [armes, passifs, sorts]) {
    grille.previousElementSibling.querySelector("span").textContent = grille.childElementCount;
  }
  actualiserTouches(scene);
}

function ajouterCase(scene, grille, carte) {
  // Une seule case représente toutes les prises d’un même bonus.
  const bouton = document.createElement("button");
  bouton.style.setProperty("--rarete", raretes[rangCompetence(carte, scene.competences[carte.nom])].couleur);
  bouton.tabIndex = -1;
  if (carte.id) {
    bouton.append(dessinerArme(scene, carte));
  } else {
    const icone = document.createElement("span");
    icone.className = "icone-competence";
    placerIcone(icone, carte.icone);
    bouton.append(icone);
  }
  bouton.append(carte.recharge || carte.valeurs ? carte.nom + " · Nv. " + scene.competences[carte.nom] : carte.nom);
  if (carte.degats || carte.recharge) {
    const valeur = document.createElement("small");
    if (carte.degats) {
      valeur.textContent = degatsAffiches(scene, carte).toLocaleString("fr-FR") + " dégâts";
    } else {
      valeur.textContent = "Recharge " + dureeRecharge(scene, carte);
    }
    bouton.append(valeur);
  }
  if (carte.gain || carte.recharge) {
    const repere = document.createElement("b");
    if (carte.gain) repere.textContent = "×" + scene.competences[carte.nom];
    if (carte.recharge) repere.dataset.sort = carte.nom;
    bouton.append(repere);
  }
  bouton.onfocus = () => {
    // Tab quitte la grille depuis la case choisie, les flèches restent dans la grille.
    const avant = document.querySelector("#collection [aria-current]");
    if (avant) {
      avant.removeAttribute("aria-current");
      avant.tabIndex = -1;
    }
    bouton.setAttribute("aria-current", "true");
    bouton.tabIndex = 0;
    afficherArmePortrait(scene, carte);
    afficherFiche(scene, carte);
    bouton.scrollIntoView({ block: "nearest" });
  };
  bouton.onclick = () => {
    // Certains navigateurs ne donnent pas le focus au clic.
    bouton.focus();
  };
  grille.append(bouton);
}

window.addEventListener("resize", () => {
  // Après un changement de format, le nombre de cases par ligne peut changer.
  const caseChoisie = document.querySelector("dialog[open] #acquises:not([hidden]) [aria-current]");
  if (caseChoisie) caseChoisie.scrollIntoView({ block: "nearest" });
});

function afficherArmePortrait(scene, carte) {
  // Superpose l’image sélectionnée sans changer les armes utilisées en combat.
  const silhouette = document.querySelector(".silhouette");
  const portrait = silhouette.parentElement;
  if (!carte.id && silhouette.querySelector(".repos")) return;
  // Réutiliser la toile conserve le rythme de respiration pendant la sélection.
  let pose = silhouette.querySelector("canvas");
  if (!pose) {
    pose = document.createElement("canvas");
    silhouette.append(pose);
  }
  pose.width = 16 * 60;
  pose.height = 52;
  pose.className = carte.id || "repos";
  const dessin = pose.getContext("2d");
  dessin.imageSmoothingEnabled = false;
  const attente = scene.textures.get("joueur-attente").getSourceImage();
  const arme = carte.id ? scene.textures.get(carte.id).getSourceImage() : null;
  for (let image = 0; image < 16; image++) {
    dessin.save();
    dessin.translate(image * 60, 0);
    dessin.drawImage(attente, image * 32, 0, 32, 48, 12, 2, 32, 48);
    if (arme) dessinerArmeEnMain(dessin, carte, arme, attente, image);
    dessin.restore();
  }
  portrait.setAttribute("aria-label", carte.id ? "Personnage avec " + carte.nom : "Personnage au repos");
}

function dessinerArmeEnMain(dessin, carte, arme, attente, image) {
  // Sur la planche d’attente, la main descend d’un pixel des images 7 à 11.
  const decalage = image >= 7 && image <= 11 ? 1 : 0;
  dessin.translate(38, 35 + decalage);
  if (carte.id === "poings") {
    dessin.drawImage(arme, 0, 0, 20, 19, -25, -8, 11, 11);
    dessin.drawImage(arme, 31, 0, 20, 19, -5, -6, 11, 11);
    return;
  }
  if (carte.paire) {
    // Une hache dans chaque main : la seconde dépasse derrière la première.
    const hauteur = arme.height / 2;
    for (const decalage of [-8, 0]) {
      dessin.save();
      dessin.translate(decalage, 2);
      dessin.rotate(-Math.PI / 3);
      dessin.drawImage(arme, 0, 0, arme.width, hauteur, -5, -9, 35, 19);
      dessin.restore();
    }
  } else if (carte.double) {
    dessin.rotate(-Math.PI / 3);
    dessin.drawImage(arme, -22, -4, 44, 8);
  } else if (carte.zone) {
    dessin.drawImage(arme, -8, -11, 29, 13);
  } else if (carte === mitraillette || carte.modele === "minigun") {
    dessin.drawImage(arme, -5, -10, 26, 12);
  } else if (carte.balle) {
    dessin.drawImage(arme, -5, -9, 19, 11);
  } else {
    dessin.save();
    dessin.rotate(-Math.PI / 3);
    dessin.drawImage(arme, 0, 6, 9, 7, -8, -2, 7, 5);
    dessin.drawImage(arme, -5, -7, 36, 14);
    dessin.restore();
  }
  // Replacer les doigts d’origine devant la poignée.
  dessin.drawImage(attente, image * 32 + 23, 31 + decalage, 6, 4, -3, -2, 6, 4);
}

function afficherFiche(scene, carte) {
  // Détaille la sélection sans déplacer les autres cases.
  const fiche = document.querySelector("#fiche");
  const rarete = raretes[rangCompetence(carte, scene.competences[carte.nom])];
  let categorie = "Passif";
  if (carte.id) categorie = "Arme";
  if (carte.valeurs) categorie += " · Niveau " + scene.competences[carte.nom] + "/3";
  if (carte.recharge) categorie = "Capacité active · Niveau " + scene.competences[carte.nom] + "/" + carte.niveauMax;
  if (carte.arme) categorie += " · " + lienCarte(carte);
  if (carte.gain) {
    categorie += " · ×" + scene.competences[carte.nom];
    if (carte.niveauMax) categorie += "/" + carte.niveauMax;
  }
  fiche.style.setProperty("--rarete", rarete.couleur);
  fiche.innerHTML = `<div>
    <h3>${carte.nom}</h3>
    <span>${rarete.nom} · ${categorie}</span>
    <p>${effetAcquis(scene, carte)}</p>
    <div class="valeurs">${statistiquesObjet(scene, carte)}</div>
  </div>`;
  if (!carte.recharge) return;

  const commandes = document.createElement("div");
  commandes.className = "affectation";
  const reste = secondesRestantes(scene, carte);
  const libelle = document.createElement("span");
  libelle.textContent = reste ? "Reste " + reste + " s" : "Équiper";
  commandes.append(libelle);
  for (let i = 0; i < touchesActives.length; i++) {
    const bouton = document.createElement("button");
    bouton.textContent = touchesActives[i];
    bouton.setAttribute("aria-label", carte.nom + " sur " + touchesActives[i]);
    bouton.onclick = () => {
      // Ne change que les lettres pour garder la sélection et le défilement.
      equiperActive(scene, carte, i);
      actualiserTouches(scene, carte);
    };
    commandes.append(bouton);
  }
  fiche.append(commandes);
  actualiserTouches(scene, carte);
}

function actualiserTouches(scene, selection) {
  // Une capacité sans lettre reste disponible en réserve.
  for (const repere of document.querySelectorAll("#capacites b")) {
    repere.textContent = "";
    for (let i = 0; i < touchesActives.length; i++) {
      if (scene.equipees[i]?.nom === repere.dataset.sort) repere.textContent = touchesActives[i];
    }
  }
  const boutons = document.querySelectorAll(".affectation button");
  for (let i = 0; i < boutons.length; i++) {
    boutons[i].setAttribute("aria-pressed", scene.equipees[i] === selection);
  }
}

function parcourirInventaire(touche) {
  // Gauche et droite suivent l’ordre des cases. Haut et bas gardent la colonne si possible.
  const cases = Array.from(document.querySelectorAll("#collection button"));
  const selection = document.querySelector("#collection [aria-current]");
  const sens = touche === "ArrowRight" || touche === "ArrowDown" ? 1 : -1;
  let index = cases.indexOf(selection) + sens;
  if (touche === "ArrowLeft" || touche === "ArrowRight") {
    cases[(index + cases.length) % cases.length].focus();
    return;
  }
  while (cases[index] && cases[index].offsetTop === selection.offsetTop) index += sens;
  if (!cases[index]) return;
  let cible = cases[index];
  while (cases[index] && cases[index].offsetTop === cible.offsetTop) {
    if (Math.abs(cases[index].offsetLeft - selection.offsetLeft) < Math.abs(cible.offsetLeft - selection.offsetLeft)) {
      cible = cases[index];
    }
    index += sens;
  }
  cible.focus();
}
