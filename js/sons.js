const musiqueMenu = document.getElementById("musique-menu");
const sonSurvol = document.getElementById("son-survol");
const sonClic = document.getElementById("son-clic");
const sonPortail = document.getElementById("son-portail");
const sonPassageEpoque = document.getElementById("son-passage-epoque");
const sonChute = document.getElementById("son-chute");
const sonImpactSol = document.getElementById("son-impact");
const sonDash = document.getElementById("son-dash");

const sonParadoxe = document.getElementById("son-paradoxe");
const sonsChevalier = {};
for (const nom of [
  "annonce", "estocade", "taillade-1", "taillade-2", "taillade-3", "lames", "bond", "impact", "cyclone",
  "cri", "titan", "titan-tour", "epees", "charge", "explosion", "touche", "defaite",
]) {
  // Deux copies laissent finir l’écho d’un coup pendant que le suivant commence.
  const son = document.getElementById("chevalier-" + nom);
  sonsChevalier[nom] = [son, son.cloneNode()];
}

// Dans index.html, data-combat donne le nom utilisé par le jeu, par exemple « stanleyTir ».
const sonsCombat = {};
for (const son of document.querySelectorAll("audio[data-combat]")) {
  sonsCombat[son.dataset.combat] = son;
}

// Les attaques utilisent directement leur identifiant et suivent les pauses de leur animation.
const sonsAttaques = document.querySelectorAll("audio[data-attaque]");
for (const son of sonsAttaques) sonsCombat[son.id] = son;

function preparerSonSynchronise(scene, son) {
  // Garde le son synchronisé avec son animation pendant les pauses de la scène.
  let reprendre = false;
  function suspendre() {
    // Mémorise si une lecture était en cours.
    reprendre = !son.paused;
    son.pause();
  }
  function continuer() {
    // Reprend à la position mémorisée par le navigateur.
    if (reprendre) jouerSon(son, true);
    reprendre = false;
  }
  scene.events.on("pause", suspendre);
  scene.events.on("resume", continuer);
  scene.events.once("shutdown", () => {
    // Évite de reprendre le son dans la partie suivante.
    scene.events.off("pause", suspendre);
    scene.events.off("resume", continuer);
    son.pause();
  });
}

function preparerSonsCombat(scene) {
  // Plusieurs cibles touchées ensemble partagent le même choc.
  const prochain = {};
  const delais = { impact: 85, balle: 30, rafale: 30, roquette: 220, acier: 120, lame: 120, explosion: 220, boss: 300,
    stanleyTir: 60, stanleyVerrou: 60, stanleyRicochet: 130, stanleyArmure: 90,
    "cuivre-pas": 150, "cuivre-cliquet": 165, "cuivre-impact": 90,
    "alpha-pas": 255, "spino-pas": 135, "spino-impact": 90,
    fonderieFrappe: 60, fonderieBoum: 90, fonderieMetal: 120, fonderiePresse: 120,
    fonderiePoing: 90, fonderieCasse: 90, fonderiePare: 120, fonderieTir: 90, fonderiePas: 180, fonderieBattement: 120, fonderieJet: 120, fonderieEruption: 120, fonderieDalleTombe: 140,
    pilonPilier: 35, pilonFoudre: 90, pilonMonte: 200, pilonChoc: 120,
    scorpionPas: 110, scorpionFouet: 90, scorpionPique: 90, scorpionPercee: 120, scorpionTouche: 80, scorpionFissure: 150,
    nekhPas: 110, nekhPrise: 140, anubisTranche: 60, anubisPas: 120, anubisSable: 200,
    predateurPas: 90, predateurPasLourd: 150, predateurCoeur: 240, predateurGrogne: 240 };
  scene.arreterSonCombat = nom => {
    // Interrompt les effets prolongés lorsqu’un boss change de phase ou tombe.
    sonsCombat[nom].pause();
  };
  scene.sonCombat = (nom, vitesse = 1) => {
    // Mesure le délai sur l’horloge de la partie, y compris après une pause.
    const son = sonsCombat[nom];
    if (!son.volume || scene.time.now < (prochain[nom] ?? 0)) return;
    if (nom === "impact" || nom.startsWith("nekh") || nom.startsWith("predateur") || nom.startsWith("pilon") || nom.startsWith("scorpion") || nom.startsWith("fonderie") || son.hasAttribute?.("data-attaque")) {
      // La hauteur du son suit la vitesse des pas et des impacts.
      son.preservesPitch = false;
      son.playbackRate = vitesse;
    }
    prochain[nom] = scene.time.now + (delais[nom] ?? 300); // Même délai pour les autres sons de la Foreuse, de Stanley, d’Anubis, du Prédateur, du Pilon et de la Fonderie.
    jouerSon(son);
  };
  scene.events.once("shutdown", () => {
    // Coupe les résonances lors du retour au menu.
    for (const son of Object.values(sonsCombat)) son.pause();
  });
}

function preparerSonsChevalier(scene) {
  // Donne au Chevalier écarlate ses bruitages et les suspend avec la partie.
  const copies = Object.values(sonsChevalier).flat();
  let suspendus = [];
  function taire() {
    // Coupe tout ce qui résonne encore.
    for (const son of copies) son.pause();
  }
  function suspendre() {
    // Retient les sons en cours pour les reprendre au même endroit.
    // Une fois le boss parti, son dernier écho finit pendant le choix de l’arme.
    if (!scene.boss) return;
    suspendus = copies.filter((son) => !son.paused);
    taire();
  }
  function continuer() {
    // Reprend seulement les sons coupés par la pause.
    for (const son of suspendus) jouerSon(son, true);
    suspendus = [];
  }
  scene.sonChevalier = (nom) => {
    // Joue une copie libre. Si les deux résonnent encore, laisse-les finir.
    if (nom === "defaite") taire();
    const son = sonsChevalier[nom].find((copie) => copie.paused);
    if (son && son.volume) jouerSon(son);
  };
  scene.events.on("pause", suspendre);
  scene.events.on("resume", continuer);
  scene.events.once("shutdown", () => {
    // Évite de reprendre un son de ce combat dans la partie suivante.
    scene.events.off("pause", suspendre);
    scene.events.off("resume", continuer);
    taire();
  });
}

const volumeMusique = document.getElementById("volume-musique");
const volumeSons = document.getElementById("volume-sons");

// Le curseur règle aussi les copies qui permettent au Chevalier de jouer deux coups rapprochés.
const bruitages = [
  sonClic, sonPortail, sonPassageEpoque, sonChute, sonImpactSol, sonDash, sonParadoxe,
  ...Object.values(sonsCombat), ...Object.values(sonsChevalier).flat(),
];

function reglerVolume(curseur) {
  // Affiche le pourcentage et le convertit en volume audio compris entre 0 et 1.
  const volume = curseur.valueAsNumber / 100;
  document.querySelector('output[for="' + curseur.id + '"]').value = curseur.value + " %";
  curseur.style.setProperty("--niveau", curseur.value + "%");
  if (curseur === volumeMusique) {
    musiqueMenu.volume = volume;
    reglerVolumePartie();
  } else {
    for (const son of bruitages) {
      son.volume = volume;
    }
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
    if (curseur === volumeSons) jouerSon(sonClic);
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

async function jouerSon(son, reprendre = false) {
  // Un deuxième survol peut arriver avant la fin du premier bruitage.
  if (son !== musiqueMenu && !reprendre) son.currentTime = 0;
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
  if (!menu.inert && !menu.hidden && musiqueMenu.paused) jouerSon(musiqueMenu);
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
  jouerNote(audio, frequence, duree, volume, retard, forme, frequence, 0.005);
}

function jouerNote(audio, frequence, duree, volume, retard, forme, frequenceFin, montee) {
  // La fréquence règle la hauteur du son. Le volume monte puis redescend pour éviter un clic brutal.
  const debut = audio.currentTime + retard;
  const onde = audio.createOscillator();
  const gain = audio.createGain();
  // Les signaux de boss et de tirage gardent leur rythme avec des aigus plus doux.
  const tranchant = forme === "square" || forme === "sawtooth";
  onde.type = tranchant ? "triangle" : forme;
  onde.frequency.setValueAtTime(frequence, debut);
  if (frequenceFin !== frequence) {
    onde.frequency.exponentialRampToValueAtTime(Math.max(1, frequenceFin), debut + duree);
  }
  gain.gain.setValueAtTime(0, debut);
  gain.gain.linearRampToValueAtTime(volume * sonClic.volume * (tranchant ? .48 : .72), debut + montee);
  gain.gain.exponentialRampToValueAtTime(0.0001, debut + duree);
  onde.connect(gain);
  gain.connect(audio.destination);
  onde.start(debut);
  onde.stop(debut + duree);
}

function sonVague(audio, palier) {
  // Deux notes montantes annoncent la vague, puis une troisième marque chaque dizaine.
  noteTirage(audio, 392, 0.24, 0.18, 0, "triangle");
  noteTirage(audio, 587, 0.38, 0.16, 0.1, "triangle");
  if (palier) noteTirage(audio, 784, 0.65, 0.2, 0.2, "triangle");
}

function sonCran(audio, cran) {
  // Alterne le choc du cliquet et la résonance métallique de la roue.
  noteTirage(audio, 145 + cran % 2 * 34, 0.046, 0.13, 0, "triangle");
  noteTirage(audio, 1220 + cran % 3 * 115, 0.026, 0.045, 0.002, "square");
}

function sonCoffre(audio, cran) {
  // Le premier cran est le choc au sol. Les suivants montent pour annoncer une arme plus rare.
  noteTirage(audio, cran ? 92 : 58, 0.22, cran ? 0.3 : 0.6, 0, "triangle");
  if (!cran) return;
  const note = 262 * 2 ** (cran / 4);
  noteTirage(audio, note, 0.26, 0.16, 0, "triangle");
  noteTirage(audio, note * 1.5, 0.2, 0.09, 0.05, "sine");
}

function sonArmeChoisie(audio) {
  // Un choc grave puis un accord clair valident l’arme.
  noteTirage(audio, 82, 0.3, 0.5, 0, "triangle");
  for (const [i, note] of [523, 784, 1047, 1568].entries()) {
    noteTirage(audio, note, 0.5, 0.15, 0.03 + i * 0.05, "triangle");
  }
}

function sonNiveau(audio) {
  // Une montée rapide, deux chocs avec un accord clair, puis trois notes douces quand le cœur arrive.
  for (let i = 0; i < 6; i++) noteTirage(audio, 392 * 2 ** (i / 5), 0.07, 0.09, i * 0.045, "triangle");
  for (const [retard, basse] of [[0.3, 98], [0.46, 65]]) {
    noteTirage(audio, basse, 0.4, 0.5, retard, "triangle");
    noteTirage(audio, basse * 2, 0.18, 0.2, retard, "square");
  }
  for (const note of [523, 659, 784, 1047]) noteTirage(audio, note, 0.75, 0.11, 0.46, "triangle");
  for (const [i, note] of [1047, 1319, 1568, 2093].entries()) noteTirage(audio, note, 0.3, 0.08, 0.56 + i * 0.07, "sine");
  for (const [i, note] of [659, 988, 1319].entries()) noteTirage(audio, note, 0.4, 0.15, 1.2 + i * 0.06, "sine");
}

function sonRevelation(audio, rang, attente = 0) {
  // Allonge l’arpège selon la rareté et ajoute une basse aux deux derniers rangs.
  noteTirage(audio, 116, 0.17, 0.33, attente, "triangle");
  noteTirage(audio, 74, 0.14, 0.19, attente + 0.035, "triangle");
  const notes = [523, 659, 784, 1047, 1319, 1568, 2093];
  const nombre = [1, 2, 3, 4, 5, 7][rang];
  const hauteur = rang === 5 ? 1.5 : 1;
  if (rang >= 4) {
    for (let i = 0; i < (rang === 5 ? 7 : 4); i++) {
      const note = notes[3 + i % 4];
      noteTirage(audio, note, 0.18, 0.11, attente + 0.18 + i * 0.085, "sine");
      noteTirage(audio, note * 1.98, 0.075, 0.05, attente + 0.19 + i * 0.085, "sine");
    }
    noteTirage(audio, 98 * hauteur, 0.85, 0.55, attente, "sine");
    noteTirage(audio, 196 * hauteur, 0.6, 0.22, attente, "triangle");
  }
  for (let i = 0; i < nombre; i++) {
    const retard = attente + i * (rang >= 4 ? 0.072 : 0.045);
    noteTirage(audio, notes[i] * hauteur, 0.24 + rang * 0.08, 0.22, retard, "triangle");
    if (rang >= 4) noteTirage(audio, notes[i], 0.75, 0.085, retard + 0.15, "sine");
  }
}

function sonImpact(scene) {
  // Une seule percussion pour tout le groupe touché.
  scene.sonCombat("impact", .8);
}

function sonActive(scene, carte) {
  // Paradoxe contient déjà la reprise après les cinq secondes de temps figé.
  if (carte.nom === "Arrêt du temps") {
    jouerSon(sonParadoxe);
    return;
  }
  // Chaque sort déclenche sa propre matière sonore une fois au lancement.
  const effets = {
    "Boule de feu": "sort-feu",
    "Nova de glace": "sort-glace",
    "Éclair en chaîne": "sort-eclair",
    "Tornade": "sort-tornade",
    "Vague de mammouths": "sort-troupeau",
    "Pluie de météorites": "sort-meteorites",
    "Berserker": "sort-berserker",
    "Égide": "sort-egide",
    "Trou noir": "sort-vortex",
    "Armée d’ombres": "sort-ombres",
    "Apocalypse": "sort-apocalypse",
    "Time Travel": "sort-voyage",
  };
  if (effets[carte.nom]) scene.sonCombat(effets[carte.nom]);
}
