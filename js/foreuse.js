// La Foreuse titan peut apparaître en Industrie et en Antiquité. Elle passe par les mêmes états
// (arrivee, demarrage, repos, attaque, enrage, vaincu) et partage sa barre de vie et ses effets.
// Les distances sont en pixels, les durées en millisecondes et les angles en radians.
const FOREUSE_LARGEUR = 180;
const FOREUSE_HAUTEUR = 150;
const FOREUSE_ECHELLE = 2;
const FOREUSE_SOL = 50; // Écart entre le centre de la machine et la terre sous ses chenilles.
const FOREUSE_VITESSE = 105;
const FOREUSE_VITESSE_PHASE2 = 160;
const FOREUSE_DISTANCE_ARRET = 190;
// Le repos est tiré au sort entre ces deux durées après chaque attaque.
const FOREUSE_REPOS = [450, 1150];
const FOREUSE_REPOS_PHASE2 = [200, 650];

const FOREUSE_ENTREE = { approche: 2150, silence: 420, jaillit: 360, dressee: 1150, bascule: 480, regime: 900 };
const FOREUSE_PHASES = {
  ruee: { annonce: 900, actif: 560, retour: 500 },
  plongee: { annonce: 620, poursuite: 1500, verrou: 760, sortie: 360, retour: 650 },
  forets: { annonce: 850, actif: 260, retour: 420 },
  eboulement: { annonce: 600, actif: 2000, retour: 450 },
};
// Une attaque qui se répète prévient moins longtemps, mais laisse encore le temps de s’écarter.
const FOREUSE_REPRISES = { ruee: 700, plongee: 460, forets: 480 };
// La poursuite dure plus ou moins longtemps : le joueur ne peut pas compter les secondes.
const PLONGEE_POURSUITE = [800, 2100];

const RUEE_DISTANCE = 640;
const RUEE_POINTE = 120; // La mèche dépasse du centre de la machine.
const RUEE_DEMI_LARGEUR = 70;
const RUEE_DEGATS = 26;
const PLONGEE_VITESSE = 300;
const PLONGEE_RAYON = 120;
const PLONGEE_DEGATS = 28;
const FORET_VITESSE = 430;
const FORET_PORTEE = 1000;
const FORET_DEPART = 90;
const FORET_ECART = 0.24;
const FORET_DEGATS = 14;
const ROCHER_RAYON = 76;
const ROCHER_MECHE = 900; // Temps entre l’apparition du cercle et l’impact.
const ROCHER_CHUTE = 340;
const ROCHER_DEGATS = 18;

const FOREUSE_PANNE = 2200;
const FOREUSE_VOL_MECHE = 900;
const FOREUSE_FIN = 3900;

function demarrerForeuse(scene) {
  // Crée la machine sous terre. Les survivants de la vague précédente restent en jeu.
  scene.prochainSpawnEnnemi = Infinity;
  const joueur = scene.joueur;
  const x = joueur.x + Math.min(230, Math.max(140, scene.scale.width * 0.25));
  const boss = scene.add.rectangle(x, joueur.y, FOREUSE_LARGEUR, FOREUSE_HAUTEUR).setVisible(false);
  boss.estBoss = true;
  boss.foreuse = true;
  boss.solide = true;
  boss.sousTerre = true;
  // La vie suit la même progression que celle du Colosse, soit 900 PV de plus toutes les dix vagues.
  boss.pvMax = BOSS_PV_MAX + 900 * Math.floor(scene.vague.numero / 10);
  boss.pv = boss.pvMax;
  boss.pvAffiche = boss.pvMax;
  boss.etat = "arrivee";
  boss.etape = "approche";
  boss.tempsEtape = 0;
  boss.phase2 = false;
  boss.dernieresAttaques = [];
  boss.reposTemps = 0;
  boss.attaque = null;
  boss.cap = Math.PI; // Vers la gauche, où se trouve le joueur.
  boss.imageMeche = 0;
  boss.distanceTerre = 0;
  boss.frappeTemps = 0;
  boss.impactTemps = 0;
  boss.prochainSonImpact = 0;
  boss.prochaineSecousse = 0;
  boss.prochaineFumee = 0;
  boss.prochainTremblement = 0;
  boss.sprite = scene.add.image(x, boss.y, "foreuse", 72).setScale(FOREUSE_ECHELLE).setDepth(1.5).setVisible(false);
  boss.ombre = scene.add.graphics().setDepth(0.5);
  boss.dessin = scene.add.graphics().setDepth(1);
  boss.bras = scene.add.graphics().setDepth(2.5);
  scene.boss = boss;
  creerHudBoss(scene, boss);
  scene.sonCombat("foreuseApproche");
}

function imageCap(cap) {
  // Convertit une direction en une des neuf vues dessinées vers la droite. La gauche retourne l’image.
  const retournee = Math.cos(cap) < -0.000001;
  const inclinaison = Math.asin(Math.max(-1, Math.min(1, Math.sin(cap))));
  return { ligne: Math.round((inclinaison + Math.PI / 2) / (Math.PI / 8)), retournee };
}

function tournerVers(cap, cible, pas) {
  // Tourne par le côté le plus court, sans dépasser la direction demandée.
  const ecart = Math.atan2(Math.sin(cible - cap), Math.cos(cible - cap));
  if (Math.abs(ecart) <= pas) return cible;
  return cap + Math.sign(ecart) * pas;
}

function tournerMeche(boss, delta, dureeImage) {
  // Avance les huit images de rotation de la mèche et des chenilles.
  boss.imageMeche = (boss.imageMeche + delta / dureeImage) % 8;
}

function placerForeuse(boss, image, enfoncement = 0, tremblement = 0) {
  // Affiche une pose. La partie enfoncée disparaît sous le bord avant du trou.
  const sprite = boss.sprite;
  let x = boss.x + Math.sin(boss.imageMeche * 2.4) * tremblement;
  let y = boss.y - 30 + enfoncement;
  if (boss.impactTemps > 0) {
    const onde = Math.sin(Math.PI * boss.impactTemps / BOSS_REACTION_DUREE);
    x += boss.impactX * 8 * boss.impactForce * onde;
    y += boss.impactY * 6 * boss.impactForce * onde;
  }
  // Le sol se trouve à la ligne 142 de l’image quand la machine est entièrement sortie.
  const lignesVisibles = 142 - enfoncement / FOREUSE_ECHELLE;
  sprite.setVisible(lignesVisibles > 0).setFrame(image).setPosition(Math.round(x), Math.round(y));
  if (enfoncement > 0 && lignesVisibles > 0) sprite.setCrop(0, 0, 176, lignesVisibles);
  else sprite.setCrop();
}

function placerSurChenilles(boss, tremblement = 0) {
  // Choisit la vue qui correspond au cap actuel.
  const vue = imageCap(boss.cap);
  boss.sprite.setFlipX(vue.retournee);
  placerForeuse(boss, vue.ligne * 8 + Math.floor(boss.imageMeche), 0, tremblement);
  // L’ombre reste sous les chenilles, à l’arrière de la mèche.
  boss.ombre.fillStyle(0x101020, 0.32);
  boss.ombre.fillEllipse(boss.x + (vue.retournee ? 36 : -36), boss.y + FOREUSE_SOL, 210, 48);
}

function dessinerTrou(boss, ouverture) {
  // Ouvre un trou sombre bordé de terre sous la machine.
  const y = boss.y + FOREUSE_SOL + 4;
  for (const [couleur, decalage, largeur, hauteur] of [
    [0x5e3a24, 0, 236, 84], [0x2b1620, 2, 212, 68], [0x160f22, 7, 180, 50],
  ]) {
    boss.ombre.fillStyle(couleur, 1);
    boss.ombre.fillEllipse(boss.x, y + decalage, largeur * ouverture, hauteur * ouverture);
  }
}

function poserMotte(scene, x, y, echelle, duree) {
  // Dépose une motte du mineur, agrandie, qui s’efface toute seule.
  const motte = scene.add.image(Math.round(x), Math.round(y), "terre-mineur", Math.floor(Math.random() * 8));
  motte.setScale(echelle).setDepth(-1).setFlipX(Math.random() < 0.5);
  dissiperEffet(scene, motte, 350, { delay: duree });
}

function semerTerre(scene, boss, avantX, avantY, x, y) {
  // Laisse une motte centrale et deux bords tous les 20 pixels, quelle que soit la cadence des images.
  const distance = Math.hypot(x - avantX, y - avantY);
  if (distance === 0) return;
  const dx = (x - avantX) / distance;
  const dy = (y - avantY) / distance;
  boss.distanceTerre += distance;
  while (boss.distanceTerre >= 20) {
    boss.distanceTerre -= 20;
    const motteX = x - dx * boss.distanceTerre;
    const motteY = y - dy * boss.distanceTerre + FOREUSE_SOL;
    for (const cote of [-1, 0, 1]) {
      const ecart = cote * (26 + Math.random() * 10);
      poserMotte(scene, motteX - dy * ecart, motteY + dx * ecart, cote === 0 ? 2.4 : 1.6, 900);
    }
    if (Math.random() < 0.5) {
      souffleBoss(scene, motteX, motteY - 8, 11, 0xb88a5c, -dx * 30, -34, 380);
    }
  }
}

function gerbeTerre(scene, x, y, nombre, force) {
  // Projette des pierres qui montent, retombent puis disparaissent.
  for (let i = 0; i < nombre; i++) {
    const pierre = scene.add.image(x, y, i % 3 === 0 ? "terre-mineur" : "caillou");
    const sens = i % 2 ? 1 : -1;
    const duree = 420 + Math.random() * 480;
    const arrivee = x + sens * (40 + Math.random() * 170) * force;
    pierre.setScale(1 + Math.random() * 1.2).setDepth(4);
    scene.tweens.add({ targets: pierre, x: arrivee, angle: sens * 360, duration: duree });
    scene.tweens.add({
      targets: pierre, y: y - (70 + Math.random() * 170) * force, duration: duree / 2,
      ease: "Quad.easeOut", yoyo: true,
      onComplete() {
        // Retire la pierre dès qu’elle retombe au sol.
        pierre.destroy();
      },
    });
  }
}

function couronneTerre(scene, x, y, rayon) {
  // Pose un bourrelet de mottes autour du trou.
  for (let i = 0; i < 18; i++) {
    const angle = i * Math.PI / 9;
    poserMotte(scene, x + Math.cos(angle) * rayon, y + Math.sin(angle) * rayon * 0.38, 1.8 + (i % 3) * 0.3, 1500);
  }
}

function dessinerFissures(boss, x, y, progression, rayon) {
  // Étire des fissures brisées autour d’un point. Les mêmes angles reviennent à chaque image.
  for (let i = 0; i < 11; i++) {
    const angle = i * 2 * Math.PI / 11;
    let departX = x;
    let departY = y;
    for (let j = 1; j <= 4; j++) {
      const direction = angle + Math.sin(i * 5 + j * 3) * 0.6;
      const longueur = rayon / 4 * progression;
      const finX = departX + Math.cos(direction) * longueur;
      const finY = departY + Math.sin(direction) * longueur * 0.45;
      boss.dessin.lineStyle(10 - 2 * j, 0x2b1620, 0.9);
      boss.dessin.lineBetween(departX, departY, finX, finY);
      if (j < 3) {
        boss.dessin.lineStyle(3, 0xff8a3c, progression * 0.8);
        boss.dessin.lineBetween(departX, departY, finX, finY);
      }
      departX = finX;
      departY = finY;
    }
  }
}

function faireTrembler(scene, boss, delta, force) {
  // Renouvelle une courte secousse pour faire varier sa force pendant une séquence.
  boss.prochainTremblement -= delta;
  if (boss.prochainTremblement > 0) return;
  boss.prochainTremblement = 90;
  scene.cameras.main.shake(110, force);
}

function positionApproche(scene, boss, progression) {
  // Décrit un tour et demi autour du joueur, du bord de l’écran jusqu’au point de sortie.
  const joueur = scene.joueur;
  const angle = Math.PI - 3 * Math.PI * progression;
  const loin = Math.max(scene.scale.width, scene.scale.height) * 0.7;
  const rayon = loin + (boss.x - joueur.x - loin) * Math.sqrt(progression);
  return { x: joueur.x + Math.cos(angle) * rayon, y: joueur.y + Math.sin(angle) * rayon * 0.62 };
}

function afficherTitreForeuse(scene) {
  // Plaque le nom de la machine à l’écran au moment où elle retombe.
  const largeur = scene.scale.width;
  // Sur les petits écrans, les capacités remontent et occupent la place habituelle du titre.
  const hauteur = scene.scale.height * (largeur <= 700 ? 0.58 : 0.74);
  const titre = scene.add.text(largeur / 2, hauteur, "FOREUSE TITAN", {
    font: Math.min(88, Math.floor(largeur / 8)) + 'px "Jersey 10", monospace',
    color: "#ffcf5c", stroke: "#160f22", strokeThickness: 10,
  });
  titre.setOrigin(0.5).setScrollFactor(0).setDepth(21);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    titre.setScale(2.2);
    scene.tweens.add({ targets: titre, scale: 1, duration: 170, ease: "Quad.easeIn" });
  }
  dissiperEffet(scene, titre, 300, { delay: 1500 });
}

function changerEtapeEntree(scene, boss) {
  // Passe au moment suivant de l’entrée et lance le bruit et les débris correspondants.
  const sol = boss.y + FOREUSE_SOL;
  boss.tempsEtape = 0;
  if (boss.etape === "approche") {
    boss.etape = "silence";
  } else if (boss.etape === "silence") {
    boss.etape = "jaillit";
    scene.sonCombat("foreuseJaillit");
    scene.cameras.main.shake(620, 0.026, true);
    scene.cameras.main.flash(130, 255, 236, 190);
    gerbeTerre(scene, boss.x, sol, 34, 1.5);
    couronneTerre(scene, boss.x, sol, 118);
    animerCercle(scene, boss.x, sol, 30, 330, 0xffe6a8);
  } else if (boss.etape === "jaillit") {
    boss.etape = "dressee";
    scene.sonCombat("foreuseCorne");
  } else if (boss.etape === "dressee") {
    boss.etape = "bascule";
  } else if (boss.etape === "bascule") {
    boss.etat = "demarrage";
    boss.etape = "regime";
    boss.sousTerre = false;
    scene.sonCombat("foreuseChoc");
    scene.sonCombat("foreuseRegime");
    scene.cameras.main.shake(460, 0.024, true);
    gerbeTerre(scene, boss.x, sol + 10, 18, 1);
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      souffleBoss(scene, boss.x + Math.cos(angle) * 90, sol + Math.sin(angle) * 30, 20,
        i % 2 ? 0xd9a566 : 0xf0d9b0, Math.cos(angle) * 120, Math.sin(angle) * 40 - 12, 520);
    }
    afficherTitreForeuse(scene);
    boss.hud.setVisible(true);
    scene.tweens.add({ targets: boss.hud, alpha: 1, duration: 260 });
  } else {
    reposerForeuse(boss);
    boss.etape = "";
    scene.ennemis.push(boss);
  }
}

function avancerEntreeForeuse(scene, boss, delta) {
  // Enchaîne la traînée, le silence, le jaillissement, le cri et la chute sur les chenilles.
  const duree = FOREUSE_ENTREE[boss.etape];
  const avant = boss.tempsEtape / duree;
  boss.tempsEtape = Math.min(duree, boss.tempsEtape + delta);
  const progression = boss.tempsEtape / duree;
  const sol = boss.y + FOREUSE_SOL;
  boss.sprite.setFlipX(true);

  if (boss.etape === "approche") {
    // Découpe le trajet pour garder une courbe régulière même après une image lente.
    let depart = positionApproche(scene, boss, avant);
    for (let i = 1; i <= 8; i++) {
      const arrivee = positionApproche(scene, boss, avant + (progression - avant) * i / 8);
      semerTerre(scene, boss, depart.x, depart.y, arrivee.x, arrivee.y);
      depart = arrivee;
    }
    faireTrembler(scene, boss, delta, 0.001 + 0.009 * progression * progression);
  } else if (boss.etape === "silence") {
    // Plus aucun bruit : seules les fissures annoncent le point de sortie.
    dessinerFissures(boss, boss.x, sol, Math.sqrt(progression), 190);
  } else if (boss.etape === "jaillit") {
    // La montée ralentit à l’approche de la hauteur finale.
    tournerMeche(boss, delta, 22);
    dessinerTrou(boss, Math.min(1, progression * 4));
    placerForeuse(boss, 72 + Math.floor(boss.imageMeche), Math.max(1, 290 * (1 - progression) ** 3));
  } else if (boss.etape === "dressee") {
    avancerCriForeuse(scene, boss, delta, progression);
  } else if (boss.etape === "bascule") {
    // La chute accélère jusqu’au contact des chenilles avec le sol.
    dessinerTrou(boss, 1);
    placerForeuse(boss, 80 + Math.min(7, Math.floor(8 * progression * progression)));
  } else {
    tournerMeche(boss, delta, 60 - 35 * progression);
    dessinerFissures(boss, boss.x, sol, 1 - progression, 210);
    placerSurChenilles(boss, 3 * (1 - progression));
  }
  if (progression >= 1) changerEtapeEntree(scene, boss);
}

function avancerCriForeuse(scene, boss, delta, progression) {
  // Dresse la mèche vers le ciel pendant que la corne retentit.
  const sol = boss.y + FOREUSE_SOL;
  tournerMeche(boss, delta, 26);
  dessinerTrou(boss, 1);
  placerForeuse(boss, 72 + Math.floor(boss.imageMeche), 1, 2);
  faireTrembler(scene, boss, delta, 0.006);
  boss.prochaineFumee -= delta;
  while (boss.prochaineFumee <= 0) {
    boss.prochaineFumee += 70;
    const cote = Math.random() < 0.5 ? -1 : 1;
    souffleBoss(scene, boss.x + cote * (60 + Math.random() * 40), sol - 10, 15, 0xf0d9b0, cote * 110, -50, 480);
  }
  for (let i = 0; i < 3; i++) {
    const onde = (progression * 3 + i / 3) % 1;
    boss.dessin.lineStyle(5, 0xffe6a8, (1 - onde) * 0.7);
    boss.dessin.strokeCircle(boss.x, boss.y - 60, 60 + 300 * onde);
  }
}

function dureePhaseForeuse(boss, attaque) {
  // En surchauffe, le joueur dispose encore de 570 ms pour quitter la zone de sortie.
  let duree = FOREUSE_PHASES[attaque.type][attaque.phase];
  if (attaque.phase === "poursuite") duree = attaque.poursuite;
  if (attaque.phase === "annonce" && attaque.reprise) duree = FOREUSE_REPRISES[attaque.type];
  if (!boss.phase2 || attaque.phase === "actif" || attaque.phase === "sortie") return duree;
  return Math.round(duree * 0.75);
}

function tirerEntre(bornes) {
  // Renvoie une durée au hasard entre un minimum et un maximum.
  return bornes[0] + Math.random() * (bornes[1] - bornes[0]);
}

function reposerForeuse(boss) {
  // Change à chaque fois la durée du repos et le côté par lequel la machine contourne le joueur.
  boss.etat = "repos";
  boss.reposTemps = 0;
  boss.dureeRepos = tirerEntre(boss.phase2 ? FOREUSE_REPOS_PHASE2 : FOREUSE_REPOS);
  boss.detour = Math.floor(Math.random() * 3) - 1;
}

function choisirAttaqueForeuse(boss, distance) {
  // Tire une attaque au sort. Un grand poids donne plus de chances, la dernière attaque n’en a aucune.
  const poids = { ruee: 3, plongee: 3, forets: 3, eboulement: 2 };
  if (distance > 420) poids.forets += 2;
  else poids.plongee += 1;
  const [derniere, avantDerniere] = boss.dernieresAttaques;
  if (avantDerniere) poids[avantDerniere] /= 2;
  if (derniere) poids[derniere] = 0;
  let tirage = Math.random() * (poids.ruee + poids.plongee + poids.forets + poids.eboulement);
  for (const type in poids) {
    tirage -= poids[type];
    if (tirage < 0) return type;
  }
  return derniere === "ruee" ? "plongee" : "ruee";
}

function choisirReprises(type, motif, phase2) {
  // Décide combien de fois l’attaque recommence avant que la machine se repose.
  if (motif === "rafale") return phase2 ? 4 : 2;
  if (type === "ruee") return Math.floor(Math.random() * (phase2 ? 3 : 2));
  if (type === "plongee") {
    const chanceDeReplonger = phase2 ? 0.6 : 0.3;
    if (Math.random() < chanceDeReplonger) return 1;
  }
  return 0;
}

function viserForeuse(scene, boss) {
  // Fixe la direction de l’attaque au début de son annonce et prépare les lignes de tir.
  const attaque = boss.attaque;
  attaque.angle = Math.atan2(scene.joueur.y - boss.y, scene.joueur.x - boss.x);
  attaque.departX = boss.x;
  attaque.departY = boss.y;
  attaque.touche = false;
  attaque.poursuite = tirerEntre(PLONGEE_POURSUITE);
  attaque.directions = [];
  if (attaque.type === "eboulement") {
    // Lève la mèche vers le ciel, du côté du joueur.
    attaque.angle = -Math.PI / 2 + (scene.joueur.x < boss.x ? -0.01 : 0.01);
  }
  if (attaque.type === "forets") preparerDirectionsForets(attaque, boss.phase2);
}

function preparerDirectionsForets(attaque, phase2) {
  // La rafale vise droit devant. La couronne couvre un tour complet et l’éventail reste centré sur le joueur.
  let nombre = 1;
  let depart = attaque.angle;
  let ecart = FORET_ECART;
  if (attaque.motif === "couronne") {
    nombre = phase2 ? 10 : 8;
    ecart = 2 * Math.PI / nombre;
    depart = Math.random() * ecart;
  } else if (attaque.motif !== "rafale") {
    nombre = phase2 ? 5 : 3;
    depart -= (nombre - 1) / 2 * ecart;
  }
  for (let i = 0; i < nombre; i++) {
    const angle = depart + i * ecart;
    attaque.directions.push({ x: Math.cos(angle), y: Math.sin(angle) });
  }
}

function preparerAttaqueForeuse(scene, boss, type, motif) {
  // Tire au sort l’attaque, sa forme et ses répétitions. Les tests peuvent imposer le type et le motif.
  const distance = Math.hypot(scene.joueur.x - boss.x, scene.joueur.y - boss.y);
  type ||= choisirAttaqueForeuse(boss, distance);
  if (type === "forets") motif ||= ["eventail", "couronne", "rafale"][Math.floor(Math.random() * 3)];
  boss.dernieresAttaques = [type, boss.dernieresAttaques[0]];
  boss.attaque = { type, motif, phase: "annonce", temps: 0, reprise: false, rochers: [] };
  boss.attaque.reprises = choisirReprises(type, motif, boss.phase2);
  viserForeuse(scene, boss);
  boss.etat = "attaque";
  scene.sonCombat(type === "plongee" ? "foreusePlonge" : "foreuseRegime");
}

function reprendreAttaqueForeuse(scene, boss) {
  // Recommence la même attaque en visant la nouvelle position du joueur.
  const attaque = boss.attaque;
  attaque.reprises--;
  attaque.reprise = true;
  attaque.phase = "annonce";
  boss.sousTerre = false;
  boss.solide = true;
  viserForeuse(scene, boss);
  scene.sonCombat(attaque.type === "plongee" ? "foreusePlonge" : "foreuseRegime");
}

function avancerReposForeuse(scene, boss, delta) {
  // Vise le joueur et s’en approche, tout droit ou en le contournant, avant l’attaque suivante.
  const dx = scene.joueur.x - boss.x;
  const dy = scene.joueur.y - boss.y;
  const distance = Math.hypot(dx, dy);
  boss.cap = tournerVers(boss.cap, Math.atan2(dy, dx), 3.4 * delta / 1000);
  tournerMeche(boss, delta, 70);
  if (distance > FOREUSE_DISTANCE_ARRET) {
    let vitesse = boss.phase2 ? FOREUSE_VITESSE_PHASE2 : FOREUSE_VITESSE;
    if (scene.competences.Chronos) vitesse /= 2;
    const pas = Math.min(vitesse * delta / 1000, distance - FOREUSE_DISTANCE_ARRET);
    const direction = boss.cap + boss.detour * 0.9;
    deplacerCarre(boss, Math.cos(direction) * pas, Math.sin(direction) * pas, scene.ennemis.concat(scene.joueur));
  }
  placerSurChenilles(boss, 1);
  boss.reposTemps += delta;
  if (boss.reposTemps >= boss.dureeRepos) preparerAttaqueForeuse(scene, boss);
}

function degagerJoueurForeuse(scene, boss, delta) {
  // Si la machine s’arrête sur le joueur, le fait glisser vers le bord le plus proche.
  const joueur = scene.joueur;
  const dx = joueur.x - boss.x;
  const dy = joueur.y - boss.y;
  const manqueX = (boss.displayWidth + joueur.displayWidth) / 2 + 2 - Math.abs(dx);
  const manqueY = (boss.displayHeight + joueur.displayHeight) / 2 + 2 - Math.abs(dy);
  if (manqueX <= 0 || manqueY <= 0) return;
  const pas = 0.7 * delta;
  if (manqueX < manqueY) joueur.x += (dx < 0 ? -1 : 1) * Math.min(pas, manqueX);
  else joueur.y += (dy < 0 ? -1 : 1) * Math.min(pas, manqueY);
}

function blesserParForeuse(scene, attaque, degats, x, y, temps) {
  // Une attaque touche une seule fois et respecte le délai d’invulnérabilité du joueur.
  if (attaque.touche || temps < scene.joueur.prochainDegat) return false;
  attaque.touche = true;
  infligerDegatsJoueur(scene.joueur, degatsBoss(scene, degats), x, y, temps, scene);
  return true;
}

function joueurDansRuee(joueur, attaque, debut, fin) {
  // Compare le centre du joueur au couloir annoncé, entre deux distances depuis le départ.
  const dx = joueur.x - attaque.departX;
  const dy = joueur.y - attaque.departY;
  const avance = dx * Math.cos(attaque.angle) + dy * Math.sin(attaque.angle);
  const ecart = Math.abs(dy * Math.cos(attaque.angle) - dx * Math.sin(attaque.angle));
  return ecart <= (attaque.demiLargeur ?? RUEE_DEMI_LARGEUR) && avance >= Math.max(0, debut) && avance <= fin;
}

function avancerRueeForeuse(scene, boss, avant, temps) {
  // Parcourt 640 pixels en ralentissant et vérifie toute la distance franchie pendant l’image.
  const attaque = boss.attaque;
  const duree = dureePhaseForeuse(boss, attaque);
  const debut = RUEE_DISTANCE * (1 - (1 - avant / duree) ** 1.6);
  const fin = RUEE_DISTANCE * (1 - (1 - attaque.temps / duree) ** 1.6);
  const x = attaque.departX + Math.cos(attaque.angle) * fin;
  const y = attaque.departY + Math.sin(attaque.angle) * fin;
  semerTerre(scene, boss, boss.x, boss.y, x, y);
  boss.x = x;
  boss.y = y;
  if (!joueurDansRuee(scene.joueur, attaque, debut - 30, fin + RUEE_POINTE)) return false;
  return blesserParForeuse(scene, attaque, RUEE_DEGATS, boss.x, boss.y, temps);
}

function poursuivreSousTerre(scene, boss, delta) {
  // Suit le joueur sous terre en laissant des mottes, sans pouvoir être touchée.
  const dx = scene.joueur.x - boss.x;
  const dy = scene.joueur.y - boss.y;
  const distance = Math.hypot(dx, dy);
  if (distance === 0) return;
  let vitesse = PLONGEE_VITESSE;
  if (boss.phase2) vitesse *= 1.25;
  if (scene.competences.Chronos) vitesse /= 2;
  const pas = Math.min(distance, vitesse * delta / 1000);
  const x = boss.x + dx / distance * pas;
  const y = boss.y + dy / distance * pas;
  semerTerre(scene, boss, boss.x, boss.y, x, y);
  boss.x = x;
  boss.y = y;
}

function tirerForets(scene, boss) {
  // Lance les mèches sur les lignes annoncées. Les coups d’épée peuvent les arrêter.
  for (const direction of boss.attaque.directions) {
    const image = boss.phase2 ? "foret-surchauffe" : "foret";
    const foret = scene.add.image(boss.x + direction.x * FORET_DEPART, boss.y + direction.y * FORET_DEPART, image, 0);
    foret.setDepth(3).setRotation(Math.atan2(direction.y, direction.x));
    // Même zone ronde et même animation de huit images que les boules de vapeur du Colosse.
    foret.vapeurBoss = true;
    foret.rayonNoyau = 16;
    foret.premiereImage = 0;
    foret.vx = direction.x * FORET_VITESSE;
    foret.vy = direction.y * FORET_VITESSE;
    foret.degats = degatsBoss(scene, FORET_DEGATS);
    foret.distanceParcourue = 0;
    foret.portee = FORET_PORTEE;
    scene.projectiles.push(foret);
  }
}

function lacherRocher(scene, x, y) {
  // Fait tomber un rocher du ciel jusqu’au centre de son cercle.
  const rocher = scene.add.image(x, y - 460, "caillou").setScale(5).setDepth(5);
  scene.tweens.add({
    targets: rocher, y, angle: 200, duration: ROCHER_CHUTE, ease: "Quad.easeIn",
    onComplete() {
      // Les éclats remplacent le rocher dès qu’il touche le sol.
      rocher.destroy();
    },
  });
}

function avancerEboulement(scene, boss, temps) {
  // Ajoute des cercles au fil de l’attaque, lâche les rochers puis blesse le joueur resté dessous.
  const attaque = boss.attaque;
  const nombre = boss.phase2 ? 9 : 6;
  const intervalle = (FOREUSE_PHASES.eboulement.actif - ROCHER_MECHE) / (nombre - 1);
  while (attaque.rochers.length < nombre && attaque.temps >= attaque.rochers.length * intervalle) {
    // Un rocher sur deux vise le joueur. Les autres lui coupent la route au hasard.
    const vise = attaque.rochers.length % 2 === 0;
    const angle = Math.random() * 2 * Math.PI;
    const ecart = vise ? Math.random() * 40 : 130 + Math.random() * 200;
    attaque.rochers.push({
      x: scene.joueur.x + Math.cos(angle) * ecart,
      y: scene.joueur.y + Math.sin(angle) * ecart,
      impact: attaque.rochers.length * intervalle + ROCHER_MECHE,
    });
  }
  let degats = false;
  for (const rocher of attaque.rochers) {
    if (!rocher.lache && attaque.temps >= rocher.impact - ROCHER_CHUTE) {
      rocher.lache = true;
      lacherRocher(scene, rocher.x, rocher.y);
    }
    if (rocher.tombe || attaque.temps < rocher.impact - 0.000001) continue;
    rocher.tombe = true;
    scene.sonCombat("foreuseChoc");
    scene.cameras.main.shake(120, 0.007, true);
    gerbeTerre(scene, rocher.x, rocher.y, 7, 0.5);
    animerCercle(scene, rocher.x, rocher.y, 20, ROCHER_RAYON * 1.2, 0xffc568);
    if (!joueurDansCercle(scene.joueur, rocher.x, rocher.y, ROCHER_RAYON)) continue;
    if (blesserParForeuse(scene, attaque, ROCHER_DEGATS, rocher.x, rocher.y, temps)) degats = true;
  }
  return degats;
}

function dessinerRochers(boss) {
  // Remplit chaque cercle jusqu’à l’impact de son rocher.
  for (const rocher of boss.attaque.rochers) {
    if (rocher.tombe) continue;
    const progression = 1 - (rocher.impact - boss.attaque.temps) / ROCHER_MECHE;
    dessinerCercleDanger(boss.dessin, rocher.x, rocher.y, ROCHER_RAYON, progression, false);
  }
}

function jaillirSousJoueur(scene, boss, temps) {
  // Perce le sol au centre du cercle et blesse le joueur encore à l’intérieur.
  const sol = boss.y + FOREUSE_SOL;
  scene.sonCombat("foreuseJaillit");
  scene.cameras.main.shake(380, 0.021, true);
  gerbeTerre(scene, boss.x, sol, 22, 1.1);
  couronneTerre(scene, boss.x, sol, 110);
  animerCercle(scene, boss.x, boss.y, 40, PLONGEE_RAYON * 1.3, 0xffc568);
  if (!joueurDansCercle(scene.joueur, boss.x, boss.y, PLONGEE_RAYON)) return false;
  return blesserParForeuse(scene, boss.attaque, PLONGEE_DEGATS, boss.x, boss.y, temps);
}

function changerPhaseForeuse(scene, boss, temps) {
  // Passe à la phase suivante et déclenche une seule fois ses effets.
  const attaque = boss.attaque;
  const phases = Object.keys(FOREUSE_PHASES[attaque.type]);
  const suivante = phases[phases.indexOf(attaque.phase) + 1];
  attaque.temps = 0;
  if (!suivante) {
    boss.attaque = null;
    reposerForeuse(boss);
    return false;
  }
  if (suivante === "retour" && attaque.reprises > 0) {
    reprendreAttaqueForeuse(scene, boss);
    return false;
  }
  attaque.phase = suivante;
  if (suivante === "actif" && attaque.type === "ruee") {
    boss.cap = attaque.angle;
    boss.solide = false;
    scene.sonCombat("foreuseRuee");
    scene.cameras.main.shake(260, 0.01, true);
  } else if (suivante === "actif" && attaque.type === "forets") {
    tirerForets(scene, boss);
    scene.sonCombat("foreuseTir");
  } else if (suivante === "poursuite") {
    boss.sousTerre = true;
    boss.solide = false;
    boss.sprite.setVisible(false);
    couronneTerre(scene, boss.x, boss.y + FOREUSE_SOL, 100);
  } else if (suivante === "verrou") {
    scene.sonCombat("foreuseRegime");
  } else if (suivante === "sortie") {
    return jaillirSousJoueur(scene, boss, temps);
  } else if (suivante === "retour") {
    // La machine redevient une cible dès la fin de sa sortie.
    boss.sousTerre = false;
    boss.solide = true;
  }
  return false;
}

function dessinerCouloirRuee(boss, progression) {
  // Trace la largeur exacte du danger et des chevrons qui avancent vers l’arrivée.
  const { attaque, dessin } = boss;
  const dx = Math.cos(attaque.angle);
  const dy = Math.sin(attaque.angle);
  const largeur = attaque.demiLargeur ?? RUEE_DEMI_LARGEUR;
  const longueur = (attaque.distanceCharge ?? RUEE_DISTANCE) + RUEE_POINTE;
  const x = attaque.departX;
  const y = attaque.departY;
  const finX = x + dx * longueur;
  const finY = y + dy * longueur;
  const bordX = dy * largeur;
  const bordY = dx * largeur;
  dessin.lineStyle(2 * largeur, 0xff8a3c, 0.13);
  dessin.lineBetween(x, y, finX, finY);
  dessin.lineStyle(2 * largeur, 0xff5a2a, 0.22);
  dessin.lineBetween(x, y, x + dx * longueur * progression, y + dy * longueur * progression);
  dessin.lineStyle(3, 0xffc568, 0.95);
  dessin.lineBetween(x - bordX, y + bordY, finX - bordX, finY + bordY);
  dessin.lineBetween(x + bordX, y - bordY, finX + bordX, finY - bordY);
  dessin.lineBetween(finX - bordX, finY + bordY, finX + bordX, finY - bordY);
  dessin.lineStyle(7, 0xffe6a8, 0.35 + 0.45 * progression);
  for (let i = 0; i < 6; i++) {
    const avance = RUEE_POINTE + ((i + progression * 3) % 6) / 6 * (longueur - RUEE_POINTE - 20);
    const pointeX = x + dx * (avance + 20);
    const pointeY = y + dy * (avance + 20);
    dessin.lineBetween(x + dx * avance - dy * 34, y + dy * avance + dx * 34, pointeX, pointeY);
    dessin.lineBetween(x + dx * avance + dy * 34, y + dy * avance - dx * 34, pointeX, pointeY);
  }
}

function dessinerLignesForets(boss, progression) {
  // Montre le trajet complet de chaque mèche, du départ à la portée maximale.
  for (const direction of boss.attaque.directions) {
    const x = boss.x + direction.x * FORET_DEPART;
    const y = boss.y + direction.y * FORET_DEPART;
    const finX = x + direction.x * FORET_PORTEE;
    const finY = y + direction.y * FORET_PORTEE;
    boss.dessin.lineStyle(32, 0xff8a3c, 0.1 + 0.14 * progression);
    boss.dessin.lineBetween(x, y, finX, finY);
    boss.dessin.lineStyle(3, 0xffc568, 0.4 + 0.5 * progression);
    boss.dessin.lineBetween(x, y, finX, finY);
  }
}

function dessinerAttaqueForeuse(scene, boss, delta) {
  // Associe à chaque phase sa pose et le signal visible par le joueur.
  const attaque = boss.attaque;
  const progression = Math.min(1, attaque.temps / dureePhaseForeuse(boss, attaque));
  const { type, phase } = attaque;
  if (type !== "plongee") {
    boss.cap = tournerVers(boss.cap, attaque.angle, 9 * delta / 1000);
    tournerMeche(boss, delta, phase === "retour" ? 70 : 45 - 25 * progression);
    if (phase === "annonce" && type === "ruee") dessinerCouloirRuee(boss, progression);
    if (phase === "annonce" && type === "forets") dessinerLignesForets(boss, progression);
    if (type === "eboulement" && phase !== "retour") faireTrembler(scene, boss, delta, 0.003);
    if (type === "eboulement" && phase === "actif") dessinerRochers(boss);
    placerSurChenilles(boss, phase === "annonce" ? 1 + 4 * progression : 1);
    return;
  }
  tournerMeche(boss, delta, 28);
  if (phase === "annonce") {
    // Pique du nez, puis disparaît dans le trou pendant la seconde moitié de l’annonce.
    boss.sprite.setFlipX(Math.cos(attaque.angle) < 0);
    dessinerTrou(boss, Math.min(1, progression * 2));
    const enfoncement = Math.max(1, 560 * (progression - 0.5));
    placerForeuse(boss, 88 + Math.min(7, Math.floor(14 * progression)), enfoncement, 3);
  } else if (phase === "poursuite") {
    faireTrembler(scene, boss, delta, 0.003);
  } else if (phase === "verrou") {
    dessinerFissures(boss, boss.x, boss.y + 20, progression, 150);
    dessinerCercleDanger(boss.dessin, boss.x, boss.y, PLONGEE_RAYON, progression, false);
    faireTrembler(scene, boss, delta, 0.003 + 0.006 * progression);
  } else if (phase === "sortie") {
    boss.sprite.setFlipX(scene.joueur.x < boss.x);
    dessinerTrou(boss, 1);
    placerForeuse(boss, 72 + Math.floor(boss.imageMeche), Math.max(1, 290 * (1 - progression * 2.5)));
  } else {
    dessinerTrou(boss, 1 - 0.5 * progression);
    boss.cap = boss.sprite.flipX ? Math.PI : 0;
    placerForeuse(boss, 80 + Math.min(7, Math.floor(8 * progression)));
  }
}

function avancerAttaqueForeuse(scene, boss, delta, temps) {
  // Répartit la durée de l’image entre les phases, même si elle en traverse plusieurs.
  let reste = delta;
  let degats = false;
  while (reste > 0 && boss.attaque) {
    const attaque = boss.attaque;
    const duree = dureePhaseForeuse(boss, attaque);
    const avant = attaque.temps;
    const pas = Math.min(reste, duree - avant);
    attaque.temps += pas;
    reste -= pas;
    if (attaque.type === "ruee" && attaque.phase === "actif") {
      if (avancerRueeForeuse(scene, boss, avant, temps)) degats = true;
    } else if (attaque.type === "eboulement" && attaque.phase === "actif") {
      if (avancerEboulement(scene, boss, temps)) degats = true;
    } else if (attaque.phase === "poursuite") {
      poursuivreSousTerre(scene, boss, pas);
    }
    // La marge évite de rester bloqué sur un arrondi au dernier instant.
    if (attaque.temps >= duree - 0.000001 && changerPhaseForeuse(scene, boss, temps)) degats = true;
  }
  if (boss.attaque) dessinerAttaqueForeuse(scene, boss, delta);
  else placerSurChenilles(boss);
  return degats;
}

function avancerSurchauffeForeuse(scene, boss, delta) {
  // À la moitié de la vie, chauffe la mèche à blanc, éloigne le joueur puis relance le combat.
  const avant = boss.enrageTemps;
  boss.enrageTemps += delta;
  const charge = Math.min(1, boss.enrageTemps / BOSS_DUREE_CHARGE);
  tournerMeche(boss, delta, 70 - 50 * charge);
  // Dresse sa mèche incandescente vers le ciel pendant le cri.
  boss.cap = tournerVers(boss.cap, -Math.PI / 2, 6 * delta / 1000);
  if (avant === 0) scene.sonCombat("foreuseRegime");
  if (avant < BOSS_DUREE_CHARGE && charge >= 1) {
    boss.sprite.setTexture("foreuse-surchauffe");
    scene.sonCombat("foreuseCorne");
    scene.cameras.main.shake(420, 0.018, true);
    gerbeTerre(scene, boss.x, boss.y + FOREUSE_SOL, 16, 1.1);
  }
  if (charge >= 1) {
    const onde = Math.min(1, (boss.enrageTemps - BOSS_DUREE_CHARGE) / 800);
    for (let i = 0; i < 3; i++) {
      boss.dessin.lineStyle(10 - 3 * i, i === 1 ? 0xfff2b0 : 0xff6a24, 1 - onde);
      boss.dessin.strokeCircle(boss.x, boss.y, Math.max(0, onde * 420 - i * 58));
    }
    dessinerEclatsBoss(boss.bras, boss.x, boss.y, onde, 320, 0xff9a3c);
  }
  repousserJoueurEnrage(scene, boss, delta);
  placerSurChenilles(boss, 5 * charge);
  if (boss.enrageTemps < BOSS_DUREE_ENRAGE) return;
  reposerForeuse(boss);
}

function lancerMeche(scene, boss) {
  // Détache la mèche pendant l’explosion pour la faire retomber à côté de l’épave.
  boss.sensMeche = scene.joueur.x < boss.x ? 1 : -1;
  boss.meche = scene.add.image(boss.x, boss.y, "meche-foreuse-surchauffe", 0).setScale(FOREUSE_ECHELLE).setDepth(6.5);
  gerbeTerre(scene, boss.x, boss.y + FOREUSE_SOL, 26, 1.4);
}

function planterMeche(scene, boss, x, y) {
  // Plante la mèche dans la terre, puis la laisse en souvenir quelques secondes.
  boss.mechePlantee = true;
  boss.meche.setRotation(0).setPosition(x, y).setCrop(0, 0, 96, 70).setDepth(-0.5);
  scene.sonCombat("foreusePlantee");
  scene.cameras.main.shake(260, 0.016, true);
  gerbeTerre(scene, x, y + 44, 12, 0.7);
  couronneTerre(scene, x, y + 44, 44);
  // Le balancement amorti donne du poids au choc.
  scene.tweens.add({ targets: boss.meche, angle: { from: 9, to: 0 }, duration: 700, ease: "Elastic.easeOut" });
  dissiperEffet(scene, boss.meche, 900, { delay: 4000 });
}

function dessinerOmbreMeche(boss, x, y, vol) {
  // Rétrécit l’ombre quand la mèche monte et l’agrandit avant son retour au sol.
  const taille = 1 - 0.6 * Math.sin(Math.PI * vol);
  boss.ombre.fillStyle(0x101020, 0.35);
  boss.ombre.fillEllipse(x, y + 46, 90 * taille, 30 * taille);
}

function avancerVolMeche(scene, boss) {
  // La mèche décrit une cloche de 330 pixels de haut et retombe la pointe vers le bas.
  const vol = Math.min(1, (boss.vaincuTemps - FOREUSE_PANNE) / FOREUSE_VOL_MECHE);
  const x = boss.x + boss.sensMeche * 130 * vol;
  const y = boss.y + 6;
  boss.meche.setPosition(x, y - Math.sin(Math.PI * vol) * 330);
  // Trois tours complets ramènent la pointe vers le bas à l’arrivée.
  boss.meche.setRotation(boss.sensMeche * 6 * Math.PI * vol);
  boss.meche.setFrame(Math.floor(boss.vaincuTemps / 30) % 8);
  dessinerOmbreMeche(boss, x, y, vol);
  if (vol >= 1) planterMeche(scene, boss, x, y);
}

function affolerForeuse(scene, boss, delta) {
  // La mèche coincée fait tourner la carrosserie de plus en plus vite, jusqu’au dernier souffle.
  const progression = Math.min(1, boss.vaincuTemps / FOREUSE_PANNE);
  const bloquee = progression > 0.88;
  if (!bloquee) {
    boss.cap += (2 + 15 * progression) * delta / 1000;
    tournerMeche(boss, delta, 30 + 60 * Math.abs(Math.sin(boss.vaincuTemps / 130)));
    faireTrembler(scene, boss, delta, 0.002 + 0.007 * progression);
  }
  boss.sprite.setTint(Math.floor(boss.vaincuTemps / 80) % 2 ? 0xffffff : 0xff8a5c);
  placerSurChenilles(boss, bloquee ? 0 : 3 + 5 * progression);
  while (boss.vaincuTemps >= boss.prochaineEtincelle) {
    etincelleBoss(scene, boss.x + (Math.random() - 0.5) * 180, boss.y - 70 + Math.random() * 130);
    souffleBoss(scene, boss.x + (Math.random() - 0.5) * 130, boss.y - 60, 15, 0x39324a, (Math.random() - 0.5) * 70, -90, 520);
    boss.prochaineEtincelle += 110 - 60 * progression;
  }
}

function avancerDefaiteForeuse(scene, boss, delta) {
  // Affole la machine, la fait exploser puis suit la mèche jusqu’au sol.
  if (boss.vaincuTemps === 0) scene.sonCombat("foreusePanne");
  boss.vaincuTemps += delta;
  boss.pvAffiche = Math.max(0, boss.pvAffiche - 900 * delta / 1000);
  dessinerBarreBoss(boss);
  if (!boss.explose) {
    affolerForeuse(scene, boss, delta);
    if (boss.vaincuTemps < FOREUSE_PANNE) return;
    faireExploserBoss(scene, boss);
    lancerMeche(scene, boss);
  }
  if (!boss.mechePlantee) avancerVolMeche(scene, boss);
  if (boss.vaincuTemps >= FOREUSE_FIN) terminerBoss(scene, boss);
}

function fumerForeuse(scene, boss, delta) {
  // Les pots d’échappement fument régulièrement, plus vite pendant la surchauffe.
  if (boss.sousTerre) return;
  boss.prochaineFumee -= delta;
  if (boss.prochaineFumee > 0) return;
  boss.prochaineFumee = boss.phase2 ? 90 : 220;
  // Les deux cheminées sont à l’arrière, donc du côté opposé à la mèche.
  const arriere = boss.sprite.flipX ? 1 : -1;
  const cheminee = Math.random() < 0.5 ? 106 : 142;
  souffleBoss(scene, boss.x + arriere * cheminee, boss.y - 156,
    boss.phase2 ? 13 : 9, boss.phase2 ? 0xff9a5c : 0x7a7790, arriere * 30, -62, 480);
}

function avancerForeuse(scene, boss, delta, temps) {
  // Fait avancer l’état actuel de la machine. Renvoie true si le joueur vient d’être blessé.
  if (boss.etat === "arrivee" || boss.etat === "demarrage") {
    avancerEntreeForeuse(scene, boss, delta);
    return false;
  }
  if (boss.etat === "vaincu") {
    avancerDefaiteForeuse(scene, boss, delta);
    return false;
  }
  boss.pvAffiche = Math.max(boss.pv, boss.pvAffiche - 180 * delta / 1000);
  dessinerBarreBoss(boss);
  boss.impactTemps = Math.max(0, boss.impactTemps - delta);
  if (boss.frappeTemps > 0) {
    boss.frappeTemps -= delta;
    if (boss.frappeTemps <= 0) boss.sprite.clearTint();
  }
  fumerForeuse(scene, boss, delta);
  if (boss.etat === "enrage") {
    avancerSurchauffeForeuse(scene, boss, delta);
    return false;
  }
  let degats = false;
  if (boss.etat === "repos") avancerReposForeuse(scene, boss, delta);
  else degats = avancerAttaqueForeuse(scene, boss, delta, temps);
  if (boss.solide) degagerJoueurForeuse(scene, boss, delta);
  return degats;
}
