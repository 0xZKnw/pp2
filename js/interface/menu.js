const menu = document.getElementById("menu");
const decor = document.getElementById("decor");
const accueil = document.getElementById("accueil");
const histoire = document.getElementById("histoire");
const ouvrirHistoire = document.getElementById("ouvrir-histoire");
const retour = document.getElementById("retour");
const arsenal = document.getElementById("arsenal");
const ouvrirArsenal = document.getElementById("ouvrir-arsenal");
const retourArsenal = document.getElementById("retour-arsenal");
const parametres = document.getElementById("parametres");
const ouvrirParametres = document.getElementById("ouvrir-parametres");
const retourParametres = document.getElementById("retour-parametres");
const ouvrirCommandes = document.getElementById("ouvrir-commandes");
const commandes = document.getElementById("commandes");
const retourCommandes = document.getElementById("retour-commandes");
const pleinEcranMenu = document.getElementById("plein-ecran-menu");
const etatEcran = pleinEcranMenu.querySelector("span");
const degatsMenu = document.getElementById("degats-menu");
const reinitialiser = document.getElementById("reinitialiser");
const infini = document.getElementById("infini");
const difficulte = document.getElementById("difficulte");
const normal = document.getElementById("normal");
const enfer = document.getElementById("enfer");
const retourDifficulte = document.getElementById("retour-difficulte");
const credits = document.getElementById("credits");
const ouvrirCredits = document.getElementById("ouvrir-credits");
const retourCredits = document.getElementById("retour-credits");
const generique = document.getElementById("generique");
const testsBoss = document.getElementById("tests-boss");
const ouvrirTestsBoss = document.getElementById("ouvrir-tests-boss");
const retourTestsBoss = document.getElementById("retour-tests-boss");
const demos = [...document.querySelectorAll("#demos button:not(#retour-tests-boss)")];
const boutonsTests = [...demos, retourTestsBoss];
const guide = document.getElementById("guide");
const ouvrirGuide = document.getElementById("ouvrir-guide");
const retourGuide = document.getElementById("retour-guide");
const ongletsGuide = [...guide.querySelectorAll("nav button")];
const fichesGuide = document.getElementById("fiches-guide");

const detailGuide = document.getElementById("detail-guide");

function choisirCarteGuide(bouton, carte) {
  // Garde la sélection visible et compare les niveaux dans une seule fiche.
  const ancien = fichesGuide.querySelector('[aria-pressed="true"]');
  if (ancien) {
    ancien.tabIndex = -1;
    ancien.setAttribute("aria-pressed", false);
  }
  bouton.tabIndex = 0;
  bouton.setAttribute("aria-pressed", true);
  const rarete = raretes[carte.rang];
  const progressive = rangCompetence(carte, 1) !== rangCompetence(carte, carte.niveauMax);
  const condition = {
    "Tir lointain": "Incompatible avec À bout portant",
    "À bout portant": "Incompatible avec Tir lointain"
  }[carte.nom];
  detailGuide.style.setProperty("--couleur", rarete.couleur);
  detailGuide.innerHTML = '<span class="icone-guide"></span><h3>' + carte.nom + "</h3><div>" +
    [progressive ? "Rareté progressive" : rarete.nom, lienCarte(carte)].filter(Boolean).join(" · ") + "</div>";
  placerIcone(detailGuide.firstChild, carte.icone);
  if (condition) detailGuide.insertAdjacentHTML("beforeend", "<strong>" + condition + "</strong>");
  for (let niveau = 1; niveau <= carte.niveauMax; niveau++) {
    const ligne = document.createElement("p");
    const palier = raretes[rangCompetence(carte, niveau)];
    const precision = progressive ? " · " + palier.nom : "";
    ligne.innerHTML = "<b>Niveau " + niveau + precision + "</b>" + decrireEffet(carte, niveau);
    ligne.style.setProperty("--couleur", palier.couleur);
    detailGuide.append(ligne);
  }
  detailGuide.scrollTop = 0;
}

function afficherGuide(index) {
  // Les statistiques se consultent par attribut, les passifs par famille d’armes.
  const attributs = {
    Combat: ["Puissance", "Agilité", "Précision", "Concentration", "Amplification"],
    Défense: ["Vitalité", "Carapace", "Réflexes"],
    Mobilité: ["Sprint", "Ruée", "Recharge rapide", "Dash prolongé"],
    Progression: ["Aimant", "Savoir", "Bénédiction"]
  };
  // Trie uniquement l’affichage pour préserver l’ordre du catalogue en partie.
  const cartes = [[...passives, ...capacites], actives, boosts][index].slice().sort((a, b) => a.rang - b.rang);
  for (const bouton of ongletsGuide) bouton.setAttribute("aria-pressed", bouton === ongletsGuide[index]);
  fichesGuide.replaceChildren();
  const groupes = new Map();
  for (const carte of cartes) {
    let titre = raretes[carte.rang].nom;
    if (index === 0) titre = lienCarte(carte) || "Universels";
    if (index === 2) titre = Object.keys(attributs).find(nom => attributs[nom].includes(carte.nom)) || "Autres";
    if (!groupes.has(titre)) {
      const groupe = document.createElement("section");
      groupe.innerHTML = "<h3>" + titre + "</h3>";
      fichesGuide.append(groupe);
      groupes.set(titre, groupe);
    }
    const bouton = document.createElement("button");
    bouton.tabIndex = -1;
    bouton.setAttribute("aria-pressed", false);
    bouton.style.setProperty("--couleur", raretes[carte.rang].couleur);
    bouton.innerHTML = '<span class="cadre-tuile"><span class="icone-guide"></span></span>' + carte.nom;
    placerIcone(bouton.querySelector(".icone-guide"), carte.icone);
    bouton.onclick = () => choisirCarteGuide(bouton, carte);
    groupes.get(titre).append(bouton);
  }
  fichesGuide.scrollTop = 0;
  choisirCarteGuide(fichesGuide.querySelector("button"), cartes[0]);
  ongletsGuide[index].focus({ preventScroll: true });
}

ouvrirGuide.onclick = () => {
  // Ouvre le catalogue sans démarrer de partie.
  decor.pause();
  accueil.hidden = true;
  guide.hidden = false;
  afficherGuide(0);
};
retourGuide.onclick = () => revenirAccueil(guide, ouvrirGuide);
for (const [index, bouton] of ongletsGuide.entries()) bouton.onclick = () => afficherGuide(index);

const lignesAccueil = [ouvrirHistoire, infini, ouvrirArsenal, ouvrirGuide, ouvrirParametres, ouvrirCredits];
const boutonsAccueil = [...lignesAccueil, ouvrirTestsBoss];
const coop = document.getElementById("coop");
const boutonsDifficulte = [normal, enfer, coop, retourDifficulte];
const partie = document.getElementById("partie");
let ouvrirPause;
const pause = document.getElementById("pause");
const contenuPause = document.getElementById("contenu-pause");
const parametresPause = document.getElementById("parametres-pause");
const boutonsPause = Array.from(pause.querySelectorAll("button"));
const finPartie = document.getElementById("fin-partie");
const boutonsFin = Array.from(finPartie.querySelectorAll("button"));

function actualiserPleinEcran() {
  // Actualise le réglage même si Échap quitte le plein écran.
  const actif = Boolean(document.fullscreenElement);
  pleinEcranMenu.setAttribute("aria-pressed", actif);
  etatEcran.textContent = actif ? "Activé" : "Désactivé";
}

async function basculerPleinEcran() {
  // Agrandit toute la page pour conserver le plein écran entre le menu et la partie.
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await document.documentElement.requestFullscreen();
    }
  } catch {
    etatEcran.textContent = "Réessayer";
  }
}

if (document.fullscreenEnabled) {
  pleinEcranMenu.onclick = basculerPleinEcran;
  document.onfullscreenchange = actualiserPleinEcran;
} else {
  pleinEcranMenu.disabled = true;
  etatEcran.textContent = "Indisponible";
}

function reglerDegats(actif) {
  // Applique le choix aux prochains coups, l’indique sur le bouton et le mémorise.
  affichageDegats = actif;
  degatsMenu.setAttribute("aria-pressed", actif);
  degatsMenu.querySelector("span").textContent = actif ? "Activé" : "Désactivé";
  try {
    localStorage.setItem("time-travel-degats", actif);
  } catch {
    // Sans stockage, le réglage reste actif jusqu’à la fermeture de la page.
  }
}

degatsMenu.onclick = () => {
  // Inverse le réglage, depuis le menu ou pendant une pause.
  reglerDegats(!affichageDegats);
};

try {
  // Le stockage contient du texte. Sans choix enregistré, les dégâts sont affichés.
  reglerDegats(localStorage.getItem("time-travel-degats") !== "false");
} catch {
  // Si le navigateur refuse le stockage en local, garder l’affichage par défaut.
}

reinitialiser.onclick = () => {
  // Restaure les volumes, l’affichage des dégâts et le mode fenêtré.
  reinitialiserVolumes();
  reglerDegats(true);
  if (document.fullscreenElement) basculerPleinEcran();
};

// Réinitialiser et Retour partagent la dernière ligne.
const lignesParametres = Array.from(parametres.querySelectorAll("input, button:enabled"))
  .filter(element => element !== retourParametres);

ouvrirTestsBoss.onclick = () => {
  // Garde le décor du menu pendant le choix du combat.
  accueil.hidden = true;
  testsBoss.hidden = false;
  demos[0].focus();
};

retourTestsBoss.onclick = () => {
  // Rend le focus à la case du menu principal.
  revenirAccueil(testsBoss, ouvrirTestsBoss);
};

function naviguerTestsBoss(event) {
  // Deux colonnes, avec Retour à la dernière place.
  if (event.key === "Escape") return retourTestsBoss.click();
  const pas = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -2, ArrowDown: 2 }[event.key];
  if (!pas) return;
  event.preventDefault();
  const i = boutonsTests.indexOf(document.activeElement);
  const n = boutonsTests.length;
  boutonsTests[(i + pas + n) % n].focus();
}

function afficherDifficulte(ouverte) {
  // Conserve le titre et le décor pendant le choix de la difficulté.
  for (const bouton of boutonsAccueil) bouton.hidden = ouverte;
  difficulte.hidden = !ouverte;
}

infini.onclick = () => {
  // Attend la confirmation du joueur avant de lancer le portail.
  afficherDifficulte(true);
  normal.focus();
};

retourDifficulte.onclick = () => {
  // Replace la sélection sur le bouton qui a ouvert le choix.
  afficherDifficulte(false);
  infini.focus();
};

function afficherParametres() {
  // Réutilise les mêmes réglages dans la fenêtre de pause sans la fermer.
  if (pause.open) {
    pause.append(parametres, commandes);
    contenuPause.hidden = true;
    pause.setAttribute("aria-labelledby", "titre-parametres");
  } else {
    accueil.hidden = true;
  }
  parametres.hidden = false;
  volumeMusique.focus();
}

ouvrirParametres.onclick = afficherParametres;
parametresPause.onclick = afficherParametres;

retourParametres.onclick = () => {
  // Replace la sélection sur le bouton qui a ouvert les réglages.
  parametres.hidden = true;
  if (pause.open) {
    menu.append(parametres, commandes);
    contenuPause.hidden = false;
    pause.setAttribute("aria-labelledby", "titre-pause");
    parametresPause.focus();
  } else {
    accueil.hidden = false;
    ouvrirParametres.focus();
  }
};

ouvrirCommandes.onclick = () => {
  // Affiche les raccourcis sans modifier les touches du jeu.
  parametres.hidden = true;
  commandes.hidden = false;
  if (pause.open) pause.setAttribute("aria-labelledby", "titre-commandes");
  retourCommandes.focus();
};

retourCommandes.onclick = () => {
  // Revient au même endroit dans les réglages.
  commandes.hidden = true;
  parametres.hidden = false;
  if (pause.open) pause.setAttribute("aria-labelledby", "titre-parametres");
  ouvrirCommandes.focus();
};

let animationCredits;

function arreterDefilement() {
  // Laisse le joueur parcourir les crédits à son rythme.
  cancelAnimationFrame(animationCredits);
}

ouvrirCredits.onclick = () => {
  // Repart du haut en laissant trois secondes pour lire les premiers noms.
  accueil.hidden = true;
  credits.hidden = false;
  retourCredits.focus();
  generique.scrollTop = 0;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const debut = performance.now() + 3000;
  function defiler(temps) {
    // Parcourt la hauteur disponible en vingt secondes, quelle que soit la taille de l’écran.
    const progression = Math.max(0, (temps - debut) / 20000);
    generique.scrollTop = progression * (generique.scrollHeight - generique.clientHeight);
    if (progression < 1) animationCredits = requestAnimationFrame(defiler);
  }
  animationCredits = requestAnimationFrame(defiler);
};

generique.onwheel = arreterDefilement;
generique.onpointerdown = arreterDefilement;
generique.addEventListener("focusin", arreterDefilement);

retourCredits.onclick = () => {
  // Arrête le défilement et revient au bouton Crédits.
  arreterDefilement();
  credits.hidden = true;
  accueil.hidden = false;
  ouvrirCredits.focus();
};

// La souris et le clavier partagent la même sélection (le focus du navigateur).
for (const bouton of [...boutonsAccueil, ...boutonsTests, ...boutonsDifficulte, ...boutonsPause, ...boutonsFin, ...parametres.querySelectorAll("button"), retourCommandes, retourArsenal]) {
  bouton.onpointermove = () => {
    // Sélectionne le bouton survolé pour que la touche Entrée l’active.
    bouton.focus();
  };
}

document.addEventListener("pointermove", (event) => {
  // Réaffiche la flèche avant de sélectionner le bouton survolé.
  if (event.pointerType === "mouse") {
    document.body.classList.remove("au-clavier");
    // La carte survolée prend la sélection des flèches : une seule reste donc en surbrillance.
    const carte = event.target.closest?.("#choix:not(.tirage) button, #lots:not(.tirage, .choisi) .lot-arme");
    if (carte && carte !== document.activeElement) carte.focus();
  }
}, true);

document.addEventListener("click", (event) => {
  // Ignore les validations au clavier et les clics simulés par le jeu.
  if (!event.detail || !event.target.closest("button:enabled, a[href]") ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }
  const eclat = document.createElement("span");
  eclat.className = "eclat-clic";
  eclat.style.left = event.clientX + "px";
  eclat.style.top = event.clientY + "px";
  // Une fenêtre ouverte recouvre le reste de la page, y compris les effets.
  const conteneur = document.querySelector("dialog[open]") || document.body;
  conteneur.append(eclat);
  // Nettoie aussi l’éclat si la fenêtre se ferme avant la fin de l’animation.
  setTimeout(() => eclat.remove(), 300);
});

const touchesNavigation = ["tab", "enter", "escape", " ", "shift", "z", "q", "s", "d", "i"];
document.addEventListener("keydown", (event) => {
  // Masque le pointeur pour les menus et les déplacements en partie.
  if (event.key.startsWith("Arrow") || touchesNavigation.includes(event.key.toLowerCase())) {
    document.body.classList.add("au-clavier");
  }
}, true);

document.addEventListener("keydown", (event) => {
  // Le premier écran visible traite la touche. Les retours empêchent Échap de fermer plusieurs écrans.
  if (menu.inert || partie.inert) return;
  if (!testsBoss.hidden) return naviguerTestsBoss(event);
  if (!salon.hidden) return naviguerSalon(event);
  if (!histoire.hidden) return naviguerHistoire(event);
  if (!guide.hidden) {
    // Les flèches horizontales changent de catégorie, les verticales sélectionnent une compétence.
    const index = ongletsGuide.indexOf(guide.querySelector('nav [aria-pressed="true"]'));
    if (event.key === "Escape") retourGuide.click();
    else if (event.key === "ArrowRight") afficherGuide((index + 1) % ongletsGuide.length);
    else if (event.key === "ArrowLeft") afficherGuide((index + ongletsGuide.length - 1) % ongletsGuide.length);
    else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const boutons = [...fichesGuide.querySelectorAll("button")];
      const position = boutons.findIndex(bouton => bouton.tabIndex === 0);
      const pas = event.key === "ArrowDown" ? 1 : -1;
      const suivant = boutons[(position + pas + boutons.length) % boutons.length];
      suivant.click();
      suivant.focus({ preventScroll: true });
      suivant.scrollIntoView({ block: "nearest" });
    }
    else return;
    event.preventDefault();
    return;
  }
  if (!arsenal.hidden) return naviguerArsenal(event);
  if (!credits.hidden) {
    // Les flèches parcourent le générique sans déplacer la sélection de l’accueil.
    if (event.key === "Escape" && !event.repeat) {
      retourCredits.click();
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      arreterDefilement();
      generique.scrollTop += event.key === "ArrowDown" ? 45 : -45;
    }
    return;
  }
  if (finPartie.open) {
    // Laisse Échap fermer le bilan et les flèches défiler dans la liste des compétences.
    if (event.target.id !== "competences-fin" && event.key.startsWith("Arrow")) {
      event.preventDefault();
      const autre = document.activeElement === boutonsFin[0] ? 1 : 0;
      boutonsFin[autre].focus();
    }
    return;
  }
  if (document.querySelector("dialog").open || event.target.id === "recap") return;
  if (!commandes.hidden || !parametres.hidden) {
    // Échap remonte d’un seul écran, sans fermer la pause ni transmettre la touche à Phaser.
    event.stopPropagation();
    if (event.key === "Escape") {
      event.preventDefault();
      if (!event.repeat) {
        const boutonRetour = commandes.hidden ? retourParametres : retourCommandes;
        boutonRetour.click();
      }
      return;
    }
    if (!commandes.hidden) return;
    if (event.key === "ArrowRight" && document.activeElement === reinitialiser) {
      event.preventDefault();
      retourParametres.focus();
    } else if (event.key === "ArrowLeft" && document.activeElement === retourParametres) {
      event.preventDefault();
      reinitialiser.focus();
    }
  }
  if (event.key === "Escape" && !pause.open && !event.repeat) {
    if (!difficulte.hidden) {
      retourDifficulte.click();
    } else if (!partie.hidden) {
      event.preventDefault();
      ouvrirPause?.();
    }
  }

  // En partie, on laisse Phaser gérer les flèches pour déplacer le joueur.
  if (!pause.open && menu.hidden) return;
  naviguerBoutons(event);
});

function naviguerBoutons(event) {
  // Les flèches horizontales parcourent les boutons du bas, de gauche à droite.
  const ligneBas = [ouvrirTestsBoss, ouvrirCredits];
  const place = ligneBas.indexOf(document.activeElement);
  if (event.key === "ArrowLeft" && place > 0) {
    event.preventDefault();
    ligneBas[place - 1].focus();
  } else if (event.key === "ArrowRight" && place !== -1 && place < ligneBas.length - 1) {
    event.preventDefault();
    ligneBas[place + 1].focus();
  }
  if (event.key === "ArrowUp" || event.key === "ArrowDown") {
    event.preventDefault();
    changerLigne(event.key === "ArrowDown" ? 1 : -1);
  }
}

function changerLigne(sens) {
  // Chaque ligne a un bouton de référence. Depuis Test de boss, monter revient à monter depuis Crédits.
  let choix = difficulte.hidden ? lignesAccueil : boutonsDifficulte;
  let ligne = document.activeElement;
  if (ligne === ouvrirTestsBoss) ligne = ouvrirCredits;
  if (!parametres.hidden) {
    choix = lignesParametres;
    if (ligne === retourParametres) ligne = reinitialiser;
  } else if (pause.open) {
    choix = boutonsPause;
  }
  const index = choix.indexOf(ligne);
  // Ajouter la longueur avant le reste de la division permet de remonter de la première ligne à la dernière.
  const nombre = choix.length;
  choix[(index + sens + nombre) % nombre].focus();
}

function afficherFinPartie(scene) {
  // Convertit les millisecondes de jeu en minutes et secondes.
  const duree = Math.floor(scene.tempsSurvie / 1000);
  const minutes = String(Math.floor(duree / 60)).padStart(2, "0");
  const secondes = String(duree % 60).padStart(2, "0");
  boutonsFin[0].hidden = !!scene.coop;
  document.getElementById("mode-fin").textContent = scene.coop ? "Infini · Coop" : scene.enfer ? "Infini · Enfer" : "Infini · Normal";
  document.getElementById("temps-fin").textContent = minutes + ":" + secondes;
  document.getElementById("eliminations-fin").textContent = scene.totalEliminations;
  document.getElementById("niveau-fin").textContent = scene.niveau;
  const liste = document.getElementById("competences-fin");
  scene.afficherRecap(liste);
  if (!liste.childElementCount && scene.coop?.hote !== false) liste.textContent = "Aucune compétence obtenue";
  if (scene.coop?.hote) {
    scene.coop.fin = true;
    scene.coop.envoyer({ type: "fin", bilan: liste.innerText, temps: scene.tempsSurvie,
      score: scene.totalEliminations, niveau: scene.niveau });
  }
  finPartie.returnValue = "menu";
  finPartie.onclose = () => {
    // Échap conserve la valeur par défaut. Rejouer garde le même mode.
    if (!scene.coop && finPartie.returnValue === "rejouer") {
      scene.scene.restart({ enfer: scene.enfer, bossDemo: scene.bossDemo });
    } else {
      scene.scene.start("menu");
    }
  };
  finPartie.showModal();
  liste.scrollTop = 0;
}

function reprendrePartie(scene, debutPause) {
  // Décompte la pause et attend la fermeture du dernier menu avant de reprendre.
  scene.dureePauses += performance.now() - debutPause;
  scene.input.keyboard.resetKeys();
  if (!document.querySelector("dialog[open]")) scene.scene.resume();
}

function preparerPause(scene) {
  // Les deux modes utilisent le même menu de pause.
  scene.dureePauses = 0;
  let debutPause;
  ouvrirPause = () => {
    // Affiche les niveaux et les effets actuels sans créer un autre inventaire.
    if (scene.coop?.pauseInvite || scene.coop?.fin) return;
    debutPause = performance.now();
    scene.scene.pause();
    scene.afficherRecap(document.getElementById("recap"));
    pause.returnValue = "reprendre";
    pause.showModal();
  };
  pause.onclose = () => {
    // Échap ferme aussi le dialogue et conserve la valeur « reprendre ».
    if (pause.returnValue === "menu") {
      scene.scene.start("menu");
      return;
    }
    reprendrePartie(scene, debutPause);
  };
}

function jouerDecor() {
  // Conserve l’image fixe si les animations sont réduites ou la lecture refusée.
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    decor.play().catch(() => decor.load());
  }
}

function revenirAccueil(ecran, bouton) {
  // Rétablit le décor et la sélection après l’histoire ou l’arsenal.
  ecran.hidden = true;
  accueil.hidden = false;
  jouerDecor();
  bouton.focus();
}

function creerMenu() {
  // Affiche le menu au démarrage et après chaque partie.
  fermerSalon();
  accueil.style.opacity = "";
  partie.hidden = true;
  menu.hidden = false;
  lancerMusiqueMenu();
  jouerDecor();
  ouvrirHistoire.focus();
  // Sans ce chargement anticipé, la première partie reste figée plusieurs secondes après le portail.
  // Phaser partage les images entre les scènes : la scène de jeu ne recharge pas celles déjà présentes.
  preload.call(this);
  this.load.start();
  infini.disabled = false;
  if (erreurSalon) {
    ouvrirSalon(this, erreurSalon);
    erreurSalon = "";
  }
  coop.onclick = () => {
    // Attend les deux navigateurs avant de démarrer la vague.
    ouvrirSalon(this);
  };
  for (const bouton of [normal, enfer, ...demos]) {
    bouton.disabled = false;
    bouton.onclick = async () => {
      // Les modes utilisent la même scène avec des règles d’apparition différentes.
      if (menu.inert) return;
      menu.inert = true;
      musiqueMenu.pause();
      musiqueMenu.currentTime = 0;
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        await ouvrirPortail(this);
      }
      // Quitter le menu en plein chargement ferait recharger les mêmes images en double.
      if (this.load.isLoading()) {
        await new Promise(resolve => this.load.once("complete", resolve));
      }
      decor.pause();
      menu.hidden = true;
      testsBoss.hidden = true;
      accueil.hidden = false;
      afficherDifficulte(false);
      menu.inert = false;
      partie.hidden = false;
      this.scene.start("infini", {
        enfer: bouton === enfer,
        bossDemo: demos.includes(bouton) ? bouton.id : null,
      });
    };
  }
}
