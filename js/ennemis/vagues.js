// Les chances sont en pourcentage. Le reste revient aux ennemis de contact.
const paliersEnnemis = [
  { seconde: 0, sniper: 33, tank: 5 },
  { seconde: 30, sniper: 35, tank: 7 },
  { seconde: 60, sniper: 37, tank: 10 },
  { seconde: 120, sniper: 40, tank: 15 },
  { seconde: 300, sniper: 45, tank: 25 },
];

function tirerEnnemiEnfer(tempsSurvie, hasard = Math.random()) {
  // À mi-chemin entre deux paliers, chaque chance est à mi-chemin entre les deux valeurs.
  const secondes = tempsSurvie / 1000;
  const dernier = paliersEnnemis[paliersEnnemis.length - 1];
  let chanceTank = dernier.tank;
  let chanceSniper = dernier.sniper;
  for (let i = 1; i < paliersEnnemis.length; i++) {
    const debut = paliersEnnemis[i - 1];
    const fin = paliersEnnemis[i];
    if (secondes <= fin.seconde) {
      const progression = (secondes - debut.seconde) / (fin.seconde - debut.seconde);
      chanceTank = debut.tank + (fin.tank - debut.tank) * progression;
      chanceSniper = debut.sniper + (fin.sniper - debut.sniper) * progression;
      break;
    }
  }

  return tirerEnnemi(chanceTank, chanceSniper, hasard);
}

function tirerEnnemi(chanceTank, chanceSniper, hasard = Math.random()) {
  // Les deux premières plages du tirage donnent un tank ou un sniper, le reste un ennemi de contact.
  const [tank, rat, sniper] = typesEnnemis;
  const tirage = hasard * 100;
  if (tirage < chanceTank) return tank;
  if (tirage < chanceTank + chanceSniper) return sniper;
  return rat;
}

function positionLibre(x, y, taille, ennemis) {
  // Vérifie avec Phaser que le nouveau carré laisse une marge autour de chaque voisin.
  const rayon = taille / 2 + espace;
  const zone = new Phaser.Geom.Rectangle(x - rayon, y - rayon, rayon * 2, rayon * 2);
  for (const ennemi of ennemis) {
    if (Phaser.Geom.Intersects.RectangleToRectangle(zone, ennemi.getBounds())) return false;
  }
  return true;
}

function bonusPvEnfer(temps) {
  // Les ennemis gagnent 10 PV par tranche de 30 secondes jouées.
  return 10 * Math.floor(temps / 30000);
}

function avancerEnfer(scene, delta) {
  // Conserve les dégâts déjà reçus quand la horde passe au palier suivant.
  const avant = bonusPvEnfer(scene.tempsEnfer);
  scene.tempsEnfer += delta;
  const gain = bonusPvEnfer(scene.tempsEnfer) - avant;
  if (gain > 0) {
    for (const ennemi of scene.ennemis) {
      if (ennemi.espece?.allure) continue;
      ennemi.pvMax += gain;
      ennemi.pv += gain;
    }
  }
  while (scene.tempsEnfer >= scene.prochainSpawnEnnemi) {
    for (let i = 0; i < 10 && scene.ennemis.length < 180; i++) {
      ajouterEnnemiEnfer(scene);
    }
    scene.prochainSpawnEnnemi += 1000;
  }
}

function dureeVague(numero) {
  // Après chaque duel, laisse cinq secondes de plus avant les renforts, jusqu’à une minute.
  const duelsPasses = Math.floor((numero - 1) / 5);
  return Math.min(60, 22 + 5 * duelsPasses) * 1000;
}

function pauseApresVague(numero) {
  // Laisse trois secondes pour ramasser les cristaux, et dix avant un mini-boss ou un boss.
  return (numero + 1) % 5 === 0 ? 10000 : 3000;
}

function dangerVague(numero) {
  // Accélère la progression après les vagues 5 et 15 sans changer les points déjà gagnés.
  if (numero <= 5) return 30 + 5 * (numero - 1);
  if (numero <= 15) return 50 + 10 * (numero - 5);
  return 150 + 15 * (numero - 15);
}

// Les boss majeurs arrivent toutes les 25 vagues, chacun dans son époque.
const VAGUES_BOSS_MAJEUR = 25;
const BOSS_MAJEURS = { antiquite: "anubis", jurassique: "predateur" };

function epoqueVague(numero, mondes, hasard) {
  // Mémorise chaque tranche de cinq vagues, même si le terminal saute des tranches.
  const tranche = Math.floor((numero - 1) / 5);
  while (mondes.length <= tranche) {
    const precedente = mondes.at(-1);
    // La tranche qui finit par un boss majeur se passe toujours dans l’époque de l’un d’eux.
    const majeur = (mondes.length + 1) * 5 % VAGUES_BOSS_MAJEUR === 0;
    const choix = epoquesVagues.filter(epoque => epoque !== precedente && (!majeur || BOSS_MAJEURS[epoque]));
    mondes.push(choix[Math.floor(hasard() * choix.length)]);
  }
  return mondes[tranche];
}

function tireDeLoin(type) {
  // Compte les tireurs et le colosse, mais pas les tanks qui frappent au contact.
  return type.nom === "Tireur" || type.image === "colosse";
}

function plafondTireurs(numero) {
  // Un seul tireur au début, puis un de plus toutes les quatre vagues jusqu’à dix.
  return Math.min(10, 1 + Math.floor(numero / 4));
}

function chanceElite(numero) {
  // Aucune élite avant le premier mini-boss. Chaque place passe ensuite de 20 % à 100 % en seize vagues.
  if (numero <= 5) return 0;
  return Math.min(1, 0.2 + 0.05 * (numero - 6));
}

function creerVague(numero, hasard = Math.random, mondes = [], tireursPresents = 0) {
  // Les combats de boss et de mini-boss remplacent la vague ordinaire.
  const epoque = epoqueVague(numero, mondes, hasard);
  if (numero % VAGUES_BOSS_MAJEUR === 0) {
    return { numero, epoque, boss: true, majeur: BOSS_MAJEURS[epoque], danger: 0, total: 1, restants: [] };
  }
  if (numero % 10 === 0) {
    return { numero, epoque, boss: true, danger: 0, total: 1, restants: [] };
  }
  if (numero % 10 === 5) {
    return { numero, epoque, miniBoss: true, danger: 0, total: 1, restants: [] };
  }
  const especes = bestiaire.filter(type => type.epoque === epoque);
  const danger = dangerVague(numero);
  const restants = [];
  let budget = danger;
  // Les tireurs encore en vie prennent leur place dans le plafond.
  let placesTireurs = plafondTireurs(numero) - tireursPresents;

  function ajouterGroupe(role, points) {
    // Choisit uniquement des espèces dont le coût tient dans les points disponibles.
    let candidats = especes.filter(type => type.nom === role);
    let fragiles = 0;
    while (points > 0) {
      candidats = candidats.filter(type => type.danger <= points && (placesTireurs > 0 || !tireDeLoin(type)));
      if (!candidats.length) break;
      // Réserve les derniers points au petit ennemi si aucun autre coût ne tient.
      let choix = candidats;
      if (fragiles >= Math.ceil(restants.length / 3) && points >= 2) {
        const solides = candidats.filter(type => type.danger > 1);
        if (solides.length) choix = solides;
      }
      const type = choix[Math.floor(hasard() * choix.length)];
      if (type.danger === 1) fragiles++;
      if (tireDeLoin(type)) placesTireurs--;
      restants.push(type);
      points -= type.danger;
      budget -= type.danger;
    }
  }

  // Les tanks consomment une partie des points forts, les tireurs prennent le reste sans dépasser leur plafond.
  const pointsForts = Math.floor(hasard() * (danger + 1));
  let pointsTanks = 0;
  const tank = especes.find(type => type.nom === "Standard");
  if (tank) {
    const maximum = Math.floor(pointsForts / tank.danger);
    const nombre = Math.floor(hasard() ** 2 * (maximum + 1));
    pointsTanks = nombre * tank.danger;
    ajouterGroupe("Standard", pointsTanks);
  }
  ajouterGroupe("Tireur", pointsForts - pointsTanks);
  // Chaque époque garde au moins une espèce à un point pour finir le budget.
  ajouterGroupe("Rapide", budget);
  // Chaque choix échange une place avec le début de la liste pour éviter les doublons.
  const maximum = Math.min(4, Math.ceil(restants.length / 15));
  let elites = 0;
  for (let i = 0; i < maximum; i++) {
    if (hasard() < chanceElite(numero)) elites++;
  }
  for (let i = 0; i < elites; i++) {
    const index = i + Math.floor(hasard() * (restants.length - i));
    const type = restants[index];
    restants[index] = restants[i];
    restants[i] = creerElite(type);
  }
  return { numero, epoque, danger, total: restants.length, restants };
}

function retirerEnnemisSansXp(scene) {
  // Retire les survivants et leurs tirs sans déclencher de mort ni toucher aux cristaux déjà au sol.
  scene.grilleHorde = null;
  viderCombat(scene.ennemis);
  viderCombat(scene.projectiles);
  scene.telegraphes.clear();
}

function commencerVague(scene, numero) {
  // Prépare la composition et lance la vague entière sur la même image.
  scene.grilleHorde = null;
  const tireurs = scene.ennemis.filter(ennemi => ennemi.espece && tireDeLoin(ennemi.espece));
  scene.vague = creerVague(numero, Math.random, scene.mondes, tireurs.length);
  scene.indicateurVague.textContent = "Vague " + numero;
  if (!scene.bossDemo || numero > 1) annoncerVague(scene, numero);
  if (scene.vague.boss || scene.vague.miniBoss) return demarrerBoss(scene);
  faireEntrerVague(scene);
}

function choisirCotesRats(hasard) {
  // Les côtés sont numérotés dans le sens horaire à partir du haut.
  const formation = Math.floor(hasard() * 4);
  const cote = Math.floor(hasard() * 4);
  if (formation === 0) return [0, 1, 2, 3];
  if (formation === 1) return [cote];
  if (formation === 2) return [cote, (cote + 1) % 4];
  return [cote, (cote + 2) % 4];
}

function retirerAuHasard(places, hasard) {
  // Retire une place ou une espèce sans décaler toute la liste.
  const index = Math.floor(hasard() * places.length);
  const place = places[index];
  places[index] = places[places.length - 1];
  places.pop();
  return place;
}

function faireEntrerVague(scene, hasard = Math.random) {
  // Réserve des places hors champ à plusieurs distances du joueur.
  const camera = scene.cameras.main;
  const [un, deux] = scene.membres || [scene.joueur];
  const restants = scene.vague.restants;
  const nombre = restants.length;
  // Le délai reste une limite si des ennemis de cette vague survivent.
  scene.prochainSpawnEnnemi = scene.tempsSurvie + dureeVague(scene.vague.numero);

  const pas = 48;
  const decalage = 10;
  const marge = 96 + decalage;
  const largeur = Math.ceil((Math.max(camera.width / camera.zoom, scene.vueInvite?.largeur || 0) / 2 + marge) / pas);
  const hauteur = Math.ceil((Math.max(camera.height / camera.zoom, scene.vueInvite?.hauteur || 0) / 2 + marge) / pas);
  // Conserve les directions de la vague si le boss interrompt le combat.
  if (!scene.vague.cotesRats) scene.vague.cotesRats = choisirCotesRats(hasard);
  const cotes = scene.vague.cotesRats;
  let places = [];
  const tireurs = [];
  const nombreTireurs = restants.filter(type => type.nom !== "Rapide").length;
  let rang = 0;

  function ajouterRangee(cotesActifs) {
    // Attribue chaque coin à un seul côté pour éviter les superpositions.
    const bordX = largeur + rang;
    const bordY = hauteur + rang;
    for (let x = -bordX; x <= bordX; x++) {
      if (cotesActifs.includes(0)) places.push({ x, y: -bordY, cote: 0 });
      if (cotesActifs.includes(2)) places.push({ x, y: bordY, cote: 2 });
    }
    for (let y = -bordY + 1; y < bordY; y++) {
      if (cotesActifs.includes(1)) places.push({ x: bordX, y, cote: 1 });
      if (cotesActifs.includes(3)) places.push({ x: -bordX, y, cote: 3 });
    }
    rang++;
  }

  // Réserve les positions des tanks et snipers sur les quatre côtés comme avant.
  while (rang < 6 || places.length < nombre) ajouterRangee([0, 1, 2, 3]);
  for (let i = 0; i < nombreTireurs; i++) tireurs.push(retirerAuHasard(places, hasard));

  // Garde les côtés choisis et ajoute de la place pour les grandes vagues.
  places = places.filter(place => cotes.includes(place.cote));
  while (places.length < nombre - nombreTireurs) ajouterRangee(cotes);
  for (let i = 0; i < nombre; i++) {
    const espece = retirerAuHasard(restants, hasard);
    const place = espece.nom === "Rapide" ? retirerAuHasard(places, hasard) : tireurs.pop();
    // Alterne les deux zones de jeu et pousse les apparitions hors de la seconde caméra si nécessaire.
    const autourDeDeux = deux && !deux.aTerre && (un.aTerre || i % 2 === 1);
    const centre = autourDeDeux ? deux : un;
    const autre = autourDeDeux ? un : deux;
    let x = centre.x + place.x * pas + Math.round((2 * hasard() - 1) * decalage);
    let y = centre.y + place.y * pas + Math.round((2 * hasard() - 1) * decalage);
    if (autre && !(autre.aTerre && autre.releve) &&
        Math.abs(x - autre.x) < largeur * pas && Math.abs(y - autre.y) < hauteur * pas) {
      if (place.cote % 2) x += autre.x - centre.x;
      else y += autre.y - centre.y;
    }
    creerEnnemi(scene, espece, x, y);
  }
}

function ajouterEnnemiEnfer(scene) {
  // Conserve les apparitions progressives autour du joueur en Enfer.
  if (scene.ennemis.length >= 180) return;
  let type = choisirEspece(tirerEnnemiEnfer(scene.tempsSurvie));
  // La horde garde cinq tireurs au début, puis un de plus toutes les vingt secondes jusqu’à vingt.
  const maximum = Math.min(20, 5 + Math.floor(scene.tempsSurvie / 20000));
  if (tireDeLoin(type) && scene.ennemis.filter(ennemi => tireDeLoin(ennemi.espece)).length >= maximum) {
    type = choisirEspece(typesEnnemis[1]);
  }
  for (let essai = 0; essai < 50; essai++) {
    const angle = Math.random() * 2 * Math.PI;
    const distance = 450 + Math.random() * 250;
    const x = scene.joueur.x + Math.cos(angle) * distance;
    const y = scene.joueur.y + Math.sin(angle) * distance;
    if (positionLibre(x, y, type.taille, scene.ennemis)) {
      creerEnnemi(scene, type, x, y);
      return;
    }
  }
}

function annoncerVague(scene, numero) {
  // Réserve la grande annonce dorée aux multiples de dix et aux boss majeurs.
  scene.children.getByName("annonce-vague")?.destroy();
  const palier = numero % 10 === 0 || numero % VAGUES_BOSS_MAJEUR === 0;
  if (!scene.cartes || carteDeVague(scene.vague) === scene.cartes.epoque) {
    sonVague(scene.sound.context, palier);
  }
  const largeur = scene.scale.width;
  const taille = palier ? Math.min(96, Math.floor(largeur / 6)) : Math.min(56, Math.floor(largeur / 9));
  const titre = scene.add.text(largeur / 2, scene.scale.height * 0.3, "VAGUE " + numero, {
    font: taille + 'px "Jersey 10", monospace',
    color: palier ? "#ffcd56" : "#fff6db", stroke: "#181335", strokeThickness: palier ? 6 : 4,
  });
  titre.setName("annonce-vague").setOrigin(0.5).setScrollFactor(0).setDepth(9);
  const echelle = Math.min(1, largeur * 0.85 / titre.width);
  titre.setScale(echelle);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    titre.setScale(echelle * 0.65);
    scene.tweens.add({ targets: titre, scale: echelle, duration: 260, ease: "Back.Out" });
  }
  scene.tweens.add({
    targets: titre, alpha: 0, delay: palier ? 1050 : 650, duration: 300,
    onComplete() {
      // Retire le texte une fois le fondu terminé.
      titre.destroy();
    },
  });
}

function afficherChronoVague(scene) {
  // Utilise le temps de jeu pour suspendre le décompte pendant les menus et les pauses.
  const vague = scene.vague;
  const chrono = scene.chronoVague;
  const alerte = scene.alerteVague;
  const reste = scene.prochainSpawnEnnemi - scene.tempsSurvie;
  if (vague.boss || vague.miniBoss || scene.boss || !Number.isFinite(reste)) {
    if (!chrono.hidden) chrono.hidden = true;
    if (!alerte.hidden) alerte.hidden = true;
    return;
  }

  // Arrondit les millisecondes pour éviter une seconde de trop à la première image.
  const secondes = Math.ceil(Math.round(reste) / 1000);
  if (!chrono.hidden && vague.secondesAffichees === secondes) return;
  vague.secondesAffichees = secondes;
  chrono.hidden = false;
  chrono.textContent = Math.floor(secondes / 60) + " : " + String(secondes % 60).padStart(2, "0");

  const prochaine = vague.numero + 1;
  let danger = "";
  if (secondes <= 10 && prochaine % 10 === 5) danger = "mini-boss";
  if (secondes <= 10 && (prochaine % 10 === 0 || prochaine % VAGUES_BOSS_MAJEUR === 0)) danger = "boss";
  chrono.className = danger;
  alerte.className = danger;

  // Si la carte se vide tôt, le délai peut passer directement de 15 à 3 secondes.
  if (danger && !vague.debutAlerte) vague.debutAlerte = secondes;
  alerte.hidden = !danger || vague.debutAlerte - secondes >= 2;
  if (!alerte.hidden) {
    alerte.textContent = "Il reste " + secondes + " secondes avant le " + danger;
  }
}

function avancerApparitions(scene, delta) {
  // En Enfer les renforts dépendent du temps. En Normal ils dépendent de la vague en cours.
  if (scene.boss) return;
  if (scene.enfer) {
    avancerEnfer(scene, delta);
  } else if (scene.tempsSurvie >= scene.prochainSpawnEnnemi) {
    if (scene.vague.restants.length) {
      // La démo du Colosse reprend sa première vague après le combat.
      faireEntrerVague(scene);
    } else {
      commencerVague(scene, scene.vague.numero + 1);
    }
  }
}
