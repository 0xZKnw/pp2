const raretes = [
  { nom: "Commune", poids: 45, couleur: "#eeeeee" },
  { nom: "Peu commune", poids: 28, couleur: "#88dc9c" },
  { nom: "Rare", poids: 15, couleur: "#86c4ff" },
  { nom: "Épique", poids: 8, couleur: "#d5a4ff" },
  { nom: "Légendaire", poids: 3.5, couleur: "#ffc568" },
  { nom: "Mythique", poids: 0.5, couleur: "#ff8080" },
];

function definirCartes(categorie, niveauMax, cartes) {
  // La famille fixe le plafond par défaut. Une carte peut préciser le sien, comme Grande lame.
  for (const carte of cartes) {
    carte.categorie = categorie;
    if (carte.niveauMax === undefined) carte.niveauMax = niveauMax;
  }
  return cartes;
}

// Les icônes de rouleaux.png sont numérotées de gauche à droite, dix par ligne.
const boosts = definirCartes("boostStat", null, [
  { rang: 0, icone: 0, nom: "Sprint", gain: 15, effet: "+{n} % de vitesse de déplacement hors dash." },
  { rang: 0, icone: 1, nom: "Vitalité", gain: 10, effet: "+{n} PV max. Chaque prise te rend aussi 10 PV." },
  { rang: 0, icone: 2, nom: "Puissance", gain: 3, effet: "+{n} dégâts par coup de mêlée et par balle de pistolet ou de mitraillette." },
  { rang: 1, icone: 3, nom: "Ruée", gain: 25, effet: "+{n} % de vitesse pendant le dash. La distance reste la même." },
  { rang: 1, icone: 4, nom: "Aimant", gain: 24, effet: "+{n} px de portée pour ramasser les cristaux." },
  { rang: 1, icone: 5, nom: "Recharge rapide", gain: 25, effet: "+{n} % de vitesse de recharge du dash." },
  { rang: 2, icone: 6, nom: "Agilité", gain: 20, effet: "+{n} % de cadence pour l’épée, le pistolet et la mitraillette." },
  { niveauMax: 3, rang: 2, icone: 7, nom: "Dash prolongé", gain: 60, effet: "Ton dash parcourt {n} px de plus." },
  { niveauMax: 3, rang: 2, arme: "epee", icone: 8, nom: "Grande lame", gain: 30, effet: "+{n} % de portée pour les armes de mêlée." },
  { rang: 2, arme: "epee", icone: 9, nom: "Tranchant", gain: 15, effet: "+{n} dégâts par coup d’épée et par vague." },
  { rang: 2, arme: "epee", icone: 10, nom: "Knockback", gain: 50, effet: "Les coups de mêlée repoussent les ennemis {n} % plus vite." },
  { rang: 1, icone: 62, nom: "Concentration", gain: 10, effet: "+{n} % de vitesse de recharge pour tes compétences actives." },
  { rang: 2, icone: 63, nom: "Amplification", gain: 15, effet: "+{n} % de dégâts pour tes compétences actives." },
]);

const passives = definirCartes("passive", 1, [
  { rang: 2, icone: 11, nom: "Réflexes", effet: "Après un coup reçu, tu es invincible pendant 1 s au lieu de 0,5 s." },
  { rang: 2, icone: 12, nom: "Secouriste", effet: "Tu récupères 5 PV à chaque niveau gagné." },
  { rang: 2, icone: 13, nom: "Carapace", effet: "Tu subis 2 dégâts de moins par coup, avec un minimum de 1." },
  { rang: 2, icone: 14, nom: "Élan", effet: "Tu récupères 2 PV au début de chaque dash." },
  { rang: 2, icone: 15, nom: "Savoir", effet: "Chaque cristal rapporte 20 % d’XP en plus." },
  { rang: 3, icone: 16, nom: "Vampire", effet: "Toutes les 5 éliminations, tu récupères 3 PV." },
  { rang: 3, icone: 17, nom: "Adrénaline", effet: "À 30 % de tes PV ou moins, tu infliges le double de dégâts." },
  { rang: 3, icone: 18, nom: "Esquive", effet: "Tu es invincible pendant le dash." },
  { rang: 3, icone: 19, nom: "Chasseur", effet: "Tu infliges le double de dégâts aux tireurs." },
  { rang: 4, icone: 20, nom: "Bénédiction", effet: "Tes chances de tirer une compétence légendaire ou mythique doublent." },
  { rang: 4, icone: 21, nom: "Seconde vie", effet: "Une fois par partie, un coup fatal te rend tous tes PV." },
  { rang: 4, icone: 22, nom: "Exécution", effet: "Après un impact, tout ennemi à 10 % de ses PV ou moins est éliminé." },
  { rang: 4, icone: 23, nom: "Bastion", effet: "Tu perds au maximum 8 PV par coup reçu." },
  { rang: 5, icone: 24, nom: "Supernova", effet: "Au départ du dash, tu infliges 100 dégâts aux ennemis dans un rayon de 200 px." },
  { rang: 5, icone: 25, nom: "Chronos", effet: "Les ennemis et leurs projectiles se déplacent deux fois moins vite." },
]);

const capacites = definirCartes("capaciteArme", 1, [
  { arme: "epee", rang: 2, icone: 26, nom: "Onde de choc", effet: "Tous les 3 coups d’épée, une vague part vers l’ennemi le plus proche." },
  { arme: "epee", rang: 2, icone: 27, nom: "Brise-garde", effet: "Un coup de mêlée inflige 20 % de dégâts en plus à une cible qui a tous ses PV." },
  { arme: "epee", rang: 3, icone: 28, nom: "Contre-attaque", effet: "Tes armes de mêlée renvoient les tirs qu’elles touchent vers l’ennemi le plus proche." },
  { arme: "epee", rang: 3, icone: 29, nom: "Bourrasque", effet: "Après un coup de mêlée, les ennemis reculent pendant 0,36 s au lieu de 0,18 s." },
  { arme: "epee", rang: 4, icone: 30, nom: "Lames fantômes", effet: "Deux lames tournent autour de toi et frappent les ennemis sur leur passage." },
  { arme: "epee", rang: 4, icone: 31, nom: "Lame jumelle", effet: "À chaque coup d’épée, une seconde lame frappe derrière toi." },
  { arme: "epee", rang: 5, icone: 32, nom: "Excalibur", effet: "Ton épée frappe tout autour de toi à chaque coup." },
  { arme: "epee", rang: 5, icone: 33, nom: "Tempête", effet: "Tous les 3 coups d’épée, tu projettes 8 vagues autour de toi." },

  { arme: "pistolet", rang: 2, icone: 34, nom: "Tir arrière", effet: "À chaque tir, une balle supplémentaire part derrière toi." },
  { arme: "pistolet", rang: 2, icone: 35, nom: "Tir lointain", effet: "Chaque balle inflige 30 % de dégâts en plus à partir de 300 px." },
  { arme: "pistolet", rang: 3, icone: 36, nom: "Double détente", effet: "Ton pistolet tire 2 balles vers la cible au lieu d’une." },
  { arme: "pistolet", rang: 3, icone: 37, nom: "Balle lourde", effet: "Chaque balle immobilise sa cible pendant 0,4 s." },
  { arme: "pistolet", rang: 4, icone: 38, nom: "Jugement", effet: "Une balle inflige 40 % de dégâts en plus si sa cible a tous ses PV." },
  { arme: "pistolet", rang: 4, icone: 39, nom: "Rosace", effet: "Chaque tir envoie aussi 8 balles autour de toi." },
  { arme: "pistolet", rang: 5, icone: 40, nom: "Singularité", effet: "À l’impact, la balle principale attire les ennemis dans un rayon de 160 px." },
  { arme: "pistolet", rang: 5, icone: 41, nom: "Ricochet", effet: "Après l’impact, chaque balle peut rebondir une fois vers un autre ennemi." },

  { arme: "minigun", rang: 2, icone: 42, nom: "Gros calibre", effet: "Tes balles sont deux fois plus grosses et repoussent les ennemis touchés." },
  { arme: "minigun", rang: 2, icone: 43, nom: "Balles rapides", effet: "Tes balles se déplacent deux fois plus vite. La cadence ne change pas." },
  { arme: "minigun", rang: 3, icone: 44, nom: "Tir croisé", effet: "Chaque tir ajoute 2 balles sur les côtés, soit 3 balles en éventail." },
  { arme: "minigun", rang: 3, icone: 45, nom: "Givre", effet: "Chaque balle réduit de moitié la vitesse de sa cible pendant 2 s." },
  { arme: "minigun", rang: 4, icone: 46, nom: "Frénésie", effet: "Un tir sur cinq inflige le triple de dégâts par balle." },
  { arme: "minigun", rang: 4, icone: 47, nom: "Saturation", effet: "Tous les 10 tirs, 12 balles supplémentaires partent autour de toi." },
  { arme: "minigun", rang: 5, icone: 48, nom: "Infinité", effet: "Tes balles traversent les ennemis et touchent chaque cible une seule fois." },
  { arme: "minigun", rang: 5, icone: 49, nom: "Guidage", effet: "En vol, tes balles dévient vers l’ennemi le plus proche." },
]);

const actives = definirCartes("active", 1, [
  { rang: 2, icone: 50, nom: "Boule de feu", recharge: 6, degats: 120, brulure: 18, brulures: 6, effet: "{n} dégâts à l’impact, puis {brulures} brûlures de {brulure} dégâts toutes les 0,5 s." },
  { rang: 2, icone: 51, nom: "Nova de glace", recharge: 10, effet: "Gèle pendant 2 s les ennemis dans un rayon de 265 px autour de toi." },
  { rang: 2, icone: 52, nom: "Éclair en chaîne", recharge: 8, degats: 180, effet: "L’éclair frappe jusqu’à 6 ennemis, pour {n} dégâts par cible." },
  { rang: 2, icone: 53, nom: "Tornade", recharge: 9, degats: 40, effet: "Le tourbillon attire les ennemis et leur inflige {n} dégâts toutes les 0,2 s." },
  { rang: 3, icone: 54, nom: "Vague de mammouths", recharge: 15, degats: 240, effet: "{n} dégâts par ennemi touché. Les 3 mammouths chargent et repoussent les ennemis." },
  { rang: 3, icone: 55, nom: "Pluie de météorites", recharge: 16, degats: 165, effet: "8 météorites visent les groupes ennemis. Chaque impact inflige {n} dégâts de zone." },
  { rang: 3, icone: 56, nom: "Berserker", recharge: 20, effet: "Dégâts et vitesse d’attaque doublés pendant 5 s." },
  { rang: 3, icone: 57, nom: "Égide", recharge: 18, effet: "Pendant 3 s, tu ne subis aucun dégât." },
  { rang: 4, icone: 58, nom: "Trou noir", recharge: 25, degats: 550, effet: "Aspire les ennemis pendant 3 s, puis inflige {n} dégâts de zone." },
  { rang: 4, icone: 59, nom: "Armée d’ombres", recharge: 30, effet: "Pendant 8 s, 3 doubles attaquent avec ta dernière arme obtenue." },
  { rang: 4, icone: 60, nom: "Arrêt du temps", recharge: 30, effet: "Fige les ennemis et leurs tirs pendant 5 s. Traverse-les et attaque." },
  { rang: 4, icone: 61, nom: "Apocalypse", recharge: 35, degats: 1200, effet: "Après 2,3 s, le soleil inflige {n} dégâts à tous les ennemis à l’écran." },
  { rang: 5, icone: 64, nom: "Time Travel", recharge: 45, degats: 3000, degatsDouble: 125, effet: "Remonte 4 s, retrouve tes meilleurs PV et deviens invincible. Tes 6 doubles attaquent puis explosent." },
]);

const catalogue = [...boosts, ...passives, ...capacites, ...actives];
const nomsArmes = { epee: "Épée", pistolet: "Pistolet", minigun: "Mitraillette" };

function tirerRang(hasard, benediction, etat) {
  // Répartit 10 000 tickets du commun au mythique. Bénédiction prend 55 tickets communs.
  // La pitié épique adoucit les tickets, puis garantit une épique ou mieux après douze offres sans épique.
  const tickets = benediction ? [4445, 3200, 1800, 445, 100, 10] : [4500, 3200, 1800, 445, 50, 5];
  if (etat && etat.offresSansEpic >= 12) {
    const epique = tickets[3] + tickets[4] + tickets[5];
    let ticketEpic = Math.floor(hasard() * epique);
    if (ticketEpic < tickets[3]) return 3;
    ticketEpic -= tickets[3];
    if (ticketEpic < tickets[4]) return 4;
    return 5;
  }
  const bonus = multiplicateurEpicGacha(etat);
  for (let rang = 3; rang < tickets.length; rang++) {
    tickets[0] -= tickets[rang] * (bonus - 1);
    tickets[rang] *= bonus;
  }
  // Ici les tickets sont entiers, même quand le bonus crée des poids fractionnaires.
  let ticket = Math.floor(hasard() * 10000);
  for (let rang = 0; rang < tickets.length; rang++) {
    if (ticket < tickets[rang]) return rang;
    ticket -= tickets[rang];
  }
}

function regrouperCompetences(armes, niveaux) {
  // Écarte les cartes inutilisables avant le tirage. Chaque rang a sa propre liste.
  if (!Array.isArray(armes)) armes = [armes];
  const groupes = [[], [], [], [], [], []];
  for (const carte of catalogue) {
    if (carte.arme && !armes.includes(carte.arme)) continue;
    if (estAuMaximum(carte, niveaux[carte.nom] || 0)) continue;
    groupes[carte.rang].push(carte);
  }
  return groupes;
}

function tirerCompetences(armes, niveaux, hasard = Math.random, etat) {
  // Chaque carte a son propre tirage de rareté, puis un tirage pondéré dans ce rang.
  const groupes = regrouperCompetences(armes, niveaux);
  const choix = [];
  for (let i = 0; i < 3; i++) {
    let rang = tirerRang(hasard, niveaux.Bénédiction, etat);
    // Descend sans rendre les cartes rares plus fréquentes. Trois boosts communs restent cumulables.
    while (groupes[rang].length === 0) {
      rang--;
    }
    const groupe = groupes[rang];
    const poids = [];
    for (const carte of groupe) {
      const origine = carte.arme || "universelle";
      poids.push(poidsGachaCompetence(carte, origine, niveaux, etat).poids);
    }
    const index = tirerIndicePondere(poids, hasard);
    choix.push(groupe[index]);
    // Seule la copie locale perd cette carte. Le catalogue reste intact pour le niveau suivant.
    groupe.splice(index, 1);
  }
  return choix;
}

function familleCarte(carte) {
  // Affiche la catégorie gacha de la carte : arme, capacité d’arme, passive, active ou boost de stats.
  if (carte.id) return "Arme";
  return nomsCategoriesGacha[categorieDeCompetence(carte, carte.arme || "universelle")];
}

function lienCarte(carte) {
  // Affiche l’arme liée à la carte, pour les capacités et boosts d’une arme précise.
  return carte.arme ? nomsArmes[carte.arme] : "";
}

function effetActif(carte, puissance = 1) {
  // Le tirage montre les dégâts de base, la fiche applique les bonus du joueur.
  let effet = carte.effet;
  if (carte.degats) effet = effet.replace("{n}", (carte.degats * puissance).toLocaleString("fr-FR"));
  if (carte.brulure) {
    effet = effet.replace("{brulures}", carte.brulures);
    effet = effet.replace("{brulure}", (carte.brulure * puissance).toLocaleString("fr-FR"));
  }
  return effet;
}

function decrireEffet(carte, quantite) {
  // Montre le gain d’une carte au tirage et le cumul dans l’inventaire.
  if (carte.gain) return carte.effet.replaceAll("{n}", carte.gain * quantite);
  if (carte.recharge) return effetActif(carte) + " Recharge de base de " + carte.recharge + " s.";
  return carte.effet;
}

function preparerCompetences(scene) {
  // Prépare l’inventaire et les choix gagnés en montant de niveau.
  const niveaux = {};
  scene.etatGacha = creerEtatGacha();
  scene.secondeVieUtilisee = false;
  scene.competences = niveaux;
  let choixRestants = 0;
  let selection = 0;
  let passerTirage;
  const menu = document.querySelector("dialog");
  const titre = document.querySelector("#titre");
  const choix = document.querySelector("#choix");
  const acquises = document.querySelector("#acquises");
  const basculer = document.querySelector("#basculer");
  const fermer = document.querySelector("#fermer");
  const annonceNiveau = document.querySelector("#montee-niveau");
  let minuterieNiveau = null;
  let minuterieSortieNiveau = null;
  let annonceNiveauEnCours = false;
  annonceNiveau.hidden = true;
  choix.replaceChildren();

  scene.afficherRecap = (conteneur) => {
    // Conserve un résumé compact pour la pause et la fin de partie.
    conteneur.replaceChildren();
    for (const carte of [...scene.armesPossedees, ...catalogue]) {
      const niveau = niveaux[carte.nom];
      if (!carte.id && !niveau) continue;

      const ligne = document.createElement("div");
      const rarete = raretes[carte.rang];
      const nom = document.createElement(carte.id ? "span" : "strong");
      nom.style.color = rarete.couleur;
      const libelles = [carte.nom, familleCarte(carte)];
      if (carte.arme) libelles.push(lienCarte(carte));
      libelles.push(rarete.nom);
      nom.textContent = libelles.join(" · ");
      if (carte.gain) {
        nom.textContent += " ×" + niveau;
        if (carte.niveauMax) nom.textContent += "/" + carte.niveauMax;
      }

      ligne.append(nom);
      if (carte.id) ligne.append(document.createElement("br"));
      let effet = carte.id ? detailsArme(scene, carte) : decrireEffet(carte, niveau);
      if (carte.nom === "Seconde vie" && scene.secondeVieUtilisee) effet = "Déjà utilisée";
      ligne.append(effet);
      conteneur.append(ligne);
    }
    if (conteneur.childElementCount === 0) {
      conteneur.textContent = "Aucune compétence apprise. Ramasse les cristaux pour monter de niveau.";
    }
  };

  function afficherIndicateurs(visible) {
    // Ces éléments sont dessinés par Phaser derrière les commandes du tirage.
    for (const indicateur of [scene.barreVie, scene.inventaireArmes, scene.indicateurDash, scene.etatActives]) {
      indicateur.setVisible(visible);
    }
  }

  scene.ajouterRecompense = (competence) => {
    // Applique la récompense de la même façon au tirage et dans la console de test.
    if (competence.id) {
      scene.obtenirArme(competence);
    } else {
      niveaux[competence.nom] = (niveaux[competence.nom] || 0) + 1;
      if (competence.recharge && scene.equipees.length < 3) {
        equiperActive(scene, competence, scene.equipees.length);
      }
    }
    if (competence.nom === "Vitalité") {
      scene.joueur.pvMax += competence.gain;
      scene.joueur.pv += competence.gain;
      dessinerBarreVie(scene.barreVie, scene.joueur.pv, scene.joueur.pvMax);
    }
  };

  function apprendre(competence) {
    // Seul un vrai choix de niveau modifie les probabilités des tirages suivants.
    noterNiveauGacha(scene.etatGacha, Boolean(competence.id));
    scene.ajouterRecompense(competence);
    choix.replaceChildren();
    choixRestants--;
    if (choixRestants > 0) {
      afficher(false);
    } else {
      afficherIndicateurs(true);
      menu.close();
    }
  }

  function annoncerMonteeNiveau() {
    // Affiche « Niveau supérieur » puis s’efface vers les cartes en rotation.
    if (minuterieNiveau !== null) {
      window.clearTimeout(minuterieNiveau);
    }
    if (minuterieSortieNiveau !== null) {
      window.clearTimeout(minuterieSortieNiveau);
    }
    annonceNiveauEnCours = true;
    annonceNiveau.classList.remove("sortie");
    // Réécrit le texte pour que les lecteurs d’écran annoncent la zone affichée.
    annonceNiveau.textContent = "";
    annonceNiveau.hidden = false;
    annonceNiveau.textContent = "Niveau supérieur";
    choix.replaceChildren();
    choix.hidden = true;
    acquises.hidden = true;
    basculer.hidden = true;
    fermer.hidden = true;
    if (!menu.open) {
      scene.scene.pause();
      menu.showModal();
    }
    const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    minuterieNiveau = window.setTimeout(() => {
      // Lance les cartes pendant que l’annonce s’efface.
      minuterieNiveau = null;
      annonceNiveau.classList.add("sortie");
      annonceNiveauEnCours = false;
      afficher(false);
      minuterieSortieNiveau = window.setTimeout(() => {
        minuterieSortieNiveau = null;
        annonceNiveau.hidden = true;
        annonceNiveau.classList.remove("sortie");
      }, reduit ? 120 : 220);
    }, reduit ? 400 : 900);
  }

  scene.proposerCompetences = (gains) => {
    // Chaque niveau gagné donne un choix, même après avoir appris toutes les capacités.
    choixRestants = gains;
    if (choixRestants > 0) {
      afficherIndicateurs(false);
      annoncerMonteeNiveau();
    }
  };

  function afficherChoix() {
    // Conserve les mêmes propositions tant que le joueur n’en a pas choisi une.
    if (choix.childElementCount > 0) return;
    selection = 0;
    const armes = scene.armesPossedees.map(arme => arme.id);
    const cartes = tirerCompetences(armes, niveaux, Math.random, scene.etatGacha);
    const offre = proposerArme(scene.etatGacha, scene.armesPossedees);
    if (offre) cartes[2] = offre;
    noterOffreGacha(scene.etatGacha, cartes);
    for (const competence of cartes) {
      const bouton = creerCarte(competence, scene);
      bouton.onfocus = () => {
        // Retrouve la carte choisie après un détour par l’inventaire.
        selection = cartes.indexOf(competence);
      };
      bouton.onclick = () => {
        // Un premier clic pendant le tirage révèle les trois cartes sans en choisir une.
        if (choix.classList.contains("tirage")) {
          passerTirage();
          return;
        }
        apprendre(competence);
      };
      choix.append(bouton);
    }
    passerTirage = animerTirage(choix, cartes, scene.sound.context);
  }

  function afficher(voirInventaire) {
    // Passe d’une vue à l’autre sans reprendre la partie entre les deux.
    choix.hidden = voirInventaire;
    acquises.hidden = !voirInventaire;
    basculer.hidden = choixRestants === 0;
    fermer.hidden = choixRestants > 0;
    if (voirInventaire) {
      if (passerTirage) passerTirage();
      titre.textContent = "Inventaire";
      basculer.textContent = "Retour au choix";
      afficherInventaire(scene);
    } else {
      basculer.textContent = "Inventaire (I)";
      afficherChoix();
      titre.textContent = choix.querySelector(".carte-arme") ? "Choisis une récompense" : "Choisis une compétence";
    }
    if (!menu.open) {
      scene.scene.pause();
      menu.showModal();
    }
    if (voirInventaire) {
      document.querySelector("#collection").scrollTop = 0;
      acquises.querySelector("button").focus({ preventScroll: true });
    } else {
      choix.children[selection].focus();
    }
  }

  menu.oncancel = (event) => {
    // Échap peut quitter l’inventaire mais ne doit pas abandonner un niveau gagné.
    if (annonceNiveauEnCours) {
      event.preventDefault();
      return;
    }
    if (choixRestants > 0) {
      event.preventDefault();
      afficher(false);
    }
  };
  scene.input.keyboard.on("keydown", (event) => {
    // En jeu, I ouvre directement l’inventaire de cette partie.
    if (event.key.toLowerCase() !== "i" || event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
    if (annonceNiveauEnCours || scene.estMort || !scene.scene.isActive() || document.querySelector("dialog[open]")) return;
    afficher(true);
  });
  basculer.onclick = () => {
    // Affiche l’autre vue du menu, une fois l’annonce terminée.
    if (annonceNiveauEnCours) return;
    afficher(acquises.hidden);
  };
  fermer.onclick = () => {
    // Ferme l’inventaire ouvert pendant la partie.
    if (annonceNiveauEnCours) return;
    menu.close();
  };
  menu.onclose = () => {
    // La pause peut déjà être ouverte quand le navigateur signale la fermeture.
    if (!document.querySelector("dialog[open]")) {
      scene.scene.resume();
    }
  };
  menu.onkeydown = (event) => {
    // Pendant la pause, I alterne entre le choix et l’inventaire.
    if (annonceNiveauEnCours) {
      event.preventDefault();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.repeat && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      return;
    }
    const suivant = event.key === "ArrowRight" || event.key === "ArrowDown";
    const precedent = event.key === "ArrowLeft" || event.key === "ArrowUp";
    if (!acquises.hidden && (suivant || precedent)) {
      event.preventDefault();
      event.stopPropagation();
      parcourirInventaire(event.key);
      return;
    }
    if (!choix.hidden && (suivant || precedent)) {
      event.preventDefault();
      event.stopPropagation();
      if (event.repeat) return;
      if (choix.classList.contains("tirage")) passerTirage();
      document.body.classList.add("au-clavier");
      const nombre = choix.childElementCount;
      const index = (selection + (suivant ? 1 : -1) + nombre) % nombre;
      choix.children[index].focus();
      return;
    }
    if (event.repeat) return;
    if (!acquises.hidden && touchesActives.includes(event.key.toUpperCase())) {
      // L’inventaire permet d’équiper le sort sélectionné sans le lancer.
      event.stopPropagation();
      const place = touchesActives.indexOf(event.key.toUpperCase());
      acquises.querySelectorAll(".affectation button")[place]?.click();
      return;
    }
    if (event.key === "Escape" && choixRestants > 0) {
      event.preventDefault();
      afficher(false);
    } else if (event.key.toLowerCase() === "i") {
      // Empêche le raccourci de la partie de rouvrir aussitôt l’inventaire.
      event.stopPropagation();
      if (choixRestants > 0) {
        afficher(acquises.hidden);
      } else {
        menu.close();
      }
    }
  };
  scene.events.once("shutdown", () => {
    // Annule l’annonce si la partie se termine pendant son affichage.
    if (minuterieNiveau !== null) {
      window.clearTimeout(minuterieNiveau);
      minuterieNiveau = null;
    }
    if (minuterieSortieNiveau !== null) {
      window.clearTimeout(minuterieSortieNiveau);
      minuterieSortieNiveau = null;
    }
    annonceNiveauEnCours = false;
    annonceNiveau.classList.remove("sortie");
    annonceNiveau.hidden = true;
  });
}
