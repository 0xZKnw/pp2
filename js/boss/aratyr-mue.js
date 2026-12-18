// La mue d’Aratyr, qui ouvre la deuxième phase du combat sur le disque de l’abîme (aratyr-abime.js).
// Encore à genoux après sa chute, il se tient la tête : deux cornes percent son heaume, puis des ailes déchirées
// jaillissent de son dos et une lame du chaos se forme dans sa main gauche. Il se redresse en hurlant : son cri repousse
// le joueur, et sa nouvelle barre de vie se remplit de chaos. Ensuite commence sa deuxième phase (aratyr-demon.js).
// Ses images démonisées viennent d’outils/aratyr-demon.py.
// ARATYR_MUE donne le début de chaque moment, en millisecondes depuis la fin de sa chute.
const ARATYR_MUE = { cornes: 350, ailes: 1250, cri: 1750, barre: 2000, garde: 3700, fin: 4100 };
// Début de chacune des six premières images de la ligne « mue » d’aratyr-demon.png. Ensuite, il hurle en boucle.
const ARATYR_MUE_IMAGES = [0, 350, 700, 1000, 1250, 1500];
const ARATYR_PV_ABIME = 3600;
// À genoux, son heaume et le haut de son dos, en pixels du jeu depuis ses pieds, quand il regarde vers la droite.
const ARATYR_MUE_HEAUME = { x: 34, y: -286 };
const ARATYR_MUE_DOS = { x: -22, y: -228 };
// Ailes ouvertes, il mesure 430 pixels du jeu. Le plan vise 170 pixels au-dessus de ses pieds pour le montrer en entier.
const ARATYR_MUE_PLAN = 170;

function commencerMueAratyr(scene, boss) {
  // Il devient démon : ses gestes viennent désormais de ses planches démonisées. Un plan le cadre en entier.
  boss.demon = true;
  boss.oeil = true;
  boss.sens = scene.joueur.x < boss.x ? -1 : 1;
  poserAratyr(boss, "mue");
  boss.image = 0;
  boss.cadre = { x: boss.x, y: boss.y + ARATYR_PIEDS - ARATYR_MUE_PLAN, zoom: 1 };
  boss.coupe = true;
  changerEtatAratyr(scene, boss, "mue", true);
}

function avancerMueAratyr(scene, boss, delta, temps) {
  // Enchaîne les cornes, les ailes, le cri, puis la nouvelle barre de vie.
  const M = ARATYR_MUE;
  const t = boss.etatTemps;
  if (t < M.cri) {
    // La caméra se rapproche lentement de lui pendant qu’il se transforme.
    boss.cadre = { x: boss.x, y: boss.y + ARATYR_PIEDS - ARATYR_MUE_PLAN, zoom: 1 + 0.12 * part(t, 0, M.cri), lenteur: 400 };
    poserAratyr(boss, "mue");
    for (let i = 0; i < ARATYR_MUE_IMAGES.length; i++) {
      if (t >= ARATYR_MUE_IMAGES[i]) boss.image = i;
    }
  } else if (t < M.garde) {
    poserAratyr(boss, "rugit");
  } else {
    poserAratyr(boss, "attente");
  }
  // La nuit tombe sur le disque pendant qu’il se transforme. Son cri la chasse.
  boss.nuit = t < M.cri ? 0.35 * part(t, 0, 600) : 0.35 * (1 - part(t, M.cri, M.cri + 800));
  faireMuerAratyr(scene, boss, t, delta);
  hurlerDemon(scene, boss, t, delta);
  remplirBarreChaos(scene, boss, t, delta);
  avancerPiegesAratyr(scene, boss, delta, temps);
  if (t >= M.fin) {
    // Sa deuxième phase commence : la caméra rend la main au joueur.
    boss.cadre = null;
    boss.attaque = null;
    boss.attente = 1400;
    boss.rang = 0;
    changerEtatAratyr(scene, boss, "combat", false);
  }
}

function faireMuerAratyr(scene, boss, t, delta) {
  // Les cornes percent le heaume dans une gerbe d’étincelles, puis les ailes déchirent son dos.
  const M = ARATYR_MUE;
  const pieds = boss.y + ARATYR_PIEDS;
  const heaume = { x: boss.x + ARATYR_MUE_HEAUME.x * boss.sens, y: pieds + ARATYR_MUE_HEAUME.y };
  const dos = { x: boss.x + ARATYR_MUE_DOS.x * boss.sens, y: pieds + ARATYR_MUE_DOS.y };
  // Son cœur bat de plus en plus fort pendant la mue.
  for (const instant of [0, 450, 850]) {
    if (passeInstant(t, delta, instant)) ondeAnubis(boss, boss.x, pieds, 220 + instant / 5, 650, ARATYR_VIOLET, 0.42);
  }
  // Le métal cède à chaque image où les cornes grandissent.
  for (let i = 1; i <= 3; i++) {
    if (passeInstant(t, delta, ARATYR_MUE_IMAGES[i])) {
      semerGrains(boss, heaume.x, heaume.y, 14, { couleurs: ARATYR_ETINCELLES, force: 220, angle: -Math.PI / 2, ouverture: 2.2, gravite: 600, duree: 500, taille: 3 });
      scene.cameras.main.shake(160, 0.004);
    }
  }
  if (passeInstant(t, delta, M.cornes)) {
    scene.sonCombat?.("aratyrOeil");
    boss.eclair = 0.2;
  }
  if (passeInstant(t, delta, ARATYR_MUE_IMAGES[2])) scene.sonCombat?.("aratyrPoigne");
  if (passeInstant(t, delta, M.ailes)) {
    // Les ailes jaillissent vers l’arrière et le haut, dans une gerbe de chaos et d’ombre.
    scene.sonCombat?.("aratyrBrume");
    scene.sonCombat?.("aratyrFracas");
    scene.cameras.main.shake(350, 0.012);
    boss.eclair = 0.35;
    const arriere = boss.sens > 0 ? Math.PI + 0.7 : -0.7;
    semerGrains(boss, dos.x, dos.y, 40, { couleurs: ARATYR_ETINCELLES, force: 420, angle: arriere, ouverture: 1.8, duree: 700, taille: 4 });
    semerGrains(boss, dos.x, dos.y, 30, { couleurs: ARATYR_BRUME, force: 260, angle: arriere, ouverture: 2.2, duree: 900, taille: 8 });
  }
}

function hurlerDemon(scene, boss, t, delta) {
  // Il se redresse et hurle : l’onde du cri repousse le joueur et la caméra recule pour montrer ses ailes ouvertes.
  const M = ARATYR_MUE;
  const pieds = boss.y + ARATYR_PIEDS;
  // Son cri de démon monte d’un grondement : le son part avant le cri.
  if (passeInstant(t, delta, M.cri - ARATYR_CRI_GRONDEMENT)) scene.sonCombat?.("aratyrCriDemon");
  if (passeInstant(t, delta, M.cri)) {
    scene.cameras.main.shake(1600, 0.014);
    boss.eclair = 0.5;
    chasserBrume(boss);
    boss.cadre = { x: boss.abime.x, y: (pieds + scene.joueur.y + CATHEDRALE_PIEDS) / 2 - 160, zoom: 0.78, lenteur: 260 };
  }
  for (let i = 0; i < 4; i++) {
    if (passeInstant(t, delta, M.cri + i * 380)) ondeAnubis(boss, boss.x, pieds, 600, 900, ARATYR_VIOLET, 0.42);
  }
  if (t > M.cri && t < M.cri + 900) repousserJoueurAratyr(scene, boss, delta);
}

function remplirBarreChaos(scene, boss, t, delta) {
  // La barre tranchée laisse place à une jauge de chaos, vide, qui se remplit pendant son cri.
  const M = ARATYR_MUE;
  if (passeInstant(t, delta, M.barre)) {
    scene.sonCombat?.("aratyrOeil");
    boss.barreChaos = true;
    boss.pvMax = ARATYR_PV_ABIME;
    boss.pv = 0;
    boss.pvAffiche = 0;
    boss.hudNom.setColor("#e2b8ff").setStroke("#1a0a28", 4);
    boss.hud.setVisible(true).setAlpha(0);
    scene.tweens.add({ targets: boss.hud, alpha: 1, duration: 400 });
  }
  if (t >= M.barre) boss.pv = Math.round(ARATYR_PV_ABIME * adoucir(part(t, M.barre + 200, M.barre + 1400)));
}
