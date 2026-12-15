const musiqueMenu = document.getElementById("musique-menu");
const sonSurvol = document.getElementById("son-survol");
const sonClic = document.getElementById("son-clic");

const volumeMusique = document.getElementById("volume-musique");
const volumeSons = document.getElementById("volume-sons");

function reglerVolume(curseur) {
  // Affiche le pourcentage et le convertit en volume audio compris entre 0 et 1.
  const volume = curseur.valueAsNumber / 100;
  document.querySelector('output[for="' + curseur.id + '"]').value = curseur.value + " %";
  curseur.style.setProperty("--niveau", curseur.value + "%");
  if (curseur === volumeMusique) {
    musiqueMenu.volume = volume;
  } else {
    sonClic.volume = volume;
    // Conserve le survol un peu plus discret que le clic.
    sonSurvol.volume = volume * 35 / 45;
  }
}

for (const curseur of [volumeMusique, volumeSons]) {
  const cle = "time-travel-" + curseur.id;
  try {
    curseur.value = localStorage.getItem(cle) ?? curseur.defaultValue;
  } catch {
    // Certains navigateurs refusent le stockage quand on ouvre index.html en local.
  }
  reglerVolume(curseur);

  curseur.oninput = () => {
    // Applique le volume pendant le déplacement du curseur.
    reglerVolume(curseur);
  };
  curseur.onchange = () => {
    // Fait écouter le nouveau volume des bruitages et mémorise le réglage choisi.
    if (curseur === volumeSons) {
      jouerSon(sonClic);
    }
    try {
      localStorage.setItem(cle, curseur.value);
    } catch {
      // Sans stockage, les réglages restent actifs jusqu’à la fermeture de la page.
    }
  };
}

function reinitialiserVolumes() {
  // Reprend les valeurs du HTML et efface uniquement les deux préférences audio.
  for (const curseur of [volumeMusique, volumeSons]) {
    curseur.value = curseur.defaultValue;
    reglerVolume(curseur);
    try {
      localStorage.removeItem("time-travel-" + curseur.id);
    } catch {
      // Les volumes changent aussi quand le navigateur bloque le stockage.
    }
  }
}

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
  // Le menu est verrouillé pendant l’intro et masqué pendant une partie.
  if (!menu.inert && !menu.hidden && musiqueMenu.paused) {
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

function noteTirage(audio, frequence, duree, volume, retard, forme) {
  // Produit une note courte dans le contexte audio de Phaser, au volume des bruitages.
  if (!audio || audio.state !== "running" || sonClic.volume === 0) return;
  const debut = audio.currentTime + retard;
  const onde = audio.createOscillator();
  const gain = audio.createGain();
  onde.type = forme;
  onde.frequency.value = frequence;
  gain.gain.setValueAtTime(0, debut);
  gain.gain.linearRampToValueAtTime(volume * sonClic.volume, debut + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, debut + duree);
  onde.connect(gain);
  gain.connect(audio.destination);
  onde.start(debut);
  onde.stop(debut + duree);
}

function sonRevelation(audio, rang) {
  // Allonge l’arpège selon la rareté et ajoute une basse aux deux derniers rangs.
  const notes = [523, 659, 784, 1047, 1319, 1568, 2093];
  const nombre = [1, 2, 3, 4, 5, 7][rang];
  const hauteur = rang === 5 ? 1.5 : 1;
  if (rang >= 4) {
    noteTirage(audio, 98 * hauteur, 0.85, 0.55, 0, "sine");
    noteTirage(audio, 196 * hauteur, 0.6, 0.22, 0, "triangle");
  }
  for (let i = 0; i < nombre; i++) {
    const retard = i * (rang >= 4 ? 0.072 : 0.045);
    noteTirage(audio, notes[i] * hauteur, 0.24 + rang * 0.08, 0.22, retard, "triangle");
    if (rang >= 4) noteTirage(audio, notes[i], 0.75, 0.085, retard + 0.15, "sine");
  }
}
