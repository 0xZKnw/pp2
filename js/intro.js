const intro = document.getElementById("intro");
const videoIntro = intro.querySelector("video");
const invitation = intro.querySelector("p");

// Le menu se prépare derrière l’intro, mais il ignore les touches et les clics.
menu.inert = true; // inert bloque aussi la sélection des boutons au clavier.

function lancerIntro() {
  // Démarre la vidéo. Les navigateurs exigent une action du joueur pour autoriser le son.
  invitation.hidden = true;
  videoIntro.play().catch((erreur) => {
    // Attend une autre touche si celle-ci ne suffit pas, ou ouvre le menu si la vidéo est illisible.
    if (erreur.name === "NotAllowedError") {
      invitation.hidden = false;
    } else {
      fermerIntro();
    }
  });
}

function passerIntro() {
  // Ignore la première demi-seconde pour qu’un double-clic ne coupe pas l’intro.
  if (videoIntro.currentTime > 0.5) {
    fermerIntro();
  }
}

function fermerIntro() {
  // Coupe le son de la vidéo avant de lancer la musique, même si on passe l’intro.
  document.removeEventListener("keydown", toucheIntro);
  videoIntro.pause();
  intro.remove();
  menu.inert = false;
  lancerMusiqueMenu();
  ouvrirHistoire.focus();
}

function toucheIntro(event) {
  // N’importe quelle touche lance l’intro. Entrée, Espace et Échap la passent.
  if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) {
    return;
  }
  if (event.key === "Enter") {
    // Évite que la même pression active aussi le bouton sélectionné dans le menu.
    event.preventDefault();
  }
  if (event.key === "Escape") {
    fermerIntro();
  } else if (!invitation.hidden) {
    lancerIntro();
  } else if (event.key === "Enter" || event.key === " ") {
    passerIntro();
  }
}

intro.onclick = () => {
  // Le premier clic lance l’intro, un clic suivant la passe.
  if (invitation.hidden) {
    passerIntro();
  } else {
    lancerIntro();
  }
};
videoIntro.onended = fermerIntro;
document.addEventListener("keydown", toucheIntro);
// Avant cette ligne, l’intro attend le téléchargement de Phaser et ne peut pas réagir.
invitation.hidden = false;
