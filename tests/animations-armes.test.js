const { test } = require("node:test");
const assert = require("node:assert/strict");
const { lireScripts } = require("./sources.js");
const { runInNewContext } = require("node:vm");

const source = lireScripts(
  "competences/gacha", "armes/pistolet", "armes/mitraillette", "armes/rpg", "armes/catalogue", "armes/progression",
  "armes/animations", "armes/projectile"
);
const jeu = runInNewContext(source + "({ catalogueArmes, gesteMelee, noterImpact, animerImpacts })");

test("chaque mêlée secondaire atteint l’axe à 120 ms et disparaît à 240 ms", () => {
  // Contrôle chaque milliseconde des quatre gestes, sans imposer leur forme entre les bornes.
  const gestes = new Set();
  for (const arme of jeu.catalogueArmes) {
    if (arme.famille !== "batte") continue;
    const poses = [];
    for (let age = 0; age <= 240; age++) {
      const pose = jeu.gesteMelee(arme.modele || arme.id, age);
      assert.ok(Math.abs(pose.angle) <= Math.PI / 2);
      assert.ok(pose.allonge > 0 && pose.allonge <= 1);
      assert.ok(pose.alpha >= 0 && pose.alpha <= 1);
      if (age === 0 || age === 240) assert.equal(pose.alpha, 0);
      if (age === 120) {
        assert.ok(pose.angle === 0);
        assert.equal(pose.allonge, 1);
        assert.equal(pose.alpha, 1);
      }
      poses.push(pose.angle);
    }
    gestes.add(JSON.stringify(poses));
  }
  assert.equal(gestes.size, 4);
});

test("l’animation ne répète pas la frappe quand la cible disparaît", () => {
  // Simule deux passages à mi-course et une fin de geste sans cible pour chaque arme.
  const scene = { joueur: {}, coups: [], cible: 0 };
  const animer = runInNewContext(source + `
    function animerCercle() {
      // Ignore le cercle dessiné par Phaser.
    }
    function longueurLame(scene, arme) {
      // Utilise le rayon de base.
      return arme.onde;
    }
    function directionEnnemiProche(scene) {
      // Vise la droite tant que la cible existe.
      return scene.cible;
    }
    function toucherEnnemis(scene, debut, fin) {
      // Retient les bornes réellement envoyées au calcul des dégâts.
      scene.coups.push(debut, fin);
    }
    animerFrappe = function () {
      // Le rendu est contrôlé avec Phaser dans le parcours Chrome.
    };
    animerArmes`);
  for (const arme of jeu.catalogueArmes) {
    if (arme.famille !== "batte") continue;
    const objet = { arme, attente: 0 };
    scene.armesActives = [objet];
    scene.coups = [];
    scene.cible = 0;
    animer(scene, 119);
    assert.deepEqual(scene.coups, []);
    animer(scene, 1);
    const arc = arme.arc ?? .96;
    assert.deepEqual(scene.coups, [-arc, arc]);
    animer(scene, arme.delai - 120);
    assert.equal(objet.sens, -1);
    animer(scene, 133);
    scene.cible = undefined;
    animer(scene, 110);
    animer(scene, 1000);
    assert.deepEqual(scene.coups, [-arc, arc, -arc, arc]);
    assert.ok(objet.age > 240);
  }
});

test("les impacts restent bornés et disparaissent après la dernière image", () => {
  // Vérifie la durée de vie de l’effet le plus long, même en cas de foule.
  const scene = { impacts: [], etincelles: {
    lineStyle() {}, strokeCircle() {}, fillTriangle() {}, fillStyle() {},
  } };
  for (let i = 0; i < 180; i++) jeu.noterImpact(scene, { x: i, y: 0 }, 0, "marteau");
  assert.equal(scene.impacts.length, 32);
  assert.equal(scene.impacts[0].x, 148);
  jeu.animerImpacts(scene, 325);
  jeu.animerImpacts(scene, 1);
  assert.equal(scene.impacts.length, 0);
});

test("seule une frappe directe acceptée secoue la caméra et suspend le combat", () => {
  // Teste les protections, les attaques indirectes et les deux côtés du délai entre les chocs.
  const blesser = runInNewContext(source + lireScripts("ennemis/combat") + "\nblesserEnnemi", {
    stanleyVulnerable() {
      // Simule la phase où son armure arrête la lame.
      return false;
    },
    ricocherSurStanley: Object,
  });
  const secousses = [];
  const camera = {
    width: 1000, height: 600,
    shake(duree, force) {
      // Convertit l’amplitude relative de Phaser en pixels.
      secousses.push(force * this.width);
    },
  };
  const scene = {
    impacts: [], ennemis: [], cameras: { main: camera }, tempsSurvie: 0, arretImpact: 0,
    prochainChoc: 0, decors: { mouvementReduit: { matches: false } },
  };
  const epee = { id: "epee", angle: 0, direct: true };
  for (const obstacle of [{ sousTerre: true }, { estBoss: true, etat: "enrage" }, { stanley: true }]) {
    scene.ennemis = [obstacle];
    blesser(obstacle, 30, scene, true, epee);
  }
  const cible = { x: 90, y: 80, hauteur: 12, pv: 1000 };
  blesser(cible, 30, scene, true, epee);
  scene.ennemis = [cible];
  blesser(cible, 0, scene, true, epee);
  assert.equal(scene.impacts.length, 0);
  blesser(cible, 1, scene, false, { id: "balle", angle: 0, tir: { x: 81, y: 75 } });
  blesser(cible, 1, scene, true, { ...epee, direct: false });
  assert.deepEqual(scene.impacts.map(choc => choc.y), [75, 68]);
  assert.equal(scene.arretImpact, 0);
  assert.deepEqual(secousses, []);
  for (let temps = 0; temps <= 320; temps++) {
    scene.tempsSurvie = temps;
    scene.arretImpact = 0;
    blesser(cible, 1, scene, true, { ...epee, final: temps === 320 });
    assert.equal(scene.arretImpact, temps === 0 ? 35 : temps === 320 ? 40 : 0);
  }
  assert.deepEqual(secousses, [4, 6]);
  scene.tempsSurvie = 640;
  scene.arretImpact = 0;
  scene.decors.mouvementReduit.matches = true;
  blesser(cible, 1, scene, true, epee);
  assert.equal(scene.arretImpact, 0);
  assert.equal(secousses.length, 2);
  assert.equal(cible.pv, 676);
});

test("le flash du Spinosaure suit deux dessins successifs de la même toile", () => {
  // Simule une rotation du boss sans changer la référence de son image Phaser.
  const animer = runInNewContext(source + "\nanimerFlashs");
  const poses = [];
  const dessin = { getContext: Object, direction: "profil" };
  const contexte = {
    clearRect: Object, save: Object, restore: Object, fillRect: Object,
    drawImage(image) {
      // Relève la silhouette copiée pendant chaque image du flash.
      poses.push(image.direction);
    },
  };
  const toile = { getContext: () => contexte, refresh: Object, width: 224, height: 160 };
  const image = {
    setVisible: Object.prototype.valueOf, setAlpha: Object, setSizeToFrame: Object,
    setOrigin: Object.prototype.valueOf, setPosition: Object, setScale: Object.prototype.valueOf,
    setRotation: Object.prototype.valueOf, setFlip: Object, setDepth: Object,
  };
  const frame = { source: { image: dessin }, cutWidth: 224, cutHeight: 160 };
  const cible = { frame, active: true, visible: true, depth: 0 };
  const scene = { flashs: [{ cible, toile, image, age: 0 }] };
  animer(scene, 16);
  dessin.direction = "dos";
  animer(scene, 16);
  assert.deepEqual(poses, ["profil", "dos"]);
});

test("le flash reste lisible après les éclats et une rafale ne le prolonge pas", () => {
  // Suit la même silhouette à chaque milliseconde avec et sans réduction des animations.
  const { eclairerEnnemi, animerFlashs } = runInNewContext(source + "\n({ eclairerEnnemi, animerFlashs })");
  const cible = { frame: {}, active: true, visible: true, depth: 0 };
  const image = {
    setVisible(valeur) {
      // Relève la visibilité du dessin.
      this.visible = valeur;
      return this;
    },
    setAlpha(valeur) {
      // Relève l’opacité transmise à Phaser.
      this.alpha = valeur;
    },
    setOrigin: Object.prototype.valueOf, setPosition: Object, setScale: Object.prototype.valueOf,
    setRotation: Object.prototype.valueOf, setFlip: Object, setDepth: Object,
  };
  for (const reduit of [false, true]) {
    const flash = { image, pose: cible.frame };
    const scene = { flashs: [flash], decors: { mouvementReduit: { matches: reduit } } };
    const duree = reduit ? 50 : 150;
    for (let t = 0; t <= duree; t++) {
      if (t % 20 === 0) eclairerEnnemi(scene, cible);
      const avant = image.alpha;
      animerFlashs(scene, 1);
      assert.equal(image.visible, t < duree);
      if (t === duree) break;
      if (!reduit && t <= 60) assert.equal(image.alpha, .9);
      if (t > (reduit ? 0 : 60)) assert.ok(image.alpha < avant);
      assert.ok(image.alpha > 0 && image.alpha <= (reduit ? .28 : .9));
    }
    assert.equal(flash.cible, null);
  }
});

test("le sillage d’Excalibur reste visible à chaque inversion et suit les deux lames", () => {
  // Contrôle le dessin à l’instant exact où le compteur de tour repasse à zéro.
  const dessiner = runInNewContext(source + lireScripts("armes/epee") + "\ndessinerTrace");
  for (const sens of [-1, 1]) {
    const arcs = [];
    const scene = {
      joueur: { x: 0, y: 0 }, epee: { rotation: Math.PI }, lameJumelle: {},
      competences: { Excalibur: 1 }, tempsCoup: 0, ageExcalibur: 500, sensCoup: sens, visee: 0,
      trace: {
        fillStyle(couleur, alpha) {
          // Ne compte que les bandes visibles.
          this.alpha = alpha;
        },
        fillTriangle() {},
        fillPoints(points) {
          // Le début et la fin doivent décrire un véritable arc.
          if (this.alpha > 0 && Math.abs(points[0].y) > 10) arcs.push(points[0].y);
        },
      },
    };
    dessiner(scene, -Math.PI, 0);
    assert.ok(arcs.some(y => y > 0) && arcs.some(y => y < 0));
  }
});

test("le dragon se déploie derrière la tête sans décaler le point d’impact", () => {
  // Contrôle le départ et le vol dans huit directions, y compris les diagonales.
  const sillage = runInNewContext(source + "\nsillageRoquette");
  for (let i = 0; i < 8; i++) {
    const direction = i * Math.PI / 4;
    const dx = Math.cos(direction);
    const dy = Math.sin(direction);
    const tir = {
      direction, x: -40, y: 121, rayon: 5,
      setAlpha(valeur) {
        // Enregistre la visibilité envoyée à Phaser.
        this.alpha = valeur;
      },
      setScale(valeur) {
        // Mesure la taille à chaque étape du vol.
        this.taille = valeur;
      },
    };
    let bandes = 0;
    const trace = {
      fillRect() {}, fillStyle() {},
      fillPoints(points) {
        // La projection sur le sens de vol doit rester derrière le point de contact.
        bandes++;
        for (const point of points) {
          assert.ok((point.x + 40) * dx + (point.y - 121) * dy < 0);
        }
      },
    };
    for (const distance of [0, 28, 29, 68, 78, 79, 162, 183, 600]) {
      bandes = 0;
      sillage(trace, tir, distance);
      assert.equal(tir.alpha === 0, distance <= 28);
      assert.equal(tir.alpha === 1, distance >= 68);
      assert.equal(bandes > 0, distance > 78);
      if (distance >= 162) assert.equal(tir.taille, 1);
      assert.deepEqual([tir.x, tir.y, tir.rayon], [-40, 121, 5]);
    }
  }
});

test("chaque contact choisit son bruitage et le RPG laisse sonner son explosion seule", () => {
  // Compare les contacts du catalogue et les textures de projectiles au son attendu.
  const sons = [];
  const scene = { impacts: [], sonCombat(nom) {
    // Conserve l’ordre des appels sans démarrer le navigateur.
    sons.push(nom);
  } };
  for (const id of ["epee", "givre", "marteau", "hache", "katana", "batte", "poings", "laser", "balle", "balleRapide", "rpg"]) {
    jeu.noterImpact(scene, { x: 0, y: 0 }, 0, id);
  }
  assert.deepEqual(sons, ["lame", "impact", "lame", "impact", "acier", "lame", "impact",
    "lame", "impact", "impact", "impact", "lame", "impact"]);
  for (const arme of jeu.catalogueArmes) {
    if (arme.famille !== "epee") continue;
    sons.length = 0;
    jeu.noterImpact(scene, { x: 0, y: 0 }, 0, arme.id);
    assert.deepEqual(sons, ["lame", "impact"], arme.id);
  }
  jeu.noterImpact(scene, { x: 0, y: 0 }, 0, "rpg", 58);
  assert.equal(scene.impacts.at(-1).rayon, 58);
  assert.equal(scene.impacts.at(-1).frappe, undefined);
});

test("les sons de combat regroupent les contacts simultanés et respectent le silence", () => {
  // Vérifie chaque milliseconde jusqu’au délai le plus long, y compris les huit limites.
  const sourceSons = lireScripts("sons");
  const code = sourceSons.slice(sourceSons.indexOf("function preparerSonsCombat"), sourceSons.indexOf("const volumeMusique"));
  const sonsCombat = {};
  const lectures = [];
  const preparer = runInNewContext(code + "\npreparerSonsCombat", { sonsCombat, jouerSon(son) {
    // Compte les départs de lecture pour chaque effet.
    lectures.push(son);
  } });
  for (const [nom, limite] of Object.entries({ impact: 85, balle: 30, rafale: 30, roquette: 220, acier: 120, lame: 120, explosion: 220, boss: 300 })) {
    sonsCombat[nom] = { volume: 0 };
    for (let delai = 0; delai <= 300; delai++) {
      const scene = { time: { now: 0 }, events: { once: Object } };
      preparer(scene);
      lectures.length = 0;
      sonsCombat[nom].volume = 0;
      scene.sonCombat(nom);
      assert.equal(lectures.length, 0);
      sonsCombat[nom].volume = 0.45;
      scene.sonCombat(nom);
      scene.time.now = delai;
      scene.sonCombat(nom);
      assert.equal(lectures.length, delai < limite ? 1 : 2);
    }
  }
  const scene = { time: { now: 0 }, events: { once: Object }, impacts: [] };
  preparer(scene);
  lectures.length = 0;
  for (const lourd of [true, false]) {
    jeu.noterImpact(scene, { x: 0, y: 0 }, 0, "epee", undefined, { lourd });
    assert.deepEqual(lectures.splice(0), [sonsCombat.lame, sonsCombat.impact]);
    assert.equal(sonsCombat.lame.playbackRate, undefined);
    assert.equal(sonsCombat.impact.playbackRate, lourd ? .78 : 1);
    scene.time.now += 500;
  }
});

test("une salve sonne au départ même sans cible et sans doubler les tirs bonus", () => {
  // Essaie toutes les combinaisons de projectiles supplémentaires des deux armes.
  const armes = runInNewContext(source + lireScripts("armes/epee") +
    "\n({ tirerSalve, pistolet, mitraillette })");
  for (const arme of [armes.pistolet, armes.mitraillette]) {
    const pistolet = arme === armes.pistolet;
    const bonus = pistolet ? ["Double détente", "Tir arrière", "Rosace"] : ["Tir croisé", "Saturation"];
    for (let masque = 0; masque < 2 ** bonus.length; masque++) {
      const sons = [];
      const scene = {
        joueur: { x: 0, y: 0 }, tirsAllies: [], competences: {}, salvesSaturation: 9,
        add: { image: () => ({ setRotation: () => ({}) }) },
        sonCombat(nom) {
          // Relève le nombre de balles déjà parties au moment du son.
          sons.push([nom, scene.tirsAllies.length]);
        },
      };
      for (let i = 0; i < bonus.length; i++) scene.competences[bonus[i]] = masque & (1 << i);
      armes.tirerSalve(scene, arme, 1);
      assert.deepEqual(sons, [[pistolet ? "balle" : "rafale", 1]]);
    }
  }
});

test("la transformation suspend les tirs sans accumuler de salves à la reprise", () => {
  // Simule chaque milliseconde du cri avec un autre ennemi encore à portée.
  const armes = runInNewContext(source + lireScripts("armes/epee") + `
    animerRecul = Object;
    ({ animerArmes, lancerVagues, catalogueArmes })`);
  for (const arme of armes.catalogueArmes) {
    if (!arme.balle) continue;
    const boss = { estBoss: true, etat: "enrage", x: 150, y: 0 };
    const objet = { arme, attente: 0 };
    const scene = {
      boss, joueur: { x: 0, y: 0 }, ennemis: [boss, { x: 100, y: 0 }],
      competences: { "Onde de choc": 1 }, coupsOnde: 2,
      armesActives: [objet], tirsAllies: [], add: { image: assert.fail, graphics: assert.fail },
    };
    for (let ms = 0; ms < 2400; ms++) armes.animerArmes(scene, 1);
    armes.lancerVagues(scene);
    assert.equal(scene.coupsOnde, 2);
    assert.equal(objet.attente, 0);
    assert.equal(scene.tirsAllies.length, 0);
  }
});
