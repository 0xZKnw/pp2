// La zone solide bloque le passage au sol. La zone des coups suit le dessin dans les airs.
const BOSS_LARGEUR = 192;
const BOSS_HAUTEUR = 238;
const BOSS_VITESSE = 88;
const BOSS_VITESSE_PHASE2 = 140;
const BOSS_INTERVALLE_FUMEE = 160;
const BOSS_INTERVALLE_FUMEE_ENRAGE = 70;
const BOSS_DISTANCE_ARRET = 150;
const BOSS_DEGATS_POING = 22;
const BOSS_DEGATS_SAUT = 28;
const BOSS_DEGATS_VAPEUR = 14;
const BOSS_RAYON_POING = 86;
const BOSS_RAYON_SAUT = 122;
const BOSS_PORTEE_POING = 112;
const BOSS_VAPEUR_VITESSE = 300;
const BOSS_VAPEUR_PORTEE = 560;
const BOSS_VAPEUR_DEPART = 36;
const BOSS_ECART_VAPEUR = 0.32;
const BOSS_ORDRE_ATTAQUES = ["punch", "vapeur", "saut"];
const BOSS_DUREES = {
  punch: { annonce: 650, actif: 220, retour: 220 },
  saut: { annonce: 1000, actif: 500, retour: 360 },
  vapeur: { annonce: 780, actif: 240, retour: 280 },
};
const BOSS_DUREE_AIRONEF = 1350;
const BOSS_DUREE_CHUTE = 480;
const BOSS_DUREE_DEMARRAGE = 1000;
const BOSS_DUREE_RUGISSEMENT = 450;
const BOSS_DELAI_REPOS = 650;
const BOSS_DELAI_REPOS_PHASE2 = 280;

function dureesAttaqueBoss(boss, type) {
  // Raccourcit les annonces et les retours en phase 2 pour enchaîner les attaques.
  const base = BOSS_DUREES[type];
  if (!boss.phase2) return base;
  return {
    annonce: Math.round(base.annonce * 0.68),
    actif: Math.max(120, Math.round(base.actif * 0.85)),
    retour: Math.round(base.retour * 0.65),
  };
}

function delaiReposBoss(boss) {
  // Le boss reprend son souffle beaucoup moins longtemps après le cri de rage.
  return boss.phase2 ? BOSS_DELAI_REPOS_PHASE2 : BOSS_DELAI_REPOS;
}

function extensionPoingBoss(avancement) {
  // Le poing sort vite, reste tendu un court instant puis revient vers l’épaule.
  if (avancement < 0.25) return avancement / 0.25;
  if (avancement < 0.6) return 1;
  return Math.max(0, 1 - (avancement - 0.6) / 0.4);
}

function fumeeCorpsBoss(scene, boss, enrage) {
  // Laisse la vapeur de la seconde phase sortir des cheminées sans masquer la mâchoire.
  if (boss.phase2 && boss.etat !== "vaincu") {
    const cote = Math.random() < 0.5 ? -1 : 1;
    souffleBoss(scene, boss.x + cote * 64, boss.y - boss.hauteurSaut - 98,
      enrage ? 14 : 9, 0xacebff, cote * 38, -72, 420);
    return;
  }
  const x = boss.x + (Math.random() - 0.5) * 150;
  const y = boss.y - 55 + Math.random() * 130;
  const couleur = Math.random() < 0.5 ? 0x5f5650 : 0xe8dccb;
  souffleBoss(
    scene,
    x,
    y,
    enrage ? 22 + Math.random() * 12 : 18 + Math.random() * 12,
    couleur,
    (Math.random() - 0.5) * 80,
    -70 - Math.random() * 80,
    enrage ? 650 : 620
  );
}

function emettreFumeeBoss(scene, boss, delta, intervalle, enrage) {
  // Accumule le temps écoulé pour créer une fumée régulière à chaque image.
  boss.fumeeTemps = (boss.fumeeTemps || 0) + delta;
  while (boss.fumeeTemps >= intervalle) {
    boss.fumeeTemps -= intervalle;
    fumeeCorpsBoss(scene, boss, enrage);
  }
}

function poseBoss(boss) {
  // Les trois attaques ont huit poses par phase, même lorsque la phase 2 accélère le geste.
  if (boss.etat === "enrage") {
    if (boss.enrageTemps < BOSS_DUREE_CHARGE) return 56 + Math.min(7, Math.floor(boss.enrageTemps / 100));
    return 80 + Math.floor((boss.enrageTemps - BOSS_DUREE_CHARGE) / 70) % 8;
  }
  if (!boss.attaque) {
    if (!boss.marche) return 96 + Math.floor(boss.reposTemps / 110) % 8;
    // Un cycle de 16 poses pour 64 pixels parcourus. Les deux pas occupent deux lignes.
    const pose = Math.floor(boss.distanceMarche / 4) % 16;
    return pose < 8 ? pose : 88 + pose - 8;
  }
  const { type, phase, temps } = boss.attaque;
  const debut = { punch: 8, vapeur: 32, saut: 56 };
  const ligne = { annonce: 0, actif: 8, retour: 16 };
  const progression = temps / dureesAttaqueBoss(boss, type)[phase];
  return debut[type] + ligne[phase] + Math.min(7, Math.floor(8 * progression));
}

function appliquerPositionBoss(boss) {
  // Place le dessin du boss et ajoute un léger recul et un écrasement quand il encaisse un coup.
  if (!boss.sprite || !boss.sprite.active) return;
  boss.sprite.setFrame(poseBoss(boss));
  let decalageX = 0;
  let decalageY = 0;
  let etirementX = 1;
  let etirementY = 1;
  if (boss.impactTemps > 0) {
    const progression = 1 - boss.impactTemps / BOSS_REACTION_DUREE;
    const onde = Math.sin(progression * Math.PI);
    decalageX = boss.impactX * 9 * boss.impactForce * onde;
    decalageY = boss.impactY * 7 * boss.impactForce * onde;
    etirementX = 1 + 0.055 * boss.impactForce * onde;
    etirementY = 1 - 0.07 * boss.impactForce * onde;
  }
  boss.sprite.setPosition(
    boss.x + boss.jitterX + decalageX,
    boss.y + boss.jitterY - boss.hauteurSaut + decalageY
  );
  boss.sprite.setScale(boss.echelleX * etirementX, boss.echelleY * etirementY);
}

function demarrerColosse(scene) {
  // Prépare le Colosse et son arrivée en aéronef.
  const joueur = scene.joueur;
  const { width: largeur, height: hauteur } = scene.scale;
  const ecartX = Math.min(230, Math.max(140, largeur * 0.25));
  const cibleX = joueur.x + ecartX;
  const cibleY = joueur.y;
  const hauteurSurvol = Math.min(170, Math.max(90, hauteur * 0.24));

  const boss = scene.add.rectangle(cibleX, cibleY, BOSS_LARGEUR, BOSS_HAUTEUR).setVisible(false);
  initialiserBoss(scene, boss, "Colosse de cuivre", vieBoss(scene, BOSS_PV_MAX));
  boss.messageVictoire = "COLOSSE VAINCU !";
  boss.avancer = avancerColosse;
  boss.etape = "aeronef";
  boss.tempsEtape = 0;
  boss.hauteurSaut = 0;
  boss.jitterX = 0;
  boss.jitterY = 0;
  boss.impactTemps = 0;
  boss.impactForce = 0;
  boss.impactX = 0;
  boss.impactY = 0;
  boss.echelleX = BOSS_ECHELLE;
  boss.echelleY = BOSS_ECHELLE;
  boss.distanceMarche = 0;
  boss.marche = false;
  boss.cycleAttaques = -1;
  boss.reposTemps = 0;
  boss.enrageTemps = 0;
  boss.fumeeTemps = 0;
  boss.brasExtension = 0;
  boss.dernierCote = 1;
  boss.cibleX = cibleX;
  boss.cibleY = cibleY;
  // Le corps invisible sert aux collisions. Son dessin existe de l’arrivée à la fin de la défaite.
  boss.sprite = scene.add.image(cibleX, cibleY, "colosse-cuivre", 0).setScale(BOSS_ECHELLE).setDepth(1.5);
  boss.sprite.setVisible(false);
  boss.ombre = scene.add.graphics().setDepth(0.5);
  boss.dessin = scene.add.graphics().setDepth(1);
  boss.bras = scene.add.graphics().setDepth(2.5);
  boss.poing = scene.add.image(cibleX, cibleY, "poing-cuivre").setScale(2).setDepth(2.6).setVisible(false);

  const echelleAeronef = Math.min(largeur < 600 ? 2.2 : 3, hauteur / 220);
  boss.longueurSuspension = Math.min(142, hauteur * 0.21);
  boss.aeronefDepartX = cibleX + Math.max(420, largeur * 0.55);
  boss.aeronefDepartY = cibleY - hauteurSurvol - Math.max(280, hauteur * 0.45);
  boss.aeronefArriveX = cibleX;
  boss.aeronefArriveY = cibleY - Math.min(hauteur * 0.37, 285);
  boss.sprite.flipX = true;
  boss.aeronef = scene.add.image(boss.aeronefDepartX, boss.aeronefDepartY, "aeronef-boss");
  boss.aeronef.setScale(echelleAeronef).setDepth(4);

  creerHudBoss(scene, boss);
  noteBoss(scene, 85, 0.85, 0.16, 0, "sawtooth", 120);
  noteBoss(scene, 170, 0.6, 0.06, 0.15, "triangle", 190);
}

function dessinerTelegraphVapeur(dessin, boss, attaque, progression, actif, reste) {
  // Trace les trois trajectoires des boules de vapeur, de leur départ à leur portée maximale.
  const p = Math.max(0, Math.min(1, progression));
  for (const direction of attaque.directions) {
    const x1 = boss.x + direction.x * BOSS_VAPEUR_DEPART;
    const y1 = boss.y + direction.y * BOSS_VAPEUR_DEPART;
    const x2 = x1 + direction.x * BOSS_VAPEUR_PORTEE;
    const y2 = y1 + direction.y * BOSS_VAPEUR_PORTEE;
    const opacite = actif ? 0.75 * reste : 0.25 + 0.5 * p;
    dessin.lineStyle(actif ? 6 : 3, actif ? 0xfff0c0 : 0xffc568, Math.max(0, opacite));
    dessin.lineBetween(x1, y1, x2, y2);
    if (!actif) {
      dessin.fillStyle(0xffb15c, 0.18 + 0.32 * p);
      dessin.fillCircle(x2, y2, 14);
      dessin.lineStyle(2, 0xffe6a8, 0.8);
      dessin.strokeCircle(x2, y2, 14);
    }
  }
  const lueur = actif ? 0.2 + 0.6 * reste : 0.25 + 0.55 * p;
  dessin.fillStyle(0xfff0c0, lueur);
  dessin.fillCircle(boss.x, boss.y, actif ? 34 : 18 + 20 * p);
}

function dessinerBrasBoss(dessin, boss, attaque, actif, durees) {
  // Dessine le bras mécanique replié pendant l’annonce puis tendu vers la cible.
  const cote = boss.sprite.flipX ? -1 : 1;
  const avance = actif ? attaque.temps / durees.actif : 0;
  const extension = extensionPoingBoss(avance);
  const preparation = actif ? 1 : attaque.temps / durees.annonce;
  // Lève le poing au-dessus de l’épaule, frappe à la verticale puis ramène le bras au repos.
  const descente = actif ? Math.min(1, 0.25 + 3 * avance) : Math.max(0, preparation - 0.85) * 0.25 / 0.15;
  const levee = Math.sin(preparation * Math.PI / 2) * (1 - descente);
  const arc = Math.sin(preparation * Math.PI);
  const epauleX = boss.x + cote * (74 - 12 * levee + 10 * extension) + boss.jitterX;
  const epauleY = boss.y - 40 - 24 * levee + 18 * extension + boss.jitterY;
  const mainX = epauleX + cote * (12 + 54 * arc + 34 * levee);
  const mainY = epauleY + 96 - 178 * levee;
  const cibleX = mainX + (attaque.x - mainX) * extension;
  const cibleY = mainY + (attaque.y - mainY) * extension - 50 * levee * extension;
  boss.poing.setVisible(true).setPosition(Math.round(cibleX), Math.round(cibleY));
  boss.poing.setFlipX(cote < 0).setScale(2 + 0.65 * levee + 0.9 * extension);
  boss.poing.setRotation(cote * (-0.85 * levee + 0.25 * arc));

  const coudeX = epauleX + (cibleX - epauleX) / 2 + cote * (6 + 38 * levee);
  const coudeY = epauleY + (cibleY - epauleY) / 2 + 26 * levee;
  const cuivre = boss.phase2 ? 0x645dc0 : 0xe77431;
  const feu = boss.phase2 ? 0x55edff : 0xffb64f;
  for (const [largeur, couleur] of [[42, 0x160f22], [34, 0x39324a], [20, 0x58526a], [8, 0x9a9ba0]]) {
    dessin.lineStyle(largeur, couleur);
    dessin.lineBetween(epauleX, epauleY, coudeX, coudeY);
    dessin.lineBetween(coudeX, coudeY, cibleX, cibleY);
  }
  for (const [rayon, couleur] of [[23, 0x160f22], [19, cuivre], [14, 0x292034], [8, feu]]) {
    dessin.fillStyle(couleur);
    dessin.fillCircle(coudeX, coudeY, rayon);
  }
  if (actif && avance >= 0.25) {
    dessinerEclatsBoss(dessin, attaque.x, attaque.y, (avance - 0.25) / 0.75, attaque.rayon, feu);
  } else if (levee > 0.7) {
    // Concentre les étincelles sur les articulations du poing avant la descente.
    for (let i = 0; i < 10; i++) {
      const angle = i * Math.PI / 5 + preparation;
      const rayon = 52 + ((i * 13 + 80 * (1 - preparation)) % 32);
      dessin.fillStyle(feu, levee);
      dessin.fillRect(cibleX + Math.cos(angle) * rayon, cibleY + Math.sin(angle) * rayon, 5, 5);
    }
  }
}

function dessinerAttaqueBoss(boss) {
  // L’annonce remplit la zone. La phase active montre l’impact. Le retour ne laisse aucun tracé.
  const { attaque, dessin } = boss;
  if (!dessin || !attaque || attaque.phase === "retour") return;
  const { type, phase, temps, x, y, rayon } = attaque;
  const durees = dureesAttaqueBoss(boss, type);
  const duree = durees[phase];
  const progression = Math.min(1, temps / duree);
  const actif = phase === "actif";
  const charge = actif ? 1 : progression;

  if (type === "vapeur") {
    dessinerTelegraphVapeur(dessin, boss, attaque, charge, actif, 1 - progression);
    return;
  }
  if (type === "saut") {
    // Le cercle change de couleur 120 ms avant la réception.
    dessinerCercleDanger(dessin, x, y, rayon, charge, actif && temps >= duree - 120);
    if (actif) return;
    dessin.lineStyle(2, 0xffe6a8, 0.7);
    dessin.lineBetween(x - 16, y, x + 16, y);
    dessin.lineBetween(x, y - 16, x, y + 16);
    return;
  }

  // Le trait du poing relie le boss au point qu’il va frapper.
  dessin.lineStyle(4, 0xffc568, 0.35 + 0.35 * charge);
  dessin.lineBetween(boss.x, boss.y, x, y);
  dessinerCercleDanger(dessin, x, y, rayon, charge, actif && progression >= 0.25);
  if (actif) {
    dessin.lineStyle(4, 0xfff0c0, 0.9 - 0.6 * progression);
    dessin.strokeCircle(x, y, rayon * (0.75 + 0.3 * progression));
  }
  dessinerBrasBoss(boss.bras || dessin, boss, attaque, actif, durees);
}

function verifierCoupPoingBoss(scene, attaque, temps) {
  // Applique une seule fois les dégâts du poing si le joueur est dans le cercle annoncé.
  if (attaque.touche || !joueurDansCercle(scene.joueur, attaque.x, attaque.y, attaque.rayon)) {
    return false;
  }
  if (temps < scene.joueur.prochainDegat) return false;
  infligerDegatsJoueur(scene.joueur, degatsBoss(scene, BOSS_DEGATS_POING), attaque.x, attaque.y, temps, scene);
  attaque.touche = true;
  return true;
}

function effetImpactSautBoss(scene, attaque) {
  // Secoue l’écran et projette poussière et vapeur quand le boss retombe.
  scene.cameras?.main?.shake(340, 0.02);
  scene.sonCombat?.("boss");
  animerCercle(scene, attaque.x, attaque.y, 40, attaque.rayon * 1.2, 0xffc568);
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    souffleBoss(scene, attaque.x + Math.cos(angle) * 60, attaque.y + 40 + Math.sin(angle) * 28,
      20, i % 2 ? 0xf0c27a : 0xf6e7c8, Math.cos(angle) * 120, -20 + Math.sin(angle) * 50, 420);
  }
}

function tirerVapeurBoss(scene, boss, attaque) {
  // Lance trois boules de vapeur le long des lignes annoncées.
  for (const direction of attaque.directions) {
    const departX = boss.x + direction.x * BOSS_VAPEUR_DEPART;
    const departY = boss.y + direction.y * BOSS_VAPEUR_DEPART;
    const premiereImage = boss.phase2 ? 8 : 0;
    const boule = scene.add.image(departX, departY, "boule-vapeur", premiereImage).setScale(1.5).setDepth(3);
    // Chaque image mesure 64 × 32 et le noyau de rayon 12 est centré en (50, 16).
    boule.setOrigin(50 / 64, 0.5);
    boule.rayonNoyau = 12 * boule.scaleX;
    boule.premiereImage = premiereImage;
    boule.vx = direction.x * BOSS_VAPEUR_VITESSE;
    boule.vy = direction.y * BOSS_VAPEUR_VITESSE;
    boule.degats = degatsBoss(scene, BOSS_DEGATS_VAPEUR);
    boule.vapeurBoss = true;
    boule.distanceParcourue = 0;
    boule.portee = BOSS_VAPEUR_PORTEE;
    boule.setRotation(Math.atan2(direction.y, direction.x));
    boule.tirBoss = true;
    scene.projectiles.push(boule);
  }
}

function demarrerAttaqueBoss(scene, boss) {
  // Prépare l’attaque suivante du cycle et mémorise la zone ou la direction annoncée.
  boss.cycleAttaques = (boss.cycleAttaques + 1) % BOSS_ORDRE_ATTAQUES.length;
  const type = BOSS_ORDRE_ATTAQUES[boss.cycleAttaques];
  const joueur = scene.joueur;
  const dx = joueur.x - boss.x;
  const dy = joueur.y - boss.y;
  const distance = Math.hypot(dx, dy) || 1;
  const directionX = dx / distance;
  const directionY = dy / distance;
  const angle = Math.atan2(dy, dx);
  const attaque = {
    type,
    directionX,
    directionY,
    phase: "annonce",
    temps: 0,
    touche: false,
  };
  if (type === "punch") {
    attaque.x = boss.x + directionX * BOSS_PORTEE_POING;
    attaque.y = boss.y + directionY * BOSS_PORTEE_POING;
    attaque.rayon = BOSS_RAYON_POING;
    noteBoss(scene, 170, 0.5, 0.08, 0, "triangle", 320);
  } else if (type === "saut") {
    attaque.x = joueur.x;
    attaque.y = joueur.y;
    attaque.rayon = BOSS_RAYON_SAUT;
    attaque.departX = boss.x;
    attaque.departY = boss.y;
    noteBoss(scene, 140, 0.9, 0.09, 0, "sawtooth", 420);
  } else {
    attaque.directions = [
      { x: Math.cos(angle - BOSS_ECART_VAPEUR), y: Math.sin(angle - BOSS_ECART_VAPEUR) },
      { x: directionX, y: directionY },
      { x: Math.cos(angle + BOSS_ECART_VAPEUR), y: Math.sin(angle + BOSS_ECART_VAPEUR) },
    ];
    noteBoss(scene, 620, 0.7, 0.07, 0, "sawtooth", 240);
  }
  boss.attaque = attaque;
  boss.brasExtension = 0;
  boss.marche = false;
  boss.etat = "attaque";
  boss.reposTemps = 0;
  boss.sprite.flipX = dx < 0;
}

function mettreAJourReposBoss(scene, boss, delta) {
  // Le boss marche vers le joueur, puis lance l’attaque suivante après un court répit.
  const joueur = scene.joueur;
  const dx = joueur.x - boss.x;
  const dy = joueur.y - boss.y;
  const distance = Math.hypot(dx, dy);
  boss.sprite.flipX = dx < 0;
  boss.marche = false;
  if (distance > BOSS_DISTANCE_ARRET) {
    const avantX = boss.x;
    const avantY = boss.y;
    let vitesse = boss.phase2 ? BOSS_VITESSE_PHASE2 : BOSS_VITESSE;
    if (scene.competences && scene.competences.Chronos) vitesse /= 2;
    const pas = Math.min((vitesse * delta) / 1000, distance - BOSS_DISTANCE_ARRET);
    const personnages = scene.ennemis.concat(joueur);
    deplacerCarre(boss, (dx / distance) * pas, (dy / distance) * pas, personnages);
    const avance = Math.hypot(boss.x - avantX, boss.y - avantY);
    boss.marche = avance > 0;
    boss.distanceMarche += avance;
    ecarterJoueurDuBoss(scene, boss);
  }
  boss.reposTemps += delta;
  if (boss.reposTemps >= delaiReposBoss(boss)) demarrerAttaqueBoss(scene, boss);
  return false;
}

function impactPoingBoss(scene, attaque, temps) {
  // Synchronise le son, la poussière et le test de dégâts avec la fin de l’extension.
  scene.cameras?.main?.shake(140, 0.009);
  scene.sonCombat?.("boss");
  if (typeof animerCercle === "function") {
    animerCercle(scene, attaque.x, attaque.y, 26, attaque.rayon, 0xffe6a8);
  }
  for (let i = 0; i < 3; i++) {
    souffleBoss(
      scene,
      attaque.x + (Math.random() - 0.5) * 50,
      attaque.y + (Math.random() - 0.5) * 40,
      12,
      0xfff2d6,
      (Math.random() - 0.5) * 80,
      -30 - Math.random() * 40,
      360
    );
  }
  return verifierCoupPoingBoss(scene, attaque, temps);
}

function mettreAJourAttaqueBoss(scene, boss, delta, temps) {
  // Fait avancer les phases de l’attaque et applique les dégâts aux moments prévus.
  const attaque = boss.attaque;
  const durees = dureesAttaqueBoss(boss, attaque.type);
  let reste = delta;
  let degats = false;
  // Une image peut franchir plusieurs phases. S’il reste 10 ms d’annonce sur 16 ms, les 6 ms
  // suivantes appartiennent à la frappe. Chaque passage finit une phase ou sort de la boucle.
  while (reste > 0) {
    const dureePhase = durees[attaque.phase];
    const pas = Math.min(reste, Math.max(0, dureePhase - attaque.temps));
    const avant = attaque.temps;
    attaque.temps += pas;
    reste -= pas;
    const impact = durees.actif / 4;
    if (attaque.type === "punch" && attaque.phase === "actif" && avant < impact && attaque.temps >= impact) {
      degats = impactPoingBoss(scene, attaque, temps);
    }
    if (attaque.temps < dureePhase - 0.000001) break;
    if (attaque.phase === "annonce") {
      attaque.phase = "actif";
      attaque.temps = 0;
      if (attaque.type === "vapeur") {
        tirerVapeurBoss(scene, boss, attaque);
        noteBoss(scene, 300, 0.35, 0.16, 0, "sawtooth", 120);
      } else if (attaque.type === "saut") {
        boss.solide = false;
        noteBoss(scene, 220, 0.25, 0.12, 0, "triangle", 340);
      }
    } else if (attaque.phase === "actif") {
      if (attaque.type === "saut") {
        boss.x = attaque.x;
        boss.y = attaque.y;
        boss.solide = true;
        if (joueurDansCercle(scene.joueur, attaque.x, attaque.y, attaque.rayon) && temps >= scene.joueur.prochainDegat) {
          infligerDegatsJoueur(scene.joueur, degatsBoss(scene, BOSS_DEGATS_SAUT), attaque.x, attaque.y, temps, scene);
          degats = true;
        }
        ecarterJoueurDuBoss(scene, boss);
        effetImpactSautBoss(scene, attaque);
      }
      attaque.phase = "retour";
      attaque.temps = 0;
    } else {
      boss.etat = "repos";
      boss.attaque = null;
      boss.reposTemps = 0;
      boss.solide = true;
      boss.hauteurSaut = 0;
      boss.echelleX = BOSS_ECHELLE;
      boss.echelleY = BOSS_ECHELLE;
      return degats;
    }
  }
  // Positionne le corps et dessine l’attaque pour le temps courant.
  if (attaque.type === "saut") {
    if (attaque.phase === "annonce") {
      const progression = Math.min(1, attaque.temps / durees.annonce);
      boss.echelleX = BOSS_ECHELLE * (1 + 0.05 * progression);
      boss.echelleY = BOSS_ECHELLE * (1 - 0.08 * progression);
      boss.jitterX = Math.sin(attaque.temps * 0.07) * 2 * progression;
    } else if (attaque.phase === "actif") {
      const progression = Math.min(1, attaque.temps / durees.actif);
      boss.x = attaque.departX + (attaque.x - attaque.departX) * progression;
      boss.y = attaque.departY + (attaque.y - attaque.departY) * progression;
      boss.hauteurSaut = Math.sin(Math.PI * progression) * 140;
      boss.echelleX = BOSS_ECHELLE;
      boss.echelleY = BOSS_ECHELLE;
    } else {
      boss.echelleX = BOSS_ECHELLE;
      boss.echelleY = BOSS_ECHELLE;
    }
  } else if (attaque.type === "punch") {
    if (attaque.phase === "annonce") {
      const progression = Math.min(1, attaque.temps / durees.annonce);
      boss.jitterX = -attaque.directionX * 7 * progression;
      boss.jitterY = -attaque.directionY * 5 * progression;
    } else if (attaque.phase === "actif") {
      const avancement = Math.min(1, attaque.temps / durees.actif);
      const poussee = extensionPoingBoss(avancement);
      boss.jitterX = attaque.directionX * 14 * poussee;
      boss.jitterY = attaque.directionY * 10 * poussee;
    }
  }
  dessinerAttaqueBoss(boss);
  return degats;
}

function atterrirBoss(scene, boss) {
  // Marque l’impact au sol, secoue la caméra et passe au démarrage mécanique.
  boss.x = boss.cibleX;
  boss.y = boss.cibleY;
  boss.sprite.setPosition(boss.x, boss.y);
  boss.etat = "demarrage";
  boss.etape = "moteur";
  boss.tempsEtape = 0;
  boss.prochainBruit = 0;
  boss.prochaineVapeur = 0;
  if (boss.hud) {
    boss.hud.setVisible(true);
    scene.tweens.add({ targets: boss.hud, alpha: 1, duration: 260 });
  }
  dessinerOmbreBoss(boss, 0.3, 200, 52);
  scene.cameras?.main?.shake(520, 0.022);
  // Poussière et vapeur projetées autour des pieds.
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    souffleBoss(scene, boss.x + Math.cos(angle) * 50, boss.y + 60 + Math.sin(angle) * 20,
      20, i % 2 ? 0xf0c27a : 0xf6e7c8, Math.cos(angle) * 110, -30 - Math.sin(angle) * 20, 420);
  }
  noteBoss(scene, 80, 0.55, 0.5, 0, "sine", 32);
  noteBoss(scene, 50, 0.4, 0.32, 0, "square", 28);
  noteBoss(scene, 260, 0.3, 0.12, 0.05, "sawtooth", 90);
}

function mettreAJourEntreeBoss(scene, boss, delta) {
  // Déplace l’aéronef, fait tomber le boss puis déclenche l’impact au sol.
  boss.tempsEtape += delta;
  const cibleX = boss.cibleX;
  const cibleY = boss.cibleY;
  if (boss.etape === "aeronef") {
    const progression = Math.min(1, boss.tempsEtape / BOSS_DUREE_AIRONEF);
    const doux = 1 - (1 - progression) ** 3;
    const x = boss.aeronefDepartX + (boss.aeronefArriveX - boss.aeronefDepartX) * doux;
    const y = boss.aeronefDepartY + (boss.aeronefArriveY - boss.aeronefDepartY) * doux;
    if (boss.aeronef) {
      boss.aeronef.setPosition(x, y + Math.sin(progression * 9) * 4 * progression);
      boss.aeronef.setRotation((1 - progression) * -0.06);
      // Le colosse se balance sous les deux élingues jusqu’au largage.
      const balancement = Math.sin(progression * Math.PI * 3) * (1 - progression) * 55;
      const chargeX = x + balancement;
      const chargeY = y + boss.longueurSuspension;
      boss.sprite.setVisible(true).setScale(1.15).setFrame(63);
      boss.sprite.setPosition(chargeX, chargeY).setRotation(-balancement / 380);
      for (const cote of [-1, 1]) {
        const crochet = x + cote * 44;
        const fixation = chargeX + cote * 48;
        boss.dessin.lineStyle(7, 0x20172e);
        boss.dessin.lineBetween(crochet, y, fixation, chargeY - 15);
        boss.dessin.lineStyle(3, 0xc98f4a);
        boss.dessin.lineBetween(crochet, y, fixation, chargeY - 15);
      }
    }
    // L’ombre grandit à l’endroit où le boss va atterrir.
    const facteur = 0.25 + 0.55 * progression;
    dessinerOmbreBoss(boss, 0.1 + 0.12 * progression, 200 * facteur, 52 * facteur);
    if (progression >= 1) {
      boss.etape = "chute";
      boss.tempsEtape = 0;
      boss.sprite.setRotation(0);
      noteBoss(scene, 190, 0.35, 0.12, 0, "square", 90);
    }
    return;
  }
  const progression = Math.min(1, boss.tempsEtape / BOSS_DUREE_CHUTE);
  const accelere = progression * progression;
  const departY = boss.aeronefArriveY + boss.longueurSuspension;
  boss.sprite.setScale(1.15 + (BOSS_ECHELLE - 1.15) * accelere);
  for (let i = 0; i < 10; i++) {
    const x = cibleX + (i % 2 ? 1 : -1) * (74 + 6 * i);
    const y = departY + (cibleY - departY) * accelere - (i * 17 % 80);
    boss.dessin.lineStyle(3, 0xffe9ad, progression * 0.9);
    boss.dessin.lineBetween(x, y, x, y - 25 - 60 * progression);
  }
  boss.sprite.setFrame(64 + Math.min(7, Math.floor(progression * 8)));
  boss.sprite.setPosition(cibleX, departY + (cibleY - departY) * accelere);
  if (boss.aeronef) {
    boss.aeronef.setPosition(boss.aeronefArriveX, boss.aeronefArriveY + Math.sin(boss.tempsEtape * 0.012) * 5);
  }
  const facteur = 0.8 + 0.2 * progression;
  dessinerOmbreBoss(boss, 0.22 + 0.08 * progression, 200 * facteur, 52 * facteur);
  if (progression >= 1) atterrirBoss(scene, boss);
}

function chaufferMoteur(scene, boss) {
  // La même progression commande les vibrations du moteur et le départ de l’aéronef.
  const progression = Math.min(1, boss.tempsEtape / BOSS_DUREE_DEMARRAGE);
  const vibration = 1 + 2 * progression;
  const choc = Math.min(1, progression * 1.65);
  dessinerEclatsBoss(boss.bras, boss.x, boss.y + 104, choc, 210, 0xffbd56);
  boss.dessin.lineStyle(5, 0xffdb9c, 1 - choc);
  boss.dessin.strokeEllipse(boss.x, boss.y + 104, 100 + 420 * choc, 30 + 96 * choc);
  // Les fissures partent des deux pieds, puis disparaissent lorsque la poussière retombe.
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    let x = boss.x;
    let y = boss.y + 104;
    for (let j = 0; j < 5; j++) {
      const direction = angle + Math.sin(i + j * 4) * 0.55;
      const longueur = (32 + i % 4 * 5) * Math.min(1, choc * 4);
      const finX = x + longueur * Math.cos(direction);
      const finY = y + longueur * Math.sin(direction) * 0.42;
      boss.dessin.lineStyle(7 - j, 0x391c30, 1 - progression);
      boss.dessin.lineBetween(x, y, finX, finY);
      x = finX;
      y = finY;
    }
  }
  boss.jitterX = Math.sin(boss.tempsEtape * 0.07) * vibration;
  boss.jitterY = Math.cos(boss.tempsEtape * 0.11) * vibration * 0.6;
  boss.sprite.setFrame(72 + Math.min(7, Math.floor(progression * 8)));
  boss.sprite.setPosition(boss.x + boss.jitterX, boss.y + boss.jitterY);
  boss.sprite.setTint(progression < 0.45 ? 0xffd9a8 : 0xfff2d6);
  dessinerOmbreBoss(boss, 0.3, 200, 52);
  // Petits jets de vapeur et cliquetis réguliers pendant la montée en puissance.
  while (boss.tempsEtape >= boss.prochaineVapeur) {
    souffleBoss(scene, boss.x - 70 + Math.random() * 140, boss.y - 30 + Math.random() * 70,
      10, 0xfff2d6, -30 + Math.random() * 60, -60 - Math.random() * 40, 420);
    boss.prochaineVapeur += 160;
  }
  while (boss.tempsEtape >= boss.prochainBruit) {
    noteBoss(scene, 180 + (boss.prochainBruit % 320), 0.07, 0.07, 0, "square", 130);
    boss.prochainBruit += 260;
  }
  // L’aéronef repart vers le haut à droite une fois le boss posé.
  if (boss.aeronef) {
    const accelere = progression * progression;
    const largeur = scene.scale.width;
    const hauteur = scene.scale.height;
    boss.aeronef.setPosition(
      boss.aeronefArriveX + (largeur * 0.65 + 260) * accelere,
      boss.aeronefArriveY - (hauteur * 0.45 + 260) * accelere + Math.sin(boss.tempsEtape * 0.02) * 6
    );
    boss.aeronef.setRotation(0.08 * accelere);
  }
  if (progression >= 1) lancerRugissement(scene, boss);
}

function lancerRugissement(scene, boss) {
  // Déclenche une seule secousse et un anneau de vapeur à la fin de la chauffe.
  boss.etape = "rugissement";
  boss.tempsEtape = 0;
  if (boss.aeronef) {
    boss.aeronef.destroy();
    boss.aeronef = null;
  }
  scene.cameras?.main?.shake(360, 0.011);
  noteBoss(scene, 130, 0.65, 0.34, 0, "sawtooth", 52);
  noteBoss(scene, 65, 0.55, 0.24, 0.05, "square", 40);
  noteBoss(scene, 520, 0.5, 0.12, 0, "sawtooth", 160);
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2;
    souffleBoss(scene, boss.x + Math.cos(angle) * 60, boss.y + Math.sin(angle) * 42,
      16, 0xfff2d6, Math.cos(angle) * 120, Math.sin(angle) * 90, 480);
  }
}

function mettreAJourDemarrageBoss(scene, boss, delta) {
  // Fait chauffer la machine, fait partir l’aéronef puis déclenche le rugissement.
  boss.tempsEtape += delta;
  if (boss.etape === "moteur") return chaufferMoteur(scene, boss);
  // Rugissement : le boss se redresse et son corps pulse brièvement.
  const progression = Math.min(1, boss.tempsEtape / BOSS_DUREE_RUGISSEMENT);
  const pulsation = Math.sin(Math.PI * progression);
  boss.sprite.setFrame(80 + Math.min(7, Math.floor(progression * 8)));
  boss.sprite.setScale(BOSS_ECHELLE * (1 + 0.06 * pulsation));
  boss.sprite.setTint(0xffe0b0);
  boss.sprite.setPosition(boss.x, boss.y - 4 * pulsation);
  dessinerOmbreBoss(boss, 0.3, 200, 52);
  if (progression >= 1) {
    boss.sprite.clearTint();
    boss.sprite.setScale(BOSS_ECHELLE);
    boss.sprite.setPosition(boss.x, boss.y);
    boss.etat = "repos";
    boss.etape = "";
    boss.reposTemps = 0;
    boss.jitterX = 0;
    boss.jitterY = 0;
    boss.solide = true;
    if (scene.ennemis.indexOf(boss) === -1) scene.ennemis.push(boss);
  }
}

function mettreAJourEnrageBoss(scene, boss, delta) {
  // Joue le cri de rage : secousses, pulsations, fumée et recul forcé du joueur.
  const avant = boss.enrageTemps;
  boss.enrageTemps += delta;
  actualiserVieBoss(boss, delta, 180);
  const progression = Math.min(1, boss.enrageTemps / BOSS_DUREE_ENRAGE);
  // L’énergie converge pendant une seconde, puis le blindage s’ouvre et libère la pression.
  const charge = Math.min(1, boss.enrageTemps / BOSS_DUREE_CHARGE);
  const explosion = Math.max(0, (boss.enrageTemps - BOSS_DUREE_CHARGE) / (BOSS_DUREE_ENRAGE - BOSS_DUREE_CHARGE));
  const vibration = 4 * charge * (1 - explosion);
  boss.jitterX = Math.sin(boss.enrageTemps * 0.08) * vibration;
  boss.jitterY = Math.cos(boss.enrageTemps * 0.11) * vibration;
  boss.sprite.flipX = scene.joueur.x < boss.x;
  if (charge < 1) {
    for (let i = 0; i < 32; i++) {
      const angle = i * Math.PI / 16 + charge * 1.8;
      const rayon = 20 + (1 - charge) * (130 + i % 5 * 30);
      const x = boss.x + Math.cos(angle) * rayon;
      const y = boss.y + Math.sin(angle) * rayon;
      boss.bras.lineStyle(3 + i % 3, i % 2 ? 0x55edff : 0xffffff, charge);
      boss.bras.lineBetween(x, y, x + Math.cos(angle) * 22, y + Math.sin(angle) * 22);
    }
  } else {
    if (avant < BOSS_DUREE_CHARGE) {
      boss.sprite.setTexture("colosse-surchauffe", 80);
      boss.poing.setTexture("poing-surchauffe");
      scene.cameras?.main?.shake(320, 0.016);
      noteBoss(scene, 110, 0.68, 0.4, 0, "sawtooth", 36);
      noteBoss(scene, 620, 0.48, 0.18, 0, "triangle", 110);
    }
    const onde = Math.min(1, explosion * 1.7);
    dessinerEclatsBoss(boss.bras, boss.x, boss.y, onde, 340, 0xffac53);
    for (let i = 0; i < 3; i++) {
      const rayon = Math.max(0, onde * 420 - i * 58);
      boss.dessin.lineStyle(10 - 3 * i, i === 1 ? 0xffffff : 0x55edff, 1 - onde);
      boss.dessin.strokeCircle(boss.x, boss.y, rayon);
    }
    emettreFumeeBoss(scene, boss, delta, BOSS_INTERVALLE_FUMEE_ENRAGE, true);
  }
  repousserJoueurEnrage(scene, boss, delta);
  if (progression < 1) return;
  if (boss.sprite) {
    boss.sprite.clearTint();
    boss.sprite.setScale(BOSS_ECHELLE);
    boss.sprite.setPosition(boss.x, boss.y);
  }
  boss.echelleX = BOSS_ECHELLE;
  boss.echelleY = BOSS_ECHELLE;
  boss.jitterX = 0;
  boss.jitterY = 0;
  boss.etat = "repos";
  boss.reposTemps = 0;
  boss.fumeeTemps = 0;
}

function avancerColosse(scene, boss, delta, temps) {
  // Joue l’entrée et la surchauffe avant de reprendre le cycle de combat.
  if (boss.etat === "vaincu") {
    mettreAJourDefaiteBoss(scene, boss, delta);
    return false;
  }
  if (boss.etat === "arrivee") {
    mettreAJourEntreeBoss(scene, boss, delta);
    return false;
  }
  if (boss.etat === "demarrage") {
    mettreAJourDemarrageBoss(scene, boss, delta);
    return false;
  }
  if (boss.etat === "enrage") {
    mettreAJourEnrageBoss(scene, boss, delta);
    dessinerOmbreBoss(boss, 0.3, 200, 52);
    appliquerPositionBoss(boss);
    return false;
  }

  // Réduit la traînée de la barre de vie et efface l’éclair du dernier impact reçu.
  actualiserVieBoss(boss, delta, 180);
  actualiserImpactBoss(boss, delta);

  boss.hauteurSaut = 0;
  boss.jitterX = 0;
  boss.jitterY = 0;
  let degats = false;
  if (boss.etat === "repos") {
    boss.echelleX = BOSS_ECHELLE;
    boss.echelleY = BOSS_ECHELLE;
    degats = mettreAJourReposBoss(scene, boss, delta);
    if (boss.attaque) dessinerAttaqueBoss(boss);
  } else if (boss.etat === "attaque") {
    degats = mettreAJourAttaqueBoss(scene, boss, delta, temps);
  }
  if (boss.phase2 && (boss.etat === "repos" || boss.etat === "attaque")) {
    emettreFumeeBoss(scene, boss, delta, BOSS_INTERVALLE_FUMEE, false);
  }
  if (!boss.attaque || boss.attaque.type !== "punch") boss.brasExtension = 0;
  const ombre = boss.hauteurSaut > 0 ? Math.max(0.55, 1 - boss.hauteurSaut / 360) : 1;
  dessinerOmbreBoss(boss, 0.3 * ombre, 200 * ombre, 52 * ombre);
  appliquerPositionBoss(boss);
  return degats;
}
