const agrandissementElite = 1.35;
const espace = 2;
const chargeTank = 1100;
const rayonExplosion = 72;
const dureeVague = 22000; // En millisecondes de jeu, hors pause.

const typesEnnemis = [
  { nom: "Standard", danger: 10, image: "colosse", echelle: 2, dureeImage: 50, taille: 20, vitesse: 55, pvMax: 360, pvEnfer: 100, degats: 25, porteeTir: 540 },
  { nom: "Rapide", danger: 1, image: "rat", echelle: 1.5, dureeImage: 26, taille: 16, vitesse: 170, pvMax: 15, pvEnfer: 20, degats: 6 },
  { nom: "Tireur", danger: 5, image: "tireur", echelle: 1.5, dureeImage: 45, taille: 22, vitesse: 60, pvMax: 70, pvEnfer: 40, degats: 15, porteeTir: 600 },
];

const [colosse, rat, tireur] = typesEnnemis;
const rapide = { ...rat, allure: "rapide", degats: 5 };
const lent = { ...rat, allure: "lente", dureeImage: 55, degats: 4 };
const bestiaire = [
  { ...tireur, epoque: "moderne", porteeInfini: 800 },
  { ...tireur, epoque: "moderne", image: "drone", volant: true, attaque: "rafale", vitesse: 130, porteeTir: 560, charge: 650, degats: 5, couleur: 0xff6945 },
  { ...rapide, epoque: "moderne", image: "pigeon", volant: true, vitesse: 152 },
  { ...lent, epoque: "moderne", image: "fantassin", danger: 4, infini: { pvMax: 80, degats: 12 }, attaque: "couteau", taille: 22, dureeImage: 45, vitesse: 88 },
  { ...colosse, epoque: "moderne", image: "policier", vitesse: 72, taille: 26, porteeTir: 0, melee: { debut: 16, dureePose: 65 } },
  { ...colosse, epoque: "moderne", porteeInfini: 660 },
  { ...rapide, epoque: "industrie", degats: 6 },
  { ...lent, epoque: "industrie", image: "automate", danger: 4, infini: { pvMax: 90, degats: 8 }, vitesse: 82 },
  { ...rapide, epoque: "industrie", image: "araignee", pvMax: 42, danger: 2, vitesse: 160 },
  { ...rapide, epoque: "industrie", image: "vesper", pvMax: 38, danger: 2, volant: true, vitesse: 178 },
  { ...lent, epoque: "industrie", image: "mineur", danger: 3, infini: { pvMax: 45, degats: 12 }, tunnel: true, vitesse: 92, melee: { debut: 16, dureePose: 55 } },
  { ...rat, epoque: "moyen-age", image: "mimique", pvMax: 66, danger: 3, attaque: "bond", dureeRuee: 280, vitesse: 112, porteeTir: 135, charge: 500 },
  { ...tireur, epoque: "moyen-age", image: "spectre", porteeTir: 480, volant: true, attaque: "eventail", salve: 3, orbe: 0, couleur: 0x54ffdf, charge: 850, degats: 10 },
  { ...lent, epoque: "moyen-age", image: "gobelin", attaque: "couteau", vitesse: 118 },
  { ...colosse, epoque: "moyen-age", image: "chevalier", attaque: "taille", echelle: 1.75, vitesse: 83, porteeTir: 82, charge: 620, degats: 18 },
  { ...tireur, epoque: "moyen-age", image: "archer", porteeInfini: 640, attaque: "fleche", vitesse: 82, porteeTir: 510, charge: 800, salve: 1, couleur: 0xffda73 },
  { ...rat, epoque: "antiquite", image: "scarabee", pvMax: 50, danger: 2, attaque: "sprint", vitesse: 145 },
  { ...tireur, epoque: "antiquite", image: "anubis", danger: 7, attaque: "couronne", salve: 8, orbe: 1, couleur: 0xffc33e, charge: 1100, porteeTir: 320, degats: 12 },
  { ...lent, epoque: "antiquite", image: "momie", vitesse: 58 },
  { ...rapide, epoque: "antiquite", image: "scorpion", pvMax: 44, danger: 2, vitesse: 146 },
  { ...lent, epoque: "antiquite", image: "cobra", pvMax: 48, danger: 2, vitesse: 101 },
  { ...rat, epoque: "prehistoire", image: "smilodon", pvMax: 76, danger: 3, attaque: "charge", dureeRuee: 280, vitesse: 140, porteeTir: 190, charge: 600 },
  { ...colosse, epoque: "prehistoire", image: "mammouth", danger: 11, attaque: "seisme", porteeTir: 280, rayonSeisme: 110, charge: 950, vol: 600 },
  { ...lent, epoque: "prehistoire", image: "dodo", vitesse: 88 },
  { ...tireur, epoque: "prehistoire", image: "lanceur", attaque: "pierre", vitesse: 92, porteeTir: 480, charge: 900, salve: 1, couleur: 0xffc882 },
  { ...lent, epoque: "prehistoire", image: "cromagnon", pvMax: 55, danger: 2, vitesse: 125, melee: { debut: 16, dureePose: 50 } },
  { ...rat, epoque: "jurassique", image: "raptor", pvMax: 65, danger: 3, attaque: "flanc", vitesse: 190 },
  { ...tireur, epoque: "jurassique", image: "dilopho", attaque: "eventail", salve: 5, orbe: 2, couleur: 0xd5ff47, charge: 1000, porteeTir: 370, degats: 9 },
  { ...colosse, epoque: "jurassique", image: "triceratops", attaque: "charge", taille: 30, vitesse: 72, porteeTir: 280, charge: 900, dureeRuee: 420, melee: { debut: 32, dureePose: 60 } },
  { ...rapide, epoque: "jurassique", image: "ptero", pvMax: 40, danger: 2, volant: true, vitesse: 168 },
  { ...rapide, epoque: "jurassique", image: "compso", vitesse: 198 },
];

const epoquesVagues = [...new Set(bestiaire.map(type => type.epoque))];

function choisirEspece(role, hasard = Math.random()) {
  // En Enfer, toutes les époques peuvent fournir le rôle tiré.
  const candidats = bestiaire.filter(type => type.nom === role.nom);
  return candidats[Math.floor(hasard * candidats.length)];
}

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

function dangerVague(numero) {
  // Accélère la progression après les vagues 5 et 15 sans changer les points déjà gagnés.
  if (numero <= 5) return 30 + 5 * (numero - 1);
  if (numero <= 15) return 50 + 10 * (numero - 5);
  return 150 + 15 * (numero - 15);
}

function epoqueVague(numero, mondes, hasard) {
  // Mémorise chaque tranche de dix vagues, même si le terminal saute des tranches.
  const tranche = Math.floor((numero - 1) / 10);
  while (mondes.length <= tranche) {
    const precedente = mondes.at(-1);
    const choix = epoquesVagues.filter(epoque => epoque !== precedente);
    mondes.push(choix[Math.floor(hasard() * choix.length)]);
  }
  return mondes[tranche];
}

const ordreBoss = ["colosse", "foreuse", "mammouth", "stanley", "chevalier"];

function bossDeVague(numero) {
  // Le numéro suffit pour retrouver le bon combat, même après un saut de vague.
  if (numero % 5 !== 0) return null;
  return ordreBoss[(numero / 5 - 1) % ordreBoss.length];
}

function duelDeBoss(nom) {
  // Ces deux boss affrontent le joueur sans les survivants de la vague précédente.
  return nom === "mammouth" || nom === "chevalier";
}

function creerVague(numero, hasard = Math.random, mondes = []) {
  // Les combats de boss et de mini-boss remplacent la vague ordinaire.
  const epoque = epoqueVague(numero, mondes, hasard);
  const adversaire = bossDeVague(numero);
  if (adversaire) {
    const boss = duelDeBoss(adversaire);
    return { numero, epoque, adversaire, boss, miniBoss: !boss, danger: 0, total: 1, restants: [] };
  }
  const especes = bestiaire.filter(type => type.epoque === epoque);
  const danger = dangerVague(numero);
  const restants = [];
  let budget = danger;

  function ajouterGroupe(role, points) {
    // Choisit uniquement des espèces dont le coût tient dans les points disponibles.
    let candidats = especes.filter(type => type.nom === role);
    let fragiles = 0;
    while (points > 0) {
      candidats = candidats.filter(type => type.danger <= points);
      if (!candidats.length) break;
      // Réserve les derniers points au petit ennemi si aucun autre coût ne tient.
      let choix = candidats;
      if (fragiles >= Math.ceil(restants.length / 3) && points >= 2) {
        const solides = candidats.filter(type => type.danger > 1);
        if (solides.length) choix = solides;
      }
      const type = choix[Math.floor(hasard() * choix.length)];
      if (type.danger === 1) fragiles++;
      restants.push(type);
      points -= type.danger;
      budget -= type.danger;
    }
  }

  // Les tanks consomment une partie des points forts, les tireurs prennent le reste.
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
  const elites = 1 + Math.floor(hasard() * maximum);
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
  scene.vague = creerVague(numero, Math.random, scene.mondes);
  scene.indicateurVague.textContent = "Vague " + numero;
  if (!scene.bossDemo || numero > 1) annoncerVague(scene, numero);
  if (scene.vague.boss || scene.vague.miniBoss) {
    demarrerBoss(scene);
    return;
  }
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
  const joueur = scene.joueur;
  const restants = scene.vague.restants;
  const nombre = restants.length;
  // Le délai reste une limite si des ennemis de cette vague survivent.
  scene.prochainSpawnEnnemi = scene.tempsSurvie + dureeVague;

  const pas = 48;
  const decalage = 10;
  const marge = 96 + decalage;
  const largeur = Math.ceil((camera.width / camera.zoom / 2 + marge) / pas);
  const hauteur = Math.ceil((camera.height / camera.zoom / 2 + marge) / pas);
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
    const x = joueur.x + place.x * pas + Math.round((2 * hasard() - 1) * decalage);
    const y = joueur.y + place.y * pas + Math.round((2 * hasard() - 1) * decalage);
    creerEnnemi(scene, espece, x, y);
  }
}

function creerElite(type) {
  // Agrandit le sprite plus que sa zone de collision pour laisser de la place à l’esquive.
  return {
    ...type, elite: true, echelle: type.echelle * agrandissementElite,
    taille: Math.round(type.taille * 1.2), vitesse: Math.round(type.vitesse * 1.1),
  };
}

function statsElite(type, numero) {
  // Chaque rôle part avec une réserve de vie suffisante, même pour un rat à 15 PV.
  const base = type.infini || type;
  const vaguesFinies = numero - 1;
  let pvMax = 180 + 22 * vaguesFinies;
  if (type.nom === "Tireur") pvMax = 270 + 30 * vaguesFinies;
  if (type.nom === "Standard") pvMax = 600 + 50 * vaguesFinies;
  const degats = Math.max(10, base.degats + 5);
  return { pvMax, degats: degats + Math.floor(degats * vaguesFinies / 50) };
}

function statsInfini(type, numero) {
  // Les statistiques restent identiques du premier au dernier ennemi de la vague.
  if (type.elite) return statsElite(type, numero);
  const base = type.infini || type;
  const vaguesFinies = numero - 1;
  const gainPv = type.nom === "Standard" ? 8 : 6;
  // Après le premier monde, les ennemis suivent la montée en puissance des armes.
  const bonusPv = gainPv * vaguesFinies + 4 * Math.max(0, numero - 10);
  const bonusDegats = 1.5 * vaguesFinies;
  return {
    pvMax: Math.round(base.pvMax * (100 + bonusPv) / 100),
    degats: Math.round(base.degats * (100 + bonusDegats) / 100),
  };
}

function ajouterEnnemiEnfer(scene) {
  // Conserve les apparitions progressives autour du joueur en Enfer.
  if (scene.ennemis.length >= 180) return;
  const type = choisirEspece(tirerEnnemiEnfer(scene.tempsSurvie));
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

function creerEnnemi(scene, type, x, y) {
  // Crée une espèce précise sans dépendre du tirage ni du numéro de vague.
  // Le dessin peut déborder sans agrandir la zone de collision.
  const ennemi = creerEnnemiLeger(x, y, type.taille);
  if (!scene.vague || scene.vague.total < seuilHorde) {
    ennemi.actifLeger = false;
    ennemi.sprite = scene.add.sprite(x, y, type.image, 0).setScale(type.echelle);
  }
  ennemi.dureeImage = type.dureeImage;
  ennemi.decalage = scene.ennemis.length % 16;
  ennemi.pose = ennemi.decalage;
  ennemi.hauteur = 0;
  ennemi.numeroVague = scene.vague?.numero;
  ennemi.typeNom = type.nom;
  ennemi.vitesse = type.vitesse;
  if (scene.enfer) {
    ennemi.pvMax = type.pvEnfer + (type.allure ? 0 : bonusPvEnfer(scene.tempsEnfer));
    ennemi.degats = type.degats;
  } else {
    const stats = scene.vague ? statsInfini(type, scene.vague.numero) : type;
    ennemi.pvMax = stats.pvMax;
    ennemi.degats = stats.degats;
  }
  ennemi.pv = ennemi.pvMax;
  ennemi.porteeTir = type.porteeTir || 0;
  if (scene.vague && type.porteeInfini) ennemi.porteeTir = type.porteeInfini;
  ennemi.viseeRestante = 0;
  ennemi.prochainTir = 0;
  ennemi.espece = type;
  scene.ennemis.push(ennemi);
  return ennemi;
}

function progressionSaut(ennemi) {
  // Le mammouth se tasse pendant la préparation, puis passe les 600 dernières millisecondes en l’air.
  const vol = ennemi.espece?.vol;
  if (!vol || ennemi.viseeRestante <= 0 || ennemi.viseeRestante >= vol) return 0;
  return 1 - ennemi.viseeRestante / vol;
}

function poseEnnemi(ennemi, distance, delta) {
  // Les ailes battent même sur place. Les pieds avancent au rythme du terrain.
  const type = ennemi.espece;
  if (ennemi.galerie) {
    const duree = ennemi.galerie.duree;
    if (duree < 320) return 32 + Math.floor(duree / 40);
    if (duree < 1140) return 48 + Math.floor((duree - 320) / 45) % 8;
    return 40 + Math.floor((duree - 1140) / 40);
  }
  if (ennemi.tempsMelee > 0) {
    return type.melee.debut + Math.floor(ennemi.tempsMelee / type.melee.dureePose);
  }
  if (type?.volant) {
    ennemi.pose = (ennemi.pose + delta / 42) % 16;
  } else if (distance > 0 && ennemi.vitesse > 0) {
    const pas = Math.min(ennemi.vitesse * ennemi.dureeImage / 1000, 3.2);
    ennemi.pose = (ennemi.pose + distance / pas) % 16;
  }
  if (type?.charge && ennemi.viseeRestante > 0) {
    const saut = progressionSaut(ennemi);
    if (saut > 0) return 24 + Math.min(7, Math.floor(8 * saut));
    const preparation = type.charge - (type.vol || 0);
    const progression = (type.charge - ennemi.viseeRestante) / preparation;
    return 16 + Math.min(7, Math.floor(8 * progression));
  }
  if (ennemi.ruee > 0) return 32 - Math.ceil(8 * ennemi.ruee / type.dureeRuee);
  if (ennemi.animationTir > 0) return 32 - Math.ceil(ennemi.animationTir / 30);
  return Math.floor(ennemi.pose);
}

function animerEnnemis(ennemis, joueur, delta = 0) {
  // Sépare la hauteur du dessin de la position au sol utilisée par les collisions.
  for (const ennemi of ennemis) {
    const sprite = ennemi.sprite;
    if (!sprite || ennemi.estBoss) continue;
    // Phaser saute les dessins masqués. Le joueur peut s’approcher d’un ennemi figé : la visibilité change avant le test du gel.
    const cache = horsChamp(ennemi, joueur.scene?.cameras?.main);
    sprite.visible = !cache;
    if (joueur.scene?.tempsFige || ennemi.gelFin > joueur.scene?.tempsSurvie) continue;
    if (cache) {
      sprite.setPosition(ennemi.x, ennemi.y);
      continue;
    }
    const pasX = ennemi.x - sprite.x;
    const pasY = ennemi.y - (sprite.y + (ennemi.hauteur || 0));
    let image = poseEnnemi(ennemi, Math.hypot(pasX, pasY), delta);
    const dx = joueur.x - ennemi.x;
    const dy = joueur.y - ennemi.y;
    if (ennemi.galerie || ennemi.tempsMelee > 0 || ennemi.viseeRestante > 0 || ennemi.ruee > 0 || ennemi.animationTir > 0) {
      sprite.flipX = ennemi.cibleX < ennemi.x;
    } else {
      sprite.flipX = Math.abs(pasX) > 0.01 && !ennemi.reculRestant ? pasX < 0 : dx < 0;
    }
    if (sprite.texture.key === "rat" && Math.abs(dy) > Math.abs(dx)) {
      // La première ligne montre le profil, la deuxième la face et la troisième le dos.
      image += dy > 0 ? 16 : 32;
      sprite.flipX = false;
    }
    const saut = progressionSaut(ennemi);
    // Changer la profondeur force Phaser à trier toute la scène.
    const profondeur = saut > 0 ? 2 : 0;
    if (ennemi.espece?.vol && sprite.depth !== profondeur) sprite.setDepth(profondeur);
    ennemi.hauteur = 4 * 88 * saut * (1 - saut);
    if (ennemi.ruee > 0 && ennemi.espece.attaque === "bond") {
      ennemi.hauteur = 28 * Math.sin(Math.PI * ennemi.ruee / ennemi.espece.dureeRuee);
    }
    if (ennemi.espece?.attaque === "couteau") {
      // Le bras se replie à l’approche et se détend au contact, sans avancer le rectangle.
      const ecart = Math.max(Math.abs(dx) - ecartMinimum(joueur, ennemi, "x"),
        Math.abs(dy) - ecartMinimum(joueur, ennemi, "y"));
      if (ennemi.frappe > 0) {
        image = 32 - Math.ceil(ennemi.frappe / 35);
      } else if (ecart < 32) {
        image = ecart < 4 ? 24 : 16 + Math.floor((32 - ecart) / 4);
      }
      sprite.angle = (ennemi.frappe > 0 || ecart < 32) ? Math.atan2(dy, Math.abs(dx)) * 180 / Math.PI * (sprite.flipX ? -1 : 1) : 0;
    } else if (ennemi.frappe > 0) {
      const elan = Math.sin(Math.PI * ennemi.frappe / 210);
      sprite.angle = (sprite.flipX ? -1 : 1) * 18 * elan;
      ennemi.hauteur += 7 * elan;
    } else {
      sprite.angle = 0;
    }
    let soulevement = 0;
    if (ennemi.choc) {
      // Le dessin bascule et rebondit pendant le recul. Le carré au sol reste sur sa trajectoire.
      const t = (joueur.scene.tempsSurvie - ennemi.choc.debut) / 170;
      if (t < 1) {
        const force = ennemi.choc.lourd ? 1.35 : 1;
        const bascule = Math.sin(t * Math.PI * 2) * (1 - t) ** 2;
        sprite.angle += 38 * Math.cos(ennemi.choc.angle) * bascule * force;
        soulevement = Math.round(14 * force * Math.sin(t * Math.PI) * (1 - t));
      } else {
        ennemi.choc = null;
      }
    }
    sprite.setPosition(ennemi.x, ennemi.y - ennemi.hauteur - soulevement);
    if (sprite.frame.name !== image) sprite.setFrame(image);
  }
}

function blesserDansRayon(scene, centre, rayon, degats) {
  // En partant de la fin, on peut retirer une cible éliminée sans sauter la suivante.
  for (let i = scene.ennemis.length - 1; i >= 0; i--) {
    const cible = scene.ennemis[i];
    const distance = Math.hypot(cible.x - centre.x, cible.y - centre.y);
    if (distance <= rayon) blesserEnnemi(cible, degats, scene);
  }
}

function multiplicateurJoueur(scene) {
  // Ces bonus dépendent du joueur et s’appliquent quelle que soit la cible.
  let multiplicateur = scene.rage ? 2 : 1;
  if (scene.competences?.Adrénaline && scene.joueur.pv <= scene.joueur.pvMax * 0.3) multiplicateur *= 2;
  return multiplicateur;
}

function blesserEnnemi(ennemi, degats, scene, corpsACorps = false, impact) {
  // Seul le coup qui élimine un ennemi encore en jeu dépose un cristal.
  const index = scene.ennemis.indexOf(ennemi);
  if (index === -1 || ennemi.sousTerre) return false;
  if (ennemi.estBoss && ennemi.etat === "enrage") return false;
  if (ennemi.stanley && !stanleyVulnerable(ennemi, corpsACorps)) {
    ricocherSurStanley(scene, ennemi);
    return false;
  }
  const bonus = scene.competences;
  degats *= multiplicateurJoueur(scene);
  if (bonus?.Chasseur && ennemi.typeNom === "Tireur") degats *= 2;
  if (degats > 0) {
    if (scene.flashs && ennemi.sprite?.visible) eclairerEnnemi(scene, ennemi.sprite);
    if (impact && scene.impacts) {
      const frappe = impact.direct && marquerFrappe(scene, ennemi, impact);
      noterImpact(scene, impact.tir || ennemi, impact.angle, impact.id, undefined, frappe);
    }
  }
  ennemi.pv = Math.max(0, ennemi.pv - degats);
  // Même un coup énorme ne saute pas la seconde phase du colonnel.
  if (ennemi.stanley && !ennemi.phase2) ennemi.pv = Math.max(ennemi.pvMax / 2, ennemi.pv);
  if (scene.nombresDegats) afficherDegats(scene, ennemi, degats);
  if (ennemi.estBoss) {
    // Le boss ignore Exécution, les cristaux et le recul : sa défaite a sa propre séquence.
    if (ennemi.pv > 0) {
      encaisserCoupBoss(scene, ennemi, degats);
      return false;
    }
    scene.grilleHorde?.oublier(ennemi);
    scene.ennemis.splice(index, 1);
    scene.totalEliminations++;
    demarrerDefaiteBoss(scene, ennemi);
    return true;
  }
  if (ennemi.espece?.elite) {
    // Une élite survit aux quatre premiers impacts, même avec Exécution.
    if (degats <= 0) return false;
    ennemi.coupsRecus = (ennemi.coupsRecus || 0) + 1;
    if (ennemi.coupsRecus < 5) {
      ennemi.pv = Math.max(1, ennemi.pv);
      return false;
    }
  }
  if (bonus?.Exécution && ennemi.pv <= ennemi.pvMax * 0.1) ennemi.pv = 0;
  if (ennemi.pv > 0) return false;

  if (ennemi.galerie) effacerGalerie(ennemi);
  scene.grilleHorde?.oublier(ennemi);
  scene.ennemis.splice(index, 1);
  scene.totalEliminations++;
  // Les survivants des vagues précédentes ne retardent pas la suivante.
  if (scene.vague && !scene.boss && ennemi.numeroVague === scene.vague.numero &&
      !scene.ennemis.some(e => e.numeroVague === scene.vague.numero)) {
    scene.prochainSpawnEnnemi = scene.tempsSurvie;
  }
  if (scene.competences?.Vampire) {
    scene.eliminations++;
    if (scene.eliminations === 5) {
      scene.eliminations = 0;
      const joueur = scene.joueur;
      joueur.pv = Math.min(joueur.pvMax, joueur.pv + 3);
      dessinerBarreVie(scene.barreVie, joueur.pv, joueur.pvMax);
    }
  }
  // Les ennemis lourds laissent un cristal jaune.
  deposerCristal(scene, ennemi.x, ennemi.y, ennemi.typeNom === "Standard", ennemi.espece?.elite, ennemi.espece?.danger);
  if (ennemi.sprite) {
    const sprite = ennemi.sprite;
    sprite.angle = 0;
    sprite.visible = true;
    sprite.once("animationcomplete", () => {
      // La cible a déjà quitté le combat, seul son dessin attend la dernière pose.
      ennemi.destroy();
    });
    sprite.play("mort-" + ennemi.espece.image);
  } else {
    ennemi.destroy?.();
  }
  return true;
}

function ecartMinimum(a, b, axe) {
  // Utilise la hauteur pour les contacts verticaux et la largeur pour les autres.
  if (axe === "y") return (a.displayHeight + b.displayHeight) / 2 + espace;
  return (a.displayWidth + b.displayWidth) / 2 + espace;
}

function deplacerCarre(carre, dx, dy, personnages, pousse = false) {
  // Avance par petits pas pour que même un dash en diagonale rencontre les obstacles.
  let etapes = 1;
  if (dx !== 0 && dy !== 0) {
    etapes = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 8);
  }
  for (let i = 0; i < etapes; i++) {
    deplacerSurAxe(carre, "x", "y", dx / etapes, personnages, pousse);
    deplacerSurAxe(carre, "y", "x", dy / etapes, personnages, pousse);
  }
}

function deplacerSurAxe(carre, axe, autreAxe, pas, personnages, pousse) {
  // Sur un seul axe, arrête un ennemi au contact ou dégage la place pour le joueur.
  if (pas === 0) return;
  const sens = Math.sign(pas);
  const horizontal = axe === "x";
  // Cette boucle est la plus parcourue du jeu. Lire .x ou .y y est plus rapide que [axe].
  const origine = horizontal ? carre.x : carre.y;
  const lateral = horizontal ? carre.y : carre.x;
  let position = origine + pas;
  const largeur = horizontal ? carre.displayWidth : carre.displayHeight;
  const hauteur = horizontal ? carre.displayHeight : carre.displayWidth;
  const voisins = personnages.voisins ? personnages.voisins(carre, axe, pas, pousse) : personnages;
  for (const voisin of voisins) {
    // Élimine les voisins derrière ou trop loin avant les tests de saut.
    const place = horizontal ? voisin.x : voisin.y;
    const devant = (place - origine) * sens;
    if (devant <= 0 || voisin.sousTerre) continue;
    const largeurVoisin = horizontal ? voisin.displayWidth : voisin.displayHeight;
    const ecart = (largeur + largeurVoisin) / 2 + espace;
    const placeLibre = devant - ecart;
    if (Math.abs(pas) <= placeLibre + 0.000001) continue;
    const hauteurVoisin = horizontal ? voisin.displayHeight : voisin.displayWidth;
    const cote = horizontal ? voisin.y : voisin.x;
    if (Math.abs(lateral - cote) >= (hauteur + hauteurVoisin) / 2 + espace - 0.000001) continue;
    if ((voisin.estBoss && !voisin.solide) || progressionSaut(voisin) > 0) continue;
    if (pousse && !voisin.estBoss) {
      // Si un autre ennemi est devant, il avance à son tour juste assez pour libérer la place.
      const manque = Math.abs(pas) - placeLibre;
      deplacerSurAxe(voisin, axe, autreAxe, sens * manque, personnages, true);
    } else if (sens > 0) {
      position = Math.min(position, place - ecart);
    } else {
      position = Math.max(position, place + ecart);
    }
  }
  if (horizontal) carre.x = position;
  else carre.y = position;
  personnages.placer?.(carre);
}

function ajouterProjectileEnnemi(scene, ennemi, tir) {
  // Distingue les pierres du lanceur des autres projectiles d’élite.
  if (ennemi.espece?.attaque === "pierre") {
    tir.setScale(ennemi.espece.elite ? 3 : 1.5);
  } else if (ennemi.espece?.elite) {
    tir.setScale(tir.scaleX * agrandissementElite);
  }
  scene.projectiles.push(tir);
}

function tirerProjectile(scene, ennemi) {
  // Garde la position annoncée pour que le joueur puisse esquiver.
  const dx = ennemi.cibleX - ennemi.x;
  const dy = ennemi.cibleY - ennemi.y;
  const distance = Math.hypot(dx, dy);
  if (distance === 0) return;

  let projectile;
  if (ennemi.typeNom === "Standard") {
    projectile = scene.add.image(ennemi.x, ennemi.y, "missile").setDepth(3);
    projectile.missile = true;
    projectile.cibleX = ennemi.cibleX;
    projectile.cibleY = ennemi.cibleY;
    projectile.vitesse = 240;
  } else {
    const rafale = ennemi.espece?.attaque === "rafale";
    const image = rafale ? "balleRapide" : "balleSniper";
    projectile = scene.add.image(ennemi.x, ennemi.y, image).setScale(rafale ? 2 : 1.2).setDepth(3);
    const vitesse = rafale ? 360 : 273;
    projectile.vx = (dx / distance) * vitesse;
    projectile.vy = (dy / distance) * vitesse;
  }
  projectile.setRotation(Math.atan2(dy, dx));
  projectile.degats = ennemi.degats || 12;
  projectile.distanceParcourue = 0;
  ajouterProjectileEnnemi(scene, ennemi, projectile);
}

function montrerImpact(dessin, x, y) {
  // La zone annoncée reste visible jusqu’à l’explosion.
  dessin.fillStyle(0xff8a18, 0.13);
  dessin.fillCircle(x, y, rayonExplosion);
  dessin.lineStyle(2, 0xffb52e, 0.9);
  dessin.strokeCircle(x, y, rayonExplosion);
}

function exploserMissile(scene, tir, rayon = rayonExplosion) {
  // L’animation couvre le diamètre du cercle annoncé, sans répéter les dégâts.
  scene.sonCombat?.("roquette");
  const explosion = scene.add.sprite(tir.x, tir.y, "explosion-tank", 0);
  explosion.setDepth(3).setScale(2 * rayon / explosion.width);
  explosion.once("animationcomplete", () => {
    // Libère le dessin dès que la fumée disparaît.
    explosion.destroy();
  });
  explosion.play("explosion-tank");
}

function avancerMissile(scene, tir, delta) {
  // Accélère après le départ sans dépasser le point annoncé, même sur une image lente.
  const dx = tir.cibleX - tir.x;
  const dy = tir.cibleY - tir.y;
  const distance = Math.hypot(dx, dy);
  tir.vitesse = Math.min(780, tir.vitesse + 1800 * delta / 1000);
  const pas = tir.vitesse * delta / 1000;
  if (pas >= distance) {
    tir.setPosition(tir.cibleX, tir.cibleY);
    exploserMissile(scene, tir);
    return true;
  }
  tir.x += pas * dx / distance;
  tir.y += pas * dy / distance;
  const dessin = scene.telegraphes;
  montrerImpact(dessin, tir.cibleX, tir.cibleY);
  const longueur = tir.vitesse / 16;
  dessin.lineStyle(5, 0xff9023, 0.75);
  dessin.lineBetween(tir.x, tir.y, tir.x - longueur * dx / distance, tir.y - longueur * dy / distance);
  return false;
}

function dessinerVisee(dessin, ennemi, tank) {
  // La ligne pointe vers la position mémorisée, même si le joueur s’est déplacé depuis.
  if (!dessin) return;
  const { cibleX, cibleY } = ennemi;
  dessin.lineStyle(2, tank ? 0xffb52e : 0xff5555, 0.8);
  dessin.lineBetween(ennemi.x, ennemi.y, cibleX, cibleY);
  if (!tank) {
    dessin.strokeCircle(cibleX, cibleY, 10);
    return;
  }
  const charge = 1 - Math.max(0, ennemi.viseeRestante) / chargeTank;
  montrerImpact(dessin, cibleX, cibleY);
  dessin.fillStyle(0xffb52e, 0.25 + 0.55 * charge);
  dessin.fillCircle(ennemi.x, ennemi.y, 5 + 16 * charge);
  dessin.strokeCircle(cibleX, cibleY, rayonExplosion * charge);
}

function viserJoueur(scene, ennemi, joueur, distance, delta, temps = 0) {
  // Vrai signifie que le tireur reste sur place. Une visée commencée finit même si la cible sort de portée.
  const tank = ennemi.typeNom === "Standard";
  if (ennemi.viseeRestante > 0) {
    ennemi.viseeRestante -= delta;
    dessinerVisee(scene.telegraphes, ennemi, tank);
    if (ennemi.viseeRestante <= 0) tirerProjectile(scene, ennemi);
    return true;
  }
  if (distance > ennemi.porteeTir) return false;
  if (temps >= ennemi.prochainTir) {
    ennemi.viseeRestante = tank ? chargeTank : 700;
    ennemi.cibleX = joueur.x;
    ennemi.cibleY = joueur.y;
    ennemi.prochainTir = temps + (tank ? 4200 : 2800);
  }
  return true;
}

function angleSalve(ennemi, index) {
  // Le dessin et les projectiles partagent le même angle pour chaque trajectoire.
  const type = ennemi.espece;
  const direction = Math.atan2(ennemi.cibleY - ennemi.y, ennemi.cibleX - ennemi.x);
  if (type.attaque === "couronne") return direction + index * Math.PI * 2 / type.salve;
  return direction + (index - (type.salve - 1) / 2) * 0.26;
}

function dessinerSalve(dessin, ennemi) {
  // Prolonge chaque trait jusqu’à la portée réelle du projectile.
  const portee = ennemi.porteeTir + 145;
  for (let i = 0; i < ennemi.espece.salve; i++) {
    const angle = angleSalve(ennemi, i);
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    dessin.lineBetween(ennemi.x + 22 * dx, ennemi.y + 22 * dy,
      ennemi.x + portee * dx, ennemi.y + portee * dy);
  }
}

function lancerSalve(scene, ennemi) {
  // Lance les projectiles dans les directions annoncées.
  const type = ennemi.espece;
  for (let i = 0; i < type.salve; i++) {
    const angle = angleSalve(ennemi, i);
    let tir;
    let vitesse = 205;
    if (type.attaque === "fleche") {
      tir = scene.add.image(ennemi.x, ennemi.y, "fleche-archer").setDepth(3);
      tir.setRotation(angle);
      vitesse = 310;
    } else if (type.attaque === "pierre") {
      tir = scene.add.image(ennemi.x, ennemi.y, "caillou").setDepth(3);
      vitesse = 230;
    } else {
      tir = scene.add.image(ennemi.x, ennemi.y, "orbe", type.orbe).setDepth(3);
    }
    tir.vx = vitesse * Math.cos(angle);
    tir.vy = vitesse * Math.sin(angle);
    tir.degats = ennemi.degats;
    tir.distanceParcourue = 0;
    if (type.attaque === "fleche" || type.attaque === "pierre") {
      // Compte la distance jusqu’aux mains dans la portée et ne dépasse pas une cible proche.
      const distance = Math.hypot(ennemi.cibleX - ennemi.x, ennemi.cibleY - ennemi.y);
      const depart = Math.min(distance, type.attaque === "fleche" ? 34 : 29);
      tir.x += depart * Math.cos(angle);
      tir.y += depart * Math.sin(angle);
      tir.distanceParcourue = depart;
    }
    tir.portee = ennemi.porteeTir + 145;
    ajouterProjectileEnnemi(scene, ennemi, tir);
  }
}

function impactMammouth(scene, ennemi) {
  // Les éclats de terre atteignent le bord du cercle annoncé à la réception.
  const impact = scene.add.sprite(ennemi.x, ennemi.y, "impact-mammouth", 0);
  impact.setDepth(3).setScale(2 * ennemi.espece.rayonSeisme / impact.width);
  impact.once("animationcomplete", () => {
    // Libère le dessin après le dernier éclat.
    impact.destroy();
  });
  impact.play("impact-mammouth");
}

function avancerRafale(scene, ennemi, delta) {
  // Les cinq tirs suivent la ligne annoncée, même si le joueur s’est écarté.
  ennemi.delaiBalle -= delta;
  while (ennemi.ballesRestantes > 0 && ennemi.delaiBalle <= 0) {
    tirerProjectile(scene, ennemi);
    ennemi.animationTir = 240;
    ennemi.ballesRestantes--;
    ennemi.delaiBalle += 125;
  }
}

function animerCoup(scene, ennemi, x, y, nom) {
  // Oriente l’effet vers la cible et laisse Phaser le retirer après les huit poses.
  const coup = scene.add.sprite(x, y, nom, 0);
  coup.setDepth(3).setScale(1.5);
  coup.setRotation(Math.atan2(y - ennemi.y, x - ennemi.x));
  coup.once("animationcomplete", () => {
    // Libère le dessin à la fin du coup.
    coup.destroy();
  });
  coup.play(nom);
}

function preparerAttaque(scene, ennemi, joueur, distance, delta, temps, personnages = scene.ennemis) {
  // Durant la préparation, la cible reste fixe. Après une esquive, le monstre continue tout droit.
  const type = ennemi.espece;
  const seisme = type.attaque === "seisme";
  const chevalier = type.attaque === "taille";
  const rafale = type.attaque === "rafale";
  if (ennemi.ballesRestantes > 0) {
    avancerRafale(scene, ennemi, delta);
    return true;
  }
  if (ennemi.viseeRestante <= 0) {
    if (distance > ennemi.porteeTir || (type.melee && distance < 85)) return false;
    if (temps < ennemi.prochainTir) return rafale || Boolean(type.salve);
    ennemi.cibleX = joueur.x;
    ennemi.cibleY = joueur.y;
    ennemi.viseeRestante = type.charge;
    ennemi.prochainTir = temps + (type.salve || seisme || rafale ? 3600 : 2400);
  }
  const volRestant = seisme ? Math.min(type.vol, ennemi.viseeRestante) : 0;
  const reste = delta - ennemi.viseeRestante;
  ennemi.viseeRestante = Math.max(0, -reste);
  const progression = 1 - ennemi.viseeRestante / type.charge;
  const dessin = scene.telegraphes;
  const charge = type.attaque === "charge" || type.attaque === "bond";
  dessin.lineStyle(2, type.couleur || 0xffb52e, 0.85);
  if (type.salve) {
    dessinerSalve(dessin, ennemi);
  } else if (seisme) {
    // Avance de la fraction de vol écoulée, même si une image traverse le décollage ou la réception.
    const saut = progressionSaut(ennemi);
    if (ennemi.viseeRestante < type.vol) {
      const fraction = 1 - ennemi.viseeRestante / volRestant;
      ennemi.x += (ennemi.cibleX - ennemi.x) * fraction;
      ennemi.y += (ennemi.cibleY - ennemi.y) * fraction;
    }
    dessin.fillStyle(0x291937, 0.45);
    dessin.fillEllipse(ennemi.x, ennemi.y + 24, 76 - 32 * Math.sin(saut * Math.PI), 16);
    dessin.fillStyle(0xff7624, 0.16);
    dessin.fillCircle(ennemi.cibleX, ennemi.cibleY, type.rayonSeisme);
    dessin.strokeCircle(ennemi.cibleX, ennemi.cibleY, type.rayonSeisme);
    dessin.strokeCircle(ennemi.cibleX, ennemi.cibleY, progression * type.rayonSeisme);
  } else if (charge) {
    // Remplit un couloir large pour annoncer la trajectoire, sans trait ni cercle de cible.
    const dx = ennemi.cibleX - ennemi.x;
    const dy = ennemi.cibleY - ennemi.y;
    const longueur = Math.max(1, Math.hypot(dx, dy));
    const demiLargeur = Math.max(54, ennemi.displayWidth * 0.9);
    const decalageX = (-dy / longueur) * demiLargeur;
    const decalageY = (dx / longueur) * demiLargeur;
    dessin.fillStyle(0xff5726, 0.28 + progression * 0.12);
    dessin.fillPoints([
      { x: ennemi.x + decalageX, y: ennemi.y + decalageY },
      { x: ennemi.cibleX + decalageX, y: ennemi.cibleY + decalageY },
      { x: ennemi.cibleX - decalageX, y: ennemi.cibleY - decalageY },
      { x: ennemi.x - decalageX, y: ennemi.y - decalageY },
    ], true);
  } else if (!chevalier) {
    dessin.lineBetween(ennemi.x, ennemi.y, ennemi.cibleX, ennemi.cibleY);
    dessin.strokeCircle(ennemi.cibleX, ennemi.cibleY, 18 - 12 * progression);
  }
  if (ennemi.viseeRestante > 0) return true;
  if (rafale) {
    ennemi.ballesRestantes = 5;
    ennemi.delaiBalle = 0;
    avancerRafale(scene, ennemi, reste);
  } else if (type.salve) {
    lancerSalve(scene, ennemi);
    ennemi.animationTir = 240;
  } else if (chevalier) {
    ennemi.animationTir = 240;
    animerCoup(scene, ennemi, ennemi.cibleX, ennemi.cibleY, "coup-chevalier");
    const ecart = Math.hypot(joueur.x - ennemi.cibleX, joueur.y - ennemi.cibleY);
    if (ecart <= 42 && temps >= joueur.prochainDegat) {
      infligerDegatsJoueur(joueur, ennemi.degats, ennemi.x, ennemi.y, temps, scene);
    }
  } else if (seisme) {
    impactMammouth(scene, ennemi);
    const dx = joueur.x - ennemi.x;
    const dy = joueur.y - ennemi.y;
    if (Math.hypot(dx, dy) <= type.rayonSeisme && temps >= joueur.prochainDegat) {
      infligerDegatsJoueur(joueur, ennemi.degats, ennemi.x, ennemi.y, temps, scene);
    }
    // Si le joueur reste au centre, libère la place au sol du côté opposé au décollage.
    const margeX = ecartMinimum(joueur, ennemi, "x") - Math.abs(joueur.x - ennemi.x);
    const margeY = ecartMinimum(joueur, ennemi, "y") - Math.abs(joueur.y - ennemi.y);
    if (margeX > 0 && margeY > 0) {
      const sens = Math.sign(dx) || (ennemi.sprite.flipX ? -1 : 1);
      const pasX = margeX <= margeY ? sens * margeX : 0;
      const pasY = margeX > margeY ? (Math.sign(dy) || 1) * margeY : 0;
      deplacerCarre(joueur, pasX, pasY, personnages, true);
    }
  } else {
    ennemi.ruee = type.dureeRuee;
  }
  return true;
}

function avancerRuee(ennemi, delta, personnages, ralenti, dessin) {
  // Limite la course au point visé et conserve les collisions avec la horde.
  const duree = Math.min(ennemi.ruee, ralenti ? delta / 2 : delta);
  const fraction = duree / ennemi.ruee;
  ennemi.ruee -= duree;
  const dx = (ennemi.cibleX - ennemi.x) * fraction;
  const dy = (ennemi.cibleY - ennemi.y) * fraction;
  deplacerCarre(ennemi, dx, dy, personnages);
  if (ennemi.espece.attaque !== "charge") return;
  const distance = Math.hypot(dx, dy);
  if (distance === 0) return;
  const sensX = dx / distance;
  const sensY = dy / distance;
  dessin.lineStyle(3, 0xffe6a3, 0.8);
  for (let i = -1; i <= 1; i++) {
    const x = ennemi.x - 18 * sensX - i * 12 * sensY;
    const y = ennemi.y - 18 * sensY + i * 12 * sensX;
    const longueur = i === 0 ? 46 : 28;
    dessin.lineBetween(x, y, x - longueur * sensX, y - longueur * sensY);
  }
}

function effacerGalerie(ennemi) {
  // Retire aussi les mottes si le mineur meurt au milieu de sa sortie.
  for (const motte of ennemi.galerie.mottes) motte.destroy();
  ennemi.galerie = null;
}

function dessinerGalerie(scene, ennemi) {
  // Espace les mottes selon le trajet parcouru, même si la cadence des images varie.
  const galerie = ennemi.galerie;
  let distance = Math.hypot(ennemi.x - galerie.x, ennemi.y - galerie.y);
  while (distance >= 13) {
    galerie.x += 13 * (ennemi.x - galerie.x) / distance;
    galerie.y += 13 * (ennemi.y - galerie.y) / distance;
    const i = galerie.mottes.length;
    const x = galerie.x + Math.round(4 * Math.sin(i * 5));
    const y = galerie.y + 22 + Math.round(4 * Math.cos(i * 4));
    const motte = scene.add.image(x, y, "terre-mineur", i % 8);
    motte.setScale(1 + (i * 3 % 5) / 10);
    motte.setDepth(-1);
    galerie.mottes.push(motte);
    distance -= 13;
  }
  for (let i = 0; i < galerie.mottes.length; i++) {
    const age = galerie.duree - 800 - 380 * i / galerie.mottes.length;
    galerie.mottes[i].setAlpha(1 - Math.min(1, Math.max(0, age / 280)));
  }
}

function avancerTunnel(ennemi, joueur, distance, delta, temps, scene) {
  // Suit le joueur sous terre puis fixe le point de sortie 200 ms avant de remonter.
  if (!ennemi.galerie) {
    if (distance < 85 || distance > 280 || temps < ennemi.prochainTunnel) return false;
    ennemi.galerie = { x: ennemi.x, y: ennemi.y, duree: 0, mottes: [] };
    ennemi.prochainTunnel = temps + 4000;
  }
  const galerie = ennemi.galerie;
  if (galerie.duree < 940) {
    const dx = joueur.x - ennemi.x;
    const dy = joueur.y - ennemi.y;
    const rapport = Math.max(Math.abs(dx) / ecartMinimum(joueur, ennemi, "x"),
      Math.abs(dy) / ecartMinimum(joueur, ennemi, "y"));
    if (rapport > 0) {
      ennemi.cibleX = joueur.x - dx / rapport;
      ennemi.cibleY = joueur.y - dy / rapport;
    }
  }
  const debut = Math.max(320, galerie.duree);
  galerie.duree += delta;
  if (debut < 1140 && galerie.duree > debut) {
    const part = (Math.min(1140, galerie.duree) - debut) / (1140 - debut);
    ennemi.x += (ennemi.cibleX - ennemi.x) * part;
    ennemi.y += (ennemi.cibleY - ennemi.y) * part;
  }
  ennemi.sousTerre = galerie.duree >= 320 && galerie.duree < 1140;
  if (galerie.duree >= 1460) effacerGalerie(ennemi);
  else dessinerGalerie(scene, ennemi);
  return true;
}

function avancerMelee(ennemi, joueur, delta, temps, scene) {
  // Les neuf premières poses annoncent le coup. À la dixième, le joueur peut déjà être hors de portée.
  const dureePose = ennemi.espece.melee.dureePose;
  const dx = joueur.x - ennemi.x;
  const dy = joueur.y - ennemi.y;
  const proche = Math.abs(dx) <= ecartMinimum(joueur, ennemi, "x") + 10
    && Math.abs(dy) <= ecartMinimum(joueur, ennemi, "y") + 10;
  const avant = ennemi.tempsMelee || 0;
  if (avant === 0) {
    if (!proche) return false;
    ennemi.cibleX = joueur.x;
    ennemi.cibleY = joueur.y;
  }
  const apres = avant + delta;
  const impact = 9 * dureePose;
  const devant = dx * (ennemi.cibleX - ennemi.x) + dy * (ennemi.cibleY - ennemi.y) >= 0;
  if (avant < impact && apres >= impact && proche && devant && temps >= joueur.prochainDegat) {
    if (ennemi.espece.image === "policier") {
      animerCoup(scene, ennemi, joueur.x, joueur.y, "coup-bouclier");
    }
    infligerDegatsJoueur(joueur, ennemi.degats, ennemi.x, ennemi.y, temps, scene);
  }
  ennemi.tempsMelee = apres >= 16 * dureePose ? 0 : apres;
  return true;
}

function deplacerEnnemis(ennemis, joueur, delta, personnages, scene, temps) {
  // Chaque ennemi avance vers le joueur ou annonce son tir s’il est à distance.
  if (scene && scene.telegraphes) scene.telegraphes.clear();

  for (const ennemi of ennemis) {
    ennemi.enCourse = ennemi.ruee > 0;
    // Le boss gère lui-même ses déplacements et ignore gel, arrêt et recul.
    if (ennemi.estBoss || ennemi.gelFin > scene?.tempsSurvie) continue;
    if (ennemi.animationTir > 0) ennemi.animationTir -= delta;
    if (ennemi.frappe > 0) ennemi.frappe -= delta;
    const gele = ennemi.givreRestant > 0;
    if (gele) ennemi.givreRestant -= delta;
    if (ennemi.arretRestant > 0) {
      ennemi.arretRestant -= delta;
      continue;
    }
    if (progressionSaut(ennemi) > 0) ennemi.reculRestant = 0;
    if (ennemi.reculRestant > 0) {
      const duree = Math.min(delta, ennemi.reculRestant);
      ennemi.reculRestant -= duree;
      deplacerCarre(ennemi, (ennemi.reculX * duree) / 1000, (ennemi.reculY * duree) / 1000, personnages);
      continue;
    }

    const dx = joueur.x - ennemi.x;
    const dy = joueur.y - ennemi.y;
    const distance = Math.hypot(dx, dy);

    const ralenti = gele || scene?.competences?.Chronos;
    if (ennemi.ruee > 0) {
      avancerRuee(ennemi, delta, personnages, ralenti, scene.telegraphes);
      continue;
    }
    if (ennemi.espece?.tunnel && !ennemi.tempsMelee && avancerTunnel(ennemi, joueur, distance, ralenti ? delta / 2 : delta, temps, scene)) {
      personnages.placer?.(ennemi);
      continue;
    }
    if (ennemi.espece?.melee && ennemi.viseeRestante <= 0 && avancerMelee(ennemi, joueur, delta, temps, scene)) continue;
    // Une visée ou une rafale en cours se termine même si le joueur sort du champ.
    const camera = scene?.vague && scene.cameras?.main;
    const visible = !camera || (Math.abs(dx) < camera.width / 2 && Math.abs(dy) < camera.height / 2);
    if (ennemi.porteeTir > 0 && scene?.projectiles && (visible || ennemi.viseeRestante > 0 || ennemi.ballesRestantes > 0)) {
      if (ennemi.espece?.charge) {
        if (preparerAttaque(scene, ennemi, joueur, distance, delta, temps, personnages)) {
          if (ennemi.espece.vol) personnages.placer?.(ennemi);
          continue;
        }
      } else if (viserJoueur(scene, ennemi, joueur, distance, delta, temps)) continue;
    }

    if (distance > 0) {
      let vitesse = ennemi.vitesse ?? 75;
      if (gele) vitesse /= 2;
      if (scene?.competences?.Chronos) vitesse /= 2;
      const attaque = ennemi.espece?.attaque;
      const phase = (scene?.tempsSurvie || 0) / 180 + ennemi.decalage;
      if (attaque === "sprint") vitesse *= Math.sin(phase) > 0.5 ? 1.7 : 0.7;
      const pas = Math.min((vitesse * delta) / 1000, distance);
      if (distance > 75 && attaque === "flanc") {
        const virage = ennemi.decalage % 2 ? 0.72 : -0.72;
        const angle = Math.atan2(dy, dx) + virage;
        deplacerCarre(ennemi, Math.cos(angle) * pas, Math.sin(angle) * pas, personnages);
        continue;
      }
      deplacerCarre(ennemi, (dx / distance) * pas, (dy / distance) * pas, personnages);
    }
  }
}

function repousserJoueur(joueur, ennemis, delta, personnages) {
  // À l’arrêt, additionne les pressions opposées et limite le recul à 18 pixels par seconde.
  let x = 0;
  let y = 0;
  for (const ennemi of ennemis) {
    // Le déplacement forcé a déjà été traité dans deplacerEnnemis, et le boss ne repousse pas au contact.
    if (ennemi.sousTerre || ennemi.estBoss || progressionSaut(ennemi) > 0 || ennemi.gelFin > joueur.scene?.tempsSurvie || ennemi.reculRestant > 0 || ennemi.arretRestant > 0) continue;

    const dx = joueur.x - ennemi.x;
    const dy = joueur.y - ennemi.y;
    const margeX = Math.abs(dx) - ecartMinimum(joueur, ennemi, "x");
    const margeY = Math.abs(dy) - ecartMinimum(joueur, ennemi, "y");
    if (margeX <= 0.000001 && margeY <= 0.000001) {
      if (margeX >= margeY) {
        x += Math.sign(dx);
      } else {
        y += Math.sign(dy);
      }
    }
  }
  const longueur = Math.hypot(x, y);
  if (longueur > 0) {
    const recul = (18 * delta) / 1000;
    deplacerCarre(joueur, (x / longueur) * recul, (y / longueur) * recul, personnages);
  }
}

function infligerDegatsJoueur(joueur, degats, sourceX, sourceY, temps, scene) {
  // Applique les dégâts au joueur avec secousse d’écran, flash rouge et recul.
  if (scene.invincible) return;
  if (scene.competences?.Carapace) degats = Math.max(1, degats - 2);
  if (scene.competences?.Bastion) degats = Math.ceil(degats / 2);
  joueur.pv = Math.max(0, joueur.pv - degats);
  if (joueur.pv === 0 && scene.competences?.["Seconde vie"] && !scene.secondeVieUtilisee) {
    joueur.pv = joueur.pvMax;
    scene.secondeVieUtilisee = true;
  }
  joueur.prochainDegat = temps + (scene.competences?.Réflexes ? 1000 : 500);

  if (typeof joueur.setTint === "function" && scene.time && scene.time.delayedCall) {
    joueur.setTint(0xff4444);
    scene.time.delayedCall(180, () => {
      // Retire la teinte seulement si le joueur existe encore à la fin du délai.
      if (joueur.active) joueur.clearTint();
    });
  }

  if (scene.cameras && scene.cameras.main) {
    if (typeof scene.cameras.main.shake === "function") {
      scene.cameras.main.shake(150, 0.012);
    }
    if (typeof scene.cameras.main.flash === "function") {
      scene.cameras.main.flash(150, 220, 40, 40);
    }
  }

  const dx = joueur.x - sourceX;
  const dy = joueur.y - sourceY;
  const distance = Math.hypot(dx, dy);
  if (distance > 0) {
    const recul = 16;
    joueur.x += (dx / distance) * recul;
    joueur.y += (dy / distance) * recul;
  }
}

function verifierContactEnnemis(joueur, ennemis, temps, scene) {
  // Inflige des dégâts au joueur si un ennemi est au contact, avec un court délai d’invulnérabilité.
  if (scene.tempsFige || typeof joueur.pv !== "number" || temps < joueur.prochainDegat) return false;

  for (const ennemi of ennemis) {
    // Le boss ne blesse pas au simple contact : seules ses attaques annoncées comptent.
    if (ennemi.estBoss || ennemi.espece?.attaque === "taille" || progressionSaut(ennemi) > 0 || ennemi.gelFin > scene?.tempsSurvie) continue;
    if (ennemi.espece?.melee && !ennemi.enCourse) continue;
    const margeX = Math.abs(joueur.x - ennemi.x) - ecartMinimum(joueur, ennemi, "x");
    const margeY = Math.abs(joueur.y - ennemi.y) - ecartMinimum(joueur, ennemi, "y");
    if (margeX <= 1 && margeY <= 1) {
      if (ennemi.espece?.allure || ennemi.espece?.attaque === "flanc" || ennemi.espece?.attaque === "sprint") {
        ennemi.frappe = 210;
        if (ennemi.espece.attaque === "couteau") {
          ennemi.frappe = 245;
          ennemi.sprite.setFrame(25);
        }
      }
      infligerDegatsJoueur(joueur, ennemi.degats || 10, ennemi.x, ennemi.y, temps, scene);
      return true;
    }
  }
  return false;
}

function mettreAJourProjectiles(scene, delta, temps) {
  // Déplace les projectiles ennemis et vérifie s’ils touchent le joueur.
  if (scene.tempsFige || !scene.projectiles) return false;

  if (scene.competences?.Chronos) delta /= 2;
  let touche = false;
  for (let i = scene.projectiles.length - 1; i >= 0; i--) {
    const p = scene.projectiles[i];
    let impact;
    if (p.missile) {
      const arrive = p.teleguide ? avancerRoquetteStanley(scene, p, delta) : avancerMissile(scene, p, delta);
      if (!arrive) continue;
      impact = Math.hypot(scene.joueur.x - p.x, scene.joueur.y - p.y) <= rayonExplosion;
    } else {
      const dx = (p.vx * delta) / 1000;
      const dy = (p.vy * delta) / 1000;
      p.x += dx;
      p.y += dy;
      p.distanceParcourue += Math.hypot(dx, dy);
      // Seules les pierres ont une zone de contact aussi grande que leur dessin.
      const pierre = p.texture?.key === "caillou";
      const largeur = pierre ? p.displayWidth : p.width;
      const hauteur = pierre ? p.displayHeight : p.height;
      const margeX = Math.abs(scene.joueur.x - p.x) - (scene.joueur.displayWidth + largeur) / 2 - espace;
      const margeY = Math.abs(scene.joueur.y - p.y) - (scene.joueur.displayHeight + hauteur) / 2 - espace;
      if (p.vapeurBoss) {
        // Seul le noyau touche le buste. La traînée derrière lui est décorative.
        p.setFrame(p.premiereImage + Math.floor(p.distanceParcourue / 12) % 8);
        impact = Math.hypot(scene.joueur.x - p.x, scene.joueur.y - p.y) <= p.rayonNoyau + 12;
      } else {
        impact = margeX <= 0 && margeY <= 0;
      }
    }
    if (impact) {
      if (typeof scene.joueur.pv === "number" && temps >= scene.joueur.prochainDegat) {
        infligerDegatsJoueur(scene.joueur, p.degats, p.x, p.y, temps, scene);
        touche = true;
      }
    }
    if (impact || p.missile || p.distanceParcourue > (p.portee || 900)) {
      p.destroy();
      scene.projectiles.splice(i, 1);
    }
  }
  return touche;
}
