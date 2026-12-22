const { test } = require("node:test");
const assert = require("node:assert/strict");
const { lireScripts } = require("./sources.js");
const { runInNewContext } = require("node:vm");

const { rugirSpinosaure, viserSpinosaure, morsureSpinosaure, griffesSpinosaure, tourbillonSpinosaure, etauSpinosaure, plongeeSpinosaure, poursuivreSpino } = runInNewContext(
  lireScripts("boss/spinosaure") + "\n({ rugirSpinosaure, viserSpinosaure, morsureSpinosaure, griffesSpinosaure, tourbillonSpinosaure, etauSpinosaure, plongeeSpinosaure, poursuivreSpino })",
  {
    joueurDansRuee: runInNewContext(lireScripts("boss/foreuse") + "\njoueurDansRuee"),
    blesserParForeuse: () => true,
    noteBoss: Object,
    dessinerCouloir(dessin, x, y, angle, longueur, largeur) {
      // Relève la zone annoncée avant la frappe.
      dessin.couloir = { x, y, angle, longueur, largeur };
    },
    dessinerCercleDanger(dessin, x, y, rayon) {
      // Relève le rayon de l’onde avant le cri.
      dessin.rayon = rayon;
    },
    Phaser: { Math: { Clamp: (v, min, max) => Math.min(max, Math.max(min, v)) } },
    deplacerCarre(joueur, dx, dy) {
      // Déplace le joueur en terrain libre.
      joueur.x += dx;
      joueur.y += dy;
    },
  }
);

function combatSpino(x, y) {
  // Remplace les dessins et les sons pour tester uniquement les déplacements et les zones.
  const effet = {};
  for (const nom of ["setCrop", "setFlipX", "setScale", "setAlpha", "setRotation", "setFrame", "setPosition"]) {
    effet[nom] = () => effet;
  }
  effet.setVisible = valeur => {
    // Mémorise le premier affichage pour détecter les avertissements au sol.
    effet.visible = valeur;
    return effet;
  };
  const boss = { x: 0, y: 0, base: 0, dessin: { fillStyle: Object, fillRect: Object }, effet, eau: effet, sprite: effet };
  const scene = { scale: { height: 690 }, joueur: { x, y }, dashRestant: 0, cameras: { main: { shake: Object } } };
  return { boss, scene };
}

test("le cri repousse une seule fois, sauf pendant le dash ou hors de portée", () => {
  // Compare deux fréquences d’affichage et un dash court au passage de l’onde.
  for (const delta of [10, 33]) {
    for (const [x, dash, fin] of [[150, false, 285], [150, true, 150], [450, false, 450]]) {
      const { boss, scene } = combatSpino(x, 0);
      for (let age = 0; age < 1550; age += delta) {
        boss.age = age;
        scene.dashRestant = dash && age >= 700 && age < 800 ? 50 : 0;
        rugirSpinosaure(scene, boss, delta);
      }
      assert.equal(boss.dessin.rayon, undefined);
      assert.ok(Math.abs(scene.joueur.x - fin) < 0.001);
    }
  }
});

test("la morsure annonce son couloir et une esquive latérale l’évite", () => {
  // Compare trois déplacements après le verrouillage de la cible.
  for (const [vitesse, esquive, attendu] of [[0, 0, true], [240, 0, true], [240, 120, false]]) {
    const { scene, boss } = combatSpino(200, 0);
    scene.joueur.marcheX = vitesse ? 1 : 0;
    scene.joueur.marcheY = 0;
    viserSpinosaure(scene, boss, "morsure");
    let touche = false;
    for (let age = 0; age <= 1200; age += 10) {
      boss.age = age;
      scene.joueur.x = 200 + vitesse * age / 1000;
      scene.joueur.y = esquive * age / 1000;
      touche = morsureSpinosaure(scene, boss, age) || touche;
      if (!boss.attaque.impact) assert.ok(!boss.effet.visible);
    }
    assert.equal(boss.dessin.couloir.largeur, 82);
    assert.equal(boss.dessin.couloir.longueur, boss.attaque.x + 90);
    assert.equal(touche, attendu);
  }
});

test("les griffes annoncent la diagonale avant de frapper une seule fois", () => {
  // Vérifie la préparation, le début de l’animation et le contact des griffes.
  const { scene, boss } = combatSpino(200, 0);
  viserSpinosaure(scene, boss, "griffes");
  boss.age = 690;
  assert.equal(griffesSpinosaure(scene, boss, 690), false);
  assert.equal(boss.dessin.couloir.largeur, 64);
  assert.equal(boss.dessin.couloir.longueur, 540);
  assert.equal(boss.dessin.couloir.angle, 0.75);
  assert.ok(!boss.effet.visible);
  boss.age = 710;
  assert.equal(griffesSpinosaure(scene, boss, 710), false);
  assert.ok(boss.effet.visible);
  boss.age = 770;
  assert.equal(griffesSpinosaure(scene, boss, 770), true);
  assert.equal(griffesSpinosaure(scene, boss, 780), false);
});

const { tournerSpino, gesteSpino } = runInNewContext(
  lireScripts("boss/animation-spinosaure") + `
({ tournerSpino, gesteSpino })`
);

test("le regard précède le bassin et la queue dans les virages", () => {
  // Le passage de 179° à -179° doit rester un petit virage vers la gauche.
  const depart = 179 * Math.PI / 180;
  const regard = tournerSpino(depart, -depart, 74, 16);
  const bassin = tournerSpino(depart, -depart, 138, 16);
  const queue = tournerSpino(depart, bassin, 245, 16);
  assert.ok(depart < queue && queue < bassin && bassin < regard && regard < Math.PI);
});

test("les bras alternent et la mâchoire se ferme au contact", () => {
  // Vérifie les poses au moment exact des dégâts pour les deux phases.
  for (const phase2 of [false, true]) {
    const { scene, boss } = combatSpino(200, 0);
    Object.assign(boss, { phase2, souffle: 0, foulee: 0, allure: 0 });
    for (const numero of [0, 1]) {
      viserSpinosaure(scene, boss, "griffes", numero);
      griffesSpinosaure(scene, boss, 0);
      boss.age = boss.attaque.contact - 135;
      assert.equal(gesteSpino(boss).arme, 1);
      boss.age += 135;
      assert.equal(gesteSpino(boss).bras, numero ? -1 : 1);
      assert.equal(gesteSpino(boss).frappe, 1);
    }
    viserSpinosaure(scene, boss, "morsure");
    morsureSpinosaure(scene, boss, 0);
    boss.age = boss.attaque.contact - 140;
    assert.equal(gesteSpino(boss).gueule, 1);
    boss.age += 140;
    assert.equal(gesteSpino(boss).gueule, 0);
  }
});

test("le tourbillon aspire hors dash et la morsure respecte le cercle annoncé", () => {
  // Compare une fuite à pied, un dash et les deux côtés du bord de la zone.
  for (const dash of [0, 100]) {
    const { scene, boss } = combatSpino(200, 0);
    boss.dessin.fillStyle = () => boss.dessin;
    boss.dessin.fillRect = Object;
    boss.eau = boss.effet;
    viserSpinosaure(scene, boss, "tourbillon");
    scene.joueur.x = 300;
    scene.dashRestant = dash;
    boss.age = 500;
    assert.equal(tourbillonSpinosaure(scene, boss, 500, 100), false);
    assert.equal(scene.joueur.x, dash ? 300 : 291);
    scene.joueur.x = 200 + boss.dessin.rayon + (dash ? 1 : -1);
    boss.age = 1700;
    assert.equal(tourbillonSpinosaure(scene, boss, 1700, 16), !dash);
    assert.equal(tourbillonSpinosaure(scene, boss, 1716, 16), false);
  }
});

test("l’étau garde un passage libre même quand il tourne", () => {
  // Vérifie chaque instant du croisement sur trois axes.
  for (const angle of [0, Math.PI / 2, -0.75]) {
    for (const distance of [200, 260, 320]) {
      const { scene, boss } = combatSpino(200 * Math.cos(angle), 200 * Math.sin(angle));
      boss.epines = { list: Array(16).fill(boss.effet), setVisible: Object };
      viserSpinosaure(scene, boss, "etau");
      scene.joueur.x = distance * Math.cos(angle);
      scene.joueur.y = distance * Math.sin(angle);
      let touche = false;
      for (let age = 0; age <= 2010; age += 17) {
        boss.age = age;
        touche = etauSpinosaure(scene, boss, age) || touche;
      }
      assert.equal(touche, distance === 200);
    }
  }
});

test("la percée de phase 2 frappe et repousse dès la sortie des crocs", () => {
  // Compare le centre, le bord et une esquive à deux tailles de sprite.
  for (const taille of [2.4, 3.6]) {
    for (const ecart of [0, 34 * taille - 1, 34 * taille + 1]) {
      const { scene, boss } = combatSpino(300, 0);
      boss.phase2 = true;
      boss.sprite.scaleY = taille;
      let cercles = 0;
      boss.dessin.fillCircle = boss.dessin.lineStyle = Object;
      boss.dessin.strokeCircle = (x, y, rayon) => {
        // Vérifie que seul le point de sortie est annoncé.
        cercles++;
        assert.deepEqual([x, y], [300, 0]);
        boss.dessin.rayon = rayon;
      };
      viserSpinosaure(scene, boss, "plongee");
      scene.joueur.y = ecart;
      boss.age = 1000;
      assert.equal(plongeeSpinosaure(scene, boss, 1000, 20), false);
      assert.equal(cercles, 1);
      assert.equal(boss.dessin.rayon, 34 * taille);
      assert.equal(boss.x + 52 * taille, 300);
      const dedans = ecart <= boss.dessin.rayon;
      for (let age = 1020; age < 1400; age += 20) {
        boss.age = age;
        assert.equal(plongeeSpinosaure(scene, boss, age, 20), dedans && age === 1020);
      }
      assert.equal(Math.round(scene.joueur.x - 300), ecart === 0 ? 135 : 0);
      assert.equal(Math.round(scene.joueur.y - ecart), dedans && ecart > 0 ? 135 : 0);
    }
  }
});

test("la gerbe se fait entendre une fois à la sortie de l’eau dans chaque phase", () => {
  // Un pas irrégulier vérifie que le son ne dépend pas d’une image précise.
  for (const phase2 of [false, true]) {
    const { boss, scene } = combatSpino(300, 0);
    boss.phase2 = phase2;
    boss.sprite.scaleY = 3;
    boss.dessin.fillCircle = boss.dessin.lineStyle = boss.dessin.strokeCircle = Object;
    const sons = [];
    scene.sonCombat = nom => {
      // Relève l’instant du son par rapport au début de la plongée.
      sons.push([nom, boss.age]);
    };
    viserSpinosaure(scene, boss, "plongee");
    const sortie = phase2 ? 1020 : 1070;
    for (boss.age = 17; boss.age < (phase2 ? 1620 : 1490); boss.age += 17) {
      plongeeSpinosaure(scene, boss, boss.age, 17);
    }
    assert.deepEqual(sons, [["spino-plongee", 0], ["spino-percee", Math.ceil(sortie / 17) * 17]]);
  }
});

test("chaque phase garde son cycle sans double morsure", () => {
  // Place le joueur à portée et demande au boss deux cycles complets.
  for (const phase2 of [false, true]) {
    const { boss, scene } = combatSpino(208, 0);
    boss.phase2 = phase2;
    boss.cycle = 0;
    const attendu = phase2
      ? ["tourbillon", "griffes", "etau", "plongee", "morsure"]
      : ["morsure", "griffes", "plongee"];
    for (const type of [...attendu, ...attendu]) {
      boss.age = 600;
      poursuivreSpino(scene, boss, 16);
      assert.equal(boss.attaque.type, type);
    }
  }
});

function esquivePossible(type, phase2, taille, depart, marche) {
  // Cherche une fuite à pied, sans dash, pour un joueur qui réagit 350 ms après l’annonce.
  const jouer = { morsure: morsureSpinosaure, griffes: griffesSpinosaure, plongee: plongeeSpinosaure,
    tourbillon: tourbillonSpinosaure, etau: etauSpinosaure }[type];
  for (let essai = 0; essai < 8 * 3; essai++) {
    const angle = Math.floor(essai / 3) * Math.PI / 4;
    const fuite = [300, 700, 1500][essai % 3];
    const { boss, scene } = combatSpino(depart, 0);
    const dessin = boss.dessin;
    for (const nom of ["fillCircle", "lineStyle", "strokeCircle", "lineBetween", "fillRect"]) dessin[nom] = () => dessin;
    dessin.fillStyle = () => dessin;
    boss.phase2 = phase2;
    boss.sprite.scaleY = taille;
    boss.epines = { list: Array(16).fill(boss.effet), setVisible: Object };
    const joueur = scene.joueur;
    joueur.marcheX = Math.cos(marche ?? 0) * (marche === null ? 0 : 1);
    joueur.marcheY = Math.sin(marche ?? 0) * (marche === null ? 0 : 1);
    viserSpinosaure(scene, boss, type);
    boss.attaque.duree = Infinity;
    let touche = false;
    for (boss.age = 16; boss.age <= boss.attaque.duree && !touche; boss.age += 16) {
      let x = joueur.marcheX;
      let y = joueur.marcheY;
      if (boss.age >= 350) {
        const enFuite = boss.age < 350 + fuite;
        x = enFuite ? Math.cos(angle) : 0;
        y = enFuite ? Math.sin(angle) : 0;
      }
      joueur.x += x * 240 * 0.016;
      joueur.y += y * 240 * 0.016;
      touche = jouer(scene, boss, boss.age, 16);
    }
    assert.ok(touche || boss.age > boss.attaque.contact, "l’attaque va jusqu’au coup");
    if (!touche) return true;
  }
  return false;
}

test("chaque attaque laisse le temps d’esquiver à pied, sans dash", () => {
  // Essaie le joueur immobile, qui fuit ou qui tourne autour du boss, près et loin du boss.
  const impossibles = [];
  for (const [phase2, types] of [[false, ["morsure", "griffes", "plongee"]],
    [true, ["tourbillon", "griffes", "etau", "plongee", "morsure"]]]) {
    for (const type of types) {
      for (const depart of [208, 330]) {
        for (const marche of [null, 0, Math.PI / 2]) {
          if (!esquivePossible(type, phase2, 3.6, depart, marche)) impossibles.push([type, phase2 ? 2 : 1, depart, marche].join(" "));
        }
      }
    }
  }
  assert.deepEqual(impossibles, []);
});
