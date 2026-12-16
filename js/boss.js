// Point d’entrée à chaque image après demarrerBoss : mettreAJourBoss lit boss.etat.
// Arrivée et démarrage précèdent le combat. Repos et attaque alternent jusqu’à la défaite.
// Les distances sont en pixels et les durées des phases en millisecondes.
const BOSS_PV_MAX = 1200;
const BOSS_LARGEUR = 152;
const BOSS_HAUTEUR = 112;
const BOSS_ECHELLE = 2;
const BOSS_VITESSE = 88;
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
  punch: { annonce: 650, actif: 160, retour: 220 },
  saut: { annonce: 1000, actif: 500, retour: 360 },
  vapeur: { annonce: 780, actif: 240, retour: 280 },
};
const BOSS_DUREE_AIRONEF = 900;
const BOSS_DUREE_CHUTE = 380;
const BOSS_DUREE_DEMARRAGE = 1000;
const BOSS_DUREE_RUGISSEMENT = 450;
const BOSS_DELAI_REPOS = 650;
const BOSS_DUREE_EMBALLEMENT = 1200;
const BOSS_FIN_SEQUENCE = 2200;
const BOSS_REACTION_DUREE = 150;
const BOSS_ECLAIR_COUP = 110;

function noteBoss(scene, frequence, duree, volume, retard = 0, forme = "square", frequenceFin = frequence) {
  // Produit un bruitage synthétisé dans le contexte audio de Phaser, au volume des bruitages.
  const audio = scene.sound && scene.sound.context;
  if (!audio || audio.state !== "running" || typeof sonClic === "undefined" || sonClic.volume === 0) {
    return;
  }
  const debut = audio.currentTime + retard;
  const onde = audio.createOscillator();
  const gain = audio.createGain();
  onde.type = forme;
  onde.frequency.setValueAtTime(frequence, debut);
  if (frequenceFin !== frequence) {
    onde.frequency.exponentialRampToValueAtTime(Math.max(1, frequenceFin), debut + duree);
  }
  gain.gain.setValueAtTime(0, debut);
  gain.gain.linearRampToValueAtTime(volume * sonClic.volume, debut + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, debut + duree);
  onde.connect(gain);
  gain.connect(audio.destination);
  onde.start(debut);
  onde.stop(debut + duree);
}

function viderEnnemisOrdinaires(scene) {
  // Retire les ennemis ordinaires sans cristal pour laisser toute la place au boss.
  if (!scene.ennemis) {
    return;
  }
  for (const ennemi of scene.ennemis.slice()) {
    if (ennemi.estBoss) {
      continue;
    }
    // Les ennemis retirés à l’arrivée du boss reviendront après le combat.
    if (scene.vague && ennemi.typeNom) scene.vague.restants[ennemi.typeNom]++;
    if (typeof ennemi.destroy === "function") {
      ennemi.destroy();
    }
  }
  scene.ennemis.length = 0;
}

function viderProjectilesEnnemis(scene) {
  // Supprime les tirs ennemis encore en vol.
  if (!scene.projectiles) {
    return;
  }
  for (const projectile of scene.projectiles) {
    projectile.destroy();
  }
  scene.projectiles.length = 0;
}

function souffleBoss(scene, x, y, rayon, couleur, dx, dy, duree) {
  // Crée une bouffée de poussière ou de vapeur qui s’étend puis disparaît.
  const bulle = scene.add.circle(x, y, rayon, couleur, 0.55).setDepth(4);
  bulle.setScale(0.5);
  scene.tweens.add({
    targets: bulle,
    x: x + dx,
    y: y + dy,
    scale: 1.6,
    alpha: 0,
    duration: duree,
    onComplete: () => {
      // Libère le dessin une fois la bouffée dissipée.
      bulle.destroy();
    },
  });
}

function etincelleBoss(scene, x, y) {
  // Projette une petite étincelle qui retombe en s’éteignant.
  const etincelle = scene.add.circle(x, y, 5, Math.random() < 0.5 ? 0xffe6a8 : 0xff8a3c, 0.95).setDepth(5);
  const angle = Math.random() * Math.PI * 2;
  const distance = 40 + Math.random() * 70;
  scene.tweens.add({
    targets: etincelle,
    x: x + Math.cos(angle) * distance,
    y: y + Math.sin(angle) * distance + 30,
    scale: 0.2,
    alpha: 0,
    duration: 320 + Math.random() * 200,
    onComplete: () => {
      // Retire l’étincelle dès qu’elle est éteinte.
      etincelle.destroy();
    },
  });
}

function eclatImpactBoss(scene, x, y, degats) {
  // Trace un anneau d’impact et projette des étincelles au point touché.
  const force = Math.min(1, 0.4 + degats / 80);
  const anneau = scene.add.circle(x, y, 10, 0xfff2d6, 0).setDepth(5);
  anneau.setStrokeStyle(3, 0xffe6a8, 1);
  scene.tweens.add({
    targets: anneau,
    scale: 1.7 + force * 1.5,
    alpha: 0,
    duration: 190 + force * 90,
    onComplete: () => {
      // Retire l’anneau une fois l’impact dissipé.
      anneau.destroy();
    },
  });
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
  const largeur = scene.scale.width;
  const hauteur = scene.scale.height;
  const bandeau = scene.add.container(largeur / 2, hauteur * 0.34).setScrollFactor(0).setDepth(21);
  const tailleTitre = Math.max(34, Math.min(68, largeur * 0.065));
  const titre = scene.add.text(0, 0, "COLOSSE VAINCU !", {
    font: tailleTitre + 'px "Jersey 10", monospace',
    color: "#ffe6a8",
    stroke: "#2a1626",
    strokeThickness: 8,
  }).setOrigin(0.5);
  bandeau.add(titre);
  bandeau.setAlpha(0).setScale(0.8);
  scene.tweens.add({ targets: bandeau, alpha: 1, scale: 1, duration: 240, ease: "Back.easeOut" });
  scene.tweens.add({
    targets: bandeau,
    alpha: 0,
    duration: 420,
    delay: 1700,
    onComplete: () => {
      // Retire le bandeau une fois la victoire lue.
      bandeau.destroy();
    },
  });
}

function dessinerBarreBoss(boss) {
  // Redessine le panneau et la jauge : la traînée orange montre les PV perdus récemment.
  if (!boss.hud || !boss.hudFond || !boss.hudBarre) {
    return;
  }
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

function adapterHudBoss(scene) {
  // Place la barre du boss en haut au centre, sous l’en-tête pour laisser son nom lisible.
  const boss = scene.boss;
  if (!boss || !boss.hud) {
    return;
  }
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
  const nom = scene.add.text(0, -16, "COLOSSE DE CUIVRE", {
    font: '24px "Jersey 10", monospace',
    color: "#ffe6a8",
    stroke: "#2a1626",
    strokeThickness: 4,
  }).setOrigin(0.5);
  const barre = scene.add.graphics();
  barre.setPosition(0, 11);
  hud.add([fond, nom, barre]);
  hud.setVisible(false);
  hud.setAlpha(0);
  boss.hud = hud;
  boss.hudFond = fond;
  boss.hudBarre = barre;
  boss.hudLargeur = 380;
  adapterHudBoss(scene);
  dessinerBarreBoss(boss);
}

function dessinerOmbreBoss(boss, alpha, largeur, hauteur) {
  // Dessine une ombre elliptique sous le boss pour marquer sa position au sol.
  if (!boss.ombre) {
    return;
  }
  boss.ombre.fillStyle(0x101020, alpha);
  boss.ombre.fillEllipse(boss.x, boss.y + 68, largeur, hauteur);
}

function appliquerPositionBoss(boss) {
  // Place le dessin du boss et ajoute un léger recul et un écrasement quand il encaisse un coup.
  if (!boss.sprite || !boss.sprite.active) {
    return;
  }
  let decalageX = 0;
  let decalageY = 0;
  let etirementX = 1;
  let etirementY = 1;
  if (boss.impactTemps > 0) {
    const progression = 1 - boss.impactTemps / boss.impactDuree;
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
  boss.impactDuree = BOSS_REACTION_DUREE;
  boss.impactForce = Math.min(1, 0.45 + degats / 90);
  boss.impactX = directionX;
  boss.impactY = directionY;
  if (boss.sprite && boss.sprite.active) {
    boss.sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
  }
  const impactX = boss.x - directionX * 48 + (Math.random() - 0.5) * 46;
  const impactY = boss.y - 12 - directionY * 26 + (Math.random() - 0.5) * 40;
  eclatImpactBoss(scene, impactX, impactY, degats);
  const maintenant = scene.time ? scene.time.now : 0;
  if (maintenant >= boss.prochainSonImpact) {
    boss.prochainSonImpact = maintenant + 70;
    noteBoss(scene, 190 + Math.random() * 40, 0.09, 0.12, 0, "square", 95);
    noteBoss(scene, 760 + Math.random() * 250, 0.07, 0.05, 0.01, "triangle", 320);
    if (degats >= 24) {
      noteBoss(scene, 70, 0.14, 0.14, 0, "sine", 45);
    }
  }
  if (degats >= 24 && maintenant >= boss.prochaineSecousse && scene.cameras && scene.cameras.main) {
    boss.prochaineSecousse = maintenant + 130;
    scene.cameras.main.shake(90, 0.003 + 0.004 * boss.impactForce);
  }
}

function demarrerBoss(scene) {
  // Fait arriver le boss, vide les ennemis ordinaires et verrouille le joueur.
  if (scene.boss) {
    return;
  }
  viderEnnemisOrdinaires(scene);
  viderProjectilesEnnemis(scene);
  scene.prochainSpawnEnnemi = Infinity;
  if (scene.telegraphes) {
    scene.telegraphes.clear();
  }

  const joueur = scene.joueur;
  const largeur = scene.scale.width;
  const hauteur = scene.scale.height;
  const ecartX = Math.min(230, Math.max(140, largeur * 0.25));
  const cibleX = joueur.x + ecartX;
  const cibleY = joueur.y;
  const hauteurSurvol = Math.min(170, Math.max(90, hauteur * 0.24));

  const boss = scene.add.rectangle(cibleX, cibleY, BOSS_LARGEUR, BOSS_HAUTEUR).setVisible(false);
  boss.estBoss = true;
  boss.solide = true;
  boss.pvMax = BOSS_PV_MAX;
  boss.pv = BOSS_PV_MAX;
  boss.pvAffiche = BOSS_PV_MAX;
  boss.etat = "arrivee";
  boss.etape = "aeronef";
  boss.tempsEtape = 0;
  boss.hauteurSaut = 0;
  boss.jitterX = 0;
  boss.jitterY = 0;
  boss.frappeTemps = 0;
  boss.impactTemps = 0;
  boss.impactDuree = BOSS_REACTION_DUREE;
  boss.impactForce = 0;
  boss.impactX = 0;
  boss.impactY = 0;
  boss.prochainSonImpact = 0;
  boss.prochaineSecousse = 0;
  boss.echelleX = BOSS_ECHELLE;
  boss.echelleY = BOSS_ECHELLE;
  boss.cycleAttaques = -1;
  boss.reposTemps = 0;
  boss.delaiRepos = BOSS_DELAI_REPOS;
  boss.attaque = null;
  boss.cibleX = cibleX;
  boss.cibleY = cibleY;
  boss.hauteurSurvol = hauteurSurvol;
  boss.sprite = scene.add.image(cibleX, cibleY, "colosse-cuivre").setScale(BOSS_ECHELLE).setDepth(1.5);
  boss.sprite.setVisible(false);
  boss.ombre = scene.add.graphics().setDepth(0.5);
  boss.dessin = scene.add.graphics().setDepth(1);

  const echelleAeronef = largeur < 600 ? 2.2 : 3;
  boss.aeronefDepartX = cibleX + Math.max(420, largeur * 0.55);
  boss.aeronefDepartY = cibleY - hauteurSurvol - Math.max(280, hauteur * 0.45);
  boss.aeronefArriveX = cibleX;
  boss.aeronefArriveY = cibleY - hauteurSurvol;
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

function dessinerAttaqueBoss(boss) {
  // Dessine l’annonce au sol ou l’effet de l’attaque en cours.
  const attaque = boss.attaque;
  if (!attaque || !boss.dessin) {
    return;
  }
  const dessin = boss.dessin;
  const durees = BOSS_DUREES[attaque.type];
  if (attaque.type === "punch") {
    if (attaque.phase !== "annonce" && attaque.phase !== "actif") {
      return;
    }
    const actif = attaque.phase === "actif";
    const progression = actif ? 1 : Math.min(1, attaque.temps / durees.annonce);
    dessin.lineStyle(4, 0xffc568, 0.35 + 0.35 * progression);
    dessin.lineBetween(boss.x, boss.y, attaque.x, attaque.y);
    dessinerCercleDanger(dessin, attaque.x, attaque.y, attaque.rayon, progression, actif);
    if (actif) {
      const avancement = Math.min(1, attaque.temps / durees.actif);
      dessin.lineStyle(4, 0xfff0c0, 0.9 - 0.6 * avancement);
      dessin.strokeCircle(attaque.x, attaque.y, attaque.rayon * (0.75 + 0.3 * avancement));
    }
  } else if (attaque.type === "saut") {
    if (attaque.phase === "annonce") {
      const progression = Math.min(1, attaque.temps / durees.annonce);
      dessinerCercleDanger(dessin, attaque.x, attaque.y, attaque.rayon, progression, false);
      // Petite croix pour viser le centre de la zone.
      dessin.lineStyle(2, 0xffe6a8, 0.7);
      dessin.lineBetween(attaque.x - 16, attaque.y, attaque.x + 16, attaque.y);
      dessin.lineBetween(attaque.x, attaque.y - 16, attaque.x, attaque.y + 16);
    } else if (attaque.phase === "actif") {
      // La cible reste visible pendant le saut pour montrer où le boss va retomber.
      const impactProche = attaque.temps >= durees.actif - 120;
      dessinerCercleDanger(dessin, attaque.x, attaque.y, attaque.rayon, 1, impactProche);
    }
  } else if (attaque.type === "vapeur") {
    if (attaque.phase === "annonce") {
      const progression = Math.min(1, attaque.temps / durees.annonce);
      dessinerTelegraphVapeur(dessin, boss, attaque, progression, false, 1);
    } else if (attaque.phase === "actif") {
      const reste = 1 - Math.min(1, attaque.temps / durees.actif);
      dessinerTelegraphVapeur(dessin, boss, attaque, 1, true, reste);
    }
  }
}

function joueurDansCercle(joueur, x, y, rayon) {
  // Vérifie si le rectangle du joueur touche le cercle d’une attaque.
  const demiLargeur = (joueur.displayWidth || 64) / 2;
  const demiHauteur = (joueur.displayHeight || 96) / 2;
  // Ramener le centre du cercle dans le rectangle donne le point du joueur le plus proche de l’impact.
  const plusProcheX = Math.max(joueur.x - demiLargeur, Math.min(x, joueur.x + demiLargeur));
  const plusProcheY = Math.max(joueur.y - demiHauteur, Math.min(y, joueur.y + demiHauteur));
  return Math.hypot(x - plusProcheX, y - plusProcheY) <= rayon;
}

function ecarterJoueurDuBoss(scene, boss) {
  // Repousse le joueur juste en dehors du corps du boss pour éviter qu’ils se chevauchent.
  const joueur = scene.joueur;
  const demiLargeur = (boss.displayWidth + joueur.displayWidth) / 2 + 2;
  const demiHauteur = (boss.displayHeight + joueur.displayHeight) / 2 + 2;
  const dx = joueur.x - boss.x;
  const dy = joueur.y - boss.y;
  const margeX = demiLargeur - Math.abs(dx);
  const margeY = demiHauteur - Math.abs(dy);
  if (margeX <= 0 || margeY <= 0) {
    return;
  }
  if (margeX < margeY) {
    joueur.x = boss.x + (dx < 0 ? -1 : 1) * demiLargeur;
  } else {
    joueur.y = boss.y + (dy < 0 ? -1 : 1) * demiHauteur;
  }
}

function verifierCoupPoingBoss(scene, attaque, temps) {
  // Applique une seule fois les dégâts du poing si le joueur est dans le cercle annoncé.
  if (attaque.touche || !joueurDansCercle(scene.joueur, attaque.x, attaque.y, attaque.rayon)) {
    return false;
  }
  if (temps < scene.joueur.prochainDegat) {
    return false;
  }
  infligerDegatsJoueur(scene.joueur, BOSS_DEGATS_POING, attaque.x, attaque.y, temps, scene);
  attaque.touche = true;
  return true;
}

function effetImpactSautBoss(scene, attaque) {
  // Secoue l’écran et projette poussière et vapeur quand le boss retombe.
  if (scene.cameras && scene.cameras.main) {
    scene.cameras.main.shake(340, 0.02);
  }
  noteBoss(scene, 85, 0.5, 0.45, 0, "sine", 32);
  noteBoss(scene, 55, 0.4, 0.26, 0, "square", 28);
  if (typeof animerCercle === "function") {
    animerCercle(scene, attaque.x, attaque.y, 40, attaque.rayon * 1.2, 0xffc568);
  }
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    souffleBoss(
      scene,
      attaque.x + Math.cos(angle) * 60,
      attaque.y + 40 + Math.sin(angle) * 28,
      20,
      i % 2 ? 0xf0c27a : 0xf6e7c8,
      Math.cos(angle) * 120,
      -20 + Math.sin(angle) * 50,
      420
    );
  }
}

function tirerVapeurBoss(scene, boss, attaque) {
  // Lance trois boules de vapeur le long des lignes annoncées.
  for (const direction of attaque.directions) {
    const departX = boss.x + direction.x * BOSS_VAPEUR_DEPART;
    const departY = boss.y + direction.y * BOSS_VAPEUR_DEPART;
    const boule = scene.add.image(departX, departY, "boule-vapeur").setScale(1.25).setDepth(3);
    boule.vx = direction.x * BOSS_VAPEUR_VITESSE;
    boule.vy = direction.y * BOSS_VAPEUR_VITESSE;
    boule.degats = BOSS_DEGATS_VAPEUR;
    boule.distanceParcourue = 0;
    boule.portee = BOSS_VAPEUR_PORTEE;
    boule.setRotation(Math.atan2(direction.y, direction.x));
    scene.projectiles.push(boule);
  }
}

function demarrerAttaqueBoss(scene, boss, temps) {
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
    type: type,
    phase: "annonce",
    temps: 0,
    directionX: directionX,
    directionY: directionY,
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
  boss.etat = "attaque";
  boss.reposTemps = 0;
  boss.delaiRepos = BOSS_DELAI_REPOS;
  if (boss.sprite) {
    boss.sprite.flipX = dx < 0;
  }
}

function mettreAJourReposBoss(scene, boss, delta, temps) {
  // Le boss marche vers le joueur, puis lance l’attaque suivante après un court répit.
  const joueur = scene.joueur;
  const dx = joueur.x - boss.x;
  const dy = joueur.y - boss.y;
  const distance = Math.hypot(dx, dy);
  if (boss.sprite) {
    boss.sprite.flipX = dx < 0;
  }
  if (distance > BOSS_DISTANCE_ARRET) {
    let vitesse = BOSS_VITESSE;
    if (scene.competences && scene.competences.Chronos) {
      vitesse /= 2;
    }
    const pas = Math.min((vitesse * delta) / 1000, distance - BOSS_DISTANCE_ARRET);
    const personnages = scene.ennemis.concat(joueur);
    deplacerCarre(boss, (dx / distance) * pas, (dy / distance) * pas, personnages);
    ecarterJoueurDuBoss(scene, boss);
  }
  boss.reposTemps += delta;
  if (boss.reposTemps >= boss.delaiRepos) {
    demarrerAttaqueBoss(scene, boss, temps);
  }
  return false;
}

function mettreAJourAttaqueBoss(scene, boss, delta, temps) {
  // Fait avancer les phases de l’attaque et applique les dégâts aux moments prévus.
  const attaque = boss.attaque;
  const durees = BOSS_DUREES[attaque.type];
  let reste = delta;
  let degats = false;
  // Une image peut franchir plusieurs phases. S’il reste 10 ms d’annonce sur 16 ms, les 6 ms
  // suivantes appartiennent à la frappe. Chaque passage finit une phase ou sort de la boucle.
  while (reste > 0) {
    const dureePhase = durees[attaque.phase];
    const pas = Math.min(reste, Math.max(0, dureePhase - attaque.temps));
    attaque.temps += pas;
    reste -= pas;
    if (attaque.temps < dureePhase - 0.000001) {
      break;
    }
    if (attaque.phase === "annonce") {
      attaque.phase = "actif";
      attaque.temps = 0;
      if (attaque.type === "vapeur") {
        tirerVapeurBoss(scene, boss, attaque);
        noteBoss(scene, 300, 0.35, 0.16, 0, "sawtooth", 120);
      } else if (attaque.type === "punch") {
        if (scene.cameras && scene.cameras.main) {
          scene.cameras.main.shake(140, 0.009);
        }
        noteBoss(scene, 95, 0.3, 0.4, 0, "square", 52);
        if (verifierCoupPoingBoss(scene, attaque, temps)) {
          degats = true;
        }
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
          infligerDegatsJoueur(scene.joueur, BOSS_DEGATS_SAUT, attaque.x, attaque.y, temps, scene);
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
  } else if (attaque.type === "punch" && attaque.phase === "actif") {
    if (verifierCoupPoingBoss(scene, attaque, temps)) {
      degats = true;
    }
  }
  dessinerAttaqueBoss(boss);
  return degats;
}

function atterrirBoss(scene, boss) {
  // Marque l’impact au sol, secoue la caméra et passe au démarrage mécanique.
  boss.x = boss.cibleX;
  boss.y = boss.cibleY;
  if (boss.sprite) {
    boss.sprite.setPosition(boss.x, boss.y);
  }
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
  if (scene.cameras && scene.cameras.main) {
    scene.cameras.main.shake(520, 0.022);
  }
  // Poussière et vapeur projetées autour des pieds.
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    souffleBoss(
      scene,
      boss.x + Math.cos(angle) * 50,
      boss.y + 60 + Math.sin(angle) * 20,
      20,
      i % 2 ? 0xf0c27a : 0xf6e7c8,
      Math.cos(angle) * 110,
      -30 - Math.sin(angle) * 20,
      420
    );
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
    const doux = 1 - (1 - progression) * (1 - progression) * (1 - progression);
    const x = boss.aeronefDepartX + (boss.aeronefArriveX - boss.aeronefDepartX) * doux;
    const y = boss.aeronefDepartY + (boss.aeronefArriveY - boss.aeronefDepartY) * doux;
    if (boss.aeronef) {
      boss.aeronef.setPosition(x, y + Math.sin(progression * 9) * 4 * progression);
      boss.aeronef.setRotation((1 - progression) * -0.06);
    }
    // L’ombre grandit à l’endroit où le boss va atterrir.
    const facteur = 0.25 + 0.55 * progression;
    dessinerOmbreBoss(boss, 0.1 + 0.12 * progression, 200 * facteur, 52 * facteur);
    if (progression >= 1) {
      boss.etape = "chute";
      boss.tempsEtape = 0;
      if (boss.sprite) {
        boss.sprite.setVisible(true);
        boss.sprite.setPosition(cibleX, cibleY - boss.hauteurSurvol - 30);
        boss.sprite.setScale(BOSS_ECHELLE);
      }
      noteBoss(scene, 190, 0.35, 0.12, 0, "square", 90);
    }
    return;
  }
  const progression = Math.min(1, boss.tempsEtape / BOSS_DUREE_CHUTE);
  const accelere = progression * progression;
  const departY = cibleY - boss.hauteurSurvol - 30;
  if (boss.sprite) {
    boss.sprite.setPosition(cibleX, departY + (cibleY - departY) * accelere);
  }
  if (boss.aeronef) {
    boss.aeronef.setPosition(boss.aeronefArriveX, boss.aeronefArriveY + Math.sin(boss.tempsEtape * 0.012) * 5);
  }
  const facteur = 0.8 + 0.2 * progression;
  dessinerOmbreBoss(boss, 0.22 + 0.08 * progression, 200 * facteur, 52 * facteur);
  if (progression >= 1) {
    atterrirBoss(scene, boss);
  }
}

function mettreAJourDemarrageBoss(scene, boss, delta) {
  // Fait chauffer la machine, fait partir l’aéronef puis déclenche le rugissement.
  boss.tempsEtape += delta;
  if (boss.etape === "moteur") {
    const progression = Math.min(1, boss.tempsEtape / BOSS_DUREE_DEMARRAGE);
    const vibration = 1 + 2 * progression;
    boss.jitterX = Math.sin(boss.tempsEtape * 0.07) * vibration;
    boss.jitterY = Math.cos(boss.tempsEtape * 0.11) * vibration * 0.6;
    if (boss.sprite) {
      boss.sprite.setPosition(boss.x + boss.jitterX, boss.y + boss.jitterY);
      const clignote = Math.floor(boss.tempsEtape / 90) % 2 === 0;
      boss.sprite.setTint(clignote ? 0xffd9a8 : 0xfff2d6);
    }
    dessinerOmbreBoss(boss, 0.3, 200, 52);
    // Petits jets de vapeur et cliquetis réguliers pendant la montée en puissance.
    while (boss.tempsEtape >= boss.prochaineVapeur) {
      souffleBoss(
        scene,
        boss.x - 70 + Math.random() * 140,
        boss.y - 30 + Math.random() * 70,
        10,
        0xfff2d6,
        -30 + Math.random() * 60,
        -60 - Math.random() * 40,
        420
      );
      boss.prochaineVapeur += 160;
    }
    while (boss.tempsEtape >= boss.prochainBruit) {
      noteBoss(scene, 180 + (boss.prochainBruit % 320), 0.07, 0.07, 0, "square", 130);
      boss.prochainBruit += 260;
    }
    // L’aéronef repart vers le haut à droite une fois le boss posé.
    if (boss.aeronef) {
      const fuite = Math.min(1, boss.tempsEtape / BOSS_DUREE_DEMARRAGE);
      const accelere = fuite * fuite;
      const largeur = scene.scale.width;
      const hauteur = scene.scale.height;
      boss.aeronef.setPosition(
        boss.aeronefArriveX + (largeur * 0.65 + 260) * accelere,
        boss.aeronefArriveY - (hauteur * 0.45 + 260) * accelere + Math.sin(boss.tempsEtape * 0.02) * 6
      );
      boss.aeronef.setRotation(0.08 * accelere);
    }
    if (progression >= 1) {
      boss.etape = "rugissement";
      boss.tempsEtape = 0;
      if (boss.aeronef) {
        boss.aeronef.destroy();
        boss.aeronef = null;
      }
      if (scene.cameras && scene.cameras.main) {
        scene.cameras.main.shake(360, 0.011);
      }
      noteBoss(scene, 130, 0.65, 0.34, 0, "sawtooth", 52);
      noteBoss(scene, 65, 0.55, 0.24, 0.05, "square", 40);
      noteBoss(scene, 520, 0.5, 0.12, 0, "sawtooth", 160);
      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * Math.PI * 2;
        souffleBoss(
          scene,
          boss.x + Math.cos(angle) * 60,
          boss.y + Math.sin(angle) * 42,
          16,
          0xfff2d6,
          Math.cos(angle) * 120,
          Math.sin(angle) * 90,
          480
        );
      }
    }
    return;
  }
  // Rugissement : le boss se redresse et son corps pulse brièvement.
  const progression = Math.min(1, boss.tempsEtape / BOSS_DUREE_RUGISSEMENT);
  const pulsation = Math.sin(Math.PI * progression);
  if (boss.sprite) {
    boss.sprite.setScale(BOSS_ECHELLE * (1 + 0.06 * pulsation));
    boss.sprite.setTint(0xffe0b0);
    boss.sprite.setPosition(boss.x, boss.y - 4 * pulsation);
  }
  dessinerOmbreBoss(boss, 0.3, 200, 52);
  if (progression >= 1) {
    if (boss.sprite) {
      boss.sprite.clearTint();
      boss.sprite.setScale(BOSS_ECHELLE);
      boss.sprite.setPosition(boss.x, boss.y);
    }
    boss.etat = "repos";
    boss.etape = "";
    boss.reposTemps = 0;
    boss.delaiRepos = BOSS_DELAI_REPOS;
    boss.jitterX = 0;
    boss.jitterY = 0;
    boss.solide = true;
    if (scene.ennemis.indexOf(boss) === -1) {
      scene.ennemis.push(boss);
    }
  }
}

function demarrerDefaiteBoss(scene, boss) {
  // Stoppe les attaques, nettoie les tirs ennemis et lance la surchauffe du boss.
  if (boss.etat === "vaincu") {
    return;
  }
  boss.etat = "vaincu";
  boss.attaque = null;
  boss.solide = false;
  boss.hauteurSaut = 0;
  boss.jitterX = 0;
  boss.jitterY = 0;
  boss.vaincuTemps = 0;
  boss.explose = false;
  boss.prochaineEtincelle = 0;
  if (boss.dessin) {
    boss.dessin.clear();
  }
  if (scene.telegraphes) {
    scene.telegraphes.clear();
  }
  // Repart d’une teinte normale avant la surchauffe, même si un coup venait d’éclaircir le boss.
  if (boss.sprite && boss.sprite.active) {
    boss.sprite.clearTint();
  }
  if (boss.aeronef) {
    boss.aeronef.destroy();
    boss.aeronef = null;
  }
  viderProjectilesEnnemis(scene);
  noteBoss(scene, 520, 1.1, 0.2, 0, "sawtooth", 90);
  noteBoss(scene, 120, 0.9, 0.22, 0, "square", 55);
}

function mettreAJourDefaiteBoss(scene, boss, delta) {
  // Fait surchauffer le boss, déclenche l’explosion finale puis libère la scène.
  boss.vaincuTemps += delta;
  boss.pvAffiche = Math.max(0, boss.pvAffiche - 700 * delta / 1000);
  dessinerBarreBoss(boss);
  if (!boss.explose) {
    const progression = Math.min(1, boss.vaincuTemps / BOSS_DUREE_EMBALLEMENT);
    const vibration = 2 + 5 * progression;
    boss.jitterX = Math.sin(boss.vaincuTemps * 0.09) * vibration;
    boss.jitterY = Math.cos(boss.vaincuTemps * 0.13) * vibration * 0.6;
    if (boss.sprite) {
      boss.sprite.setPosition(boss.x + boss.jitterX, boss.y + boss.jitterY);
      boss.sprite.setScale(BOSS_ECHELLE * (1 + 0.03 * Math.sin(boss.vaincuTemps * 0.05)));
      boss.sprite.setTint(Math.floor(boss.vaincuTemps / 80) % 2 === 0 ? 0xffb15c : 0xff5a44);
    }
    dessinerOmbreBoss(boss, 0.3, 200, 52);
    while (boss.vaincuTemps >= boss.prochaineEtincelle) {
      etincelleBoss(scene, boss.x + (Math.random() - 0.5) * 170, boss.y - 60 + Math.random() * 130);
      if (Math.floor(boss.prochaineEtincelle / 140) % 2 === 0) {
        souffleBoss(
          scene,
          boss.x + (Math.random() - 0.5) * 130,
          boss.y - 50 + Math.random() * 80,
          12,
          0xfff2d6,
          (Math.random() - 0.5) * 80,
          -70,
          380
        );
      }
      if (Math.floor(boss.prochaineEtincelle / 140) % 3 === 0) {
        noteBoss(scene, 300 + Math.random() * 300, 0.08, 0.06, 0, "square", 180);
      }
      boss.prochaineEtincelle += 140;
    }
    if (progression < 1) {
      return;
    }
    // Explosion finale : le boss disparaît dans une série d’explosions.
    boss.explose = true;
    if (boss.ombre) {
      boss.ombre.clear();
    }
    if (boss.sprite) {
      boss.sprite.clearTint();
      boss.sprite.setVisible(false);
    }
    explosionFinaleBoss(scene, boss.x, boss.y);
    if (scene.cameras && scene.cameras.main) {
      scene.cameras.main.shake(520, 0.03);
      scene.cameras.main.flash(240, 255, 224, 160);
    }
    noteBoss(scene, 75, 0.7, 0.5, 0, "sine", 28);
    noteBoss(scene, 150, 0.6, 0.28, 0, "sawtooth", 36);
    afficherBanniereVictoire(scene);
    if (boss.hud) {
      const hud = boss.hud;
      boss.hud = null;
      scene.tweens.add({
        targets: hud,
        alpha: 0,
        duration: 420,
        onComplete: () => {
          // Retire la barre de vie une fois son effacement terminé.
          hud.destroy();
        },
      });
    }
    return;
  }
  if (boss.vaincuTemps < BOSS_FIN_SEQUENCE) {
    return;
  }
  // Fin de la séquence : libère les dessins et rend la main aux apparitions normales.
  for (const nom of ["sprite", "dessin", "ombre", "hud"]) {
    if (boss[nom]) {
      boss[nom].destroy();
      boss[nom] = null;
    }
  }
  if (boss.active) {
    boss.destroy();
  }
  scene.boss = null;
  scene.prochainSpawnEnnemi = scene.tempsSurvie + 2500;
}

function mettreAJourBoss(scene, delta, temps) {
  // Fait avancer l’arrivée, le combat ou la défaite du boss à chaque image.
  const boss = scene.boss;
  if (!boss) {
    return false;
  }
  if (boss.dessin) {
    boss.dessin.clear();
  }
  if (boss.ombre) {
    boss.ombre.clear();
  }
  if (boss.etat === "arrivee") {
    mettreAJourEntreeBoss(scene, boss, delta);
    return false;
  }
  if (boss.etat === "demarrage") {
    mettreAJourDemarrageBoss(scene, boss, delta);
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
    if (boss.frappeTemps <= 0 && boss.sprite && boss.sprite.active) {
      boss.sprite.clearTint();
    }
  }
  if (boss.impactTemps > 0) {
    boss.impactTemps = Math.max(0, boss.impactTemps - delta);
  }

  boss.hauteurSaut = 0;
  boss.jitterX = 0;
  boss.jitterY = 0;
  let degats = false;
  if (boss.etat === "repos") {
    boss.echelleX = BOSS_ECHELLE;
    boss.echelleY = BOSS_ECHELLE;
    degats = mettreAJourReposBoss(scene, boss, delta, temps);
  } else if (boss.etat === "attaque") {
    degats = mettreAJourAttaqueBoss(scene, boss, delta, temps);
  }
  const ombre = boss.hauteurSaut > 0 ? Math.max(0.55, 1 - boss.hauteurSaut / 360) : 1;
  dessinerOmbreBoss(boss, 0.3 * ombre, 200 * ombre, 52 * ombre);
  appliquerPositionBoss(boss);
  return degats;
}
