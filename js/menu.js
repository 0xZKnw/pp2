const menu = document.getElementById("menu");
const decor = document.getElementById("decor");
const accueil = document.getElementById("accueil");
const histoire = document.getElementById("histoire");
const ouvrirHistoire = document.getElementById("ouvrir-histoire");
const retour = document.getElementById("retour");
const infini = document.getElementById("infini");
const enfer = document.getElementById("enfer");
const boutonsAccueil = [ouvrirHistoire, infini, enfer];
const partie = document.getElementById("partie");
const quitter = document.getElementById("quitter");
const pause = document.getElementById("pause");
const boutonsPause = Array.from(pause.querySelectorAll("button"));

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
for (const bouton of [...boutonsAccueil, ...boutonsPause]) {
  bouton.onpointermove = () => {
    // Sélectionne le bouton survolé pour que la touche Entrée l’active.
    bouton.focus();
  };
}

document.addEventListener("pointermove", () => {
  // Le survol reprend la priorité dès que la souris bouge.
  document.body.classList.remove("au-clavier");
});

document.addEventListener("keydown", (event) => {
  // Un pointeur immobile ne doit pas agrandir un deuxième bouton.
  if (event.key === "Tab" || event.key === "ArrowUp" || event.key === "ArrowDown") {
    document.body.classList.add("au-clavier");
  }

  if (document.querySelector("dialog").open || event.target.id === "recap") {
    return;
  }
  if (!partie.hidden && !pause.open && event.key.toLowerCase() === "i"
      && !event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey) {
    document.getElementById("inventaire").click();
    return;
  }
  if (event.key === "Escape" && !pause.open && !event.repeat) {
    if (!histoire.hidden) {
      retour.click();
    } else if (!partie.hidden) {
      event.preventDefault();
      quitter.click();
    }
  }

  // En partie, on laisse Phaser gérer les flèches pour déplacer le joueur.
  if (!pause.open && (menu.hidden || accueil.hidden)) {
    return;
  }
  if (event.key === "ArrowUp" || event.key === "ArrowDown") {
    event.preventDefault();
    const boutons = pause.open ? boutonsPause : boutonsAccueil;
    const index = boutons.indexOf(document.activeElement);
    const sens = event.key === "ArrowDown" ? 1 : -1;
    const nombre = boutons.length;
    boutons[(index + sens + nombre) % nombre].focus();
  }
});

function preparerPause(scene) {
  // Les deux modes utilisent le même menu de pause.
  scene.dureePauses = 0;
  let debutPause;
  quitter.onclick = () => {
    // Affiche les niveaux et les effets actuels sans créer un autre inventaire.
    if (scene.estMort) {
      scene.scene.start("menu");
      return;
    }
    debutPause = performance.now();
    scene.scene.pause();
    scene.afficherInventaire(document.getElementById("recap"));
    pause.returnValue = "reprendre";
    pause.showModal();
  };
  pause.onclose = () => {
    // Échap ferme aussi le dialogue et conserve la valeur « reprendre ».
    if (pause.returnValue === "menu") {
      scene.scene.start("menu");
      return;
    }
    scene.dureePauses += performance.now() - debutPause;
    scene.input.keyboard.resetKeys();
    if (!document.querySelector("dialog[open]")) {
      scene.scene.resume();
    }
  };
}

function creerMenu() {
  // Affiche le menu au démarrage et après chaque partie.
  partie.hidden = true;
  menu.hidden = false;
  lancerMusiqueMenu();
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    decor.play().catch(() => {
      // Si le navigateur refuse la lecture, conserver l’image fixe du menu.
      decor.load();
    });
  }
  ouvrirHistoire.focus();
  for (const bouton of [infini, enfer]) {
    bouton.disabled = false;
    bouton.onclick = () => {
      // Les deux modes utilisent la même scène avec des règles d’apparition différentes.
      musiqueMenu.pause();
      musiqueMenu.currentTime = 0;
      decor.pause();
      menu.hidden = true;
      partie.hidden = false;
      this.scene.start("infini", { enfer: bouton === enfer });
    };
  }
}
