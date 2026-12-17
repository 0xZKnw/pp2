// Fin du combat d’Anubis : il emporte le joueur à travers le désert, s’épuise, perd ses trois ankhs, puis est exécuté.
// boss.arene décrit le couloir de la dernière phase : son axe x, sa demi-largeur et les obélisques qui le bordent.
const ANUBIS_SAISIE = { contact: 300, obelisques: [800, 1350, 1850], jet: 2500, depose: 3700 };
const ANUBIS_EXIL = { leve: 900, vue: 1000, bouclier: 2100, murs: 2500, retour: 3900, fin: 4700 };
const ANUBIS_ELANS = [1700, 2200]; // Distance du vol plané après le premier puis le deuxième coup.
const ANUBIS_EXPULSION = { vol: 1250, releve: 1500, bouclier: 2050, fin: 2700 };
const ANUBIS_PORTEE_BOUCLIER = 290; // Plus près que cette distance, le bouclier ne le protège plus.
// Une manche par ankh restant : vitesse des vagues, intervalle entre deux vagues et taille des passages.
const ANUBIS_MANCHES = [
  { vitesse: 235, intervalle: 1700, trou: 240 },
  { vitesse: 250, intervalle: 1450, trou: 190 },
  { vitesse: 265, intervalle: 1250, trou: 155 },
];
const ANUBIS_SANG = [0xffe07a, 0xff8a2e, 0xc0281c, 0x2a0a18, 0x7a1420];
const ANUBIS_COUPES = [1500, 2250, 2850, 3350]; // Bras du bâton, autre bras, puis les deux jambes.
const ANUBIS_MORT = { supplie: 3900, tete: 5900, fontaine: 6350, poussiere: 8300, banniere: 8900, fin: 11300 };

function commencerSaisie(scene, boss) {
  // Anubis plonge du visage brisé vers le joueur.
  changerEtatAnubis(scene, boss, "saisie", true);
  boss.sprite.setDepth(2.6);
  boss.masque.setDepth(2.65);
  boss.avance = 0;
  boss.depart = { x: boss.x, y: boss.y };
  boss.sens = 1;
  boss.prises = 0;
  scene.sonCombat?.("anubisBond");
  semerGrains(boss, boss.x, boss.y + ANUBIS_PIEDS, 30, { force: 420, duree: 700 });
}

function avancerSaisie(scene, boss, delta) {
  // Percute le joueur, le traîne à travers la carte en brisant tout, puis le jette au loin.
  const t = boss.etatTemps;
  const joueur = scene.joueur;
  const hauteur = scene.scale.height;
  if (t < ANUBIS_SAISIE.contact) {
    const p = Math.pow(t / ANUBIS_SAISIE.contact, 1.6);
    boss.x = boss.depart.x + (joueur.x - boss.depart.x) * p;
    boss.y = boss.depart.y + (joueur.y - 130 - boss.depart.y) * p;
    boss.hauteurSaut = 70 * Math.sin(Math.PI * p);
    boss.rotation = 0.52;
    poserAnubis(boss, "plonge", t);
    placerSphinx(boss);
    return;
  }
  if (passeInstant(t, delta, ANUBIS_SAISIE.contact)) {
    boss.gel = 230;
    boss.eclair = 1;
    boss.sansOmbre = false;
    boss.prise = { x: boss.x, y: boss.y, vitesse: 0 };
    scene.cameras.main.shake(700, 0.028);
    scene.sonCombat?.("anubisSaisie");
    for (const angle of [0.5, -0.5]) trancher(boss, joueur.x, joueur.y, angle, 620, 420, 26);
    ondeAnubis(boss, joueur.x, joueur.y, 480, 420, 0xffffff, 1);
  }
  if (t < ANUBIS_SAISIE.jet) return trainerJoueur(scene, boss, t, delta);
  jeterJoueur(scene, boss, t - ANUBIS_SAISIE.jet, delta);
  if (boss.etatTemps < ANUBIS_SAISIE.depose) return;
  changerEtatAnubis(scene, boss, "exil", true);
  boss.vueBasse = joueur.y - hauteur * 0.26;
}

function trainerJoueur(scene, boss, temps, delta) {
  // Garde le joueur plaqué sous lui et creuse un sillon dans le sable à toute vitesse.
  const joueur = scene.joueur;
  const prise = boss.prise;
  const course = temps - ANUBIS_SAISIE.contact;
  if (passeInstant(course, delta, 80)) scene.sonCombat?.("anubisTraine");
  prise.vitesse += (2700 - prise.vitesse) * (1 - Math.exp(-delta / 260));
  boss.y += prise.vitesse * delta / 1000;
  boss.hauteurSaut = 0;
  boss.rotation = 0.52 + 0.04 * Math.sin(temps / 45);
  boss.jitterX = Math.round(Math.sin(temps / 23) * 5);
  poserAnubis(boss, "plonge", temps);
  joueur.x = boss.x + boss.jitterX;
  joueur.y = boss.y + 150;
  boss.marionnette = { rotation: -0.35 + 0.12 * Math.sin(temps / 38), hauteur: 4 * Math.sin(temps / 30), profondeur: 2.7 };
  boss.traits = part(course, 100, 500);
  boss.cadre = { x: boss.x, y: boss.y - 20 + 60 * part(course, 0, 600), lenteur: 70 };
  if (passeInstant(course, delta, 700)) retirerSphinx(boss);
  else if (boss.sphinx) placerSphinx(boss);
  // Le sillon part du point de contact et s’élargit derrière eux.
  const debut = Math.max(prise.y + 140, boss.y - 900);
  for (const [largeur, couleur, opacite] of [[96, 0x8a4f2c, 0.4], [52, 0x5f3122, 0.5]]) {
    boss.ombre.fillStyle(couleur, opacite);
    boss.ombre.fillRect(Math.round(boss.x - largeur / 2), debut, largeur, boss.y + 150 - debut);
  }
  for (const cote of [-1, 1]) {
    semerGrains(boss, joueur.x + cote * 36, joueur.y + 20, 5, { force: 760, angle: -Math.PI / 2 + cote * 0.85, ouverture: 0.7, duree: 620, taille: 12, etendue: 18 });
  }
  if (Math.random() < delta / 30) semerGrains(boss, joueur.x, joueur.y + 34, 2, { couleurs: ANUBIS_BRAISES, force: 620, angle: -Math.PI / 2, ouverture: 2, duree: 380 });
  briserObelisquesEnCourse(scene, boss, temps, delta);
}

function briserObelisquesEnCourse(scene, boss, temps, delta) {
  // Dresse un obélisque sur leur chemin juste avant l’impact, puis le fait voler en éclats.
  for (const instant of ANUBIS_SAISIE.obelisques) {
    if (passeInstant(temps, delta, instant - 300)) {
      const distance = boss.prise.vitesse * 0.3 + 190;
      boss.obstacle = scene.add.image(boss.x, boss.y + distance, "anubis-obelisque").setOrigin(0.5, 0.94).setScale(2).setDepth(1.4);
    }
    if (!passeInstant(temps, delta, instant)) continue;
    const { x, y } = boss.obstacle;
    boss.obstacle.destroy();
    boss.gel = 70;
    boss.eclair = 0.45;
    scene.cameras.main.shake(360, 0.024);
    scene.sonCombat?.("anubisImpact");
    briserPierre(scene, boss, x, y - 60, 20, 760);
    ondeAnubis(boss, x, y, 420, 420, 0xffe6b0, 1);
  }
}

function jeterJoueur(scene, boss, temps, delta) {
  // Freine dans une gerbe de sable et projette le joueur loin devant lui, en tournoyant.
  const joueur = scene.joueur;
  if (passeInstant(temps, delta, 0)) {
    boss.rotation = 0;
    boss.jitterX = 0;
    boss.lancer = { x: joueur.x, y: joueur.y };
    boss.gel = 90;
    boss.eclair = 0.5;
    scene.cameras.main.shake(420, 0.02);
    scene.sonCombat?.("anubisBaton");
    scene.sonCombat?.("anubisImpact");
    briserPierre(scene, boss, boss.x, boss.y + ANUBIS_PIEDS, 12, 460);
    semerGrains(boss, boss.x, boss.y + ANUBIS_PIEDS, 80, { force: 700, angle: Math.PI / 2, ouverture: 2.2, duree: 900, taille: 10 });
  }
  poserAnubis(boss, "jette", temps);
  const vol = part(temps, 60, 900);
  const lisse = 1 - Math.pow(1 - vol, 1.7);
  joueur.x = boss.lancer.x;
  joueur.y = boss.lancer.y + 1180 * lisse;
  const rebond = part(temps, 900, 1160);
  boss.marionnette = {
    rotation: vol < 1 ? -0.35 + vol * (4 * Math.PI + Math.PI / 2 + 0.35) : Math.PI / 2,
    hauteur: 230 * Math.sin(Math.PI * vol) + 34 * Math.sin(Math.PI * rebond), profondeur: 1.6,
  };
  boss.traits = 1 - vol;
  boss.cadre = { x: boss.x, y: joueur.y - scene.scale.height * 0.1, lenteur: 110 };
  if (vol < 1) semerGrains(boss, joueur.x, joueur.y - boss.marionnette.hauteur, 1, { force: 90, duree: 420 });
  if (passeInstant(temps, delta, 900)) {
    scene.cameras.main.shake(320, 0.016);
    jouerSon(sonImpactSol);
    ondeAnubis(boss, joueur.x, joueur.y + 34, 240, 460, 0xe8b468);
    semerGrains(boss, joueur.x, joueur.y + 30, 44, { force: 360, duree: 800, taille: 8 });
  }
}

function avancerExil(scene, boss, delta) {
  // Le joueur se relève. Au loin, Anubis à bout de forces s’entoure de son dernier soleil et ferme les côtés.
  const t = boss.etatTemps;
  const joueur = scene.joueur;
  // Il tombe à genoux pendant que la caméra ne le regarde pas.
  poserAnubis(boss, "epuise", boss.age);
  boss.marionnette = t < ANUBIS_EXIL.leve ? { rotation: Math.PI / 2 * (1 - adoucir(part(t, 520, ANUBIS_EXIL.leve))), hauteur: 0, profondeur: 1.6 } : null;
  joueur.regardX = 0;
  joueur.regardY = -1;
  const enHaut = t > ANUBIS_EXIL.vue && t < ANUBIS_EXIL.retour;
  boss.cadre = { x: boss.x, y: enHaut ? boss.y + 60 : boss.vueBasse, lenteur: 230 };
  if (passeInstant(t, delta, 1500)) scene.sonCombat?.("anubisSoupir");
  if (passeInstant(t, delta, 200)) {
    const demi = Math.min(scene.scale.width / 2 - 74, 620);
    boss.arene = { x: boss.x, demi, force: 0, piliers: [], haut: Infinity, bas: joueur.y + 260 };
    boss.manche = 0;
    boss.depuisVague = ANUBIS_MANCHES[0].intervalle; // La première vague part dès que les murs sont levés.
    boss.dernierTrou = 0;
    boss.ankhsMode = "bas";
    boss.sprite.setDepth(1.5);
    boss.masque.setDepth(1.55);
    for (const ankh of boss.ankhs) ajusterProfondeur(ankh.image, 1.7);
    boss.bouclier = scene.add.image(boss.x, boss.y, "anubis-bouclier", 0).setScale(2).setDepth(1.9).setAlpha(0);
    boss.forceBouclier = 0;
    boss.bouclierOuvert = true;
  }
  if (passeInstant(t, delta, ANUBIS_EXIL.bouclier)) allumerBouclier(scene, boss);
  if (passeInstant(t, delta, ANUBIS_EXIL.murs)) {
    planterPiliers(scene, boss);
    scene.sonCombat?.("anubisRompt");
    scene.cameras.main.shake(700, 0.01);
  }
  if (boss.arene) boss.arene.force = part(t, ANUBIS_EXIL.murs, ANUBIS_EXIL.murs + 600);
  if (t > ANUBIS_EXIL.murs + 300) soufflerVagues(scene, boss, delta);
  if (boss.souffle) poserAnubis(boss, "souffleSable", boss.souffle);
  dessinerArene(scene, boss, delta);
  placerBouclier(boss, delta);
  if (t < ANUBIS_EXIL.fin) return;
  boss.solide = true;
  changerEtatAnubis(scene, boss, "jugement", false);
}

function allumerBouclier(scene, boss) {
  // Déploie son bouclier solaire autour de lui.
  boss.bouclierOuvert = false;
  boss.forceBouclier = 1;
  ondeAnubis(boss, boss.x, boss.y, 260, 520, ANUBIS_OR, 1);
  semerGrains(boss, boss.x, boss.y, 40, { couleurs: ANUBIS_BRAISES, force: 380, duree: 700 });
  scene.sonCombat?.("anubisBouclier");
}

function planterPiliers(scene, boss) {
  // Fait surgir les obélisques qui bordent le couloir, du bas jusqu’au-delà d’Anubis.
  const arene = boss.arene;
  const haut = boss.y - 500;
  for (let y = Math.min(arene.haut, arene.bas) - 380; y > haut; y -= 380) {
    for (const cote of [-1, 1]) {
      const objet = scene.add.image(arene.x + cote * (arene.demi + 52), y, "anubis-obelisque").setOrigin(0.5, 0.94).setDepth(1.45).setFlipX(cote > 0);
      objet.setScale(2, 0);
      scene.tweens.add({ targets: objet, scaleY: 2, duration: 420, delay: Math.random() * 260, ease: "Back.easeOut" });
      arene.piliers.push(objet);
    }
    arene.haut = y;
  }
}

function dessinerArene(scene, boss, delta) {
  // Deux tempêtes de sable ferment les côtés de l’écran.
  const arene = boss.arene;
  if (!arene || arene.force <= 0) return;
  const { width, height } = scene.scale;
  const haut = boss.centre.y - height / 2 - 40;
  for (const cote of [-1, 1]) {
    const bord = arene.x + cote * arene.demi;
    for (let i = 0; i < 4; i++) {
      const retrait = i * 26 + 9 * Math.sin(boss.age / 320 + i * 1.7);
      const x = bord + cote * retrait;
      const largeur = width;
      boss.dessin.fillStyle(i % 2 ? 0xc98a48 : 0xa8683c, 0.3 * arene.force);
      boss.dessin.fillRect(cote < 0 ? x - largeur : x, haut, largeur, height + 80);
    }
    // Des filets clairs montent à toute vitesse dans la tempête.
    for (let i = 0; i < 16; i++) {
      const x = bord + cote * (10 + (i * 37) % 170);
      const longueur = 50 + (i * 29) % 90;
      const y = haut + height + 80 - (boss.age * (0.5 + (i % 5) * 0.13) + i * 173) % (height + 80 + longueur);
      boss.dessin.fillStyle(i % 3 ? 0xf2c878 : 0xfff0c4, 0.5 * arene.force);
      boss.dessin.fillRect(2 * Math.round(x / 2), y, 4, longueur);
    }
    if (Math.random() < delta / 30) semerGrains(boss, bord + cote * 14, haut + Math.random() * height, 1, { force: 130, duree: 520 });
  }
}

function soufflerVagues(scene, boss, delta) {
  // À genoux, Anubis pousse des vagues de sable dans tout le couloir. Les passages se resserrent à chaque manche.
  const manche = ANUBIS_MANCHES[boss.manche];
  const arene = boss.arene;
  const distance = distanceAnubis(scene, boss);
  boss.depuisVague += delta;
  // Trop près, il n’a plus la force d’en lancer une nouvelle.
  if (!boss.souffle && boss.depuisVague >= manche.intervalle - 330 && distance > 420) boss.souffle = 0.001;
  if (!boss.souffle) return;
  const avant = boss.souffle;
  boss.souffle += delta;
  if (avant < 330 && boss.souffle >= 330) {
    boss.depuisVague = 0;
    const limite = arene.demi - manche.trou / 2 - 30;
    // Entre deux vagues, le passage ne s’éloigne jamais plus que le joueur ne peut marcher.
    boss.dernierTrou = tirerTrou(boss.dernierTrou, Math.min(0.72 * 240 * manche.intervalle / 1000, limite), limite);
    const trous = [{ centre: arene.x + boss.dernierTrou, taille: manche.trou }];
    const second = boss.dernierTrou + (boss.dernierTrou > 0 ? -1 : 1) * arene.demi;
    if (boss.manche === 0 && Math.abs(second) < limite) trous.push({ centre: arene.x + second, taille: manche.trou });
    const portee = Math.min(2900, distance + scene.scale.height * 0.55);
    creerVagueSable(scene, boss, {
      direction: "bas", position: boss.y + 170, debut: arene.x - arene.demi - 30, fin: arene.x + arene.demi + 30,
      trous, vitesse: manche.vitesse, portee, degats: ANUBIS_DEGATS.jugement,
    });
    semerGrains(boss, boss.x, boss.y + ANUBIS_PIEDS, 18, { force: 260, duree: 600 });
    if (distance < 1300) scene.sonCombat?.("anubisSable");
  }
  if (boss.souffle >= 620) boss.souffle = 0;
}

function distanceAnubis(scene, boss) {
  // Mesure la distance entre le joueur et le corps agenouillé d’Anubis.
  return Math.hypot(scene.joueur.x - boss.x, scene.joueur.y - boss.y - 50);
}

function avancerDuelAnubis(scene, boss, delta) {
  // Le joueur remonte le couloir contre les vagues. Le bouclier ne cède que lorsqu’il est tout près.
  const joueur = scene.joueur;
  const arene = boss.arene;
  boss.cadre = { x: arene.x, y: joueur.y - scene.scale.height * 0.26, lenteur: 110 };
  soufflerVagues(scene, boss, delta);
  if (boss.souffle) poserAnubis(boss, "souffleSable", boss.souffle);
  else poserAnubis(boss, "epuise", boss.age);
  joueur.x = Math.max(arene.x - arene.demi + 26, Math.min(arene.x + arene.demi - 26, joueur.x));
  joueur.y = Math.max(boss.y - 130, Math.min(arene.bas, joueur.y));
  ecarterJoueurDuBoss(scene, boss);
  const ouvert = distanceAnubis(scene, boss) < ANUBIS_PORTEE_BOUCLIER;
  if (ouvert !== boss.bouclierOuvert) {
    boss.bouclierOuvert = ouvert;
    scene.sonCombat?.(ouvert ? "anubisAnkh" : "anubisBouclier");
    ondeAnubis(boss, boss.x, boss.y, ouvert ? 320 : 220, 420, ouvert ? 0xffffff : ANUBIS_OR, 1);
  }
  dessinerArene(scene, boss, delta);
  placerBouclier(boss, delta);
}

function placerBouclier(boss, delta) {
  // Le bouclier tourne et respire. Il s’éteint quand le joueur est assez près pour frapper.
  if (!boss.bouclier) return;
  const cible = boss.bouclierOuvert ? 0 : 0.85;
  boss.forceBouclier += (cible - boss.forceBouclier) * (1 - Math.exp(-delta / 130));
  boss.choc = Math.max(0, (boss.choc || 0) - delta / 240);
  boss.bouclier.setPosition(boss.x, boss.y - 10 - boss.hauteurSaut).setFrame(Math.floor(boss.age / 80) % 8);
  boss.bouclier.setScale(2 + 0.05 * Math.sin(boss.age / 300) + 0.2 * boss.choc).setAlpha(Math.min(1, boss.forceBouclier + 0.4 * boss.choc));
}

function frapperAnubisEpuise(scene, boss) {
  // De loin, le coup ricoche sur le soleil. De près, il arrache un ankh et projette Anubis.
  if (!boss.bouclierOuvert) {
    if (boss.age < boss.prochainRicochet) return;
    boss.prochainRicochet = boss.age + 260;
    boss.choc = 1;
    const angle = Math.atan2(scene.joueur.y - boss.y, scene.joueur.x - boss.x);
    semerGrains(boss, boss.x + Math.cos(angle) * 165, boss.y + Math.sin(angle) * 165, 9, { couleurs: ANUBIS_BRAISES, force: 260, angle, ouverture: 1.6, duree: 380 });
    scene.sonCombat?.("anubisBouclier");
    return;
  }
  const dernier = boss.ankhsRestants === 1;
  briserAnkh(scene, boss);
  boss.solide = false;
  boss.souffle = 0;
  boss.gel = dernier ? 420 : 280;
  boss.eclair = 1;
  boss.frappeTemps = 200;
  dissiperVagues(scene, boss);
  scene.cameras.main.shake(560, 0.026);
  scene.sonCombat?.("anubisTranche");
  scene.sonCombat?.("anubisSaisie");
  const angle = Math.atan2(boss.y - scene.joueur.y, boss.x - scene.joueur.x);
  for (const ecart of [-0.7, 0.75]) trancher(boss, boss.x, boss.y, angle + Math.PI / 2 + ecart, 640, 460, 30);
  semerGrains(boss, boss.x, boss.y, 90, { couleurs: ANUBIS_BRAISES, force: 720, duree: 900, taille: 10 });
  if (dernier) return commencerExecution(scene, boss);
  changerEtatAnubis(scene, boss, "expulsion", true);
  boss.depart = { x: boss.x, y: boss.y };
  boss.vol = ANUBIS_ELANS[boss.manche];
  boss.manche++;
  planterObstacles(scene, boss);
}

function planterObstacles(scene, boss) {
  // Dresse deux obélisques sur la trajectoire d’Anubis : son corps va les traverser.
  boss.obstacles = [0.3, 0.68].map((place) => ({
    place, objet: scene.add.image(boss.arene.x + (place < 0.5 ? -14 : 16), boss.depart.y - boss.vol * place + 60, "anubis-obelisque").setOrigin(0.5, 0.94).setScale(2).setDepth(1.4),
  }));
}

function avancerExpulsion(scene, boss, delta) {
  // Le coup l’envoie rouler très loin. Il brise deux obélisques, s’écrase, puis se redresse sur un genou.
  const t = boss.etatTemps;
  const joueur = scene.joueur;
  const vol = part(t, 0, ANUBIS_EXPULSION.vol);
  const avance = 1 - Math.pow(1 - vol, 2.1);
  boss.x = boss.depart.x + (boss.arene.x - boss.depart.x) * avance;
  boss.y = boss.depart.y - boss.vol * avance;
  // Deux rebonds de plus en plus bas avant l’arrêt.
  const saut = avance < 0.62 ? avance / 0.62 : avance < 0.88 ? (avance - 0.62) / 0.26 : (avance - 0.88) / 0.12;
  boss.hauteurSaut = [150, 70, 22][avance < 0.62 ? 0 : avance < 0.88 ? 1 : 2] * Math.sin(Math.PI * Math.min(1, saut));
  if (t < ANUBIS_EXPULSION.releve) poserAnubis(boss, "recul", t * 0.84);
  else poserAnubis(boss, t < ANUBIS_EXPULSION.releve + 620 ? "releve" : "epuise", t - ANUBIS_EXPULSION.releve);
  if (passeInstant(t, delta, 120)) scene.sonCombat?.("anubisCri");
  for (const obstacle of boss.obstacles) {
    if (obstacle.brise || avance < obstacle.place) continue;
    obstacle.brise = true;
    briserPierre(scene, boss, obstacle.objet.x, obstacle.objet.y - 70, 18, 620);
    obstacle.objet.destroy();
    scene.cameras.main.shake(300, 0.018);
    boss.gel = 50;
    scene.sonCombat?.("anubisImpact");
  }
  for (const seuil of [0.62, 0.88, 0.995]) {
    const ancienne = 1 - Math.pow(1 - part(t - delta, 0, ANUBIS_EXPULSION.vol), 2.1);
    if (ancienne >= seuil || avance < seuil) continue;
    scene.cameras.main.shake(260, 0.014);
    ondeAnubis(boss, boss.x, boss.y + ANUBIS_PIEDS, 320, 480, 0xe8b468);
    semerGrains(boss, boss.x, boss.y + ANUBIS_PIEDS, 40, { force: 420, duree: 800, taille: 9 });
    scene.sonCombat?.("anubisPose");
  }
  if (vol < 1) semerGrains(boss, boss.x, boss.y - boss.hauteurSaut, 3, { couleurs: vol < 0.4 ? ANUBIS_BRAISES : ANUBIS_SABLES, force: 160, duree: 620, etendue: 40 });
  boss.traits = 0.8 * (1 - part(t, 300, 1000));
  // La caméra l’accompagne jusqu’au bout, puis revient vers le joueur.
  const bas = joueur.y - scene.scale.height * 0.26;
  boss.cadre = t < ANUBIS_EXPULSION.bouclier + 60 ? { x: boss.arene.x, y: boss.y + 60, lenteur: 90 } : { x: boss.arene.x, y: bas, lenteur: 150 };
  if (passeInstant(t, delta, ANUBIS_EXPULSION.vol)) {
    planterPiliers(scene, boss);
    boss.depuisVague = ANUBIS_MANCHES[boss.manche].intervalle;
  }
  if (passeInstant(t, delta, ANUBIS_EXPULSION.releve)) scene.sonCombat?.("anubisSoupir");
  if (passeInstant(t, delta, ANUBIS_EXPULSION.bouclier)) allumerBouclier(scene, boss);
  if (t > ANUBIS_EXPULSION.bouclier) soufflerVagues(scene, boss, delta);
  else boss.bouclierOuvert = true;
  dessinerArene(scene, boss, delta);
  placerBouclier(boss, delta);
  if (t < ANUBIS_EXPULSION.fin) return;
  boss.obstacles = null;
  boss.solide = true;
  changerEtatAnubis(scene, boss, "jugement", false);
}

function commencerExecution(scene, boss) {
  // Son dernier ankh a cédé : plus rien ne le protège. Le joueur se place pour en finir.
  changerEtatAnubis(scene, boss, "execution", true);
  scene.totalEliminations++;
  boss.bouclier.destroy();
  boss.bouclier = null;
  boss.membres = [];
  boss.voile.setDepth(-2.5); // L’obscurité passe derrière le joueur, qui reste en pleine lumière.
  boss.cadre = { x: boss.x, y: boss.y + 10, lenteur: 200 };
  boss.sens = 1;
  boss.placeJoueur = { x: scene.joueur.x, y: scene.joueur.y };
  scene.tweens.add({ targets: [boss.hud, scene.inventaireArmes, scene.barreVie, scene.indicateurDash], alpha: 0, duration: 400 });
}

function avancerExecution(scene, boss, delta) {
  // Bras, bras, jambe, jambe : le joueur traverse Anubis à chaque coup, puis le décapite.
  const t = boss.etatTemps;
  const pieds = boss.y + ANUBIS_PIEDS;
  if (boss.arene) boss.arene.force = 1 - part(t, 0, 900);
  dessinerArene(scene, boss, delta);
  boss.voileCouleur = 0x12061a;
  boss.voileOpacite = 0.72 * part(t, 0, 700) * (1 - part(t, ANUBIS_MORT.poussiere - 300, ANUBIS_MORT.banniere));
  boss.cadre.zoom = 1 + 0.18 * part(t, 900, 1500) + 0.3 * adoucir(part(t, ANUBIS_MORT.supplie, ANUBIS_MORT.tete)) - 0.48 * adoucir(part(t, ANUBIS_MORT.fontaine + 500, ANUBIS_MORT.poussiere));
  deplacerBourreau(scene, boss, t, delta);
  if (passeInstant(t, delta, 350)) scene.sonCombat?.("anubisSoupir");
  if (t < ANUBIS_COUPES[0]) {
    poserAnubis(boss, t < 300 ? "epuise" : "debout", t - 300);
    boss.jitterX = t > 1000 ? Math.round(Math.sin(t / 24) * 2) : 0;
  }
  for (let rang = 0; rang < 4; rang++) if (passeInstant(t, delta, ANUBIS_COUPES[rang])) couperMembre(scene, boss, rang);
  for (const [rang, geste] of [[0, "sansBaton"], [1, "sansBras"], [2, "uneJambe"], [3, "sansJambes"]]) {
    if (t >= ANUBIS_COUPES[rang] && t < (ANUBIS_COUPES[rang + 1] || ANUBIS_MORT.supplie)) poserAnubis(boss, geste, t - ANUBIS_COUPES[rang]);
  }
  saignerAnubis(boss, t, pieds, delta);
  if (t >= ANUBIS_MORT.supplie && t < ANUBIS_MORT.tete) {
    poserAnubis(boss, "supplie", t);
    boss.jitterX = Math.round(Math.sin(t / 30) * 1.5);
    if (passeInstant(t, delta, ANUBIS_MORT.supplie + 500)) scene.sonCombat?.("anubisGrogne");
  }
  if (passeInstant(t, delta, ANUBIS_MORT.tete)) decapiterAnubis(scene, boss);
  if (t >= ANUBIS_MORT.tete && t < ANUBIS_MORT.tete + 60) return;
  if (t >= ANUBIS_MORT.tete) avancerFinAnubis(scene, boss, t, delta, pieds);
}

function deplacerBourreau(scene, boss, temps, delta) {
  // Place le joueur à gauche, puis le fait traverser Anubis en un éclair à chaque coupe.
  const joueur = scene.joueur;
  const y = boss.y + 78;
  const coupes = [...ANUBIS_COUPES, ANUBIS_MORT.tete];
  const cote = (rang) => (rang % 2 ? 1 : -1) * [190, 190, 190, 190, 235, 265][rang];
  let x = boss.x + cote(0);
  let ligne = y;
  joueur.marcheX = joueur.marcheY = 0;
  if (temps < 600) {
    const p = adoucir(part(temps, 60, 600));
    x = boss.placeJoueur.x + (x - boss.placeJoueur.x) * p;
    ligne = boss.placeJoueur.y + (y - boss.placeJoueur.y) * p;
    joueur.marcheX = -0.01 + Math.sign(x - joueur.x);
  }
  for (let i = 0; i < coupes.length; i++) {
    const p = part(temps, coupes[i] - 70, coupes[i] + 40);
    if (p <= 0) break;
    x = boss.x + cote(i) + (cote(i + 1) - cote(i)) * p;
    if (p < 1) {
      joueur.enDash = true;
      joueur.marcheX = Math.sign(cote(i + 1));
    }
  }
  if (temps > 700) joueur.regardX = x < boss.x ? 1 : -1;
  joueur.regardY = 0;
  if (passeInstant(temps, delta, ANUBIS_COUPES[0] - 70)) jouerSon(sonDash);
  if (temps > ANUBIS_MORT.supplie && temps < ANUBIS_MORT.tete - 70) {
    // Il avance d’un pas lourd vers le dieu à terre, puis prend son élan.
    const approche = 46 * adoucir(part(temps, ANUBIS_MORT.supplie + 300, ANUBIS_MORT.tete - 700));
    const elan = 60 * adoucir(part(temps, ANUBIS_MORT.tete - 420, ANUBIS_MORT.tete - 160));
    x += (x < boss.x ? 1 : -1) * (approche - elan);
    if (approche > 1 && approche < 45) joueur.marcheX = x < boss.x ? 1 : -1;
  }
  joueur.setPosition(x, ligne);
}

function couperMembre(scene, boss, rang) {
  // Un éclair de lame, un arrêt sur image, et le membre part en tournoyant.
  const sens = rang % 2 ? -1 : 1;
  const pieds = boss.y + ANUBIS_PIEDS;
  const coupe = [
    { x: 40, y: -190, angle: -0.5, membres: [[0, 60], [6, 110]] },
    { x: -40, y: -190, angle: 0.5, membres: [[1, -60]] },
    { x: -34, y: -76, angle: 0.22, membres: [[2, -46]] },
    { x: 34, y: -70, angle: -0.2, membres: [[3, 46]] },
  ][rang];
  const x = boss.x + coupe.x;
  const y = pieds + coupe.y;
  frapperEnCinematique(scene, sens);
  boss.gel = 130;
  boss.eclair = 0.55;
  boss.frappeTemps = 150;
  scene.cameras.main.shake(260, 0.016);
  scene.sonCombat?.("anubisTranche");
  if (rang) jouerSon(sonDash);
  trancher(boss, x, y, coupe.angle, 760, 340, 24);
  trancher(boss, x, y, coupe.angle + 0.05, 420, 460, 10);
  jaillir(boss, x, y, 46, sens);
  for (const [cadre, decalage] of coupe.membres) {
    lancerEclat(scene, boss, "anubis-membres", boss.x + decalage, pieds - 8, {
      frame: cadre, hauteur: -coupe.y - 20, vx: sens * (rang > 1 ? 132 : 240 + 20 * Math.random()) * (cadre === 6 ? 1.3 : 1), vy: -10 + 40 * Math.random(), vz: 430,
      tour: sens * (cadre === 6 ? 13 : 9), duree: ANUBIS_MORT.banniere - ANUBIS_COUPES[rang], rebonds: 3, profondeur: 1.45,
      suivi: (eclat) => {
        // Le moignon fume tant que le membre vole.
        if (eclat.hauteur > 6) jaillir(boss, eclat.x, eclat.y - eclat.hauteur, 1, sens);
      },
    });
  }
}

function frapperEnCinematique(scene, sens) {
  // Déclenche un vrai coup d’épée du joueur, calé sur la coupe.
  scene.tempsCoup = debutFrappe;
  scene.visee = sens > 0 ? 0 : Math.PI;
  scene.faceCorps = scene.visee;
}

function jaillir(boss, x, y, nombre, sens) {
  // Projette l’or en fusion qui lui sert de sang, mêlé de gouttes noires.
  semerGrains(boss, x, y, nombre, { couleurs: ANUBIS_SANG, force: 380, angle: sens > 0 ? -0.5 : Math.PI + 0.5, ouverture: 1.9, gravite: 900, duree: 850, taille: 9, etendue: 8 });
}

function saignerAnubis(boss, temps, pieds, delta) {
  // Chaque moignon continue de perdre son or jusqu’à la fin.
  const plaies = [[42, -178], [-42, -178], [-30, -40], [30, -40]];
  for (let i = 0; i < 4; i++) {
    if (temps < ANUBIS_COUPES[i] || temps > ANUBIS_MORT.poussiere - 400 || Math.random() > delta / 60) continue;
    const bas = temps > ANUBIS_COUPES[3] + 300 && i < 2 ? 62 : 0;
    jaillir(boss, boss.x + plaies[i][0], pieds + plaies[i][1] + bas, 1, plaies[i][0]);
  }
}

function decapiterAnubis(scene, boss) {
  // Une seule image noire et blanche, un long silence, puis la tête se détache.
  const pieds = boss.y + ANUBIS_PIEDS;
  frapperEnCinematique(scene, 1);
  boss.gel = 620;
  boss.jitterX = 0;
  boss.eclair = 0;
  boss.masqueCouleur = "#fff6d8";
  boss.masqueOpacite = 1;
  boss.voileOpacite = 1;
  boss.voileCouleur = 0x000000;
  trancher(boss, boss.x, pieds - 128, -0.12, 1500, 900, 34);
  scene.cameras.main.shake(240, 0.01);
  scene.sonCombat?.("anubisDecapite");
}

function avancerFinAnubis(scene, boss, temps, delta, pieds) {
  // La tête vole, une colonne de lumière jaillit du cou, puis le dieu retourne au sable.
  if (passeInstant(temps, delta, ANUBIS_MORT.tete + 60) || !boss.teteCoupee) {
    boss.teteCoupee = true;
    boss.masqueOpacite = 0;
    boss.eclair = 1;
    scene.cameras.main.shake(900, 0.02);
    scene.sonCombat?.("anubisMort");
    lancerEclat(scene, boss, "anubis-membres", boss.x, pieds - 6, {
      frame: 4, hauteur: 130, vx: 30, vy: 40, vz: 640, tour: 8, duree: ANUBIS_MORT.banniere - ANUBIS_MORT.tete, rebonds: 3, profondeur: 1.6,
      // Ses yeux s’éteignent quand elle touche le sable.
      auSol: (eclat) => eclat.objet.setFrame(5),
      suivi: (eclat) => { if (eclat.hauteur > 6) jaillir(boss, eclat.x, eclat.y - eclat.hauteur, 1, 1); },
    });
    jaillir(boss, boss.x, pieds - 122, 70, 1);
    jaillir(boss, boss.x, pieds - 122, 70, -1);
  }
  poserAnubis(boss, "sansTete", temps);
  const fontaine = part(temps, ANUBIS_MORT.tete + 60, ANUBIS_MORT.fontaine) * (1 - part(temps, ANUBIS_MORT.poussiere - 500, ANUBIS_MORT.poussiere));
  if (fontaine > 0) {
    const largeur = (34 + 8 * Math.sin(temps / 30)) * fontaine;
    for (const [taille, couleur, opacite] of [[3, 0xff8a2e, 0.2], [1.7, 0xffc93c, 0.5], [0.8, ANUBIS_BLANC, 0.95]]) {
      boss.bras.fillStyle(couleur, opacite * fontaine);
      boss.bras.fillRect(Math.round(boss.x - largeur * taille / 2), pieds - 126 - 900 * fontaine, Math.round(largeur * taille), 900 * fontaine);
    }
    boss.jitterX = Math.round(Math.sin(temps / 21) * 3);
    if (Math.random() < delta / 10) semerGrains(boss, boss.x, pieds - 130, 3, { couleurs: ANUBIS_BRAISES, force: 620, angle: -Math.PI / 2, ouverture: 0.9, gravite: 800, duree: 1100, taille: 9 });
  }
  if (passeInstant(temps, delta, ANUBIS_MORT.poussiere - 700)) boss.masqueCouleur = "#e0a458";
  // Son corps se change en sable, puis s’effrite du sol jusqu’aux épaules.
  boss.masqueOpacite = part(temps, ANUBIS_MORT.poussiere - 700, ANUBIS_MORT.poussiere);
  const usure = part(temps, ANUBIS_MORT.poussiere, ANUBIS_MORT.banniere);
  if (usure > 0) {
    boss.jitterX = 0;
    boss.sprite.setAlpha(1 - usure);
    semerGrains(boss, boss.x, pieds - 130 * Math.random(), 4, { force: 170, angle: -0.5, ouverture: 1.4, duree: 1300, taille: 9, etendue: 46 });
  }
  if (passeInstant(temps, delta, ANUBIS_MORT.poussiere)) {
    scene.sonCombat?.("anubisSable");
    for (const eclat of boss.eclats) semerGrains(boss, eclat.x, eclat.y, 14, { force: 130, duree: 1100 });
  }
  if (passeInstant(temps, delta, ANUBIS_MORT.banniere)) {
    boss.sprite.setVisible(false);
    boss.eclair = 0.5;
    afficherBanniereVictoire(scene);
    scene.sonCombat?.("anubisAube");
    scene.tweens.add({ targets: [scene.inventaireArmes, scene.barreVie, scene.indicateurDash], alpha: 1, duration: 500 });
  }
  if (temps > ANUBIS_MORT.banniere + 900) boss.cadre = { x: scene.joueur.x, y: scene.joueur.y, lenteur: 260 };
  if (temps < ANUBIS_MORT.fin) return;
  nettoyerAnubis(scene, boss);
  terminerBoss(scene, boss);
}
