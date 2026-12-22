const { test } = require("node:test");
const assert = require("node:assert/strict");
const { lireScripts } = require("./sources.js");
const { runInNewContext } = require("node:vm");

const Phaser = {
  Math: { Angle: { RotateTo: (angle, cible) => cible } },
  Geom: {
    Line: class {
      static SetToAngle(ligne, x, y, angle, longueur) {
        // Retient les deux bouts de l’arme.
        Object.assign(ligne, { x1: x, y1: y, x2: x + longueur * Math.cos(angle), y2: y + longueur * Math.sin(angle) });
      }
    },
    Rectangle: { Inflate() {} },
    Intersects: {
      LineToRectangle(ligne, zone) {
        // Cherche le point de l’arme le plus proche du centre de la cible.
        for (let i = 0; i <= 40; i++) {
          const x = ligne.x1 + (ligne.x2 - ligne.x1) * i / 40;
          const y = ligne.y1 + (ligne.y2 - ligne.y1) * i / 40;
          if (Math.hypot(x - zone.x, y - zone.y) <= 12) return true;
        }
        return false;
      },
    },
  },
};
const source = lireScripts("competences/gacha", "armes/epee", "armes/choregraphie", "armes/double-hache", "armes/lame-chaos", "armes/langue-dragon", "armes/queue-dragon", "armes/batte", "armes/pistolet", "armes/mitraillette", "armes/rpg",
  "armes/catalogue", "joueur/repos", "ennemis/combat");
const jeu = runInNewContext(source + `
  vitessePivot = 0;
  dessinerTrace = animerBatte = noteBoss = animerCercle = Object;
  blesserEnnemi = function (ennemi, degats, scene, melee, impact) {
    // Note le numéro du coup avec ses dégâts, sans jouer la mort.
    ennemi.coups.push({ combo: scene.coupCombo, degats, projete: impact.projete });
    return false;
  };
  ({ animerEpee, angleBatte, dureeCoupActuel, deplacerEnnemis, catalogueArmes, armesParId, tempsBatte, dureeCoup })`,
  { Phaser, vitessePivot: 0, dessinerTrace: 0, noteBoss: 0, animerCercle: 0, deplacerCarre: 0 });

function cible(x, y) {
  // Remplace un monstre par un point avec une petite zone de contact.
  return { x, y, coups: [], getBounds: () => ({ x, y }) };
}

function sceneDeTest(id = "batte") {
  // Place la cible la plus proche à droite du joueur.
  return {
    lameEquipee: jeu.armesParId.get(id), tempsCoup: 0, sensCoup: 1, coupCombo: 0, coupLame: 0, visee: 0, competences: {},
    joueur: { x: 0, y: 0 }, ennemis: [cible(60, 0)], projectiles: [], poussieres: [], epee: { setDepth() {} },
  };
}

test("le geste de la batte s’enchaîne sans saut et balaie au moins 180 degrés", () => {
  // Suit chaque milliseconde des trois coups, pour toute la famille.
  for (const arme of jeu.catalogueArmes) {
    if (arme.famille !== "batte") continue;
    const scene = sceneDeTest(arme.id);
    const bord = arme.arc ?? Math.PI / 2;
    for (scene.coupCombo = 0; scene.coupCombo < 3; scene.coupCombo++) {
      const duree = jeu.dureeCoupActuel(scene);
      const geste = jeu.tempsBatte(scene);
      assert.ok(Math.abs(jeu.angleBatte(scene, 0) + bord) < 1e-9);
      assert.ok(Math.abs(jeu.angleBatte(scene, duree) - bord) < 1e-9);
      assert.ok(jeu.angleBatte(scene, geste.arme * duree) <= -bord);
      assert.ok(jeu.angleBatte(scene, geste.fin * duree) >= bord);
      for (let temps = 1; temps <= duree; temps++) {
        assert.ok(Math.abs(jeu.angleBatte(scene, temps) - jeu.angleBatte(scene, temps - 1)) < .2, arme.id);
      }
      if (arme.id !== "poings") assert.ok(bord >= Math.PI / 2, arme.id);
    }
  }
});

test("chaque coup touche une seule fois devant et sur les côtés, jamais dans le dos", () => {
  // Compare des images rapides, normales et lentes pendant un combo entier.
  for (const pas of [4, 16, 45]) {
    const scene = sceneDeTest();
    const devant = scene.ennemis[0];
    const cotes = [cible(0, 90), cible(0, -90)];
    const dos = cible(-100, 0);
    scene.ennemis.push(...cotes, dos);
    for (let temps = 0; temps < 2590; temps += pas) jeu.animerEpee(scene, pas);
    for (const touche of [devant, ...cotes]) {
      assert.deepEqual(touche.coups.map(coup => coup.combo), [0, 1, 2]);
      assert.deepEqual(touche.coups.map(coup => coup.degats), [45, 45, 68]);
      assert.deepEqual(touche.coups.map(coup => coup.projete), [false, false, true]);
    }
    assert.equal(dos.coups.length, 0);
  }
});

test("la batte frappe plus lentement que l’épée et arme son troisième coup plus longtemps", () => {
  // Compte les coups commencés pendant le même temps.
  const batte = sceneDeTest();
  const epee = sceneDeTest("epee");
  for (let temps = 0; temps < 5200; temps += 10) {
    jeu.animerEpee(batte, 10);
    jeu.animerEpee(epee, 10);
  }
  assert.equal(batte.coupLame, 6);
  assert.equal(epee.coupLame, 10);
  assert.ok(epee.ennemis[0].coups.every(coup => !coup.projete));
});

test("le troisième coup projette bien plus loin que les deux premiers", () => {
  // Mesure la course réelle avec la fonction qui déplace les ennemis.
  function course(coup, bourrasque) {
    // Frappe une fois puis laisse l’ennemi finir son recul.
    const scene = sceneDeTest();
    scene.coupCombo = coup;
    if (bourrasque) scene.competences.Bourrasque = 1;
    const ennemi = scene.ennemis[0];
    while (!ennemi.coups.length) jeu.animerEpee(scene, 10);
    assert.equal(Boolean(ennemi.projection), coup === 2);
    ennemi.vitesse = 0;
    const vitesses = [];
    while (ennemi.reculRestant > 0) {
      const avant = ennemi.x;
      jeu.deplacerEnnemis([ennemi], scene.joueur, 10, [], scene, 0);
      vitesses.push(ennemi.x - avant);
    }
    if (coup === 2) assert.ok(vitesses[0] > 4 * vitesses.at(-1));
    return Math.round(ennemi.x - 60);
  }
  assert.equal(course(0), 43);
  assert.equal(course(1), 43);
  assert.equal(course(2), 162);
  assert.equal(course(2, true), 162);
});

test("la cible peut changer pendant la préparation mais plus pendant le balayage", () => {
  // Place un ennemi encore plus proche derrière le joueur à deux moments du coup.
  const scene = sceneDeTest();
  jeu.animerEpee(scene, 50);
  scene.ennemis.push(cible(-30, 0));
  jeu.animerEpee(scene, 10);
  assert.equal(scene.visee, Math.PI);
  while (scene.tempsCoup < jeu.tempsBatte(scene).arme * jeu.dureeCoup) jeu.animerEpee(scene, 10);
  scene.ennemis.pop();
  jeu.animerEpee(scene, 10);
  assert.equal(scene.visee, Math.PI);
});
