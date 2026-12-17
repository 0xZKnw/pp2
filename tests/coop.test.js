const { test } = require("node:test");
const assert = require("node:assert/strict");
const { runInNewContext } = require("node:vm");
const { lireScripts } = require("./sources.js");

const jeu = {
  document: { getElementById: Object, querySelectorAll: Array },
};
runInNewContext(lireScripts("ennemis/bestiaire", "ennemis/opti", "ennemis/combat", "boss/boss", "coop/duo", "coop/partie"), jeu);

test("Secours à 90 px inclus, 3 secondes entières et une seule fois par personne", () => {
  // Croise les huit conditions d’interruption avec les deux côtés du seuil de temps.
  for (let masque = 0; masque < 256; masque++) {
    for (const delta of [9, 10, 11]) {
      const aide = {
        x: 0, y: 0, pv: masque & 1 ? 0 : 1, touche: masque & 2,
        enDash: masque & 4, marcheX: masque & 8, marcheY: masque & 16,
      };
      const cible = { x: masque & 32 ? 91 : 90, y: 0, pv: 0, pvMax: 125, aTerre: true, releve: !!(masque & 64) };
      const temps = jeu.avancerSecours(aide, cible, !(masque & 128), 2990, delta, 9000);
      const succes = masque === 0 && delta >= 10;
      assert.equal(temps, masque === 0 && delta === 9 ? 2999 : 0);
      assert.equal(cible.pv, succes ? 38 : 0);
      assert.equal(cible.aTerre, !succes);
      assert.equal(cible.prochainDegat, succes ? 10200 : undefined);
      if (succes) {
        cible.pv = 0;
        cible.aTerre = true;
        jeu.avancerSecours(aide, cible, true, 0, 3000, 20000);
        assert.equal(cible.pv, 0);
      }
    }
  }
});

test("Effets de la coop sur la vie et les dégâts, sans modifier le mode Normal", () => {
  // Le premier rat vaut 15 PV et inflige 6 dégâts en solo, le premier mini-boss vaut 1200 PV.
  for (const coop of [false, true]) {
    const scene = { coop, ennemis: [], vague: { numero: 1, total: 2000 } };
    const rat = jeu.creerEnnemi(scene, runInNewContext("rat", jeu), 0, 0);
    assert.equal(rat.pvMax, coop ? 30 : 15);
    assert.equal(rat.pv, rat.pvMax);
    const joueur = { x: 0, y: 0, pv: 100 };
    jeu.infligerDegatsJoueur(joueur, rat.degats, 0, 0, 0, scene);
    assert.equal(joueur.pv, coop ? 91 : 94);
    scene.vague = { numero: 5, miniBoss: true };
    assert.equal(jeu.vieBoss(scene), coop ? 2400 : 1200);
    scene.vague = { numero: 10, boss: true };
    assert.equal(jeu.vieBoss(scene), coop ? 4400 : 2200);
    jeu.infligerDegatsJoueur(joueur, jeu.degatsBoss(scene, 25), 0, 0, 1000, scene);
    assert.equal(joueur.pv, coop ? 53 : 69);
  }
});

test("Le cœur de victoire soigne à 1 400 ms sans réanimer un joueur à terre", () => {
  // Vérifie le solo et les quatre combinaisons de joueurs debout en duo.
  const contexte = { dessinerBarreVie: Object };
  runInNewContext(lireScripts("boss/boss"), contexte);
  for (const masque of [null, 0, 1, 2, 3]) {
    const joueur = { x: 0, y: 0, pvMax: 100, pv: masque & 1 ? 0 : 20, aTerre: !!(masque & 1) };
    const invite = { pvMax: 125, pv: masque & 2 ? 0 : 30, aTerre: !!(masque & 2) };
    const scene = { joueur, cameras: { main: { worldView: { width: 800, height: 640 } } } };
    if (masque !== null) {
      scene.coop = true;
      scene.membres = [joueur, invite];
    }
    const coeur = { setPosition: Object, setAlpha: Object };
    const boss = { active: true, recompense: { coeur, temps: 0, orbes: [], x: 0, y: 0 } };
    contexte.animerRecompenseBoss(scene, boss, 1399);
    assert.equal(joueur.pv, joueur.aTerre ? 0 : 20);
    assert.equal(invite.pv, invite.aTerre ? 0 : 30);
    contexte.animerRecompenseBoss(scene, boss, 1);
    assert.equal(joueur.pv, joueur.aTerre ? 0 : 100);
    assert.equal(invite.pv, masque === null ? 30 : invite.aTerre ? 0 : 125);
  }
});

test("Une balle traverse un joueur à terre et atteint son allié une seule fois", () => {
  // Vérifie aussi que le choix de cible ignore le joueur le plus proche quand il tombe.
  const un = { x: 0, y: 0, pv: 1, prochainDegat: 0, displayWidth: 64, displayHeight: 96 };
  const deux = { ...un, x: 18, pv: 100 };
  const balle = { x: -10, y: 0, vx: 100, vy: 0, width: 5, height: 5, degats: 10, distanceParcourue: 0, destroy() {
    // Mémorise le retrait du projectile.
    this.retiree = true;
  } };
  const scene = { coop: true, joueur: un, membres: [un, deux], projectiles: [balle] };
  assert.equal(jeu.cibleDuo(scene, balle), un);
  un.aTerre = true;
  un.pv = 0;
  assert.equal(jeu.cibleDuo(scene, balle), deux);
  jeu.mettreAJourProjectiles(scene, 100, 500);
  assert.equal(balle.x, 0);
  assert.equal(balle.retiree, true);
  assert.equal(deux.pv, 85);
  assert.equal(scene.projectiles.length, 0);
});

test("Les touches distantes ne peuvent changer ni la vitesse ni la vie", () => {
  // Rejette les directions impossibles et garde une pression brève entre deux images.
  const touches = { x: 0, y: 0 };
  for (const x of [-2, 0.1, 2, NaN, "1", null, Infinity]) {
    jeu.recevoirCommandes(touches, { x, y: 1, dash: true, soin: true }, 50);
    assert.deepEqual(touches, { x: 0, y: 0 });
  }
  jeu.recevoirCommandes(touches, { x: 1, y: -1, pv: 999, dash: true }, 100);
  jeu.recevoirCommandes(touches, { x: 1, y: -1, dash: false, soin: "oui" }, 105);
  assert.deepEqual(touches, { x: 1, y: -1, date: 105, dash: true, soin: false });
});

test("Le passage du relais au direct ne rejoue pas les anciennes commandes", () => {
  // Essaie les 64 suites de trois numéros entre 0 et 3, doublons et retards compris.
  const recus = [];
  const session = {
    recevoir(message) {
      // Note seulement les commandes réellement livrées.
      recus.push(message.numero);
    },
  };
  const salon = { ...jeu, performance, session };
  runInNewContext(lireScripts("coop/salon") + "\nliaison = session;", salon);
  for (let suite = 0; suite < 64; suite++) {
    session.dernierRecu = 0;
    recus.length = 0;
    let maximum = 0;
    for (let i = 0; i < 3; i++) {
      const numero = (suite >> (i * 2)) & 3;
      const avant = recus.length;
      salon.recevoirDuo(session, JSON.stringify({ type: "touches", numero }));
      assert.equal(recus.length, avant + Number(numero > maximum));
      maximum = Math.max(maximum, numero);
      assert.equal(session.dernierRecu, maximum);
    }
  }
  const avant = recus.length;
  for (const texte of ["{", "null", '{"type":"touches","numero":4.5}', '{"type":"touches","numero":"5"}']) {
    salon.recevoirDuo(session, texte);
  }
  salon.recevoirDuo({ ...session }, '{"type":"touches","numero":10}');
  session.fin = true;
  salon.recevoirDuo(session, '{"type":"touches","numero":11}');
  assert.equal(recus.length, avant);
});
