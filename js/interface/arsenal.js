const infosFamillesArsenal = {
  epee: { role: "Corps à corps agile · Départ possible", couleur: "#66faff" },
  batte: { role: "Chocs lourds · Départ possible", couleur: "#ffcb43" },
  pistolet: { role: "Attaque à distance · Cadence et explosions", couleur: "#ff8047" },
};

const parentsArsenal = new Map();
for (const arme of catalogueArmes) {
  for (const enfant of arme.suites) {
    parentsArsenal.set(enfant, arme);
  }
}

function elementArsenal(balise, classe, texte) {
  // Crée un élément de la fiche en gardant le texte séparé du HTML.
  const element = document.createElement(balise);
  if (classe) element.className = classe;
  if (texte !== undefined) element.textContent = texte;
  return element;
}

function iconeArsenal(arme, classe) {
  // Dessine l’arme avec sa vraie apparence, en appliquant seulement les assemblages du jeu.
  const cadre = elementArsenal("div", classe);
  const canvas = elementArsenal("canvas", "icone-arme");
  canvas.width = 1;
  canvas.height = 1;
  canvas.setAttribute("aria-hidden", "true");
  cadre.append(canvas);
  const image = new Image();
  image.onload = () => {
    // Les lames doubles sont assemblées sur une toile deux fois plus large, sauf l’épée laser déjà complète.
    const assemblee = arme.double && arme.modele !== arme.id;
    canvas.width = assemblee ? 100 : image.width;
    canvas.height = image.height;
    if (assemblee) {
      dessinerTextureArme(canvas, arme, image);
    } else {
      const g = canvas.getContext("2d");
      g.imageSmoothingEnabled = false;
      g.drawImage(image, 0, 0);
    }
    canvas.classList.add("chargee");
  };
  image.src = fichierImageArme(arme);
  return cadre;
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
  if (arme.recul) attributs.push("Troisième coup : recul ×" + formaterNombreArsenal(arme.recul, 1));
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
    const point = elementArsenal("span", "pastille-rarete");
    point.setAttribute("aria-hidden", "true");
    puce.append(point, raretes[rang].nom);
    legende.append(puce);
  }
}

function creerCarteArsenal(arme) {
  // Présente une arme avec sa rareté, ses valeurs, son statut dans l’arbre et son effet.
  const fiche = elementArsenal("article", "carte-arsenal");
  fiche.tabIndex = 0;
  fiche.setAttribute("role", "button");
  fiche.setAttribute("aria-pressed", "false");
  fiche.dataset.arme = arme.id;
  fiche.dataset.rang = arme.rang;
  fiche.style.setProperty("--couleur", raretes[arme.rang].couleur);

  const cadre = iconeArsenal(arme, "cadre-icone");
  const infos = elementArsenal("div", "infos-arme");
  const entete = elementArsenal("div", "entete-carte-arsenal");
  entete.append(elementArsenal("strong", "", arme.nom));
  const meta = elementArsenal("div", "meta-arme");
  const rarete = elementArsenal("span", "rarete-arme", raretes[arme.rang].nom);
  const secondes = formaterNombreArsenal(arme.delai / 1000);
  const stats = elementArsenal("span", "stats-arme", arme.degats + " dég. · " + secondes + " s");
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
  noeud.append(creerCarteArsenal(arme));
  if (arme.suites.length) {
    const liste = document.createElement("ul");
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
  function comparer(ecart, unite) {
    // Garde le signe de chaque écart et ignore les valeurs identiques.
    if (ecart === 0) return;
    const signe = ecart > 0 ? "+" : "−";
    differences.push(signe + Math.abs(ecart) + unite);
  }
  comparer(arme.degats - parent.degats, " dégâts");
  comparer(arme.delai - parent.delai, " ms de délai");
  return differences.length ? "Par rapport à " + parent.nom + " : " + differences.join(" · ") : "Mêmes valeurs de base que " + parent.nom;
}

function selectionnerArmeArsenal(arme) {
  // Met en valeur la lignée de l’arme et affiche ses détails complets.
  const detail = document.getElementById("detail-arsenal");
  if (!detail) return;
  let carteActive;
  const chemin = collecterCheminArsenal(arme);
  for (const carte of document.querySelectorAll("#arbres-armes .carte-arsenal")) {
    const memeFamille = carte.closest(".famille-arme").dataset.famille === arme.famille;
    const estSelection = carte.dataset.arme === arme.id;
    if (estSelection) carteActive = carte;
    const surChemin = memeFamille && chemin.has(carte.dataset.arme);
    carte.classList.toggle("selectionnee", estSelection);
    carte.classList.toggle("sur-chemin", surChemin);
    carte.classList.toggle("hors-chemin", memeFamille && !surChemin);
    carte.setAttribute("aria-pressed", estSelection);
  }

  detail.replaceChildren();
  detail.style.setProperty("--couleur", raretes[arme.rang].couleur);

  const apercu = iconeArsenal(arme, "detail-icone");
  const corps = elementArsenal("div", "detail-corps");

  const titre = elementArsenal("div", "detail-entete");
  const nom = elementArsenal("h3", "", arme.nom);
  const rarete = elementArsenal("span", "rarete-arme", raretes[arme.rang].nom);
  const famille = elementArsenal("span", "detail-famille", "Famille " + armesParId.get(arme.famille).nom);
  titre.append(nom, rarete, famille);

  const effet = elementArsenal("p", "detail-effet", arme.effet);

  const stats = elementArsenal("div", "detail-stats");
  for (const texteStat of detailsStatsArsenal(arme)) {
    stats.append(elementArsenal("span", "", texteStat));
  }

  const relations = elementArsenal("div", "detail-relations");
  const parent = parentsArsenal.get(arme.id);
  let origine = "Arme de base de la famille (obtenue via un boss).";
  if (parent) origine = comparerParentArsenal(arme, parent);
  else if (famillesMelee.includes(arme.id)) origine = "Arme de départ, tirée au sort entre l’épée et la batte.";

  let suite = "Évolution finale de cette branche.";
  if (arme.suites.length) {
    const noms = arme.suites.map(id => armesParId.get(id).nom);
    suite = "Évolutions suivantes : " + noms.join(" ou ") + ".";
  }
  relations.append(elementArsenal("p", "", origine), elementArsenal("p", "", suite));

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
      const colonne = elementArsenal("section", "famille-arme");
      colonne.dataset.famille = famille;
      colonne.style.setProperty("--famille-couleur", info.couleur);

      const onglet = elementArsenal("button", "", racine.nom);
      onglet.dataset.famille = famille;
      onglet.onclick = () => {
        // Un changement de famille revient toujours à sa racine.
        choisirFamilleArsenal(famille);
      };
      document.getElementById("familles-arsenal").append(onglet);

      const role = elementArsenal("p", "role-famille", info.role);

      const liste = elementArsenal("ul", "arbre-arme");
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
  // Revient au bouton Arsenal.
  revenirAccueil(arsenal, ouvrirArsenal);
};
