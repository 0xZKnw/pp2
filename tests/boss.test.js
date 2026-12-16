const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");

const sourceBoss = readFileSync("js/boss.js", "utf8");
const boss = runInNewContext(sourceBoss +
  "\n({ poseBoss, joueurDansCercle, dureesAttaqueBoss, delaiReposBoss, extensionPoingBoss, ecarterJoueurDuBoss, BOSS_LARGEUR, BOSS_HAUTEUR })");

test("la phase 2 se déclenche à la moitié de la vie du boss", () => {
  // Isole le changement de phase des effets de son et de caméra.
  const toucher = runInNewContext(sourceBoss + `
    eclatImpactBoss = Object;
    demarrerEnrageBoss = (scene, cible) => {
      // Note l'entrée en phase 2 sans lancer l'animation.
      cible.phase2 = true;
    };
    encaisserCoupBoss`);
  for (const pvMax of [1200, 2100]) {
    const cible = { pvMax, pv: pvMax / 2 + 1, phase2: false };
    toucher({}, cible, 1);
    assert.equal(cible.phase2, false);
    cible.pv--;
    toucher({}, cible, 1);
    assert.equal(cible.phase2, true);
  }
});

test("la phase 2 raccourcit les attaques et le temps de repos", () => {
  // Compare la cadence normale et celle du boss enragé.
  const normale = boss.dureesAttaqueBoss({ phase2: false }, "punch");
  const phase2 = boss.dureesAttaqueBoss({ phase2: true }, "punch");
  assert.deepEqual({ ...normale }, { annonce: 650, actif: 220, retour: 220 });
  assert.ok(phase2.annonce < normale.annonce);
  assert.ok(phase2.actif < normale.actif);
  assert.ok(phase2.retour < normale.retour);
  assert.equal(boss.delaiReposBoss({ phase2: false }), 650);
  assert.equal(boss.delaiReposBoss({ phase2: true }), 280);
});

test("le bras du poing sort, reste tendu puis revient", () => {
  // Vérifie les trois moments de l’animation du coup de poing.
  assert.equal(boss.extensionPoingBoss(0), 0);
  assert.equal(boss.extensionPoingBoss(0.25), 1);
  assert.equal(boss.extensionPoingBoss(0.5), 1);
  assert.equal(boss.extensionPoingBoss(1), 0);
});

test("le boss repousse le joueur sur le côté, jamais au-dessus ou en dessous", () => {
  // Place le joueur dans le corps du boss puis vérifie qu’il ressort horizontalement.
  const scene = { joueur: { x: 10, y: 20, displayWidth: 64, displayHeight: 96 } };
  const colosse = { x: 0, y: 0, displayWidth: boss.BOSS_LARGEUR, displayHeight: boss.BOSS_HAUTEUR, dernierCote: 1 };
  boss.ecarterJoueurDuBoss(scene, colosse);
  assert.equal(scene.joueur.x, (boss.BOSS_LARGEUR + 64) / 2 + 2);
  assert.equal(scene.joueur.y, 20);
  assert.equal(boss.BOSS_LARGEUR, 192);
  assert.equal(boss.BOSS_HAUTEUR, 238);
});

// Le test mesure les dégâts sans créer les nuages de vapeur de Phaser.
const avancer = runInNewContext(sourceBoss + "\nsouffleBoss = Object; mettreAJourAttaqueBoss", {
  infligerDegatsJoueur(joueur, degats) {
    // Isole le calcul du boss des effets de caméra et d’invulnérabilité du joueur.
    joueur.pv -= degats;
  },
});

test("le poing frappe une fois à pleine extension, sans rattraper une esquive", () => {
  // Essaie toutes les coupures de la première image jusqu’au retour du bras, dans les deux phases.
  for (const phase2 of [false, true]) {
    const durees = boss.dureesAttaqueBoss({ phase2 }, "punch");
    const impact = durees.annonce + durees.actif / 4;
    for (let instant = 1; instant <= durees.annonce + durees.actif; instant++) {
      for (const x of [86, 87]) {
        const scene = { joueur: { x, y: 0, pv: 100, prochainDegat: 0 } };
        const attaque = { type: "punch", phase: "annonce", temps: 0, directionX: 1, directionY: 0, x: 0, y: 0, rayon: 86 };
        const colosse = { etat: "attaque", attaque, phase2 };
        assert.equal(avancer(scene, colosse, instant, instant), instant >= impact && x === 86);
        if (instant < impact) assert.equal(avancer(scene, colosse, impact - instant, impact), x === 86);
        scene.joueur.x = 0;
        avancer(scene, colosse, 500, instant + 500);
        assert.equal(scene.joueur.pv, x === 86 ? 78 : 100);
        assert.equal(colosse.etat, "repos");
      }
    }
  }
});

test("le poing et le saut épargnent le joueur dès que son centre sort du cercle", () => {
  // Vérifie les deux rayons sur les quatre axes et dans les diagonales.
  for (const rayon of [86, 122]) {
    for (let i = 0; i < 360; i++) {
      const angle = i * Math.PI / 180;
      for (const ecart of [-1, 1]) {
        const joueur = { x: 80 + Math.cos(angle) * (rayon + ecart), y: -3 + Math.sin(angle) * (rayon + ecart) };
        assert.equal(boss.joueurDansCercle(joueur, 80, -3, rayon), ecart < 0);
      }
    }
  }
});

test("les trois attaques parcourent leurs huit poses par phase aux deux vitesses", () => {
  // Parcourt chaque milliseconde des annonces, impacts et retours du colosse.
  for (const phase2 of [false, true]) {
    const images = new Set();
    for (const type of ["punch", "vapeur", "saut"]) {
      const durees = boss.dureesAttaqueBoss({ phase2 }, type);
      for (const phase of ["annonce", "actif", "retour"]) {
        for (let temps = 0; temps < durees[phase]; temps++) {
          images.add(boss.poseBoss({ phase2, attaque: { type, phase, temps } }));
        }
      }
    }
    assert.equal(images.size, 72);
    assert.equal(Math.min(...images), 8);
    assert.equal(Math.max(...images), 79);
  }
});

test("le saut prévient le joueur pendant les 120 dernières millisecondes et disparaît au retour", () => {
  // Observe les couleurs du cercle tracé par le jeu, sans lancer Phaser.
  const dessiner = runInNewContext(readFileSync("js/boss.js", "utf8") + "\ndessinerAttaqueBoss");
  const couleurs = [];
  const dessin = {
    fillStyle: Object, fillCircle: Object, strokeCircle: Object,
    lineStyle(epaisseur, couleur) {
      // Retient le contour extérieur avant le tracé éventuel du cercle intérieur.
      couleurs.push(couleur);
    },
  };
  const attaque = { type: "saut", x: 10, y: 20, rayon: 122 };
  for (const [phase, temps, couleur] of [
    ["actif", 379, 0xffc568],
    ["actif", 380, 0xfff0c0],
    ["retour", 0, undefined],
  ]) {
    couleurs.length = 0;
    dessiner({ dessin, attaque: { ...attaque, phase, temps } });
    assert.equal(couleurs[0], couleur);
  }
});

test("le poing dessiné atteint le centre annoncé au moment des dégâts", () => {
  // Contrôle la position réelle du gant sur les 360 directions aux deux vitesses.
  const dessiner = runInNewContext(sourceBoss + "\ndessinerBrasBoss");
  const dessin = { lineStyle: Object, lineBetween: Object, fillStyle: Object, fillCircle: Object, fillRect: Object };
  const poing = {
    setVisible: Object.prototype.valueOf, setFlipX: Object.prototype.valueOf, setScale: Object, setRotation: Object,
    setPosition(x, y) {
      // Relève la position que Phaser afficherait.
      this.x = x;
      this.y = y;
    },
  };
  for (const phase2 of [false, true]) {
    const durees = boss.dureesAttaqueBoss({ phase2 }, "punch");
    for (let i = 0; i < 360; i++) {
      const angle = i * Math.PI / 180;
      const directionX = Math.cos(angle);
      const directionY = Math.sin(angle);
      const colosse = { x: 30, y: 80, jitterX: 9, jitterY: -3, sprite: { flipX: directionX < 0 }, poing };
      const attaque = { directionX, directionY, x: 30 + directionX * 112, y: 80 + directionY * 112, temps: durees.actif / 4 };
      dessiner(dessin, colosse, attaque, true, durees);
      assert.ok(Math.abs(poing.x - attaque.x) <= 0.5);
      assert.ok(Math.abs(poing.y - attaque.y) <= 0.5);
    }
  }
});

test("la marche dépend des pixels parcourus et les pieds s’arrêtent au repos", () => {
  // Contrôle deux cycles complets, aux deux vitesses, puis une pause sans déplacement.
  for (const phase2 of [false, true]) {
    const colosse = { phase2, reposTemps: 0, marche: true };
    const poses = [0, 1, 2, 3, 4, 5, 6, 7, 88, 89, 90, 91, 92, 93, 94, 95];
    for (let distance = 0; distance <= 128; distance++) {
      colosse.distanceMarche = distance;
      assert.equal(boss.poseBoss(colosse), poses[Math.floor(distance / 4) % 16]);
    }
    colosse.marche = false;
    for (let temps = 0; temps < 880; temps++) {
      colosse.reposTemps = temps;
      assert.equal(boss.poseBoss(colosse), 96 + Math.floor(temps / 110));
    }
  }
});

test("le cadrage de la transformation montre le colosse puis rend la caméra au joueur", () => {
  // Reproduit le recul de 300 pixels sur un téléphone, dans les deux directions.
  const cadrer = runInNewContext(sourceBoss + "\ncadrerBoss");
  const camera = {
    followOffset: { x: 0 },
    setFollowOffset(x) {
      // Mémorise le décalage entre le joueur et le centre de la caméra.
      this.followOffset.x = x;
    },
  };
  for (const sens of [-1, 1]) {
    const scene = { cameras: { main: camera }, scale: { width: 360 }, joueur: { x: 0 },
      boss: { x: sens * 300, etat: "enrage", enrageTemps: 1200 } };
    for (let i = 0; i < 60; i++) cadrer(scene, 16);
    assert.ok(Math.abs(scene.boss.x + camera.followOffset.x) + 128 <= 180);
    scene.boss.etat = "repos";
    for (let i = 0; i < 60; i++) cadrer(scene, 16);
    assert.ok(Math.abs(camera.followOffset.x) < 130);
    scene.boss = null;
    cadrer(scene, 16);
    assert.equal(camera.followOffset.x, 0);
  }
});

test("Les trois attaques du Chronophage se verrouillent avant l’impact et restent esquivables", () => {
  // Compare une cible immobile et une esquive à la vitesse de marche dans chaque phase.
  const source = readFileSync("js/boss.js", "utf8") + "\n" + readFileSync("js/chronophage.js", "utf8");
  const jeu = runInNewContext(source + "\n({ preparerChronophage, zonesChronophage })");
  const dessin = { lineStyle: Object, lineBetween: Object, strokeCircle: Object, fillStyle: Object, fillCircle: Object };
  for (const phase of [1, 2, 3]) {
    const boss = { phase, cycle: 0, dessin, x: 0, y: 0 };
    for (const [type, x, y] of [["aiguilles", 200, 55], ["cadran", 200, 95], ["anneau", 270, 0]]) {
      const joueur = { x: 200, y: 0 };
      jeu.preparerChronophage(boss, joueur);
      assert.equal(boss.attaque.type, type);
      assert.ok(Math.hypot(x - 200, y) < 240 * boss.attaque.duree / 1000);
      assert.ok(jeu.zonesChronophage(boss, joueur, true));
      assert.ok(!jeu.zonesChronophage(boss, { x, y }, true));
    }
  }
});

test("les trois phases du Chronophage gagnent des dégâts jusqu’à la vague 990", () => {
  // Fait tomber une attaque sur un joueur immobile avec et sans Bastion.
  const source = ["ennemis", "boss", "chronophage"].map(nom => readFileSync("js/" + nom + ".js", "utf8")).join("\n");
  const jeu = runInNewContext(source + `
    dessinerBarreBoss = dessinerOmbreBoss = noteBoss = Object;
    ({ preparerChronophage, avancerChronophage })`);
  for (const [numero, impacts] of [[10, [22, 26, 30]], [20, [26, 31, 36]], [990, [453, 536, 618]]]) {
    for (const phase of [1, 2, 3]) {
      for (const bastion of [0, 1]) {
        const joueur = { x: 200, y: 0, pv: 1000, prochainDegat: 0 };
        const scene = { joueur, vague: { numero, boss: true }, competences: { Bastion: bastion } };
        const cible = {
          x: 0, y: 0, phase, cycle: 0, age: 0, pvMax: 3, pv: 4 - phase,
          sprite: { setFrame: Object, clearTint: Object, setPosition: Object },
          dessin: { lineStyle: Object, lineBetween: Object },
        };
        jeu.preparerChronophage(cible, joueur);
        assert.ok(jeu.avancerChronophage(scene, cible, cible.attaque.duree, 1000));
        const brut = impacts[phase - 1];
        assert.equal(1000 - joueur.pv, bastion ? Math.ceil(brut / 2) : brut);
      }
    }
  }
});

test("le Colosse frappe plus fort à chaque retour, dès la vague 15", () => {
  // Contrôle les dégâts du poing au premier, au deuxième et au centième combat.
  for (const [numero, degats] of [[5, 22], [15, 26], [995, 458]]) {
    const joueur = { x: 0, y: 0, pv: 1000, prochainDegat: 0 };
    const scene = { joueur, vague: { numero, miniBoss: true } };
    const attaque = { type: "punch", phase: "actif", temps: 0, x: 0, y: 0, rayon: 86 };
    avancer(scene, { attaque }, boss.dureesAttaqueBoss({}, "punch").actif / 4, 1000);
    assert.equal(1000 - joueur.pv, degats);
  }
});
