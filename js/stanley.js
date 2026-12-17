// Le Colonnel Stanley reprend de boss.js la barre de vie et la fin du combat. Ses bruitages sont dans sons.js.
// À chaque image, avancerStanley lit boss.etat : arrivee, combat, blindage, carapace puis vaincu.
// Les distances sont en pixels du terrain, les durées en millisecondes et les angles en radians.
const STANLEY_PV = 2000;
const STANLEY_ECHELLE = 3;
const STANLEY_DEGATS = { balle: 6, roquette: 30 };

// Première image et nombre d’images de chaque geste dans stanley.png.
const STANLEY_GESTES = {
  chute: [0, 8], biceps: [8, 16], crabe: [24, 16], pectoraux: [40, 8], bisou: [48, 16], lunettes: [64, 8],
  v: [72, 16], repli: [88, 8], sonne: [96, 8], salut: [104, 8], tombe: [112, 16],
};
const STANLEY_CHUTE = 520;
const STANLEY_HAUTEUR_CHUTE = 820;
const STANLEY_RELEVE = 650;
// Les poses s’enchaînent dans cet ordre après la réception. « tours » rejoue la même ligne d’images.
const STANLEY_INTRO = [
  { geste: "biceps", duree: 1500, tours: 1, son: "stanleyMuscle", reprises: [560, 1130], voix: "stanleyEffort", parole: 540 },
  { geste: "crabe", duree: 1350, tours: 1, son: "stanleyMuscle", reprises: [560], voix: "stanleyEffort2", parole: 500 },
  { geste: "pectoraux", duree: 1200, tours: 2, son: "stanleyMuscle", reprises: [80, 380, 680, 980], voix: "stanleyRire", parole: 200 },
  { geste: "bisou", duree: 1700, tours: 1, son: "stanleyBisou", reprises: [740, 1380], voix: "stanleyTendre", parole: 160 },
  { geste: "lunettes", duree: 800, tours: 1, son: "stanleyReflet", reprises: [400], voix: "stanleyVoix1", parole: 20 },
];
// Il parle un charabia de soldat. Chaque durée est celle du fichier : deux phrases ne se chevauchent pas.
const STANLEY_VOIX = {
  stanleyVoix1: 1160,
  stanleyVoix2: 1260,
  stanleyVoix3: 1180,
  stanleyVoix4: 1210,
  stanleyOrdre: 1040,
  stanleyOrdre2: 1180,
  stanleyEffort: 780,
  stanleyEffort2: 1040,
  stanleyTendre: 1400,
  stanleyRire: 1150,
  stanleyCri: 1800,
  stanleyAie: 610,
  stanleyMort: 2090,
};
const STANLEY_PHRASES = ["stanleyVoix1", "stanleyVoix2", "stanleyVoix3", "stanleyVoix4"];
const STANLEY_V = 2100;
const STANLEY_V_OUVERT = 600; // Les bras s’ouvrent d’un coup à cet instant de la pose finale.

// Première image de chaque allure dans stanley-combat.png.
const STANLEY_ALLURES = { garde: 0, marche: 8, course: 24, genou: 32 };
const STANLEY_PARLE = 40; // La seconde moitié de la planche reprend ces 40 images, bouche ouverte.
// Décalage des épaules pour chacune des 40 images, en pixels de la planche. Les bras armés suivent ainsi le buste.
const STANLEY_EPAULES = [
  [0, -1], [0, -1], [0, -1], [0, -1], [0, -1], [0, 0], [0, 0], [0, 0],
  [-1, 0], [-1, 0], [-1, 0], [0, -1], [0, -1], [0, -1], [-1, 0], [-1, 0],
  [-1, 0], [-1, 0], [-1, 0], [-1, -1], [-1, -1], [-1, -1], [-1, 0], [-1, 0],
  [-3, 2], [-3, 1], [-3, -1], [-3, 1], [-3, 2], [-3, 1], [-3, -1], [-3, 1],
  [0, 0], [0, 3], [-1, 8], [-1, 11], [-1, 11], [-1, 10], [-1, 11], [-1, 11],
];
// Les bras armés ont 13 inclinaisons, de 84 degrés vers le haut à 84 degrés vers le bas.
const STANLEY_INCLINAISONS = 13;
const STANLEY_PAS_INCLINAISON = 14;
// Centre de rotation et longueur de chaque arme, en pixels de la planche.
const STANLEY_ARMES = {
  mitrailleuse: { x: -3, y: -8, longueur: 35 },
  rpg: { x: 8, y: -33, longueur: 37 },
  tube: { x: 0, y: -11, longueur: 32 },
};

// Les balles visent la position actuelle du joueur : marcher suffit pour leur échapper.
const STANLEY_RAFALE = 2200;
const STANLEY_PAUSE_RAFALE = 1300;
const STANLEY_CADENCE = 135;
const STANLEY_VITESSE_BALLE = 400;

// « attente » précède le marqueur et « visee » mesure sa fermeture sur le joueur.
const STANLEY_VERROU = { attente: 5200, visee: 1500 };
const STANLEY_VERROU_CARAPACE = { attente: 1500, visee: 1150 };
// La roquette sort lentement du tube, puis son moteur s’allume : même de près, on a le temps de la voir venir.
const STANLEY_ALLUMAGE = 320;
const STANLEY_VOL_MINIMUM = 600;
// Un dash coupe le guidage seulement si la roquette est déjà proche. Trop tôt, elle retrouve le joueur.
const STANLEY_FENETRE_DASH = 340;
const STANLEY_CONTACT_ROQUETTE = 40;

const STANLEY_MANOEUVRES = {
  contourner: { duree: 1500, vitesse: 165, avance: 0.5 },
  sprint: { duree: 750, vitesse: 300, avance: 0.8 },
  genou: { duree: 1100, vitesse: 0, avance: 0 },
  fuite: { duree: 850, vitesse: 480, avance: 0 },
};
const STANLEY_PROCHE = 200;
const STANLEY_PATIENCE = 1300;
const STANLEY_TROP_LOIN = 620;

// Dans l’ordre de fermeture. « image » désigne la plaque dans stanley-carapace.png.
const STANLEY_PLAQUES = [
  { image: 14, x: 0, y: 1, arrivee: 1700 },
  { image: 15, x: -1, y: 0, arrivee: 2350 },
  { image: 13, x: 1, y: 0, arrivee: 2900 },
  { image: 12, x: 0, y: -1, arrivee: 3650 },
];
const STANLEY_VOL_PLAQUE = 750;
const STANLEY_SCELLAGE = 4150;
const STANLEY_BLINDAGE = 4900;

const STANLEY_LARGAGE = 5000;
const STANLEY_SOLDATS_MAX = 10;
const STANLEY_DESCENTE = 2100;
const STANLEY_HAUTEUR_LARGAGE = 640;
const STANLEY_TOILE = 900; // Durée pendant laquelle la toile se replie au sol.

// Étapes de la défaite : la carapace cède, il titube, salue puis s’écroule.
const STANLEY_FIN = { rupture: 1000, salut: 2500, tombe: 3300, banniere: 4300, fin: 5900 };

function demarrerStanley(scene) {
  // Prépare le colonnel au-dessus de son point de chute. Les survivants de la vague précédente restent en jeu.
  scene.prochainSpawnEnnemi = Infinity;
  const x = scene.joueur.x + Math.min(260, Math.max(150, scene.scale.width / 4));
  const y = scene.joueur.y;
  const boss = scene.add.rectangle(x, y, 104, 180).setVisible(false);
  scene.boss = boss;
  boss.estBoss = true;
  boss.stanley = true;
  boss.solide = true;
  // Dans les vagues, sa vie suit la même progression que celle des autres mini-boss.
  boss.pvMax = scene.vague.miniBoss ? BOSS_PV_MAX + 900 * Math.floor(scene.vague.numero / 10) : STANLEY_PV;
  boss.pv = boss.pvMax;
  boss.pvAffiche = boss.pvMax;
  boss.phase2 = false;
  boss.attaque = null;
  boss.etat = "arrivee";
  boss.age = 0;
  boss.hauteurSaut = STANLEY_HAUTEUR_CHUTE;
  boss.jitterX = 0;
  boss.visee = Math.PI;
  boss.imageCombat = 0;
  boss.frappeTemps = 0;
  boss.prochainSonImpact = 0;
  boss.prochaineSecousse = 0;
  boss.prochainRicochet = 0;
  boss.blindageTemps = 0;
  boss.tempsProche = 0;
  boss.distanceMarche = 0;
  boss.poussiere = 0;
  boss.voix = null;
  boss.finVoix = 0;
  boss.prochaineAie = 0;
  boss.rafale = 0;
  boss.prochaineBalle = 400;
  boss.ageTir = Infinity;
  boss.ageRoquette = Infinity;
  boss.verrou = null;
  boss.attenteVerrou = 3800;
  boss.parachutistes = [];
  boss.plaques = [];
  boss.armesEnChute = [];
  boss.prochainLargage = 900;
  boss.manoeuvre = { type: "contourner", temps: 0, sens: 1 };
  boss.ombre = scene.add.graphics().setDepth(-1);
  boss.dessin = scene.add.graphics().setDepth(3);
  boss.rpg = creerImageStanley(scene, boss, "stanley-rpg", 1.4);
  boss.sprite = creerImageStanley(scene, boss, "stanley", 1.5).setVisible(true);
  boss.mitrailleuse = creerImageStanley(scene, boss, "stanley-mitrailleuse", 1.6);
  boss.tube = creerImageStanley(scene, boss, "stanley-tube", 1.8);
  creerHudBoss(scene, boss);
}

function creerImageStanley(scene, boss, planche, profondeur) {
  // Toutes ses planches ont la même case et le même centre : elles se superposent sans calcul.
  const image = scene.add.image(boss.x, boss.y, planche, 0).setOrigin(0.5, 73 / 117);
  return image.setScale(STANLEY_ECHELLE).setDepth(profondeur).setVisible(false);
}

function faireParlerStanley(scene, boss, voix) {
  // Joue une phrase en charabia. Un nouveau cri coupe la phrase en cours.
  if (boss.voix && boss.age < boss.finVoix) sonsCombat[boss.voix].pause();
  boss.voix = voix;
  boss.finVoix = boss.age + STANLEY_VOIX[voix];
  scene.sonCombat?.(voix);
}

function bavarderStanley(scene, boss) {
  // Lance une phrase au hasard, différente de la précédente, s’il ne parle pas déjà.
  if (boss.age < boss.finVoix) return;
  const choix = STANLEY_PHRASES.filter((voix) => voix !== boss.voix);
  faireParlerStanley(scene, boss, choix[Math.floor(Math.random() * choix.length)]);
}

function gemirStanley(scene, boss) {
  // Un coup reçu lui arrache un grognement, au plus toutes les trois secondes.
  if (boss.age < boss.prochaineAie || boss.age < boss.finVoix) return;
  boss.prochaineAie = boss.age + 3000;
  faireParlerStanley(scene, boss, "stanleyAie");
}

function poserStanley(boss, geste, progression) {
  // Affiche l’image du geste qui correspond à une progression comprise entre 0 et 1.
  const [debut, nombre] = STANLEY_GESTES[geste];
  const image = Math.max(0, Math.min(nombre - 1, Math.floor(progression * nombre)));
  boss.sprite.setFrame(debut + image);
}

function passeInstant(temps, delta, instant) {
  // Vrai pour la seule image de jeu pendant laquelle cet instant est franchi.
  return temps >= instant && temps - delta < instant;
}

function avancerArriveeStanley(scene, boss, delta) {
  // Fait tomber Stanley, enchaîne ses poses de musculation, puis lance le combat sur son grand V.
  boss.hud.setVisible(true).setAlpha(Math.min(1, boss.age / 1800));
  let temps = boss.age;
  if (temps < STANLEY_CHUTE) {
    const chute = temps / STANLEY_CHUTE;
    boss.hauteurSaut = STANLEY_HAUTEUR_CHUTE * (1 - chute * chute);
    boss.sprite.setFrame(Math.floor(temps / 90) % 2);
    return;
  }
  boss.hauteurSaut = 0;
  if (passeInstant(temps, delta, STANLEY_CHUTE)) marquerChocStanley(scene, boss, "stanleyReception", 0.018);
  temps -= STANLEY_CHUTE;
  if (temps < STANLEY_RELEVE) {
    // Les deux premières images du geste montrent la chute, les six autres la réception.
    poserStanley(boss, "chute", 0.25 + 0.75 * temps / STANLEY_RELEVE);
    return;
  }
  temps -= STANLEY_RELEVE;
  for (const pose of STANLEY_INTRO) {
    if (temps < pose.duree) {
      jouerPoseStanley(scene, boss, pose, temps, delta);
      return;
    }
    temps -= pose.duree;
  }
  avancerGrandV(scene, boss, temps, delta);
}

function jouerPoseStanley(scene, boss, pose, temps, delta) {
  // Anime une pose et ajoute un son et quelques éclats à chaque contraction.
  poserStanley(boss, pose.geste, temps * pose.tours / pose.duree % 1);
  if (passeInstant(temps, delta, pose.parole)) faireParlerStanley(scene, boss, pose.voix);
  for (const instant of pose.reprises) {
    if (!passeInstant(temps, delta, instant)) continue;
    scene.sonCombat?.(pose.son);
    if (pose.geste === "bisou") {
      // Il embrasse d’abord le biceps à droite de l’écran, puis l’autre.
      const cote = instant === pose.reprises[0] ? 1 : -1;
      envoyerBaiser(scene, boss.x + cote * 60, boss.y - 130);
    } else if (pose.geste !== "lunettes") {
      for (const cote of [-1, 1]) souffleBoss(scene, boss.x + cote * 70, boss.y + 88, 10, 0xf0c27a, cote * 44, -16, 380);
      if (pose.geste !== "pectoraux") scene.cameras.main.shake(110, 0.004);
    }
  }
}

function envoyerBaiser(scene, x, y) {
  // Fait monter un petit cœur en pixels depuis le biceps embrassé.
  const coeur = scene.add.graphics().setPosition(x, y).setDepth(5);
  const lignes = [" ## ## ", "#######", "#######", " ##### ", "  ###  ", "   #   "];
  coeur.fillStyle(0xff5a6e);
  for (let ligne = 0; ligne < lignes.length; ligne++) {
    for (let colonne = 0; colonne < 7; colonne++) {
      if (lignes[ligne][colonne] === "#") coeur.fillRect((colonne - 3.5) * 4, (ligne - 3) * 4, 4, 4);
    }
  }
  dissiperEffet(scene, coeur, 900, { y: y - 70, ease: "Sine.easeOut" });
}

function avancerGrandV(scene, boss, temps, delta) {
  // Se ramasse, ouvre les bras devant un soleil couchant, puis reçoit ses deux armes du ciel.
  if (temps < STANLEY_V_OUVERT) {
    poserStanley(boss, "v", 0.37 * temps / STANLEY_V_OUVERT);
  } else {
    poserGrandVTenu(boss, temps - STANLEY_V_OUVERT);
  }
  const lever = Math.min(1, Math.max(0, (temps - STANLEY_V_OUVERT) / 220));
  const coucher = Math.min(1, Math.max(0, (STANLEY_V - temps) / 250));
  dessinerCoucherDeSoleil(scene, boss, lever * coucher);
  if (passeInstant(temps, delta, STANLEY_V_OUVERT)) {
    marquerChocStanley(scene, boss, "stanleyFanfare", 0.012);
    faireParlerStanley(scene, boss, "stanleyCri");
    scene.cameras.main.flash(220, 255, 214, 140);
  }
  if (passeInstant(temps, delta, STANLEY_V - 680)) lancerArmesDuCiel(scene, boss);
  if (temps < STANLEY_V) return;
  scene.sonCombat?.("acier");
  // Les bras armés de la planche prennent le relais.
  viderCombat(boss.armesEnChute);
  for (const cote of [-1, 1]) eclatImpactBoss(scene, boss.x + cote * 50, boss.y - 40, 40);
  scene.ennemis.push(boss);
  boss.etat = "combat";
  viserAvecStanley(scene, boss);
}

function poserGrandVTenu(boss, temps) {
  // Ouvre les bras en cinq images, puis respire en boucle sur les cinq dernières.
  const debut = STANLEY_GESTES.v[0];
  const image = Math.floor(temps / 55);
  if (image < 5) {
    boss.sprite.setFrame(debut + 6 + image);
  } else {
    boss.sprite.setFrame(debut + 11 + Math.floor(temps / 130) % 5);
  }
}

function dessinerCoucherDeSoleil(scene, boss, opacite) {
  // Réchauffe toute la vue et fait tourner des rayons dorés derrière le V.
  if (opacite <= 0) return;
  const vue = scene.cameras.main;
  const fond = boss.ombre;
  fond.fillStyle(0x3a1c10, 0.42 * opacite);
  fond.fillRect(vue.scrollX - 200, vue.scrollY - 200, vue.width + 400, vue.height + 400);
  const y = boss.y - 50;
  for (let i = 0; i < 14; i++) {
    const angle = i * Math.PI / 7 + boss.age / 2600;
    const demi = i % 2 ? 0.1 : 0.15;
    fond.fillStyle(i % 2 ? 0xffb84a : 0xffe2a0, 0.26 * opacite);
    fond.fillTriangle(boss.x, y, boss.x + Math.cos(angle - demi) * 900, y + Math.sin(angle - demi) * 900,
      boss.x + Math.cos(angle + demi) * 900, y + Math.sin(angle + demi) * 900);
  }
  fond.fillStyle(0xffd27a, 0.4 * opacite);
  fond.fillCircle(boss.x, y, 170);
  fond.fillStyle(0xfff0c0, 0.4 * opacite);
  fond.fillCircle(boss.x, y, 130);
}

function lancerArmesDuCiel(scene, boss) {
  // Les deux armes tombent dans les mains ouvertes juste avant le début du combat.
  for (const [image, cote] of [[0, -1], [1, 1]]) {
    const arme = scene.add.image(boss.x + cote * 126, boss.y - 520, "stanley-armes", image);
    arme.setScale(STANLEY_ECHELLE).setDepth(4).setRotation(-cote * 3);
    scene.tweens.add({ targets: arme, y: boss.y - 130, rotation: 0, duration: 600, ease: "Sine.easeIn" });
    boss.armesEnChute.push(arme);
  }
}

function marquerChocStanley(scene, boss, son, secousse) {
  // Accompagne un choc au sol de poussière, d’un bruit et d’une secousse.
  scene.sonCombat?.(son);
  scene.cameras.main.shake(260, secousse);
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    souffleBoss(scene, boss.x + Math.cos(angle) * 50, boss.y + 92 + Math.sin(angle) * 18,
      17, i % 2 ? 0xf0c27a : 0xc9a06a, Math.cos(angle) * 110, Math.sin(angle) * 40 - 18, 460);
  }
}

function viserAvecStanley(scene, boss) {
  // Suit le joueur du regard et du canon.
  boss.visee = Math.atan2(scene.joueur.y - boss.y, scene.joueur.x - boss.x);
}

function inclinaisonStanley(angle) {
  // Choisit l’image d’arme la plus proche de l’angle. La gauche reprend les images de droite retournées.
  const degres = Math.asin(Math.sin(angle)) * 180 / Math.PI;
  const milieu = (STANLEY_INCLINAISONS - 1) / 2;
  const image = Math.round(degres / STANLEY_PAS_INCLINAISON) + milieu;
  return Math.max(0, Math.min(STANLEY_INCLINAISONS - 1, image));
}

function boucheArmeStanley(boss, nom) {
  // Calcule le bout du canon dessiné, pour que les tirs en sortent vraiment.
  const arme = STANLEY_ARMES[nom];
  const milieu = (STANLEY_INCLINAISONS - 1) / 2;
  const pente = (inclinaisonStanley(boss.visee) - milieu) * STANLEY_PAS_INCLINAISON * Math.PI / 180;
  const sens = Math.cos(boss.visee) < 0 ? -1 : 1;
  let epaule = STANLEY_EPAULES[boss.imageCombat];
  if (nom === "tube") epaule = [0, 0];
  return {
    x: boss.x + STANLEY_ECHELLE * sens * (arme.x + epaule[0] + Math.cos(pente) * arme.longueur),
    y: boss.y + STANLEY_ECHELLE * (arme.y + epaule[1] + Math.sin(pente) * arme.longueur),
  };
}

function choisirManoeuvreStanley(precedente, hasard = Math.random) {
  // Alterne contournement, sprint et tir à genou sans répéter deux fois la même manœuvre.
  const choix = [];
  for (const type of ["contourner", "sprint", "genou"]) {
    if (type !== precedente) choix.push(type);
  }
  return choix[Math.floor(hasard() * choix.length)];
}

function destinationStanley(boss, joueur, rayonX, rayonY, avance) {
  // Vise un point un peu plus loin sur un ovale autour du joueur. Il corrige aussi la distance en chemin.
  const angle = Math.atan2((boss.y - joueur.y) / rayonY, (boss.x - joueur.x) / rayonX) + avance;
  return { x: joueur.x + Math.cos(angle) * rayonX, y: joueur.y + Math.sin(angle) * rayonY };
}

function avancerManoeuvreStanley(scene, boss, delta) {
  // Change de manœuvre et décroche quand le joueur reste trop longtemps contre lui.
  const distance = Math.hypot(scene.joueur.x - boss.x, scene.joueur.y - boss.y);
  const manoeuvre = boss.manoeuvre;
  manoeuvre.temps += delta;
  if (distance < STANLEY_PROCHE) {
    boss.tempsProche += delta;
  } else {
    boss.tempsProche = Math.max(0, boss.tempsProche - 1.5 * delta);
  }
  if (manoeuvre.type !== "fuite" && boss.tempsProche >= STANLEY_PATIENCE) {
    commencerFuiteStanley(scene, boss);
  } else if (manoeuvre.temps >= STANLEY_MANOEUVRES[manoeuvre.type].duree) {
    const sens = Math.random() < 0.4 ? -manoeuvre.sens : manoeuvre.sens;
    let type = choisirManoeuvreStanley(manoeuvre.type);
    // Au-dessus ou au-dessous du joueur, sa tête ou ses pieds quittent l’écran : il file sur un côté.
    if (Math.abs(boss.y - scene.joueur.y) > Math.abs(boss.x - scene.joueur.x)) type = "sprint";
    boss.manoeuvre = { type, temps: 0, sens };
  }
  deplacerStanley(scene, boss, distance, delta);
}

function commencerFuiteStanley(scene, boss) {
  // Fixe une direction opposée au joueur, légèrement en biais, et couvre le départ de poussière.
  const joueur = scene.joueur;
  const oppose = Math.atan2(boss.y - joueur.y, boss.x - joueur.x);
  const biais = (Math.random() - 0.5) * 0.9;
  boss.manoeuvre = { type: "fuite", temps: 0, sens: boss.manoeuvre.sens, angle: oppose + biais };
  boss.tempsProche = 0;
  for (let i = 0; i < 5; i++) {
    souffleBoss(scene, boss.x + (i - 2) * 22, boss.y + 88, 16, 0xe8dccb, (i - 2) * 24, -34, 480);
  }
}

function deplacerStanley(scene, boss, distance, delta) {
  // Avance vers sa destination et choisit l’image du corps. Il recule en gardant le joueur en joue.
  const joueur = scene.joueur;
  const { type, sens, angle } = boss.manoeuvre;
  const loin = distance > STANLEY_TROP_LOIN;
  let vitesse = STANLEY_MANOEUVRES[type].vitesse;
  let dx = 0;
  let dy = 0;
  if (type === "fuite") {
    dx = Math.cos(angle);
    dy = Math.sin(angle);
  } else if (type !== "genou" || loin) {
    const rayonX = Math.min(370, scene.scale.width * 0.34);
    const rayonY = Math.min(250, scene.scale.height * 0.33);
    const cible = destinationStanley(boss, joueur, rayonX, rayonY, sens * STANLEY_MANOEUVRES[type].avance);
    const ecart = Math.hypot(cible.x - boss.x, cible.y - boss.y);
    if (ecart > 1) {
      dx = (cible.x - boss.x) / ecart;
      dy = (cible.y - boss.y) / ecart;
    }
    // Un joueur parti trop loin est rattrapé en courant.
    if (loin) vitesse = 340;
  }
  const course = vitesse > 220;
  if (scene.competences?.Chronos) vitesse /= 2;
  const avantX = boss.x;
  const avantY = boss.y;
  const pas = vitesse * delta / 1000;
  deplacerCarre(boss, dx * pas, dy * pas, [joueur]);
  const parcouru = Math.hypot(boss.x - avantX, boss.y - avantY);
  animerPasStanley(scene, boss, dx, parcouru, course, delta);
}

function animerPasStanley(scene, boss, dx, parcouru, course, delta) {
  // Les pieds suivent la distance réellement parcourue, même si un obstacle freine Stanley.
  const { type, temps } = boss.manoeuvre;
  if (parcouru < 0.05) {
    boss.imageCombat = type === "genou" ? imageGenouStanley(temps) : Math.floor(boss.age / 140) % 8;
    return;
  }
  // Les jambes défilent à l’envers quand il s’éloigne du côté où il regarde.
  const recule = dx * Math.cos(boss.visee) < -0.15;
  boss.distanceMarche += recule ? -parcouru : parcouru;
  const nombre = course ? 8 : 16;
  const foulee = course ? 26 : 10;
  const image = Math.floor(boss.distanceMarche / foulee) % nombre;
  boss.imageCombat = (course ? STANLEY_ALLURES.course : STANLEY_ALLURES.marche) + (image + nombre) % nombre;
  if (course) laisserPoussiereStanley(scene, boss, delta);
}

function imageGenouStanley(temps) {
  // Descend en quatre images, tire appuyé, puis se relève avec les mêmes images dans l’autre sens.
  const debut = STANLEY_ALLURES.genou;
  const reste = STANLEY_MANOEUVRES.genou.duree - temps;
  if (temps < 180) return debut + Math.floor(temps / 45);
  if (reste < 180) return debut + Math.max(0, Math.floor(reste / 45));
  return debut + 4 + Math.floor(temps / 120) % 4;
}

function laisserPoussiereStanley(scene, boss, delta) {
  // Soulève une bouffée sous ses bottes toutes les 90 millisecondes de course.
  boss.poussiere += delta;
  if (boss.poussiere < 90) return;
  boss.poussiere = 0;
  souffleBoss(scene, boss.x + (Math.random() - 0.5) * 40, boss.y + 96, 9, 0xe0c79a, (Math.random() - 0.5) * 30, -22, 360);
}

function tirerMitrailleuseStanley(scene, boss, delta) {
  // Tire presque sans arrêt vers la position actuelle du joueur, avec une courte pause entre deux rafales.
  // Il se tait pendant le vol d’une roquette : le joueur n’a plus qu’à réussir son dash.
  if (roquetteEnVol(scene)) return;
  boss.rafale += delta;
  // Il profite souvent de la pause pour provoquer le joueur.
  if (passeInstant(boss.rafale, delta, STANLEY_RAFALE) && Math.random() < 0.7) bavarderStanley(scene, boss);
  if (boss.rafale >= STANLEY_RAFALE + STANLEY_PAUSE_RAFALE) boss.rafale = 0;
  if (boss.rafale >= STANLEY_RAFALE) return;
  boss.prochaineBalle -= delta;
  if (boss.prochaineBalle > 0) return;
  boss.prochaineBalle = Math.max(0, boss.prochaineBalle + STANLEY_CADENCE);
  boss.ageTir = 0;
  const depart = boucheArmeStanley(boss, "mitrailleuse");
  const ecart = (Math.random() - 0.5) * 0.1;
  // À bout portant, le canon dépasse le joueur. La balle part alors dans l’axe du regard.
  let angle = boss.visee + ecart;
  if (Math.hypot(scene.joueur.x - boss.x, scene.joueur.y - boss.y) > 180) {
    angle = Math.atan2(scene.joueur.y - depart.y, scene.joueur.x - depart.x) + ecart;
  }
  const balle = scene.add.image(depart.x, depart.y, "stanley-balle", 0).setOrigin(0.7, 0.5);
  balle.setScale(2).setDepth(3).setRotation(angle);
  balle.vx = Math.cos(angle) * STANLEY_VITESSE_BALLE;
  balle.vy = Math.sin(angle) * STANLEY_VITESSE_BALLE;
  balle.degats = degatsBoss(scene, STANLEY_DEGATS.balle);
  balle.portee = 950;
  balle.distanceParcourue = 0;
  // Même règle que les boules de vapeur : seul le centre du dessin blesse.
  balle.vapeurBoss = true;
  balle.premiereImage = 0;
  balle.rayonNoyau = 12;
  scene.projectiles.push(balle);
  scene.sonCombat?.("stanleyTir");
  ejecterDouille(scene, boss);
}

function ejecterDouille(scene, boss) {
  // Fait sauter une douille dorée à l’opposé du canon.
  const sens = Math.cos(boss.visee) < 0 ? -1 : 1;
  const x = boss.x - sens * 6;
  const y = boss.y - 26;
  const douille = scene.add.rectangle(x, y, 6, 3, 0xffcd56).setDepth(3);
  scene.tweens.add({ targets: douille, y: y + 110, duration: 420, ease: "Back.easeIn" });
  scene.tweens.add({ targets: douille, x: x - sens * (30 + Math.random() * 36), angle: 540, duration: 420 });
  dissiperEffet(scene, douille, 120, { delay: 420 });
}

function dashPossible(scene, temps, visee) {
  // Le marqueur attend que le joueur puisse dasher au moment où la roquette arrivera.
  return scene.prochainDash <= temps + visee + STANLEY_VOL_MINIMUM;
}

function roquetteEnVol(scene) {
  // Retrouve la roquette téléguidée parmi les tirs ennemis.
  return scene.projectiles.find((tir) => tir.teleguide);
}

function avancerVerrouStanley(scene, boss, delta, temps, arme) {
  // Ferme le marqueur sur le joueur, puis lâche la roquette téléguidée.
  const reglage = boss.etat === "carapace" ? STANLEY_VERROU_CARAPACE : STANLEY_VERROU;
  if (!boss.verrou) {
    // L’attente ne reprend qu’après l’explosion de la roquette précédente.
    if (roquetteEnVol(scene)) return;
    boss.attenteVerrou -= delta;
    if (boss.attenteVerrou > 0 || !dashPossible(scene, temps, reglage.visee)) return;
    boss.verrou = { temps: 0, prochainBip: 0 };
    if (boss.etat === "combat" || Math.random() < 0.4) faireParlerStanley(scene, boss, "stanleyOrdre");
  }
  const verrou = boss.verrou;
  verrou.temps += delta;
  const progression = Math.min(1, verrou.temps / reglage.visee);
  if (verrou.temps >= verrou.prochainBip) {
    // Les bips se rapprochent jusqu’au tir.
    verrou.prochainBip = verrou.temps + 260 - 170 * progression;
    scene.sonCombat?.("stanleyVerrou");
  }
  dessinerMarqueurStanley(scene, boss, progression, false, false);
  if (progression < 1) return;
  lancerRoquetteStanley(scene, boss, arme);
  boss.verrou = null;
  boss.attenteVerrou = reglage.attente;
}

function lancerRoquetteStanley(scene, boss, arme) {
  // Crée la roquette au bout du lanceur. mettreAJourProjectiles la fait ensuite avancer.
  const depart = boucheArmeStanley(boss, arme);
  const roquette = scene.add.image(depart.x, depart.y, "stanley-roquette", 0);
  roquette.setScale(STANLEY_ECHELLE).setDepth(4).setRotation(boss.visee);
  roquette.missile = true;
  roquette.teleguide = true;
  roquette.verrouillee = true;
  roquette.angleVol = boss.visee;
  roquette.cibleX = scene.joueur.x;
  roquette.cibleY = scene.joueur.y;
  roquette.age = 0;
  roquette.prochaineFumee = 0;
  roquette.degats = degatsBoss(scene, STANLEY_DEGATS.roquette);
  roquette.distanceParcourue = 0;
  scene.projectiles.push(roquette);
  boss.ageRoquette = 0;
  scene.sonCombat?.("stanleyRoquette");
  scene.cameras.main.shake(140, 0.006);
  for (let i = 0; i < 4; i++) {
    const recul = boss.visee + Math.PI + (i - 1.5) * 0.35;
    souffleBoss(scene, depart.x, depart.y, 12, i % 2 ? 0xffd27a : 0xe8dccb, Math.cos(recul) * 60, Math.sin(recul) * 60, 380);
  }
}

function vitesseRoquetteStanley(tir) {
  // Sort lentement du tube, puis accélère après l’allumage. Une fois esquivée, elle garde sa vitesse finale.
  if (!tir.verrouillee) return tir.vitesseFinale;
  if (tir.age < STANLEY_ALLUMAGE) return 90;
  return 260 + 0.5 * (tir.age - STANLEY_ALLUMAGE);
}

function viserRoquetteStanley(scene, tir) {
  // Une esquive proche fige la cible à la dernière position connue avant le dash.
  const joueur = scene.joueur;
  const distance = Math.hypot(joueur.x - tir.x, joueur.y - tir.y);
  if (!joueur.enDash || distance > STANLEY_FENETRE_DASH) {
    tir.cibleX = joueur.x;
    tir.cibleY = joueur.y;
    return;
  }

  tir.verrouillee = false;
  // La roquette met encore 0,3 seconde à atteindre le point visé.
  const reste = Math.hypot(tir.cibleX - tir.x, tir.cibleY - tir.y);
  tir.vitesseFinale = reste / 0.3;
  animerCercle(scene, joueur.x, joueur.y, 20, 90, 0xbdfff0);
}

function avancerRoquetteStanley(scene, tir, delta) {
  // Dirige la roquette vers sa cible et signale son explosion.
  tir.age += delta;
  tir.setFrame(Math.floor(tir.age / 45) % 8);
  if (tir.verrouillee) viserRoquetteStanley(scene, tir);
  const versCible = Math.atan2(tir.cibleY - tir.y, tir.cibleX - tir.x);
  const reste = Math.hypot(tir.cibleX - tir.x, tir.cibleY - tir.y);
  const allumee = tir.age >= STANLEY_ALLUMAGE;
  if (tir.verrouillee) {
    // Avant l’allumage, elle sort tout droit du tube et ne peut pas encore exploser.
    if (allumee) tir.angleVol = Phaser.Math.Angle.RotateTo(tir.angleVol, versCible, 0.009 * delta);
  } else {
    tir.angleVol = versCible;
  }
  tir.setRotation(tir.angleVol);
  const pas = vitesseRoquetteStanley(tir) * delta / 1000;
  const contact = tir.verrouillee && allumee && reste <= STANLEY_CONTACT_ROQUETTE;
  const arriveeApresEsquive = !tir.verrouillee && pas >= reste;
  if (contact || arriveeApresEsquive) {
    if (!contact) tir.setPosition(tir.cibleX, tir.cibleY);
    exploserMissile(scene, tir);
    return true;
  }
  tir.x += Math.cos(tir.angleVol) * pas;
  tir.y += Math.sin(tir.angleVol) * pas;
  if (tir.age >= tir.prochaineFumee) {
    tir.prochaineFumee = tir.age + 45;
    souffleBoss(scene, tir.x - Math.cos(tir.angleVol) * 44, tir.y - Math.sin(tir.angleVol) * 44, 8, 0xd8d0c4, 0, -14, 420);
  }
  // Le point visé après un dash réussi reste affiché jusqu’à l’explosion.
  if (!tir.verrouillee) montrerImpact(scene.telegraphes, tir.cibleX, tir.cibleY);
  return false;
}

function dessinerMarqueurStanley(scene, boss, progression, lancee, proche) {
  // Resserre quatre équerres sur le joueur. Elles clignotent en blanc quand il est temps de dasher.
  const { x, y } = scene.joueur;
  const dessin = boss.dessin;
  let couleur = progression < 0.6 ? 0xffcd56 : 0xff7a2e;
  if (lancee) couleur = 0xff3b30;
  if (proche && Math.floor(boss.age / 60) % 2) couleur = 0xffffff;
  let rayon = 62 + 70 * (1 - progression) ** 2;
  if (lancee) rayon += 4 * Math.sin(boss.age / 50);
  const tour = (1 - progression) * 2.4;
  for (const [epaisseur, teinte] of [[9, 0x181335], [5, couleur]]) {
    dessin.lineStyle(epaisseur, teinte, 1);
    for (let i = 0; i < 4; i++) {
      const angle = tour + Math.PI / 4 + i * Math.PI / 2;
      const coinX = x + Math.cos(angle) * rayon;
      const coinY = y + Math.sin(angle) * rayon;
      // Les deux branches de l’équerre partent à 135 degrés de la diagonale.
      dessin.beginPath();
      dessin.moveTo(coinX + Math.cos(angle + 2.356) * 24, coinY + Math.sin(angle + 2.356) * 24);
      dessin.lineTo(coinX, coinY);
      dessin.lineTo(coinX + Math.cos(angle - 2.356) * 24, coinY + Math.sin(angle - 2.356) * 24);
      dessin.strokePath();
    }
  }
  dessin.lineStyle(2, couleur, 0.8);
  dessin.strokeCircle(x, y, rayon * 0.62);
  for (let i = 0; i < 4; i++) {
    const dx = Math.cos(i * Math.PI / 2) * rayon;
    const dy = Math.sin(i * Math.PI / 2) * rayon;
    dessin.lineBetween(x + dx * 0.5, y + dy * 0.5, x + dx * 0.78, y + dy * 0.78);
  }
}

function suivreRoquetteStanley(scene, boss) {
  // Garde le marqueur sur le joueur tant que la roquette le suit.
  const roquette = roquetteEnVol(scene);
  if (!roquette?.verrouillee) return;
  const distance = Math.hypot(scene.joueur.x - roquette.x, scene.joueur.y - roquette.y);
  dessinerMarqueurStanley(scene, boss, 1, true, distance <= STANLEY_FENETRE_DASH);
}

function avancerCombatStanley(scene, boss, delta, temps) {
  // Première phase : il tourne autour du joueur, mitraille et verrouille une roquette de temps en temps.
  if (boss.pv <= boss.pvMax / 2) {
    commencerBlindageStanley(scene, boss);
    return;
  }
  viserAvecStanley(scene, boss);
  avancerManoeuvreStanley(scene, boss, delta);
  // Pendant l’arrêt du temps, les balles s’entasseraient devant le canon.
  if (!scene.tempsFige) {
    tirerMitrailleuseStanley(scene, boss, delta);
    avancerVerrouStanley(scene, boss, delta, temps, "rpg");
  }
  suivreRoquetteStanley(scene, boss);
  const inclinaison = inclinaisonStanley(boss.visee);
  const recul = boss.ageTir < 120 ? 1 + Math.floor(boss.ageTir / 40) : 0;
  const recharge = boss.ageRoquette < 1100 ? 1 : 0;
  // Sa bouche s’ouvre et se ferme pendant qu’il parle.
  const bouche = boss.age < boss.finVoix && Math.floor(boss.age / 90) % 2 === 0 ? STANLEY_PARLE : 0;
  boss.sprite.setTexture("stanley-combat", boss.imageCombat + bouche);
  boss.mitrailleuse.setVisible(true).setFrame(inclinaison * 4 + recul);
  boss.rpg.setVisible(true).setFrame(inclinaison * 2 + recharge);
}

function commencerBlindageStanley(scene, boss) {
  // Jette ses armes et appelle son armure. Le joueur garde le contrôle pendant toute la scène.
  boss.phase2 = true;
  boss.etat = "blindage";
  boss.blindageTemps = 0;
  boss.verrou = null;
  boss.sprite.setTexture("stanley", 0);
  boss.mitrailleuse.setVisible(false);
  boss.rpg.setVisible(false);
  for (const [image, cote] of [[0, -1], [1, 1]]) {
    const arme = scene.add.image(boss.x + cote * 40, boss.y - 50, "stanley-armes", image).setScale(STANLEY_ECHELLE).setDepth(3);
    dissiperEffet(scene, arme, 750, { x: boss.x + cote * 230, y: boss.y - 170, rotation: cote * 7, ease: "Quad.easeOut" });
  }
}

function avancerBlindageStanley(scene, boss, delta) {
  // Garde la pose en V pendant que les quatre plaques arrivent, puis se replie sous la dernière.
  boss.blindageTemps += delta;
  const temps = boss.blindageTemps;
  const repli = STANLEY_PLAQUES[3].arrivee - 520;
  if (temps < 450) {
    poserStanley(boss, "v", 0.15 + 0.22 * temps / 450);
  } else if (temps < repli) {
    poserGrandVTenu(boss, temps - 450);
  } else if (temps < STANLEY_SCELLAGE) {
    poserStanley(boss, "repli", (temps - repli) / 460);
  }
  if (passeInstant(temps, delta, 450)) {
    marquerChocStanley(scene, boss, "stanleyFanfare", 0.01);
    faireParlerStanley(scene, boss, "stanleyOrdre2");
  }
  if (temps < STANLEY_SCELLAGE) {
    for (const plaque of STANLEY_PLAQUES) avancerPlaqueStanley(scene, boss, plaque, temps, delta);
    return;
  }
  if (passeInstant(temps, delta, STANLEY_SCELLAGE)) scellerCarapace(scene, boss);
  // Le lance-roquettes pousse hors du trou juste après l’éclair.
  viserAvecStanley(scene, boss);
  boss.sprite.setFrame(temps < STANLEY_SCELLAGE + 300 ? 2 : Math.floor(boss.age / 160) % 4);
  poserTubeStanley(boss, Math.min(1, (temps - STANLEY_SCELLAGE) / 420));
  if (temps < STANLEY_BLINDAGE) return;
  boss.etat = "carapace";
  faireParlerStanley(scene, boss, "stanleyRire");
  boss.attenteVerrou = 900;
}

function avancerPlaqueStanley(scene, boss, plaque, temps, delta) {
  // Fait foncer une plaque depuis son bord de l’écran et la verrouille contre le boss.
  const depart = plaque.arrivee - STANLEY_VOL_PLAQUE;
  if (temps < depart) return;
  let image = boss.plaques.find((element) => element.plaque === plaque);
  if (!image) {
    image = creerImageStanley(scene, boss, "stanley-carapace", 1.7).setVisible(true).setFrame(plaque.image);
    image.plaque = plaque;
    boss.plaques.push(image);
  }
  const vol = Math.min(1, (temps - depart) / STANLEY_VOL_PLAQUE);
  const distance = 950 * (1 - vol * vol);
  image.setPosition(boss.x + plaque.x * distance, boss.y + plaque.y * distance);
  if (vol < 1) {
    // Deux réacteurs laissent une traînée derrière la plaque.
    const x = image.x + plaque.x * 130;
    const y = image.y - 24 + plaque.y * 130;
    for (const cote of [-34, 34]) {
      souffleBoss(scene, x + plaque.y * cote, y + plaque.x * cote, 11, Math.random() < 0.5 ? 0xff8a3c : 0xffe6a8,
        plaque.x * 60, plaque.y * 60, 260);
    }
  }
  if (!passeInstant(temps, delta, plaque.arrivee)) return;
  scene.sonCombat?.("stanleyPlaque");
  scene.cameras.main.shake(220, 0.015);
  for (let i = 0; i < 9; i++) {
    etincelleBoss(scene, boss.x + plaque.x * 70 + (Math.random() - 0.5) * 110,
      boss.y - 24 + plaque.y * 70 + (Math.random() - 0.5) * 70);
  }
}

function scellerCarapace(scene, boss) {
  // Remplace les quatre plaques par la carapace fermée et élargit la zone solide.
  viderCombat(boss.plaques);
  boss.sprite.setTexture("stanley-carapace", 2);
  boss.setSize(236, 190);
  ecarterJoueurDuBoss(scene, boss);
  marquerChocStanley(scene, boss, "stanleyScelle", 0.022);
  scene.cameras.main.flash(180, 255, 190, 110);
  for (let i = 0; i < 2; i++) animerCercle(scene, boss.x, boss.y - 24, 130, 260 + i * 70, 0xffb84a);
}

function poserTubeStanley(boss, sortie) {
  // Oriente vers le joueur la partie du lance-roquettes qui dépasse du trou.
  const recharge = boss.ageRoquette < 700 ? 1 : 0;
  boss.tube.setVisible(true).setFrame(inclinaisonStanley(boss.visee) * 2 + recharge);
  boss.tube.setScale(STANLEY_ECHELLE * sortie);
}

function avancerCarapaceStanley(scene, boss, delta, temps) {
  // Seconde phase : immobile, il tire seulement ses roquettes et fait parachuter des soldats.
  viserAvecStanley(scene, boss);
  if (!scene.tempsFige) {
    avancerVerrouStanley(scene, boss, delta, temps, "tube");
    larguerSoldats(scene, boss, delta);
  }
  suivreRoquetteStanley(scene, boss);
  boss.sprite.setFrame(usureCarapace(boss) * 4 + Math.floor(boss.age / 160) % 4);
  poserTubeStanley(boss, 1);
}

function usureCarapace(boss) {
  // La seconde moitié de la vie est partagée en trois états de la carapace.
  const reste = boss.pv / (boss.pvMax / 2);
  if (reste > 0.66) return 0;
  if (reste > 0.33) return 1;
  return 2;
}

function soldatsStanley() {
  // Reprend deux espèces du jeu. Le sniper a moins de vie, car les renforts arrivent sans arrêt.
  const sniper = bestiaire.find((type) => type.image === "tireur");
  return {
    fantassin: bestiaire.find((type) => type.image === "fantassin"),
    sniper: { ...sniper, infini: { pvMax: 50, degats: 10 } },
  };
}

function composerPeloton(places, hasard = Math.random) {
  // Choisit trois ou quatre soldats, dont deux snipers au plus, sans dépasser les places libres.
  const especes = soldatsStanley();
  const nombre = Math.min(places, 3 + Math.floor(hasard() * 2));
  const peloton = [];
  let snipers = 0;
  for (let i = 0; i < nombre; i++) {
    if (snipers < 2 && hasard() < 0.5) {
      peloton.push(especes.sniper);
      snipers++;
    } else {
      peloton.push(especes.fantassin);
    }
  }
  return peloton;
}

function larguerSoldats(scene, boss, delta) {
  // Toutes les cinq secondes, fait tomber un peloton autour du joueur.
  boss.prochainLargage -= delta;
  if (boss.prochainLargage > 0) return;
  boss.prochainLargage += STANLEY_LARGAGE;
  // Les survivants de la vague précédente ne prennent pas la place des soldats.
  let presents = scene.ennemis.filter((ennemi) => ennemi.soldatStanley).length;
  for (const para of boss.parachutistes) {
    if (!para.pose) presents++;
  }
  const peloton = composerPeloton(Math.max(0, STANLEY_SOLDATS_MAX - presents));
  if (!peloton.length) return;
  scene.sonCombat?.("stanleyParachute");
  if (boss.age >= boss.finVoix) faireParlerStanley(scene, boss, "stanleyOrdre2");
  const depart = Math.random() * 2 * Math.PI;
  for (let i = 0; i < peloton.length; i++) {
    const place = placeAtterrissage(scene, boss, depart + i * 2 * Math.PI / peloton.length);
    ajouterParachutiste(scene, boss, peloton[i], place, i * 220);
  }
}

function placeAtterrissage(scene, boss, angle) {
  // Cherche un point entre 220 et 320 pixels du joueur, hors de la carapace et loin des autres parachutes.
  let x;
  let y;
  for (let essai = 0; essai < 12; essai++) {
    const distance = 220 + Math.random() * 100;
    x = scene.joueur.x + Math.cos(angle + essai * 0.5) * distance;
    y = scene.joueur.y + Math.sin(angle + essai * 0.5) * distance * 0.8;
    const libre = Math.abs(x - boss.x) > 190 || Math.abs(y - boss.y) > 180;
    const voisin = boss.parachutistes.some((para) => Math.hypot(para.x - x, para.y - y) < 130);
    if (libre && !voisin) break;
  }
  return { x, y };
}

function ajouterParachutiste(scene, boss, espece, place, retard) {
  // Crée le dessin du soldat et de sa toile. Il rejoindra les ennemis seulement au sol.
  const soldat = scene.add.image(place.x, place.y, espece.image, 0);
  soldat.setScale(espece.echelle).setDepth(2.6).setVisible(false).setFlipX(scene.joueur.x < place.x);
  const toile = scene.add.image(place.x, place.y, "parachute", 0);
  toile.setOrigin(0.5, 78 / 80).setScale(2).setDepth(2.5).setVisible(false);
  boss.parachutistes.push({ espece, x: place.x, y: place.y, age: -retard, soldat, toile, pose: false });
}

function avancerParachutistes(scene, boss, delta, temps) {
  // Balance les soldats jusqu’au sol, puis replie leur toile.
  for (let i = boss.parachutistes.length - 1; i >= 0; i--) {
    const para = boss.parachutistes[i];
    para.age += delta;
    if (para.age < 0) continue;
    if (!para.pose) {
      descendreParachutiste(scene, boss, para, temps);
    } else if (para.age < STANLEY_TOILE) {
      const image = Math.min(7, Math.floor(para.age / 70));
      para.toile.setFrame(8 + image).setAlpha(Math.min(1, (STANLEY_TOILE - para.age) / 340));
    } else {
      para.toile.destroy();
      boss.parachutistes.splice(i, 1);
    }
  }
}

function descendreParachutiste(scene, boss, para, temps) {
  // Place le soldat sous sa toile et montre au sol l’endroit où il va se poser.
  const descente = Math.min(1, para.age / STANLEY_DESCENTE);
  const hauteur = STANLEY_HAUTEUR_LARGAGE * (1 - descente);
  const balancement = Math.sin(para.age / 260) * 12 * (1 - descente);
  boss.ombre.fillStyle(0x101020, 0.12 + 0.22 * descente);
  boss.ombre.fillEllipse(para.x, para.y + 26, 24 + 34 * descente, 8 + 10 * descente);
  boss.ombre.lineStyle(2, 0xfff2d6, 0.55);
  boss.ombre.strokeEllipse(para.x, para.y + 26, 74, 26);
  para.soldat.setVisible(true).setPosition(para.x + balancement, para.y - hauteur);
  para.toile.setVisible(true).setPosition(para.x + balancement, para.y - hauteur - 12);
  para.toile.setFrame(Math.floor(para.age / 110) % 8).setRotation(-balancement / 90);
  if (descente === 1) poserParachutiste(scene, para, temps);
}

function poserParachutiste(scene, para, temps) {
  // Change le dessin en véritable ennemi, à côté du joueur si celui-ci occupe la place.
  para.pose = true;
  para.age = 0;
  para.soldat.destroy();
  para.toile.setPosition(para.x, para.y + 30).setRotation(0).setDepth(-0.5);
  const joueur = scene.joueur;
  let x = para.x;
  if (Math.abs(joueur.x - x) < 50 && Math.abs(joueur.y - para.y) < 70) {
    x = joueur.x + (x < joueur.x ? -56 : 56);
  }
  const ennemi = creerEnnemi(scene, para.espece, x, para.y);
  ennemi.soldatStanley = true;
  // Le temps de se relever avant sa première attaque.
  ennemi.prochainTir = temps + 700;
  for (const cote of [-1, 1]) souffleBoss(scene, x + cote * 14, para.y + 26, 8, 0xe0c79a, cote * 26, -8, 320);
}

function stanleyVulnerable(boss, corpsACorps) {
  // En première phase tout le blesse. Sous la carapace, seul le corps à corps compte.
  if (boss.etat === "combat") return boss.pv > boss.pvMax / 2;
  return boss.etat === "carapace" && corpsACorps;
}

function ricocherSurStanley(scene, boss) {
  // Montre qu’un tir n’a aucun effet avec un éclat froid et un tintement.
  const maintenant = scene.time.now;
  if (maintenant < boss.prochainRicochet) return;
  boss.prochainRicochet = maintenant + 130;
  const angle = Math.atan2(scene.joueur.y - boss.y, scene.joueur.x - boss.x) + (Math.random() - 0.5) * 0.7;
  const x = boss.x + Math.cos(angle) * 110;
  const y = boss.y - 20 + Math.sin(angle) * 95;
  const eclat = scene.add.star(x, y, 4, 4, 20, 0xd3f4ff).setDepth(5).setRotation(Math.random());
  dissiperEffet(scene, eclat, 180, { scale: 0.3 });
  scene.sonCombat?.("stanleyRicochet");
}

function eliminerSoldatsStanley(scene, boss) {
  // La chute du colonnel emporte tous ses soldats, au sol comme en l’air. Les autres ennemis restent en jeu.
  for (let i = scene.ennemis.length - 1; i >= 0; i--) {
    const ennemi = scene.ennemis[i];
    if (ennemi.soldatStanley) blesserEnnemi(ennemi, Infinity, scene);
  }
  for (const para of boss.parachutistes) {
    if (!para.pose) souffleBoss(scene, para.soldat.x, para.soldat.y, 22, 0xe8dccb, 0, -20, 420);
    para.soldat.destroy();
    para.toile.destroy();
  }
  boss.parachutistes.length = 0;
}

function avancerDefaiteStanley(scene, boss, delta) {
  // Fait céder la carapace, puis laisse Stanley tituber, saluer et tomber.
  if (boss.vaincuTemps === 0) eliminerSoldatsStanley(scene, boss);
  boss.vaincuTemps += delta;
  const temps = boss.vaincuTemps;
  if (temps < STANLEY_FIN.rupture) {
    affolerCarapace(scene, boss, temps);
    return;
  }
  if (!boss.explose) rompreCarapace(scene, boss);
  if (temps < STANLEY_FIN.salut) {
    poserStanley(boss, "sonne", (temps - STANLEY_FIN.rupture) / 950 % 1);
  } else if (temps < STANLEY_FIN.tombe) {
    poserStanley(boss, "salut", (temps - STANLEY_FIN.salut) / 520);
  } else {
    poserStanley(boss, "tombe", (temps - STANLEY_FIN.tombe) / 1300);
  }
  // Il touche le sol à la dixième des seize images.
  if (passeInstant(temps, delta, STANLEY_FIN.tombe + 760)) marquerChocStanley(scene, boss, "stanleyReception", 0.016);
  if (passeInstant(temps, delta, STANLEY_FIN.banniere)) {
    afficherBanniereVictoire(scene);
    dissiperEffet(scene, boss.hud, 420);
    boss.hud = null;
  }
  boss.sprite.setAlpha(Math.max(0, Math.min(1, (STANLEY_FIN.fin - temps) / 500)));
}

function affolerCarapace(scene, boss, temps) {
  // Fait trembler la carapace et clignoter ses fissures de plus en plus vite.
  const force = temps / STANLEY_FIN.rupture;
  boss.sprite.setFrame(8 + Math.floor(temps / (110 - 70 * force)) % 4);
  boss.jitterX = Math.sin(temps * 0.09) * (2 + 7 * force);
  while (temps >= boss.prochaineEtincelle) {
    boss.prochaineEtincelle += 90;
    etincelleBoss(scene, boss.x + (Math.random() - 0.5) * 240, boss.y - 110 + Math.random() * 180);
  }
}

function rompreCarapace(scene, boss) {
  // Projette les quatre plaques fendues et découvre le colonnel.
  boss.explose = true;
  boss.jitterX = 0;
  boss.tube.setVisible(false);
  boss.sprite.setTexture("stanley", STANLEY_GESTES.sonne[0]);
  for (const { image, x, y } of STANLEY_PLAQUES) {
    const plaque = creerImageStanley(scene, boss, "stanley-carapace", 4).setVisible(true).setFrame(image + 4);
    dissiperEffet(scene, plaque, 1100, {
      x: boss.x + x * 420, y: boss.y + y * 340, angle: (x || y) * 150, ease: "Quad.easeOut",
    });
  }
  explosionFinaleBoss(scene, boss.x, boss.y - 20);
  scene.sonCombat?.("stanleyRupture");
  faireParlerStanley(scene, boss, "stanleyMort");
  scene.cameras.main.shake(520, 0.028);
  scene.cameras.main.flash(240, 255, 224, 160);
}

function placerStanley(boss) {
  // Aligne le corps et les bras armés, puis applique à tous l’éclair blanc d’un coup reçu.
  const versGauche = Math.cos(boss.visee) < 0;
  const gauche = boss.etat === "combat" && versGauche;
  const x = boss.x + boss.jitterX;
  const y = boss.y - boss.hauteurSaut;
  boss.sprite.setPosition(x, y).setFlipX(gauche);
  const [epauleX, epauleY] = STANLEY_EPAULES[boss.imageCombat];
  const sens = gauche ? -1 : 1;
  for (const image of [boss.mitrailleuse, boss.rpg]) {
    image.setPosition(x + sens * epauleX * STANLEY_ECHELLE, y + epauleY * STANLEY_ECHELLE).setFlipX(gauche);
  }
  // Le tube grandit depuis le trou, placé un peu au-dessus du centre de la case.
  const decalage = STANLEY_ARMES.tube.y * (STANLEY_ECHELLE - boss.tube.scaleY);
  boss.tube.setPosition(x, y + decalage).setFlipX(versGauche);
  for (const image of [boss.sprite, boss.mitrailleuse, boss.rpg, boss.tube]) {
    if (boss.frappeTemps > 0) {
      image.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    } else {
      image.clearTint();
    }
  }
}

function avancerStanley(scene, boss, delta, temps) {
  // Met à jour la barre de vie et l’état du boss, puis place ses dessins et son ombre.
  boss.age += delta;
  boss.ageTir += delta;
  boss.ageRoquette += delta;
  boss.frappeTemps = Math.max(0, boss.frappeTemps - delta);
  boss.pvAffiche = Math.max(boss.pv, boss.pvAffiche - 360 * delta / 1000);
  dessinerBarreBoss(boss);
  if (boss.etat === "arrivee") {
    avancerArriveeStanley(scene, boss, delta);
  } else if (boss.etat === "combat") {
    avancerCombatStanley(scene, boss, delta, temps);
  } else if (boss.etat === "blindage") {
    avancerBlindageStanley(scene, boss, delta);
    suivreRoquetteStanley(scene, boss);
  } else if (boss.etat === "carapace") {
    avancerCarapaceStanley(scene, boss, delta, temps);
  } else {
    avancerDefaiteStanley(scene, boss, delta);
    if (boss.vaincuTemps >= STANLEY_FIN.fin) {
      for (const nom of ["mitrailleuse", "rpg", "tube"]) boss[nom].destroy();
      terminerBoss(scene, boss);
      return false;
    }
  }
  avancerParachutistes(scene, boss, delta, temps);
  const ferme = boss.sprite.texture.key === "stanley-carapace";
  // L’ombre rétrécit pendant la chute et s’efface avec lui.
  const taille = 1 - 0.6 * boss.hauteurSaut / STANLEY_HAUTEUR_CHUTE;
  dessinerOmbreBoss(boss, 0.32 * taille * boss.sprite.alpha, (ferme ? 290 : 160) * taille, (ferme ? 56 : 38) * taille);
  placerStanley(boss);
  // Ses balles et ses roquettes blessent depuis mettreAJourProjectiles.
  return false;
}
