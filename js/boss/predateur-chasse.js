// Phase 2 du Prédateur : un des raptors est mort. L’autre désarme le joueur, puis le chasse depuis les feuilles.
// Pendant la chasse, rien n’est dessiné au sol. Les seuls indices sont les feuilles qui bougent, les bruits, deux yeux,
// et les lucioles qui s’éteignent près de lui. Une esquive parfaite le fait trébucher : un passage de moins.
const RAGE = { chute: 1150, rue: 5750, choc: 6010, sol: 7000, releve: 7500, fuite: 7700, fin: 8500 }; // En millisecondes.
// Chaque survivant vit la mort de l’autre à sa façon. Après le choc, la suite est la même.
const RAGE_RONCE = { ...RAGE, approche: 1900, cri: 3500, laboure: 4760 }; // Il accourt, secoue le corps, hurle, puis laboure la terre.
const RAGE_CENDRE = { ...RAGE, approche: 2300, couche: 3150, dresse: 4350, nuit: 5250 }; // Elle se couche contre lui, se relève sans un cri, et la nuit tombe.
// Un passage par ligne : durée cachée, silence avant l’attaque, vitesse en pixels par seconde, fausse piste ou non.
const PASSAGES = [
  { rode: 2600, silence: 700, vitesse: 1150 }, { rode: 2100, silence: 620, vitesse: 1300 }, { rode: 1900, silence: 560, vitesse: 1420 },
  { rode: 1500, silence: 500, vitesse: 1560 }, { rode: 1300, silence: 450, vitesse: 1700 }, { rode: 900, silence: 400, vitesse: 1850 },
  { rode: 420, silence: 340, vitesse: 2000 }, { rode: 420, silence: 320, vitesse: 2100 },
];
const RUSE_PASSAGES = [1, 2, 4, 5, 6]; // Cendre lance une fausse piste à ces passages.
const VIRAGES = [0.3, 0.55, 0.78]; // Cendre change de sens à ces moments de sa ronde. Elle sort toujours là où ses feuilles se sont arrêtées.
const RETOUR_PASSAGES = [2, 4, 6]; // Ronce fait demi-tour et revient aussitôt à ces passages.
const CHASSE_LARGEUR = 58; // Distance qui blesse, de chaque côté de la course.
const FINAL_CHASSE = { silence: 1700, course: 420, vol: 950, fondu: 620, fin: 1300 };

function commencerRageRaptor(scene, boss, mort) {
  // Un raptor tombe à zéro : le combat s’arrête sur son dernier cri.
  boss.mort = mort;
  boss.vengeur = boss.raptors.find((raptor) => raptor !== mort);
  preparerFilm(scene, boss, boss.vengeur.femelle ? "devoration-cendre" : "devoration-ronce");
  for (const raptor of boss.raptors) {
    raptor.partition.length = 0;
    raptor.saut = 0;
    raptor.cache = false;
    raptor.impactTemps = 0;
    exposer(scene, raptor, false);
  }
  changerEtatPredateur(scene, boss, "rage", true);
  boss.gel = 230;
  boss.eclair = 0.7;
  boss.eclairCouleur = 0xd0202a;
  scene.cameras.main.shake(320, 0.014);
  scene.sonCombat?.(mort.femelle ? "predateurCriCendre" : "predateurCri");
  marquerNid(boss, "sang", mort.x, mort.y + RAPTOR_PIEDS, 2.4);
  semerGrains(boss, mort.x, mort.y - 20, 60, { couleurs: PREDATEUR_SANG, force: 420, gravite: 760, duree: 900, taille: 9 });
  scene.tweens.add({ targets: boss.hud, alpha: 0, duration: 500 });
}

function dessinerMareSang(boss, corps, taille) {
  // Étale le sang sous un corps. Trois taches donnent un bord irrégulier.
  for (const [dx, dy, l, h] of [[0, 0, 300, 74], [-90, 14, 150, 48], [86, -8, 170, 52]]) {
    boss.dessin.fillStyle(0x3d060c, 0.82);
    remplirOvale(boss.dessin, corps.x + dx * taille, corps.y + RAPTOR_PIEDS + 4 + dy * taille, l * taille, h * taille);
  }
}

function avancerRageRaptor(scene, boss, delta) {
  // Le survivant rejoint le corps, comprend, puis se jette sur le joueur.
  const t = boss.etatTemps;
  const instant = (moment) => passeInstant(t, delta, moment);
  const { mort, vengeur } = boss;
  const cote = vengeur.x < mort.x ? -1 : 1;
  jouerGeste(mort, "mort", delta);
  if (instant(850)) {
    scene.sonCombat?.("predateurChair");
    scene.cameras.main.shake(160, 0.008);
    semerGrains(boss, mort.x, mort.y + RAPTOR_PIEDS, 26, { couleurs: PREDATEUR_TERRES, force: 200, duree: 700, etendue: 90 });
  }
  dessinerMareSang(boss, mort, adoucir(part(t, 700, 4200)));
  boss.voileCouleur = PREDATEUR_NUIT;
  boss.voileOpacite = 0.2 * part(t, 0, 900);
  boss.cadre = { x: (mort.x + vengeur.x) / 2, y: mort.y - 40, lenteur: 330, zoom: boss.vueLarge * 1.25 };
  if (t >= RAGE.rue) avancerDesarmement(scene, boss, t, delta, instant);
  else if (vengeur.femelle) veillerCorps(scene, boss, t, delta, cote);
  else secouerCorps(scene, boss, t, delta, cote);
  for (const raptor of boss.raptors) dessinerRaptor(scene, boss, raptor, delta);
  if (t >= RAGE.fin) commencerChasse(scene, boss);
}

function rejoindreCorps(scene, boss, t, arrivee, delta, cote) {
  // Le survivant marche jusqu’au corps. Il ne le quitte pas des yeux.
  const { mort, vengeur } = boss;
  if (!boss.depart) boss.depart = { x: vengeur.x, y: vengeur.y };
  const p = adoucir(part(t, RAGE.chute - 300, arrivee - 180));
  const [x, y] = [vengeur.x, vengeur.y];
  const place = [boss.depart.x + (mort.x + cote * (vengeur.femelle ? 290 : 330) - boss.depart.x) * p, boss.depart.y + (mort.y - 8 - boss.depart.y) * p];
  const penche = !vengeur.femelle && t > arrivee - 230;
  if (penche) {
    vengeur.setPosition(...place);
    jouerGeste(vengeur, "faiblit", 0.7 * delta);
  } else deplacerRaptor(scene, boss, vengeur, ...place, delta);
  if (p === 0) vengeur.angle_ = Math.atan2(mort.y - vengeur.y, mort.x - vengeur.x);
  // Il se met de profil avant de s’arrêter : le geste suivant s’enchaîne sans saut. Ronce baisse déjà la tête vers le corps.
  if (t > arrivee - 440 || (p > 0.5 && Math.hypot(vengeur.x - x, vengeur.y - y) < 0.5)) vengeur.angle_ = cote > 0 ? Math.PI : 0;
}

function cadrerDuel(scene, boss, cri = false) {
  // La caméra glisse du corps vers le joueur : c’est lui, maintenant, la proie. Pendant le cri, la gueule levée reste entière.
  const { vengeur } = boss;
  const joueur = cri ? 0.2 : 0.5;
  boss.cadre = { x: vengeur.x + (scene.joueur.x - vengeur.x) * joueur, y: vengeur.y - (cri ? 60 : 0) + (scene.joueur.y - vengeur.y) * joueur, lenteur: 240, zoom: boss.vueLarge * 1.12 };
}

function secouerCorps(scene, boss, t, delta, cote) {
  // Ronce accourt, mord le corps et le secoue pour le réveiller. Puis il hurle et laboure la terre.
  const { mort, vengeur } = boss;
  const joueur = scene.joueur;
  const instant = (moment) => passeInstant(t, delta, moment);
  if (t < RAGE_RONCE.approche) return rejoindreCorps(scene, boss, t, RAGE_RONCE.approche, delta, cote);
  boss.voileCouleur = t > RAGE_RONCE.cri ? 0x2a0508 : PREDATEUR_NUIT;
  boss.voileOpacite = 0.2 + 0.14 * part(t, RAGE_RONCE.cri, RAGE_RONCE.cri + 400);
  if (t < RAGE_RONCE.cri) {
    vengeur.angle_ = cote > 0 ? Math.PI : 0;
    jouerGeste(vengeur, "secoue", delta);
    // Le corps suit chaque coup de tête, puis retombe.
    const tour = (t - RAGE_RONCE.approche) % RAPTOR_GESTES.secoue[0] / RAPTOR_GESTES.secoue[0];
    if (tour < 0.5) mort.x += cote * delta * 0.03;
    if (tour * RAPTOR_GESTES.secoue[0] < delta) {
      scene.sonCombat?.("predateurGrogne", 1.2);
      semerGrains(boss, mort.x + cote * 90, mort.y + RAPTOR_PIEDS - 20, 8, { couleurs: PREDATEUR_SANG, force: 200, gravite: 620, duree: 520 });
    }
    return;
  }
  cadrerDuel(scene, boss, t < RAGE_RONCE.laboure - 200);
  if (t < RAGE_RONCE.laboure) {
    // Il se redresse, hurle, puis se tourne vers le joueur en retombant.
    const tourne = t > RAGE_RONCE.laboure - 330;
    vengeur.angle_ = (tourne ? joueur.x < vengeur.x : cote > 0) ? Math.PI : 0;
    const depuis = t - RAGE_RONCE.cri;
    if (depuis < 210) jouerGeste(vengeur, "releve", 2.2 * delta);
    else if (t < RAGE_RONCE.laboure - 130) jouerGeste(vengeur, "cri", 1.25 * delta);
    else jouerGeste(vengeur, "faiblit", delta);
    if (instant(RAGE_RONCE.cri + 480)) {
      scene.sonCombat?.("predateurRage");
      scene.cameras.main.shake(1000, 0.011);
      ondeAnubis(boss, vengeur.x, vengeur.y, 760, 900, 0xc02028);
    }
    if (t > RAGE_RONCE.cri + 480) for (const plante of boss.arene.plantes) plante.agite = Math.max(plante.agite, 0.8);
    return;
  }
  // Il fait face au joueur et arrache la terre derrière lui.
  const sens = joueur.x < vengeur.x ? -1 : 1;
  if (t > RAGE.rue - 200) {
    // Il se ramasse, face à sa proie, juste avant de bondir.
    vengeur.angle_ = Math.atan2(joueur.y - vengeur.y, joueur.x - vengeur.x);
    return jouerGeste(vengeur, "elance", 1.2 * delta);
  }
  vengeur.angle_ = sens < 0 ? Math.PI : 0;
  jouerGeste(vengeur, "laboure", delta);
  if (Math.random() < delta / 45) semerGrains(boss, vengeur.x - sens * 30, vengeur.y + RAPTOR_PIEDS, 3, { couleurs: PREDATEUR_TERRES, force: 330, gravite: 700, angle: sens > 0 ? Math.PI * 1.15 : -Math.PI * 0.15, ouverture: 0.6, duree: 620, taille: 10 });
  if (instant(RAGE_RONCE.laboure + 150) || instant(RAGE_RONCE.laboure + 790)) scene.sonCombat?.("predateurGriffe", 0.8);
}

function veillerCorps(scene, boss, t, delta, cote) {
  // Cendre se couche contre le corps et ferme l’œil. Quand elle se relève, la nuit tombe et il ne reste que son regard.
  const { vengeur } = boss;
  const instant = (moment) => passeInstant(t, delta, moment);
  if (t < RAGE_CENDRE.approche) return rejoindreCorps(scene, boss, t, RAGE_CENDRE.approche, delta, cote);
  vengeur.angle_ = cote > 0 ? Math.PI : 0;
  jouerGeste(vengeur, t < RAGE_CENDRE.couche ? "couche" : t < RAGE_CENDRE.dresse ? "veille" : "dresse", delta);
  if (instant(RAGE_CENDRE.couche - 200) || instant(RAGE_CENDRE.couche + 650)) scene.sonCombat?.("predateurCoeur", 0.85);
  if (t < RAGE_CENDRE.dresse) return;
  if (instant(RAGE_CENDRE.dresse + 120)) scene.sonCombat?.("predateurClaque");
  if (instant(RAGE_CENDRE.nuit)) scene.sonCombat?.("predateurCriCendre");
  cadrerDuel(scene, boss);
  boss.voileCouleur = 0x020306;
  boss.voileOpacite = 0.2 + 0.62 * adoucir(part(t, RAGE_CENDRE.dresse, RAGE_CENDRE.nuit));
  vengeur.regard = part(t, RAGE_CENDRE.dresse + 250, RAGE_CENDRE.nuit);
}

function dessinerRegardCendre(boss) {
  // Ses yeux rouges percent la nuit, au-dessus du voile, avec une traînée qui tremble.
  const { vengeur } = boss;
  const force = vengeur.regard;
  const temps = boss.age;
  vengeur.regard = 0;
  const sens = vengeur.vue.retourne ? -1 : 1;
  const yeux = (CENDRE_YEUX[vengeur.dessin] || []).map(([dx, dy]) => [dx * RAPTOR_CASE.echelle, dy * RAPTOR_CASE.echelle]);
  const lueur = force * (0.8 + 0.2 * Math.sin(temps / 45));
  const recul = vengeur.geste === "dresse" ? 9 : 24;
  for (const [dx, dy] of yeux) {
    const x = Math.round(vengeur.x + sens * dx);
    const y = Math.round(vengeur.y + RAPTOR_PIEDS + dy);
    boss.bras.fillStyle(0xff2418, 0.1 * lueur).fillCircle(x, y, 34).fillStyle(0xff2418, 0.2 * lueur).fillCircle(x, y, 16);
    for (let i = 1; i < 6; i++) boss.bras.fillStyle(0xff2418, 0.55 * lueur / i).fillRect(Math.round(x - Math.cos(vengeur.angle_) * recul * i) - 6, Math.round(y - Math.sin(vengeur.angle_) * recul * i + 2 * Math.sin(temps / 70 + i)) - 2, 12, 5);
    boss.bras.fillStyle(0xff4a3c, lueur).fillRect(x - 6, y - 4, 12, 8).fillStyle(0xfff0c8, lueur).fillRect(x - 3, y - 2, 6, 4);
  }
}

function avancerDesarmement(scene, boss, t, delta, instant) {
  // Le survivant percute le joueur : ses armes tournoient et disparaissent dans les feuilles, en bas du nid.
  const { vengeur } = boss;
  const joueur = scene.joueur;
  if (instant(RAGE.rue) || !boss.elan) {
    boss.elan = { x: vengeur.x, y: vengeur.y, cibleX: joueur.x, cibleY: joueur.y, angle: Math.atan2(joueur.y - vengeur.y, joueur.x - vengeur.x) };
    scene.sonCombat?.("predateurJaillit");
  }
  const { elan } = boss;
  if (t < RAGE.choc) {
    const p = part(t, RAGE.rue, RAGE.choc) ** 1.6;
    vengeur.setPosition(elan.x + (elan.cibleX - Math.cos(elan.angle) * 90 - elan.x) * p, elan.y + (elan.cibleY - Math.sin(elan.angle) * 70 - elan.y) * p);
    vengeur.angle_ = elan.angle;
    jouerGeste(vengeur, "rue", delta);
    // La colère de Ronce rougit tout. Cendre arrive dans le noir : on ne voit que ses yeux.
    boss.voileCouleur = vengeur.femelle ? 0x020306 : 0x2a0508;
    boss.voileOpacite = vengeur.femelle ? 0.76 : 0.34;
    if (vengeur.femelle) vengeur.regard = 1;
    boss.cadre = { x: joueur.x, y: joueur.y, lenteur: 90, zoom: boss.vueLarge * 1.2 };
    return;
  }
  if (instant(RAGE.choc)) percuterJoueur(scene, boss, elan.angle);
  // Le joueur roule, reste étendu, puis se redresse sur un genou.
  const vol = part(t, RAGE.choc, RAGE.sol);
  const recul = 210 * (1 - (1 - vol) ** 2);
  const place = garderDansNid(boss.arene, elan.cibleX + Math.cos(elan.angle) * recul, elan.cibleY + Math.sin(elan.angle) * recul, 90);
  joueur.x = place.x;
  joueur.y = place.y;
  const image = vol < 0.75 ? MALMENE.cambre + Math.floor(t / 80) % 2 : t < RAGE.releve ? MALMENE.etale : MALMENE.genou;
  boss.marionnette = { image, rotation: vol < 0.75 ? 6.5 * vol : 0, hauteur: 90 * Math.sin(Math.PI * Math.min(1, vol * 1.33)) };
  avancerArmesVolantes(scene, boss, part(t, RAGE.choc, RAGE.choc + 1150), delta);
  // La caméra accompagne d’abord les armes, puis montre le joueur au sol et la bête qui le domine.
  const retour = adoucir(part(t, RAGE.choc + 650, RAGE.choc + 1350));
  const suite = { x: joueur.x + (vengeur.x - joueur.x) * 0.55 * retour, y: joueur.y + 80 + (vengeur.y - joueur.y - 80) * 0.55 * retour };
  // Le raptor est haut : la caméra remonte pour garder sa tête dans l’image.
  suite.y -= 100 + 30 * retour;
  boss.cadre = { ...suite, lenteur: 170, zoom: boss.vueLarge * (1 + 0.14 * retour) };
  if (t < RAGE.fuite) {
    vengeur.angle_ = Math.atan2(joueur.y - vengeur.y, joueur.x - vengeur.x);
    jouerGeste(vengeur, "menace", delta);
    return;
  }
  // Il bondit dans les feuilles et disparaît.
  if (instant(RAGE.fuite) || !boss.fuite) {
    const angle = Math.atan2((vengeur.y - boss.arene.y) / NID.y, (vengeur.x - boss.arene.x) / NID.x);
    boss.fuite = { x: vengeur.x, y: vengeur.y, angle, but: placerSurNid(boss.arene, angle, 1.12) };
    scene.sonCombat?.("predateurBond");
  }
  const p = part(t, RAGE.fuite, RAGE.fuite + 520);
  vengeur.angle_ = Math.atan2(boss.fuite.but.y - boss.fuite.y, boss.fuite.but.x - boss.fuite.x);
  jouerGeste(vengeur, "bond", delta);
  vengeur.setPosition(boss.fuite.x + (boss.fuite.but.x - boss.fuite.x) * p, boss.fuite.y + (boss.fuite.but.y - boss.fuite.y) * p);
  vengeur.saut = 150 * Math.sin(Math.PI * p);
  if (instant(RAGE.fuite + 440)) traverserFeuilles(scene, boss, boss.fuite.angle);
  if (p === 1 && !vengeur.cache) enfoncerRaptor(scene, boss, vengeur, 900 * Math.cos(vengeur.angle_), 900 * Math.sin(vengeur.angle_));
}

function percuterJoueur(scene, boss, angle) {
  // Le choc : arrêt sur image, éclats, et toutes les armes s’envolent.
  const joueur = scene.joueur;
  boss.gel = 150;
  boss.eclair = 0.9;
  boss.eclairCouleur = 0xfff0dc;
  scene.cameras.main.shake(420, 0.022);
  scene.sonCombat?.("predateurHeurt");
  scene.sonCombat?.("predateurDesarme");
  semerGrains(boss, joueur.x, joueur.y, 40, { couleurs: PREDATEUR_SANG, force: 420, gravite: 600, angle, ouverture: 1.6, duree: 700 });
  // Ce coup fait mal, mais ne tue jamais.
  joueur.pv = Math.max(1, joueur.pv - degatsBoss(scene, 10));
  const { arene } = boss;
  boss.armesVolantes = [];
  const images = scene.armesActives.map((arme) => arme.image);
  if (scene.lameEquipee) images.unshift(scene.epee);
  desarmerJoueur(scene, boss);
  images.forEach((source, rang) => {
    const image = scene.add.image(joueur.x, joueur.y, source.texture.key, source.frame.name).setScale(2).setDepth(4.8);
    boss.armesVolantes.push({ image, x: joueur.x, y: joueur.y, butX: arene.x + (rang - 0.5) * 70, butY: arene.y + NID.y + 150, tour: 15 + 4 * rang });
  });
}

function avancerArmesVolantes(scene, boss, p, delta) {
  // Fait tournoyer les armes jusqu’au bas du nid. Elles brillent, puis les feuilles les avalent.
  if (!boss.armesVolantes?.length) return;
  for (const arme of boss.armesVolantes) {
    arme.image.setPosition(arme.x + (arme.butX - arme.x) * p, arme.y + (arme.butY - arme.y) * p - 260 * Math.sin(Math.PI * p));
    arme.image.rotation += arme.tour * delta / 1000;
    if (Math.random() < delta / 40) semerGrains(boss, arme.image.x, arme.image.y, 1, { couleurs: [0xffffff, 0xcfe8ff], force: 30, duree: 300, taille: 5 });
  }
  if (p < 1) return;
  traverserFeuilles(scene, boss, Math.PI / 2);
  for (const arme of boss.armesVolantes) arme.image.destroy();
  boss.armesVolantes.length = 0;
}

function traverserFeuilles(scene, boss, angle) {
  // Une bête ou un objet crève le mur végétal : les plantes plient et les feuilles volent.
  const place = placerSurNid(boss.arene, angle, 1.04);
  agiterFeuillage(boss, angle, 1.5, 0.3);
  arracherFeuilles(boss, place.x, place.y, 34, 330);
  scene.sonCombat?.(sonFeuilles(angle));
}

function sonFeuilles(angle) {
  // Choisit le bruit qui vient du bon côté du casque ou des enceintes.
  const x = Math.cos(angle);
  if (x < -0.35) return "predateurFeuillesGauche";
  return x > 0.35 ? "predateurFeuillesDroite" : "predateurFeuillesCentre";
}

function passagesDeChasse(femelle) {
  // Chaque survivant chasse à sa façon. Ronce, furieux, revient aussitôt sur ses pas. Cendre, rusée, change plusieurs fois de sens.
  return PASSAGES.map((passage, i) => {
    if (femelle) return { ...passage, virages: RUSE_PASSAGES.includes(i), silence: Math.round(passage.silence * 1.15) };
    return { ...passage, rode: RETOUR_PASSAGES.includes(i) ? 200 : passage.rode, retour: RETOUR_PASSAGES.includes(i) };
  });
}

function commencerChasse(scene, boss) {
  // Rend les commandes au joueur, sans arme. Le raptor est caché dans les feuilles.
  boss.marionnette = null;
  boss.vueCompensee = null;
  boss.vengeur.cache = true;
  boss.vengeur.saut = 0;
  changerEtatPredateur(scene, boss, "chasse", false);
  boss.voileCouleur = PREDATEUR_NUIT;
  boss.chasse = { rang: 0, etape: "rode", temps: 0, angle: boss.fuite.angle, sens: 1, bruit: 0, passages: passagesDeChasse(boss.vengeur.femelle) };
}

function avancerChasse(scene, boss, delta, temps) {
  // Il rôde, se tait, puis jaillit. Chaque passage est plus rapide que le précédent.
  const { chasse, vengeur } = boss;
  cadrerNid(scene, boss, 0.6, 150);
  dessinerMareSang(boss, boss.mort, 1);
  boss.voileOpacite += (0.3 - boss.voileOpacite) * (1 - Math.exp(-delta / 400));
  chasse.temps += delta;
  battreCoeur(scene, chasse, delta);
  const passage = chasse.passages[chasse.rang];
  // Sans arme, le joueur regarde vers le dernier bruit qu’il a entendu.
  boss.pointAction = vengeur.cache ? placerSurNid(boss.arene, chasse.entendu ?? chasse.angle, 1) : vengeur;
  if (chasse.etape === "rode") roderDansFeuilles(scene, boss, passage, delta);
  else if (chasse.etape === "silence") guetterDansFeuilles(scene, boss, passage, delta);
  else if (chasse.etape === "course") traverserLeNid(scene, boss, passage, delta, temps);
  else avancerDernierAssaut(scene, boss, delta);
  if (boss.etat !== "chasse") return;
  dessinerRaptor(scene, boss, boss.mort, delta);
  dessinerRaptor(scene, boss, vengeur, delta);
}

function battreCoeur(scene, chasse, delta) {
  // Le cœur du joueur bat de plus en plus vite au fil des passages.
  if (chasse.etape === "final") return;
  chasse.coeur = (chasse.coeur ?? 700) - delta;
  if (chasse.coeur > 0) return;
  chasse.coeur = Math.max(480, 1150 - 95 * chasse.rang);
  scene.sonCombat?.("predateurCoeur", 1 + 0.03 * chasse.rang);
}

function recompenserChasse(scene, boss) {
  // Il a frôlé le vide : il trébuche et perd un passage.
  const { chasse, vengeur } = boss;
  chasse.saute = true;
  semerGrains(boss, vengeur.x, vengeur.y + RAPTOR_PIEDS, 24, { couleurs: PREDATEUR_TERRES, force: 330, taille: 10 });
  scene.sonCombat?.("predateurPasLourd", 1.4);
}

function changerEtapeChasse(boss, etape) {
  // Remet le compteur de l’étape à zéro.
  boss.chasse.etape = etape;
  boss.chasse.temps = 0;
}

function roderDansFeuilles(scene, boss, passage, delta) {
  // Une vague de feuilles file autour de l’arène. Elle s’inverse parfois d’un coup.
  const { chasse } = boss;
  // Juste avant un demi-tour, les feuilles ne filent pas : elles tremblent sur place.
  const allure = passage.retour ? 0.3 : 1.7 + 0.28 * chasse.rang;
  if (chasse.retour === undefined) chasse.retour = passage.rode * (0.35 + 0.3 * Math.random());
  if (chasse.temps - delta < chasse.retour && chasse.temps >= chasse.retour && Math.random() < 0.7) chasse.sens *= -1;
  if (passage.virages && VIRAGES.some((moment) => passeInstant(chasse.temps, delta, moment * passage.rode))) chasse.sens *= -1;
  chasse.angle += chasse.sens * allure * delta / 1000;
  agiterFeuillage(boss, chasse.angle, 1, 0.2);
  chasse.entendu = chasse.angle;
  chasse.bruit -= delta;
  if (chasse.bruit <= 0) {
    chasse.bruit = 310;
    const place = placerSurNid(boss.arene, chasse.angle, 1.05);
    arracherFeuilles(boss, place.x, place.y, 4, 130);
    scene.sonCombat?.(sonFeuilles(chasse.angle), 0.9 + 0.05 * chasse.rang);
  }
  if (chasse.temps < passage.rode) return;
  chasse.retour = undefined;
  changerEtapeChasse(boss, "silence");
}

function guetterDansFeuilles(scene, boss, passage, delta) {
  // Tout s’arrête. Trois claquements de gorge viennent de sa cachette, puis ses yeux s’allument un instant.
  const { chasse } = boss;
  if (chasse.temps - delta <= passage.silence * 0.25 && chasse.temps > passage.silence * 0.25) {
    scene.sonCombat?.("predateurClaque");
    agiterFeuillage(boss, chasse.angle, 0.35, 0.14);
  }
  // Les feuilles tremblent encore là où il s’est arrêté. C’est toujours de là qu’il part.
  agiterFeuillage(boss, chasse.angle, 0.4, 0.14);
  if (chasse.temps > passage.silence * 0.45) dessinerYeuxCaches(boss, chasse.angle, chasse.temps);
  if (chasse.temps < passage.silence) return;
  const depart = placerSurNid(boss.arene, chasse.angle, 1.08);
  const visee = Math.atan2(scene.joueur.y - depart.y, scene.joueur.x - depart.x);
  chasse.dx = Math.cos(visee);
  chasse.dy = Math.sin(visee);
  const bord = placerSurNid(boss.arene, chasse.angle, 0.98);
  chasse.but = sortieDuNid(boss.arene, bord.x, bord.y, chasse.dx, chasse.dy);
  chasse.touche = false;
  chasse.course = {};
  boss.vengeur.setPosition(depart.x, depart.y);
  boss.vengeur.angle_ = visee;
  boss.vengeur.cache = false;
  scene.sonCombat?.("predateurJaillit", 0.95 + 0.03 * chasse.rang);
  traverserFeuilles(scene, boss, chasse.angle);
  scene.cameras.main.shake(140, 0.007);
  changerEtapeChasse(boss, "course");
}

function dessinerYeuxCaches(boss, angle, temps, raptor = boss.vengeur) {
  // Deux yeux brillent entre les feuilles, au-dessus du voile de nuit.
  const place = placerSurNid(boss.arene, angle, 1.07);
  const couleur = raptor.femelle ? 0xff4a3c : 0xffc832;
  const force = Math.floor(temps / 60) % 5 ? 1 : 0.4;
  for (const cote of [-1, 1]) {
    boss.bras.fillStyle(couleur, 0.25 * force).fillCircle(place.x + cote * 13, place.y - 74, 11);
    boss.bras.fillStyle(couleur, force).fillRect(place.x + cote * 13 - 5, place.y - 77, 10, 5);
    boss.bras.fillStyle(0xfff6c8, force).fillRect(place.x + cote * 13 - 2, place.y - 77, 4, 4);
  }
}

function traverserLeNid(scene, boss, passage, delta, temps) {
  // Il traverse tout le nid gueule ouverte et replonge de l’autre côté.
  const { chasse, vengeur } = boss;
  const avant = { x: vengeur.x, y: vengeur.y };
  const pas = passage.vitesse * delta / 1000;
  vengeur.setPosition(avant.x + chasse.dx * pas, avant.y + chasse.dy * pas);
  jouerGeste(vengeur, "rue", delta * passage.vitesse / 1250);
  laisserReflet(scene, boss, vengeur, delta);
  // Ronce arrache la terre à chaque foulée. Cendre court sans bruit, et ses yeux laissent un trait rouge.
  if (vengeur.femelle) vengeur.regard = 0.9;
  semerGrains(boss, vengeur.x, vengeur.y + RAPTOR_PIEDS, vengeur.femelle ? 1 : 4, { couleurs: PREDATEUR_TERRES, force: vengeur.femelle ? 90 : 280, etendue: 34, taille: vengeur.femelle ? 6 : 11 });
  if (!chasse.touche && delta > 0 && distanceCourseRaptor(scene.joueur, avant, vengeur) < CHASSE_LARGEUR) {
    chasse.touche = blesserParPredateur(scene, boss, PREDATEUR_DEGATS.chasse, avant.x, avant.y, temps);
    if (chasse.touche) {
      chasse.course.touche = true;
      boss.gel = 70;
      boss.eclair = 0.35;
      boss.eclairCouleur = 0xc01822;
    }
  }
  if (delta > 0 && surveillerCourse(scene, boss, chasse.course, vengeur, chasse.dx, chasse.dy, CHASSE_LARGEUR)) recompenserChasse(scene, boss);
  if ((chasse.but.x - vengeur.x) * chasse.dx + (chasse.but.y - vengeur.y) * chasse.dy > 0) return;
  // Il s’enfonce encore un peu, puis les feuilles se referment sur lui.
  chasse.angle = Math.atan2((chasse.but.y - boss.arene.y) / NID.y, (chasse.but.x - boss.arene.x) / NID.x);
  traverserFeuilles(scene, boss, chasse.angle);
  enfoncerRaptor(scene, boss, vengeur, chasse.dx * passage.vitesse, chasse.dy * passage.vitesse);
  chasse.rang += chasse.saute ? 2 : 1;
  chasse.saute = false;
  chasse.sens = Math.random() < 0.5 ? -1 : 1;
  changerEtapeChasse(boss, chasse.rang < PASSAGES.length ? "rode" : "final");
}

function avancerDernierAssaut(scene, boss, delta) {
  // Plus un bruit. Puis il surgit d’en haut et envoie le joueur hors du nid. Ce coup ne blesse pas.
  const { chasse, vengeur, arene } = boss;
  const joueur = scene.joueur;
  const t = chasse.temps;
  const instant = (moment) => passeInstant(t, delta, moment);
  if (instant(350) || instant(950) || instant(1350)) scene.sonCombat?.("predateurCoeur");
  if (t < FINAL_CHASSE.silence) return;
  if (!chasse.assaut) {
    // À partir d’ici, il est impossible de l’éviter.
    boss.cinematique = true;
    document.getElementById("partie").classList.add("cinematique");
    const angle = Math.atan2(-Math.sqrt(Math.max(0.1, 1 - Math.min(0.9, (joueur.x - arene.x) / NID.x) ** 2)), Math.max(-0.95, Math.min(0.95, (joueur.x - arene.x) / NID.x)));
    chasse.assaut = placerSurNid(arene, angle, 1.05);
    vengeur.cache = false;
    traverserFeuilles(scene, boss, angle);
    scene.sonCombat?.("predateurRage");
  }
  const course = part(t, FINAL_CHASSE.silence, FINAL_CHASSE.silence + FINAL_CHASSE.course);
  const choc = FINAL_CHASSE.silence + FINAL_CHASSE.course;
  if (course < 1) {
    vengeur.setPosition(chasse.assaut.x + (joueur.x - chasse.assaut.x) * course, chasse.assaut.y + (joueur.y - 75 - chasse.assaut.y) * course);
    vengeur.angle_ = Math.PI / 2;
    jouerGeste(vengeur, "rue", delta * 1.5);
    boss.traits = 0.5 * course;
    boss.traitsAngle = Math.PI / 2;
    boss.cadre = { x: joueur.x, y: joueur.y - 60, lenteur: 110, zoom: boss.vueLarge * (1 + 0.25 * course) };
    return;
  }
  if (instant(choc)) {
    boss.gel = 190;
    boss.eclair = 1;
    boss.eclairCouleur = 0xfff0dc;
    boss.sansLimite = true;
    chasse.vol = { x: joueur.x, y: joueur.y };
    scene.sonCombat?.("predateurHeurt");
    scene.cameras.main.shake(500, 0.03);
    ondeAnubis(boss, joueur.x, joueur.y, 360, 520, 0xfff0dc);
  }
  // Le joueur traverse le mur végétal, en bas du nid, et le noir se fait.
  const vol = part(t, choc, choc + FINAL_CHASSE.vol);
  const depart = chasse.vol || joueur;
  joueur.x = depart.x + (arene.x - depart.x) * vol;
  joueur.y = depart.y + (arene.y + NID.y + 330 - depart.y) * vol;
  if (!chasse.perce && joueur.y > arene.y + NID.y) {
    chasse.perce = true;
    traverserFeuilles(scene, boss, Math.PI / 2);
  }
  boss.marionnette = { image: vol < 1 ? MALMENE.cambre + Math.floor(t / 70) % 2 : MALMENE.etale, rotation: -9 * vol, hauteur: 130 * Math.sin(Math.PI * vol) };
  jouerGeste(vengeur, "cri", delta);
  boss.traits = Math.max(0, 0.7 * (1 - vol));
  boss.cadre = { x: joueur.x, y: joueur.y - 40, lenteur: 90, zoom: boss.vueLarge * 1.15 };
  boss.voileCouleur = 0x000000;
  boss.voileOpacite = Math.max(0.3, part(t, choc + FINAL_CHASSE.fondu, choc + FINAL_CHASSE.fin - 200));
  if (t < choc + FINAL_CHASSE.fin) return;
  boss.traits = 0;
  boss.traitsAngle = undefined;
  changerEtatPredateur(scene, boss, "devoration", true);
}
