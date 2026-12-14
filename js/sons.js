const musiqueMenu = document.getElementById("musique-menu");
const sonSurvol = document.getElementById("son-survol");
const sonClic = document.getElementById("son-clic");

musiqueMenu.volume = 0.35;
sonSurvol.volume = 0.35;
sonClic.volume = 0.45;

async function jouerSon(son) {
  // Un deuxième survol peut arriver avant la fin du premier bruitage.
  if (son !== musiqueMenu) {
    son.currentTime = 0;
  }
  try {
    await son.play();
  } catch (erreur) {
    // Le navigateur peut bloquer la première lecture ou le jeu l'interrompre.
    if (erreur.name !== "NotAllowedError" && erreur.name !== "AbortError") {
      console.warn("Lecture audio impossible", son.src, erreur);
    }
  }
}

function lancerMusiqueMenu() {
  // Les interactions en partie ne doivent jamais relancer la musique.
  if (!document.getElementById("menu").hidden && musiqueMenu.paused) {
    jouerSon(musiqueMenu);
  }
}

// Certains navigateurs exigent un clic ou une touche avant d'autoriser le son.
document.addEventListener("keydown", lancerMusiqueMenu);
document.addEventListener("click", lancerMusiqueMenu);

document.addEventListener("pointerenter", (event) => {
  // Un seul son en entrant sur le bouton, même s'il contient une icône.
  if (event.target instanceof HTMLButtonElement && !event.target.disabled && event.pointerType === "mouse") {
    jouerSon(sonSurvol);
  }
}, true);

document.addEventListener("focusin", (event) => {
  // La sélection au clavier produit le même son que le survol.
  if (document.body.classList.contains("au-clavier") && event.target.matches("button")) {
    jouerSon(sonSurvol);
  }
});

document.addEventListener("click", (event) => {
  // Le clic et la validation par Entrée déclenchent la même action.
  if (event.target.closest("button:enabled")) {
    sonSurvol.pause();
    jouerSon(sonClic);
  }
});
