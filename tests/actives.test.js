const { test } = require("node:test");
const assert = require("node:assert/strict");
const { lireScripts } = require("./sources.js");
const { runInNewContext } = require("node:vm");

const source = lireScripts("competences/competences", "competences/tirage", "ennemis/combat", "competences/actives");
function ignorer() {
  // Remplace uniquement le son et le dessin hors navigateur.
}
const jeu = runInNewContext(source + `
  ({ actives, equiperActive, lancerActive, avancerActives, memoriser, infligerDegatsJoueur, mettreAJourProjectiles })
`, {
  encaisserCoupBoss: ignorer, placerIcone: ignorer, sonActive: ignorer, sonImpact: ignorer, noteTirage: ignorer,
  dessinerActives: ignorer, dessinerBarreVie: ignorer,
});
function personnage(x, y) {
  // Fournit les propriétés utilisées par le combat et le rembobinage.
  return {
    x, y, pv: 10000, pvMax: 10000, displayWidth: 20, displayHeight: 20,
    setPosition(X, Y) {
      // Reproduit le déplacement immédiat de Phaser.
      this.x = X;
      this.y = Y;
    },
  };
}

function partie() {
  // Repart d’une scène vide pour chaque essai.
  const scene = {
    joueur: personnage(0, 0), ennemis: [], projectiles: [], equipees: [], casesActives: [],
    tempsSurvie: 0, historique: [], prochainSouvenir: 0, numeroTemps: 0,
    // Les tests historiques couvrent les effets complets au niveau 3.
    competences: Object.fromEntries(jeu.actives.map(carte => [carte.nom, 3])), recharges: {}, sorts: [], sound: {}, fantomes: [], armesActives: [],
    trace: { clear: ignorer }, telegraphes: { clear: ignorer }, scale: { width: 800, height: 600 },
  };
  for (let i = 0; i < 3; i++) {
    scene.casesActives.push({ style: { setProperty: Object }, classList: { toggle: Object }, firstElementChild: { style: {} }, lastElementChild: {} });
  }
  return scene;
}

test("les 66 924 affectations possibles de trois actives conservent les recharges et évitent les doublons", () => {
  // Parcourt 13 × 12 × 11 triplets ordonnés, 13 choix et trois touches.
  const scene = partie();
  const liste = jeu.actives;
  assert.equal(liste.length, 13);
  for (const carte of liste) scene.recharges[carte.nom] = carte.recharge * 1000;
  let essais = 0;
  for (const a of liste) for (const e of liste) for (const r of liste) {
    if (a === e || a === r || e === r) continue;
    for (const carte of liste) for (let place = 0; place < 3; place++) {
      scene.equipees = [a, e, r];
      const avant = scene.equipees.indexOf(carte);
      const ancienne = scene.equipees[place];
      jeu.equiperActive(scene, carte, place);
      assert.equal(scene.equipees[place], carte);
      if (avant >= 0) assert.equal(scene.equipees[avant], ancienne);
      assert.equal(new Set(scene.equipees).size, 3);
      assert.equal(scene.casesActives[place].lastElementChild.textContent, String(carte.recharge));
      essais++;
    }
  }
  assert.equal(essais, 66924);
});

test("sans cible le feu reste prêt, avec cible un seul lancement applique l’impact et six brûlures", () => {
  // Augmente la vitesse de recharge de 50 % et augmente les dégâts de 30 %.
  const scene = partie();
  const feu = jeu.actives[0];
  scene.competences = { [feu.nom]: 3, Concentration: 5, Amplification: 2 };
  jeu.lancerActive(scene, feu);
  assert.equal(scene.sorts.length, 0);
  const cible = personnage(50, 0);
  scene.ennemis.push(cible);
  jeu.lancerActive(scene, feu);
  jeu.lancerActive(scene, feu);
  assert.equal(scene.sorts.length, 1);
  jeu.avancerActives(scene, 100);
  assert.equal(cible.pv, 9856);
  jeu.avancerActives(scene, 2899);
  assert.equal(scene.recharges[feu.nom], 1501.5);
  jeu.avancerActives(scene, 1001);
  assert.equal(scene.recharges[feu.nom], 0);
  assert.ok(Math.abs(cible.pv - (10000 - 228 * 1.2)) < 1e-8);
  assert.equal(scene.sorts.length, 0);
});

test("Time Travel remonte quatre secondes, restaure les meilleurs PV et frappe une fois à l’écran", () => {
  // Vérifie aussi les deux limites temporelles et la cible juste hors écran.
  const scene = partie();
  const voyage = jeu.actives.find(carte => {
    // Sélectionne le voyage indépendamment de l’ordre du catalogue.
    return carte.nom === "Time Travel";
  });
  assert.equal(voyage.rang, 5);
  assert.equal(jeu.actives[11].rang, 4);
  const cible = personnage(410, 0);
  const dehors = personnage(411, 0);
  scene.ennemis.push(cible, dehors);
  for (let i = 0; i <= 90; i++) {
    scene.tempsSurvie = i * 50;
    scene.joueur.x = i;
    scene.joueur.pv = 100 - i;
    if (i < 90) jeu.memoriser(scene);
  }
  jeu.lancerActive(scene, voyage);
  jeu.avancerActives(scene, 1499);
  assert.ok(scene.rembobinage && scene.invincible);
  jeu.avancerActives(scene, 1);
  assert.equal(scene.rembobinage, false);
  assert.equal(scene.joueur.x, 10);
  assert.equal(scene.joueur.pv, 90);
  assert.equal(scene.sorts[0].soin, 80);
  assert.equal(scene.sorts[0].points.length, 6);
  jeu.infligerDegatsJoueur(scene.joueur, 100, 0, 0, 0, scene);
  assert.equal(scene.joueur.pv, 90);
  jeu.avancerActives(scene, 5149);
  const avant = cible.pv;
  const loin = dehors.pv;
  jeu.avancerActives(scene, 1);
  jeu.avancerActives(scene, 1050);
  assert.equal(cible.pv, avant - 3000);
  assert.equal(dehors.pv, loin);
  assert.equal(scene.invincible, false);
  assert.equal(scene.sorts.length, 0);
});

test("Arrêt du temps suspend les tirs ennemis pendant cinq secondes", () => {
  // Une fois l’effet terminé, le même projectile reprend sa trajectoire.
  const scene = partie();
  const tir = personnage(300, 0);
  Object.assign(tir, { vx: -100, vy: 0, distanceParcourue: 0 });
  scene.projectiles.push(tir);
  jeu.lancerActive(scene, jeu.actives[10]);
  jeu.avancerActives(scene, 4999);
  jeu.mettreAJourProjectiles(scene, 500, 4999);
  assert.equal(tir.x, 300);
  jeu.avancerActives(scene, 1);
  jeu.mettreAJourProjectiles(scene, 500, 5000);
  assert.equal(tir.x, 250);
});

test("le trou noir aspire puis frappe une seule fois jusqu’au bord de l’explosion", () => {
  // Place deux cibles à un pixel de part et d’autre de la limite avant la détonation.
  const scene = partie();
  const centre = personnage(200, 0);
  const bord = personnage(510, 0);
  const dehors = personnage(511, 0);
  scene.ennemis.push(centre, bord, dehors);
  jeu.lancerActive(scene, jeu.actives[8]);
  jeu.avancerActives(scene, 100);
  assert.equal(bord.x, 479);
  jeu.avancerActives(scene, 2899);
  assert.equal(bord.pv, 10000);
  bord.x = 480;
  dehors.x = 481;
  jeu.avancerActives(scene, 1);
  assert.equal(scene.sorts[0].impact, 3000);
  jeu.avancerActives(scene, 800);
  assert.deepEqual([centre.pv, bord.pv, dehors.pv], [9450, 9450, 10000]);
  assert.equal(scene.sorts.length, 0);
});

test("l’éclair frappe six cibles distinctes et les huit météorites touchent une cible isolée", () => {
  // Contrôle le nombre exact d’impacts avec des pas de temps différents.
  for (const pas of [16, 33, 100]) {
    const scene = partie();
    for (let i = 1; i <= 7; i++) scene.ennemis.push(personnage(i * 42, 0));
    jeu.lancerActive(scene, jeu.actives[2]);
    for (let t = 0; t < 1500; t += pas) jeu.avancerActives(scene, pas);
    assert.deepEqual(scene.ennemis.map(cible => cible.pv), [9900, 9910, 9920, 9930, 9940, 9950, 10000]);
    scene.ennemis = [personnage(100, 0)];
    jeu.lancerActive(scene, jeu.actives[5]);
    for (let t = 0; t < 3200; t += pas) jeu.avancerActives(scene, pas);
    assert.equal(scene.ennemis[0].pv, 10000 - 8 * 165);
  }
});

test("les météorites comptent les mêmes voisins en rangeant la horde par cases", () => {
  // Compare au parcours complet, avec des coordonnées négatives et une distance de 120 pixels pile.
  const { rangerParCases, compterVoisins } = runInNewContext(source + "\n({ rangerParCases, compterVoisins })");
  const horde = [personnage(-120, 0), personnage(0, 0), personnage(119, 0), personnage(120, 0)];
  for (let i = 0; i < 300; i++) horde.push(personnage((i * 137) % 1511 - 750, (i * 211) % 1303 - 650));
  const cases = rangerParCases(horde, 120);
  for (const centre of horde) {
    const attendu = horde.filter(autre => Math.hypot(autre.x - centre.x, autre.y - centre.y) < 120).length;
    assert.equal(compterVoisins(cases, 120, centre), attendu);
  }
});

test("la charge couvre trois couloirs et ne touche chaque ennemi qu’une fois", () => {
  // Place une quatrième cible juste à l’extérieur du front de la charge.
  const scene = partie();
  for (const y of [0, -160, 160, 161]) scene.ennemis.push(personnage(200, y));
  jeu.lancerActive(scene, jeu.actives[4]);
  for (let i = 0; i < 50; i++) jeu.avancerActives(scene, 20);
  assert.deepEqual(scene.ennemis.map(cible => cible.pv), [9760, 9760, 9760, 10000]);
  assert.equal(scene.ennemis[0].reculRestant, 350);
});

test("Apocalypse, Égide et Berserker se combinent avec trois durées indépendantes", () => {
  // L’explosion bénéficie de la rage et respecte le bord vertical de l’écran.
  const scene = partie();
  scene.ennemis.push(personnage(200, 300), personnage(200, 301));
  for (const index of [6, 7, 11]) jeu.lancerActive(scene, jeu.actives[index]);
  jeu.avancerActives(scene, 2299);
  assert.equal(scene.ennemis[0].pv, 10000);
  jeu.avancerActives(scene, 1);
  assert.deepEqual(scene.ennemis.map(cible => cible.pv), [7600, 10000]);
  assert.ok(scene.invincible && scene.rage);
  jeu.avancerActives(scene, 700);
  assert.ok(!scene.invincible && scene.rage);
  jeu.avancerActives(scene, 2000);
  assert.ok(!scene.rage);
});

test("le rembobinage suit le temps écoulé entre deux positions même sur des images irrégulières", () => {
  // La trajectoire reste continue à chaque milliseconde entre quatre relevés.
  const trajet = runInNewContext(source + "\ntrajetPasse");
  const passe = [0, 51, 117, 200].map(date => {
    // Simule une vitesse constante dans les deux directions.
    return { date, x: date * 2, y: 200 - date };
  });
  for (let t = 0; t <= 200; t++) {
    const point = trajet(passe, t / 200);
    assert.ok(Math.abs(point.x - 2 * t) < 1e-8);
    assert.ok(Math.abs(point.y - (200 - t)) < 1e-8);
  }
  assert.equal(trajet([passe[0]], 1).x, 0);
});

test("les trois sorts mobiles suivent la marche, le dash et le regard à l’arrêt", () => {
  // L’ennemi à droite ne doit jamais détourner les sorts vers lui.
  for (const index of [0, 3, 4]) {
    const scene = partie();
    scene.ennemis.push(personnage(400, 0));
    const joueur = scene.joueur;
    joueur.marcheX = -1;
    joueur.marcheY = -1;
    jeu.lancerActive(scene, jeu.actives[index]);
    assert.equal(scene.sorts[0].angle, -3 * Math.PI / 4);
    scene.recharges = {};
    scene.dashRestant = 50;
    scene.dashX = 0;
    scene.dashY = 1;
    jeu.lancerActive(scene, jeu.actives[index]);
    assert.equal(scene.sorts[1].angle, Math.PI / 2);
    scene.dashRestant = 0;
    joueur.marcheX = joueur.marcheY = 0;
    joueur.regardX = 0;
    joueur.regardY = -1;
    scene.recharges = {};
    jeu.lancerActive(scene, jeu.actives[index]);
    assert.equal(scene.sorts[2].angle, -Math.PI / 2);
    joueur.regardY = 0;
    joueur.flipX = true;
    scene.recharges = {};
    jeu.lancerActive(scene, jeu.actives[index]);
    assert.equal(scene.sorts[3].angle, Math.PI);
  }
});

test("la boule de feu continue tout droit et explose sur le premier ennemi rencontré", () => {
  // Change de direction après le lancement et simule une image longue.
  const scene = partie();
  scene.joueur.marcheX = 1;
  scene.joueur.marcheY = 0;
  scene.ennemis.push(personnage(-50, 0), personnage(480, 0), personnage(240, 0));
  jeu.lancerActive(scene, jeu.actives[0]);
  scene.joueur.marcheX = -1;
  jeu.avancerActives(scene, 100);
  assert.equal(scene.sorts[0].x, 72);
  jeu.avancerActives(scene, 700);
  assert.deepEqual(scene.ennemis.map(cible => cible.pv), [10000, 10000, 9880]);
});

test("l’éclair vise devant puis peut rebondir derrière et les sorts ciblés se rabattent sur le plus proche", () => {
  // Compare une cible devant et deux derrière, puis retire celle de devant.
  for (const devant of [true, false]) {
    const scene = partie();
    scene.ennemis.push(personnage(-90, 0), personnage(-40, 0));
    if (devant) scene.ennemis.push(personnage(200, 0));
    const premier = devant ? 200 : -40;
    jeu.lancerActive(scene, jeu.actives[2]);
    jeu.lancerActive(scene, jeu.actives[5]);
    jeu.lancerActive(scene, jeu.actives[8]);
    // Retire le trou noir avant que son attraction déplace les cibles du test.
    assert.equal(scene.sorts.pop().x, premier);
    jeu.avancerActives(scene, 150);
    assert.equal(scene.sorts[0].points[0].x, premier);
    assert.equal(scene.sorts[0].points[1].x, devant ? -40 : -90);
    assert.equal(scene.sorts[1].points[0].x, premier);
  }
});

test("la tornade avance de 340 pixels par seconde pendant 2,6 secondes", () => {
  // Garde la cible à distance pour isoler le déplacement de la tornade.
  const scene = partie();
  scene.ennemis.push(personnage(1500, 0));
  jeu.lancerActive(scene, jeu.actives[3]);
  jeu.avancerActives(scene, 1000);
  assert.equal(scene.sorts[0].x, 340);
  jeu.avancerActives(scene, 1599);
  assert.equal(scene.sorts.length, 1);
  jeu.avancerActives(scene, 1);
  assert.equal(scene.sorts.length, 0);
});

test("la tornade blesse le boss sans le déplacer et attire les ennemis ordinaires", () => {
  // Les deux cibles sont à portée du premier impact.
  const scene = partie();
  const boss = Object.assign(personnage(100, 40), { estBoss: true, etat: "combat" });
  const ennemi = personnage(100, -40);
  scene.ennemis.push(boss, ennemi);
  jeu.lancerActive(scene, jeu.actives[3]);
  jeu.avancerActives(scene, 100);
  assert.deepEqual([boss.x, boss.y], [100, 40]);
  assert.equal(boss.pv, 9960);
  assert.ok(ennemi.x < 100);
});

test("un sort cumule ses impacts contre un boss jusqu’à 30 % de ses PV", () => {
  // Les dégâts bloqués ne consomment pas la limite, les prochains lancements sont indépendants.
  const frapper = runInNewContext(source + "\nfrapperParSort", { encaisserCoupBoss: ignorer });
  const boss = { estBoss: true, pv: 1200, pvMax: 1200, etat: "enrage" };
  const scene = { ennemis: [boss], rage: true };
  const sort = { puissance: 2 };
  frapper(scene, sort, boss, 3000);
  assert.equal(boss.pv, 1200);
  boss.etat = "combat";
  frapper(scene, sort, boss, 50);
  assert.equal(boss.pv, 1000);
  frapper(scene, sort, boss, 3000);
  frapper(scene, sort, boss, 100);
  assert.equal(boss.pv, 840);
  frapper(scene, { puissance: 1 }, boss, 1200);
  assert.equal(boss.pv, 480);
});

test("l’éclair inflige la moitié des dégâts sur un boss à chaque position de la chaîne", () => {
  // Le boss ne réduit pas les impacts suivants sur les ennemis ordinaires.
  for (const Amplification of [0, 2]) {
    for (let position = 0; position < 6; position++) {
      const scene = partie();
      scene.competences.Amplification = Amplification;
      for (let i = 1; i <= 6; i++) scene.ennemis.push(personnage(i * 42, 0));
      scene.ennemis[position].estBoss = true;
      const eclair = jeu.actives.find(carte => carte.nom === "Éclair en chaîne");
      jeu.lancerActive(scene, eclair);
      assert.equal(scene.recharges[eclair.nom], 8000);
      for (let t = 0; t < 1500; t += 50) jeu.avancerActives(scene, 50);
      for (const [i, cible] of scene.ennemis.entries()) {
        const base = (100 - 10 * i) * (1 + Amplification * .10);
        assert.equal(cible.pv, 10000 - (i === position ? base / 2 : base));
      }
    }
  }
});
