const infosFamillesArsenal = {
  epee: { role: "Corps à corps agile · Lame de départ", couleur: "#66faff" },
  batte: { role: "Chocs lourds · Recul et zone", couleur: "#ffcb43" },
  pistolet: { role: "Attaque à distance · Cadence et explosions", couleur: "#ff8047" },
};

const parentsArsenal = new Map();
for (const arme of catalogueArmes) {
  for (const enfant of arme.suites) {
    parentsArsenal.set(enfant, arme);
  }
}

function chargerIconeArsenal(canvas, arme) {
  // Dessine l’arme avec sa vraie apparence, en appliquant seulement les assemblages du jeu.
  const image = new Image();
  image.onload = () => {
    // Les lames doubles sont assemblées sur une toile deux fois plus large.
    canvas.width = arme.double ? 100 : image.width;
    canvas.height = image.height;
    if (arme.double) {
      dessinerTextureArme(canvas, arme, image);
    } else {
      const g = canvas.getContext("2d");
      g.imageSmoothingEnabled = false;
      g.drawImage(image, 0, 0);
    }
    canvas.classList.add("chargee");
  };
  image.src = fichierImageArme(arme);
}

function formaterNombreArsenal(valeur, decimales = 2) {
  // Formate un nombre selon la notation française avec au plus deux décimales.
  return valeur.toLocaleString("fr-FR", { maximumFractionDigits: decimales });
}

function detailsStatsArsenal(arme) {
  // Rassemble les caractéristiques clés affichées sur la carte et dans le panneau de comparaison.
  const delai = formaterNombreArsenal(arme.delai / 1000) + " s";
  const cadence = formaterNombreArsenal(1000 / arme.delai) + " / s";
  const attributs = [arme.degats + " dégâts", delai + " (" + cadence + ")"];
  if (arme.double) attributs.push("Double lame");
  if (arme.portee) attributs.push("Portée " + arme.portee + " px");
  if (arme.zone) attributs.push("Explosion " + arme.zone + " px");
  if (arme.onde) attributs.push("Onde " + arme.onde + " px");
  if (arme.recul) attributs.push("Recul ×" + formaterNombreArsenal(arme.recul, 1));
  if (arme.givre) attributs.push("Givre " + formaterNombreArsenal(arme.givre / 1000, 1) + " s");
  return attributs;
}

function afficherLegendeArsenal() {
  // Affiche les six niveaux de rareté pour lire immédiatement la couleur de chaque carte.
  const legende = document.getElementById("legende-arsenal");
  if (!legende || legende.childElementCount) return;
  for (let rang = 0; rang < raretes.length; rang++) {
    const puce = document.createElement("li");
    puce.style.setProperty("--couleur", raretes[rang].couleur);
    const point = document.createElement("span");
    point.className = "pastille-rarete";
    point.setAttribute("aria-hidden", "true");
    puce.append(point, raretes[rang].nom);
    legende.append(puce);
  }
}

function creerCarteArsenal(arme) {
  // Présente une arme avec sa rareté, ses valeurs, son statut dans l’arbre et son effet.
  const fiche = document.createElement("article");
  fiche.className = "carte-arsenal";
  fiche.tabIndex = 0;
  fiche.setAttribute("role", "button");
  fiche.setAttribute("aria-pressed", "false");
  fiche.dataset.arme = arme.id;
  fiche.dataset.rang = arme.rang;
  fiche.style.setProperty("--couleur", raretes[arme.rang].couleur);

  const cadre = document.createElement("div");
  cadre.className = "cadre-icone";
  const icone = document.createElement("canvas");
  icone.className = "icone-arme";
  icone.width = 1;
  icone.height = 1;
  icone.setAttribute("aria-hidden", "true");
  chargerIconeArsenal(icone, arme);
  cadre.append(icone);

  const infos = document.createElement("div");
  infos.className = "infos-arme";
  const entete = document.createElement("div");
  entete.className = "entete-carte-arsenal";
  const nom = document.createElement("strong");
  nom.textContent = arme.nom;
  entete.append(nom);
  const meta = document.createElement("div");
  meta.className = "meta-arme";
  const rarete = document.createElement("span");
  rarete.className = "rarete-arme";
  rarete.textContent = raretes[arme.rang].nom;
  const secondes = formaterNombreArsenal(arme.delai / 1000);
  const stats = document.createElement("span");
  stats.className = "stats-arme";
  stats.textContent = arme.degats + " dég. · " + secondes + " s";
  meta.append(rarete, stats);

  fiche.setAttribute("aria-description", arme.effet);
  infos.append(entete, meta);
  fiche.append(cadre, infos);
  fiche.onclick = () => {
    // Révèle la fiche détaillée sans quitter la famille.
    selectionnerArmeArsenal(arme);
  };
  fiche.onkeydown = (event) => {
    // Entrée ou Espace permet aussi de comparer une arme sélectionnée au clavier.
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      selectionnerArmeArsenal(arme);
    }
  };
  return fiche;
}

function creerNoeudArsenal(arme) {
  // Place une arme dans l’arbre et accroche ses évolutions en dessous.
  const noeud = document.createElement("li");
  if (!arme.suites.length) noeud.classList.add("feuille");
  noeud.append(creerCarteArsenal(arme));
  if (arme.suites.length) {
    const liste = document.createElement("ul");
    if (arme.suites.length > 1) liste.classList.add("embranchement");
    for (const id of arme.suites) liste.append(creerNoeudArsenal(armesParId.get(id)));
    noeud.append(liste);
  }
  return noeud;
}

function collecterCheminArsenal(arme) {
  // Rassemble les ancêtres et les évolutions accessibles depuis l’arme choisie.
  const chemin = new Set([arme.id]);
  let curseur = parentsArsenal.get(arme.id);
  while (curseur) {
    chemin.add(curseur.id);
    curseur = parentsArsenal.get(curseur.id);
  }
  function ajouterDescendants(noeud) {
    // Descend dans les branches encore accessibles après ce choix.
    for (const enfantId of noeud.suites) {
      chemin.add(enfantId);
      ajouterDescendants(armesParId.get(enfantId));
    }
  }
  ajouterDescendants(arme);
  return chemin;
}

function comparerParentArsenal(arme, parent) {
  // Calcule les écarts de dégâts et de cadence par rapport à l’arme remplacée.
  const differences = [];
  const diffDegats = arme.degats - parent.degats;
  if (diffDegats !== 0) {
    const signe = diffDegats > 0 ? "+" : "−";
    differences.push(signe + Math.abs(diffDegats) + " dégâts");
  }
  const diffDelai = arme.delai - parent.delai;
  if (diffDelai !== 0) {
    const signe = diffDelai < 0 ? "−" : "+";
    differences.push(signe + Math.abs(diffDelai) + " ms de délai");
  }
  return differences.length ? "Par rapport à " + parent.nom + " : " + differences.join(" · ") : "Mêmes valeurs de base que " + parent.nom;
}

function selectionnerArmeArsenal(arme) {
  // Met en valeur la lignée de l’arme et affiche ses détails complets.
  const detail = document.getElementById("detail-arsenal");
  if (!detail) return;
  const carteActive = document.querySelector('#arbres-armes .carte-arsenal[data-arme="' + arme.id + '"]');
  const chemin = collecterCheminArsenal(arme);
  for (const carte of document.querySelectorAll("#arbres-armes .carte-arsenal")) {
    const colonne = carte.closest(".famille-arme");
    const memeFamille = colonne?.dataset.famille === arme.famille;
    const estSelection = carte.dataset.arme === arme.id;
    const surChemin = memeFamille && chemin.has(carte.dataset.arme);
    carte.classList.toggle("selectionnee", estSelection);
    carte.classList.toggle("sur-chemin", surChemin);
    carte.classList.toggle("hors-chemin", memeFamille && !surChemin);
    carte.setAttribute("aria-pressed", estSelection ? "true" : "false");
  }

  detail.replaceChildren();
  detail.style.setProperty("--couleur", raretes[arme.rang].couleur);

  const apercu = document.createElement("div");
  apercu.className = "detail-icone";
  const icone = document.createElement("canvas");
  icone.className = "icone-arme";
  icone.width = 1;
  icone.height = 1;
  icone.setAttribute("aria-hidden", "true");
  chargerIconeArsenal(icone, arme);
  apercu.append(icone);

  const corps = document.createElement("div");
  corps.className = "detail-corps";

  const titre = document.createElement("div");
  titre.className = "detail-entete";
  const nom = document.createElement("h3");
  nom.textContent = arme.nom;
  const rarete = document.createElement("span");
  rarete.className = "rarete-arme";
  rarete.textContent = raretes[arme.rang].nom;
  const famille = document.createElement("span");
  famille.className = "detail-famille";
  famille.textContent = "Famille " + armesParId.get(arme.famille).nom;
  titre.append(nom, rarete, famille);

  const effet = document.createElement("p");
  effet.className = "detail-effet";
  effet.textContent = arme.effet;

  const stats = document.createElement("div");
  stats.className = "detail-stats";
  for (const texteStat of detailsStatsArsenal(arme)) {
    const puce = document.createElement("span");
    puce.textContent = texteStat;
    stats.append(puce);
  }

  const relations = document.createElement("div");
  relations.className = "detail-relations";
  const parent = parentsArsenal.get(arme.id);
  if (parent) {
    const comp = document.createElement("p");
    comp.textContent = comparerParentArsenal(arme, parent);
    relations.append(comp);
  } else {
    const racine = document.createElement("p");
    racine.textContent = arme.id === "epee" ? "Arme de départ de chaque partie." : "Arme de base de la famille (obtenue via un boss).";
    relations.append(racine);
  }

  const suites = document.createElement("p");
  if (arme.suites.length) {
    const nomsSuites = arme.suites.map(id => armesParId.get(id).nom).join(" ou ");
    suites.textContent = "Évolutions suivantes : " + nomsSuites + ".";
  } else {
    suites.textContent = "Évolution finale de cette branche.";
  }
  relations.append(suites);

  corps.append(titre, effet, stats, relations);
  detail.append(apercu, corps);
  detail.scrollTop = 0;
  carteActive?.scrollIntoView({ block: "nearest" });
}

function afficherArbresArsenal() {
  // Construit une seule fois les trois familles, puis les garde pour les consultations suivantes.
  afficherLegendeArsenal();
  const conteneur = document.getElementById("arbres-armes");
  if (!conteneur.childElementCount) {
    for (const famille of famillesArmes) {
      const racine = armesParId.get(famille);
      const info = infosFamillesArsenal[famille] || { role: "", couleur: "#ffda71" };
      const colonne = document.createElement("section");
      colonne.className = "famille-arme";
      colonne.dataset.famille = famille;
      colonne.style.setProperty("--famille-couleur", info.couleur);

      const onglet = document.createElement("button");
      onglet.textContent = racine.nom;
      onglet.dataset.famille = famille;
      onglet.onclick = () => {
        // Un changement de famille revient toujours à sa racine.
        choisirFamilleArsenal(famille);
      };
      document.getElementById("familles-arsenal").append(onglet);

      const role = document.createElement("p");
      role.className = "role-famille";
      role.textContent = info.role;

      const liste = document.createElement("ul");
      liste.className = "arbre-arme";
      liste.append(creerNoeudArsenal(racine));
      colonne.append(role, liste);
      conteneur.append(colonne);
    }
  }
  choisirFamilleArsenal(famillesArmes[0]);
}

function choisirFamilleArsenal(famille) {
  // Garde un seul arbre visible et synchronise la fiche et les onglets.
  for (const bouton of document.querySelectorAll("#familles-arsenal button")) {
    bouton.setAttribute("aria-pressed", bouton.dataset.famille === famille);
  }
  for (const arbre of document.querySelectorAll("#arbres-armes .famille-arme")) {
    arbre.hidden = arbre.dataset.famille !== famille;
  }
  selectionnerArmeArsenal(armesParId.get(famille));
  document.getElementById("arbres-armes").scrollTop = 0;
}

function naviguerArsenal(event) {
  // Permet de parcourir les cartes et le bouton de retour au clavier dans l’Arsenal.
  if (event.key === "Escape" && !event.repeat) {
    event.preventDefault();
    retourArsenal.click();
    return;
  }
  if (!event.key.startsWith("Arrow")) return;
  event.preventDefault();
  const arbre = document.querySelector(".famille-arme:not([hidden])");
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    const pas = event.key === "ArrowRight" ? 1 : -1;
    const index = famillesArmes.indexOf(arbre.dataset.famille);
    choisirFamilleArsenal(famillesArmes[(index + pas + famillesArmes.length) % famillesArmes.length]);
    document.querySelector('#familles-arsenal [aria-pressed="true"]').focus();
    return;
  }
  const cartes = [...arbre.querySelectorAll(".carte-arsenal")];
  const index = cartes.indexOf(document.activeElement);
  const suivant = event.key === "ArrowDown" ? index + 1 : index < 0 ? cartes.length - 1 : index - 1;
  (cartes[suivant] || retourArsenal).focus();
}

ouvrirArsenal.onclick = () => {
  // Arrête le décor du menu pendant la consultation des arbres.
  decor.pause();
  afficherArbresArsenal();
  accueil.hidden = true;
  arsenal.hidden = false;
  document.getElementById("arbres-armes").scrollTop = 0;
  retourArsenal.focus({ preventScroll: true });
};

retourArsenal.onclick = () => {
  // Restaure le décor et la sélection du menu principal.
  arsenal.hidden = true;
  accueil.hidden = false;
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    decor.play().catch(() => decor.load());
  }
  ouvrirArsenal.focus();
};
