const atelier = document.getElementById("atelier");

function preparerArsenal(scene) {
  // Prépare les dessins partagés avec les deux modes de jeu.
  sceneAccueil = scene;
  actualiserSolde();
  solde.hidden = false;
  creerSpritesTir(scene);
  for (const arme of catalogueArmes) {
    if (arme.palette) dessinerVariante(scene, arme);
    else if (!arme.balle) textureMelee(scene, arme);
  }
}

const collectionJoueur = chargerArsenal();
const solde = document.getElementById("solde");
const reserve = document.getElementById("reserve");
const fiche = document.getElementById("fiche");
const familles = document.getElementById("familles");
const invocation = document.getElementById("invocation");
const sequence = document.getElementById("sequence");
const arsenal = document.getElementById("arsenal");
const butin = document.getElementById("butin");
const outils = document.getElementById("outils");
const regles = document.getElementById("regles-invocation");
const changerAtelier = document.getElementById("changer-atelier");
const single = document.getElementById("single");
const multi = document.getElementById("multi");
const passerPortail = document.getElementById("passer-portail");
const continuer = document.getElementById("continuer");
const nomsFamilles = { toutes: "Toutes", epee: "Mêlée", pistolet: "Pistolets", minigun: "Miniguns", rpg: "Spéciales" };
let sceneAccueil;
let familleVisible = "toutes";
let selectionArsenal;
let tirageMenu;
let dernierAchat = single;
let chargeDepuis = 0;

function actualiserSolde() {
  // Montre le prix réel et la distance aux deux garanties.
  solde.textContent = collectionJoueur.pieces.toLocaleString("fr-FR");
  single.disabled = collectionJoueur.pieces < 100;
  multi.disabled = collectionJoueur.pieces < 1000;
  document.getElementById("garanties").innerHTML =
    '<span>Légendaire ou mieux · ' + collectionJoueur.legendaire + '/50</span> <span>Mythique · ' + collectionJoueur.mythique + '/300</span>';
}

function memoriserArsenal() {
  // Sauvegarde le solde et les gains ensemble avant de lancer les effets.
  try {
    localStorage.setItem(cleArsenal, JSON.stringify(collectionJoueur));
  } catch {
    document.getElementById("erreur-stockage").hidden = false;
  }
  actualiserSolde();
}

function iconeArsenal(arme, verrouillee = false) {
  // Copie la texture de Phaser sans exporter d’image depuis file://.
  const source = sceneAccueil.textures.get(arme.id).getSourceImage();
  const icone = document.createElement("canvas");
  icone.width = source.width;
  icone.height = source.height;
  icone.setAttribute("aria-hidden", "true");
  icone.getContext("2d").drawImage(source, 0, 0);
  if (verrouillee) icone.className = "silhouette";
  else if (collectionJoueur.copies[arme.id] === 6) icone.className = "prisme";
  return icone;
}

function presenterArme(arme) {
  // Montre la vraie couleur dans la fiche et les gains, y compris pour un objet à découvrir.
  const socle = document.createElement("div");
  socle.className = "socle";
  const decor = document.createElement("canvas");
  decor.width = 384;
  decor.height = 216;
  decor.className = "horizon";
  decor.setAttribute("aria-hidden", "true");
  decor.getContext("2d").drawImage(horizonArme(arme.rang), 0, 0);
  socle.append(decor, iconeArsenal(arme));
  return socle;
}

function montrerFiche(arme) {
  // Détaille la variante même verrouillée et propose uniquement les actions possibles.
  selectionArsenal = arme;
  const profil = collectionJoueur;
  const ouverte = debloquee(profil, arme);
  const etoiles = (profil.copies[arme.id] || 1) - 1;
  const rarete = raretes[arme.rang];
  const prix = coutFragments[arme.rang];
  const degats = Math.round(arme.degats * puissanceCollection({ collection: profil }, arme));
  const titre = ouverte ? "Débloquée" : "Verrouillée";
  fiche.style.setProperty("--rang", rarete.couleur);
  fiche.dataset.rang = arme.rang;
  fiche.innerHTML = '<small>' + rarete.nom + " · " + nomsFamilles[familleArme(arme)] +
    "</small><h3>" + arme.nom + "</h3><div>" + titre + ' <span class="etoiles">' + "★".repeat(etoiles) +
    "</span></div><p>" + degats + " dégâts toutes les " + (arme.delai || dureeCoup) + " ms</p>";
  fiche.prepend(presenterArme(arme));
  if (arme.effet) {
    const effet = document.createElement("p");
    effet.textContent = arme.effet;
    fiche.append(effet);
  }
  for (const caseArme of reserve.children) {
    caseArme.setAttribute("aria-pressed", caseArme.dataset.id === arme.id);
  }
  if (ouverte && arme.balle) return;
  const action = document.createElement("button");
  if (ouverte) {
    action.disabled = profil.depart === arme.id;
    action.textContent = action.disabled ? "Équipée au départ" : "Équiper au départ";
  } else {
    action.disabled = profil.fragments < prix;
    action.textContent = "Débloquer · " + prix + " fragments";
  }
  action.onclick = () => {
    // Met à jour la grille et ramène la sélection sur l’objet utilisé.
    if (ouverte) profil.depart = arme.id;
    else if (!echangerFragments(profil, arme)) return;
    memoriserArsenal();
    remplirArsenal();
    reserve.querySelector('[aria-pressed="true"]').focus();
  };
  fiche.append(action);
}

function remplirArsenal() {
  // Filtre la collection et affiche les objets dans l’ordre des raretés.
  reserve.replaceChildren();
  let total = 0;
  let acquis = 0;
  let premiere;
  const triees = [...catalogueArmes].sort((a, b) => {
    // Place les communes en tête de la grille.
    return a.rang - b.rang;
  });
  for (const arme of triees) {
    if (familleVisible !== "toutes" && familleArme(arme) !== familleVisible) continue;
    if (!premiere) premiere = arme;
    total++;
    const ouverte = debloquee(collectionJoueur, arme);
    if (ouverte) acquis++;
    const bouton = document.createElement("button");
    bouton.dataset.id = arme.id;
    bouton.dataset.rang = arme.rang;
    bouton.title = arme.nom;
    bouton.style.setProperty("--rang", raretes[arme.rang].couleur);
    bouton.setAttribute("aria-label", arme.nom + (ouverte ? " débloquée" : " verrouillée"));
    bouton.append(iconeArsenal(arme, !ouverte));
    if (!ouverte) bouton.className = "verrou";
    if (collectionJoueur.depart === arme.id) bouton.className = "equipe";
    bouton.onclick = bouton.onfocus = () => {
      // Permet de lire les fiches avec les flèches et au clic.
      if (selectionArsenal !== arme) montrerFiche(arme);
    };
    reserve.append(bouton);
  }
  for (const bouton of familles.children) bouton.setAttribute("aria-pressed", bouton.dataset.famille === familleVisible);
  document.getElementById("compte").textContent = acquis + " / " + total + " débloquées · " + collectionJoueur.fragments + " fragments";
  montrerFiche(selectionArsenal || premiere);
}

function ecranAtelier(ecran) {
  // Ne garde qu’un écran actif et place le clavier sur sa commande principale.
  for (const page of [invocation, arsenal, regles, sequence, butin]) page.hidden = page !== ecran;
  outils.hidden = ecran !== invocation && ecran !== arsenal;
  solde.hidden = ecran === sequence;
  changerAtelier.textContent = ecran === arsenal ? "Invocation" : "Arsenal";
  if (ecran === arsenal) {
    remplirArsenal();
    reserve.querySelector('[aria-pressed="true"]').focus();
  } else if (ecran === invocation) {
    actualiserSolde();
    if (single.disabled) changerAtelier.focus();
    else if (dernierAchat.disabled) single.focus();
    else dernierAchat.focus();
  } else if (ecran === regles) document.getElementById("fermer-taux").focus();
  else if (ecran === sequence) passerPortail.focus();
  else continuer.focus();
}

function ouvrirAtelier(ecran) {
  // Le paysage animé remplace temporairement la vidéo du menu.
  accueil.hidden = true;
  decor.pause();
  atelier.hidden = false;
  document.getElementById("paysage").append(toilePortail);
  ecranAtelier(ecran);
  dessinerPortail(sceneAccueil, performance.now());
}

function fermerAtelier() {
  // Rend le focus à la rubrique quittée et arrête le dessin du portail.
  const id = arsenal.hidden ? "ouvrir-invocation" : "ouvrir-arsenal";
  atelier.hidden = true;
  accueil.hidden = false;
  toilePortail.remove();
  reserve.replaceChildren();
  fiche.replaceChildren();
  document.getElementById("recompenses").replaceChildren();
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    decor.play().catch(() => {
      // Garde le décor fixe si la lecture automatique est bloquée.
      decor.load();
    });
  }
  document.getElementById(id).focus();
}

function montrerLots() {
  // Révèle une seule fois les lots déjà payés, dans l’ordre du tirage.
  if (!tirageMenu) return;
  const liste = document.getElementById("recompenses");
  liste.replaceChildren();
  const lots = tirageMenu.lots;
  for (let i = 0; i < lots.length; i++) {
    const lot = lots[i];
    const arme = lot.arme;
    const caseLot = document.createElement("div");
    caseLot.style.setProperty("--rang", raretes[arme.rang].couleur);
    caseLot.style.animationDelay = i * 55 + "ms";
    caseLot.dataset.rang = arme.rang;
    const gain = lot.nouveau ? "Nouveau" : lot.fragment ? "+1 fragment" : "★".repeat(lot.etoiles);
    if (lot.nouveau) caseLot.className = "nouveau";
    caseLot.innerHTML = "<small>" + raretes[arme.rang].nom + "</small><strong>" + arme.nom + "</strong><span>" + gain + "</span>";
    caseLot.prepend(presenterArme(arme));
    liste.append(caseLot);
  }
  butin.querySelector("h2").textContent = lots.length === 1 ? "Invocation" : "Invocation ×10";
  tirageMenu = null;
  dessinerPortail(sceneAccueil, performance.now());
  ecranAtelier(butin);
  lancerMusiqueMenu();
}

function payerInvocation(nombre) {
  // Un clic consomme une seule fois le prix affiché, quel que soit le délai de révélation.
  if (invocation.hidden || atelier.hidden || tirageMenu) return;
  const lots = invoquer(collectionJoueur, nombre);
  if (!lots.length) return;
  memoriserArsenal();
  dernierAchat = nombre === 1 ? single : multi;
  tirageMenu = { ...preparerVoyage(lots), debut: performance.now(), phase: -1, note: -1 };
  chargeDepuis = 0;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    montrerLots();
    return;
  }
  musiqueMenu.pause();
  sceneAccueil.sound.context?.resume();
  document.getElementById("indice").textContent = "";
  ecranAtelier(sequence);
}

function navigationAtelier(event) {
  // Navigue de case en case et empêche les validations répétées de dépenser des pièces.
  if (atelier.hidden) return;
  if (event.repeat && ["Enter", " ", "Escape"].includes(event.key)) {
    event.preventDefault();
    return;
  }
  if (event.key === "Escape") {
    event.preventDefault();
    if (tirageMenu) montrerLots();
    else if (!regles.hidden || !butin.hidden) ecranAtelier(invocation);
    else fermerAtelier();
  }
  if (event.key === " " && [single, multi].includes(event.target) && !event.repeat) {
    chargeDepuis = performance.now();
  }
  if (!event.key.startsWith("Arrow")) return;
  event.preventDefault();
  const boutons = [...atelier.querySelectorAll("button:enabled")].filter(bouton => {
    // Ignore les boutons des pages masquées.
    return bouton.offsetWidth;
  });
  let saut = 1;
  if (reserve.contains(event.target) && ["ArrowUp", "ArrowDown"].includes(event.key)) {
    saut = getComputedStyle(reserve).gridTemplateColumns.split(" ").length;
  }
  if (event.key === "ArrowUp" || event.key === "ArrowLeft") saut *= -1;
  boutons[(boutons.indexOf(event.target) + saut + boutons.length) % boutons.length].focus();
}

for (const [famille, nom] of Object.entries(nomsFamilles)) {
  const bouton = document.createElement("button");
  bouton.textContent = nom;
  bouton.dataset.famille = famille;
  bouton.onclick = () => {
    // Commence par la première fiche de la nouvelle catégorie.
    familleVisible = famille;
    selectionArsenal = null;
    remplirArsenal();
  };
  familles.append(bouton);
}
for (let i = 0; i < raretes.length; i++) {
  const texte = document.createElement("span");
  texte.style.color = raretes[i].couleur;
  texte.textContent = raretes[i].nom + " " + (poidsInvocation[i] / 10).toLocaleString("fr-FR") + " %";
  document.getElementById("taux").append(texte);
}
document.getElementById("ouvrir-invocation").onclick = () => {
  // Entre directement sur le portail.
  ouvrirAtelier(invocation);
};
document.getElementById("ouvrir-arsenal").onclick = () => {
  // Ouvre la collection sur la dernière famille consultée.
  ouvrirAtelier(arsenal);
};
document.getElementById("sortir-atelier").onclick = fermerAtelier;
document.getElementById("voir-taux").onclick = () => {
  // Montre les chances avant tout achat.
  ecranAtelier(regles);
};
continuer.onclick = document.getElementById("fermer-taux").onclick = () => {
  // Replace le clavier sur la dernière formule utilisée.
  ecranAtelier(invocation);
};
changerAtelier.onclick = () => {
  // Passe de la collection au portail et inversement.
  ecranAtelier(arsenal.hidden ? arsenal : invocation);
};
single.onclick = () => {
  // Achète une arme.
  payerInvocation(1);
};
multi.onclick = () => {
  // Achète dix armes avec la garantie de la multi.
  payerInvocation(10);
};
passerPortail.onclick = montrerLots;
document.addEventListener("keydown", navigationAtelier);
document.addEventListener("keyup", event => {
  // Arrête la charge visuelle même si la sélection a changé.
  if (event.key === " ") chargeDepuis = 0;
});
