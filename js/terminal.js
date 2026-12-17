function nomCommande(texte) {
  // Accepte les noms sans accents, sans majuscules et avec ou sans espaces.
  return texte.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");
}

function remplirInventaire(scene) {
  // Donne les armes avant leurs capacités et conserve les niveaux déjà obtenus.
  for (const famille of famillesArmes) {
    if (!scene.emplacements[famille]) scene.obtenirArme(armesParId.get(famille));
  }
  for (const carte of catalogue) {
    if (!scene.competences[carte.nom]) scene.ajouterRecompense(carte);
  }
  return "Inventaire complet · Échap puis I pour le consulter.";
}

function viderInventaire(scene) {
  // Retire les bonus sans toucher au niveau, à la vague ou aux PV déjà perdus.
  const joueur = scene.joueur;
  const vitalite = catalogue.find(carte => carte.nom === "Vitalité");
  joueur.pvMax -= (scene.competences.Vitalité || 0) * vitalite.gain;
  joueur.pv = Math.min(joueur.pv, joueur.pvMax);
  dessinerBarreVie(scene.barreVie, joueur.pv, joueur.pvMax);
  // Les menus utilisent encore ce même objet pour consulter les niveaux.
  for (const nom of Object.keys(scene.competences)) delete scene.competences[nom];
  scene.secondeVieUtilisee = false;
  scene.equipees.length = 0;
  scene.sorts.length = 0;
  scene.recharges = {};
  scene.rage = scene.invincible = scene.tempsFige = scene.rembobinage = false;
  actualiserCasesActives(scene);
  for (const lame of scene.fantomes) lame.destroy();
  scene.fantomes.length = 0;
  scene.coupCombo = scene.coupsOnde = 0;
  scene.ageExcalibur = null;
  reinitialiserArmes(scene);
}

function donnerObjet(scene, commande) {
  // Recherche une carte du jeu sans exécuter le texte saisi comme du JavaScript.
  const [action, id] = commande.toLowerCase().split(/\s+/);
  if (action === "/invincible") {
    scene.invincibleTerminal = !scene.invincibleTerminal;
    return scene.invincibleTerminal ? "Invincibilité activée." : "Invincibilité désactivée.";
  }
  if (action === "/deny") {
    viderInventaire(scene);
    return "Compétences retirées. Seule l’épée de départ reste équipée.";
  }
  if (action === "/resetarmes") {
    reinitialiserArmes(scene);
    return "Épée de départ restaurée.";
  }
  if (action === "/roll" || action === "/evolution" || action === "/nouvelle") {
    const type = action.slice(1);
    if (type === "roll") {
      if (!optionsArmes(scene).length) return "Aucune option disponible.";
      offrirArme(scene);
    } else if (optionsArmes(scene, type).length) {
      scene.lots.push({ type, choix: null });
      scene.revelerLot = true;
    } else return "Aucune option disponible.";
    return scene.lots.length + " récompense(s). Ferme la console avec Échap pour choisir.";
  }
  if (action === "/arme") {
    const arme = armesParId.get(id);
    if (!arme) return "Identifiant inconnu.";
    scene.obtenirArme(arme);
    return arme.nom;
  }
  const demande = commande.trim().match(/^\/give\s+(.+)$/i);
  const nom = demande ? nomCommande(demande[1]) : "";
  if (!nom) return "Utilise /give suivi du nom d’une arme ou d’une compétence.";

  if (nom === "all") return remplirInventaire(scene);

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
  if (carte.arme && !scene.armesPossedees.some(arme => arme.compatibilites.includes(carte.arme))) {
    return "Arme nécessaire : " + lienCarte(carte);
  }
  scene.ajouterRecompense(carte);
  if (carte.recharge) {
    const place = scene.equipees.indexOf(carte);
    return carte.nom + (place === -1 ? " en réserve (inventaire I)" : " sur " + touchesActives[place]);
  }
  return carte.nom + (carte.gain ? " ×" + (niveau + 1) : " ajouté");
}

function aideTerminal() {
  // Construit l’aide depuis les mêmes cartes que /give pour inclure les futurs ajouts.
  const lignes = [
    "/help — Affiche les commandes",
    "/invincible — Active ou désactive l’invincibilité pour cette partie",
    "/deny — Retire les compétences et garde uniquement l’épée de départ",
    "Vague — Entre un numéro de 1 à 999 puis clique sur Aller à la vague.",
    "/roll · /nouvelle · /evolution · /resetarmes",
    "/arme <id> — " + [...armesParId.keys()].join(", "),
    "/give all — Ouvre les trois familles et ajoute les compétences",
    "/give <nom> — Ajoute une arme ou une compétence",
    "Un nom partiel suffit s’il est unique, par exemple /give mammouths.",
  ];
  const groupes = [
    ["Armes", catalogueArmes],
    ["Compétences actives", actives],
    ["Compétences passives", passives],
    ["Bonus de stats", boosts],
    ["Capacités d’armes", capacites],
  ];
  for (const [titre, cartes] of groupes) {
    lignes.push("", titre.toUpperCase());
    for (const carte of cartes) {
      let ligne = "/give " + carte.nom.toLowerCase();
      if (carte.arme) ligne += "  ·  requiert " + lienCarte(carte);
      lignes.push(ligne);
    }
  }
  return lignes.join("\n");
}

function preparerTerminal(scene) {
  // La scène installe ces raccourcis en Normal et dans la démo du boss.
  const terminal = document.getElementById("terminal");
  const champ = document.getElementById("commande");
  const retour = terminal.querySelector("output");
  const numero = document.getElementById("numero-vague");
  const lancer = document.getElementById("lancer-vague");
  let debutPause;
  scene.input.keyboard.on("keydown", (touche) => {
    // Laisse les raccourcis du navigateur et les autres menus tranquilles.
    if (touche.key.toLowerCase() !== "c" || touche.repeat || touche.ctrlKey || touche.metaKey || touche.altKey) return;
    if (scene.estMort || !scene.scene.isActive() || document.querySelector("dialog[open]")) return;
    touche.preventDefault();
    debutPause = performance.now();
    scene.scene.pause();
    champ.value = "";
    numero.value = scene.vague.numero;
    numero.disabled = lancer.disabled = Boolean(scene.boss);
    lancer.textContent = scene.boss ? "Boss en cours" : "Aller à la vague";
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
      retour.textContent = aideTerminal();
      retour.scrollTop = 0;
    } else {
      retour.textContent = donnerObjet(scene, commande);
    }
    champ.select();
  };
  document.getElementById("saut-vague").onsubmit = (event) => {
    // Change de vague sans offrir d’XP pour les ennemis retirés.
    event.preventDefault();
    if (scene.boss || !numero.checkValidity()) return;
    retirerEnnemisSansXp(scene);
    const annonce = scene.children.getByName("annonce-vague");
    if (annonce) {
      scene.tweens.killTweensOf(annonce);
      annonce.destroy();
    }
    commencerVague(scene, numero.valueAsNumber);
    terminal.close();
  };
  terminal.onclose = () => {
    // Reprend les minuteurs et oublie les touches maintenues pendant la saisie.
    scene.dureePauses += performance.now() - debutPause;
    scene.input.keyboard.resetKeys();
    // Une ouverture rapide de l’inventaire doit garder la partie en pause.
    if (!document.querySelector("dialog[open]")) scene.scene.resume();
  };
}
