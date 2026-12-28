// Point d’entrée à chaque image après demarrerBoss : mettreAJourBoss lit boss.etat.
// Arrivée et démarrage précèdent le combat. Repos et attaque alternent jusqu’à la défaite.
// Les distances sont en pixels et les durées des phases en millisecondes.
const BOSS_PV_MAX = 1200;
const BOSS_PAR_EPOQUE = {
  jurassique: ["spinosaure"],
  antiquite: ["nekharos", "scorpion"],
  moderne: ["stanley", "pilon"],
  prehistoire: ["mammouth"],
  industrie: ["colosse", "foreuse"],
  "moyen-age": ["chevalier"],
};

const BOSS_ECHELLE = 2;
const BOSS_DUREE_ENRAGE = 2400;
const BOSS_DUREE_CHARGE = 1000;
const BOSS_DISTANCE_RECUL_ENRAGE = 300;
const BOSS_DUREE_EMBALLEMENT = 1200;
const BOSS_FIN_SEQUENCE = 2200;
const BOSS_REACTION_DUREE = 150;
const BOSS_ECLAIR_COUP = 110;

function vieBoss(scene, pvDemo) {
  // Règle les PV sur la vague et sur l’équipement du joueur, sans modifier les démos.
  if (!scene.vague?.boss && !scene.vague?.miniBoss) return pvDemo;
  const duel = scene.vague.numero / 5 - 1;
  // Dégâts par seconde d’un équipement ordinaire à cette vague, et durée visée du duel en secondes.
  const attendus = 60 + 45 * duel;
  const duree = 20 + 2.5 * Math.min(10, duel);
  // Une arme trop forte écrase un peu les premiers boss, puis les PV la rattrapent au fil des époques.
  const suivi = Math.min(0.9, 0.5 + 0.05 * duel);
  const ecart = (forceEquipement(scene) || attendus) / attendus;
  return Math.round(duree * attendus * ecart ** suivi) * (scene.coop ? 2 : 1);
}

function initialiserBoss(scene, boss, nom, pv) {
  // Suspend les apparitions et prépare le corps invisible qui sert aux collisions.
  scene.prochainSpawnEnnemi = Infinity;
  scene.boss = boss;
  boss.nom = nom;
  boss.estBoss = true;
  boss.solide = true;
  boss.etat = "arrivee";
  boss.phase2 = false;
  boss.attaque = null;

  // La barre suit les dégâts avec un léger retard, mais démarre à pleine vie.
  boss.pvMax = pv;
  boss.pv = pv;
  boss.pvAffiche = pv;
  boss.frappeTemps = 0;
  boss.prochainSonImpact = 0;
  boss.prochaineSecousse = 0;
}

function degatsBoss(scene, base) {
  // Augmente les dégâts par paliers de dix vagues.
  if (!scene.vague) return base;
  const premiereVague = scene.vague.numero % 10 === 5 ? 5 : 10;
  const retours = Math.max(0, Math.floor((scene.vague.numero - premiereVague) / 10));
  return Math.round(base * (100 + 20 * retours) / 100);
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
  const titre = scene.add.text(0, 0, scene.boss.messageVictoire, {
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

function actualiserVieBoss(boss, delta, perteParSeconde) {
  // La partie orange de la barre descend progressivement jusqu’aux PV restants.
  boss.pvAffiche = Math.max(boss.pv, boss.pvAffiche - perteParSeconde * delta / 1000);
  dessinerBarreBoss(boss);
}

function dessinerBarreBoss(boss) {
  // Redessine le panneau et la jauge : la traînée orange montre les PV perdus récemment.
  if (!boss.hud || !boss.hudFond || !boss.hudBarre) return;
  if (boss.hudAnkhs) return dessinerHudAnubis(boss);
  if (boss.hudCouple) return dessinerHudCouple(boss);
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
  // Des repères pour lire la progression du combat. Le Pilon en a un par coup à lui porter.
  const parts = boss.hudParts || 4;
  dessin.lineStyle(1, 0x181335, 0.6);
  for (let i = 1; i < parts; i++) {
    const x = -w / 2 + (w * i) / parts;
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
  if (boss.nekharos) return cadrerNekharos(scene, boss, delta);
  // Le Prédateur, le Pilon, la Fonderie et Serkhât donnent eux aussi leur cadre à la caméra d’Anubis.
  if (boss.anubis || boss.predateur || boss.pilon || boss.fonderie || boss.scorpion) return cadrerAnubis(scene, boss, delta);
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
  // Les deux raptors se partagent une barre plus longue.
  boss.hudLargeur = Math.min(boss.hudCouple ? 620 : 400, Math.max(220, largeur - 64));
  // Sur un écran étroit, elle descend sous la barre d’expérience et l’ultime.
  const haut = largeur <= 620 ? 140 : 88;
  boss.hud.setScale(1).setPosition(largeur / 2, Math.max(haut, basEntete + 36));
  if (boss.nekharos && scene.scale.height < 600) {
    // Dégage le visage et les mains levées sur les petits écrans.
    boss.hudLargeur = Math.min(300, largeur - 40);
    boss.hud.setScale(0.72).setPosition(largeur / 2, Math.max(56, basEntete + 23));
  }
  // Le Sphinx occupe le haut de l’écran : les trois ankhs d’Anubis passent à gauche, en plus petit sur un écran étroit.
  if (boss.hudAnkhs) {
    const echelle = largeur >= 1000 ? 1 : 0.6;
    boss.hudLargeur = 250;
    boss.hud.setScale(echelle).setPosition(11 + 150 * echelle, 60 * echelle);
  }
  dessinerBarreBoss(boss);
}

function creerHudBoss(scene, boss) {
  // Crée la barre de vie du boss, fixée à l’écran au-dessus de la scène.
  const hud = scene.add.container(0, 0).setScrollFactor(0).setDepth(20);
  const fond = scene.add.graphics();
  const nom = scene.add.text(0, -16, boss.nom.toUpperCase(), {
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
  // Serkhât est si grand qu’un éclair blanc éblouirait : ce sont les marques de sa queue qui s’illuminent.
  if (boss.sprite?.active && !boss.scorpion) {
    boss.sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
  }
  const impactX = boss.x - directionX * 48 + (Math.random() - 0.5) * 46;
  const impactY = boss.y - 12 - directionY * 26 + (Math.random() - 0.5) * 40;
  eclatImpactBoss(scene, impactX, impactY, degats);
  const maintenant = scene.time ? scene.time.now : 0;
  if (maintenant >= boss.prochainSonImpact) {
    boss.prochainSonImpact = maintenant + 70;
    if (boss.anubis || boss.predateur) {
      scene.sonCombat?.("impact");
    } else if (boss.chevalier) {
      scene.sonChevalier?.("touche");
    } else if (boss.stanley) {
      scene.sonCombat?.(boss.phase2 ? "stanleyArmure" : "impact");
      gemirStanley(scene, boss);
    } else if (boss.colosseCuivre) {
      scene.sonCombat?.("cuivre-impact", degats >= 24 ? 0.8 : 1);
    } else if (boss.spinosaure) {
      scene.sonCombat?.("spino-impact", degats >= 24 ? 0.87 : 1);
    } else if (boss.scorpion) {
      scene.sonCombat?.("scorpionTouche", degats >= 24 ? 0.85 : 0.95 + Math.random() * 0.15);
    } else if (!boss.mammouthAlpha) {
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
  // Le Spinosaure, Nekhâros et Serkhât lancent eux-mêmes leur seconde phase.
  if (boss.spinosaure || boss.nekharos || boss.scorpion) return;
  if (!boss.chevalier && !boss.stanley && !boss.anubis && !boss.predateur && !boss.phase2 && boss.pv <= boss.pvMax / 2) {
    demarrerEnrageBoss(scene, boss);
  }
}

function tirerBoss(scene) {
  // Tire au hasard un des boss de l'époque, avec la même chance pour chacun. Une vague de boss majeur impose le sien.
  if (scene.vague.majeur) return scene.vague.majeur;
  const choix = BOSS_PAR_EPOQUE[scene.vague.epoque];
  return choix[Math.floor(Math.random() * choix.length)];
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
    if (scene.bossDemo === "ouvrir-pilon-demo") return demarrerPilon(scene);
    if (scene.bossDemo === "ouvrir-anubis-demo") return demarrerAnubis(scene);
    if (scene.bossDemo === "ouvrir-predateur-demo") return demarrerPredateur(scene);
    if (scene.bossDemo === "ouvrir-colosse-demo") return demarrerColosse(scene);
    if (scene.bossDemo === "ouvrir-fonderie-demo") return demarrerFonderie(scene);
    if (scene.bossDemo === "ouvrir-nekharos-demo") return demarrerNekharos(scene);
    if (scene.bossDemo === "ouvrir-scorpion-demo") return demarrerScorpion(scene);
    return demarrerForeuse(scene);
  }
  const nom = tirerBoss(scene);
  if (nom === "spinosaure") return demarrerSpinosaure(scene);
  if (nom === "mammouth") return demarrerAlpha(scene);
  if (nom === "chevalier") return demarrerChevalier(scene);
  if (nom === "foreuse") return demarrerForeuse(scene);
  if (nom === "stanley") return demarrerStanley(scene);
  if (nom === "pilon") return demarrerPilon(scene);
  if (nom === "nekharos") return demarrerNekharos(scene);
  if (nom === "scorpion") return demarrerScorpion(scene);
  if (nom === "anubis") return demarrerAnubis(scene);
  if (nom === "predateur") return demarrerPredateur(scene);
  return demarrerColosse(scene);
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
  if (boss.colosseCuivre) {
    scene.sonCombat?.("cuivre-chaudiere");
    return;
  }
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
    scene.arreterSonCombat?.("spino-tourbillon");
    scene.arreterSonCombat?.("spino-plongee");
    scene.sonCombat?.("spino-fin");
    return;
  }
  if (boss.mammouthAlpha) {
    boss.brume.destroy(true);
    boss.cretes.destroy();
    // Seuls les renforts de l’Alpha disparaissent avec lui.
    for (let i = scene.ennemis.length - 1; i >= 0; i--) {
      if (scene.ennemis[i].espece?.troupeauAlpha) {
        scene.ennemis[i].destroy();
        scene.ennemis.splice(i, 1);
      }
    }
    scene.arreterSonCombat?.("alpha-glace");
    scene.sonCombat?.("alpha-plainte");
    return;
  }
  if (boss.chevalier) {
    // Les épées qu’il faisait tomber disparaissent avec lui.
    viderCombat(boss.epees);
    scene.sonChevalier?.("defaite");
    return;
  }
  if (boss.colosseCuivre) {
    scene.sonCombat?.("cuivre-panne");
    return;
  }
  // Stanley, Nekhâros, le Pilon et Serkhât jouent leur propre scène de défaite.
  if (boss.stanley || boss.nekharos || boss.pilon || boss.scorpion) return;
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
    if (!boss.chevalier && !boss.colosseCuivre && Math.floor(boss.prochaineEtincelle / 140) % 3 === 0) {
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
    scene.sonCombat?.(boss.colosseCuivre ? "cuivre-explosion" : "roquette");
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

const HAUTEUR_COEUR = 175;

// Cœur en pixels avec un reflet blanc et un bord sombre, partagé avec la montée de niveau.
const pixelsCoeur = [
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
const couleursCoeur = { "#": "#321427", r: "#ff384e", s: "#b31543", b: "#fff5dc" };

function creerCoeurVictoire(scene) {
  // Dessine le cœur qui tombe sur le joueur après une victoire.
  const coeur = scene.add.graphics().setDepth(10);
  for (let y = 0; y < pixelsCoeur.length; y++) {
    for (let x = 0; x < pixelsCoeur[y].length; x++) {
      const couleur = couleursCoeur[pixelsCoeur[y][x]];
      if (couleur) coeur.fillStyle(Phaser.Display.Color.HexStringToColor(couleur).color).fillRect(x * 4 - 22, y * 4 - 20, 4, 4);
    }
  }
  return coeur;
}

function creerRecompenseBoss(scene, boss) {
  // À la disparition du corps, des éclats et les 48 cristaux partent du même point.
  const x = boss.x;
  const y = boss.y;
  const coeur = creerCoeurVictoire(scene);
  coeur.setPosition(scene.joueur.x, scene.joueur.y - HAUTEUR_COEUR);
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
  const dureeChute = 1400;
  const chute = Math.min(1, bonus.temps / dureeChute);
  const rebond = Math.min(1, Math.max(0, (bonus.temps - dureeChute) / 450));
  const hauteur = HAUTEUR_COEUR - (HAUTEUR_COEUR - 60) * chute ** 2;
  bonus.coeur.setPosition(joueur.x, joueur.y - hauteur - 22 * Math.sin(Math.PI * rebond));
  bonus.coeur.setAlpha(1 - rebond);
  if (avant < dureeChute && bonus.temps >= dureeChute) {
    if (scene.coop) {
      for (const membre of scene.membres) {
        if (!membre.aTerre && membre.pv > 0) membre.pv = membre.pvMax;
      }
    } else {
      joueur.pv = joueur.pvMax;
    }
    noteBoss(scene, 523, 0.36, 0.19, 0, "sine");
    noteBoss(scene, 659, 0.42, 0.17, 0.09, "sine");
    noteBoss(scene, 1047, 0.65, 0.14, 0.18, "sine");
    dessinerBarreVie(joueur);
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
      const points = orbe.points * (1 + 0.05 * (scene.competences.Savoir || 0));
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

function actualiserImpactBoss(boss, delta) {
  // Le Colosse et la Foreuse perdent leur teinte à la fin de l’éclair.
  boss.impactTemps = Math.max(0, boss.impactTemps - delta);
  if (boss.frappeTemps <= 0) return;
  boss.frappeTemps -= delta;
  if (boss.frappeTemps <= 0 && boss.sprite?.active) boss.sprite.clearTint();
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
  return boss.avancer(scene, boss, delta, temps);
}
