function nomCommande(texte) {
  // Accepte les noms sans accents, sans majuscules et avec ou sans espaces.
  return texte.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");
}

function donnerObjet(scene, commande) {
  // Recherche une carte du jeu sans exécuter le texte saisi comme du JavaScript.
  const demande = commande.trim().match(/^\/give\s+(.+)$/i);
  const nom = demande ? nomCommande(demande[1]) : "";
  if (!nom) return "Utilise /give suivi du nom d’une arme ou d’une compétence.";

  // Une correspondance exacte gagne même si des noms plus longs ont déjà été trouvés.
  const resultats = [];
  for (const carte of [...catalogue, ...catalogueArmes]) {
    const cle = nomCommande(carte.nom);
    if (cle === nom) {
      resultats.length = 0;
      resultats.push(carte);
      break;
    }
    if (cle.includes(nom) || carte.id === nom) resultats.push(carte);
  }
  if (!resultats.length) return "Aucun objet trouvé.";
  if (resultats.length > 1) return "Précise le nom : " + resultats.map(carte => carte.nom).join(", ");

  const carte = resultats[0];
  const niveau = scene.competences[carte.nom] || 0;
  if (carte.id && scene.armesPossedees.includes(carte)) return "Arme déjà obtenue.";
  if (!carte.id && estAuMaximum(carte, niveau)) return carte.nom + " au maximum.";
  if (carte.arme && !scene.armesPossedees.some(arme => arme.id === carte.arme)) {
    return "Arme nécessaire : " + lienCarte(carte);
  }
  scene.ajouterRecompense(carte);
  if (carte.recharge) {
    const place = scene.equipees.indexOf(carte);
    return carte.nom + (place === -1 ? " en réserve (inventaire I)" : " sur " + touchesActives[place]);
  }
  return carte.nom + (carte.gain ? " ×" + (niveau + 1) : " ajouté");
}

function preparerTerminal(scene) {
  // Lie la console à cette partie en mode Infini uniquement.
  const terminal = document.getElementById("terminal");
  const champ = document.getElementById("commande");
  const retour = terminal.querySelector("output");
  let debutPause;
  scene.input.keyboard.on("keydown", (touche) => {
    // Laisse les raccourcis du navigateur et les autres menus tranquilles.
    if (touche.key.toLowerCase() !== "c" || touche.repeat || touche.ctrlKey || touche.metaKey || touche.altKey) return;
    if (scene.estMort || !scene.scene.isActive() || document.querySelector("dialog[open]")) return;
    touche.preventDefault();
    debutPause = performance.now();
    scene.scene.pause();
    champ.value = "";
    retour.textContent = "Entrée pour valider · /help pour les commandes";
    terminal.showModal();
  });
  terminal.onkeydown = (event) => {
    // Les lettres saisies ne doivent pas ouvrir l’inventaire ni déclencher de sort.
    event.stopPropagation();
  };
  terminal.querySelector("form").onsubmit = (event) => {
    // Garde la console ouverte pour enchaîner les commandes.
    event.preventDefault();
    const commande = champ.value.trim();
    if (commande.toLowerCase() === "/help") {
      retour.textContent = [
        "/help — Affiche les commandes",
        "/give <nom> — Ajoute une arme ou une compétence",
        "",
        "/give tornade",
        "/give mammouths",
        "/give katana",
        "/give grande lame",
      ].join("\n");
    } else {
      retour.textContent = donnerObjet(scene, commande);
    }
    champ.select();
  };
  terminal.onclose = () => {
    // Reprend les minuteurs et oublie les touches maintenues pendant la saisie.
    scene.dureePauses += performance.now() - debutPause;
    scene.input.keyboard.resetKeys();
    scene.scene.resume();
  };
}
