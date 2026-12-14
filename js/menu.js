const menu = document.getElementById("menu");
const accueil = document.getElementById("accueil");
const histoire = document.getElementById("histoire");
const ouvrirHistoire = document.getElementById("ouvrir-histoire");
const retour = document.getElementById("retour");
const infini = document.getElementById("infini");
const partie = document.getElementById("partie");
const quitter = document.getElementById("quitter");

// Histoire reste dans le menu tant que les niveaux ne sont pas jouables.
ouvrirHistoire.onclick = () => {
  accueil.hidden = true;
  histoire.hidden = false;
  retour.focus();
};

retour.onclick = () => {
  histoire.hidden = true;
  accueil.hidden = false;
  ouvrirHistoire.focus();
};

// La souris et le clavier partagent la même sélection (le focus du navigateur).
for (const bouton of [ouvrirHistoire, infini]) {
  bouton.onpointerenter = () => bouton.focus();
}

document.addEventListener("keydown", (event) => {
  // Échap ferme en priorité la fenêtre des compétences.
  if (document.querySelector("dialog").open) return;
  if (event.key === "Escape") {
    if (!histoire.hidden) retour.click();
    else if (!partie.hidden) quitter.click();
  }

  // En partie, on laisse Phaser gérer les flèches pour déplacer le joueur.
  if (menu.hidden || accueil.hidden) return;
  if (event.key === "ArrowUp" || event.key === "ArrowDown") {
    event.preventDefault();
    if (document.activeElement === ouvrirHistoire) infini.focus();
    else ouvrirHistoire.focus();
  }
});

// Phaser appelle cette fonction au démarrage et à chaque retour du mode Infini.
function creerMenu() {
  partie.hidden = true;
  menu.hidden = false;
  infini.disabled = false;
  ouvrirHistoire.focus();

  infini.onclick = () => {
    menu.hidden = true;
    partie.hidden = false;
    this.scene.start("infini");
  };
}
