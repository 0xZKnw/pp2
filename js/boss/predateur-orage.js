// L’orage du Prédateur. Il éclate quand le Prédateur perd la moitié de sa vie, puis il monte avec sa colère.
// Autour du nid, la foudre est un décor. Dans le nid, elle blesse : elle est toujours annoncée au sol.
const FOUDRE = { annonce: 1150, zone: [84, 54], duree: 260, suite: 520 }; // Durées en millisecondes. suite : temps entre deux éclairs d’une même attaque.
const ORAGE = { depart: 0.62, ciel: [13000, 7500] }; // Force au début de sa furie, puis temps entre deux éclairs du ciel, du plus calme au plus violent.
const FOUDRE_BLEU = 0x8fc8ff;

function forceOrage(boss) {
  // Donne la force de l’orage, de 0 à 1. Elle suit la vie perdue depuis le début de sa furie.
  if (!boss.finale) return 0;
  return ORAGE.depart + (1 - ORAGE.depart) * (1 - Math.min(1, 2 * boss.pv / boss.pvMax));
}

function mouvementReduit() {
  // Dit si le joueur a demandé moins d’animations dans son système : les éclairs sont alors plus rares et plus pâles.
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function avancerTempete(scene, boss, delta) {
  // Fait vivre l’orage : surtout le vent, puis quelques éclairs lointains.
  const { arene, colosse } = boss;
  arene.orage = (arene.orage || 0) + (forceOrage(boss) - (arene.orage || 0)) * (1 - Math.exp(-delta / 900));
  const { orage } = arene;
  accelererMusique(orage);
  dessinerCielOrage(scene, boss, delta);
  avancerVent(scene, boss, delta);
  for (const eclair of arene.eclairs ??= []) tracerEclair(eclair.fond ? colosse.fond : boss.air, eclair, delta);
  arene.eclairs = arene.eclairs.filter((eclair) => eclair.age < FOUDRE.duree);
  // Le tonnerre arrive un peu après la lumière.
  arene.tonnerre = (arene.tonnerre || []).filter((coup) => {
    coup.attente -= delta;
    if (coup.attente > 0) return true;
    scene.sonCombat?.("predateurTonnerre", coup.vitesse);
    scene.cameras.main.shake(260, 0.004 + 0.005 * coup.force);
    return false;
  });
  if (orage < 0.2 || boss.cinematique) return;
  arene.foudre -= delta;
  if (arene.foudre > 0) return;
  const [calme, violent] = ORAGE.ciel;
  arene.foudre = (calme + (violent - calme) * orage) * (0.7 + 0.6 * Math.random()) * (mouvementReduit() ? 3 : 1);
  frapperForet(scene, boss);
}

function accelererMusique(orage) {
  // La musique de la tempête accélère avec lui, jusqu’à 12 % plus vite. Elle monte aussi un peu vers l’aigu.
  const vitesse = 1 + 0.02 * Math.round(6 * Math.max(0, orage - ORAGE.depart) / (1 - ORAGE.depart));
  const { son } = musiquePredateur3;
  if (son.playbackRate === vitesse) return;
  son.preservesPitch = false;
  son.playbackRate = vitesse;
}

function dessinerCielOrage(scene, boss, delta) {
  // Pendant un éclair, le sol devient pâle derrière la bête : sa silhouette noire se découpe.
  const { arene, colosse } = boss;
  const fond = colosse.fond.clear();
  arene.lueur = Math.max(0, (arene.lueur || 0) - delta / 300);
  if (arene.lueur <= 0) return;
  const { x, y, width, height } = scene.cameras.main.worldView;
  fond.fillStyle(0xb8d8f0, 0.5 * arene.lueur).fillRect(x - 60, y - 60, width + 120, height + 120);
}

function cheminEclair(x, y, haut) {
  // Prépare une ligne brisée qui descend du ciel jusqu’au sol, avec quelques branches.
  const principal = [{ x, y }];
  let cote = x;
  for (let niveau = y - 60; niveau > y - haut; niveau -= 50 + 40 * Math.random()) {
    cote += (Math.random() - 0.5) * 110;
    principal.push({ x: cote, y: niveau });
  }
  const branches = [];
  for (let i = 2; i < principal.length; i += 2) {
    const sens = Math.random() < 0.5 ? -1 : 1;
    const branche = [principal[i]];
    for (let k = 1; k < 4; k++) branche.push({ x: branche[k - 1].x + sens * (20 + 50 * Math.random()), y: branche[k - 1].y + 20 + 40 * Math.random() });
    branches.push(branche);
  }
  return { principal, branches, age: 0 };
}

function tracerEclair(dessin, eclair, delta) {
  // Dessine l’éclair en marches de pixels. Il s’allume, s’éteint une image, puis revient plus fin.
  eclair.age += delta;
  const p = eclair.age / FOUDRE.duree;
  if (p >= 1 || (p > 0.28 && p < 0.42)) return;
  const force = p < 0.28 ? 1 : 0.6;
  for (const [ligne, taille] of [[eclair.principal, 1], ...eclair.branches.map((branche) => [branche, 0.5])]) {
    const marches = enMarches(ligne, PIXEL_SOL, false);
    dessin.lineStyle(20 * taille * force, FOUDRE_BLEU, 0.4 * force).strokePoints(marches);
    dessin.lineStyle(8 * taille * force, 0xf4fbff, force).strokePoints(marches);
  }
}

function illuminer(boss, force) {
  // Éclaire tout le nid un court instant.
  const douceur = mouvementReduit() ? 0.4 : 1;
  boss.arene.lueur = Math.max(boss.arene.lueur || 0, force * douceur);
  boss.eclair = Math.max(boss.eclair, 0.22 * force * douceur);
  boss.eclairCouleur = 0xbfdcf0;
}

function frapperForet(scene, boss) {
  // La foudre tombe dans la forêt, derrière la bête. Plus elle est proche, plus le tonnerre arrive vite.
  const { arene } = boss;
  const x = arene.x + (Math.random() * 2 - 1) * 1150;
  const y = arene.y - NID.y * Math.sqrt(Math.max(0.1, 1 - ((x - arene.x) / 1300) ** 2)) - 30;
  arene.eclairs.push({ ...cheminEclair(x, y, 900), fond: true });
  illuminer(boss, 0.4);
  arene.tonnerre.push({ attente: 90 + 420 * Math.random(), vitesse: 0.8 + 0.3 * Math.random(), force: arene.orage });
}

function lancerFoudre(boss, nombre) {
  // Prépare les éclairs d’une attaque : un sur deux vise le joueur, les autres tombent au hasard.
  for (let i = 0; i < nombre; i++) boss.colosse.foudres.push({ attente: i * FOUDRE.suite, vise: i % 2 === 0, temps: 0 });
}

function avancerFoudres(scene, boss, delta, temps) {
  // Montre au sol où la foudre va tomber, puis la fait frapper.
  const { colosse, arene, dessin } = boss;
  const [rx, ry] = FOUDRE.zone;
  colosse.foudres = colosse.foudres.filter((foudre) => {
    foudre.attente -= delta;
    if (foudre.attente > 0) return true;
    if (foudre.x === undefined) Object.assign(foudre, foudre.vise ? garderDansNid(arene, scene.joueur.x, scene.joueur.y + 34, 60) : placeDeChute(boss));
    const { x, y } = foudre;
    foudre.temps += delta;
    const p = foudre.temps / FOUDRE.annonce;
    if (p < 1) {
      annoncerEcrasement(boss, x, y, rx, ry, p);
      // De petites étincelles courent sur le bord, de plus en plus nombreuses.
      for (let i = 0; i < 2 + 6 * p; i++) {
        const angle = Math.random() * 2 * Math.PI;
        dessin.fillStyle(i % 2 ? 0xf4fbff : FOUDRE_BLEU, 0.9).fillRect(x + Math.cos(angle) * rx - 3, y + Math.sin(angle) * ry - 6 - 40 * p * Math.random(), 6, 12);
      }
      return true;
    }
    arene.eclairs.push(cheminEclair(x, y, 1300));
    illuminer(boss, 0.5);
    scene.sonCombat?.("predateurTonnerre", 1.25);
    scene.cameras.main.shake(200, 0.009);
    marquerNid(boss, "cratere", x, y, 0.8);
    semerGrains(boss, x, y, 26, { couleurs: [0xf4fbff, FOUDRE_BLEU, 0xffb050, 0x4e3927], force: 420, gravite: 700, duree: 620, taille: 9 });
    for (const rocher of [...colosse.rochers]) if (dansEllipse({ x: rocher.x, y: rocher.y - 34 }, x, y, rx, ry)) briserRocher(scene, boss, rocher);
    if (dansEllipse(scene.joueur, x, y, rx, ry)) blesserParPredateur(scene, boss, PREDATEUR_DEGATS.chute, x, y - 50, temps);
    return false;
  });
}
