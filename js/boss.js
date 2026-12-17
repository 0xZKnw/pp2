// Point d’entrée à chaque image après demarrerBoss : mettreAJourBoss lit boss.etat.
// Arrivée et démarrage précèdent le combat. Repos et attaque alternent jusqu’à la défaite.
// Les distances sont en pixels et les durées des phases en millisecondes.
const BOSS_PV_MAX = 1200;
const BOSS_PAR_EPOQUE = {
  jurassique: ["spinosaure"],
  antiquite: ["stanley", "mammouth", "foreuse", "colosse", "chevalier"],
  moderne: ["stanley"],
  prehistoire: ["mammouth"],
  industrie: ["foreuse", "colosse"],
  "moyen-age": ["chevalier"],
};

// La zone solide bloque le passage au sol. La zone des coups suit le dessin dans les airs.
const BOSS_LARGEUR = 192;
const BOSS_HAUTEUR = 238;
const BOSS_ECHELLE = 2;
const BOSS_VITESSE = 88;
const BOSS_VITESSE_PHASE2 = 140;
const BOSS_DUREE_ENRAGE = 2400;
const BOSS_DUREE_CHARGE = 1000;
const BOSS_DISTANCE_RECUL_ENRAGE = 300;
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
const BOSS_DUREE_EMBALLEMENT = 1200;
const BOSS_FIN_SEQUENCE = 2200;
const BOSS_REACTION_DUREE = 150;
const BOSS_ECLAIR_COUP = 110;

function vieBoss(scene, pvDemo) {
  // L’époque choisit le boss et le rang du duel fixe sa vie, même après un saut de vague.
  if (!scene.vague?.boss && !scene.vague?.miniBoss) return pvDemo;
  const pv = [1200, 2200, 3400, 4600, 6200];
  const duel = scene.vague.numero / 5 - 1;
  const cycle = Math.floor(duel / pv.length);
  return pv[duel % pv.length] + cycle * 5500;
}

function degatsBoss(scene, base) {
  // Augmente les dégâts par paliers de dix vagues.
  if (!scene.vague) return base;
  const premiereVague = scene.vague.miniBoss ? 5 : 10;
  const retours = Math.max(0, Math.floor((scene.vague.numero - premiereVague) / 10));
  return Math.round(base * (100 + 20 * retours) / 100);
}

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

function noteBoss(scene, frequence, duree, volume, retard = 0, forme = "square", frequenceFin = frequence) {
  // Produit un bruitage synthétisé dans le contexte audio de Phaser, au volume des bruitages.
  const audio = scene.sound?.context;
  if (!audio || audio.state !== "running" || typeof sonClic === "undefined" || sonClic.volume === 0) {
    return;
  }
  jouerNote(audio, frequence, duree, volume, retard, forme, frequenceFin, 0.02);
}

function viderCombat(objets) {
  // Avant l’arrivée du boss ou après sa défaite, retirer les objets sans distribuer de cristaux.
  for (const objet of objets) objet.destroy();
  objets.length = 0;
}

function dissiperEffet(scene, objet, duree, animation = {}) {
  // Phaser anime la position ou la taille pendant le fondu, puis libère le dessin.
  scene.tweens.add({
    targets: objet, ...animation, alpha: 0, duration: duree,
    onComplete() {
      // Un objet invisible resterait sinon dans la liste des dessins.
      objet.destroy();
    },
  });
}

function souffleBoss(scene, x, y, rayon, couleur, dx, dy, duree) {
  // Crée une bouffée de poussière ou de vapeur qui s’étend puis disparaît.
  const bulle = scene.add.circle(x, y, rayon, couleur, 0.55).setDepth(4);
  bulle.setScale(0.5);
  dissiperEffet(scene, bulle, duree, { x: x + dx, y: y + dy, scale: 1.6 });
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

function etincelleBoss(scene, x, y) {
  // Projette une petite étincelle qui retombe en s’éteignant.
  const etincelle = scene.add.circle(x, y, 5, Math.random() < 0.5 ? 0xffe6a8 : 0xff8a3c, 0.95).setDepth(5);
  const angle = Math.random() * Math.PI * 2;
  const distance = 40 + Math.random() * 70;
  dissiperEffet(scene, etincelle, 320 + Math.random() * 200, {
    x: x + Math.cos(angle) * distance, y: y + Math.sin(angle) * distance + 30, scale: 0.2,
  });
}

function eclatImpactBoss(scene, x, y, degats) {
  // Trace un anneau d’impact et projette des étincelles au point touché.
  const force = Math.min(1, 0.4 + degats / 80);
  const anneau = scene.add.circle(x, y, 10, 0xfff2d6, 0).setDepth(5);
  anneau.setStrokeStyle(3, 0xffe6a8, 1);
  dissiperEffet(scene, anneau, 190 + force * 90, { scale: 1.7 + force * 1.5 });
  const nombre = Math.min(6, 2 + Math.floor(degats / 18));
  for (let i = 0; i < nombre; i++) {
    etincelleBoss(scene, x + (Math.random() - 0.5) * 28, y + (Math.random() - 0.5) * 28);
  }
}

function explosionFinaleBoss(scene, x, y) {
  // Remplace le boss par plusieurs explosions pour couvrir sa grande silhouette.
  const eclats = [
    [0, -10, 7.5], [-72, -45, 4.6], [74, -35, 5], [-42, 52, 4.8],
    [58, 58, 4.3], [0, -90, 4.2], [-90, 15, 3.8], [92, 18, 3.8],
  ];
  for (const [dx, dy, echelle] of eclats) {
    const explosion = scene.add.sprite(x + dx, y + dy, "explosion-tank", 0);
    explosion.setDepth(6).setScale(echelle);
    explosion.once("animationcomplete", () => {
      // Retire l’image dès que la fumée a fini de défiler.
      explosion.destroy();
    });
    explosion.play("explosion-tank");
  }
}

function afficherBanniereVictoire(scene) {
  // Affiche un court bandeau de victoire au centre de l’écran.
  const { width: largeur, height: hauteur } = scene.scale;
  const bandeau = scene.add.container(largeur / 2, hauteur * 0.14).setScrollFactor(0).setDepth(21);
  const tailleTitre = Math.max(34, Math.min(68, largeur * 0.065));
  let message = "COLOSSE VAINCU !";
  if (scene.boss?.chevalier) message = "CHEVALIER VAINCU !";
  if (scene.boss?.spinosaure) message = "SPINOSAURE VAINCU !";
  if (scene.boss?.mammouthAlpha) message = "MAMMOUTH ALPHA VAINCU !";
  if (scene.boss?.stanley) message = "COLONNEL VAINCU !";
  if (scene.boss?.foreuse) message = "FOREUSE VAINCUE !";
  const titre = scene.add.text(0, 0, message, {
    font: tailleTitre + 'px "Jersey 10", monospace',
    color: "#ffe6a8",
    stroke: "#2a1626",
    strokeThickness: 8,
  }).setOrigin(0.5);
  bandeau.add(titre);
  bandeau.setAlpha(0).setScale(0.8);
  scene.tweens.add({ targets: bandeau, alpha: 1, scale: 1, duration: 240, ease: "Back.easeOut" });
  dissiperEffet(scene, bandeau, 420, { delay: 1700 });
}

function dessinerBarreBoss(boss) {
  // Redessine le panneau et la jauge : la traînée orange montre les PV perdus récemment.
  if (!boss.hud || !boss.hudFond || !boss.hudBarre) return;
  const w = boss.hudLargeur;
  const fond = boss.hudFond;
  fond.clear();
  fond.fillStyle(0x181335, 0.88);
  fond.fillRect(-w / 2 - 14, -29, w + 28, 58);
  fond.lineStyle(2, 0xc98f4a, 1);
  fond.strokeRect(-w / 2 - 14, -29, w + 28, 58);
  // Petits rivets de laiton aux quatre coins du panneau.
  fond.fillStyle(0xffd27a, 1);
  for (const coteX of [-1, 1]) {
    for (const coteY of [-1, 1]) {
      fond.fillRect(coteX * (w / 2 + 9) - 2, coteY * 25 - 2, 4, 4);
    }
  }
  const dessin = boss.hudBarre;
  const h = 18;
  dessin.clear();
  dessin.fillStyle(0x0d0b1f, 1);
  dessin.fillRect(-w / 2, -h / 2, w, h);
  const ratio = Math.max(0, boss.pv / boss.pvMax);
  const ratioAffiche = Math.max(ratio, Math.min(1, boss.pvAffiche / boss.pvMax));
  if (ratioAffiche > ratio) {
    dessin.fillStyle(0xff8a3c, 1);
    dessin.fillRect(-w / 2 + 2, -h / 2 + 2, (w - 4) * ratioAffiche, h - 4);
  }
  if (ratio > 0) {
    const largeur = (w - 4) * ratio;
    dessin.fillStyle(ratio <= 0.25 ? 0xff6b4a : 0xd94b3d, 1);
    dessin.fillRect(-w / 2 + 2, -h / 2 + 2, largeur, h - 4);
    dessin.fillStyle(0xffb15c, 0.9);
    dessin.fillRect(-w / 2 + 2, -h / 2 + 2, largeur, 4);
  }
  // Quatre repères pour lire la progression du combat.
  dessin.lineStyle(1, 0x181335, 0.6);
  for (let i = 1; i < 4; i++) {
    const x = -w / 2 + (w * i) / 4;
    dessin.lineBetween(x, -h / 2 + 2, x, h / 2 - 2);
  }
  dessin.lineStyle(2, 0xd69a4c, 1);
  dessin.strokeRect(-w / 2, -h / 2, w, h);
}

function cadrerBoss(scene, delta) {
  // Sur un écran étroit, rapproche le cadre du boss sans masquer le joueur pendant le combat.
  const camera = scene.cameras.main;
  const boss = scene.boss;
  if (!boss || boss.recompense) {
    camera.setFollowOffset(0, 0);
    return;
  }
  const ecart = boss.x - scene.joueur.x;
  const demiEcran = scene.scale.width / 2;
  const manque = Math.max(0, Math.abs(ecart) + 145 - demiEcran);
  const transformation = boss.etat === "enrage" && boss.enrageTemps < 1900;
  const limite = transformation ? Math.abs(ecart) : Math.max(0, demiEcran - 52);
  const cible = -Math.sign(ecart) * Math.min(manque, limite);
  const interpolation = 1 - Math.exp(-delta / 120);
  let vertical = 0;
  if (boss.mammouthAlpha && boss.etat === "arrivee") {
    // Relâche le cadrage de l’entrée avant que le joueur reprenne la main.
    const marge = Math.max(0, scene.scale.height / 2 - 130);
    const retour = Math.min(1, Math.max(0, (boss.age - 1450) / 500));
    vertical = Math.min(115, marge) * Math.min(1, boss.age / 450) * (1 - retour * retour * (3 - 2 * retour));
  }
  if (boss.stanley) {
    // Son armure arrive aussi par le haut et par le bas : le cadre se rapproche un peu de lui.
    const cibleY = boss.etat === "blindage" ? Math.max(-150, Math.min(150, scene.joueur.y - boss.y)) : 0;
    vertical = camera.followOffset.y + (cibleY - camera.followOffset.y) * interpolation;
  }
  camera.setFollowOffset(camera.followOffset.x + (cible - camera.followOffset.x) * interpolation, vertical);
}

function adapterHudBoss(scene) {
  // Place la barre du boss en haut au centre, sous l’en-tête pour laisser son nom lisible.
  const boss = scene.boss;
  if (!boss || !boss.hud) return;
  const largeur = scene.scale.width;
  const entete = document.querySelector("#partie header");
  const basEntete = entete ? entete.getBoundingClientRect().bottom : 0;
  boss.hudLargeur = Math.min(400, Math.max(220, largeur - 64));
  boss.hud.setPosition(largeur / 2, Math.max(88, basEntete + 36));
  dessinerBarreBoss(boss);
}

function creerHudBoss(scene, boss) {
  // Crée la barre de vie du boss, fixée à l’écran au-dessus de la scène.
  const hud = scene.add.container(0, 0).setScrollFactor(0).setDepth(20);
  const fond = scene.add.graphics();
  let titre = "Colosse de cuivre";
  if (boss.spinosaure) titre = "Spinosaure des marais";
  if (boss.mammouthAlpha) titre = "Mammouth alpha";
  if (boss.foreuse) titre = "Foreuse titan";
  if (boss.chevalier) titre = "Chevalier écarlate";
  if (boss.stanley) titre = "Colonnel Stanley";
  const nom = scene.add.text(0, -16, titre.toUpperCase(), {
    font: '24px "Jersey 10", monospace',
    color: "#ffe6a8",
    stroke: "#2a1626",
    strokeThickness: 4,
  }).setOrigin(0.5);
  const barre = scene.add.graphics();
  barre.setPosition(0, 11);
  hud.add([fond, nom, barre]);
  hud.setVisible(false).setAlpha(0);
  boss.hud = hud;
  boss.hudNom = nom;
  boss.hudFond = fond;
  boss.hudBarre = barre;
  adapterHudBoss(scene);
}

function dessinerOmbreBoss(boss, alpha, largeur, hauteur) {
  // Dessine une ombre elliptique sous le boss pour marquer sa position au sol.
  if (!boss.ombre) return;
  boss.ombre.fillStyle(0x101020, alpha);
  // Le chevalier et le colonnel se tiennent droits : leurs pieds sont plus bas que ceux des autres boss.
  let pieds = 68;
  if (boss.chevalier) pieds = 94;
  if (boss.stanley) pieds = 100;
  boss.ombre.fillEllipse(boss.x, boss.y + pieds, largeur, hauteur);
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

function encaisserCoupBoss(scene, boss, degats) {
  // Fait réagir le boss à chaque coup reçu, quelle que soit l’arme qui l’a touché.
  const joueur = scene.joueur;
  let directionX = -1;
  let directionY = 0;
  if (joueur) {
    const dx = boss.x - joueur.x;
    const dy = boss.y - joueur.y;
    const distance = Math.hypot(dx, dy);
    if (distance > 1) {
      directionX = dx / distance;
      directionY = dy / distance;
    }
  }
  boss.frappeTemps = BOSS_ECLAIR_COUP;
  boss.impactTemps = BOSS_REACTION_DUREE;
  boss.impactForce = Math.min(1, 0.45 + degats / 90);
  boss.impactX = directionX;
  boss.impactY = directionY;
  if (boss.sprite?.active) {
    boss.sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
  }
  const impactX = boss.x - directionX * 48 + (Math.random() - 0.5) * 46;
  const impactY = boss.y - 12 - directionY * 26 + (Math.random() - 0.5) * 40;
  eclatImpactBoss(scene, impactX, impactY, degats);
  const maintenant = scene.time ? scene.time.now : 0;
  if (maintenant >= boss.prochainSonImpact) {
    boss.prochainSonImpact = maintenant + 70;
    if (boss.chevalier) {
      scene.sonChevalier?.("touche");
    } else if (boss.stanley) {
      scene.sonCombat?.(boss.phase2 ? "stanleyArmure" : "impact");
      gemirStanley(scene, boss);
    } else {
      noteBoss(scene, 190 + Math.random() * 40, 0.09, 0.12, 0, "square", 95);
      noteBoss(scene, 760 + Math.random() * 250, 0.07, 0.05, 0.01, "triangle", 320);
      if (degats >= 24) {
        noteBoss(scene, 70, 0.14, 0.14, 0, "sine", 45);
      }
    }
  }
  if (degats >= 24 && maintenant >= boss.prochaineSecousse && scene.cameras && scene.cameras.main) {
    boss.prochaineSecousse = maintenant + 130;
    scene.cameras.main.shake(90, 0.003 + 0.004 * boss.impactForce);
  }
  if (boss.mammouthAlpha) {
    if (!boss.troupeauAppele && boss.pv <= boss.pvMax / 2) crierAlpha(scene, boss);
    return;
  }
  if (boss.spinosaure) return;
  if (!boss.chevalier && !boss.stanley && !boss.phase2 && boss.pv <= boss.pvMax / 2) {
    demarrerEnrageBoss(scene, boss);
  }
}

function tirerBoss(epoque, hasard = Math.random) {
  // Chaque combat repart de la liste de son époque.
  const choix = BOSS_PAR_EPOQUE[epoque];
  return choix[Math.floor(hasard() * choix.length)];
}

function demarrerBoss(scene) {
  // Chaque duel commence sans les ennemis ni les tirs des vagues précédentes.
  if (scene.boss) return;
  const demo = !scene.vague.boss && !scene.vague.miniBoss;
  if (demo) {
    // La démo reprend la première vague après la victoire.
    for (const ennemi of scene.ennemis) scene.vague.restants.push(ennemi.espece);
  }
  retirerEnnemisSansXp(scene);
  if (demo) {
    if (scene.bossDemo === "ouvrir-spinosaure-demo") return demarrerSpinosaure(scene);
    if (scene.chevalierDemo) return demarrerChevalier(scene);
    if (scene.bossDemo === "ouvrir-mammouth-demo") return demarrerAlpha(scene);
    if (scene.bossDemo === "ouvrir-stanley-demo") return demarrerStanley(scene);
    if (scene.bossDemo === "ouvrir-colosse-demo") return demarrerColosse(scene);
    return demarrerForeuse(scene);
  }
  const nom = tirerBoss(scene.vague.epoque);
  if (nom === "spinosaure") return demarrerSpinosaure(scene);
  if (nom === "mammouth") return demarrerAlpha(scene);
  if (nom === "chevalier") return demarrerChevalier(scene);
  if (nom === "foreuse") return demarrerForeuse(scene);
  if (nom === "stanley") return demarrerStanley(scene);
  return demarrerColosse(scene);
}

function demarrerColosse(scene) {
  // Prépare le Colosse et son arrivée en aéronef.
  scene.prochainSpawnEnnemi = Infinity;

  const joueur = scene.joueur;
  const { width: largeur, height: hauteur } = scene.scale;
  const ecartX = Math.min(230, Math.max(140, largeur * 0.25));
  const cibleX = joueur.x + ecartX;
  const cibleY = joueur.y;
  const hauteurSurvol = Math.min(170, Math.max(90, hauteur * 0.24));

  const boss = scene.add.rectangle(cibleX, cibleY, BOSS_LARGEUR, BOSS_HAUTEUR).setVisible(false);
  boss.estBoss = true;
  boss.solide = true;
  boss.pvMax = vieBoss(scene, BOSS_PV_MAX);
  boss.pv = boss.pvMax;
  boss.pvAffiche = boss.pvMax;
  boss.etat = "arrivee";
  boss.etape = "aeronef";
  boss.tempsEtape = 0;
  boss.hauteurSaut = 0;
  boss.jitterX = 0;
  boss.jitterY = 0;
  boss.frappeTemps = 0;
  boss.impactTemps = 0;
  boss.impactForce = 0;
  boss.impactX = 0;
  boss.impactY = 0;
  boss.prochainSonImpact = 0;
  boss.prochaineSecousse = 0;
  boss.echelleX = BOSS_ECHELLE;
  boss.echelleY = BOSS_ECHELLE;
  boss.distanceMarche = 0;
  boss.marche = false;
  boss.cycleAttaques = -1;
  boss.reposTemps = 0;
  boss.attaque = null;
  boss.phase2 = false;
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

  scene.boss = boss;
  creerHudBoss(scene, boss);
  noteBoss(scene, 85, 0.85, 0.16, 0, "sawtooth", 120);
  noteBoss(scene, 170, 0.6, 0.06, 0.15, "triangle", 190);
}

function dessinerCercleDanger(dessin, x, y, rayon, progression, actif) {
  // Trace la zone d’impact : son rayon est exactement celui utilisé pour blesser le joueur.
  const p = Math.max(0, Math.min(1, progression));
  dessin.fillStyle(actif ? 0xfff0c0 : 0xff8a3c, actif ? 0.42 : 0.12 + 0.22 * p);
  dessin.fillCircle(x, y, rayon);
  dessin.lineStyle(3, actif ? 0xfff0c0 : 0xffc568, 0.95);
  dessin.strokeCircle(x, y, rayon);
  if (!actif) {
    // Anneau intérieur qui se referme à l’approche de l’impact.
    dessin.lineStyle(2, 0xffe6a8, 0.85);
    dessin.strokeCircle(x, y, rayon * (1 - 0.8 * p) + 3);
  }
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

function dessinerEclatsBoss(dessin, x, y, progression, rayon, couleur) {
  // Projette des éclats en arcs de cercle depuis le point du choc.
  for (let i = 0; i < 24; i++) {
    const angle = i * Math.PI / 12;
    const distance = rayon * (0.25 + 0.75 * progression) * (1 - (i % 4) * 0.1);
    const hauteur = Math.sin(progression * Math.PI) * (18 + 13 * (i % 5));
    const px = Math.round(x + distance * Math.cos(angle));
    const py = Math.round(y + distance * Math.sin(angle) * 0.52 - hauteur);
    const taille = 4 + 2 * (i % 4);
    dessin.fillStyle(0x291832, 1 - progression);
    dessin.fillRect(px, py, taille, taille);
    dessin.fillStyle(couleur, 1 - progression);
    dessin.fillRect(px, py, taille, taille / 2);
  }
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

function joueurDansCercle(joueur, x, y, rayon) {
  // Les marges transparentes et les bras du joueur peuvent dépasser sans subir de dégâts.
  return Math.hypot(joueur.x - x, joueur.y - y) <= rayon;
}

function ecarterJoueurDuBoss(scene, boss) {
  // Repousse toujours le joueur sur le côté pour l’empêcher de passer au-dessus ou en dessous du boss.
  const joueur = scene.joueur;
  const demiLargeur = (boss.displayWidth + joueur.displayWidth) / 2 + 2;
  const demiHauteur = (boss.displayHeight + joueur.displayHeight) / 2 + 2;
  const dx = joueur.x - boss.x;
  const dy = joueur.y - boss.y;
  if (Math.abs(dx) >= demiLargeur || Math.abs(dy) >= demiHauteur) {
    if (dx !== 0) {
      boss.dernierCote = dx < 0 ? -1 : 1;
    }
    return;
  }
  let sens = Math.sign(dx);
  if (sens === 0) sens = boss.dernierCote || 1;
  boss.dernierCote = sens;
  joueur.x = boss.x + sens * demiLargeur;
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
  if (boss.etape === "moteur") {
    chaufferMoteur(scene, boss);
    return;
  }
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

function interrompreAttaqueBoss(scene, boss) {
  // Coupe le saut et les tirs avant la transformation ou la défaite.
  boss.attaque = null;
  boss.hauteurSaut = 0;
  boss.jitterX = 0;
  boss.jitterY = 0;
  boss.dessin?.clear();
  boss.bras?.clear();
  scene.telegraphes?.clear();
  viderCombat(scene.projectiles);
}

function demarrerEnrageBoss(scene, boss) {
  // Interrompt le combat à la moitié de la vie et lance le cri qui ouvre la phase 2.
  if (boss.phase2 || boss.etat === "vaincu") return;
  boss.phase2 = true;
  boss.etat = "enrage";
  boss.enrageTemps = 0;
  boss.fumeeTemps = 0;
  boss.reposTemps = 0;
  boss.solide = true;
  boss.brasExtension = 0;
  boss.frappeTemps = 0;
  boss.impactTemps = 0;
  interrompreAttaqueBoss(scene, boss);
  if (boss.bras) boss.poing?.setVisible(false);
  boss.sprite.clearTint();
  noteBoss(scene, 75, 1, 0.22, 0, "sawtooth", 280);
  noteBoss(scene, 160, 0.9, 0.13, 0.1, "triangle", 680);
}

function repousserJoueurEnrage(scene, boss, delta, limite = BOSS_DISTANCE_RECUL_ENRAGE) {
  // Éloigne le joueur du boss pendant le cri, sans lui infliger de dégâts.
  const joueur = scene.joueur;
  const dx = joueur.x - boss.x;
  const dy = joueur.y - boss.y;
  const distance = Math.hypot(dx, dy);
  if (distance >= limite) return;
  const directionX = distance > 1 ? dx / distance : boss.dernierCote || 1;
  const directionY = distance > 1 ? dy / distance : 0;
  const pas = Math.min((520 * delta) / 1000, limite - distance);
  joueur.x += directionX * pas;
  joueur.y += directionY * pas;
}

function mettreAJourEnrageBoss(scene, boss, delta) {
  // Joue le cri de rage : secousses, pulsations, fumée et recul forcé du joueur.
  const avant = boss.enrageTemps;
  boss.enrageTemps += delta;
  boss.pvAffiche = Math.max(boss.pv, boss.pvAffiche - 180 * delta / 1000);
  dessinerBarreBoss(boss);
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

function demarrerDefaiteBoss(scene, boss) {
  // Stoppe les attaques, nettoie les tirs ennemis et lance la surchauffe du boss.
  if (boss.etat === "vaincu") return;
  boss.etat = "vaincu";
  boss.solide = false;
  boss.vaincuTemps = 0;
  boss.explose = false;
  boss.prochaineEtincelle = 0;
  interrompreAttaqueBoss(scene, boss);
  boss.poing?.setVisible(false);
  // Repart d’une teinte normale avant la surchauffe, même si un coup venait d’éclaircir le boss.
  if (boss.sprite?.active) boss.sprite.clearTint();
  if (boss.aeronef) {
    boss.aeronef.destroy();
    boss.aeronef = null;
  }
  if (boss.spinosaure) {
    boss.age = 0;
    noteBoss(scene, 155, 1.25, 0.18, 0, "sawtooth", 32);
    return;
  }
  if (boss.mammouthAlpha) {
    boss.brume.destroy();
    boss.cretes.destroy();
    // Seuls les renforts de l’Alpha disparaissent avec lui.
    for (let i = scene.ennemis.length - 1; i >= 0; i--) {
      if (scene.ennemis[i].espece?.troupeauAlpha) {
        scene.ennemis[i].destroy();
        scene.ennemis.splice(i, 1);
      }
    }
    noteBoss(scene, 195, 1.1, 0.18, 0, "sawtooth", 44);
    return;
  }
  if (boss.chevalier) {
    // Les épées qu’il faisait tomber disparaissent avec lui.
    viderCombat(boss.epees);
    scene.sonChevalier?.("defaite");
    return;
  }
  if (boss.stanley) return;
  noteBoss(scene, 520, 1.1, 0.2, 0, "sawtooth", 90);
  noteBoss(scene, 120, 0.9, 0.22, 0, "square", 55);
}

function surchaufferBoss(scene, boss) {
  // Accélère visuellement la surchauffe et rattrape les étincelles dues depuis la dernière image.
  const progression = Math.min(1, boss.vaincuTemps / BOSS_DUREE_EMBALLEMENT);
  const vibration = 2 + 5 * progression;
  boss.jitterX = Math.sin(boss.vaincuTemps * 0.09) * vibration;
  boss.jitterY = Math.cos(boss.vaincuTemps * 0.13) * vibration * 0.6;
  if (boss.chevalier) {
    // Il s’agenouille une seule fois. Les deux machines tremblent en boucle.
    poserChevalier(boss, "defaite", progression * 8);
  } else {
    boss.sprite.setFrame(80 + Math.floor(boss.vaincuTemps / 70) % 8);
  }
  boss.sprite.setPosition(boss.x + boss.jitterX, boss.y + boss.jitterY);
  boss.sprite.setScale(BOSS_ECHELLE * (1 + 0.03 * Math.sin(boss.vaincuTemps * 0.05)));
  boss.sprite.setTint(Math.floor(boss.vaincuTemps / 80) % 2 === 0 ? 0xffb15c : 0xff5a44);
  dessinerOmbreBoss(boss, 0.3, 200, 52);
  while (boss.vaincuTemps >= boss.prochaineEtincelle) {
    etincelleBoss(scene, boss.x + (Math.random() - 0.5) * 170, boss.y - 60 + Math.random() * 130);
    if (Math.floor(boss.prochaineEtincelle / 140) % 2 === 0) {
      souffleBoss(scene, boss.x + (Math.random() - 0.5) * 130, boss.y - 50 + Math.random() * 80,
        12, 0xfff2d6, (Math.random() - 0.5) * 80, -70, 380);
    }
    if (!boss.chevalier && Math.floor(boss.prochaineEtincelle / 140) % 3 === 0) {
      noteBoss(scene, 300 + Math.random() * 300, 0.08, 0.06, 0, "square", 180);
    }
    boss.prochaineEtincelle += 140;
  }
}

function faireExploserBoss(scene, boss) {
  // Masque le corps immédiatement et laisse la barre de vie finir son fondu.
  boss.explose = true;
  boss.ombre?.clear();
  boss.sprite.clearTint();
  boss.sprite.setVisible(false);
  explosionFinaleBoss(scene, boss.x, boss.y);
  creerRecompenseBoss(scene, boss);
  if (scene.cameras && scene.cameras.main) {
    scene.cameras.main.shake(520, 0.03);
    scene.cameras.main.flash(240, 255, 224, 160);
  }
  if (boss.chevalier) {
    scene.sonChevalier?.("impact");
  } else {
    scene.sonCombat?.("roquette");
  }
  afficherBanniereVictoire(scene);
  if (boss.hud) {
    const hud = boss.hud;
    boss.hud = null;
    dissiperEffet(scene, hud, 420);
  }
}

function mettreAJourDefaiteBoss(scene, boss, delta) {
  // Fait surchauffer le boss, déclenche l’explosion finale puis libère la scène.
  boss.vaincuTemps += delta;
  boss.pvAffiche = Math.max(0, boss.pvAffiche - 700 * delta / 1000);
  dessinerBarreBoss(boss);
  if (!boss.explose) {
    surchaufferBoss(scene, boss);
    if (boss.vaincuTemps >= BOSS_DUREE_EMBALLEMENT) faireExploserBoss(scene, boss);
    return;
  }
  if (boss.vaincuTemps >= BOSS_FIN_SEQUENCE) terminerBoss(scene, boss);
}

function terminerBoss(scene, boss) {
  // Garde le duel ouvert pendant la collecte pour retarder la vague suivante.
  if (!boss.recompense) creerRecompenseBoss(scene, boss);
  for (const nom of ["sprite", "dessin", "bras", "poing", "ombre", "hud"]) {
    if (boss[nom]) {
      boss[nom].destroy();
      boss[nom] = null;
    }
  }
  if (boss.active) boss.destroy();
}

function creerCoeurVictoire(scene) {
  // Dessine un cœur en pixels avec un reflet blanc et un bord sombre.
  const pixels = [
    "  ##   ##  ",
    " #rr# #rr# ",
    "#rbrrrrrrr#",
    "#brrrrrrrr#",
    "#rrrrrrrrs#",
    " #rrrrrss# ",
    "  #rrrss#  ",
    "   #rss#   ",
    "    #s#    ",
    "     #     ",
  ];
  const couleurs = { "#": 0x321427, r: 0xff384e, s: 0xb31543, b: 0xfff5dc };
  const coeur = scene.add.graphics().setDepth(10);
  for (let y = 0; y < pixels.length; y++) {
    for (let x = 0; x < pixels[y].length; x++) {
      const couleur = couleurs[pixels[y][x]];
      if (couleur) coeur.fillStyle(couleur).fillRect(x * 4 - 22, y * 4 - 20, 4, 4);
    }
  }
  return coeur;
}

function creerRecompenseBoss(scene, boss) {
  // À la disparition du corps, des éclats et les 48 cristaux partent du même point.
  const x = boss.x;
  const y = boss.y;
  const coeur = creerCoeurVictoire(scene);
  coeur.setPosition(scene.joueur.x, scene.joueur.y - 155);
  const orbes = [];
  const valeur = scene.vague.boss ? 1 : 0.5;
  for (let i = 0; i < 48; i++) {
    const jaune = i % 6 === 0;
    const image = jaune ? "cristal-jaune" : "cristal";
    const dessin = scene.add.image(x, y, image).setDepth(9);
    const angle = (i + Math.random() * 0.6) * 2 * Math.PI / 48;
    const rayon = 0.64 + Math.random() * 0.36;
    const dx = Math.cos(angle) * rayon;
    const dy = Math.sin(angle) * rayon;
    if (i % 2 === 0) {
      const eclat = scene.add.rectangle(x, y, 9, 9, jaune ? 0xffda73 : 0xb5faff).setDepth(8);
      dissiperEffet(scene, eclat, 420, { x: x + dx * 155, y: y + dy * 155, scale: 0.2, ease: "Cubic.easeOut" });
    }
    orbes.push({ dessin, points: jaune ? valeur * 2 : valeur, dx, dy, hauteur: 35 + Math.random() * 90 });
  }
  boss.recompense = { coeur, orbes, x, y, temps: 0, niveaux: 0 };
}

function animerRecompenseBoss(scene, boss, delta) {
  // Le cœur suit le joueur pendant sa chute et le soigne au contact de sa tête.
  const bonus = boss.recompense;
  const joueur = scene.joueur;
  const avant = bonus.temps;
  bonus.temps += delta;
  const dureeChute = 950;
  const chute = Math.min(1, bonus.temps / dureeChute);
  const rebond = Math.min(1, Math.max(0, (bonus.temps - dureeChute) / 450));
  bonus.coeur.setPosition(joueur.x, joueur.y - 155 + 95 * chute ** 2 - 22 * Math.sin(Math.PI * rebond));
  bonus.coeur.setAlpha(1 - rebond);
  if (avant < dureeChute && bonus.temps >= dureeChute) {
    joueur.pv = joueur.pvMax;
    dessinerBarreVie(scene.barreVie, joueur.pv, joueur.pvMax);
  }

  // Les cristaux jaillissent en arc, entourent le joueur puis sont aspirés.
  const vue = scene.cameras.main.worldView;
  const rayon = Math.min(185, vue.width * 0.42, vue.height * 0.27);
  const trajet = Math.min(1, bonus.temps / 720);
  const sortie = 1 - (1 - trajet) ** 3;
  const centreX = bonus.x + (joueur.x - bonus.x) * trajet;
  const centreY = bonus.y + (joueur.y - bonus.y) * trajet;
  const arc = 4 * trajet * (1 - trajet);
  for (let i = 0; i < bonus.orbes.length; i++) {
    const orbe = bonus.orbes[i];
    if (!orbe.dessin.active) continue;
    const vol = Math.max(0, (bonus.temps - 800 - i * 15) / 550);
    if (vol >= 1) {
      orbe.dessin.destroy();
      const points = scene.competences.Savoir ? orbe.points * 1.2 : orbe.points;
      bonus.niveaux += gagnerExperience(scene, points);
      afficherExperience(scene);
      continue;
    }
    const distance = rayon * sortie * (1 - vol ** 2);
    orbe.dessin.setPosition(centreX + orbe.dx * distance, centreY + orbe.dy * distance - arc * orbe.hauteur);
    orbe.dessin.setScale(Math.min(2.5, rayon / 65) * (0.5 + sortie * 0.5));
  }
  if (boss.active || bonus.orbes.at(-1).dessin.active) return;

  // Attend le dernier orbe avant d’ouvrir les choix de niveau puis d’arme.
  bonus.coeur.destroy();
  scene.boss = null;
  if (bonus.niveaux) scene.proposerCompetences(bonus.niveaux);
  if (scene.lots) offrirArme(scene);
  scene.prochainSpawnEnnemi = scene.tempsSurvie;
}

function mettreAJourBoss(scene, delta, temps) {
  // Fait avancer l’arrivée, le combat ou la défaite du boss à chaque image.
  const boss = scene.boss;
  if (!boss) return false;
  if (boss.recompense) {
    // Les débris et la mèche de la Foreuse continuent de tomber pendant le vol.
    animerRecompenseBoss(scene, boss, delta);
    if (!boss.active) return false;
  }
  boss.dessin?.clear();
  boss.bras?.clear();
  boss.poing?.setVisible(false);
  boss.ombre?.clear();
  if (boss.spinosaure) return avancerSpinosaure(scene, boss, delta, temps);
  if (boss.mammouthAlpha) return avancerAlpha(scene, boss, delta, temps);
  if (boss.foreuse) return avancerForeuse(scene, boss, delta, temps);
  if (boss.stanley) return avancerStanley(scene, boss, delta, temps);
  if (boss.chevalier && boss.etat !== "vaincu") return avancerChevalier(scene, boss, delta, temps);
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
  if (boss.etat === "vaincu") {
    mettreAJourDefaiteBoss(scene, boss, delta);
    return false;
  }

  // Réduit la traînée de la barre de vie et efface l’éclair du dernier impact reçu.
  boss.pvAffiche = Math.max(boss.pv, boss.pvAffiche - 180 * delta / 1000);
  dessinerBarreBoss(boss);
  if (boss.frappeTemps > 0) {
    boss.frappeTemps -= delta;
    if (boss.frappeTemps <= 0 && boss.sprite?.active) boss.sprite.clearTint();
  }
  boss.impactTemps = Math.max(0, boss.impactTemps - delta);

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
