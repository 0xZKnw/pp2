// La couleur des traits de l’arbre change avec la famille.
const couleursFamillesArsenal = { epee: "#66faff", batte: "#ffcb43", pistolet: "#ff8047" };

// Une arme peut avoir deux parents : la Lame élémentaire vient du givre ou du feu.
const parentsArsenal = new Map();
for (const arme of catalogueArmes) {
  for (const enfant of arme.suites) {
    if (!parentsArsenal.has(enfant)) parentsArsenal.set(enfant, []);
    parentsArsenal.get(enfant).push(arme);
  }
}

// Décors du coffre posés dans l’Arsenal, rangés par famille, plus celui de la grande carte.
const decorsArsenal = { epee: [], batte: [], pistolet: [] };
let decorFicheArsenal = null;
let familleArsenal = "epee";
let animationArsenal = 0;
let dernierDecorArsenal = -Infinity;

function elementArsenal(balise, classe, texte) {
  // Crée un élément de la fiche en gardant le texte séparé du HTML.
  const element = document.createElement(balise);
  if (classe) element.className = classe;
  if (texte !== undefined) element.textContent = texte;
  return element;
}

function iconeArsenal(arme, classe, largeur) {
  // Dessine l’arme avec sa vraie apparence. La largeur dépend de la taille de l’image, comme dans le coffre.
  const canvas = elementArsenal("canvas", classe);
  canvas.width = 1;
  canvas.height = 1;
  canvas.setAttribute("aria-hidden", "true");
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
    canvas.style.width = largeur(canvas.width) + "%";
    canvas.classList.add("chargee");
  };
  image.src = fichierImageArme(arme);
  return canvas;
}

function decorArsenal(arme) {
  // Prépare le décor du coffre de l’arme et le peint une première fois.
  const tableau = creerTableau(tableauxArmes[arme.id]);
  dessinerTableau(tableau, 2.65);
  return tableau;
}

function detailsStatsArsenal(arme) {
  // Nomme les particularités de l’arme, sans aucun chiffre : ni dégâts, ni cadence.
  const attributs = [];
  if (arme.double) attributs.push("Double lame");
  if (arme.paire) attributs.push("Une arme dans chaque main");
  if (arme.portee && (arme.famille !== "epee" || arme.portee >= armesParId.get("longue").portee)) {
    attributs.push("Longue portée");
  }
  if (arme.arc > 2) attributs.push("Balayage large");
  if (arme.zone) attributs.push("Explosion");
  if (arme.onde) attributs.push("Onde de choc");
  if (arme.recul) attributs.push("Projette au troisième coup");
  if (arme.givre) attributs.push("Gel");
  if (arme.incendie) attributs.push("Brûlure");
  return attributs;
}

function afficherLegendeArsenal() {
  // Affiche une fois les six couleurs de cadre : ce sont elles qui montrent la rareté.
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
  // Présente une arme devant son décor de coffre. La couleur du cadre donne la rareté.
  const fiche = elementArsenal("article", "carte-arsenal");
  fiche.tabIndex = 0;
  fiche.setAttribute("role", "button");
  fiche.setAttribute("aria-pressed", "false");
  fiche.setAttribute("aria-label", arme.nom + ", " + raretes[arme.rang].nom);
  fiche.setAttribute("aria-description", arme.effet);
  fiche.dataset.arme = arme.id;
  fiche.dataset.rang = arme.rang;
  fiche.style.setProperty("--couleur", raretes[arme.rang].couleur);

  const tableau = decorArsenal(arme);
  decorsArsenal[arme.famille].push(tableau);
  const vitre = elementArsenal("span", "vitre");
  vitre.append(tableau.toile, iconeArsenal(arme, "icone-arme", largeur => Math.min(94, 34 + largeur * .62)));
  const cadre = elementArsenal("span", "cadre-tuile");
  cadre.append(vitre);
  fiche.append(cadre, elementArsenal("strong", "", arme.nom));

  fiche.onclick = () => {
    // Révèle la fiche détaillée sans quitter la famille.
    selectionnerArmeArsenal(arme);
  };
  fiche.onkeydown = (event) => {
    // Entrée ou Espace permet aussi de choisir une arme au clavier.
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      selectionnerArmeArsenal(arme);
    }
  };
  return fiche;
}

function suiteCommune(enfants) {
  // Renvoie la suite partagée par toutes les armes d’un même choix, comme le givre et le feu.
  const premiere = enfants[0].suites.join();
  if (enfants.length < 2 || !premiere) return null;
  for (const enfant of enfants) {
    if (enfant.suites.join() !== premiere) return null;
  }
  return enfants[0].suites;
}

function creerNoeudArsenal(arme, cacherSuites = false) {
  // Place une arme dans l’arbre et accroche ses évolutions en dessous.
  const noeud = document.createElement("li");
  noeud.append(creerCarteArsenal(arme));
  if (!arme.suites.length || cacherSuites) return noeud;
  const enfants = arme.suites.map(id => armesParId.get(id));
  const commune = suiteCommune(enfants);
  const liste = document.createElement("ul");
  for (const enfant of enfants) {
    const branche = creerNoeudArsenal(enfant, Boolean(commune));
    if (commune) branche.append(elementArsenal("span", "vers-jonction"));
    liste.append(branche);
  }
  noeud.append(liste);
  if (commune) {
    // Les branches se rejoignent : la suite commune n’est dessinée qu’une fois, sous elles toutes.
    const jonction = elementArsenal("ul", "jonction");
    jonction.style.setProperty("--branches", enfants.length);
    for (const id of commune) jonction.append(creerNoeudArsenal(armesParId.get(id)));
    noeud.append(jonction);
  }
  return noeud;
}

function collecterCheminArsenal(arme) {
  // Rassemble les ancêtres et les évolutions accessibles depuis l’arme choisie.
  const chemin = new Set([arme.id]);
  const aRemonter = [arme.id];
  while (aRemonter.length) {
    for (const parent of parentsArsenal.get(aRemonter.pop()) || []) {
      chemin.add(parent.id);
      aRemonter.push(parent.id);
    }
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

function creerGrandeCarteArsenal(arme) {
  // Reprend en grand la carte du coffre : contour de la famille, décor, arme et emblème.
  const carte = elementArsenal("div", "carte-fiche");
  carte.dataset.famille = arme.famille;
  decorFicheArsenal = decorArsenal(arme);
  const taille = arme.famille === "pistolet" ? largeur => 48 + largeur * .9 : largeur => 76 + largeur * .5;
  const tableau = elementArsenal("span", "tableau");
  tableau.append(decorFicheArsenal.toile, iconeArsenal(arme, "arme-offerte", largeur => 100 * taille(largeur) / largeurTableau));
  const cadre = elementArsenal("span", "cadre");
  cadre.append(tableau);
  carte.append(cadre, elementArsenal("span", "embleme"));
  return carte;
}

function arreterApercuArsenal() {
  // Libère la vidéo précédente quand on change de carte ou que l’on ferme l’arsenal.
  const video = document.querySelector("#detail-arsenal video");
  if (!video) return;
  video.pause();
  video.removeAttribute("src");
  video.load();
  video.remove();
}

function creerApercuArsenal(arme) {
  // Une seule démonstration muette tourne en boucle, avec lecture manuelle si les animations sont réduites.
  const video = elementArsenal("video", "apercu-arme");
  const description = arme.unique ? arme.nom + " puis " + arme.unique : arme.nom + " en combat";
  video.tabIndex = 0;
  video.setAttribute("role", "button");
  video.setAttribute("aria-label", description + " — lecture ou pause");
  video.muted = true;
  video.playsInline = true;
  video.loop = true;
  video.onclick = () => {
    // Un clic sur la scène suffit, sans barre de lecture par-dessus le combat.
    if (video.paused) video.play().catch(erreur => {
      // Un changement de fiche peut interrompre le démarrage de la lecture.
      if (erreur.name !== "AbortError") console.warn(arme.nom, erreur);
    });
    else video.pause();
  };
  video.onkeydown = event => {
    // Conserve la lecture au clavier même avec les animations automatiques désactivées.
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    if (!event.repeat) video.click();
  };
  video.autoplay = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  video.src = "assets/apercus/" + arme.id + ".webm";
  const espace = elementArsenal("div", "espace-apercu");
  espace.append(video);
  return espace;
}

function selectionnerArmeArsenal(arme) {
  // Met en valeur la lignée de l’arme et affiche sa grande carte.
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

  arreterApercuArsenal();
  detail.replaceChildren();
  detail.style.setProperty("--couleur", raretes[arme.rang].couleur);

  const gemmes = elementArsenal("span", "gemmes");
  gemmes.setAttribute("aria-label", raretes[arme.rang].nom);
  for (let i = 0; i <= arme.rang; i++) gemmes.append(document.createElement("b"));
  const nom = elementArsenal("h3", "", arme.nom);
  const effet = elementArsenal("p", "detail-effet", arme.effet);
  const stats = elementArsenal("div", "detail-stats");
  for (const texteStat of detailsStatsArsenal(arme)) {
    stats.append(elementArsenal("span", "", texteStat));
  }

  const relations = elementArsenal("div", "detail-relations");
  const parents = parentsArsenal.get(arme.id);
  let origine = "Arme de base de la famille (obtenue via un boss).";
  if (parents) origine = "Évolution de " + parents.map(parent => parent.nom).join(" ou de ") + ".";
  else if (famillesMelee.includes(arme.id)) origine = "Arme de départ, tirée au sort entre l’épée et la batte.";
  let suite = "Évolution finale de cette branche.";
  if (arme.suites.length) {
    const noms = arme.suites.map(id => armesParId.get(id).nom);
    suite = "Évolutions suivantes : " + noms.join(" ou ") + ".";
  }
  relations.append(elementArsenal("p", "", origine), elementArsenal("p", "", suite));

  detail.append(creerGrandeCarteArsenal(arme), gemmes, nom, effet, stats, relations, creerApercuArsenal(arme));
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
      const colonne = elementArsenal("section", "famille-arme");
      colonne.dataset.famille = famille;
      colonne.style.setProperty("--famille-couleur", couleursFamillesArsenal[famille] || "#ffda71");

      // L’onglet porte l’emblème de la famille, le même que sur les cartes du coffre.
      const onglet = elementArsenal("button");
      onglet.dataset.famille = famille;
      const embleme = elementArsenal("span", "embleme-famille");
      embleme.setAttribute("aria-hidden", "true");
      onglet.append(embleme, racine.nom);
      onglet.onclick = () => {
        // Un changement de famille revient toujours à sa racine.
        choisirFamilleArsenal(famille);
      };
      document.getElementById("familles-arsenal").append(onglet);

      const liste = elementArsenal("ul", "arbre-arme");
      liste.append(creerNoeudArsenal(racine));
      colonne.append(liste);
      conteneur.append(colonne);
    }
  }
  choisirFamilleArsenal(famillesArmes[0]);
}

function choisirFamilleArsenal(famille) {
  // Garde un seul arbre visible et synchronise la fiche et les onglets.
  familleArsenal = famille;
  for (const bouton of document.querySelectorAll("#familles-arsenal button")) {
    bouton.setAttribute("aria-pressed", bouton.dataset.famille === famille);
  }
  for (const arbre of document.querySelectorAll("#arbres-armes .famille-arme")) {
    arbre.hidden = arbre.dataset.famille !== famille;
  }
  selectionnerArmeArsenal(armesParId.get(famille));
  document.getElementById("arbres-armes").scrollTop = 0;
}

function animerArsenal(maintenant) {
  // Anime 15 fois par seconde les décors de la famille affichée et celui de la grande carte.
  if (maintenant - dernierDecorArsenal > 66) {
    dernierDecorArsenal = maintenant;
    for (const tableau of [...decorsArsenal[familleArsenal], decorFicheArsenal]) {
      dessinerTableau(tableau, maintenant / 1000);
    }
  }
  animationArsenal = requestAnimationFrame(animerArsenal);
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
  // Arrête le décor du menu pendant la consultation des arbres. Sans animation, les décors restent fixes.
  decor.pause();
  afficherArbresArsenal();
  accueil.hidden = true;
  arsenal.hidden = false;
  document.getElementById("arbres-armes").scrollTop = 0;
  retourArsenal.focus({ preventScroll: true });
  cancelAnimationFrame(animationArsenal);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) animationArsenal = requestAnimationFrame(animerArsenal);
};

retourArsenal.onclick = () => {
  // Arrête les décors puis revient au bouton Arsenal.
  arreterApercuArsenal();
  cancelAnimationFrame(animationArsenal);
  revenirAccueil(arsenal, ouvrirArsenal);
};
