const { test } = require("node:test");
const assert = require("node:assert/strict");
const { lireScripts } = require("./sources.js");
const { runInNewContext } = require("node:vm");

// Garde les règles du combat de Nekhâros et remplace les dessins, les sons et les dégâts par des relevés.
const coups = [];
const jeu = runInNewContext(lireScripts("boss/nekharos", "boss/nekharos-scenes", "boss/nekharos-corps", "boss/nekharos-dessin") + `
  ({ secouerTombeau, articulerJambeNekharos, NEKHAROS_COURSE, NEKHAROS_COSTUMES, NEKHAROS_COULEURS, pointLinNekharos, doigtsBandesNekharos, doigtsNusNekharos, epauleNekharos, coudeNekharos, orienterMainNekharos, dessinerTornade, sautFinalNekharos, placerHerosFinalNekharos, avancerSortieMomie, NEKHAROS_ENTREE, lancerEpeeDansGemme, NEKHAROS_RAYON, avancerCombatNekharos, avancerTornades, squeletteNekharos, pointNekharos, gemmeNekharos, positionMainBande, NEKHAROS_BANDE, NEKHAROS_MORT,
    choisirAttaqueNekharos, lancerAttaqueNekharos, avancerBlocNekharos, avancerBlocsLances,
    avancerBandeNekharos, avancerRayonsNekharos, projeterJoueur, distanceAuRayon, creerTornades, placerTornade, NEKHAROS_TORNADES })`, {
  infligerDegatsJoueur(joueur, degats) {
    // Relève chaque coup reçu et retire les points de vie.
    coups.push(degats);
    joueur.pv -= degats;
  },
  degatsBoss: (scene, degats) => degats,
  deplacerCarre(joueur, dx, dy) {
    // Déplace le joueur en terrain libre.
    joueur.x += dx;
    joueur.y += dy;
  },
  joueurDansCercle: (joueur, x, y, rayon) => Math.hypot(joueur.x - x, joueur.y - y) <= rayon,
  MALMENE: { plie: 0, cambre: 4, etale: 6, genou: 7 },
  dessinerCouloir: Object, dessinerCercleDanger: Object, dessinerEclatsBoss: Object, noteBoss: Object,
  BOSS_REACTION_DUREE: 150,
});

const { lancerAttaqueNekharos, placerTornade } = jeu;

function objetFactice() {
  // Un objet Phaser vide : chaque réglage renvoie l’objet lui-même.
  const objet = {};
  for (const nom of ["setScale", "setCrop", "setDepth", "setVisible", "setPosition", "setRotation", "setFrame", "destroy", "fillStyle", "fillRect", "lineStyle", "lineBetween", "fillEllipse", "fillCircle", "strokeCircle"]) {
    objet[nom] = () => objet;
  }
  return objet;
}

function combat(joueurX, joueurY, phase2 = false) {
  // Place le boss en (0, 0), tourné vers la droite, et le joueur à l’endroit demandé.
  coups.length = 0;
  const joueur = { x: joueurX, y: joueurY, pv: 1000, prochainDegat: 0, marcheX: 0, marcheY: 0 };
  const boss = {
    x: 0, y: 0, sens: 1, hauteurSaut: 0, age: 0, contact: 0, rang: 0, proches: 0, phase2,
    blocs: [], tornades: [], grains: [], ventsArriere: objetFactice(), sprite: objetFactice(), dessin: objetFactice(), effets: objetFactice(), ombre: objetFactice(),
  };
  const scene = {
    joueur, ennemis: [boss], sonCombat: Object,
    cameras: { main: { shake: Object, flash: Object } },
    add: { image: () => objetFactice() },
  };
  return { boss, scene, joueur };
}

function jouerAttaque(scene, boss, type, joueurBouge) {
  // Fait avancer une attaque image par image jusqu’à ce que le boss reprenne sa garde.
  lancerAttaqueNekharos(boss, type);
  let blocsLances = 0;
  // Les blocs encore en vol continuent après la fin du geste.
  for (let temps = 0; temps < 20000 && (boss.attaque || boss.blocs.length > 0); temps += 16) {
    boss.age += 16;
    const avant = boss.blocs.length;
    if (boss.attaque) {
      boss.attaque.temps += 16;
      if (type === "bloc") jeu.avancerBlocNekharos(scene, boss, boss.attaque, 16, temps);
      else jeu.avancerBandeNekharos(scene, boss, boss.attaque, 16, temps);
    }
    if (boss.blocs.length > avant) blocsLances++;
    jeu.avancerBlocsLances(scene, boss, 16, temps);
    jeu.projeterJoueur(scene, boss, 16);
    if (joueurBouge) joueurBouge(scene.joueur, temps);
  }
  return blocsLances;
}


test("les paumes soutiennent les coins du rocher jusqu’au lâcher", () => {
  // Contrôle la prise à hauteur du front puis au-dessus de la tête, dans les deux sens.
  for (const sens of [-1, 1]) {
    const { boss } = combat(420 * sens, 0);
    boss.sens = sens;
    boss.geste = "souleve";
    lancerAttaqueNekharos(boss, "bloc");
    for (let t = 730; t < 1000; t += 10) {
      boss.attaque.temps = t;
      const pose = jeu.squeletteNekharos(boss);
      const bloc = pose.blocTenu;
      assert.equal(pose.gauche.x, bloc.x - 23);
      assert.equal(pose.droite.x, bloc.x + 23);
      assert.equal(pose.gauche.y, bloc.y + 22);
      assert.equal(pose.droite.y, pose.gauche.y);
    }
    boss.attaque.temps = 1000;
    const lacher = jeu.squeletteNekharos(boss);
    assert.equal(lacher.blocTenu, undefined);
    assert.equal(lacher.prisePierre.retour, 0);
    boss.attaque.temps += 60;
    assert.equal(jeu.squeletteNekharos(boss).prisePierre.retour, 0.5);
  }
});

test("quatre rochers à chaque salve dès la première attaque", () => {
  // Compte les projectiles réellement lancés sur quatre attaques successives.
  const { boss, scene } = combat(420, 0);
  const lances = [];
  for (let i = 0; i < 4; i++) lances.push(jouerAttaque(scene, boss, "bloc"));
  assert.deepEqual(lances, [4, 4, 4, 4]);
});

test("un bloc blesse le joueur resté dans la zone annoncée, pas celui qui l’a quittée", () => {
  // Le premier joueur reste immobile. Le second s’éloigne pendant que le bloc vole.
  const reste = combat(420, 0);
  jouerAttaque(reste.scene, reste.boss, "bloc");
  assert.deepEqual(coups, [16, 16, 16, 16]);
  const fuit = combat(420, 0);
  jouerAttaque(fuit.scene, fuit.boss, "bloc", (joueur, temps) => {
    if (temps > 900) joueur.y += 6;
  });
  assert.deepEqual(coups, []);
});

test("la bande attrape le joueur immobile, le ramène et le projette loin d’un coup de poing", () => {
  // Le joueur est sur la trajectoire de la première bande.
  const { boss, scene, joueur } = combat(380, -200);
  jouerAttaque(scene, boss, "bande");
  assert.deepEqual(coups, [24]);
  assert.ok(joueur.x > 450, "le coup de poing envoie le joueur au loin");
  assert.equal(boss.cinematique, false);
  assert.equal(boss.marionnette, null);
});

test("si le joueur esquive la première bande, l’autre main en lance une seconde", () => {
  // Le joueur court vers le bas sans s’arrêter : chaque bande arrive là où il n’est plus.
  const { boss, scene } = combat(380, -200);
  const departs = [];
  lancerAttaqueNekharos(boss, "bande");
  for (let temps = 0; temps < 8000 && boss.attaque; temps += 16) {
    boss.attaque.temps += 16;
    jeu.avancerBandeNekharos(scene, boss, boss.attaque, 16, temps);
    if (boss.attaque?.depart && !departs.includes(boss.attaque.compte)) departs.push(boss.attaque.compte);
    if (temps > 300) scene.joueur.y += 8;
  }
  assert.deepEqual(departs, [0, 1]);
  assert.deepEqual(coups, []);
});

test("le boss alterne piétinement et saisie au corps à corps, et saisit souvent à distance", () => {
  // De près : piétine, lance une bande puis piétine. En phase 1 : bande, bloc, bande.
  // Après la mue, plus de saisie, quelle que soit la distance.
  const { boss } = combat(0, 0);
  assert.equal(jeu.choisirAttaqueNekharos(boss, 150), "pietine");
  assert.equal(jeu.choisirAttaqueNekharos(boss, 150), "bande");
  assert.equal(jeu.choisirAttaqueNekharos(boss, 150), "pietine");
  assert.equal(jeu.choisirAttaqueNekharos(boss, 400), "bande");
  assert.equal(jeu.choisirAttaqueNekharos(boss, 400), "bloc");
  assert.equal(jeu.choisirAttaqueNekharos(boss, 400), "bande");
  assert.equal(jeu.choisirAttaqueNekharos(boss, 700), null);
  boss.phase2 = true;
  boss.rang = 0;
  assert.equal(jeu.choisirAttaqueNekharos(boss, 400), "rayons");
  assert.equal(jeu.choisirAttaqueNekharos(boss, 400), "tornades");
  assert.equal(jeu.choisirAttaqueNekharos(boss, 150), "rayons");
  assert.equal(jeu.choisirAttaqueNekharos(boss, 150), "pietine");
  assert.equal(jeu.choisirAttaqueNekharos(boss, 400), "tornades");
  boss.tornades = [{}];
  assert.equal(jeu.choisirAttaqueNekharos(boss, 400), null);
  assert.equal(jeu.choisirAttaqueNekharos(boss, 150), "pietine");
  boss.tornades = [];
  assert.equal(jeu.choisirAttaqueNekharos(boss, 400), "rayons");
});

test("même à courte distance, seul le bout de la bande peut saisir le joueur", () => {
  // Attend que le tissu ait réellement parcouru la distance jusqu’au joueur.
  const { scene, boss } = combat(-120, 0);
  lancerAttaqueNekharos(boss, "bande");
  const attaque = boss.attaque;
  for (let t = 0; t <= jeu.NEKHAROS_BANDE.armer; t += 16) {
    attaque.temps = t;
    jeu.avancerBandeNekharos(scene, boss, attaque, 16, t);
    assert.ok(!attaque.prise);
  }
  assert.ok(attaque.depart);
  for (let t = jeu.NEKHAROS_BANDE.armer + 16; t <= 900 && !attaque.prise; t += 16) {
    attaque.temps = t;
    jeu.avancerBandeNekharos(scene, boss, attaque, 16, t);
  }
  assert.ok(attaque.prise);
});

test("le rayon ne touche que le long de sa ligne", () => {
  // Rayon horizontal vers la droite depuis (0, 0), long de 500 pixels.
  assert.equal(jeu.distanceAuRayon({ x: 200, y: 10 }, { x: 0, y: 0 }, 0, 500), 10);
  assert.equal(jeu.distanceAuRayon({ x: -30, y: 40 }, { x: 0, y: 0 }, 0, 500), 50);
  assert.equal(jeu.distanceAuRayon({ x: 600, y: 0 }, { x: 0, y: 0 }, 0, 500), 100);
});

test("quatre tornades tournent autour du colosse et se resserrent à mi-parcours", () => {
  // Compare la distance au centre au début et au milieu de leur vie.
  const tornades = jeu.creerTornades(100, 100);
  assert.equal(tornades.length, 4);
  placerTornade(tornades[0]);
  const debut = Math.hypot(tornades[0].x - 100, (tornades[0].y - 100) / 0.7);
  tornades[0].temps = jeu.NEKHAROS_TORNADES.duree / 2;
  placerTornade(tornades[0]);
  const milieu = Math.hypot(tornades[0].x - 100, (tornades[0].y - 100) / 0.7);
  assert.ok(Math.abs(debut - 330) < 0.001);
  assert.ok(Math.abs(milieu - 220) < 0.001);
});


test("la bande et le rayon conservent la direction annoncée si le joueur change de côté", () => {
  // Traverse la ligne après le verrouillage sans laisser le boss se retourner.
  for (const type of ["bande", "rayons"]) {
    const { scene, boss, joueur } = combat(380, -80, type === "rayons");
    const avancer = type === "bande" ? jeu.avancerBandeNekharos : jeu.avancerRayonsNekharos;
    lancerAttaqueNekharos(boss, type);
    const attaque = boss.attaque;
    attaque.temps = 240;
    avancer(scene, boss, attaque, 20, 240);
    const angle = attaque.angle;
    assert.ok(Number.isFinite(angle));
    joueur.x = -150;
    joueur.y = 90;
    for (let t = 320; t <= 560; t += 20) {
      attaque.temps = t;
      avancer(scene, boss, attaque, 20, t);
    }
    assert.equal(boss.sens, 1);
    assert.equal(attaque.angle, angle);
    assert.deepEqual(coups, []);
  }
});

test("un pas de côté au corps à corps évite la bande et laisse la seconde main se préparer", () => {
  // Le joueur traverse le couloir après verrouillage et sort par le côté.
  const { scene, boss, joueur } = combat(140, 80);
  lancerAttaqueNekharos(boss, "bande");
  const attaque = boss.attaque;
  for (let t = 20; t < 1800 && attaque.compte === 0; t += 20) {
    attaque.temps = t;
    if (t >= 340 && t <= 640) joueur.x -= 5;
    jeu.avancerBandeNekharos(scene, boss, attaque, 20, t);
  }
  assert.equal(attaque.compte, 1);
  assert.equal(attaque.retour, false);
  assert.equal(attaque.longueur, 0);
  assert.ok(!attaque.prise);
  assert.deepEqual(coups, []);
});

test("les deux poignets rejoignent exactement le départ annoncé dans les deux sens", () => {
  // La pointe de la bande quitte la main au dernier instant de l’élan.
  for (const sens of [-1, 1]) {
    const { boss } = combat(350 * sens, 0);
    boss.sens = sens;
    lancerAttaqueNekharos(boss, "bande");
    boss.attaque.temps = jeu.NEKHAROS_BANDE.armer;
    for (const compte of [0, 1]) {
      boss.attaque.compte = compte;
      const pose = jeu.squeletteNekharos(boss);
      const poignet = compte ? pose.gauche : pose.droite;
      assert.deepEqual(jeu.pointNekharos(boss, poignet), jeu.positionMainBande(boss, boss.attaque));
    }
  }
});

test("le poing arrive sur le joueur au moment précis du choc", () => {
  // Les coordonnées de la main sont transformées comme le sprite, dans les deux phases.
  for (const phase2 of [false, true]) {
    const { scene, boss, joueur } = combat(380, -80, phase2);
    lancerAttaqueNekharos(boss, "bande");
    const attaque = boss.attaque;
    attaque.temps = 950;
    attaque.prise = { temps: 780, departX: joueur.x, departY: joueur.y };
    jeu.avancerBandeNekharos(scene, boss, attaque, 20, 800);
    assert.deepEqual(coups, []);
    jeu.avancerBandeNekharos(scene, boss, attaque, 20, 820);
    const poing = jeu.pointNekharos(boss, jeu.squeletteNekharos(boss).droite);
    assert.ok(Math.hypot(poing.x - joueur.x, poing.y - joueur.y) < 6);
    assert.deepEqual(coups, [24]);
  }
});

test("la gemme descend avec le torse puis reste fixe pendant le lancer final", () => {
  // La cible de la lame est calculée à partir des articulations de la pose à genoux.
  const { boss } = combat(-400, 0, true);
  boss.geste = "genoux";
  boss.mort = { temps: 0 };
  const haut = jeu.gemmeNekharos(boss);
  boss.mort.temps = jeu.NEKHAROS_MORT.lancer;
  const bas = jeu.gemmeNekharos(boss);
  assert.ok(bas.y > haut.y + 75);
  boss.mort.temps += jeu.NEKHAROS_MORT.vol;
  assert.deepEqual(jeu.gemmeNekharos(boss), bas);
});

test("la caméra cadre la mue puis le trajet de l’épée sur petit écran", () => {
  // Simule une caméra suivant un joueur éloigné du tombeau.
  const { scene, boss } = combat(-780, 110);
  const camera = scene.cameras.main;
  camera.followOffset = { x: 0, y: 0 };
  camera.zoom = 1;
  camera.setFollowOffset = (x, y) => { camera.followOffset = { x, y }; };
  camera.setZoom = zoom => { camera.zoom = zoom; };
  scene.scale = { width: 640, height: 360 };
  boss.interfacePartie = { classList: { toggle: Object } };
  scene.inventaireArmes = {
    setAlpha(alpha) {
      // Relève la visibilité des raccourcis pendant chaque plan.
      this.alpha = alpha;
    },
  };
  const cadrer = runInNewContext(lireScripts("boss/nekharos", "boss/nekharos-scenes") + "cadrerNekharos", {
    Phaser: { Math: { Clamp: (v, min, max) => Math.min(max, Math.max(min, v)) } },
    compenserRecul: Object,
  });
  boss.etat = "enrage";
  for (boss.etatTemps = 0; boss.etatTemps < 2000; boss.etatTemps += 20) cadrer(scene, boss, 20);
  assert.ok(Math.abs(scene.joueur.x - camera.followOffset.x - boss.x) < 1);
  assert.ok(345 * camera.zoom < scene.scale.height);
  assert.equal(scene.inventaireArmes.alpha, 0);
  boss.etat = "vaincu";
  boss.mort = { temps: 0 };
  for (; boss.mort.temps < jeu.NEKHAROS_MORT.lancer; boss.mort.temps += 20) cadrer(scene, boss, 20);
  const centre = scene.joueur.x - camera.followOffset.x;
  for (const x of [scene.joueur.x, boss.x]) {
    assert.ok(Math.abs(x - centre) * camera.zoom < scene.scale.width / 2);
  }
  for (; boss.mort.temps < jeu.NEKHAROS_MORT.reprise + 900; boss.mort.temps += 20) cadrer(scene, boss, 20);
  assert.equal(camera.zoom, 1);
  assert.equal(scene.inventaireArmes.alpha, 1);
});

test("la marche garde le pied d’appui au sol dans les deux sens et les deux phases", () => {
  // Compare l’appui dans le monde, indépendamment du rythme du jeu.
  for (const sens of [-1, 1]) for (const phase2 of [false, true]) {
    const { scene, boss } = combat(900 * sens, 40, phase2);
    boss.etat = "combat";
    boss.attente = 5000;
    for (let t = 20; t <= 160; t += 20) jeu.avancerCombatNekharos(scene, boss, 20, t);
    const pose = jeu.squeletteNekharos(boss);
    assert.ok(pose.arriere.y < pose.avant.y);
    const debut = jeu.pointNekharos(boss, pose.avant);
    jeu.avancerCombatNekharos(scene, boss, 40, 200);
    const fin = jeu.pointNekharos(boss, jeu.squeletteNekharos(boss).avant);
    assert.ok(Math.abs(debut.x - fin.x) < 0.001);
    assert.equal(debut.y, fin.y);
    scene.joueur.x = boss.x + 150 * sens;
    for (let i = 0; i < 10; i++) jeu.avancerCombatNekharos(scene, boss, 20, 220 + i * 20);
    assert.equal(boss.foulee, null);
  }
});

test("le tracé des tornades prédit les dégâts sans déplacer le vent", () => {
  // Vérifie la formation, le contact à la position annoncée puis la dissipation.
  const { scene, boss, joueur } = combat(0, 0, true);
  boss.sol = objetFactice();
  const vent = jeu.creerTornades(0, 80)[0];
  boss.tornades = [vent];
  placerTornade(vent);
  const annonce = {};
  placerTornade(vent, 280, annonce);
  assert.notEqual(vent.x, annonce.x);
  for (let t = 40; t <= 280; t += 40) {
    placerTornade(vent, 40, joueur);
    jeu.avancerTornades(scene, boss, 40, t);
    if (t === 40) {
      assert.deepEqual(coups, [12]);
      joueur.prochainDegat = 540;
    }
  }
  assert.equal(vent.x, annonce.x);
  assert.equal(vent.y, annonce.y);
  assert.deepEqual(coups, [12]);
  vent.temps = jeu.NEKHAROS_TORNADES.duree - 20;
  jeu.avancerTornades(scene, boss, 20, 7000);
  assert.equal(boss.tornades.length, 0);
});

test("la zone de frappe de Nekhâros exclut les bras et le vide sous ses pieds", () => {
  // Le pivot du sprite est 120 pixels plus bas que le centre du corps.
  const zoneTouchee = runInNewContext(lireScripts("armes/epee", "armes/choregraphie", "armes/double-hache", "armes/lame-chaos", "armes/langue-dragon", "armes/queue-dragon") + "zoneTouchee");
  const { boss } = combat(0, 0);
  boss.nekharos = boss.estBoss = true;
  Object.assign(boss.sprite, { x: 0, y: 120, scaleX: 2, scaleY: 2 });
  boss.getBounds = () => ({
    setTo(x, y, width, height) {
      // Enregistre le rectangle de collision de la lame.
      Object.assign(this, { x, y, width, height });
    },
  });
  const zone = zoneTouchee(boss);
  assert.ok(zone.x > -75 && zone.x + zone.width < 75);
  assert.ok(zone.x < -50 && zone.x + zone.width > 50);
  assert.ok(zone.y <= -120 && zone.y + zone.height <= 120);
});

test("au contact prolongé il piétine, recule puis lance un rocher des deux côtés", () => {
  // Le joueur qui poursuit le boss pendant le bond ne peut pas annuler son lancer.
  for (const sens of [-1, 1]) {
    const { scene, boss, joueur } = combat(150 * sens, 40);
    boss.etat = "combat";
    boss.attente = 900;
    for (let t = 20; t <= 4400; t += 20) {
      jeu.avancerCombatNekharos(scene, boss, 20, t);
      if (t === 1000) assert.equal(boss.attaque.type, "pietine");
      if (t === 2400) assert.equal(boss.attaque.type, "recul");
      if (t === 2900) assert.ok(boss.hauteurSaut > 65);
      if (sens < 0 && t >= 2400) joueur.x = boss.x + 150 * sens;
      if (t === 3400) {
        assert.equal(boss.attaque.type, "bloc");
        assert.equal(boss.hauteurSaut, 0);
        assert.equal(boss.x, -280 * sens);
      }
    }
    assert.equal(boss.blocs.length, 1);
  }
});

test("une sortie du contact remet le délai à zéro et la phase 2 interdit le recul", () => {
  // Interrompt la proximité avant le seuil puis attend plus longtemps après la mue.
  const { scene, boss, joueur } = combat(150, 40);
  boss.attente = 10000;
  for (let t = 20; t <= 6000; t += 20) {
    joueur.x = t === 2200 ? 300 : 150;
    if (t === 4000) boss.phase2 = true;
    jeu.avancerCombatNekharos(scene, boss, 20, t);
    assert.ok(!boss.attaque);
  }
});

test("le recul attend un écrasement si le délai expire en garde", () => {
  // Même lorsque le prochain coup prévu était une saisie, le pied passe avant le bond.
  const { scene, boss } = combat(150, 40);
  boss.proches = 1;
  boss.attente = 2600;
  for (let t = 20; t <= 3620; t += 20) {
    jeu.avancerCombatNekharos(scene, boss, 20, t);
    if (t === 2600 || t === 3580) assert.equal(boss.attaque.type, "pietine");
  }
  assert.equal(boss.attaque.type, "recul");
});

test("les quatre tornades suivent le colosse en restant à un quart de tour", () => {
  // Contrôle le centre et l’écart angulaire pendant que le boss poursuit le joueur.
  const { scene, boss } = combat(900, 0, true);
  boss.sol = objetFactice();
  boss.tornades = jeu.creerTornades(0, 80);
  for (let t = 50; t < jeu.NEKHAROS_TORNADES.duree; t += 50) {
    boss.x += 3;
    boss.y -= 1;
    jeu.avancerTornades(scene, boss, 50, t);
    const y = boss.y + 80;
    for (let i = 0; i < 4; i++) {
      const a = boss.tornades[i];
      const b = boss.tornades[(i + 1) % 4];
      assert.ok(Math.abs(b.x - boss.x + (a.y - y) / 0.7) < 0.001);
      assert.ok(Math.abs((b.y - y) / 0.7 - (a.x - boss.x)) < 0.001);
    }
  }
});

test("l’écrasement frappe sous la semelle et épargne le joueur derrière le colosse", () => {
  // Passe derrière le boss après le verrouillage du pied.
  for (const x of [100, 218, 219, -90]) {
    const { scene, boss, joueur } = combat(150, 120);
    lancerAttaqueNekharos(boss, "pietine");
    jeu.avancerCombatNekharos(scene, boss, 20, 20);
    assert.equal(boss.attaque.pied.x, 100);
    assert.equal(boss.attaque.pied.y, 120);
    joueur.x = x;
    for (let t = 40; t <= 700; t += 20) jeu.avancerCombatNekharos(scene, boss, 20, t);
    assert.deepEqual(coups, x === 100 || x === 218 ? [18] : []);
  }
});

test("chaque main fixe son couloir dès la première image du lancer", () => {
  // Traverse devant le boss alors qu’il commence tout juste à armer le bras.
  for (const compte of [0, 1]) {
    const { scene, boss, joueur } = combat(410, 90);
    lancerAttaqueNekharos(boss, "bande");
    const attaque = boss.attaque;
    attaque.compte = compte;
    jeu.avancerCombatNekharos(scene, boss, 16, 16);
    const angle = attaque.angle;
    joueur.x = -400;
    joueur.y = -200;
    for (let t = 32; t <= jeu.NEKHAROS_BANDE.armer; t += 16) {
      jeu.avancerCombatNekharos(scene, boss, 16, t);
      assert.equal(attaque.angle, angle);
      assert.equal(boss.sens, 1);
    }
    assert.deepEqual(attaque.depart, attaque.origine);
  }
});

test("les cinq faisceaux partent de la gemme et disparaissent entre les tirs", () => {
  // Relève la première ligne tracée par le laser pendant chaque image de décharge.
  const { scene, boss } = combat(350, 0, true);
  const r = jeu.NEKHAROS_RAYON;
  const cycle = r.charge + r.tir + 80;
  lancerAttaqueNekharos(boss, "rayons");
  let origine;
  boss.effets.lineBetween = (x, y) => { origine ??= { x, y }; };
  for (let t = 10; t <= cycle * r.tirs; t += 10) {
    origine = null;
    jeu.avancerCombatNekharos(scene, boss, 10, t);
    const phase = t % cycle;
    if (phase >= r.charge && phase < r.charge + r.tir) {
      const gemme = jeu.gemmeNekharos(boss);
      assert.equal(origine.x, gemme.x);
      assert.equal(origine.y, gemme.y);
    } else assert.equal(origine, null);
  }
  assert.equal(coups.length, 5);
  assert.equal(boss.attaque, null);
});

test("la lame reste enfoncée dans la gemme pendant le sursaut du colosse", () => {
  // Reconstitue le point de contact à partir de la longueur encore visible et du pivot.
  for (const sens of [-1, 1]) {
    const { scene, boss } = combat(400 * sens, 0, true);
    boss.sens = sens;
    boss.geste = "genoux";
    boss.jitterY = 0;
    const m = jeu.NEKHAROS_MORT;
    const mort = boss.mort = { temps: m.lancer + m.vol };
    const lame = boss.epeeVolante = {
      width: 58, height: 19, displayOriginX: 13.5, scaleX: 2,
      setCrop(x, y, largeur) {
        // Relève la partie extérieure.
        this.largeur = largeur;
      },
      setPosition(x, y) {
        // Relève la poignée.
        Object.assign(this, { x, y });
        return this;
      },
      setRotation(angle) {
        // Relève l’inclinaison de la lame.
        this.angle = angle;
      },
    };
    boss.sol = objetFactice();
    boss.sol.fillTriangle = Object;
    for (; mort.temps < m.explosion; mort.temps += 20) {
      const gemme = jeu.gemmeNekharos(boss);
      jeu.lancerEpeeDansGemme(scene, boss, mort, gemme, 20);
      const longueur = (lame.largeur - lame.displayOriginX) * lame.scaleX;
      if (mort.temps > m.lancer + m.vol + 125 && mort.temps < m.pied) assert.equal(longueur, 67);
      if (mort.temps > m.pied + m.poussee) assert.equal(longueur, 25);
      if (mort.temps >= m.pied) {
        const saut = jeu.sautFinalNekharos(scene.joueur, mort, -sens);
        assert.equal(saut.tend, 1);
        assert.ok(Math.abs(scene.joueur.x + saut.x - m.porteePied * sens - mort.pommeau.x) < 0.001);
        assert.ok(Math.abs(scene.joueur.y + saut.y + 12 - mort.pommeau.y) < 0.001);
      }
      assert.ok(Math.abs(lame.x + longueur * Math.cos(lame.angle) - gemme.x - boss.jitterX) < 0.001);
      assert.ok(Math.abs(lame.y + longueur * Math.sin(lame.angle) - gemme.y) < 0.001);
    }
  }
});

test("Nekhâros passe à 246 pixels par seconde uniquement pendant les tornades", () => {
  // Compare trois pas de même durée sur une poursuite horizontale.
  const { scene, boss } = combat(900, 40, true);
  boss.attente = 5000;
  jeu.avancerCombatNekharos(scene, boss, 40, 40);
  const pas = boss.x;
  boss.tornades = jeu.creerTornades(boss.x, 80);
  jeu.avancerCombatNekharos(scene, boss, 40, 80);
  assert.ok(Math.abs(boss.x - (pas + 246 * 0.04)) < 0.001);
  boss.tornades.length = 0;
  jeu.avancerCombatNekharos(scene, boss, 40, 120);
  assert.ok(Math.abs(boss.x - (2 * pas + 246 * 0.04)) < 0.001);
});

test("un dash de base compense la distance gagnée par Nekhâros pendant toute la tempête", () => {
  // Deux fuites identiques en ligne droite, avec ou sans les 120 pixels du dash.
  for (const dash of [false, true]) {
    const { scene, boss, joueur } = combat(410, 40, true);
    boss.tornades = jeu.creerTornades(0, 80);
    for (let t = 0; t < jeu.NEKHAROS_TORNADES.duree; t += 20) {
      joueur.x += dash && t >= 1000 && t < 1120 ? 20 : 240 * 0.02;
      jeu.avancerCombatNekharos(scene, boss, 20, t);
    }
    const distance = joueur.x - boss.x;
    if (dash) assert.ok(distance > 460);
    else assert.ok(distance < 380);
  }
});

test("une tornade inflige ses dégâts même pendant un dash", () => {
  // Place le joueur en plein dash au centre du vent à la prochaine image.
  const { scene, boss, joueur } = combat(0, 0, true);
  boss.sol = objetFactice();
  const vent = jeu.creerTornades(0, 80)[0];
  boss.tornades = [vent];
  joueur.enDash = true;
  placerTornade(vent, 20, joueur);
  jeu.avancerTornades(scene, boss, 20, 20);
  assert.deepEqual(coups, [12]);
});

test("une tornade passe derrière puis devant le sprite selon sa base", () => {
  // Vérifie que le même vent est dessiné sur une seule couche à chaque instant.
  const { boss } = combat(0, 0, true);
  const vent = jeu.creerTornades(0, 80)[0];
  const couches = new Set();
  boss.ventsArriere.fillRect = () => couches.add("fond");
  boss.effets.fillRect = () => couches.add("avant");
  vent.y = 79;
  jeu.dessinerTornade(boss, vent, 1, 500);
  assert.deepEqual([...couches], ["fond"]);
  couches.clear();
  vent.y = 81;
  jeu.dessinerTornade(boss, vent, 1, 520);
  assert.deepEqual([...couches], ["avant"]);
});

test("le dernier éclat du laser touche encore le torse, puis le faisceau éteint ne blesse plus", () => {
  // Entre dans le faisceau après les premiers 70 % du tir, au niveau de la visée haute.
  const { scene, boss, joueur } = combat(350, 200, true);
  const r = jeu.NEKHAROS_RAYON;
  lancerAttaqueNekharos(boss, "rayons");
  boss.geste = "rayon";
  const attaque = boss.attaque;
  attaque.angle = 0;
  attaque.temps = r.charge + 140;
  joueur.y = jeu.gemmeNekharos(boss).y + 28;
  jeu.avancerRayonsNekharos(scene, boss, attaque, 10, 670);
  assert.deepEqual(coups, [10]);
  attaque.touche = false;
  attaque.temps = r.charge + r.tir;
  joueur.y -= 28;
  jeu.avancerRayonsNekharos(scene, boss, attaque, 10, 700);
  assert.deepEqual(coups, [10]);
});

test("la bande accélérée ne parcourt que le temps écoulé depuis son départ", () => {
  // Franchit le moment du lancer avec plusieurs cadences et compare la pointe après 150 ms.
  for (const pas of [10, 25, 50]) {
    const { scene, boss } = combat(510, 0);
    lancerAttaqueNekharos(boss, "bande");
    const attaque = boss.attaque;
    const fin = jeu.NEKHAROS_BANDE.armer + 150;
    while (attaque.temps < fin) {
      const delta = Math.min(pas, fin - attaque.temps);
      jeu.avancerCombatNekharos(scene, boss, delta, attaque.temps + delta);
    }
    assert.ok(Math.abs(attaque.longueur - 219) < 0.001);
    assert.ok(!attaque.prise);
  }
});

test("les deux costumes de Nekhâros ont les mêmes membres et des pixels de couleur connue", () => {
  // Vérifie chaque ligne avant son dessin sur la toile du jeu.
  const [lin, peau] = jeu.NEKHAROS_COSTUMES;
  assert.deepEqual(Object.keys(lin), Object.keys(peau));
  for (const costume of [lin, peau]) {
    for (const { lignes } of Object.values(costume)) {
      for (const ligne of lignes) {
        assert.equal(ligne.length, lignes[0].length);
        for (const pixel of ligne) {
          if (pixel !== ".") assert.match(jeu.NEKHAROS_COULEURS[pixel], /^#[0-9a-f]{6}$/);
        }
      }
    }
  }
});

test("chaque main nue a son propre contour et ne contient plus de lin", () => {
  // Compare les silhouettes sans tenir compte des couleurs.
  const bandees = jeu.doigtsBandesNekharos();
  const nues = jeu.doigtsNusNekharos();
  for (const vue of Object.keys(bandees)) {
    const avant = bandees[vue].join("\n");
    const apres = nues[vue].join("\n");
    assert.doesNotMatch(apres, /[maw]/, vue);
    assert.notEqual(apres.replace(/[^ \n]/g, "#"), avant.replace(/[^ \n]/g, "#"), vue);
  }
});

test("les doigts restent à l’endroit dans toutes les directions, y compris en revers", () => {
  // Contrôle la vue utilisée et le côté du bracelet sur les deux bras, tous les degrés.
  for (const sens of [-1, 1]) {
    const coude = { x: 150, y: 120 };
    for (let i = 0; i < 360; i++) {
      const angle = i * Math.PI / 180;
      const main = { x: 150 + Math.sin(angle) * 30, y: 120 - Math.cos(angle) * 30 };
      jeu.orienterMainNekharos(main, coude, sens, {});
      assert.ok(Math.abs(main.rotation) < Math.PI / 3);
      if (main.vue === "direct") assert.equal(main.direction, Math.sign(main.x - coude.x));
      else assert.equal(main.direction, sens);
      if (i === 0) assert.equal(main.vue, "haute");
      if (i === 180) assert.equal(main.vue, "garde");
    }
  }
});

test("à la sortie du tombeau, les deux mains ouvertes pointent vers le sol pendant le saut", () => {
  // Vérifie chaque image entre la poussée et la réception, quelle que soit la hauteur du coude.
  const { boss } = combat(400, 0);
  boss.geste = "enjambe";
  const e = jeu.NEKHAROS_ENTREE;
  for (let t = e.enjambe; t < e.atterrit - 55; t += 10) {
    boss.etatTemps = t;
    const pose = jeu.squeletteNekharos(boss);
    for (const sens of [-1, 1]) {
      const main = sens < 0 ? pose.gauche : pose.droite;
      const coude = jeu.coudeNekharos(jeu.epauleNekharos(pose, sens), main, sens, pose);
      jeu.orienterMainNekharos(main, coude, sens, pose);
      assert.equal(main.vue, "ouverte");
      assert.equal(main.direction, sens);
      assert.ok(Math.abs(main.rotation) <= 0.45);
    }
  }
});

test("les avant-bras ne se retournent pas pendant les gestes rapides", () => {
  // Un poignet qui traverse son coude fait pivoter la main de 180 degrés en une image.
  const gestes = [
    ["recul", 980], ["bande", jeu.NEKHAROS_BANDE.armer], ["bande2", jeu.NEKHAROS_BANDE.armer], ["poing", 1380],
    ["lance", 1150], ["mue", 2700], ["tornades", 1250], ["pietine", 1000],
  ];
  for (const [geste, fin] of gestes) {
    for (const souffle of [0, 550, 1320]) {
      const { boss } = combat(400, 0, geste === "tornades");
      boss.geste = geste;
      const type = ["poing", "bande2"].includes(geste) ? "bande" : geste;
      boss.attaque = { type, compte: geste === "bande2" ? 1 : 0 };
      const precedent = {};
      for (let t = 0; t < fin; t += 10) {
        boss.age = t + souffle;
        boss.etatTemps = t;
        boss.attaque.temps = geste === "poing" ? 600 : t;
        if (geste === "poing") boss.attaque.prise = { temps: t };
        const pose = jeu.squeletteNekharos(boss);
        for (const sens of [-1, 1]) {
          const main = sens < 0 ? pose.gauche : pose.droite;
          const coude = jeu.coudeNekharos(jeu.epauleNekharos(pose, sens), main, sens, pose);
          const dx = main.x - coude.x;
          const dy = main.y - coude.y;
          const angle = Math.atan2(dy, dx);
          assert.ok(Math.hypot(dx, dy) > 8, geste + " à " + t);
          if (t > 0) assert.ok(Math.cos(angle - precedent[sens]) > 0.6, geste + " à " + t);
          precedent[sens] = angle;
        }
      }
    }
  }
});

test("les mains de Nekhâros restent sur la corniche pendant la poussée", () => {
  // Contrôle chaque prise dans le monde même lorsque le corps monte derrière la pierre.
  const { scene, boss } = combat(-250, 0);
  boss.tombeauY = 30;
  boss.tombeauX = 0;
  const e = jeu.NEKHAROS_ENTREE;
  for (let t = e.mains[0]; t <= e.enjambe - 160; t += 10) {
    boss.etatTemps = t;
    jeu.avancerSortieMomie(scene, boss, 10, t);
    const pose = jeu.squeletteNekharos(boss);
    for (const main of [pose.droite, pose.gauche]) {
      if (main === pose.gauche && t < e.mains[1]) continue;
      assert.equal(main.devant, true);
      const point = jeu.pointNekharos(boss, main);
      assert.equal(point.x, main === pose.droite ? -114 : 86);
      assert.ok(Math.abs(point.y - (boss.tombeauY - 86)) <= 1);
    }
  }
});

test("Nekhâros serre chaque main à son impact et desserre les doigts avant le saut", () => {
  // Contrôle la succession des appuis et le passage aux mains ouvertes du saut.
  const { scene, boss } = combat(-250, 0);
  boss.tombeauY = 30;
  boss.tombeauX = 0;
  const e = jeu.NEKHAROS_ENTREE;
  for (const [instant, cote] of [[e.mains[0], "droite"], [e.mains[1], "gauche"]]) {
    for (const [temps, serrage] of [[instant - 80, 0], [instant + 110, 1], [e.enjambe - 70, 0]]) {
      boss.etatTemps = temps;
      jeu.avancerSortieMomie(scene, boss, 10, temps);
      const main = jeu.squeletteNekharos(boss)[cote];
      assert.equal(main.serrage, serrage);
      if (temps === e.enjambe - 70) assert.equal(main.ombre, 0);
    }
  }
  boss.etatTemps = e.enjambe - 140;
  jeu.avancerSortieMomie(scene, boss, 10, boss.etatTemps);
  const pose = jeu.squeletteNekharos(boss);
  assert.ok(pose.droite.decolle > 0);
  assert.equal(pose.gauche.decolle, 0);
});

test("la prise du rebord enchaîne directement sur une montée continue jusqu’au sommet", () => {
  // Mesure la hauteur à chaque image après la deuxième prise.
  const { scene, boss } = combat(-250, 0);
  boss.tombeauY = 30;
  boss.tombeauX = 0;
  const e = jeu.NEKHAROS_ENTREE;
  let hauteur = -Infinity;
  for (let t = e.mains[1]; t <= e.pas; t += 20) {
    jeu.avancerSortieMomie(scene, boss, 20, t);
    assert.ok(boss.hauteurSaut > hauteur);
    hauteur = boss.hauteurSaut;
  }
});

test("le héros termine ses pas à distance constante du colosse avant le lancer", () => {
  // Compare une victoire au contact et à distance des deux côtés.
  for (const x of [-700, -110, 110, 700]) {
    const { boss, joueur } = combat(x, -125, true);
    boss.sens = Math.sign(x);
    boss.mort = { temps: 0, herosX: joueur.x, herosY: joueur.y };
    jeu.placerHerosFinalNekharos(joueur, boss);
    assert.equal(joueur.x, x);
    boss.mort.temps = jeu.NEKHAROS_MORT.placement;
    jeu.placerHerosFinalNekharos(joueur, boss);
    assert.equal(joueur.x, boss.sens * 400);
    assert.equal(joueur.y, 52);
    assert.equal(boss.mort.imagePas, 6);
  }
});

test("les rochers proches touchent terre plus tôt et conservent le temps annoncé", () => {
  // Mesure les quatre impacts en déplaçant le joueur entre deux visées de la même salve.
  const { scene, boss, joueur } = combat(150, 80);
  const impacts = [];
  lancerAttaqueNekharos(boss, "bloc");
  for (let t = 10; t <= 5200; t += 10) {
    if (boss.attaque) {
      joueur.x = [150, 300, 450, 600][boss.attaque.compte];
      jeu.avancerCombatNekharos(scene, boss, 10, t);
    }
    const avant = boss.blocs.length;
    jeu.avancerBlocsLances(scene, boss, 10, t);
    if (boss.blocs.length < avant) impacts.push(t - 1000 - 1150 * impacts.length);
  }
  assert.deepEqual(impacts, [220, 300, 380, 460]);
});

test("la visée fixe le temps de vol du rocher au contact et au-delà de 600 pixels", () => {
  // Le joueur peut encore quitter la cible sans que le temps de vol change.
  for (const [distance, vol] of [[0, 140], [75, 180], [900, 460]]) {
    const { scene, boss, joueur } = combat(distance, 80);
    lancerAttaqueNekharos(boss, "bloc");
    for (let t = 10; t <= 1000; t += 10) {
      if (t === 760) joueur.x = 400;
      jeu.avancerCombatNekharos(scene, boss, 10, t);
    }
    assert.equal(boss.blocs[0].vol, vol);
    assert.equal(boss.blocs[0].cible.x, distance);
  }
});

test("le héros se groupe en salto arrière puis se redresse à la réception", () => {
  // Contrôle la trajectoire dans les deux sens, y compris au changement de repère de la caméra.
  const m = jeu.NEKHAROS_MORT;
  for (const sens of [-1, 1]) {
    const joueur = { x: -400 * sens, y: 52 };
    const mort = { pommeau: { x: -95 * sens, y: -30 }, temps: m.saut + 0.75 * (m.pied - m.saut) };
    const approche = jeu.sautFinalNekharos(joueur, mort, sens);
    assert.equal(approche.tend, 0);
    assert.equal(approche.plie, 1);
    mort.temps = m.explosion;
    const avant = jeu.sautFinalNekharos(joueur, mort, sens);
    let x = joueur.x + avant.x;
    let y = joueur.y + avant.y;
    joueur.x = mort.pommeau.x - sens * (m.porteePied + m.recul);
    const milieu = (m.explosion + m.reception) / 2;
    let rotation = 0;
    let vitesseMilieu = 0;
    let vitesseElan = 0;
    for (; mort.temps <= m.reception; mort.temps += 20) {
      const pose = jeu.sautFinalNekharos(joueur, mort, sens);
      assert.ok((joueur.x + pose.x - x) * sens <= 0);
      assert.ok((pose.rotation - rotation) * sens <= 0);
      if (mort.temps === m.explosion + 240) vitesseElan = Math.abs(pose.rotation - rotation);
      if (mort.temps === milieu) {
        vitesseMilieu = Math.abs(pose.rotation - rotation);
        assert.ok(vitesseMilieu < vitesseElan / 2);
        assert.ok(pose.y < avant.y - 90);
        assert.equal(pose.groupe, 1);
        assert.ok(Math.abs(pose.rotation + sens * Math.PI) < 0.25);
      }
      rotation = pose.rotation;
      x = joueur.x + pose.x;
      y = joueur.y + pose.y;
    }
    assert.equal(x, joueur.x);
    assert.equal(y, joueur.y);
    assert.equal(rotation, -sens * 2 * Math.PI);
  }
});

test("Nekhâros court entre les tornades et reprend sa marche quand le vent tombe", () => {
  // Compare une même foulée en poursuite ordinaire et sous le vent.
  const { scene, boss } = combat(900, 40, true);
  boss.etat = "combat";
  const sons = [];
  scene.sonCombat = nom => sons.push(nom);
  boss.attente = 5000;
  boss.tornades = jeu.creerTornades(boss.x, 80);
  // Compare les hauteurs au milieu du deuxième pas, quelle que soit la vitesse de poursuite.
  for (let t = 20; boss.foulee?.distance < 1.5 * jeu.NEKHAROS_COURSE.pas || !boss.foulee; t += 20) {
    assert.ok(t < 2000);
    jeu.avancerCombatNekharos(scene, boss, 20, t);
  }
  assert.deepEqual(sons, ["nekhPas"]);

  const course = jeu.squeletteNekharos(boss);
  boss.foulee.tempete = 0;
  const marche = jeu.squeletteNekharos(boss);
  assert.ok(course.angle > marche.angle);
  assert.ok(course.avant.y < marche.avant.y);
  for (const sens of [-1, 1]) {
    const cycle = sens < 0 ? 2 : 3;
    const libre = sens < 0 ? "arriere" : "avant";
    const appui = sens < 0 ? "avant" : "arriere";
    const sol = { arriere: 249 + jeu.NEKHAROS_COURSE.profondeur, avant: 249 - jeu.NEKHAROS_COURSE.profondeur };
    boss.foulee = { distance: (cycle + 0.4) * jeu.NEKHAROS_COURSE.pas, poids: 1, x: 1, y: 0, tempete: 1 };
    const pousse = jeu.squeletteNekharos(boss);
    assert.equal(pousse[appui].y, sol[appui]);
    assert.ok(pousse[libre].y < sol[libre] - 18);
    boss.foulee.distance = (cycle + 0.82) * jeu.NEKHAROS_COURSE.pas;
    const vol = jeu.squeletteNekharos(boss);
    assert.ok(vol[libre].y < sol[libre] && vol[appui].y < sol[appui]);
    assert.ok(vol.bassin.y < pousse.bassin.y);
    boss.foulee.distance = (cycle + 1) * jeu.NEKHAROS_COURSE.pas;
    assert.equal(jeu.squeletteNekharos(boss)[libre].y, sol[libre]);
  }
});

test("les plis des bandelettes se posent puis restent immobiles", () => {
  // Vérifie chaque portion du tissu après la chute.
  const bande = { origine: { x: 25, y: 10 }, temps: 1800, duree: 350, phase: 2,
    longueur: 150, sens: 1, souffle: 150, sol: 340 };
  for (let i = 0; i <= 36; i++) {
    const fin = jeu.pointLinNekharos(bande, i / 36);
    assert.ok(fin.y <= bande.sol && fin.y >= bande.sol - 18);
    assert.deepEqual(fin, jeu.pointLinNekharos({ ...bande, temps: 2600 }, i / 36));
  }
});

test("les deux bras gardent leur longueur pendant l’appel et la course dans les tornades", () => {
  // Contrôle les deux segments à chaque appui, y compris au démarrage et au freinage.
  const { boss } = combat(900, 40, true);
  boss.etat = "combat";
  for (let i = -125; i < 250; i++) {
    if (i <= 0) {
      boss.attaque = { type: "tornades", temps: (125 + i) * 10 };
    } else {
      boss.attaque = null;
      const poids = Math.min(1, i / 40, (250 - i) / 40);
      boss.foulee = { distance: i, x: 1, y: 0, poids, tempete: poids };
    }
    const pose = jeu.squeletteNekharos(boss);
    for (const sens of [-1, 1]) {
      const main = sens < 0 ? pose.gauche : pose.droite;
      const epaule = jeu.epauleNekharos(pose, sens);
      const coude = jeu.coudeNekharos(epaule, main, sens, pose);
      const bras = Math.hypot(epaule.x - coude.x, epaule.y - coude.y);
      const avantBras = Math.hypot(coude.x - main.x, coude.y - main.y);
      assert.ok(Math.abs(bras - Math.hypot(28, 10)) < 0.001);
      assert.ok(Math.abs(avantBras - Math.hypot(31, 11)) < 0.001);
    }
  }
});

test("le cri anime la mâchoire puis relâche le visage sans décoller les pieds", () => {
  // Compare l’inspiration, la voix et la récupération des deux costumes.
  for (const phase2 of [false, true]) {
    const { boss } = combat(400, 0, phase2);
    boss.etat = phase2 ? "enrage" : "arrivee";
    boss.geste = phase2 ? "cri2" : "cri";
    const debut = phase2 ? 2700 : jeu.NEKHAROS_ENTREE.cri;
    for (const t of [0, 420, 1200]) {
      boss.age = boss.etatTemps = debut + t;
      const pose = jeu.squeletteNekharos(boss);
      assert.equal(pose.avant.y, 249);
      assert.equal(pose.arriere.y, 249);
      if (t === 420) assert.ok(pose.machoire > 0.7);
      if (!t || (phase2 && t === 1200)) assert.equal(pose.machoire, 0);
    }
  }
});

test("le recul des épaules garde la gemme sur l’origine du rayon", () => {
  // La torsion du buste ne doit pas décaler la ligne annoncée au joueur.
  const { boss } = combat(400, 0, true);
  boss.geste = "rayon";
  boss.attaque = { type: "rayons", temps: 0 };
  const origine = jeu.gemmeNekharos(boss);
  for (let t = 0; t < 780; t += 10) {
    boss.attaque.temps = t;
    const gemme = jeu.gemmeNekharos(boss);
    assert.ok(Math.hypot(gemme.x - origine.x, gemme.y - origine.y) < 0.001);
  }
});

test("en diagonale, le pied posé reste fixe même quand le joueur change de direction", () => {
  // Compare les coordonnées au sol pendant plusieurs pas, du premier départ à la poursuite.
  for (const sens of [-1, 1]) {
    const { scene, boss } = combat(1300 * sens, 650);
    boss.etat = "combat";
    boss.attente = 5000;
    let appui;
    for (let t = 10; t <= 1250; t += 10) {
      scene.joueur.y = 650 + Math.sin(t / 140) * 150;
      jeu.avancerCombatNekharos(scene, boss, 10, t);
      const pose = jeu.squeletteNekharos(boss);
      const indice = Math.floor(boss.foulee.distance / jeu.NEKHAROS_COURSE.pas);
      const pied = jeu.pointNekharos(boss, indice % 2 ? pose.arriere : pose.avant);
      if (appui?.indice === indice) assert.ok(Math.hypot(pied.x - appui.x, pied.y - appui.y) < 0.001);
      appui = { indice, ...pied };
    }
  }
});

test("les pieds se dépassent en alternance sans changer de côté en profondeur", () => {
  // Relève la position des deux chevilles au moment où le pied libre se pose.
  for (const sens of [-1, 1]) for (const phase2 of [false, true]) {
    const { scene, boss } = combat(1400 * sens, 40, phase2);
    boss.etat = "combat";
    boss.attente = 5000;
    let appuis = 0;
    for (let t = 10; t <= 4200; t += 10) {
      jeu.avancerCombatNekharos(scene, boss, 10, t);
      const indice = Math.floor(boss.foulee.distance / jeu.NEKHAROS_COURSE.pas);
      if (indice === appuis) continue;
      appuis = indice;
      const { avant, arriere } = jeu.squeletteNekharos(boss);
      const avance = indice % 2 ? arriere.x - avant.x : avant.x - arriere.x;
      assert.ok(avance > 0 && avance <= 57.01, "longueur du pas à " + t + " ms");
      // Après le départ depuis la garde, un pas du pied arrière vaut un pas du pied avant.
      if (indice > 1) assert.ok(Math.abs(avance * 2 - 114) < 0.01);
      assert.ok(arriere.y > avant.y + 5);
    }
    assert.ok(appuis >= 6);
  }
});

test("les deux jambes suivent le même mouvement à un pas d’intervalle", () => {
  // Compare les articulations par rapport à la hanche sur tout le cycle, en dehors du départ.
  const { boss } = combat(1400, 40);
  boss.etat = "combat";
  boss.court = true;
  for (let i = 0; i < 50; i++) {
    const jambes = [];
    for (const sens of [-1, 1]) {
      const cycle = (sens < 0 ? 2 : 3) + i / 50;
      boss.foulee = { distance: cycle * jeu.NEKHAROS_COURSE.pas, poids: 1, x: 1, y: 0 };
      const pose = jeu.squeletteNekharos(boss);
      jambes.push(jeu.articulerJambeNekharos(pose, sens));
    }
    const [a, b] = jambes;
    for (const point of ["genou", "pied"]) {
      for (const axe of ["x", "y"]) {
        const ecart = (a[point][axe] - a.hanche[axe]) - (b[point][axe] - b.hanche[axe]);
        assert.ok(Math.abs(ecart) < 0.001);
      }
    }
  }
});

test("le genou reste fléchi et avance sans à-coup à la pose du talon", () => {
  // Suit le dernier quart du pas et le début du suivant sur les deux jambes.
  const { boss } = combat(1400, 40);
  boss.etat = "combat";
  boss.court = true;
  for (const sens of [-1, 1]) {
    let precedent;
    for (let i = -50; i <= 30; i++) {
      const cycle = (sens < 0 ? 3 : 4) + i / 200;
      boss.foulee = { distance: cycle * jeu.NEKHAROS_COURSE.pas, poids: 1, x: 1, y: 0 };
      const pose = jeu.squeletteNekharos(boss);
      const { hanche, genou, pied } = jeu.articulerJambeNekharos(pose, sens);
      assert.ok(genou.x > (hanche.x + pied.x) / 2 + 3);
      if (precedent) assert.ok(Math.hypot(genou.x - precedent.x, genou.y - precedent.y) < 0.6);
      precedent = genou;
    }
  }
});

test("les deux coups secouent le tombeau et délogent du sable avant l’ouverture", () => {
  // Franchit les impacts sans tomber pile sur leur instant, à deux fréquences différentes.
  const e = jeu.NEKHAROS_ENTREE;
  for (const delta of [16, 47]) {
    const { scene, boss } = combat(0, 0);
    const sons = [];
    scene.sonCombat = (nom, vitesse) => sons.push([nom, vitesse]);
    boss.tombeauX = 120;
    boss.tombeauY = 250;
    const amplitudes = [0, 0];
    boss.tombeauFond = { setPosition(x, y) { this.x = x; this.y = y; } };
    for (let t = e.sorti; t < e.pied; t += delta) {
      jeu.secouerTombeau(scene, boss, t, delta);
      const rang = t < e.coups[1] ? 0 : 1;
      if (sons.length) amplitudes[rang] = Math.max(amplitudes[rang], boss.tombeauY - boss.tombeauFond.y);
    }
    assert.deepEqual(sons, [["nekhHeurt", 1], ["nekhHeurt", 0.87]]);
    assert.ok(amplitudes[1] > amplitudes[0] && amplitudes[0] > 0);
    assert.ok(boss.grains.length > 0 && boss.grains.every(grain => grain.y < grain.sol));
    assert.equal(boss.tombeauFond.y, boss.tombeauY);
    assert.equal(boss.tombeauFond.x, boss.tombeauX);
  }
});
