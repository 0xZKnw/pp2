// Musiques jouées pendant une partie. « presence » va de 0 (coupée) à 1 (pleine) pendant les fondus.
const musiqueDesert = { son: document.getElementById("musique-desert"), presence: 0 };
const musiqueAnubis1 = { son: document.getElementById("musique-anubis-1"), presence: 0 };
const musiqueAnubis2 = { son: document.getElementById("musique-anubis-2"), presence: 0 };
const musiquePredateur1 = { son: document.getElementById("musique-predateur-1"), presence: 0 };
const musiquePredateur2 = { son: document.getElementById("musique-predateur-2"), presence: 0 };
const musiquePredateur3 = { son: document.getElementById("musique-predateur-3"), presence: 0 };
const musiqueStanley1 = { son: document.getElementById("musique-stanley-1"), presence: 0 };
const musiqueStanley2 = { son: document.getElementById("musique-stanley-2"), presence: 0 };
const musiquePilon = { son: document.getElementById("musique-pilon"), presence: 0 };
const musiqueScorpion1 = { son: document.getElementById("musique-scorpion-1"), presence: 0 };
const musiqueScorpion2 = { son: document.getElementById("musique-scorpion-2"), presence: 0 };
const musiqueFonderie1 = { son: document.getElementById("musique-fonderie-1"), presence: 0 };
const musiqueFonderie2 = { son: document.getElementById("musique-fonderie-2"), presence: 0 };
const musiqueFonderie3 = { son: document.getElementById("musique-fonderie-3"), presence: 0 };
const musiqueFonderie4 = { son: document.getElementById("musique-fonderie-4"), presence: 0 };
const musiqueChevalier1 = { son: document.getElementById("musique-chevalier-1"), presence: 0 };
const musiqueChevalier2 = { son: document.getElementById("musique-chevalier-2"), presence: 0 };
const musiquesPartie = [
  musiqueDesert, musiqueAnubis1, musiqueAnubis2, musiqueStanley1, musiqueStanley2, musiqueChevalier1, musiqueChevalier2,
  musiquePredateur1, musiquePredateur2, musiquePredateur3, musiquePilon, musiqueScorpion1, musiqueScorpion2,
  musiqueFonderie1, musiqueFonderie2, musiqueFonderie3, musiqueFonderie4,
];
const DUREE_FONDU_MUSIQUE = 1000;

function choisirMusiquePartie(scene) {
  // Renvoie la musique qui correspond au moment du combat ou au décor, sinon null pour le silence.
  if (scene.estMort || scene.coop?.fin) return null;
  const boss = scene.boss;
  if (boss?.anubis) {
    // Elle part quand son nom se fige sur la carte de titre, se tait à sa fausse mort, puis change quand il fend le titre.
    if (boss.etat === "arrivee") return boss.etatTemps < boss.aube.musique ? null : musiqueAnubis1;
    if (boss.etat === "combat") return musiqueAnubis1;
    if (boss.etat === "fausseMort" && boss.etatTemps < ANUBIS_FAUX.coupe) return null;
    return boss.etat === "execution" ? null : musiqueAnubis2;
  }
  if (boss?.predateur) {
    // La chasse et les deux morts se jouent en silence : le joueur doit écouter les feuilles.
    if (boss.etat === "arrivee") return boss.etatTemps < NID_ENTREE.carte + CARTE_COUPLE.forme ? null : musiquePredateur1;
    if (boss.etat === "couple") return musiquePredateur1;
    if (boss.etat === "devoration" && boss.etatTemps < DEVORATION.carte + CARTE_COLOSSE.nom) return null;
    // À mi-vie, tout se tait un instant, puis sa musique de tempête éclate avec son cri.
    if (boss.etat === "colosse" && boss.finale) return boss.tempete ? musiquePredateur3 : null;
    return boss.etat === "devoration" || boss.etat === "colosse" ? musiquePredateur2 : null;
  }
  if (boss?.stanley) {
    // Elle accompagne ses poses, se tait quand les plaques arrivent, puis change quand l’armure se ferme.
    if (boss.etat === "arrivee" || boss.etat === "combat") return musiqueStanley1;
    if (boss.etat === "vaincu" || boss.blindageTemps < STANLEY_SCELLAGE) return null;
    return musiqueStanley2;
  }
  if (boss?.pilon) {
    // Elle part quand la presse s’écrase au sol et se tait quand son cœur éclate.
    if (boss.etat === "vaincu" || (boss.etat === "arrivee" && boss.etatTemps < PILON_ARRIVEE.chute)) return null;
    return musiquePilon;
  }
  if (boss?.scorpion) {
    // Elle part quand il surgit, se coupe à la mue, puis reprend plus vite quand la queue sort du sable.
    if (boss.etat === "vaincu" || (boss.etat === "arrivee" && boss.etatTemps < SCORPION_ARRIVEE.sortie)) return null;
    if (boss.etat === "enrage" && !boss.phase2) return null;
    return boss.phase2 ? musiqueScorpion2 : musiqueScorpion1;
  }
  if (boss?.fonderie) {
    // Ses films ont leur propre musique. La chaîne de production démarre avec l’œil et s’arrête avec le dernier générateur.
    if (["eveil", "chaine", "bascule"].includes(boss.etat)) return musiqueFonderie1;
    if (boss.etat === "cabine" || boss.etat === "ouvrier") return musiqueFonderie2;
    if (boss.etat === "puits" || boss.etat === "vannes") return musiqueFonderie3;
    // La course a trente secondes, sa musique aussi.
    return boss.etat === "course" ? musiqueFonderie4 : null;
  }
  if (boss?.chevalier) {
    // Elle se tait quand il se replie à mi-vie, puis s’emballe avec son cri.
    if (boss.etat === "vaincu" || (boss.etat === "enrage" && boss.enrageTemps < 700)) return null;
    return boss.phase2 ? musiqueChevalier2 : musiqueChevalier1;
  }
  return scene.prairie.texture.key === "sol-antiquite" ? musiqueDesert : null;
}

function reglerVolumePartie() {
  // La racine carrée garde les musiques des boss au-dessus des nombreux bruitages de leur combat.
  const volume = volumeMusique.valueAsNumber / 100;
  for (const musique of musiquesPartie) {
    musique.son.volume = (musique === musiqueDesert ? volume : Math.sqrt(volume)) * musique.presence;
  }
}

function avancerMusiquesPartie(scene, delta) {
  // Lance la musique voulue et éteint doucement les autres.
  const voulue = choisirMusiquePartie(scene);
  for (const musique of musiquesPartie) {
    if (musique === voulue) {
      // Une musique qui s’éteignait reprend là où elle en était. Les autres repartent du début.
      if (musique.son.paused && !musique.son.error) jouerSon(musique.son, musique.presence > 0);
      musique.presence = 1;
    } else if (musique.presence > 0) {
      musique.presence = Math.max(0, musique.presence - delta / DUREE_FONDU_MUSIQUE);
      if (musique.presence === 0) musique.son.pause();
    }
  }
  reglerVolumePartie();
}

function preparerMusiquesPartie(scene) {
  // Suit la partie à chaque image. La musique continue pendant les choix et le menu de pause.
  function avancer(temps, delta) {
    // Reçoit l’heure et la durée de l’image envoyées par Phaser.
    avancerMusiquesPartie(scene, delta);
  }
  function taire() {
    // Suspend les musiques sans perdre leur position.
    for (const musique of musiquesPartie) musique.son.pause();
  }
  function suspendre() {
    // Le bilan de fin de partie s’affiche en silence.
    if (scene.estMort) taire();
  }
  scene.events.on("update", avancer);
  scene.events.on("pause", suspendre);
  scene.game.events.on("hidden", taire); // Le jeu se fige quand on change d’onglet.
  scene.events.once("shutdown", () => {
    // Coupe tout avant le menu ou la partie suivante.
    scene.events.off("update", avancer);
    scene.events.off("pause", suspendre);
    scene.game.events.off("hidden", taire);
    taire();
    for (const musique of musiquesPartie) musique.presence = 0;
  });
}
