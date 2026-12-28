// Le Pilon, presse noire de l’armée. Aucun coup ne la blesse : il faut survivre jusqu’à sa surchauffe, puis frapper son cœur. Trois fois.
// Ses six yeux servent de chronomètre : ils s’allument un par un, et la surchauffe suit le dernier.
// boss.etat passe par arrivee, combat, surchauffe, touche puis vaincu. Les ondes sont dans pilon-ondes.js et la clôture dans pilon-arene.js.
// Les distances sont en pixels du terrain, les durées en millisecondes et les angles en radians.
const PILON_COUPS_MORTELS = 3;
const PILON_PV = 300; // Chaque coup au cœur en retire un tiers.
const PILON_DEGATS = { onde: 14, bond: 22, foudre: 14, aimant: 24, cloture: 5 };
const PILON_ECHELLE = 2;
const PILON_PIED = 100; // Du centre du corps jusqu’au sol.
const PILON_PIED_JOUEUR = 40;
const PILON_CASE = { largeur: 208, hauteur: 184, centre: 104, sol: 164 };

// Première image et nombre d’images de chaque geste dans pilon-0.png, pilon-1.png et pilon-2.png.
const PILON_GESTES = {
  repos: [0, 8], montee: [8, 7], tenue: [15, 4], frappe: [19, 2], ecrase: [21, 8], accroupi: [29, 5],
  envol: [34, 3], vol: [37, 2], chute: [39, 2], atterrit: [41, 8], surchauffe: [49, 8], coeur: [57, 8],
  touche: [65, 8], releve: [73, 8], referme: [81, 6], mort: [87, 14],
};
// Pour chaque image : décalage horizontal de la tête et hauteur de son sommet. Les yeux allumés suivent ainsi la tête.
const PILON_TETES = [
  [0, 40], [0, 40], [0, 41], [0, 41], [0, 42], [0, 42], [0, 41], [0, 41], [0, 41], [0, 43], [0, 43], [0, 42], [0, 40], [0, 38],
  [0, 36], [0, 35], [1, 35], [0, 35], [-1, 35], [0, 35], [0, 34], [0, 54], [0, 51], [0, 46], [0, 41], [0, 38], [0, 39], [0, 40],
  [0, 40], [0, 44], [0, 50], [0, 56], [0, 59], [0, 60], [0, 36], [0, 30], [0, 34], [0, 34], [0, 35], [0, 30], [0, 30], [0, 62],
  [0, 60], [0, 55], [0, 49], [0, 44], [0, 40], [0, 39], [0, 40], [0, 44], [2, 39], [-2, 36], [1, 41], [-1, 34], [0, 31], [0, 28],
  [0, 27], [0, 27], [0, 27], [0, 27], [0, 28], [0, 28], [0, 28], [0, 28], [0, 27], [4, 24], [-5, 30], [4, 40], [-3, 50], [2, 55],
  [-1, 57], [0, 57], [0, 56], [0, 55], [1, 54], [-1, 50], [0, 45], [0, 41], [0, 39], [0, 39], [0, 40], [0, 28], [0, 31], [0, 35],
  [0, 38], [0, 40], [0, 40], [5, 26], [-5, 29], [3, 27], [-3, 33], [2, 30], [-2, 36], [0, 46], [0, 60], [3, 74], [4, 82], [4, 79],
  [5, 82], [5, 82], [5, 82],
];
// Images de pilon-yeux.png selon les dégâts : un œil crevé ne se rallume plus.
const PILON_REGARDS = [[0, 1, 2, 3, 4, 5, 6], [0, 1, 3, 4, 5, 6], [0, 1, 4, 5, 6]];

// « passages » vaut zéro pour une onde pleine, à traverser en dashant. Deux combos se répondent :
// les rafales, rapides et pleines de passages, et les ondes lourdes, lentes, qui obligent à courir vers un passage lointain.
const PILON_ATTAQUES = {
  rafale: { geste: "frappe", ondes: [4, 4, 4, 4, 4] },
  deluge: { geste: "frappe", ondes: [4, 4, 4, 4, 4, 4, 4, 4] },
  lourdes: { geste: "frappe", ondes: [2, 2, 2, 2], lourde: true },
  gouffres: { geste: "frappe", ondes: [1, 1, 1, 1], lourde: true },
  pleine: { geste: "frappe", ondes: [0] },
  surprise: { geste: "frappe", ondes: [4, 4, 4, 0] },
  bond: { geste: "bond", sauts: 1, ondes: [4] },
  bonds: { geste: "bond", sauts: 3, ondes: [4] },
  aimant: { geste: "aimant", ondes: [] },
  aimantBrise: { geste: "aimant", ondes: [4] },
};
// Chaque atterrissage lâche aussi une onde : se coller à la clôture ne protège de rien.
// Trois manches, une par coup reçu. « foudre » est le nombre de décharges qui accompagnent l’attaque de même rang.
// « rythme » multiplie les durées des coups : plus il est petit, plus les ondes se suivent de près.
const PILON_MANCHES = [
  { duree: 19000, repos: 350, rythme: 1, suite: ["rafale", "lourdes", "bond", "pleine", "rafale", "lourdes", "bond"], foudre: [0, 0, 0, 0, 0, 0, 2] },
  { duree: 23000, repos: 280, rythme: 0.92, suite: ["lourdes", "rafale", "aimant", "bonds", "lourdes", "pleine", "rafale", "aimantBrise"], foudre: [0, 0, 2, 0, 0, 0, 2, 0] },
  { duree: 26000, repos: 220, rythme: 0.85, suite: ["deluge", "gouffres", "bonds", "surprise", "aimantBrise", "gouffres", "deluge", "bonds"], foudre: [0, 0, 0, 0, 2, 0, 0, 0] },
];
const PILON_FRAPPE = {
  montee: 360, tenue: 220, chute: 80, choc: 480, reprise: { choc: 120, montee: 260, tenue: 180 },
  lourde: { montee: 640, tenue: 480, choc: 300 },
  unique: { montee: 890, tenue: 480, choc: 300 }, // Un seul passage laisse plus de temps pour courir.
  pleine: { montee: 460, tenue: 280, choc: 120 }, // Une onde pleine s’annonce toujours plus longtemps.
};
const PILON_BOND = { accroupi: 320, envol: 240, poursuite: 850, verrou: 700, chute: 170, choc: 700, reprise: 340, rayon: 150, hauteur: 900, vitesse: 430 };
const PILON_AIMANT = { montee: 460, attraction: 1500, chute: 80, choc: 620, rayon: 240, vitesse: 115 };
const PILON_ECART_PLEINES = 4600; // Une onde pleine demande un dash : il doit avoir eu le temps de se recharger.
const PILON_SURCHAUFFE = { ouverture: 720, ouvert: 6500, fermeture: 540, reste: 0.55 };
const PILON_TOUCHE = { recul: 900, releve: 900 };
const PILON_ARRIVEE = { chute: 1100, releve: 1800, montee: 2400, frappe: 3100, piliers: 3180, combat: 6350 };
const PILON_FIN = { rupture: 1500, sol: 1900, piliers: 2300, banniere: 2600, fondu: 5000, fin: 5700 };

function demarrerPilon(scene) {
  // Choisit un point de chute à côté du joueur et prépare les dessins. La presse tombe du ciel.
  const x = scene.joueur.x + Math.min(300, Math.max(230, scene.scale.width / 5));
  const y = scene.joueur.y - 60;
  const boss = scene.add.rectangle(x, y, 200, 200).setVisible(false);
  initialiserBoss(scene, boss, "Le Pilon", PILON_PV);
  boss.messageVictoire = "PILON DÉTRUIT !";
  boss.avancer = avancerPilon;
  Object.assign(boss, {
    pilon: true, solide: false, enVol: false, degage: false, age: 0, etatTemps: 0, hauteurSaut: PILON_BOND.hauteur, coups: 0, chauffe: 0, rang: 0, repos: 500,
    dernierePleine: -Infinity, coeurFrappe: false, prochainRicochet: 0, ondes: [], annonces: [], decharges: [], eclats: [],
    centre: { x: scene.joueur.x, y: scene.joueur.y }, cadre: null, hudParts: PILON_COUPS_MORTELS,
  });
  boss.arene = creerArenePilon(scene, x, y + PILON_PIED);
  boss.ombre = scene.add.graphics().setDepth(-1);
  boss.dessin = scene.add.graphics().setDepth(-0.6);
  boss.bras = scene.add.graphics().setDepth(3.55);
  // Ces trois dessins sont lourds : en coop, l’invité les refait lui-même à partir de resumerPilon.
  boss.vagues = scene.add.graphics().setDepth(-0.6);
  boss.arcs = scene.add.graphics().setDepth(-0.6);
  boss.arcsDevant = scene.add.graphics().setDepth(3.55);
  boss.sprite = scene.add.image(x, y, "pilon-0", 0).setOrigin(PILON_CASE.centre / PILON_CASE.largeur, PILON_CASE.sol / PILON_CASE.hauteur);
  boss.sprite.setScale(PILON_ECHELLE).setVisible(false);
  boss.yeux = scene.add.image(x, y, "pilon-yeux", 0).setOrigin(0.5, 0).setScale(PILON_ECHELLE).setVisible(false);
  creerHudBoss(scene, boss);
  // Pendant une secousse, le bord de l’écran laisse voir du bitume et non le fond vert du jeu.
  scene.cameras.main.setBackgroundColor(0x54566a);
}

function joueursPilon(scene) {
  // Donne les combattants debout, seul ou à deux.
  return (scene.membres || [scene.joueur]).filter((joueur) => !joueur.aTerre && joueur.pv > 0);
}

function ciblePilon(scene, boss) {
  // Vise un joueur debout. À deux, la cible change à chaque attaque.
  const joueurs = joueursPilon(scene);
  return joueurs[boss.rang % joueurs.length] || scene.joueur;
}

function blesserParPilon(scene, joueur, degats, x, y, temps) {
  // Blesse un joueur qui n’est pas protégé. Renvoie vrai quand le coup compte.
  if (temps < joueur.prochainDegat) return false;
  infligerDegatsJoueur(joueur, degatsBoss(scene, degats), x, y, temps, scene);
  return true;
}

function poserPilon(boss, geste, progression) {
  // Affiche l’image du geste qui correspond à une progression comprise entre 0 et 1.
  const [debut, nombre] = PILON_GESTES[geste];
  boss.image = debut + Math.max(0, Math.min(nombre - 1, Math.floor(progression * nombre)));
}

function yeuxAllumes(boss) {
  // Compte les yeux allumés parmi ceux qui fonctionnent encore. Tous brillent quand la surchauffe est prête.
  const regards = PILON_REGARDS[Math.min(2, boss.coups)];
  if (boss.etat === "surchauffe") return Math.floor(boss.age / 130) % 2 ? regards.length - 1 : 0;
  if (boss.etat === "touche" || boss.etat === "vaincu") return 0;
  if (boss.etat === "arrivee") return boss.etatTemps < PILON_ARRIVEE.releve ? 0 : regards.length - 1;
  const duree = PILON_MANCHES[boss.coups].duree;
  return Math.min(regards.length - 1, Math.floor(boss.chauffe / duree * (regards.length - 1)));
}

function changerEtatPilon(boss, etat) {
  // Ouvre une nouvelle étape du combat.
  boss.etat = etat;
  boss.etatTemps = 0;
  boss.attaque = null;
}

function marquerChocPilon(scene, boss, force) {
  // Accompagne la presse qui s’écrase : bruit, secousse, cratère, poussière et gravats.
  const y = boss.y + PILON_PIED;
  scene.sonCombat?.("pilonChoc", 1.05 - 0.15 * force);
  scene.cameras.main.shake(180 + 160 * force, 0.008 + 0.012 * force);
  // Une rafale frappe au même endroit : un seul cratère suffit.
  if (force > 0.5 || !boss.attaque?.numero) marquerSolPilon(scene, boss.x, y);
  projeterGravatsPilon(scene, boss, boss.x, y, Math.round(8 + 8 * force), 240 + 120 * force);
  for (let i = 0; i < 10; i++) {
    const angle = i * Math.PI / 5;
    souffleBoss(scene, boss.x + Math.cos(angle) * 100, y + Math.sin(angle) * 40, 20, i % 2 ? 0x9a9cb2 : 0x6c6e82,
      Math.cos(angle) * 120, Math.sin(angle) * 50 - 16, 520);
  }
}

function avancerArriveePilon(scene, boss, delta) {
  // Fait tomber la presse, puis son premier coup appelle les piliers qui referment l’arène.
  const temps = boss.etatTemps;
  const e = PILON_ARRIVEE;
  boss.hud.setVisible(true).setAlpha(Math.min(1, Math.max(0, (temps - e.combat + 800) / 700)));
  if (passeInstant(temps, delta, 40)) scene.sonCombat?.("pilonAlarme");
  if (temps < e.chute) {
    // L’ombre grandit pendant une seconde, puis la masse arrive d’un coup.
    const chute = Math.max(0, (temps - e.chute + PILON_BOND.chute) / PILON_BOND.chute);
    boss.hauteurSaut = PILON_BOND.hauteur * (1 - chute * chute);
    boss.sprite.setVisible(chute > 0);
    poserPilon(boss, "chute", chute);
    return;
  }
  boss.hauteurSaut = 0;
  if (passeInstant(temps, delta, e.chute)) marquerChocPilon(scene, boss, 1);
  if (temps < e.releve) poserPilon(boss, "atterrit", (temps - e.chute) / (e.releve - e.chute));
  else if (temps < e.montee) poserPilon(boss, "repos", (temps - e.releve) / (e.montee - e.releve));
  else if (temps < e.montee + PILON_FRAPPE.montee) poserPilon(boss, "montee", (temps - e.montee) / PILON_FRAPPE.montee);
  else if (temps < e.frappe) poserPilon(boss, "tenue", (temps - e.montee) / 160 % 1);
  else if (temps < e.piliers) poserPilon(boss, "frappe", (temps - e.frappe) / PILON_FRAPPE.chute);
  else if (temps < e.piliers + PILON_FRAPPE.choc) poserPilon(boss, "ecrase", (temps - e.piliers) / PILON_FRAPPE.choc);
  else poserPilon(boss, "repos", boss.age / 1100 % 1);
  if (passeInstant(temps, delta, e.montee)) scene.sonCombat?.("pilonMonte");
  if (passeInstant(temps, delta, e.piliers)) marquerChocPilon(scene, boss, 0.8);
  if (temps < e.piliers) return;
  dresserPiliers(scene, boss, delta);
  rassemblerDansArene(scene, boss, delta);
  if (temps < e.combat) return;
  scene.ennemis.push(boss);
  changerEtatPilon(boss, "combat");
}

function choisirAttaquePilon(manche, rang, precedente, hasard = Math.random) {
  // Le premier tour suit l’ordre de la manche pour l’apprendre. Ensuite, l’attaque change toujours.
  const { suite } = PILON_MANCHES[manche];
  if (rang < suite.length) return rang;
  const choix = [];
  for (let i = 0; i < suite.length; i++) {
    if (suite[i] !== suite[precedente]) choix.push(i);
  }
  return choix[Math.floor(hasard() * choix.length)];
}

function pleinePossible(scene, boss, temps, delai) {
  // N’autorise une onde pleine que si chaque joueur aura son dash quand elle partira.
  if (boss.age + delai - boss.dernierePleine < PILON_ECART_PLEINES) return false;
  if (scene.prochainDash > temps + delai) return false;
  return !scene.autre || scene.autre.prochainDash <= temps + delai;
}

function lancerAttaquePilon(scene, boss, temps) {
  // Prépare l’attaque suivante et les décharges qui l’accompagnent.
  const manche = PILON_MANCHES[boss.coups];
  const rang = choisirAttaquePilon(boss.coups, boss.rang, boss.precedente);
  boss.precedente = rang;
  boss.rang++;
  const modele = PILON_ATTAQUES[manche.suite[rang]];
  boss.attaque = { geste: modele.geste, phase: "", temps: 0, numero: 0, sauts: modele.sauts || 0, ondes: [...(modele.ondes || [])], lourde: Boolean(modele.lourde),
    angle: Math.random() * 2 * Math.PI, sens: Math.random() < 0.5 ? -1 : 1 };
  if (manche.foudre[rang]) lancerDecharges(scene, boss, manche.foudre[rang]);
  if (modele.geste === "frappe") preparerFrappePilon(scene, boss, temps);
  else if (modele.geste === "bond") changerPhasePilon(boss, "accroupi");
  else changerPhasePilon(boss, "montee");
}

function changerPhasePilon(boss, phase) {
  // Passe à la phase suivante de l’attaque en cours.
  boss.attaque.phase = phase;
  boss.attaque.temps = 0;
}

function dureesFrappe(manche, numero, passages, lourde = false) {
  // Donne le temps de levée et de retenue d’un coup. Il raccourcit dans une rafale et à chaque manche.
  // Les ondes pleines et lourdes gardent le même rythme du début à la fin.
  if (!passages) return PILON_FRAPPE.pleine;
  if (lourde) return passages === 1 ? PILON_FRAPPE.unique : PILON_FRAPPE.lourde;
  const { rythme } = PILON_MANCHES[manche];
  const base = numero ? PILON_FRAPPE.reprise : PILON_FRAPPE;
  return { montee: base.montee * rythme, tenue: base.tenue * rythme, choc: PILON_FRAPPE.reprise.choc };
}

function preparerFrappePilon(scene, boss, temps) {
  // Décide des passages du prochain coup dès que la masse remonte, pour les annoncer tout de suite.
  const attaque = boss.attaque;
  let nombre = attaque.ondes[attaque.numero];
  if (nombre === 0) {
    const { montee, tenue } = PILON_FRAPPE.pleine;
    if (pleinePossible(scene, boss, temps, montee + tenue)) boss.dernierePleine = boss.age + montee + tenue;
    else nombre = 4;
  }
  const lourde = attaque.lourde;
  // À deux joueurs, un passage unique serait trop loin pour l’un des deux.
  if (nombre === 1 && scene.autre) nombre = 2;
  attaque.durees = dureesFrappe(boss.coups, attaque.numero, nombre, lourde);
  // Une onde lourde change de côté au hasard. Une rafale ne le fait qu’en dernière manche.
  if (attaque.numero && Math.random() < (lourde ? 0.5 : boss.coups === 2 ? 0.4 : 0)) attaque.sens *= -1;
  if (attaque.numero) {
    attaque.angle += attaque.sens * (!lourde ? PILON_ONDE.decalage : nombre === 1 ? PILON_LOURDE.decalageUnique : PILON_LOURDE.decalage);
  } else if (lourde) {
    // Le premier passage s’ouvre à une distance fixe du joueur, jamais à l’opposé de l’arène.
    const { x, y } = ciblePilon(scene, boss);
    attaque.angle = angleSol(x - boss.x, y + PILON_PIED_JOUEUR - boss.y - PILON_PIED) + attaque.sens * PILON_LOURDE.premier;
  }
  attaque.prevue = preparerOnde(nombre, attaque.angle, lourde);
  changerPhasePilon(boss, "montee");
  scene.sonCombat?.("pilonMonte");
}

function avancerFrappePilon(scene, boss, temps) {
  // Lève la masse, la retient, puis l’écrase. Une rafale recommence aussitôt avec des passages décalés.
  const attaque = boss.attaque;
  const { montee, tenue } = attaque.durees;
  const derniere = attaque.numero === attaque.ondes.length - 1;
  if (attaque.phase === "montee") {
    poserPilon(boss, "montee", attaque.temps / montee);
    annoncerOnde(boss, attaque.prevue, attaque.temps / (montee + tenue));
    if (attaque.temps >= montee) changerPhasePilon(boss, "tenue");
  } else if (attaque.phase === "tenue") {
    poserPilon(boss, "tenue", attaque.temps / 130 % 1);
    annoncerOnde(boss, attaque.prevue, Math.min(1, (montee + attaque.temps) / (montee + tenue)));
    if (attaque.temps >= tenue) changerPhasePilon(boss, "chute");
  } else if (attaque.phase === "chute") {
    poserPilon(boss, "frappe", attaque.temps / PILON_FRAPPE.chute);
    annoncerOnde(boss, attaque.prevue, 1);
    if (attaque.temps < PILON_FRAPPE.chute) return;
    lacherOnde(boss, attaque.prevue);
    marquerChocPilon(scene, boss, attaque.lourde || !attaque.prevue.passages.length ? 0.9 : 0.4);
    changerPhasePilon(boss, "choc");
  } else {
    poserPilon(boss, "ecrase", attaque.temps / PILON_FRAPPE.choc);
    if (attaque.temps < (derniere ? PILON_FRAPPE.choc : attaque.durees.choc)) return;
    if (derniere) {
      finirAttaquePilon(boss);
      // La dernière onde lourde a le temps de s’éloigner avant l’attaque suivante.
      if (attaque.lourde) boss.repos += PILON_LOURDE.repos;
      return;
    }
    attaque.numero++;
    preparerFrappePilon(scene, boss, temps);
  }
}

function pointDeChutePilon(arene, x, y) {
  // Garde la presse assez loin de la clôture pour qu’on puisse toujours en faire le tour.
  // En haut, il faut plus de place : son corps se dresse entre son pied et la clôture.
  const haut = y < arene.y ? 0.54 : 0.66;
  const ecart = Math.hypot((x - arene.x) / PILON_ARENE.x / 0.66, (y - arene.y) / PILON_ARENE.y / haut);
  if (ecart <= 1) return { x, y };
  return { x: arene.x + (x - arene.x) / ecart, y: arene.y + (y - arene.y) / ecart };
}

function avancerBondPilon(scene, boss, delta, temps) {
  // S’accroupit, saute hors de vue, poursuit le joueur avec son ombre, se verrouille puis s’écrase.
  const attaque = boss.attaque;
  const r = PILON_BOND;
  if (attaque.phase === "accroupi") {
    poserPilon(boss, "accroupi", attaque.temps / r.accroupi);
    if (attaque.temps < r.accroupi) return;
    boss.solide = false;
    boss.enVol = true;
    scene.sonCombat?.("pilonSaut");
    projeterGravatsPilon(scene, boss, boss.x, boss.y + PILON_PIED, 6, 180);
    changerPhasePilon(boss, "envol");
  } else if (attaque.phase === "envol") {
    const p = Math.min(1, attaque.temps / r.envol);
    poserPilon(boss, "envol", p);
    boss.hauteurSaut = r.hauteur * p * p;
    if (p === 1) changerPhasePilon(boss, "poursuite");
  } else if (attaque.phase === "poursuite") {
    boss.hauteurSaut = r.hauteur;
    const cible = ciblePilon(scene, boss);
    const but = pointDeChutePilon(boss.arene, cible.x, cible.y + PILON_PIED_JOUEUR);
    const dx = but.x - boss.x;
    const dy = but.y - PILON_PIED - boss.y;
    const distance = Math.hypot(dx, dy);
    const pas = Math.min(distance, r.vitesse * delta / 1000);
    if (distance > 0) {
      boss.x += dx / distance * pas;
      boss.y += dy / distance * pas;
    }
    dessinerChutePilon(boss, 0.15);
    if (attaque.temps < r.poursuite) return;
    boss.x = Math.round(boss.x);
    boss.y = Math.round(boss.y);
    attaque.angle = Math.random() * 2 * Math.PI;
    attaque.prevue = preparerOnde(attaque.ondes[0], attaque.angle);
    changerPhasePilon(boss, "verrou");
  } else if (attaque.phase === "verrou") {
    annoncerOnde(boss, attaque.prevue, attaque.temps / r.verrou);
    dessinerChutePilon(boss, 0.15 + 0.85 * attaque.temps / r.verrou);
    const chute = Math.max(0, (attaque.temps - r.verrou + r.chute) / r.chute);
    boss.hauteurSaut = r.hauteur * (1 - Math.min(1, chute * chute));
    poserPilon(boss, "chute", chute);
    if (attaque.temps < r.verrou) return;
    boss.hauteurSaut = 0;
    boss.enVol = false;
    marquerChocPilon(scene, boss, 0.7);
    frapperZonePilon(scene, boss, r.rayon, PILON_DEGATS.bond, temps);
    lacherOnde(boss, attaque.prevue);
    attaque.numero++;
    changerPhasePilon(boss, "choc");
  } else {
    poserPilon(boss, "atterrit", attaque.temps / r.choc);
    const encore = attaque.numero < attaque.sauts;
    if (attaque.temps < (encore ? r.reprise : r.choc)) return;
    if (encore) changerPhasePilon(boss, "accroupi");
    else finirAttaquePilon(boss);
  }
}

function dessinerChutePilon(boss, progression) {
  // Montre l’ombre et la zone exacte où la presse va s’écraser.
  dessinerZonePilon(boss, PILON_BOND.rayon, progression);
  boss.ombre.fillStyle(0x05050b, 0.25 + 0.4 * progression);
  boss.ombre.fillEllipse(boss.x, boss.y + PILON_PIED, 90 + 170 * progression, (90 + 170 * progression) * 0.45);
}

function dessinerZonePilon(boss, rayon, progression) {
  // Remplit la zone d’impact et resserre un anneau jusqu’au choc.
  const y = boss.y + PILON_PIED;
  boss.dessin.fillStyle(0xff7d22, 0.1 + 0.24 * progression);
  boss.dessin.fillEllipse(boss.x, y, 2 * rayon, 2 * rayon * PILON_APLAT, 48);
  boss.dessin.lineStyle(4, 0xffb84a, 0.95);
  boss.dessin.strokeEllipse(boss.x, y, 2 * rayon, 2 * rayon * PILON_APLAT, 48);
  const reste = 2 * rayon * (1.6 - 0.6 * progression);
  boss.dessin.lineStyle(4, 0xfff0c0, 0.3 + 0.6 * progression);
  boss.dessin.strokeEllipse(boss.x, y, reste, reste * PILON_APLAT, 48);
}

function frapperZonePilon(scene, boss, rayon, degats, temps) {
  // Blesse les joueurs qui se tiennent sous la presse au moment du choc.
  const y = boss.y + PILON_PIED;
  for (const joueur of joueursPilon(scene)) {
    if (porteeSol(joueur.x - boss.x, joueur.y + PILON_PIED_JOUEUR - y) > rayon) continue;
    blesserParPilon(scene, joueur, degats, boss.x, y, temps);
  }
}

function avancerAimantPilon(scene, boss, delta, temps) {
  // Lève la masse aimantée, attire les joueurs, puis écrase tout ce qui reste trop près.
  const attaque = boss.attaque;
  const r = PILON_AIMANT;
  const annonce = r.montee + r.attraction;
  if (attaque.phase === "montee") {
    if (passeInstant(attaque.temps, delta, 1)) scene.sonCombat?.("pilonAimant");
    poserPilon(boss, "montee", attaque.temps / r.montee);
    dessinerZonePilon(boss, r.rayon, attaque.temps / annonce);
    if (attaque.temps >= r.montee) {
      attaque.prevue = preparerOnde(attaque.ondes[0] || 0, attaque.angle);
      changerPhasePilon(boss, "aimant");
    }
  } else if (attaque.phase === "aimant") {
    poserPilon(boss, "tenue", attaque.temps / 90 % 1);
    if (attaque.ondes.length) annoncerOnde(boss, attaque.prevue, attaque.temps / r.attraction);
    dessinerZonePilon(boss, r.rayon, (r.montee + attaque.temps) / annonce);
    dessinerAttractionPilon(boss);
    // L’attraction se relâche juste avant le choc.
    if (attaque.temps < r.attraction - 200) attirerVersPilon(scene, boss, delta);
    if (attaque.temps >= r.attraction) changerPhasePilon(boss, "chute");
  } else if (attaque.phase === "chute") {
    poserPilon(boss, "frappe", attaque.temps / r.chute);
    dessinerZonePilon(boss, r.rayon, 1);
    if (attaque.temps < r.chute) return;
    marquerChocPilon(scene, boss, 1);
    frapperZonePilon(scene, boss, r.rayon, PILON_DEGATS.aimant, temps);
    if (attaque.ondes.length) lacherOnde(boss, attaque.prevue);
    changerPhasePilon(boss, "choc");
  } else {
    poserPilon(boss, "ecrase", attaque.temps / r.choc);
    if (attaque.temps >= r.choc) finirAttaquePilon(boss);
  }
}

function attirerVersPilon(scene, boss, delta) {
  // Tire les joueurs vers la presse, moins vite qu’ils ne marchent, sans les faire entrer dedans.
  const y = boss.y + PILON_PIED;
  for (const joueur of joueursPilon(scene)) {
    const dx = boss.x - joueur.x;
    const dy = y - joueur.y - PILON_PIED_JOUEUR;
    const distance = Math.hypot(dx, dy);
    if (distance < 170 || joueurContrePilon(boss, joueur, 14)) continue;
    joueur.x += dx / distance * PILON_AIMANT.vitesse * delta / 1000;
    joueur.y += dy / distance * PILON_AIMANT.vitesse * delta / 1000;
  }
}

function dessinerAttractionPilon(boss) {
  // Fait courir des arcs autour de la masse et des traits du sol vers la presse.
  const y = boss.y + PILON_PIED;
  for (let i = 0; i < 3; i++) {
    const angle = boss.age / 260 + i * 2.1;
    tracerArcPilon(boss.bras, boss.x + Math.cos(angle) * 100, y - 60 + Math.sin(angle) * 30, boss.x - Math.cos(angle) * 90, y - 90, 16, boss.age, i, 4);
  }
  boss.dessin.lineStyle(4, 0x8fe4ff, 0.55);
  for (let i = 0; i < 24; i++) {
    const angle = i * Math.PI / 12;
    const portee = 130 + (620 + i % 5 * 90 - boss.age * 0.6 % 620) % 620;
    if (portee > porteeJusquaCloture(boss.arene, boss.x, y, angle)) continue;
    boss.dessin.lineBetween(boss.x + Math.cos(angle) * portee, y + Math.sin(angle) * portee * PILON_APLAT,
      boss.x + Math.cos(angle) * (portee + 34), y + Math.sin(angle) * (portee + 34) * PILON_APLAT);
  }
}

function finirAttaquePilon(boss) {
  // Laisse un court répit avant l’attaque suivante.
  boss.attaque = null;
  boss.repos = PILON_MANCHES[boss.coups].repos;
}

function avancerCombatPilon(scene, boss, delta, temps) {
  // Enchaîne les attaques pendant que les yeux s’allument, puis surchauffe entre deux attaques.
  const manche = PILON_MANCHES[boss.coups];
  boss.chauffe += delta;
  if (!boss.attaque) {
    poserPilon(boss, "repos", boss.age / 1100 % 1);
    if (boss.chauffe >= manche.duree) return commencerSurchauffe(scene, boss);
    boss.repos -= delta;
    if (boss.repos <= 0) lancerAttaquePilon(scene, boss, temps);
    return;
  }
  boss.attaque.temps += delta;
  if (boss.attaque.geste === "frappe") avancerFrappePilon(scene, boss, temps);
  else if (boss.attaque.geste === "bond") avancerBondPilon(scene, boss, delta, temps);
  else avancerAimantPilon(scene, boss, delta, temps);
}

function commencerSurchauffe(scene, boss) {
  // La masse reste coincée dans le sol et les volets s’ouvrent sur le cœur.
  boss.coeurFrappe = false;
  changerEtatPilon(boss, "surchauffe");
  marquerChocPilon(scene, boss, 0.3);
  scene.sonCombat?.("pilonSurchauffe");
}

function avancerSurchauffePilon(scene, boss, delta) {
  // Attend un seul coup au cœur. Si personne ne frappe, les volets se referment et l’épreuve reprend.
  const r = PILON_SURCHAUFFE;
  const temps = boss.etatTemps;
  if (boss.coeurFrappe) return toucherCoeurPilon(scene, boss);
  if (temps < r.ouverture) poserPilon(boss, "surchauffe", temps / r.ouverture);
  else if (temps < r.ouverture + r.ouvert) poserPilon(boss, "coeur", temps / 640 % 1);
  else poserPilon(boss, "referme", (temps - r.ouverture - r.ouvert) / r.fermeture);
  // La vapeur sort par les deux cheminées.
  if (Math.floor(temps / 110) !== Math.floor((temps - delta) / 110)) {
    for (const cote of [-1, 1]) souffleBoss(scene, boss.x + cote * 60, boss.y - 170, 13, 0xe8dccb, cote * 34, -90, 620);
    etincelleBoss(scene, boss.x + (Math.random() - 0.5) * 60, boss.y - 20);
  }
  if (temps < r.ouverture + r.ouvert + r.fermeture) return;
  changerEtatPilon(boss, "combat");
  boss.chauffe = PILON_MANCHES[boss.coups].duree * r.reste;
  boss.repos = 400;
}

function pilonVulnerable(boss) {
  // Seul le cœur ouvert peut être touché, une seule fois par surchauffe.
  const r = PILON_SURCHAUFFE;
  return boss.etat === "surchauffe" && !boss.coeurFrappe && boss.etatTemps >= r.ouverture && boss.etatTemps < r.ouverture + r.ouvert;
}

function frapperPilon(scene, boss, degats) {
  // Reçoit tous les coups du joueur. Hors surchauffe, ils ricochent sur le blindage.
  if (degats <= 0) return;
  if (pilonVulnerable(boss)) {
    // Une arme parcourt encore la liste des ennemis : la suite attend la prochaine image.
    boss.coeurFrappe = true;
    return;
  }
  const maintenant = scene.time.now;
  if (maintenant < boss.prochainRicochet || boss.hauteurSaut > 0) return;
  boss.prochainRicochet = maintenant + 260;
  const cote = scene.joueur.x < boss.x ? -1 : 1;
  const eclat = scene.add.star(boss.x + cote * (70 + Math.random() * 30), boss.y - 40 + Math.random() * 110, 4, 4, 18, 0xd3f4ff).setDepth(5);
  dissiperEffet(scene, eclat, 180, { scale: 0.3 });
  scene.sonCombat?.("stanleyRicochet");
}

function toucherCoeurPilon(scene, boss) {
  // Un coup vaut un tiers de la barre. Le troisième détruit la presse.
  boss.coups++;
  boss.pv = Math.max(0, PILON_PV - boss.coups * PILON_PV / PILON_COUPS_MORTELS);
  boss.ondes.length = 0;
  boss.decharges.length = 0;
  boss.arene.onde = 900;
  scene.sonCombat?.("pilonCoeur");
  scene.cameras.main.flash(200, 255, 200, 120);
  scene.cameras.main.shake(420, 0.022);
  eclatImpactBoss(scene, boss.x, boss.y - 10, 90);
  for (let i = 0; i < 16; i++) etincelleBoss(scene, boss.x + (Math.random() - 0.5) * 50, boss.y - 20 + (Math.random() - 0.5) * 50);
  projeterGravatsPilon(scene, boss, boss.x, boss.y + 60, 10, 320);
  if (boss.coups < PILON_COUPS_MORTELS) return changerEtatPilon(boss, "touche");
  scene.grilleHorde?.oublier(boss);
  scene.ennemis.splice(scene.ennemis.indexOf(boss), 1);
  scene.totalEliminations++;
  if (scene.chargeUnique !== undefined) eliminationUnique(scene, boss);
  demarrerDefaiteBoss(scene, boss);
  boss.etatTemps = 0;
}

function avancerTouchePilon(scene, boss) {
  // S’affaisse sous le choc, puis se redresse plus abîmée et plus agressive.
  const temps = boss.etatTemps;
  if (temps < PILON_TOUCHE.recul) {
    poserPilon(boss, "touche", temps / PILON_TOUCHE.recul);
    return;
  }
  poserPilon(boss, "releve", (temps - PILON_TOUCHE.recul) / PILON_TOUCHE.releve);
  if (temps < PILON_TOUCHE.recul + PILON_TOUCHE.releve) return;
  changerEtatPilon(boss, "combat");
  boss.chauffe = 0;
  boss.rang = 0;
  boss.repos = 350;
}

function avancerDefaitePilon(scene, boss, delta) {
  // Le cœur s’emballe, les pattes cèdent, la tête s’écrase, puis les piliers rentrent dans le sol un par un.
  const temps = boss.vaincuTemps += delta;
  const e = PILON_FIN;
  if (temps < e.rupture) {
    boss.image = PILON_GESTES.mort[0] + Math.floor(temps / 90) % 6;
    if (Math.floor(temps / 80) !== Math.floor((temps - delta) / 80)) etincelleBoss(scene, boss.x + (Math.random() - 0.5) * 220, boss.y - 120 + Math.random() * 200);
  } else {
    boss.image = PILON_GESTES.mort[0] + Math.min(13, 6 + Math.floor((temps - e.rupture) / 100));
  }
  if (passeInstant(temps, delta, e.rupture)) {
    scene.sonCombat?.("pilonMort");
    explosionFinaleBoss(scene, boss.x, boss.y - 30);
    scene.cameras.main.flash(240, 255, 224, 160);
  }
  if (passeInstant(temps, delta, e.sol)) marquerChocPilon(scene, boss, 1);
  if (passeInstant(temps, delta, e.piliers)) ouvrirArene(boss);
  retracterPiliers(scene, boss, delta);
  if (passeInstant(temps, delta, e.banniere)) {
    afficherBanniereVictoire(scene);
    dissiperEffet(scene, boss.hud, 420);
    boss.hud = null;
  }
  if (temps > e.sol && temps < e.fondu && Math.floor(temps / 160) !== Math.floor((temps - delta) / 160)) {
    souffleBoss(scene, boss.x + (Math.random() - 0.5) * 150, boss.y, 16, 0x5f5650, 0, -90, 800);
  }
  boss.sprite.setAlpha(Math.max(0, Math.min(1, (e.fin - temps) / (e.fin - e.fondu))));
}

function joueurContrePilon(boss, joueur, marge = 0) {
  // Vrai si le joueur chevauche le corps solide de la presse, agrandi d’une marge.
  return Math.abs(joueur.x - boss.x) < (boss.displayWidth + joueur.displayWidth) / 2 + marge &&
    Math.abs(joueur.y - boss.y) < (boss.displayHeight + joueur.displayHeight) / 2 + marge;
}

function sortiePilon(boss, joueur) {
  // Donne le plus court chemin hors du corps qui reste dans l’arène : à gauche, à droite, devant ou derrière.
  const large = (boss.displayWidth + joueur.displayWidth) / 2 + 1;
  const haut = (boss.displayHeight + joueur.displayHeight) / 2 + 1;
  const dx = joueur.x - boss.x;
  const dy = joueur.y - boss.y;
  let choix = null;
  for (const [x, y] of [[-large - dx, 0], [large - dx, 0], [0, haut - dy], [0, -haut - dy]]) {
    const piedX = (joueur.x + x - boss.arene.x) / (PILON_ARENE.x - PILON_ARENE.marge);
    const piedY = (joueur.y + y + PILON_PIED_JOUEUR - boss.arene.y) / (PILON_ARENE.y - PILON_ARENE.marge);
    const distance = Math.hypot(x, y);
    if (Math.hypot(piedX, piedY) < 1 && (!choix || distance < choix.distance)) choix = { x, y, distance };
  }
  return choix;
}

function degagerJoueursPilon(scene, boss, delta) {
  // Après un bond, glisse les joueurs hors du corps au lieu de les déplacer d’un coup. La presse redevient solide ensuite.
  boss.degage = false;
  if (boss.solide || boss.enVol || boss.hauteurSaut > 0 || boss.etat === "vaincu") return;
  for (const joueur of joueursPilon(scene)) {
    if (!joueurContrePilon(boss, joueur)) continue;
    const sortie = sortiePilon(boss, joueur);
    if (!sortie) continue;
    const part = Math.min(1, 0.9 * delta / sortie.distance);
    joueur.x += sortie.x * part;
    joueur.y += sortie.y * part;
    boss.degage = true;
  }
  boss.solide = !boss.degage;
}

function zoomPilon({ width, height }) {
  // Recule assez pour voir venir les ondes, sans rendre les personnages illisibles.
  return Math.max(0.55, Math.min(1, width / 1700, height / 960));
}

function joueurSuiviPilon(scene) {
  // En coop, scene.joueur désigne la cible du boss. L’écran suit toujours l’hôte, ou son coéquipier s’il est éliminé.
  if (!scene.membres) return scene.joueur;
  const [hote, invite] = scene.membres;
  return hote.aTerre && hote.releve ? invite : hote;
}

function cadrerPilon(scene, boss) {
  // Recule la caméra pour garder la presse et les piliers en vue. Elle rend la main au joueur à la fin.
  const { width, height } = scene.scale;
  const joueur = joueurSuiviPilon(scene);
  const zoom = zoomPilon(scene.scale);
  if (boss.etat === "arrivee") {
    // Pendant la fermeture, toute l’arène entre dans le cadre.
    const large = Math.min(zoom, width / (2 * PILON_ARENE.x + 150), height / (2 * PILON_ARENE.y + 260));
    const ferme = boss.etatTemps > PILON_ARRIVEE.montee && boss.etatTemps < PILON_ARRIVEE.combat - 500;
    boss.cadre = ferme ? { x: boss.arene.x, y: boss.arene.y - 60, zoom: Math.max(0.4, large), lenteur: 260 } :
      { x: (joueur.x + boss.x) / 2, y: (joueur.y + boss.y) / 2 - 40, zoom, lenteur: 260 };
    return;
  }
  if (boss.etat === "vaincu" && boss.vaincuTemps > PILON_FIN.fondu - 500) {
    boss.cadre = { x: joueur.x, y: joueur.y, zoom: 1, lenteur: 160 };
    return;
  }
  // En combat, le cadre penche vers la presse sans jamais perdre le joueur.
  const limiteX = width / zoom * 0.28;
  const limiteY = height / zoom * 0.24;
  boss.cadre = {
    x: joueur.x + Math.max(-limiteX, Math.min(limiteX, (boss.x - joueur.x) * 0.42)),
    y: joueur.y + Math.max(-limiteY, Math.min(limiteY, (boss.y - joueur.y) * 0.42)), zoom, lenteur: 150,
  };
}

function placerPilon(scene, boss) {
  // Pose le corps, les yeux et l’ombre. La presse passe derrière un joueur qui se tient plus bas qu’elle.
  const y = boss.y + PILON_PIED - boss.hauteurSaut;
  const devant = scene.joueur.y + PILON_PIED_JOUEUR < boss.y + PILON_PIED;
  const profondeur = devant || boss.hauteurSaut > 0 ? 2.6 : -0.5;
  const usure = Math.min(2, boss.coups);
  boss.sprite.setTexture("pilon-" + usure, boss.image).setPosition(boss.x, y);
  ajusterProfondeur(boss.sprite, profondeur);
  if (boss.etat !== "arrivee") boss.sprite.setVisible(boss.hauteurSaut < PILON_BOND.hauteur);
  const [teteX, teteY] = PILON_TETES[boss.image];
  const allumes = yeuxAllumes(boss);
  boss.yeux.setVisible(boss.sprite.visible && allumes > 0).setFrame(usure * 7 + PILON_REGARDS[usure][allumes]);
  boss.yeux.setPosition(boss.x + teteX * PILON_ECHELLE, y + (teteY + 6 - PILON_CASE.sol) * PILON_ECHELLE);
  ajusterProfondeur(boss.yeux, profondeur + 0.01);
  if (boss.etat === "arrivee" && boss.etatTemps < PILON_ARRIVEE.chute) {
    dessinerChutePilon(boss, boss.etatTemps / PILON_ARRIVEE.chute);
  } else if (boss.hauteurSaut < 300) {
    boss.ombre.fillStyle(0x05050b, 0.38 * boss.sprite.alpha * (1 - boss.hauteurSaut / 300));
    boss.ombre.fillEllipse(boss.x, boss.y + PILON_PIED - 6, 350, 74);
  }
}

function avancerPilon(scene, boss, delta, temps) {
  // Fait avancer l’étape en cours, puis les ondes, la clôture et les dessins.
  delta = Math.min(delta, 50);
  for (const dessin of [boss.vagues, boss.arcs, boss.arcsDevant]) dessin.clear();
  boss.annonces.length = 0;
  // L’arrivée attend que le joueur soit tombé dans la partie. L’arrêt du temps fige aussi la presse.
  if (scene.chuteTemporelle) return false;
  if (scene.tempsFige && boss.etat !== "arrivee" && boss.etat !== "vaincu") delta = 0;
  boss.age += delta;
  boss.etatTemps += delta;
  actualiserVieBoss(boss, delta, 130);
  if (boss.etat === "arrivee") avancerArriveePilon(scene, boss, delta);
  else if (boss.etat === "combat") avancerCombatPilon(scene, boss, delta, temps);
  else if (boss.etat === "surchauffe") avancerSurchauffePilon(scene, boss, delta);
  else if (boss.etat === "touche") avancerTouchePilon(scene, boss);
  else avancerDefaitePilon(scene, boss, delta);
  if (boss.etat === "vaincu" && boss.vaincuTemps >= PILON_FIN.fin) {
    nettoyerPilon(scene, boss);
    terminerBoss(scene, boss);
    return false;
  }
  avancerOndesPilon(scene, boss, delta, temps);
  avancerDecharges(scene, boss, delta, temps);
  animerCloturePilon(scene, boss, delta);
  degagerJoueursPilon(scene, boss, delta);
  retenirDansCloture(scene, boss, temps);
  avancerDebris(boss, delta);
  cadrerPilon(scene, boss);
  // La caméra des boss part toujours de la position de l’hôte : corrige l’écart quand elle suit l’autre joueur.
  const suivi = joueurSuiviPilon(scene);
  const hote = scene.membres?.[0] || scene.joueur;
  boss.cadre.x += hote.x - suivi.x;
  boss.cadre.y += hote.y - suivi.y;
  placerPilon(scene, boss);
  return false;
}

function nettoyerPilon(scene, boss) {
  // Libère ce que terminerBoss ne connaît pas, puis rend la caméra et le terrain au joueur.
  for (const dessin of [boss.yeux, boss.vagues, boss.arcs, boss.arcsDevant]) dessin.destroy();
  for (const pilier of boss.arene.piliers) pilier.image.destroy();
  for (const eclat of boss.eclats) eclat.image.destroy();
  boss.eclats.length = 0;
  scene.cameras.main.setBackgroundColor("rgba(0, 0, 0, 0)");
  scene.cameras.main.setZoom(1);
  compenserRecul(scene, boss);
}
