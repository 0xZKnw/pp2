// Dernière scène du combat contre Aratyr du Chaos, quand sa deuxième barre de vie est vide (aratyr-demon.js).
// Il hurle de rage et se rue sur le joueur, puis leur duel se joue en trois actes, filmés comme une cinématique :
//   Acte I, l’assaut : il plonge du ciel, charge en fauchant, puis abat ses deux lames en croix.
//   Acte II, le bras de fer : leurs lames restent bloquées et le joueur martèle Espace pour le repousser.
//   Acte III, la tempête : quatre coups de plus en plus rapides.
// Vient alors la charge croisée : ils foncent l’un vers l’autre et se croisent d’un seul coup d’épée.
// Avant chaque coup, le monde ralentit et une flèche s’affiche. Le joueur doit la presser (ZQSD ou flèches)
// avant que sa jauge se vide. Les flèches suivent l’écran : la flèche tournée vers Aratyr dépend du côté où il se tient.
// Chaque épreuve ratée coûte 15 % de la vie maximale. Les grands chocs figent le jeu et inversent l’image un instant.
// Les deux fins possibles sont dans aratyr-fins.js, et ses poses viennent d’outils/aratyr-duel.py.
// Seule l’épée du joueur sert dans ce duel : son image, sa longueur et ses couleurs viennent de l’arme équipée.
// Les durées sont en millisecondes et les distances en pixels du jeu.

// Instants de sa fureur : son cri, sa course, le choc des lames, la poussée qui les sépare, puis le premier acte.
const ARATYR_RUEE = { cri: 350, course: 1700, choc: 2250, pousse: 3250, duel: 3750 };
const ARATYR_DUEL_ECART = 210; // Entre ses pieds et ceux du joueur quand leurs lames se touchent : 105 pixels des dessins du duel.
const ARATYR_DUEL_ELAN = 640; // Distance d’où il s’élance pendant sa fureur.
const ARATYR_DUEL_BLESSURE = 0.15; // Part de la vie maximale perdue à chaque épreuve ratée.
const ARATYR_DUEL_RALENTI = 0.12; // Vitesse du monde pendant que la flèche attend.
const ARATYR_DUEL_FENTE = 56; // Distance dont le joueur se fend pour frapper.
// Nombre d’épreuves de chaque acte, dans l’ordre, charge croisée comprise. Elles rangent les cases du haut de l’écran.
const ARATYR_DUEL_ACTES = [3, 1, 4, 1];
// Temps laissé pour presser la flèche, mesuré hors ralenti. La tempête raccourcit le sien à chaque coup.
const ARATYR_DUEL_FENETRE = { assaut: 1100, tempete: [800, 700, 600, 500], charge: 900 };
// Image de chaque flèche dans aratyr-touches.png. Réussie, elle est 4 images plus loin. Ratée, 8 images plus loin.
const ARATYR_TOUCHES = { haut: 0, bas: 1, gauche: 2, droite: 3 };
// Première image de chaque geste dans aratyr-duel.png, qui range huit images par geste.
const ARATYR_DUEL_IMAGES = { ruee: 0, duel: 8, estoc: 16, fin: 24 };
// Durée des moments de chaque passe.
const ARATYR_PLONGEON_DUEL = { accroupi: 300, envol: 650, chute: 260, hauteur: 300, parade: 420, repousse: 560, touche: 760, recul: 420 };
const ARATYR_GLISSADE = { elan: 220, charge: 460, approche: 200, glisse: 560, volte: 480, touche: 640, recul: 420 };
const ARATYR_CROIX_DUEL = { regard: 700, bond: 380, touche: 720, ruee: 260 };
// Le bras de fer : sa durée maximale, la force du joueur au départ, celle qu’Aratyr lui retire par seconde,
// celle que rend chaque appui sur Espace, la durée de chaque plan et celle de l’issue.
const ARATYR_BRAS_DE_FER = { duree: 4500, depart: 0.45, pression: 0.2, poussee: 0.07, plan: 900, issue: 760 };
const ARATYR_TEMPETE = { elan: 180, pare: 230, touche: 440, eclat: 260, separe: 640 };
// La charge croisée : ses premiers plans, la vitesse de course de chacun en pixels par milliseconde, la distance où
// la flèche apparaît, puis le coup reçu et le recul jusqu’aux bords du disque quand le joueur rate.
const ARATYR_CHARGE = { silence: 1000, regard: 700, souffle: 700, vitesse: 0.45, rencontre: 300, touche: 760, retour: 900 };
// Distances entre les combattants : Aratyr repoussé, le bout de sa charge, la glissade du joueur derrière lui,
// le départ de sa croix et les deux bords d’où part la charge croisée, depuis le centre du disque.
const ARATYR_DUEL_DISTANCES = { repousse: 420, charge: 250, glissade: 300, croix: 360, bord: 340 };
// Les coups d’Aratyr, nommés d’après la façon de les contrer : « haut » et « bas » se parent avec la flèche du même nom,
// « vers » avec la flèche tournée vers lui, et « loin » s’esquive avec la flèche qui s’éloigne de lui.
// elan et frappe : geste et images de son élan, puis de son coup quand il porte. pare : son image quand le joueur bloque.
// Les images du geste « duel » se comptent depuis le début d’aratyr-duel.png.
// contact : là où les lames se croisent, en pixels des cases du duel (DUEL_CONTACTS dans outils/aratyr-duel.py).
// bras : angle du bras du joueur qui pare, en radians, quand il regarde vers la droite. tete : penché de son corps.
const ARATYR_DUEL_COUPS = {
  haut: { elan: ["croix", [1, 2, 3]], frappe: ["abat", [4, 5]], pare: 10, contact: { x: 264, y: 187 }, bras: -1.31, tete: { x: -1, y: -1 } },
  bas: { elan: ["balaye", [1, 2, 3]], frappe: ["balaye", [4, 5]], pare: 11, contact: { x: 281, y: 222 }, bras: 1.31, tete: { x: 1, y: 3 } },
  loin: { elan: ["taille", [1, 2, 3]], frappe: ["taille", [4, 5]], pare: null, contact: null, bras: -0.5, tete: { x: -3, y: 0 } },
  vers: { elan: ["duel", [8, 9, 16]], frappe: ["duel", [13, 13]], pare: 12, contact: { x: 272, y: 202 }, bras: 0, tete: { x: 2, y: 0 } },
};
// Les quatre coups de la tempête dans l’ordre, et le plan de caméra de chacun.
const ARATYR_TEMPETE_COUPS = ["haut", "loin", "bas", "vers"];
const ARATYR_TEMPETE_PLANS = ["lames", "joueur", "contre", "duo"];
// Les ripostes du joueur : angle de sa lame au départ et à l’arrivée du coup, quand il regarde vers la droite.
const ARATYR_RIPOSTES = [{ depart: -1.9, arrivee: 0.75 }, { depart: 1.1, arrivee: -1.3 }];
// Œil d’Aratyr dans les images du duel filmées en gros plan, en pixels du jeu depuis ses pieds
// quand il regarde vers la droite. Ces valeurs viennent d’outils/aratyr-duel.py.
const ARATYR_OEIL_DUEL = {
  4: { x: 104, y: -240 }, 5: { x: 108, y: -236 }, 6: { x: 100, y: -240 },
  8: { x: 67, y: -256 }, 9: { x: 67, y: -256 }, 10: { x: 95, y: -247 },
};
// Image d’impact : le négatif, puis le violet. Le rendu Canvas de Phaser ne sait pas inverser les couleurs :
// ces filtres CSS sont posés un instant sur la toile du jeu, puis retirés.
const ARATYR_FILTRES_IMPACT = {
  negatif: "invert(1) grayscale(1) brightness(0.75) contrast(2.6)",
  violet: "grayscale(1) contrast(1.6) sepia(1) hue-rotate(225deg) saturate(5)",
};

// ---------- Préparation ----------

function preparerDuelAratyr(scene, boss) {
  // Prépare le duel : son affichage (flèche, barre d’espace, vie), la touche Espace du bras de fer,
  // le joueur à genoux pour la défaite, et le rappel qui pose le joueur à la fin de chaque image.
  const hud = scene.add.container(0, 0).setScrollFactor(0).setDepth(19.5).setVisible(false);
  const jauge = scene.add.graphics();
  const touche = scene.add.image(0, 0, "aratyr-touches", 0).setScale(2).setVisible(false);
  const espace = scene.add.image(0, 0, "aratyr-espace", 0).setScale(2).setVisible(false);
  const vie = scene.add.graphics();
  hud.add([jauge, touche, espace, vie]);
  boss.duel = {
    passe: "ruee", moment: "", temps: 0, cote: 1, ralenti: 1,
    attente: null, toucheAge: 0, resultats: [], pv: scene.joueur.pv,
    impact: null, choc: null, trait: null, regard: null, vol: null, frappe: false, instantFrappe: 0,
    departJoueur: 0, arriveeJoueur: 0, departAratyr: 0, arriveeAratyr: 0, force: 0, appui: 0, coup: 0, plan: -1, zoomPlan: 1,
    pose: null, rangees: null,
    hud, jauge, touche, espace, vie,
    // Sans capture : Phaser lit la touche sans empêcher la page de s’en servir.
    toucheEspace: scene.input.keyboard.addKey("SPACE", false),
    genou: scene.add.image(0, 0, "joueur-genou").setOrigin(0.5, 1).setScale(2).setVisible(false),
    halo: null, espadon: null,
  };
  // Sa jauge du chaos est vide : elle laisse la place à la vie du joueur.
  boss.hud.setVisible(false);
  // L’épée laser peut être en plein lancer : ses lames reviennent dans la main.
  if (scene.lamesLaser) rangerLaser(scene);
  scene.events.on("postupdate", tenirJoueurDuel, scene);
  scene.events.once("shutdown", () => {
    // La scène sert aussi à la partie suivante : ce rappel ne doit pas s’accumuler, et la toile ne garde aucun filtre.
    scene.events.off("postupdate", tenirJoueurDuel, scene);
    scene.game.canvas.style.filter = "";
  });
}

function libererEspaceDuel(scene, duel) {
  // Retire la touche Espace du duel : après lui, le jeu n’en a plus besoin.
  if (!duel.toucheEspace) return;
  scene.input.keyboard.removeKey(duel.toucheEspace, true);
  duel.toucheEspace = null;
}

// ---------- Sa fureur et sa ruée ----------

function avancerFureurAratyr(scene, boss, delta, temps) {
  // Il hurle de rage là où il se trouve. D’une coupe, il s’élance alors de loin, se rue sur le joueur
  // et abat ses deux lames sur sa garde. Ils restent lames croisées, jusqu’à ce qu’il le repousse.
  const R = ARATYR_RUEE;
  const t = boss.etatTemps;
  const duel = boss.duel;
  const joueur = scene.joueur;
  const haut = ARATYR_DUEL_COUPS.haut;
  avancerEffetsDuel(scene, boss, delta);
  avancerPiegesAratyr(scene, boss, delta, temps);
  if (t < R.course) {
    hurlerFureurAratyr(scene, boss, t, delta);
    return;
  }
  if (passeInstant(t, delta, R.course)) placerDuelAratyr(scene, boss);
  if (t < R.choc) {
    // Il accélère vers le joueur, l’espadon traînant derrière lui.
    const course = part(t, R.course, R.choc);
    boss.x = joueur.x + ARATYR_DUEL_ECART + (ARATYR_DUEL_ELAN - ARATYR_DUEL_ECART) * (1 - course * course);
    montrerAratyrDuel(boss, "duel", ARATYR_DUEL_IMAGES.ruee + Math.floor((t - R.course) / 85) % 4);
    if (Math.floor((t - R.course) / 170) !== Math.floor((t - delta - R.course) / 170)) scene.sonCombat?.("aratyrPas");
    cadrerDuel(scene, boss, "large", false);
    if (t < R.choc - 120) duel.pose = poseGardeDuel(boss, 0);
    else duel.pose = poseParadeDuel(scene, boss, haut, 0, 0, 0);
    return;
  }
  if (passeInstant(t, delta, R.choc)) boss.x = joueur.x + ARATYR_DUEL_ECART;
  const contact = pointDuel(boss, haut.contact);
  if (passeInstant(t, delta, R.choc)) {
    heurterLamesAratyr(scene, boss, contact, 1);
    frapperImpactDuel(boss, 1);
    cadrerDuel(scene, boss, "lames", true, contact);
  }
  if (t < R.pousse) {
    // Lames croisées : il pèse de tout son poids, le joueur tremble sous la charge et les lames crépitent.
    let image = 4;
    if (t >= R.choc + 160) image = 5 + Math.floor((t - R.choc) / 140) % 2;
    montrerAratyrDuel(boss, "duel", ARATYR_DUEL_IMAGES.ruee + image);
    duel.pose = poseParadeDuel(scene, boss, haut, -(Math.floor(t / 70) % 2), 0, 0);
    faireCrepiterDuel(boss, contact, delta);
    if (passeInstant(t, delta, R.choc + 450)) cadrerDuel(scene, boss, "duo", true);
    return;
  }
  if (passeInstant(t, delta, R.pousse)) {
    scene.sonCombat?.("aratyrRacle");
    cadrerDuel(scene, boss, "profil", true);
  }
  // Il le repousse et recule d’un pas : le joueur glisse en arrière, puis se remet en garde.
  montrerAratyrDuel(boss, "duel", ARATYR_DUEL_IMAGES.ruee + 7);
  duel.pose = poseGardeDuel(boss, -18 * (1 - part(t, R.pousse, R.duel)));
  if (passeInstant(t, delta, R.duel)) {
    changerEtatAratyr(scene, boss, "duel", true);
    duel.hud.setVisible(true);
    commencerPasseDuel(boss, "plongeon", "accroupi");
  }
}

function hurlerFureurAratyr(scene, boss, t, delta) {
  // Gros plan sur Aratyr qui hurle de rage : son cri secoue l’abîme.
  const pieds = boss.y + ARATYR_PIEDS;
  boss.sens = scene.joueur.x < boss.x ? -1 : 1;
  if (t < ARATYR_RUEE.cri) poserAratyr(boss, "attente");
  else poserAratyr(boss, "rugit");
  boss.cadre = { x: boss.x + boss.sens * 30, y: pieds - 250, zoom: 1.35, lenteur: 400 };
  if (passeInstant(t, delta, ARATYR_RUEE.cri)) {
    scene.sonCombat?.("aratyrCriFureur");
    scene.cameras.main.shake(1200, 0.014);
    boss.eclair = 0.45;
    boss.eclairCouleur = ARATYR_VIOLET;
  }
  for (let i = 0; i < 3; i++) {
    if (passeInstant(t, delta, ARATYR_RUEE.cri + i * 380)) ondeAnubis(boss, boss.x, pieds, 600, 900, ARATYR_VIOLET, 0.42);
  }
}

function placerDuelAratyr(scene, boss) {
  // Nouveau plan : le joueur se tient sur la gauche du disque, et Aratyr surgit de loin sur sa droite.
  const abime = boss.abime;
  const joueur = scene.joueur;
  joueur.setPosition(abime.x - 280, abime.y + 60 - CATHEDRALE_PIEDS);
  boss.duel.cote = 1;
  placerAratyrDuel(scene, boss, joueur.x + ARATYR_DUEL_ELAN, -1);
  boss.coupe = true;
}

function placerAratyrDuel(scene, boss, x, sens) {
  // Pose Aratyr à cette abscisse, tourné vers sens. Ses pieds sont 4 pixels plus haut que ceux du joueur :
  // il est dessiné derrière lui, et sa lame semble le traverser.
  boss.x = x;
  boss.y = scene.joueur.y + CATHEDRALE_PIEDS - 4 - ARATYR_PIEDS;
  boss.sens = sens;
}

function limiterAratyrDuel(boss, x) {
  // Garde les pieds d’Aratyr loin du bord du disque : son corps est large.
  const bord = ABIME_BORD.rayonX - ABIME_MARGE_ARATYR.x - 20;
  return Math.max(boss.abime.x - bord, Math.min(boss.abime.x + bord, x));
}

function limiterJoueurDuel(boss, x) {
  // Garde le joueur sur le disque pendant ses glissades et ses reculs.
  const bord = ABIME_BORD.rayonX - 50;
  return Math.max(boss.abime.x - bord, Math.min(boss.abime.x + bord, x));
}

function heurterLamesAratyr(scene, boss, point, force) {
  // Les lames se heurtent : éclair, étincelles, onde au sol et fracas d’acier, d’autant plus forts que force est grande.
  boss.eclair = 0.15 + 0.35 * force;
  boss.eclairCouleur = 0xf2e6ff;
  scene.cameras.main.shake(160 + 240 * force, 0.006 + 0.01 * force);
  semerGrains(boss, point.x, point.y, Math.round(24 + 36 * force), { couleurs: ARATYR_ETINCELLES, force: 260 + 220 * force, duree: 520, taille: 4, gravite: 900 });
  // Seuls les grands chocs font trembler le sol, sous les pieds d’Aratyr : près du joueur, l’onde cacherait ses jambes.
  if (force >= 1) ondeAnubis(boss, boss.x, boss.y + ARATYR_PIEDS, 120 + 120 * force, 520, ARATYR_VIOLET, 0.42);
  scene.sonCombat?.("acier");
  scene.sonCombat?.("aratyrFracas");
  boss.duel.choc = { x: point.x, y: point.y, age: 0, taille: 30 + 30 * force, couleur: 0xe2b8ff };
}

function faireCrepiterDuel(boss, point, delta) {
  // Les lames bloquées crépitent : quelques étincelles jaillissent de temps en temps.
  if (Math.random() < delta / 80) {
    semerGrains(boss, point.x, point.y, 3, { couleurs: ARATYR_ETINCELLES, force: 200, duree: 380, taille: 3, gravite: 700 });
  }
}

// ---------- Déroulé des passes ----------

// Chaque passe du duel a sa fonction, qui joue ses moments les uns après les autres.
const ARATYR_PASSES = {
  plongeon: avancerPlongeonDuel, glissade: avancerGlissadeDuel, croix: avancerCroixDuel,
  brasDeFer: avancerBrasDeFerDuel, tempete: avancerTempeteDuel, charge: avancerChargeDuel,
};

function avancerDuelAratyr(scene, boss, delta) {
  // Fait avancer la passe en cours, puis ses effets et l’affichage du duel.
  // delta est ralenti pendant que la flèche attend : boss.deltaReel garde le temps réel.
  const duel = boss.duel;
  avancerEffetsDuel(scene, boss, delta);
  duel.temps += delta;
  ARATYR_PASSES[duel.passe](scene, boss, duel.temps, delta);
  dessinerHudDuel(scene, boss);
}

function commencerPasseDuel(boss, passe, moment) {
  // Ouvre une passe du duel, à son premier moment.
  boss.duel.passe = passe;
  changerMomentDuel(boss.duel, moment);
}

function changerMomentDuel(duel, moment) {
  // Passe au moment suivant de la passe et remet son chronomètre à zéro.
  duel.moment = moment;
  duel.temps = 0;
}

// ---------- Les flèches à presser ----------

function ouvrirToucheDuel(scene, boss, direction, fenetre, ralenti) {
  // Ralentit le monde et affiche la flèche à presser : « haut », « bas », « gauche » ou « droite ».
  const duel = boss.duel;
  duel.attente = { direction, fenetre, total: fenetre };
  duel.toucheAge = 0;
  duel.touche.setFrame(ARATYR_TOUCHES[direction]).setVisible(true).setAlpha(1);
  duel.ralenti = ralenti;
  // Une touche pressée avant l’apparition de la flèche ne compte pas.
  lireTouchesDuel(scene);
  scene.sonCombat?.("aratyrOeil");
}

function attendreToucheDuel(scene, boss) {
  // Donne la réponse du joueur : null tant qu’il n’a rien pressé et que sa jauge n’est pas vide,
  // true pour la bonne flèche, false pour une autre ou une jauge vide. Le temps se compte hors ralenti.
  const duel = boss.duel;
  const attente = duel.attente;
  attente.fenetre -= boss.deltaReel;
  const pressees = lireTouchesDuel(scene);
  let reponse = null;
  if (pressees.length === 1 && pressees[0] === attente.direction) reponse = true;
  else if (pressees.length > 0 || attente.fenetre <= 0) reponse = false;
  if (reponse !== null) fermerToucheDuel(boss, reponse);
  return reponse;
}

function fermerToucheDuel(boss, reussi) {
  // La flèche passe en or si la réponse est bonne, en rouge sinon. Le monde reprend sa vitesse.
  const duel = boss.duel;
  duel.touche.setFrame(ARATYR_TOUCHES[duel.attente.direction] + (reussi ? 4 : 8));
  duel.toucheAge = 0;
  duel.resultats.push(reussi);
  duel.attente = null;
  duel.ralenti = 1;
}

function lireTouchesDuel(scene) {
  // Donne les directions pressées depuis l’image précédente. Une lettre et sa flèche comptent pour la même direction.
  const touches = scene.touches;
  const directions = [
    ["haut", touches.Z, touches.UP], ["bas", touches.S, touches.DOWN],
    ["gauche", touches.Q, touches.LEFT], ["droite", touches.D, touches.RIGHT],
  ];
  const pressees = [];
  for (const [nom, lettre, fleche] of directions) {
    // Chaque appel efface la pression qu’il lit : les deux doivent avoir lieu, même si la lettre est pressée.
    const lettrePressee = Phaser.Input.Keyboard.JustDown(lettre);
    const flechePressee = Phaser.Input.Keyboard.JustDown(fleche);
    if (lettrePressee || flechePressee) pressees.push(nom);
  }
  return pressees;
}

function flecheVersAratyr(boss) {
  // La flèche qui pointe vers Aratyr, selon le côté où il se tient.
  return boss.duel.cote > 0 ? "droite" : "gauche";
}

function flecheDuCoup(boss, nom) {
  // La flèche qui contre ce coup : « vers » vise Aratyr, « loin » s’en éloigne.
  if (nom === "vers") return flecheVersAratyr(boss);
  if (nom === "loin") return boss.duel.cote > 0 ? "gauche" : "droite";
  return nom;
}

function blesserJoueurDuel(scene, boss) {
  // Le coup d’Aratyr porte : le joueur perd 15 % de sa vie maximale, dans un éclair rouge.
  const duel = boss.duel;
  const joueur = scene.joueur;
  duel.pv = Math.max(0, duel.pv - Math.ceil(joueur.pvMax * ARATYR_DUEL_BLESSURE));
  // Sa vraie vie ne tombe pas à zéro ici, sinon la partie lancerait sa chute ordinaire. La défaite du duel s’en charge.
  joueur.pv = Math.max(1, duel.pv);
  duel.departJoueur = joueur.x;
  boss.eclair = 0.45;
  boss.eclairCouleur = 0xc0182e;
  scene.cameras.main.shake(260, 0.014);
  jouerEffetAratyr(scene, joueur.x, joueur.y + CATHEDRALE_PIEDS - 10, "aratyr-eclat", 3.05);
  scene.sonCombat?.("aratyrTaille");
  scene.sonCombat?.("impact");
}

// ---------- Acte I, l’assaut : le plongeon ----------

function avancerPlongeonDuel(scene, boss, t, delta) {
  // Il s’accroupit, s’envole d’un coup d’ailes, puis plonge sur le joueur, ses lames dressées au-dessus de lui.
  // Flèche du haut : le joueur pare, le repousse et le frappe. Sinon, les lames s’abattent sur lui.
  const P = ARATYR_PLONGEON_DUEL;
  const duel = boss.duel;
  const joueur = scene.joueur;
  const haut = ARATYR_DUEL_COUPS.haut;
  if (duel.moment === "accroupi") {
    poserAratyr(boss, "envol");
    boss.image = t < P.accroupi / 2 ? 0 : 1;
    duel.pose = poseGardeDuel(boss, 0);
    if (t >= P.accroupi) {
      duel.departAratyr = boss.x;
      scene.sonCombat?.("aratyrBrume");
      scene.cameras.main.shake(200, 0.008);
      jouerEffetAratyr(scene, boss.x, boss.y + ARATYR_PIEDS, "aratyr-poussiere", 1.6);
      // Contre-plongée : le joueur en bas de l’image, le ciel au-dessus de lui.
      cadrerDuel(scene, boss, "ciel", true);
      changerMomentDuel(duel, "envol");
    }
    return;
  }
  if (duel.moment === "envol") {
    // Il monte en reculant, ailes battantes. Le joueur lève les yeux et sa lame.
    const monte = adoucir(t / P.envol);
    poserAratyr(boss, "envol");
    boss.image = 4 + Math.floor(t / 90) % 4;
    if (t < 200) boss.image = t < 100 ? 2 : 3;
    boss.hauteur = P.hauteur * monte;
    boss.x = limiterAratyrDuel(boss, duel.departAratyr + duel.cote * 140 * monte);
    duel.pose = poseDuel(boss, -0.9, -1.6, { x: -1, y: -2 }, 0, 0);
    if (t >= P.envol) {
      duel.departAratyr = boss.x;
      ouvrirToucheDuel(scene, boss, "haut", ARATYR_DUEL_FENETRE.assaut, ARATYR_DUEL_RALENTI);
      // La caméra descend et s’approche lentement pendant qu’il tombe au ralenti.
      cadrerDuel(scene, boss, "ciel", false);
      boss.cadre.y += 70;
      boss.cadre.zoom = 1;
      boss.cadre.lenteur = 700;
      changerMomentDuel(duel, "chute");
    }
    return;
  }
  if (duel.moment === "chute") {
    // Il pique sur le joueur, de plus en plus vite, pendant que la flèche attend.
    const tombe = part(t, 0, P.chute);
    poserAratyr(boss, "plonge");
    boss.image = tombe < 0.5 ? 0 : 1;
    boss.hauteur = P.hauteur * (1 - tombe * tombe);
    boss.x = duel.departAratyr + (joueur.x + duel.cote * ARATYR_DUEL_ECART - duel.departAratyr) * tombe;
    duel.pose = poseDuel(boss, -0.9, -1.6, { x: -1, y: -2 }, 0, 0);
    const reponse = attendreToucheDuel(scene, boss);
    if (reponse === true) parerPlongeonDuel(scene, boss);
    if (reponse === false) subirPlongeonDuel(scene, boss);
    return;
  }
  if (duel.moment === "parade") {
    // Les lames grincent l’une contre l’autre, puis le joueur le repousse.
    montrerAratyrDuel(boss, "duel", haut.pare);
    duel.pose = poseParadeDuel(scene, boss, haut, -(Math.floor(t / 70) % 2), 0, 0);
    const contact = pointDuel(boss, haut.contact);
    faireCrepiterDuel(boss, contact, delta);
    if (t > 60) boss.cadre = { x: contact.x, y: contact.y, zoom: 2.1, lenteur: 200 };
    if (t >= P.parade) commencerRepousseDuel(scene, boss);
    return;
  }
  if (duel.moment === "repousse") {
    repousserAratyrDuel(scene, boss, t, P.repousse, ARATYR_DUEL_DISTANCES.repousse, 0);
    if (t >= P.repousse) commencerPasseDuel(boss, "glissade", "elan");
    return;
  }
  if (duel.moment === "touche") {
    // Ses deux lames se sont plantées dans les dalles, devant le joueur blessé. Il les arrache.
    poserAratyr(boss, "plonge");
    boss.image = 3 + Math.floor(t / 220) % 3;
    if (t < 120) boss.image = 2;
    if (t >= P.touche - 260) boss.image = t < P.touche - 130 ? 6 : 7;
    duel.pose = poseBlesseDuel(boss, Math.sin(Math.PI * Math.min(1, t / 420)));
    if (t >= P.touche) {
      if (duel.pv <= 0) {
        commencerEstocAratyr(scene, boss);
        return;
      }
      duel.departAratyr = boss.x;
      cadrerDuel(scene, boss, "profil", true);
      changerMomentDuel(duel, "recul");
    }
    return;
  }
  if (duel.moment === "recul") {
    reculerAratyrDuel(scene, boss, t, P.recul, ARATYR_DUEL_DISTANCES.repousse);
    if (t >= P.recul) commencerPasseDuel(boss, "glissade", "elan");
  }
}

function parerPlongeonDuel(scene, boss) {
  // Il touche terre lames en avant, droit sur la garde levée du joueur : le choc fige l’image.
  const duel = boss.duel;
  const haut = ARATYR_DUEL_COUPS.haut;
  boss.hauteur = 0;
  placerAratyrDuel(scene, boss, scene.joueur.x + duel.cote * ARATYR_DUEL_ECART, -duel.cote);
  montrerAratyrDuel(boss, "duel", haut.pare);
  const contact = pointDuel(boss, haut.contact);
  heurterLamesAratyr(scene, boss, contact, 1);
  frapperImpactDuel(boss, 1);
  jouerEffetAratyr(scene, boss.x, boss.y + ARATYR_PIEDS, "aratyr-poussiere", 1.6);
  boss.cadre = { x: contact.x, y: contact.y, zoom: 2.45, lenteur: 200 };
  boss.coupe = true;
  changerMomentDuel(duel, "parade");
}

function subirPlongeonDuel(scene, boss) {
  // Le joueur n’a pas paré : Aratyr retombe lames plantées devant lui, et le choc le blesse.
  const duel = boss.duel;
  boss.hauteur = 0;
  placerAratyrDuel(scene, boss, scene.joueur.x + duel.cote * ARATYR_DUEL_ECART, -duel.cote);
  blesserJoueurDuel(scene, boss);
  // L’onde reste sous lui : plus large, elle couvrirait les jambes du joueur, filmé de près.
  ondeAnubis(boss, boss.x, boss.y + ARATYR_PIEDS, 200, 700, ARATYR_VIOLET, 0.42);
  jouerEffetAratyr(scene, boss.x, boss.y + ARATYR_PIEDS, "aratyr-poussiere", 1.6);
  cadrerDuel(scene, boss, "joueur", true);
  changerMomentDuel(duel, "touche");
}

function commencerRepousseDuel(scene, boss) {
  // Le joueur le repousse d’un coup d’épée : la passe continue au moment « repousse ».
  const duel = boss.duel;
  duel.frappe = false;
  duel.departAratyr = boss.x;
  cadrerDuel(scene, boss, "profil", true);
  changerMomentDuel(duel, "repousse");
}

function repousserAratyrDuel(scene, boss, t, duree, distance, numero) {
  // Le joueur se fend et frappe : sa lame laisse un sillage. Touché, Aratyr titube et glisse en arrière
  // jusqu’à cette distance du joueur. numero choisit la riposte.
  const duel = boss.duel;
  const coupe = riposterDuel(scene, boss, t, duree, numero);
  if (!duel.frappe && coupe >= 0.5) {
    duel.frappe = true;
    duel.instantFrappe = t;
    duel.departAratyr = boss.x;
    frapperAratyrDuel(scene, boss);
  }
  if (!duel.frappe) return;
  const recul = adoucir((t - duel.instantFrappe) / (duree - duel.instantFrappe));
  const cible = limiterAratyrDuel(boss, scene.joueur.x + duel.cote * distance);
  boss.x = duel.departAratyr + (cible - duel.departAratyr) * recul;
  montrerAratyrDuel(boss, "duel", ARATYR_DUEL_IMAGES.duel + (recul < 0.5 ? 6 : 7));
  if (Math.random() < 0.3) semerGrains(boss, boss.x, boss.y + ARATYR_PIEDS, 2, { couleurs: ARATYR_POUSSIERE, force: 90, angle: -Math.PI / 2, duree: 500, taille: 4 });
}

function reculerAratyrDuel(scene, boss, t, duree, distance) {
  // Aratyr recule en garde jusqu’à cette distance du joueur, depuis duel.departAratyr.
  const duel = boss.duel;
  const cible = limiterAratyrDuel(boss, scene.joueur.x + duel.cote * distance);
  boss.x = duel.departAratyr + (cible - duel.departAratyr) * adoucir(t / duree);
  montrerAratyrDuel(boss, "duel", ARATYR_DUEL_IMAGES.duel + Math.floor(t / 190) % 2);
  duel.pose = poseGardeDuel(boss, 0);
}

function frapperAratyrDuel(scene, boss) {
  // Le coup du joueur touche Aratyr : il recule et des étincelles jaillissent de son armure.
  const point = pointDuel(boss, { x: 214, y: 150 });
  boss.impactTemps = BOSS_REACTION_DUREE;
  boss.impactX = -boss.sens;
  // Les étincelles partent vers son dos, à l’opposé de sa face.
  const arriere = boss.sens < 0 ? 0 : Math.PI;
  semerGrains(boss, point.x, point.y, 26, { couleurs: ARATYR_ETINCELLES, force: 320, angle: arriere, ouverture: 1.6, duree: 460, taille: 4 });
  jouerEffetAratyr(scene, point.x, point.y + 40, "aratyr-eclat", 3.05);
  scene.cameras.main.shake(140, 0.008);
  scene.sonCombat?.("lame");
  scene.sonCombat?.("impact");
  boss.duel.choc = { x: point.x, y: point.y, age: 0, taille: 34, couleur: couleursDuel(scene)[1] };
}

// ---------- Acte I, l’assaut : la glissade ----------

function avancerGlissadeDuel(scene, boss, t, delta) {
  // Il charge le joueur en fauchant à hauteur de poitrine. Flèche du bas : le joueur glisse sur un genou sous sa lame,
  // lui entaille le flanc au passage et se relève derrière lui. Ils échangent leurs places.
  const G = ARATYR_GLISSADE;
  const D = ARATYR_DUEL_DISTANCES;
  const duel = boss.duel;
  const joueur = scene.joueur;
  if (duel.moment === "elan") {
    montrerAratyrDuel(boss, "duel", ARATYR_DUEL_IMAGES.ruee);
    duel.pose = poseGardeDuel(boss, 0);
    if (t >= G.elan) {
      duel.departAratyr = boss.x;
      scene.sonCombat?.("aratyrRacle");
      cadrerDuel(scene, boss, "large", true);
      changerMomentDuel(duel, "charge");
    }
    return;
  }
  if (duel.moment === "charge") {
    // Il fonce de plus en plus vite, puis arme sa fauche dans les derniers pas.
    const course = part(t, 0, G.charge);
    const cible = joueur.x + duel.cote * D.charge;
    boss.x = duel.departAratyr + (cible - duel.departAratyr) * course * course;
    if (t < G.charge - 150) {
      montrerAratyrDuel(boss, "duel", ARATYR_DUEL_IMAGES.ruee + Math.floor(t / 70) % 4);
    } else {
      poserAratyr(boss, "taille");
      boss.image = 1 + Math.min(2, Math.floor((t - G.charge + 150) / 50));
    }
    if (Math.floor(t / 140) !== Math.floor((t - delta) / 140)) scene.sonCombat?.("aratyrPas");
    cadrerDuel(scene, boss, "large", false);
    duel.pose = poseGardeDuel(boss, 0);
    if (t >= G.charge) {
      duel.departAratyr = boss.x;
      ouvrirToucheDuel(scene, boss, "bas", ARATYR_DUEL_FENETRE.assaut, ARATYR_DUEL_RALENTI);
      cadrerDuel(scene, boss, "sol", true);
      changerMomentDuel(duel, "approche");
    }
    return;
  }
  if (duel.moment === "approche") {
    // Sa lame arrive à hauteur de poitrine, au ralenti. Le joueur plie les genoux.
    poserAratyr(boss, "taille");
    boss.image = 3;
    boss.x = duel.departAratyr + (joueur.x + duel.cote * ARATYR_DUEL_ECART - duel.departAratyr) * part(t, 0, G.approche);
    duel.pose = poseDuel(boss, 1, 2.4, { x: -1, y: 4 }, 0, 0);
    const reponse = attendreToucheDuel(scene, boss);
    if (reponse === true) commencerGlissadeDuel(scene, boss);
    if (reponse === false) {
      blesserJoueurDuel(scene, boss);
      cadrerDuel(scene, boss, "joueur", true);
      changerMomentDuel(duel, "touche");
    }
    return;
  }
  if (duel.moment === "glisse") {
    glisserSousAratyr(scene, boss, t);
    if (t >= G.glisse) {
      // Le joueur se relève derrière lui et se retourne. Aratyr, emporté par son élan, se retourne aussi.
      duel.cote = -duel.cote;
      boss.sens = -duel.cote;
      duel.ralenti = 1;
      cadrerDuel(scene, boss, "profil", true);
      changerMomentDuel(duel, "volte");
    }
    return;
  }
  if (duel.moment === "volte") {
    poserAratyr(boss, "taille");
    boss.image = t < G.volte / 2 ? 6 : 7;
    if (t >= G.volte * 0.75) montrerAratyrDuel(boss, "duel", ARATYR_DUEL_IMAGES.duel);
    duel.pose = poseGardeDuel(boss, -12 * (1 - adoucir(t / G.volte)));
    if (t >= G.volte) commencerCroixDuel(scene, boss);
    return;
  }
  if (duel.moment === "touche") {
    // Sa fauche le frappe de plein fouet et le rejette en arrière.
    const [geste, images] = ARATYR_DUEL_COUPS.loin.frappe;
    montrerAratyrDuel(boss, geste, images[t < 140 ? 0 : 1]);
    duel.pose = poseBlesseDuel(boss, Math.sin(Math.PI * Math.min(1, t / 420)));
    reculerJoueurDuel(scene, boss, t, G.touche * 0.6, 60);
    if (t >= G.touche) {
      if (duel.pv <= 0) {
        commencerEstocAratyr(scene, boss);
        return;
      }
      duel.departAratyr = boss.x;
      changerMomentDuel(duel, "recul");
    }
    return;
  }
  if (duel.moment === "recul") {
    reculerAratyrDuel(scene, boss, t, G.recul, ARATYR_DUEL_DISTANCES.croix);
    if (t >= G.recul) commencerCroixDuel(scene, boss);
  }
}

function commencerGlissadeDuel(scene, boss) {
  // Le joueur se jette sous la lame : il glissera jusqu’à 300 pixels derrière Aratyr, au ralenti.
  const duel = boss.duel;
  duel.departJoueur = scene.joueur.x;
  duel.arriveeJoueur = limiterJoueurDuel(boss, boss.x + duel.cote * ARATYR_DUEL_DISTANCES.glissade);
  duel.departAratyr = boss.x;
  duel.frappe = false;
  duel.ralenti = 0.4;
  scene.sonCombat?.("aratyrTaille");
  cadrerDuel(scene, boss, "profil", true);
  boss.cadre.zoom = 1.15;
  changerMomentDuel(duel, "glisse");
}

function glisserSousAratyr(scene, boss, t) {
  // Le joueur glisse sur un genou, de moins en moins vite. Sa lame part de derrière lui et remonte
  // dans le flanc d’Aratyr au moment où il passe dessous. Aratyr achève sa fauche dans le vide.
  const G = ARATYR_GLISSADE;
  const duel = boss.duel;
  const joueur = scene.joueur;
  const avance = Math.min(1, t / G.glisse);
  const freine = 1 - (1 - avance) * (1 - avance);
  joueur.x = duel.departJoueur + (duel.arriveeJoueur - duel.departJoueur) * freine;
  poserAratyr(boss, "taille");
  boss.image = avance < 0.4 ? 4 : 5;
  boss.x = limiterAratyrDuel(boss, duel.departAratyr - duel.cote * 60 * adoucir(avance));
  const coupe = adoucir((avance - 0.25) / 0.35);
  const depart = 2.5;
  const angle = depart + (-1.3 - depart) * coupe;
  const pose = poseDuel(boss, angle * 0.75, angle, { x: -3, y: 7 }, 0, 7);
  duel.pose = pose;
  if (coupe > 0 && avance < 0.85) {
    const epaule = positionEpaule(scene, pose, vuesCorps.cote);
    const rayon = longueurBras + longueurLame(scene);
    dessinerSillageDuel(boss, epaule, versCoteDuel(duel, depart), versCoteDuel(duel, angle), rayon, couleursDuel(scene), 1 - part(avance, 0.6, 0.85));
  }
  // Au moment où il passe sous Aratyr, sa lame le touche : l’image se fige.
  if (!duel.frappe && (boss.x - joueur.x) * duel.cote <= 0) {
    duel.frappe = true;
    frapperAratyrDuel(scene, boss);
    frapperImpactDuel(boss, 0.8);
  }
  if (Math.random() < 0.5) {
    const pieds = joueur.y + CATHEDRALE_PIEDS;
    semerGrains(boss, joueur.x - duel.cote * 10, pieds, 2, { couleurs: ARATYR_POUSSIERE, force: 120, angle: duel.cote > 0 ? Math.PI + 0.4 : -0.4, ouverture: 0.6, duree: 500, taille: 4 });
  }
}

function reculerJoueurDuel(scene, boss, t, duree, distance) {
  // Le joueur, frappé, est rejeté de cette distance loin d’Aratyr, depuis duel.departJoueur.
  const duel = boss.duel;
  const cible = limiterJoueurDuel(boss, duel.departJoueur - duel.cote * distance);
  scene.joueur.x = duel.departJoueur + (cible - duel.departJoueur) * adoucir(t / duree);
}

// ---------- Acte I, l’assaut : la croix ----------

function commencerCroixDuel(scene, boss) {
  // Gros plan sur son œil, qui s’embrase : il va abattre ses deux lames en croix.
  allumerOeilDuel(boss);
  montrerAratyrDuel(boss, "duel", ARATYR_DUEL_IMAGES.duel);
  cadrerDuel(scene, boss, "oeil", true);
  scene.sonCombat?.("aratyrOeil");
  commencerPasseDuel(boss, "croix", "regard");
}

function avancerCroixDuel(scene, boss, t, delta) {
  // Il fixe le joueur, puis bondit et abat ses deux lames en croix. Flèche tournée vers lui : le joueur pare,
  // et leurs lames restent bloquées. Sinon, la croix le frappe, et Aratyr se rue aussitôt sur sa garde.
  const C = ARATYR_CROIX_DUEL;
  const duel = boss.duel;
  const joueur = scene.joueur;
  const haut = ARATYR_DUEL_COUPS.haut;
  if (duel.moment === "regard") {
    montrerAratyrDuel(boss, "duel", ARATYR_DUEL_IMAGES.duel + Math.floor(t / 190) % 2);
    duel.pose = poseGardeDuel(boss, 0);
    if (t >= C.regard) {
      duel.departAratyr = boss.x;
      scene.sonCombat?.("aratyrBrume");
      cadrerDuel(scene, boss, "duo", true);
      changerMomentDuel(duel, "bond");
    }
    return;
  }
  if (duel.moment === "bond") {
    // Il bondit vers le joueur en levant ses deux lames.
    const bond = adoucir(t / C.bond);
    poserAratyr(boss, "croix");
    boss.image = 1 + Math.min(2, Math.floor(bond * 3));
    boss.x = duel.departAratyr + (joueur.x + duel.cote * ARATYR_DUEL_ECART - duel.departAratyr) * bond;
    boss.hauteur = 70 * Math.sin(Math.PI * bond);
    duel.pose = poseGardeDuel(boss, 0);
    if (t >= C.bond) {
      boss.hauteur = 0;
      boss.x = joueur.x + duel.cote * ARATYR_DUEL_ECART;
      ouvrirToucheDuel(scene, boss, flecheVersAratyr(boss), ARATYR_DUEL_FENETRE.assaut, ARATYR_DUEL_RALENTI);
      cadrerDuel(scene, boss, "lames", true, pointDuel(boss, haut.contact));
      changerMomentDuel(duel, "croix");
    }
    return;
  }
  if (duel.moment === "croix") {
    poserAratyr(boss, "croix");
    boss.image = 3;
    duel.pose = poseGardeDuel(boss, 0);
    const reponse = attendreToucheDuel(scene, boss);
    if (reponse === true) {
      // Le joueur pare : leurs lames se bloquent, et le bras de fer commence.
      const contact = pointDuel(boss, haut.contact);
      heurterLamesAratyr(scene, boss, contact, 1);
      frapperImpactDuel(boss, 1);
      commencerBrasDeFerDuel(scene, boss);
    }
    if (reponse === false) {
      blesserJoueurDuel(scene, boss);
      cadrerDuel(scene, boss, "joueur", true);
      changerMomentDuel(duel, "touche");
    }
    return;
  }
  if (duel.moment === "touche") {
    // La croix le frappe et le rejette en arrière.
    poserAratyr(boss, "croix");
    boss.image = t < 140 ? 4 : 5;
    duel.pose = poseBlesseDuel(boss, Math.sin(Math.PI * Math.min(1, t / 420)));
    reculerJoueurDuel(scene, boss, t, C.touche * 0.6, 50);
    if (t >= C.touche) {
      if (duel.pv <= 0) {
        commencerEstocAratyr(scene, boss);
        return;
      }
      duel.departAratyr = boss.x;
      changerMomentDuel(duel, "ruee");
    }
    return;
  }
  if (duel.moment === "ruee") {
    // Il le suit d’un bond et abat de nouveau ses lames sur sa garde.
    boss.x = duel.departAratyr + (joueur.x + duel.cote * ARATYR_DUEL_ECART - duel.departAratyr) * adoucir(t / C.ruee);
    montrerAratyrDuel(boss, "duel", ARATYR_DUEL_IMAGES.ruee + 3);
    duel.pose = poseGardeDuel(boss, 0);
    if (t >= C.ruee) {
      boss.x = joueur.x + duel.cote * ARATYR_DUEL_ECART;
      heurterLamesAratyr(scene, boss, pointDuel(boss, haut.contact), 0.8);
      commencerBrasDeFerDuel(scene, boss);
    }
  }
}

// ---------- Acte II, le bras de fer ----------

function commencerBrasDeFerDuel(scene, boss) {
  // Leurs lames restent bloquées : la barre d’espace apparaît. La force du joueur part un peu sous la moitié.
  const duel = boss.duel;
  const haut = ARATYR_DUEL_COUPS.haut;
  placerAratyrDuel(scene, boss, scene.joueur.x + duel.cote * ARATYR_DUEL_ECART, -duel.cote);
  montrerAratyrDuel(boss, "duel", ARATYR_DUEL_IMAGES.ruee + 4);
  duel.force = ARATYR_BRAS_DE_FER.depart;
  duel.appui = 0;
  duel.plan = -1;
  duel.espace.setVisible(true).setFrame(0).setAlpha(1);
  // Une pression d’Espace faite avant le bras de fer ne compte pas.
  Phaser.Input.Keyboard.JustDown(duel.toucheEspace);
  scene.sonCombat?.("aratyrRacle");
  cadrerDuel(scene, boss, "lames", true, pointDuel(boss, haut.contact));
  commencerPasseDuel(boss, "brasDeFer", "verrou");
}

function avancerBrasDeFerDuel(scene, boss, t, delta) {
  // Aratyr pèse sur la garde du joueur et lui retire de la force chaque seconde. Chaque appui sur Espace lui en rend.
  // À pleine force, le joueur le repousse et le frappe. À bout de force, ou trop tard, les lames s’abattent sur lui.
  const B = ARATYR_BRAS_DE_FER;
  const duel = boss.duel;
  const haut = ARATYR_DUEL_COUPS.haut;
  const contact = pointDuel(boss, haut.contact);
  if (duel.moment === "verrou") {
    if (Phaser.Input.Keyboard.JustDown(duel.toucheEspace)) {
      duel.force += B.poussee;
      duel.appui = 90;
      semerGrains(boss, contact.x, contact.y, 5, { couleurs: ARATYR_ETINCELLES, force: 240, duree: 380, taille: 3, gravite: 700 });
    }
    duel.force -= B.pression * delta / 1000;
    duel.appui = Math.max(0, duel.appui - delta);
    let image = 5 + Math.floor(t / 140) % 2;
    if (t < 160) image = 4;
    montrerAratyrDuel(boss, "duel", ARATYR_DUEL_IMAGES.ruee + image);
    // Le joueur plie sous le poids quand sa force baisse, et avance quand elle monte.
    const force = Math.max(0, Math.min(1, duel.force));
    duel.pose = poseParadeDuel(scene, boss, haut, -(Math.floor(t / 60) % 2), -14 + 24 * force, Math.round(4 * (1 - force)));
    faireCrepiterDuel(boss, contact, delta);
    filmerBrasDeFer(scene, boss, t, contact);
    if (Math.floor(t / 250) !== Math.floor((t - delta) / 250)) scene.cameras.main.shake(250, 0.003 + 0.006 * part(t, 0, B.duree));
    if (duel.force >= 1) gagnerBrasDeFer(scene, boss, contact);
    else if (duel.force <= 0 || t >= B.duree) perdreBrasDeFer(scene, boss);
    return;
  }
  if (duel.moment === "victoire") {
    repousserAratyrDuel(scene, boss, t, B.issue, ARATYR_DUEL_DISTANCES.repousse - 80, 1);
    if (t >= B.issue) commencerTempeteDuel(scene, boss);
    return;
  }
  if (duel.moment === "defaite") {
    // Ses lames écrasent la garde du joueur et le repoussent violemment.
    montrerAratyrDuel(boss, "duel", ARATYR_DUEL_IMAGES.ruee + 7);
    duel.pose = poseBlesseDuel(boss, Math.sin(Math.PI * Math.min(1, t / 420)));
    reculerJoueurDuel(scene, boss, t, B.issue * 0.6, 70);
    if (t >= B.issue) {
      if (duel.pv <= 0) {
        commencerEstocAratyr(scene, boss);
        return;
      }
      commencerTempeteDuel(scene, boss);
    }
  }
}

function filmerBrasDeFer(scene, boss, t, contact) {
  // Change de plan toutes les 900 ms : les lames, son œil, le visage du joueur, puis les deux combattants.
  // La caméra s’approche un peu plus à chaque instant, comme la tension qui monte.
  const B = ARATYR_BRAS_DE_FER;
  const duel = boss.duel;
  const plans = ["lames", "oeil", "visage", "duo"];
  const plan = Math.floor(t / B.plan) % plans.length;
  if (plan !== duel.plan) {
    duel.plan = plan;
    cadrerDuel(scene, boss, plans[plan], true, contact);
    duel.zoomPlan = boss.cadre.zoom;
  }
  boss.cadre.zoom = duel.zoomPlan * (1 + 0.2 * part(t, 0, B.duree));
}

function gagnerBrasDeFer(scene, boss, contact) {
  // Le joueur repousse les lames d’Aratyr d’un seul élan : le choc fige l’image, puis il le frappe.
  const duel = boss.duel;
  duel.resultats.push(true);
  duel.espace.setFrame(2);
  heurterLamesAratyr(scene, boss, contact, 1.2);
  frapperImpactDuel(boss, 1.3);
  commencerRepousseDuel(scene, boss);
  changerMomentDuel(duel, "victoire");
}

function perdreBrasDeFer(scene, boss) {
  // Le joueur cède : les lames d’Aratyr s’abattent sur lui.
  const duel = boss.duel;
  duel.resultats.push(false);
  duel.espace.setFrame(3);
  blesserJoueurDuel(scene, boss);
  scene.sonCombat?.("aratyrFracas");
  cadrerDuel(scene, boss, "joueur", true);
  changerMomentDuel(duel, "defaite");
}

// ---------- Acte III, la tempête ----------

function commencerTempeteDuel(scene, boss) {
  // La barre d’espace disparaît : Aratyr enchaîne quatre coups, de plus en plus vite.
  const duel = boss.duel;
  duel.espace.setVisible(false);
  duel.coup = 0;
  duel.departAratyr = boss.x;
  scene.sonCombat?.("aratyrCriFureur");
  commencerPasseDuel(boss, "tempete", "elan");
}

function avancerTempeteDuel(scene, boss, t, delta) {
  // Chaque coup : il revient au contact en armant son geste, la flèche apparaît, puis il frappe.
  // Bonne flèche : le joueur pare ou esquive, et le coup suivant arrive aussitôt. Sinon, le coup le blesse.
  // Après le quatrième coup, un dernier choc les projette chacun à un bout du disque.
  const T = ARATYR_TEMPETE;
  const duel = boss.duel;
  const joueur = scene.joueur;
  const nom = ARATYR_TEMPETE_COUPS[Math.min(duel.coup, ARATYR_TEMPETE_COUPS.length - 1)];
  const coup = ARATYR_DUEL_COUPS[nom];
  if (duel.moment === "elan") {
    const [geste, images] = coup.elan;
    montrerAratyrDuel(boss, geste, images[Math.min(2, Math.floor(t / (T.elan / 3)))]);
    boss.x = duel.departAratyr + (joueur.x + duel.cote * ARATYR_DUEL_ECART - duel.departAratyr) * adoucir(t / T.elan);
    duel.pose = poseGardeDuel(boss, 0);
    if (t >= T.elan) {
      boss.x = joueur.x + duel.cote * ARATYR_DUEL_ECART;
      ouvrirToucheDuel(scene, boss, flecheDuCoup(boss, nom), ARATYR_DUEL_FENETRE.tempete[duel.coup], 0.2);
      const plan = ARATYR_TEMPETE_PLANS[duel.coup];
      if (coup.contact) cadrerDuel(scene, boss, plan, true, pointDuel(boss, coup.contact));
      else cadrerDuel(scene, boss, "joueur", true);
      duel.zoomPlan = boss.cadre.zoom;
      changerMomentDuel(duel, "attente");
    }
    return;
  }
  if (duel.moment === "attente") {
    const [geste, images] = coup.elan;
    montrerAratyrDuel(boss, geste, images[2]);
    duel.pose = poseGardeDuel(boss, 0);
    const reponse = attendreToucheDuel(scene, boss);
    if (reponse === true) parerTempeteDuel(scene, boss, coup);
    if (reponse === false) {
      blesserJoueurDuel(scene, boss);
      changerMomentDuel(duel, "touche");
    }
    return;
  }
  if (duel.moment === "pare") {
    // Il pare, ou recule d’un bond hors de portée. La caméra, poussée par le choc, revient en place.
    if (coup.contact) {
      montrerAratyrDuel(boss, "duel", coup.pare);
      duel.pose = poseParadeDuel(scene, boss, coup, 0, 0, 0);
    } else {
      const [geste, images] = coup.frappe;
      montrerAratyrDuel(boss, geste, images[t < T.pare / 2 ? 0 : 1]);
      duel.pose = poseEsquiveDuel(boss, 0);
      reculerJoueurDuel(scene, boss, t, T.pare * 0.7, 80);
    }
    boss.cadre.zoom = duel.zoomPlan;
    if (t >= T.pare) passerCoupTempete(scene, boss);
    return;
  }
  if (duel.moment === "touche") {
    const [geste, images] = coup.frappe;
    montrerAratyrDuel(boss, geste, images[t < 140 ? 0 : 1]);
    duel.pose = poseBlesseDuel(boss, Math.sin(Math.PI * Math.min(1, t / 380)));
    reculerJoueurDuel(scene, boss, t, T.touche * 0.6, 40);
    if (t >= T.touche) {
      if (duel.pv <= 0) {
        commencerEstocAratyr(scene, boss);
        return;
      }
      passerCoupTempete(scene, boss);
    }
    return;
  }
  if (duel.moment === "eclat") {
    // Il abat ses deux lames sur la garde du joueur une dernière fois.
    const haut = ARATYR_DUEL_COUPS.haut;
    montrerAratyrDuel(boss, "duel", haut.pare);
    duel.pose = poseParadeDuel(scene, boss, haut, 0, 0, 0);
    if (t >= T.eclat) separerDuel(scene, boss);
    return;
  }
  if (duel.moment === "separe") {
    // Le choc les projette chacun à un bout du disque, dans une traînée de poussière.
    const glisse = 1 - (1 - Math.min(1, t / T.separe)) ** 2;
    joueur.x = duel.departJoueur + (duel.arriveeJoueur - duel.departJoueur) * glisse;
    boss.x = duel.departAratyr + (duel.arriveeAratyr - duel.departAratyr) * glisse;
    montrerAratyrDuel(boss, "duel", ARATYR_DUEL_IMAGES.duel + (glisse < 0.6 ? 6 : 0));
    duel.pose = poseEsquiveDuel(boss, 0);
    if (Math.random() < 0.6) {
      semerGrains(boss, joueur.x, joueur.y + CATHEDRALE_PIEDS, 1, { couleurs: ARATYR_POUSSIERE, force: 80, angle: -Math.PI / 2, duree: 500, taille: 4 });
      semerGrains(boss, boss.x, boss.y + ARATYR_PIEDS, 2, { couleurs: ARATYR_POUSSIERE, force: 90, angle: -Math.PI / 2, duree: 500, taille: 4 });
    }
    if (t >= T.separe) commencerChargeDuel(scene, boss);
  }
}

function parerTempeteDuel(scene, boss, coup) {
  // Bonne flèche : les lames se heurtent et l’image se fige un instant, ou le joueur esquive sa lame du chaos.
  const duel = boss.duel;
  if (coup.contact) {
    heurterLamesAratyr(scene, boss, pointDuel(boss, coup.contact), 0.6);
    frapperImpactDuel(boss, 0.5);
    // Le choc pousse la caméra vers l’avant d’un coup, puis elle revient.
    boss.cadre.zoom = duel.zoomPlan + 0.3;
    boss.coupe = true;
  } else {
    scene.sonCombat?.("aratyrTaille");
    duel.departJoueur = scene.joueur.x;
  }
  changerMomentDuel(duel, "pare");
}

function passerCoupTempete(scene, boss) {
  // Passe au coup suivant de la tempête, ou au dernier choc après le quatrième.
  const duel = boss.duel;
  duel.coup++;
  duel.departAratyr = boss.x;
  if (duel.coup < ARATYR_TEMPETE_COUPS.length) {
    changerMomentDuel(duel, "elan");
    return;
  }
  const haut = ARATYR_DUEL_COUPS.haut;
  boss.x = limiterAratyrDuel(boss, scene.joueur.x + duel.cote * ARATYR_DUEL_ECART);
  scene.joueur.x = boss.x - duel.cote * ARATYR_DUEL_ECART;
  const contact = pointDuel(boss, haut.contact);
  heurterLamesAratyr(scene, boss, contact, 1.2);
  frapperImpactDuel(boss, 1.2);
  cadrerDuel(scene, boss, "lames", true, contact);
  changerMomentDuel(duel, "eclat");
}

function separerDuel(scene, boss) {
  // Prépare la séparation : le joueur glisse jusqu’à son bout du disque, Aratyr jusqu’à l’autre.
  const duel = boss.duel;
  const D = ARATYR_DUEL_DISTANCES;
  duel.departJoueur = scene.joueur.x;
  duel.departAratyr = boss.x;
  duel.arriveeJoueur = boss.abime.x - duel.cote * D.bord;
  duel.arriveeAratyr = boss.abime.x + duel.cote * D.bord;
  scene.sonCombat?.("aratyrRacle");
  cadrerDuel(scene, boss, "arene", true);
  changerMomentDuel(duel, "separe");
}

// ---------- La charge croisée ----------

function commencerChargeDuel(scene, boss) {
  // Ils se font face, chacun à un bout du disque. Plus un bruit : la charge croisée va commencer.
  cadrerDuel(scene, boss, "arene", true);
  commencerPasseDuel(boss, "charge", "silence");
}

function avancerChargeDuel(scene, boss, t, delta) {
  // Plan large, puis son œil, puis le visage du joueur. Ils foncent l’un vers l’autre et la flèche apparaît
  // quand ils vont se rencontrer : la bonne flèche les fait se croiser d’un seul coup (aratyr-fins.js).
  // Sinon, la lame d’Aratyr le touche au passage, ils se retournent, et la charge recommence.
  const C = ARATYR_CHARGE;
  const duel = boss.duel;
  const joueur = scene.joueur;
  if (duel.moment === "silence" || duel.moment === "regard" || duel.moment === "souffle") {
    montrerAratyrDuel(boss, "duel", ARATYR_DUEL_IMAGES.duel + Math.floor(boss.age / 300) % 2);
    duel.pose = poseGardeDuel(boss, 0);
    if (duel.moment === "souffle") duel.pose = poseDuel(boss, 2.1, 2.7, { x: 3, y: 3 }, 0, 5);
  }
  if (duel.moment === "silence" && t >= C.silence) {
    allumerOeilDuel(boss);
    scene.sonCombat?.("aratyrOeil");
    cadrerDuel(scene, boss, "oeil", true);
    changerMomentDuel(duel, "regard");
    return;
  }
  if (duel.moment === "regard" && t >= C.regard) {
    cadrerDuel(scene, boss, "visage", true);
    changerMomentDuel(duel, "souffle");
    return;
  }
  if (duel.moment === "souffle" && t >= C.souffle) {
    scene.sonCombat?.("aratyrRacle");
    cadrerDuel(scene, boss, "large", true);
    changerMomentDuel(duel, "course");
    return;
  }
  if (duel.moment === "course") {
    courirChargeDuel(scene, boss, t, delta);
    if (Math.abs(boss.x - joueur.x) <= C.rencontre) {
      ouvrirToucheDuel(scene, boss, flecheVersAratyr(boss), ARATYR_DUEL_FENETRE.charge, ARATYR_DUEL_RALENTI);
      cadrerDuel(scene, boss, "duo", true);
      changerMomentDuel(duel, "croisement");
    }
    return;
  }
  if (duel.moment === "croisement") {
    courirChargeDuel(scene, boss, t, delta);
    const reponse = attendreToucheDuel(scene, boss);
    if (reponse === true) commencerFinAratyr(scene, boss);
    if (reponse === false) croiserSansFrapper(scene, boss);
    return;
  }
  if (duel.moment === "fauche") {
    // Le joueur titube, touché, pendant qu’Aratyr achève sa fauche.
    poserAratyr(boss, "taille");
    boss.image = 5;
    duel.pose = poseBlesseDuel(boss, Math.sin(Math.PI * Math.min(1, t / 420)));
    if (t >= C.touche) {
      if (duel.pv <= 0) {
        commencerEstocAratyr(scene, boss);
        return;
      }
      // Ils se retournent l’un vers l’autre et reculent chacun jusqu’à un bord du disque.
      duel.cote = -duel.cote;
      boss.sens = -duel.cote;
      duel.departJoueur = joueur.x;
      duel.departAratyr = boss.x;
      duel.arriveeJoueur = boss.abime.x - duel.cote * ARATYR_DUEL_DISTANCES.bord;
      duel.arriveeAratyr = boss.abime.x + duel.cote * ARATYR_DUEL_DISTANCES.bord;
      cadrerDuel(scene, boss, "arene", true);
      changerMomentDuel(duel, "retour");
    }
    return;
  }
  if (duel.moment === "retour") {
    const recul = adoucir(t / C.retour);
    joueur.x = duel.departJoueur + (duel.arriveeJoueur - duel.departJoueur) * recul;
    boss.x = duel.departAratyr + (duel.arriveeAratyr - duel.departAratyr) * recul;
    montrerAratyrDuel(boss, "duel", ARATYR_DUEL_IMAGES.duel + Math.floor(t / 190) % 2);
    duel.pose = poseGardeDuel(boss, 0);
    if (t >= C.retour) {
      scene.sonCombat?.("aratyrRacle");
      cadrerDuel(scene, boss, "large", true);
      changerMomentDuel(duel, "course");
    }
  }
}

function courirChargeDuel(scene, boss, t, delta) {
  // Ils courent l’un vers l’autre, lame en arrière. La poussière vole sous leurs pas.
  const C = ARATYR_CHARGE;
  const duel = boss.duel;
  const joueur = scene.joueur;
  joueur.x += duel.cote * C.vitesse * delta;
  boss.x -= duel.cote * C.vitesse * delta;
  montrerAratyrDuel(boss, "duel", ARATYR_DUEL_IMAGES.ruee + Math.floor(t / 85) % 4);
  duel.pose = poseDuel(boss, 2.1, 2.7, { x: 3, y: 1 }, 0, 1 + Math.floor(t / 40) % 15);
  if (Math.floor(t / 170) !== Math.floor((t - delta) / 170)) scene.sonCombat?.("aratyrPas");
  if (Math.random() < delta / 40) {
    semerGrains(boss, joueur.x, joueur.y + CATHEDRALE_PIEDS, 1, { couleurs: ARATYR_POUSSIERE, force: 60, angle: -Math.PI / 2, duree: 400, taille: 3 });
    semerGrains(boss, boss.x, boss.y + ARATYR_PIEDS, 2, { couleurs: ARATYR_POUSSIERE, force: 80, angle: -Math.PI / 2, duree: 500, taille: 4 });
  }
}

function croiserSansFrapper(scene, boss) {
  // Mauvaise flèche ou trop tard : ils se croisent, mais c’est la lame d’Aratyr qui porte.
  const duel = boss.duel;
  const joueur = scene.joueur;
  const milieu = (joueur.x + boss.x) / 2;
  joueur.x = limiterJoueurDuel(boss, milieu + duel.cote * 150);
  boss.x = limiterAratyrDuel(boss, milieu - duel.cote * 190);
  blesserJoueurDuel(scene, boss);
  cadrerDuel(scene, boss, "profil", true);
  changerMomentDuel(duel, "fauche");
}

// ---------- Effets du duel ----------

function avancerEffetsDuel(scene, boss, delta) {
  // Fait vivre ce qui accompagne le duel : image d’impact, étoile du dernier choc, trait de la charge croisée
  // et œil embrasé. Règle enfin la vitesse du monde pour l’image suivante : figée pendant un impact.
  const duel = boss.duel;
  duel.toucheAge += boss.deltaReel;
  avancerImpactDuel(scene, boss);
  dessinerChocDuel(boss, delta);
  dessinerTraitDuel(boss, delta);
  dessinerOeilDuel(boss, delta);
  boss.ralenti = duel.ralenti;
  if (duel.impact && duel.impact.age < duel.impact.fige) boss.ralenti = 0;
}

function frapperImpactDuel(boss, force) {
  // Déclenche une image d’impact : le jeu se fige, l’image passe en négatif, puis en violet pour les grands chocs.
  // force vaut 0,5 pour une parade de la tempête, 1 pour un grand choc et 2 pour la charge croisée.
  let violet = 0;
  if (force >= 0.8) violet = 40 + 80 * force;
  boss.duel.impact = { age: 0, negatif: 30 + 40 * force, violet, fige: 50 + 100 * force };
}

function avancerImpactDuel(scene, boss) {
  // Pose sur la toile du jeu le filtre qui correspond à l’âge de l’impact, compté en temps réel, puis le retire.
  const impact = boss.duel.impact;
  let filtre = "";
  if (impact) {
    impact.age += boss.deltaReel;
    if (impact.age < impact.negatif) filtre = ARATYR_FILTRES_IMPACT.negatif;
    else if (impact.age < impact.negatif + impact.violet) filtre = ARATYR_FILTRES_IMPACT.violet;
    if (impact.age >= Math.max(impact.fige, impact.negatif + impact.violet)) boss.duel.impact = null;
  }
  // La toile n’est modifiée que si le filtre change.
  if (scene.game.canvas.style.filter !== filtre) scene.game.canvas.style.filter = filtre;
}

function dessinerChocDuel(boss, delta) {
  // Une étoile de lumière marque un instant l’endroit du dernier choc.
  const choc = boss.duel.choc;
  if (!choc) return;
  choc.age += delta;
  const avance = choc.age / 240;
  if (avance >= 1) {
    boss.duel.choc = null;
    return;
  }
  etoileArme(boss.dessin, choc.x, choc.y, 0.4, choc.taille * (1 - 0.5 * avance), choc.couleur, 1 - avance);
}

function dessinerTraitDuel(boss, delta) {
  // Le trait de lumière laissé par la charge croisée, à hauteur de poitrine : il s’étire, s’amincit, puis s’efface.
  const trait = boss.duel.trait;
  if (!trait) return;
  trait.age += delta;
  const avance = trait.age / trait.duree;
  if (avance >= 1) {
    boss.duel.trait = null;
    return;
  }
  const epaisseur = Math.max(1, Math.round(8 * (1 - avance)));
  const demi = Math.round(trait.longueur / 2 * (0.5 + 0.5 * Math.min(1, trait.age / 120)));
  boss.dessin.fillStyle(ARATYR_VIOLET, 0.6 * (1 - avance));
  boss.dessin.fillRect(trait.x - demi, Math.round(trait.y - epaisseur * 2), demi * 2, epaisseur * 4);
  boss.dessin.fillStyle(0xffffff, 1 - avance);
  boss.dessin.fillRect(trait.x - demi, Math.round(trait.y - epaisseur / 2), demi * 2, epaisseur);
}

function allumerOeilDuel(boss) {
  // Son œil va s’embraser pendant 700 ms.
  boss.duel.regard = { age: 0 };
}

function dessinerOeilDuel(boss, delta) {
  // Son œil s’embrase : un trait de lumière horizontal le traverse, grandit, puis s’éteint.
  const regard = boss.duel.regard;
  if (!regard) return;
  regard.age += delta;
  const avance = regard.age / 700;
  if (avance >= 1) {
    boss.duel.regard = null;
    return;
  }
  const oeil = oeilAratyrDuel(boss);
  const force = Math.sin(Math.PI * avance);
  const longueur = Math.round(8 + 60 * force);
  boss.dessin.fillStyle(ARATYR_VIOLET, 0.5 * force);
  boss.dessin.fillRect(oeil.x - longueur, oeil.y - 2, longueur * 2, 4);
  boss.dessin.fillStyle(0xffffff, force);
  boss.dessin.fillRect(Math.round(oeil.x - longueur / 2), oeil.y - 1, longueur, 2);
  etoileArme(boss.dessin, oeil.x, oeil.y, 0, 6 + 10 * force, 0xe2b8ff, force);
}

function oeilAratyrDuel(boss) {
  // Place son œil dans le jeu, d’après l’image du duel qu’il montre. Pour un autre geste, l’œil de sa garde sert.
  let oeil = ARATYR_OEIL_DUEL[8];
  if (boss.geste === "duel" && ARATYR_OEIL_DUEL[boss.image]) oeil = ARATYR_OEIL_DUEL[boss.image];
  return { x: Math.round(boss.x + boss.sens * oeil.x), y: Math.round(boss.y + ARATYR_PIEDS + oeil.y) };
}

// ---------- Mise en scène ----------

function montrerAratyrDuel(boss, geste, image) {
  // Montre une image précise d’un de ses gestes. placerAratyr la pose ensuite sur ses pieds.
  poserAratyr(boss, geste);
  boss.image = image;
}

function pointDuel(boss, point) {
  // Place dans le jeu un point des cases du duel, larges de 384 pixels, où Aratyr regarde vers la droite.
  return {
    x: boss.x + boss.sens * (point.x - 192) * ARATYR_ECHELLE,
    y: boss.y + ARATYR_PIEDS + (point.y - 232) * ARATYR_ECHELLE,
  };
}

function cadrerDuel(scene, boss, plan, coupe, point) {
  // Place la caméra sur l’un des plans du duel. coupe y passe d’un coup, comme un montage de cinéma.
  // « profil » montre les deux combattants, « large » davantage autour d’eux, « arene » tout le disque,
  // « duo » les deux de plus près, « contre » le buste d’Aratyr, « oeil » son œil en très gros plan,
  // « joueur » le joueur de près, « visage » le visage du joueur, « ciel » le joueur en bas avec le ciel au-dessus,
  // « sol » le joueur au ras des dalles, et « lames » le point où les lames se croisent.
  const joueur = scene.joueur;
  const cote = boss.duel.cote;
  const pieds = joueur.y + CATHEDRALE_PIEDS;
  const milieu = (joueur.x + boss.x) / 2;
  let cadre = { x: milieu, y: pieds - 150, zoom: 1, lenteur: 260 };
  if (plan === "large") cadre = { x: milieu, y: pieds - 170, zoom: 0.9, lenteur: 150 };
  if (plan === "arene") cadre = { x: boss.abime.x, y: pieds - 170, zoom: 0.8, lenteur: 300 };
  if (plan === "duo") cadre = { x: milieu, y: pieds - 170, zoom: 1.4, lenteur: 260 };
  if (plan === "contre") cadre = { x: boss.x + boss.sens * 10, y: pieds - 200, zoom: 1.4, lenteur: 260 };
  if (plan === "joueur") cadre = { x: joueur.x + cote * 30, y: joueur.y - 10, zoom: 1.9, lenteur: 200 };
  if (plan === "visage") cadre = { x: joueur.x + cote * 8, y: joueur.y - 22, zoom: 2.8, lenteur: 300 };
  if (plan === "ciel") cadre = { x: joueur.x + cote * 80, y: pieds - 300, zoom: 0.85, lenteur: 200 };
  if (plan === "sol") cadre = { x: joueur.x + cote * 80, y: pieds - 60, zoom: 1.7, lenteur: 200 };
  if (plan === "lames") cadre = { x: point.x, y: point.y, zoom: 2.1, lenteur: 200 };
  if (plan === "oeil") {
    const oeil = oeilAratyrDuel(boss);
    cadre = { x: oeil.x - boss.sens * 20, y: oeil.y + 10, zoom: 2.6, lenteur: 300 };
  }
  boss.cadre = cadre;
  if (coupe) boss.coupe = true;
}

function couleursDuel(scene) {
  // Reprend les deux couleurs des coups de l’épée équipée, ou celles de l’épée de départ.
  const arme = scene.lameEquipee;
  if (arme && couleursCoups[arme.id]) return couleursCoups[arme.id];
  if (arme && couleursCoups[arme.modele]) return couleursCoups[arme.modele];
  return couleursCoups.epee;
}

function dessinerSillageDuel(boss, centre, depart, angle, rayon, couleurs, opacite) {
  // Dessine le sillage de la lame du joueur autour de son épaule, depuis l’angle de départ jusqu’à celui atteint.
  // Il est fin à son début et épais près de la lame : un halo, un bord coloré, puis un filet blanc.
  const balayage = angle - depart;
  const couches = [[22, couleurs[0], 0.5], [10, couleurs[1], 0.85], [3, 0xffffea, 1]];
  for (const [epaisseur, couleur, force] of couches) {
    const points = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const a = depart + balayage * t;
      const interieur = rayon - epaisseur * t;
      points.push({ x: centre.x + Math.cos(a) * rayon, y: centre.y + Math.sin(a) * rayon });
      points.unshift({ x: centre.x + Math.cos(a) * interieur, y: centre.y + Math.sin(a) * interieur });
    }
    boss.dessin.fillStyle(couleur, opacite * force);
    boss.dessin.fillPoints(points, true);
  }
}

// ---------- Poses du joueur ----------

function versCoteDuel(duel, angle) {
  // Retourne un angle pris pour un joueur tourné vers la droite quand il regarde vers la gauche.
  if (duel.cote > 0) return angle;
  return Math.PI - angle;
}

function poseDuel(boss, bras, lame, tete, elan, foulee) {
  // Construit la posture du joueur tourné vers duel.cote. foulee choisit une image de la planche de course,
  // 0 le laisse debout. bras et lame sont des angles en radians pour un joueur tourné vers la droite,
  // tete son penché vers l’avant et vers le bas, elan son avancée. Vers la gauche, tout est retourné.
  const duel = boss.duel;
  let planche = "joueur-marche-sans-bras";
  let image = 6;
  if (foulee > 0) {
    planche = "joueur-course-sans-bras";
    image = foulee;
  }
  return {
    vue: "cote", retourne: duel.cote < 0, planche, image,
    angleBras: versCoteDuel(duel, bras), angleLame: versCoteDuel(duel, lame),
    teteX: duel.cote * tete.x, teteY: tete.y, elanX: Math.round(duel.cote * elan), elanY: 0,
  };
}

function poseGardeDuel(boss, elan) {
  // En garde, la lame levée vers Aratyr. Sa tête monte et descend doucement : il reprend son souffle.
  const souffle = Math.floor(boss.age / 450) % 2;
  return poseDuel(boss, 0.5, -0.75, { x: 1, y: souffle }, elan, 0);
}

function poseParadeDuel(scene, boss, coup, tremble, elan, baisse) {
  // Le joueur pare : son bras se place pour le coup, et sa lame croise celle d’Aratyr au point de contact.
  // baisse plie ses jambes sous le poids.
  const pose = poseDuel(boss, coup.bras, 0, { x: coup.tete.x + tremble, y: coup.tete.y + baisse }, elan, 0);
  const main = positionLame(scene, pose);
  const contact = pointDuel(boss, coup.contact);
  pose.angleLame = Math.atan2(contact.y - main.y, contact.x - main.x);
  return pose;
}

function poseEsquiveDuel(boss, recul) {
  // Le joueur recule d’un bond, penché en arrière, la lame toujours tournée vers Aratyr.
  return poseDuel(boss, -0.5, -1, { x: -3, y: 0 }, -80 * recul, 0);
}

function poseBlesseDuel(boss, recul) {
  // Le coup le rejette en arrière : son corps se plie et sa lame retombe.
  return poseDuel(boss, 1, 1.4, { x: -5, y: 1 }, -24 * recul, 0);
}

function poseReposDuel(boss) {
  // Debout, la lame baissée le long du corps : le joueur ne se retourne pas sur Aratyr vaincu.
  return poseDuel(boss, 1.1, 1.45, { x: 0, y: 1 }, 0, 0);
}

function riposterDuel(scene, boss, t, duree, numero) {
  // Le joueur se fend vers Aratyr et le frappe, avec le sillage de sa lame, puis revient à sa place.
  // numero choisit la riposte. Rend l’avancée du coup de lame, de 0 à 1.
  const duel = boss.duel;
  const riposte = ARATYR_RIPOSTES[numero % 2];
  const fente = adoucir(t / (duree * 0.3));
  const retour = adoucir((t - duree * 0.6) / (duree * 0.4));
  const elan = ARATYR_DUEL_FENTE * fente * (1 - retour);
  const coupe = adoucir((t - duree * 0.15) / (duree * 0.25));
  const angle = riposte.depart + (riposte.arrivee - riposte.depart) * coupe;
  const pose = poseDuel(boss, angle * 0.75, angle, { x: 3, y: 0 }, elan, numero % 2 === 0 ? 6 : 14);
  duel.pose = pose;
  if (coupe > 0 && t < duree * 0.75) {
    const epaule = positionEpaule(scene, pose, vuesCorps.cote);
    const rayon = longueurBras + longueurLame(scene);
    const pali = 1 - part(t, duree * 0.4, duree * 0.75);
    dessinerSillageDuel(boss, epaule, versCoteDuel(duel, riposte.depart), versCoteDuel(duel, angle), rayon, couleursDuel(scene), pali);
  }
  return coupe;
}

// ---------- Dessin du joueur et affichage du duel ----------

function tenirJoueurDuel() {
  // Après le dessin normal du joueur, garde l’affichage du duel à sa place et impose au joueur sa pose du duel.
  const duel = this.boss?.duel;
  if (!duel || this.estMort) return;
  placerHudDuel(this, duel);
  if (duel.pose) poserJoueurDuel(this, duel, duel.pose);
}

function poserJoueurDuel(scene, duel, pose) {
  // Dessine le joueur dans sa pose du duel. Seule son épée reste visible : ses autres armes attendent la fin du duel.
  if (!duel.rangees) {
    duel.rangees = [];
    for (const objet of armesHorsDuel(scene)) duel.rangees.push([objet, objet.visible]);
  }
  for (const [objet] of duel.rangees) {
    if (objet.active) objet.setVisible(false);
  }
  scene.trace.clear();
  if (pose.genou) {
    poserJoueurAGenoux(scene, duel);
    return;
  }
  duel.genou.setVisible(false);
  scene.corpsJoueur.setVisible(true);
  dessinerCorps(scene, pose);
  ajusterProfondeur(scene.corpsJoueur, 0);
  const main = positionLame(scene, pose);
  scene.bras.setVisible(true).setFrame(Phaser.Math.Wrap(main.numero, 0, 24)).setPosition(main.brasX, main.brasY);
  // Tourné vers la gauche, l’épée est retournée pour garder son tranchant du même côté.
  scene.epee.setVisible(true).setFlipY(pose.retourne).setRotation(pose.angleLame).setPosition(main.x, main.y);
  ajusterProfondeur(scene.epee, 2);
  ajusterProfondeur(scene.bras, 2.1);
  placerSecondBras(scene, pose);
}

function poserJoueurAGenoux(scene, duel) {
  // Le joueur vaincu tombe à genoux. Son épée lui a échappé : elle gît sur les dalles, derrière lui.
  const joueur = scene.joueur;
  const pieds = joueur.y + CATHEDRALE_PIEDS;
  scene.corpsJoueur.setVisible(false);
  scene.bras.setVisible(false);
  scene.secondBras.setVisible(false);
  duel.genou.setVisible(true).setFlipX(duel.cote < 0).setPosition(joueur.x, pieds + 2);
  ajusterProfondeur(duel.genou, 0);
  scene.epee.setVisible(true).setFlipY(duel.cote < 0).setRotation(versCoteDuel(duel, -0.08)).setPosition(joueur.x - duel.cote * 40, pieds + 8);
  ajusterProfondeur(scene.epee, 0.1);
}

function armesHorsDuel(scene) {
  // Rassemble ce que le joueur porte en plus de son épée : lame jumelle, lames et effets du laser,
  // entailles, lames fantômes et armes des autres familles.
  const armes = [];
  if (scene.lameJumelle) armes.push(scene.lameJumelle);
  if (scene.effetsLaser) armes.push(scene.effetsLaser.image);
  if (scene.lamesLaser) {
    for (const image of scene.lamesLaser) armes.push(image);
  }
  for (const image of scene.entailles) armes.push(image);
  for (const image of scene.fantomes) armes.push(image);
  for (const arme of scene.armesActives) {
    armes.push(arme.image);
    if (arme.garde) armes.push(arme.garde);
  }
  return armes;
}

function rendreArmesDuel(duel) {
  // Rend leur visibilité aux armes cachées pendant le duel.
  if (!duel.rangees) return;
  for (const [objet, visible] of duel.rangees) {
    if (objet.active) objet.setVisible(visible);
  }
  duel.rangees = null;
}

function placerHudDuel(scene, duel) {
  // Le zoom de la caméra agrandit aussi ce qui est fixé à l’écran : l’affichage du duel le compense pour garder sa taille.
  const zoom = scene.cameras.main.zoom;
  const { width: largeur, height: hauteur } = scene.scale;
  duel.hud.setPosition(largeur / 2 - largeur / 2 / zoom, hauteur / 2 - hauteur / 2 / zoom).setScale(1 / zoom);
}

function dessinerHudDuel(scene, boss) {
  // Dessine la flèche à presser et sa jauge de temps, la barre d’espace et la balance du bras de fer,
  // les épreuves des trois actes en haut de l’écran et la vie du joueur en bas.
  const duel = boss.duel;
  const { width: largeur, height: hauteur } = scene.scale;
  const jauge = duel.jauge;
  const haut = Math.round(hauteur * 0.2);
  jauge.clear();
  // La flèche surgit un peu plus grande, puis se pose. Une fois la réponse donnée, elle reste un instant, puis s’efface.
  // Elle est en haut de l’écran : dans chaque plan du duel, le joueur est plus bas. Sa jauge de temps est au-dessus d’elle.
  const surgit = 1 - part(duel.toucheAge, 0, 140);
  duel.touche.setPosition(Math.round(largeur / 2), haut).setScale(2 + surgit);
  if (!duel.attente) duel.touche.setAlpha(1 - part(duel.toucheAge, 250, 450));
  if (duel.attente) {
    const reste = Math.max(0, duel.attente.fenetre / duel.attente.total);
    const x = Math.round(largeur / 2 - 48);
    const y = haut - 54;
    jauge.fillStyle(0x181818, 1).fillRect(x, y, 96, 8);
    jauge.fillStyle(reste > 0.35 ? ARATYR_VIOLET : 0xe04f4f, 1).fillRect(x + 2, y + 2, Math.round(92 * reste), 4);
    jauge.lineStyle(2, 0xbcbcbc, 1).strokeRect(x, y, 96, 8);
  }
  if (duel.espace.visible) dessinerBalanceDuel(scene, duel, haut);
  dessinerEpreuvesDuel(scene, duel);
  // La vie du joueur, à la place habituelle de sa barre, cachée par la bande noire du bas.
  duel.vie.setPosition(20, hauteur - 42);
  dessinerBarreVie(duel.vie, duel.pv, scene.joueur.pvMax);
}

function dessinerBalanceDuel(scene, duel, haut) {
  // La barre d’espace s’enfonce à chaque appui. En dessous, la balance du bras de fer : la force du joueur, dorée,
  // part de son côté de l’écran, et celle d’Aratyr, violette, du sien.
  const { width: largeur } = scene.scale;
  const jauge = duel.jauge;
  const enCours = duel.passe === "brasDeFer" && duel.moment === "verrou";
  if (enCours) duel.espace.setFrame(duel.appui > 0 ? 1 : 0);
  if (!enCours) duel.espace.setAlpha(1 - part(duel.temps, 250, 450));
  duel.espace.setPosition(Math.round(largeur / 2), haut);
  if (!enCours) return;
  const force = Math.max(0, Math.min(1, duel.force));
  const longueur = 220;
  const x = Math.round(largeur / 2 - longueur / 2);
  const y = haut + 46;
  const dore = Math.round((longueur - 4) * force);
  jauge.fillStyle(0x181818, 1).fillRect(x, y, longueur, 12);
  jauge.fillStyle(ARATYR_VIOLET, 1).fillRect(x + 2, y + 2, longueur - 4, 8);
  if (duel.cote > 0) jauge.fillStyle(0xffd36b, 1).fillRect(x + 2, y + 2, dore, 8);
  else jauge.fillStyle(0xffd36b, 1).fillRect(x + longueur - 2 - dore, y + 2, dore, 8);
  jauge.lineStyle(2, 0xbcbcbc, 1).strokeRect(x, y, longueur, 12);
}

function dessinerEpreuvesDuel(scene, duel) {
  // Les épreuves des trois actes et de la charge croisée, dans la bande noire du haut, groupées par acte :
  // dorée si elle est réussie, rouge si elle est ratée, claire pour celle en cours.
  // Une charge croisée ratée recommence : sa case montre alors la dernière tentative.
  const { width: largeur, height: hauteur } = scene.scale;
  const jauge = duel.jauge;
  let total = 0;
  for (const nombre of ARATYR_DUEL_ACTES) total += nombre;
  const largeurTotale = total * 18 + (ARATYR_DUEL_ACTES.length - 1) * 10;
  let x = Math.round(largeur / 2 - largeurTotale / 2);
  const y = Math.round(hauteur * 0.045 - 5);
  let numero = 0;
  for (const nombre of ARATYR_DUEL_ACTES) {
    for (let i = 0; i < nombre; i++) {
      let resultat = duel.resultats[numero];
      if (numero === total - 1 && duel.resultats.length > total) resultat = duel.resultats[duel.resultats.length - 1];
      let couleur = 0x3a2a52;
      if (resultat === true) couleur = 0xffd36b;
      if (resultat === false) couleur = 0xe04f4f;
      if (resultat === undefined && numero === duel.resultats.length) couleur = 0xd7b4ff;
      jauge.fillStyle(couleur, 1).fillRect(x, y, 10, 10);
      jauge.lineStyle(2, 0x6b5a8a, 1).strokeRect(x, y, 10, 10);
      x += 18;
      numero++;
    }
    x += 10;
  }
}
