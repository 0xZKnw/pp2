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

const sonsCombat = {
  spinoCri: document.getElementById("spinosaure-cri"),
  spinoMue: document.getElementById("spinosaure-mue"),
  spinoRage: document.getElementById("spinosaure-rage"),
  foreuseApproche: document.getElementById("foreuse-approche"),
  foreuseJaillit: document.getElementById("foreuse-jaillit"),
  foreuseCorne: document.getElementById("foreuse-corne"),
  foreuseChoc: document.getElementById("foreuse-choc"),
  foreuseRegime: document.getElementById("foreuse-regime"),
  foreuseRuee: document.getElementById("foreuse-ruee"),
  foreusePlonge: document.getElementById("foreuse-plonge"),
  foreuseTir: document.getElementById("foreuse-tir"),
  foreusePanne: document.getElementById("foreuse-panne"),
  foreusePlantee: document.getElementById("foreuse-plantee"),
  stanleyReception: document.getElementById("stanley-reception"),
  stanleyMuscle: document.getElementById("stanley-muscle"),
  stanleyBisou: document.getElementById("stanley-bisou"),
  stanleyReflet: document.getElementById("stanley-reflet"),
  stanleyFanfare: document.getElementById("stanley-fanfare"),
  stanleyTir: document.getElementById("stanley-tir"),
  stanleyVerrou: document.getElementById("stanley-verrou"),
  stanleyRoquette: document.getElementById("stanley-roquette"),
  stanleyPlaque: document.getElementById("stanley-plaque"),
  stanleyScelle: document.getElementById("stanley-scelle"),
  stanleyRicochet: document.getElementById("stanley-ricochet"),
  stanleyArmure: document.getElementById("stanley-armure"),
  stanleyRupture: document.getElementById("stanley-rupture"),
  stanleyParachute: document.getElementById("stanley-parachute"),
  stanleyVoix1: document.getElementById("stanley-voix-1"),
  stanleyVoix2: document.getElementById("stanley-voix-2"),
  stanleyVoix3: document.getElementById("stanley-voix-3"),
  stanleyVoix4: document.getElementById("stanley-voix-4"),
  stanleyOrdre: document.getElementById("stanley-ordre"),
  stanleyOrdre2: document.getElementById("stanley-ordre-2"),
  stanleyEffort: document.getElementById("stanley-effort"),
  stanleyEffort2: document.getElementById("stanley-effort-2"),
  stanleyTendre: document.getElementById("stanley-tendre"),
  stanleyRire: document.getElementById("stanley-rire"),
  stanleyCri: document.getElementById("stanley-cri"),
  stanleyAie: document.getElementById("stanley-aie"),
  stanleyMort: document.getElementById("stanley-mort"),
  anubisAube: document.getElementById("anubis-aube"),
  anubisPose: document.getElementById("anubis-pose"),
  anubisGrogne: document.getElementById("anubis-grogne"),
  anubisCri: document.getElementById("anubis-cri"),
  anubisSoupir: document.getElementById("anubis-soupir"),
  anubisBaton: document.getElementById("anubis-baton"),
  anubisImpact: document.getElementById("anubis-impact"),
  anubisSable: document.getElementById("anubis-sable"),
  anubisCharge: document.getElementById("anubis-charge"),
  anubisRayon: document.getElementById("anubis-rayon"),
  anubisChute: document.getElementById("anubis-chute"),
  anubisFend: document.getElementById("anubis-fend"),
  anubisBond: document.getElementById("anubis-bond"),
  anubisPas: document.getElementById("anubis-pas"),
  anubisRompt: document.getElementById("anubis-rompt"),
  anubisAnkh: document.getElementById("anubis-ankh"),
  anubisSaisie: document.getElementById("anubis-saisie"),
  anubisTraine: document.getElementById("anubis-traine"),
  anubisBrise: document.getElementById("anubis-brise"),
  anubisBouclier: document.getElementById("anubis-bouclier"),
  anubisTranche: document.getElementById("anubis-tranche"),
  anubisDecapite: document.getElementById("anubis-decapite"),
  anubisMort: document.getElementById("anubis-mort"),
  aratyrBrume: document.getElementById("aratyr-brume"),
  aratyrPas: document.getElementById("aratyr-pas"),
  aratyrCri: document.getElementById("aratyr-cri"),
  aratyrCriDemon: document.getElementById("aratyr-cri-demon"),
  aratyrCriFureur: document.getElementById("aratyr-cri-fureur"),
  aratyrOeil: document.getElementById("aratyr-oeil"),
  aratyrRacle: document.getElementById("aratyr-racle"),
  aratyrPoigne: document.getElementById("aratyr-poigne"),
  aratyrTaille: document.getElementById("aratyr-taille"),
  aratyrFracas: document.getElementById("aratyr-fracas"),
  aratyrPilier: document.getElementById("aratyr-pilier"),
};
for (const nom of ["rafale", "balle", "roquette", "explosion", "impact", "acier", "lame", "boss"]) {
  sonsCombat[nom] = document.getElementById("combat-" + nom);
}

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
    anubisTranche: 60, anubisPas: 120, anubisSable: 200, aratyrPas: 200, aratyrFracas: 120 };
  scene.sonCombat = (nom, vitesse = 1) => {
    // Mesure le délai sur l’horloge de la partie, y compris après une pause.
    const son = sonsCombat[nom];
    if (!son.volume || scene.time.now < (prochain[nom] ?? 0)) return;
    if (nom === "impact") {
      // Seul le choc descend dans les graves sur la dernière frappe. La lame garde sa hauteur.
      son.preservesPitch = false;
      son.playbackRate = vitesse;
    }
    prochain[nom] = scene.time.now + (delais[nom] ?? 300); // Même délai pour les autres sons de la Foreuse, de Stanley, d’Anubis et d’Aratyr.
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

function reglerVolume(curseur) {
  // Affiche le pourcentage et le convertit en volume audio compris entre 0 et 1.
  const volume = curseur.valueAsNumber / 100;
  document.querySelector('output[for="' + curseur.id + '"]').value = curseur.value + " %";
  curseur.style.setProperty("--niveau", curseur.value + "%");
  if (curseur === volumeMusique) {
    musiqueMenu.volume = volume;
  } else {
    for (const son of [sonClic, sonPortail, sonPassageEpoque, sonChute, sonImpactSol, sonDash, sonParadoxe, ...Object.values(sonsCombat), ...Object.values(sonsChevalier).flat()]) {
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
  onde.type = forme;
  onde.frequency.setValueAtTime(frequence, debut);
  if (frequenceFin !== frequence) {
    onde.frequency.exponentialRampToValueAtTime(Math.max(1, frequenceFin), debut + duree);
  }
  gain.gain.setValueAtTime(0, debut);
  gain.gain.linearRampToValueAtTime(volume * sonClic.volume, debut + montee);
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

function sonRevelation(audio, rang) {
  // Allonge l’arpège selon la rareté et ajoute une basse aux deux derniers rangs.
  noteTirage(audio, 116, 0.17, 0.33, 0, "triangle");
  noteTirage(audio, 74, 0.14, 0.19, 0.035, "triangle");
  const notes = [523, 659, 784, 1047, 1319, 1568, 2093];
  const nombre = [1, 2, 3, 4, 5, 7][rang];
  const hauteur = rang === 5 ? 1.5 : 1;
  if (rang >= 4) {
    for (let i = 0; i < (rang === 5 ? 7 : 4); i++) {
      const note = notes[3 + i % 4];
      noteTirage(audio, note, 0.18, 0.11, 0.18 + i * 0.085, "sine");
      noteTirage(audio, note * 1.98, 0.075, 0.05, 0.19 + i * 0.085, "sine");
    }
    noteTirage(audio, 98 * hauteur, 0.85, 0.55, 0, "sine");
    noteTirage(audio, 196 * hauteur, 0.6, 0.22, 0, "triangle");
  }
  for (let i = 0; i < nombre; i++) {
    const retard = i * (rang >= 4 ? 0.072 : 0.045);
    noteTirage(audio, notes[i] * hauteur, 0.24 + rang * 0.08, 0.22, retard, "triangle");
    if (rang >= 4) noteTirage(audio, notes[i], 0.75, 0.085, retard + 0.15, "sine");
  }
}

function sonImpact(scene) {
  // Superpose une percussion grave et une descente rapide au moment du choc.
  for (let i = 0; i < 7; i++) {
    noteTirage(scene.sound.context, 180 - i * 22, 0.33, 0.16, i * 0.026, "triangle");
  }
}

function sonActive(scene, carte) {
  // Paradoxe contient déjà la reprise après les cinq secondes de temps figé.
  if (carte.nom === "Arrêt du temps") {
    jouerSon(sonParadoxe);
    return;
  }
  const motifs = {
    "Boule de feu": [185, 247, 370, 494, 740],
    "Nova de glace": [1047, 1568, 2093, 1319, 1568, 2093],
    "Éclair en chaîne": [880, 110, 1760],
    "Tornade": [262, 330, 392, 523, 392, 330, 262, 330],
    "Vague de mammouths": [98, 73, 98, 73, 123, 82, 147, 98],
    "Pluie de météorites": [784, 659, 523, 392, 330, 262],
    "Berserker": [110, 110, 165, 220, 247, 330],
    "Égide": [440, 554, 659, 880, 1109, 1319],
    "Trou noir": [523, 494, 392, 330, 247, 196, 123, 98, 65],
    "Armée d’ombres": [147, 220, 294, 349, 440, 587],
    "Apocalypse": [131, 196, 262, 330, 392, 523, 659, 784, 1047, 1568],
    "Time Travel": [1568, 1175, 988, 784, 587, 494, 392, 294, 196, 98, 196, 392, 494, 587, 784, 988, 1175, 1568],
  };
  const notes = motifs[carte.nom];
  for (let i = 0; i < notes.length; i++) {
    const retard = i * (carte.rang >= 4 ? 0.15 : 0.085);
    noteTirage(scene.sound.context, notes[i], 0.35, 0.09, retard, "square");
    noteTirage(scene.sound.context, notes[i] / 2, 0.6, 0.16, retard, "triangle");
  }
}
