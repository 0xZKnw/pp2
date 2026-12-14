const menu = document.getElementById("menu");
const accueil = document.getElementById("accueil");
const histoire = document.getElementById("histoire");
const ouvrirHistoire = document.getElementById("ouvrir-histoire");
const retour = document.getElementById("retour");
const infini = document.getElementById("infini");
const partie = document.getElementById("partie");
const quitter = document.getElementById("quitter");

ouvrirHistoire.onclick = () => {
  // Affiche les époques disponibles sans lancer de niveau.
  accueil.hidden = true;
  histoire.hidden = false;
  retour.focus();
};

retour.onclick = () => {
  // Revient à l’accueil et replace la sélection sur Histoire.
  histoire.hidden = true;
  accueil.hidden = false;
  ouvrirHistoire.focus();
};

// La souris et le clavier partagent la même sélection (le focus du navigateur).
for (const bouton of [ouvrirHistoire, infini]) {
  bouton.onpointerenter = () => {
    // Sélectionne le bouton survolé pour que la touche Entrée l’active.
    bouton.focus();
  };
}

document.addEventListener("keydown", (event) => {
  // Gère le retour et la sélection au clavier en laissant le dialogue gérer Échap.
  if (document.querySelector("dialog").open) {
    return;
  }
  if (event.key === "Escape") {
    if (!histoire.hidden) {
      retour.click();
    } else if (!partie.hidden) {
      quitter.click();
    }
  }

  // En partie, on laisse Phaser gérer les flèches pour déplacer le joueur.
  if (menu.hidden || accueil.hidden) {
    return;
  }
  if (event.key === "ArrowUp" || event.key === "ArrowDown") {
    event.preventDefault();
    if (document.activeElement === ouvrirHistoire) {
      infini.focus();
    } else {
      ouvrirHistoire.focus();
    }
  }
});

function creerMenu() {
  // Affiche le menu au démarrage et après chaque partie.
  partie.hidden = true;
  menu.hidden = false;
  infini.disabled = false;
  ouvrirHistoire.focus();

  infini.onclick = () => {
    // Laisse Phaser démarrer une nouvelle partie en mode Infini.
    menu.hidden = true;
    partie.hidden = false;
    this.scene.start("infini");
  };
}
