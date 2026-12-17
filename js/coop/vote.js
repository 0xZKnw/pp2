function lireOffreDuo(message, niveaux) {
  // L’hôte transmet les noms et les niveaux acquis, jamais de contenu HTML.
  if (!Number.isSafeInteger(message.id) || !Array.isArray(message.cartes) ||
      !message.cartes.length || message.cartes.length > 3) return null;
  const cartes = [];
  for (const proposition of message.cartes) {
    const carte = catalogue.find(c => c.nom === proposition?.nom);
    if (!carte || !Number.isSafeInteger(proposition.niveau) || proposition.niveau < 0) return null;
    niveaux[carte.nom] = proposition.niveau;
    cartes.push({ ...carte, rang: rangCompetence(carte, proposition.niveau + 1) });
  }
  return cartes;
}

function commencerVote(scene, cartes, id, appliquer) {
  // Un numéro différent à chaque niveau empêche une validation tardive au tirage suivant.
  const session = scene.coop;
  session.vote = { id, cartes, appliquer, votes: [null, null], resultat: null };
  const statut = document.getElementById("statut-vote");
  statut.hidden = false;
  statut.textContent = "Une voix chacun · En cas de désaccord, une chance sur deux";
  if (session.hote) {
    const offre = [];
    for (const carte of cartes) offre.push({ nom: carte.nom, niveau: scene.competences[carte.nom] || 0 });
    session.envoyer({ type: "offre", id, cartes: offre });
  }
}

function enregistrerVote(vote, joueur, index, hasard = Math.random) {
  // Seul l’hôte départage les votes, et seulement en cas de désaccord.
  if (!Number.isInteger(index) || index < 0 || index >= vote.cartes.length || vote.votes[joueur] !== null) return false;
  vote.votes[joueur] = index;
  const [un, deux] = vote.votes;
  if (vote.appliquer && un !== null && deux !== null) {
    vote.resultat = un;
    if (un !== deux && hasard() >= .5) vote.resultat = deux;
  }
  return true;
}

function voterDuo(scene, index) {
  // Le vote local est visible immédiatement, même sur un réseau lent.
  const session = scene.coop;
  const vote = session.vote;
  if (!vote || !enregistrerVote(vote, session.hote ? 0 : 1, index)) return;
  session.envoyer({ type: "vote", id: vote.id, index, resultat: vote.resultat });
  montrerVotes(scene);
}

function recevoirVote(scene, message) {
  // Le navigateur distant ne peut agir que pour son propre joueur et sur l’offre en cours.
  const session = scene.coop;
  const vote = session.vote;
  if (!vote || message.id !== vote.id || vote.resultat !== null) return;
  if (session.hote) {
    if (!enregistrerVote(vote, 1, message.index)) return;
    if (vote.resultat !== null) {
      session.envoyer({ type: "vote", id: vote.id, index: vote.votes[0], resultat: vote.resultat });
    }
  } else {
    enregistrerVote(vote, 0, message.index);
    if (!vote.votes.includes(null) && vote.votes.includes(message.resultat)) vote.resultat = message.resultat;
  }
  montrerVotes(scene);
}

function montrerVotes(scene) {
  // Les marqueurs gardent les mêmes couleurs que les deux barres de vie.
  const session = scene.coop;
  const { votes, resultat, cartes, id, appliquer } = session.vote;
  const choix = document.getElementById("choix");
  const statut = document.getElementById("statut-vote");
  const valide = votes[session.hote ? 0 : 1] !== null;
  if (valide) document.getElementById("basculer").hidden = true;
  for (let i = 0; i < cartes.length; i++) {
    const bouton = choix.children[i];
    bouton.disabled = valide;
    bouton.classList.toggle("retenue", i === resultat);
    for (let j = 0; j < 2; j++) {
      if (votes[j] !== i || bouton.querySelector(".vote-j" + (j + 1))) continue;
      const etiquette = document.createElement("span");
      etiquette.className = "vote-j" + (j + 1);
      etiquette.textContent = "J" + (j + 1);
      bouton.append(etiquette);
    }
  }
  if (resultat === null) {
    statut.textContent = valide ? "Vote enregistré · En attente de ton allié…" : "Ton allié a voté · À toi de choisir";
    return;
  }
  statut.textContent = (votes[0] === votes[1] ? "Choix commun · " : "Tirage au sort · ") + cartes[resultat].nom;
  if (!session.hote) return;
  session.vote.minuterie = setTimeout(() => {
    // Une seule application des bonus, même avec deux votes identiques.
    if (liaison !== session || session.vote?.id !== id) return;
    session.envoyer({ type: "fin-vote", id });
    terminerVote(scene);
    appliquer(cartes[resultat]);
  }, 1400);
}

function terminerVote(scene) {
  // Retire aussi le résultat si le partenaire quitte en cours de vote.
  clearTimeout(scene.coop.vote?.minuterie);
  scene.coop.vote = null;
  document.getElementById("statut-vote").hidden = true;
}
