const { test } = require("node:test");
const assert = require("node:assert/strict");
const { runInNewContext } = require("node:vm");
const { lireScripts } = require("./sources.js");

const jeu = {
  document: { getElementById: Object, querySelectorAll: Array },
  forceEquipement: () => 0, // Aucune arme : les boss gardent les PV d’un équipement ordinaire.
};
runInNewContext(lireScripts("competences/competences", "ennemis/bestiaire", "ennemis/opti", "ennemis/combat", "boss/boss", "coop/duo", "coop/partie"), jeu);

test("Secours à 90 px inclus, 2,5 secondes entières et une seule fois par personne", () => {
  // Croise les huit conditions d’interruption avec les deux côtés du seuil de temps.
  for (let masque = 0; masque < 256; masque++) {
    for (const delta of [9, 10, 11]) {
      const aide = {
        x: 0, y: 0, pv: masque & 1 ? 0 : 1, touche: masque & 2,
        enDash: masque & 4, marcheX: masque & 8, marcheY: masque & 16,
      };
      const cible = { x: masque & 32 ? 91 : 90, y: 0, pv: 0, pvMax: 125, aTerre: true, releve: !!(masque & 64) };
      const temps = jeu.avancerSecours(aide, cible, !(masque & 128), 2490, delta, 9000);
      const succes = masque === 0 && delta >= 10;
      assert.equal(temps, masque === 0 && delta === 9 ? 2499 : 0);
      assert.equal(cible.pv, succes ? 38 : 0);
      assert.equal(cible.aTerre, !succes);
      assert.equal(cible.prochainDegat, succes ? 10200 : undefined);
      if (succes) {
        cible.pv = 0;
        cible.aTerre = true;
        jeu.avancerSecours(aide, cible, true, 0, 2500, 20000);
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
    assert.equal(jeu.vieBoss(scene), coop ? 4726 : 2363);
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
  const deux = { ...un, x: 12, pv: 100 };
  const balle = { x: -10, y: 0, vx: 100, vy: 0, displayWidth: 5, displayHeight: 5, degats: 10, distanceParcourue: 0, destroy() {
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

test("Les deux voix accordent un seul bonus, sans tirage en cas d’accord", () => {
  // Croise les neuf paires de cartes, les deux ordres d’arrivée et les bords du tirage.
  const voteDuo = {};
  runInNewContext(lireScripts("coop/vote"), voteDuo);
  for (let un = 0; un < 3; un++) {
    for (let deux = 0; deux < 3; deux++) {
      for (const premier of [0, 1]) {
        for (const tirage of [0, .499999, .5, .999999]) {
          let appels = 0;
          function hasard() {
            // Compte les tirages réellement effectués par l’hôte.
            appels++;
            return tirage;
          }
          const choix = [un, deux];
          const vote = { cartes: ["Sprint", "Vitalité", "Puissance"], votes: [null, null], resultat: null, appliquer: Object };
          for (const invalide of [-1, 3, 1.5, "1", null, NaN]) {
            assert.equal(voteDuo.enregistrerVote(vote, premier, invalide, hasard), false);
          }
          assert.ok(voteDuo.enregistrerVote(vote, premier, choix[premier], hasard));
          assert.equal(vote.resultat, null);
          assert.equal(voteDuo.enregistrerVote(vote, premier, 2, hasard), false);
          assert.ok(voteDuo.enregistrerVote(vote, 1 - premier, choix[1 - premier], hasard));
          assert.equal(vote.resultat, tirage < .5 ? un : deux);
          assert.equal(voteDuo.enregistrerVote(vote, 0, 1, hasard), false);
          assert.equal(appels, un === deux ? 0 : 1);
        }
      }
    }
  }
});

test("J2 affiche son pas avant la réponse de J1 puis se recale et s’arrête à terre", () => {
  // Le mouvement diagonal reste à 240 pixels par seconde, sans pouvoir modifier les PV ou la position reçue.
  const position = { x: 0, y: 0, set(x, y) {
    // Reproduit le déplacement du point suivi par Phaser.
    this.x = x;
    this.y = y;
  } };
  const deux = { x: 0, y: 0 };
  const etat = { joueurs: [{ x: 300, y: 40 }, deux], age: 0, envoi: 500, vitesse: 240 };
  const scene = { joueur: position, coop: { changement: 550 }, etatInvite: etat, reception: 550 };
  jeu.anticiperPas(scene, 1, 1, 20, 570);
  assert.ok(Math.abs(Math.hypot(position.x, position.y) - 4.8) < .001);
  assert.equal(deux.x, 0);
  for (let i = 0; i < 20; i++) jeu.anticiperPas(scene, 1, 1, 20, 800 + i * 20);
  assert.equal(position.x, 0);
  deux.aTerre = true;
  jeu.anticiperPas(scene, 1, 1, 16, 1300);
  assert.equal(position.x, 0);
  deux.releve = true;
  jeu.anticiperPas(scene, 1, 1, 16, 1316);
  assert.equal(position.x, 300);
});

test("Le bonus Seconde vie est disponible une fois pour chaque membre du duo", () => {
  // Un coup fatal sur J1 ne consomme pas la protection de J2.
  const scene = { coop: true, competences: { "Seconde vie": 1 } };
  for (const numero of [1, 2]) {
    const membre = { numero, x: 0, y: 0, pv: 30, pvMax: 110 };
    jeu.infligerDegatsJoueur(membre, 100, 0, 0, 0, scene);
    assert.equal(membre.pv, 28);
    jeu.infligerDegatsJoueur(membre, 100, 0, 0, 2000, scene);
    assert.equal(membre.pv, 0);
  }
});
