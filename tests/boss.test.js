const { test } = require("node:test");
const assert = require("node:assert/strict");
const { lireScripts } = require("./sources.js");
const { runInNewContext } = require("node:vm");

const sourceBoss = lireScripts("boss/boss", "boss/colosse");
const boss = runInNewContext(sourceBoss +
  "\n({ poseBoss, joueurDansCercle, dureesAttaqueBoss, delaiReposBoss, extensionPoingBoss, ecarterJoueurDuBoss, BOSS_LARGEUR, BOSS_HAUTEUR })");
const choisirBoss = runInNewContext(sourceBoss + "\ntirerBoss");

test("l’Antiquité alterne Nekhâros puis Anubis à chaque combat", () => {
  // Simule quatre combats de la même partie puis un nouveau départ.
  const scene = { vague: { epoque: "antiquite" } };
  const suite = [choisirBoss(scene), choisirBoss(scene), choisirBoss(scene), choisirBoss(scene)].join(",");
  assert.equal(suite, "nekharos,anubis,nekharos,anubis");
  assert.equal(choisirBoss({ vague: { epoque: "antiquite" } }), "nekharos");
});

test("la Révolution industrielle alterne le Colosse puis la Foreuse", () => {
  // Vérifie l’ordre des quatre premiers combats de l’époque.
  const scene = { vague: { epoque: "industrie" } };
  const suite = [choisirBoss(scene), choisirBoss(scene), choisirBoss(scene), choisirBoss(scene)].join(",");
  assert.equal(suite, "colosse,foreuse,colosse,foreuse");
});

test("chaque époque garde son propre compteur de boss", () => {
  // Alterne deux époques dans la même partie et vérifie les époques à un seul boss.
  const scene = { vague: { epoque: "antiquite" } };
  assert.equal(choisirBoss(scene), "nekharos");
  scene.vague.epoque = "industrie";
  assert.equal(choisirBoss(scene), "colosse");
  scene.vague.epoque = "antiquite";
  assert.equal(choisirBoss(scene), "anubis");
  scene.vague.epoque = "moderne";
  assert.equal(choisirBoss(scene), "stanley");
  assert.equal(choisirBoss(scene), "stanley");
});

test("demarrerBoss lance bien Nekhâros puis Anubis dans les vagues d’Antiquité", () => {
  // Remplace les créations de boss pour observer uniquement le choix de l’adversaire.
  const demarrer = runInNewContext(sourceBoss + `
    retirerEnnemisSansXp = () => {};
    demarrerNekharos = () => "nekharos";
    demarrerAnubis = () => "anubis";
    demarrerColosse = () => "colosse";
    demarrerForeuse = () => "foreuse";
    demarrerBoss`);
  const scene = { ennemis: [], vague: { epoque: "antiquite", miniBoss: true }, boss: null };
  assert.equal([demarrer(scene), demarrer(scene), demarrer(scene)].join(","), "nekharos,anubis,nekharos");
  scene.vague.epoque = "industrie";
  assert.equal([demarrer(scene), demarrer(scene)].join(","), "colosse,foreuse");
});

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
  const dessiner = runInNewContext(sourceBoss + "\ndessinerAttaqueBoss");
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

test("L’Alpha charge au-delà de 500 pixels et n’appelle aucun renfort dans son cycle", () => {
  // Contrôle la priorité de distance pour chaque position du cycle.
  const source = lireScripts("boss/mammouth-alpha");
  const choisir = runInNewContext(source + "\nchoisirCoupAlpha");
  for (let cycle = 0; cycle < 6; cycle++) {
    assert.equal(choisir({ cycle }, 501), "charge");
    assert.notEqual(choisir({ cycle }, 300), "appel");
  }
  assert.equal(choisir({ cycle: 0 }, 500), "saut");
  assert.equal(choisir({ cycle: 0 }, 150), "defenses");
});

test("L’Alpha frappe deux fois au contact puis reprend son cycle, même après une esquive", () => {
  // Vérifie chaque orientation, le moment des dégâts et le retour en position.
  const source = lireScripts("boss/mammouth-alpha");
  const jeu = runInNewContext(source + "\n({ viserAlpha, avancerCoupAlpha, animerDefensesAlpha })", {
    RUEE_DISTANCE: 640, noteBoss: Object, dessinerCercleDanger: Object,
    joueurDansCercle: boss.joueurDansCercle,
    blesserParForeuse(scene, attaque, degats) {
      // Compte les dégâts sans déclencher le recul du joueur.
      scene.degats += degats;
      return true;
    },
  });
  for (let direction = 0; direction < 8; direction++) {
    const joueur = { x: 220 * Math.sin(direction * Math.PI / 4), y: 220 * Math.cos(direction * Math.PI / 4) };
    const scene = { joueur, degats: 0 };
    const sprite = {
      texture: {}, setTexture: Object, setFlipX: Object,
      setFrame(numero) {
        // Conserve la pose affichée pour vérifier le mouvement de tête.
        this.pose = numero;
      },
      setPosition(x, y) {
        // Mémorise le décalage visible.
        this.x = x;
        this.y = y;
      },
    };
    const dessin = { lineStyle() { return this; }, lineBetween: Object };
    const alpha = { x: 0, y: 0, direction, sprite, dessin, cycle: 0, coupsDefenses: 0, brume: { setVisible: Object } };
    for (let coup = 1; coup <= 2; coup++) {
      jeu.viserAlpha(scene, alpha);
      assert.equal(alpha.attaque.type, "defenses");
      const debut = Math.min(direction, 8 - direction) * 18;
      jeu.animerDefensesAlpha(alpha, 0.65);
      assert.equal(sprite.pose, debut + 6);
      alpha.age = 500;
      assert.equal(jeu.avancerCoupAlpha(scene, alpha, 16, 500), false);
      assert.equal(sprite.x, alpha.x);
      if (coup === 2) scene.joueur = { x: 400, y: 400 };
      alpha.age = 540;
      assert.equal(jeu.avancerCoupAlpha(scene, alpha, 40, 540), coup === 1);
      assert.equal(sprite.pose, debut + 11);
      assert.equal(sprite.x, alpha.x);
      assert.equal(scene.degats, 20);
      jeu.animerDefensesAlpha(alpha, 2);
      assert.equal(sprite.pose, debut + 17);
      assert.deepEqual([sprite.x, sprite.y], [0, 0]);
      scene.joueur = joueur;
    }
    jeu.viserAlpha(scene, alpha);
    assert.equal(alpha.attaque.type, "saut");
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

test("Le souffle de glace reste dans le cône annoncé et progresse depuis la trompe", () => {
  // Vérifie la portée, les flancs et une visée verticale.
  const source = lireScripts("boss/mammouth-alpha");
  const dedans = runInNewContext(source + "\ndansSouffleAlpha");
  const a = { x: 10, y: 20, angle: 0 };
  assert.equal(dedans({ x: 210, y: 20 }, a, 100), false);
  assert.equal(dedans({ x: 210, y: 20 }, a, 540), true);
  assert.equal(dedans({ x: 210, y: 115 }, a, 540), false);
  assert.equal(dedans({ x: 210, y: -75 }, a, 540), false);
  assert.equal(dedans({ x: -10, y: 20 }, a, 540), false);
  a.angle = Math.PI / 2;
  assert.equal(dedans({ x: 10, y: 300 }, a, 540), true);
});

test("Le saut et le souffle de l’Alpha ont une durée bornée", () => {
  // Prépare chaque coup avec les mêmes durées que dans le jeu.
  const source = lireScripts("boss/mammouth-alpha");
  const viser = runInNewContext(source + "\nviserAlpha", { RUEE_DISTANCE: 640, noteBoss() {} });
  const scene = { joueur: { x: 300, y: 0 }, ennemis: [{}] };
  const boss = { x: 0, y: 0, cycle: 0, sprite: { setFlipX() {} } };
  viser(scene, boss);
  assert.equal(boss.attaque.type, "saut");
  assert.equal(boss.attaque.duree, 1080);
  viser(scene, boss);
  assert.equal(boss.attaque.type, "glace");
  assert.equal(boss.attaque.duree, 2270);
});

test("L’Alpha quitte le sol après 380 ms et frappe une fois à l’atterrissage", () => {
  // Suit un saut de 300 pixels avec un joueur qui reste au centre de la cible.
  const source = lireScripts("boss/mammouth-alpha");
  const scene = { joueur: { x: 300, y: 0 } };
  const sprite = {
    texture: { key: "mammouth-alpha-face" },
    setFlipX: Object,
    setFrame: Object,
    setPosition(x, y) {
      // Conserve la position affichée sans ouvrir de fenêtre.
      this.x = x;
      this.y = y;
    },
  };
  const alpha = { x: 0, y: 0, cycle: 0, direction: 0, sprite, brume: { setVisible: Object } };
  const impacts = [];
  const jeu = runInNewContext(source + "\nchocAlpha = Object; ({ viserAlpha, avancerCoupAlpha })", {
    RUEE_DISTANCE: 640, noteBoss: Object, dessinerCercleDanger: Object,
    joueurDansCercle: boss.joueurDansCercle,
    blesserParForeuse(scene, attaque, degats) {
      // Enregistre chaque coup reçu.
      impacts.push(degats);
      return true;
    },
  });
  jeu.viserAlpha(scene, alpha);
  for (const age of [380, 730, 1079, 1080]) {
    alpha.age = age;
    assert.equal(jeu.avancerCoupAlpha(scene, alpha, 1, age), age === 1080);
    assert.equal(alpha.solide, age === 380 || age === 1080);
    if (age === 730) assert.deepEqual([sprite.x, sprite.y], [150, -245]);
  }
  assert.deepEqual([sprite.x, sprite.y], [300, 0]);
  assert.deepEqual(impacts, [30]);
  assert.equal(alpha.etat, "repos");
});

test("La trompe conserve sa longueur quand elle se déroule et frémit", () => {
  // Mesure la longueur le long de la courbe pendant les deux phases.
  const source = lireScripts("boss/mammouth-alpha");
  const courbe = runInNewContext(source + "\ncourbeTrompeAlpha");
  for (const levee of [0, 0.25, 0.5, 0.75, 1]) {
    const points = courbe({ x: 0, y: 0, age: 1300 }, { inclinaison: -1.5 }, levee, levee === 1 ? 0.14 : 0);
    let longueur = 0;
    for (let i = 1; i < points.length; i++) {
      longueur += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    }
    assert.ok(Math.abs(longueur - 29 * 2.8) < 0.001);
  }
});

test("Le jet de glace part des narines dans les huit directions", () => {
  // Compare le point annoncé à la dernière articulation de la trompe déployée.
  const source = lireScripts("boss/mammouth-alpha");
  const jeu = runInNewContext(source + "\n({ viserAlpha, courbeTrompeAlpha })", {
    RUEE_DISTANCE: 640, noteBoss: Object,
  });
  for (let direction = 0; direction < 8; direction++) {
    const angle = direction * Math.PI / 4;
    const joueur = { x: 320 * Math.sin(angle), y: 320 * Math.cos(angle) };
    const alpha = { x: 0, y: 0, age: 0, cycle: 1, direction };
    jeu.viserAlpha({ joueur }, alpha);
    const jet = alpha.attaque;
    const bout = jeu.courbeTrompeAlpha(alpha, jet, 1, 0).at(-1);
    assert.deepEqual([jet.x, jet.y], [bout.x, bout.y]);
    if (direction === 4) assert.ok(bout.y < -120);
    if (direction === 2 || direction === 6) assert.ok(Math.abs(bout.x) > 140);
  }
});

test("La caméra cadre les charges de l’Alpha comme celles de la Foreuse", () => {
  // Compare les décalages au cours de la même traversée diagonale.
  const cadrer = runInNewContext(sourceBoss + "\ncadrerBoss");
  function trajet(mammouthAlpha) {
    // Reproduit les positions successives des deux boss sur un écran étroit.
    const camera = { followOffset: { x: 0, y: 0 }, setFollowOffset(x, y) {
      // Mémorise le cadrage pour l’image suivante.
      this.followOffset = { x, y };
    } };
    const scene = { cameras: { main: camera }, scale: { width: 720, height: 480 },
      joueur: { x: 0, y: 0 }, boss: { mammouthAlpha, etat: "attaque" } };
    return [-500, -250, 0, 250, 500].map(position => {
      // Déplace le boss en diagonale.
      scene.boss.x = position;
      scene.boss.y = position;
      cadrer(scene, 16);
      return camera.followOffset;
    });
  }
  assert.deepEqual(trajet(true), trajet(false));
});

test("Le cône reste fixe puis le jet pivote de 25 degrés en une seconde", () => {
  // Le joueur passe à droite pendant l’annonce, avant la sortie de la glace.
  const source = lireScripts("boss/mammouth-alpha");
  const jeu = runInNewContext(source + "\n({ viserAlpha, suivreSouffleAlpha })", {
    noteBoss: Object, RUEE_DISTANCE: 500
  });
  for (const images of [30, 60]) {
    const alpha = { x: 0, y: 0, age: 0, cycle: 1, direction: 0 };
    const joueur = { x: 0, y: 300 };
    jeu.viserAlpha({ joueur }, alpha);
    const jet = alpha.attaque;
    joueur.x = 300;
    joueur.y = 0;
    alpha.age = 720;
    jeu.suivreSouffleAlpha(alpha, joueur, 720);
    assert.equal(jet.angle, Math.PI / 2);
    assert.equal(jet.inclinaison, 0);
    for (let i = 1; i <= images; i++) {
      alpha.age = 720 + i * 1000 / images;
      jeu.suivreSouffleAlpha(alpha, joueur, 1000 / images);
    }
    assert.ok(Math.abs(jet.angle - 65 * Math.PI / 180) < 0.001);
    assert.ok(jet.x > 0 && jet.inclinaison > 0);
    assert.equal(alpha.direction, 0);
  }
});

test("Le givre peut toucher à nouveau après 800 ms uniquement dans le cône", () => {
  // Contrôle une sortie et un retour dans le souffle.
  const source = lireScripts("boss/mammouth-alpha");
  const toucher = runInNewContext(source + "\ndegatsSouffleAlpha", {
    degatsBoss: (_, base) => base, infligerDegatsJoueur: (joueur, degats) => joueur.pv -= degats
  });
  const scene = { joueur: { x: 200, y: 0, pv: 100, prochainDegat: 0 } };
  const jet = { x: 0, y: 0, angle: 0 };
  assert.ok(toucher(scene, jet, 400, 1000));
  assert.ok(!toucher(scene, jet, 400, 1799));
  scene.joueur.y = 140;
  assert.ok(!toucher(scene, jet, 400, 1800));
  scene.joueur.y = 0;
  assert.ok(toucher(scene, jet, 400, 1850));
  assert.equal(scene.joueur.pv, 52);
});

test("Les cinq ondes touchent sur chaque axe et laissent cinq passages", () => {
  // Simule une grande avancée en une seule image pour contrôler les collisions.
  const source = lireScripts("boss/mammouth-alpha");
  const jeu = runInNewContext(source + "\n({ directionsAlpha, avancerOndesAlpha })", {
    blesserParForeuse: () => true
  });
  const crete = { setPosition() { return this; }, setRotation() {}, setFrame() {}, setAlpha() {} };
  const cretes = { list: Array(5).fill(crete), setVisible() {} };
  for (const y of [47, 48]) {
    const ondes = { x: 0, y: 0, distance: 180, directions: jeu.directionsAlpha(0) };
    const joueur = { x: 240, y };
    assert.equal(jeu.avancerOndesAlpha({ joueur }, { cretes, ondes }, 320, 1000), y === 47);
  }
  for (let i = 0; i < 10; i++) {
    const cap = i * Math.PI / 5;
    const joueur = { x: 240 * Math.cos(cap), y: 240 * Math.sin(cap) };
    const ondes = { x: 0, y: 0, distance: 180, directions: jeu.directionsAlpha(0) };
    assert.equal(ondes.directions.length, 5);
    assert.equal(jeu.avancerOndesAlpha({ joueur }, { cretes, ondes }, 320, 1000), i % 2 === 0);
  }
});

test("L’Alpha tourne par le trajet le plus court entre les huit orientations", () => {
  // Un demi-tour prend quatre poses et le passage par la face ne fait pas de détour.
  const source = lireScripts("boss/mammouth-alpha");
  const pas = runInNewContext(source + "\npasDirectionAlpha");
  for (let depart = 0; depart < 8; depart++) {
    for (let cible = 0; cible < 8; cible++) {
      let direction = depart;
      const ecart = Math.abs(depart - cible);
      for (let i = 0; i < Math.min(ecart, 8 - ecart); i++) {
        const suivant = pas(direction, cible);
        assert.ok([1, 7].includes(Math.abs(suivant - direction)));
        direction = suivant;
      }
      assert.equal(direction, cible);
    }
  }
});

test("La charge du mammouth touche sur les flancs sans élargir la ruée de la Foreuse", () => {
  // Contrôle le cas observé en jeu à 87 pixels du centre et les deux bords du couloir.
  const source = lireScripts("boss/foreuse", "boss/mammouth-alpha");
  const jeu = runInNewContext(source + "\n({ viserAlpha, joueurDansRuee })", { noteBoss() {} });
  const boss = { x: 0, y: 0, cycle: 2 };
  jeu.viserAlpha({ joueur: { x: 340, y: 0 } }, boss);
  for (const y of [-105, -87, 0, 87, 105, 106]) {
    assert.equal(jeu.joueurDansRuee({ x: 340, y }, boss.attaque, 200, 400), Math.abs(y) <= 105);
  }
  assert.equal(jeu.joueurDansRuee({ x: 340, y: 87 }, { angle: 0, departX: 0, departY: 0 }, 200, 400), false);
});

test("les PV augmentent à chaque duel, même entre deux cycles", () => {
  // Les démos conservent leurs valeurs indépendantes.
  const vieBoss = runInNewContext(sourceBoss + "\nvieBoss");
  const bases = [1200, 2200, 3400, 4600, 6200];
  let precedent = 0;
  for (let cycle = 0; cycle < 4; cycle++) {
    for (let i = 0; i < bases.length; i++) {
      const numero = cycle * 25 + (i + 1) * 5;
      const pv = vieBoss({ vague: { numero, boss: numero % 10 === 0, miniBoss: numero % 10 === 5 } }, 0);
      const multiplicateur = (100 + 12 * (cycle * bases.length + i)) / 100;
      assert.equal(pv, Math.round((bases[i] + 5500 * cycle) * multiplicateur));
      assert.ok(pv > precedent);
      precedent = pv;
    }
  }
  assert.equal(vieBoss({ vague: { numero: 1 } }, 2400), 2400);
});

test("le Colosse lance trois puis cinq boules sur les trajectoires annoncées", () => {
  // Compare les projectiles aux lignes tracées avant le tir, même si le joueur se déplace.
  const jeu = runInNewContext(sourceBoss + "\n({ demarrerAttaqueBoss, dessinerTelegraphVapeur, tirerVapeurBoss })");
  for (const phase2 of [false, true]) {
    const colosse = { x: 0, y: 0, sprite: {}, phase2, cycleAttaques: 0 };
    const lignes = [];
    const dessin = {
      lineStyle: Object, fillStyle: Object, fillCircle: Object, strokeCircle: Object,
      lineBetween: (x, y, finX, finY) => lignes.push(Math.atan2(finY - y, finX - x)),
    };
    const scene = {
      joueur: { x: 350, y: 0 }, projectiles: [],
      add: { image() {
        // Reproduit les opérations de Phaser nécessaires au lancement.
        return { scaleX: 1.5, setScale() { return this; }, setDepth() { return this; },
          setOrigin: Object, setRotation: Object };
      } },
    };
    jeu.demarrerAttaqueBoss(scene, colosse);
    jeu.dessinerTelegraphVapeur(dessin, colosse, colosse.attaque, 0.5, false, 1);
    scene.joueur.y = 250;
    jeu.tirerVapeurBoss(scene, colosse, colosse.attaque);
    assert.equal(lignes.length, phase2 ? 5 : 3);
    assert.equal(scene.projectiles.length, lignes.length);
    for (const [i, tir] of scene.projectiles.entries()) {
      assert.ok(Math.abs(Math.atan2(tir.vy, tir.vx) - lignes[i]) < 0.0001);
      assert.ok(Math.abs(lignes[i] - (i - (phase2 ? 2 : 1)) * 0.32) < 0.0001);
      assert.equal(tir.degats, 14);
    }
  }
});
