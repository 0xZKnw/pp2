// Les trois scènes de Serkhât : son arrivée, sa mue à mi-vie et sa mort. Le joueur reste libre et rien ne le blesse pendant ces moments.
// Les instants sont en millisecondes depuis le début de la scène.
const SCORPION_ARRIVEE = { spirale: 2500, tours: 2.1, dard: 2700, plonge: 4560, sortie: 5300, cri: 5650, combat: 7200 };
const SCORPION_MUE = { cri: 700, rupture: 1750, combat: 4100, distance: 520 };

function centreSceneScorpion(scene, boss, part = 0.5) {
  // Point situé entre le joueur et le scorpion, sans jamais sortir le joueur du cadre.
  const joueur = scene.joueur;
  const zoom = zoomScorpion(scene.scale);
  const limiteX = scene.scale.width / zoom * 0.34;
  const limiteY = scene.scale.height / zoom * 0.26;
  return {
    x: joueur.x + Math.max(-limiteX, Math.min(limiteX, (boss.x - joueur.x) * part)),
    y: joueur.y + Math.max(-limiteY, Math.min(limiteY, (boss.y - joueur.y) * part)),
  };
}

function avancerArriveeScorpion(scene, boss, delta) {
  // Le sable se plisse en grands anneaux autour du joueur, le dard sort et le regarde, puis le scorpion jaillit de l’autre côté.
  const a = SCORPION_ARRIVEE;
  const t = boss.etatTemps;
  const joueur = scene.joueur;
  const { pointe } = boss.queue;
  const sol = joueur.y + QUEUE_PIED_JOUEUR;
  const zoom = zoomScorpion(scene.scale);
  boss.cadreScene = { x: joueur.x, y: joueur.y, zoom, lenteur: 260 };
  if (passeInstant(t, delta, 60) || passeInstant(t, delta, 1300)) scene.sonCombat?.("scorpionGronde", 0.8);
  if (t < a.spirale) {
    // La spirale entre par la gauche de l’écran et se resserre : on devine une longueur folle.
    const k = t / a.spirale;
    boss.centreSpirale ||= { x: joueur.x, y: sol };
    const angle = Math.PI + a.tours * 2 * Math.PI * k;
    const rayon = 1350 - 900 * k;
    const x = boss.centreSpirale.x + Math.cos(angle) * rayon;
    const y = boss.centreSpirale.y + Math.sin(angle) * rayon * 0.62;
    if (!boss.queue.sillons.length) poserSillon(scene, boss, x, y, angle + Math.PI / 2);
    pointe.x = x;
    pointe.y = y;
    plierSillon(scene, boss, x, y);
    if (Math.floor(t / 70) !== Math.floor((t - delta) / 70)) souleverPoussiere(scene, boss, x, y);
    return;
  }
  boss.trouArrivee ||= { x: joueur.x - 330, y: sol - 20 };
  const trou = boss.trouArrivee;
  if (t < a.dard) {
    filerPointe(scene, boss, trou.x, trou.y, 1300, delta);
    return;
  }
  if (t < a.plonge) {
    // Il sort anneau par anneau, se balance, fixe le joueur, puis redescend.
    const geste = boss.queue.geste || commencerGeste(boss, "percee", trou.x, trou.y, joueur.x < trou.x ? -1 : 1);
    avancerGesteQueue(geste, delta);
    if (geste.avant < 3 && geste.image >= 3) {
      scene.sonCombat?.("scorpionPercee", 0.8);
      scene.cameras.main.shake(260, 0.009);
      projeterMottes(scene, boss, trou.x, trou.y, 9, 300);
    }
    return;
  }
  if (!boss.placeArrivee) {
    // Le corps sort toujours de l’autre côté du joueur, même s’il a bougé pendant l’attente.
    boss.placeArrivee = true;
    boss.queue.geste = null;
    boss.x = joueur.x + SCORPION_PLACE + 60;
    boss.y = sol - SCORPION_SOL;
    boss.sens = -1;
    lancerOndeQueue(boss);
    scene.sonCombat?.("scorpionGronde", 1);
  }
  boss.cadreScene = { ...centreSceneScorpion(scene, boss), zoom, lenteur: 260 };
  if (t < a.sortie) {
    // Une bosse passe sous le joueur sans le blesser et rejoint le corps enfoui.
    filerPointe(scene, boss, boss.x, sol, 1150, delta);
    if (t > a.sortie - 500) for (const ecart of [-260, 0, 260]) piocherImage(scene, boss.queue.fissures, Math.max(0, Math.min(5, Math.floor((t - a.sortie + 500) / 500 * 6))), boss.x + ecart, sol, -0.7);
    return;
  }
  if (passeInstant(t, delta, a.sortie)) {
    scene.sonCombat?.("scorpionSurgit");
    scene.cameras.main.shake(420, 0.02);
    creerSillage(boss);
    for (const ecart of [-400, -180, 60, 300, 690]) jaillirSable(scene, boss, boss.x + ecart, sol + 6 + Math.random() * 14, true);
  }
  const sortie = Math.min(1, (t - a.sortie) / 240);
  boss.enfoui = (1 - sortie) ** 2;
  if (t < a.cri) poserImageScorpion(boss, "marteau", 4);
  else {
    if (passeInstant(t, delta, a.cri)) {
      scene.sonCombat?.("scorpionCri");
      scene.cameras.main.shake(700, 0.008);
    }
    if (t < a.combat - 250) poserImageScorpion(boss, "cri", Math.min(5, Math.floor((t - a.cri) / 90) < 4 ? Math.floor((t - a.cri) / 90) : 4 + Math.floor(t / 80) % 2));
    else poserScorpion(boss, "repos", boss.age / 1200 % 1);
    boss.hud.setVisible(true).setAlpha(Math.min(1, (t - a.cri) / 500));
  }
  roderPointe(scene, boss, delta);
  if (t < a.combat) return;
  boss.cadreScene = null;
  boss.enfoui = 0;
  changerEtatScorpion(scene, boss, "combat");
}

function commencerMueScorpion(scene, boss) {
  // À la moitié de sa vie, il interrompt tout et arrache sa queue au désert.
  boss.vagues.length = 0;
  boss.ordre.length = 0;
  boss.enfoui = 0;
  // Une queue surprise dehors rentre d’abord dans son trou.
  if (boss.queue.geste) rappelerQueue(scene, boss);
  for (const mur of boss.queue.murs) mur.rappel = true;
  for (const sillon of boss.queue.sillons) sillon.plat = false;
  scene.telegraphes?.clear();
  changerEtatScorpion(scene, boss, "enrage");
  boss.sprite.clearTint();
  boss.frappeTemps = 0;
}

function rappelerQueue(scene, boss) {
  // Reprend la planche en cours là où la queue commence à rentrer.
  const { geste } = boss.queue;
  if (geste.entier) {
    // Corps et queue sont sur la même image : le sable qui jaillit couvre le retour au corps seul.
    boss.queue.geste = null;
    gerberCorps(scene, boss, geste.nom === "fronde" ? 1 : -1);
    return;
  }
  const { total } = SCORPION_PLANCHES[geste.nom];
  geste.image = Math.max(geste.image, total - 8);
  geste.fin = total;
  geste.temps = 0;
  geste.rythme = 0.8;
}

function avancerMueScorpion(scene, boss, delta) {
  // Il plante ses pinces, tire de toutes ses forces, et la queue entière s’arrache du sable et s’enroule en trois tours autour du joueur.
  const m = SCORPION_MUE;
  const t = boss.etatTemps;
  const { sillons } = boss.queue;
  boss.cadreScene = { ...centreSceneScorpion(scene, boss, 0.3), zoom: zoomScorpion(scene.scale) * (t < m.rupture - 300 ? 0.92 : 0.8), lenteur: 240 };
  // Il écarte doucement le joueur, sans le blesser.
  repousserJoueurEnrage(scene, boss, delta, m.distance);
  if (t < m.cri) {
    if (passeInstant(t, delta, delta)) scene.sonCombat?.("scorpionBlesse");
    poserImageScorpion(boss, "touche", Math.floor(t / 90) % 2);
    boss.secousse = 6 * (1 - t / m.cri);
    if (boss.queue.geste && avancerGesteQueue(boss.queue.geste, delta)) boss.queue.geste = null;
    return;
  }
  if (t < m.rupture) {
    // La braise gagne la trace, du scorpion jusqu’au trou d’où tout va sortir.
    if (passeInstant(t, delta, m.cri)) {
      boss.queue.geste = null;
      boss.placeSpirale = placerSpirale(scene, boss);
      scene.sonCombat?.("scorpionGronde", 0.7);
      scene.cameras.main.shake(m.rupture - m.cri, 0.006);
    }
    const { trou } = boss.placeSpirale;
    filerPointe(scene, boss, trou.x, trou.y, 1900, delta);
    poserImageScorpion(boss, "tire", t < m.cri + 200 ? Math.floor((t - m.cri) / 100) : 2 + Math.floor(t / 90) % 2);
    boss.secousse = 2;
    const front = sillons.length * (t - m.cri) / (m.rupture - m.cri - 150);
    for (let i = 0; i < Math.min(sillons.length, front); i++) sillons[i].alerteFin = boss.age + 60;
    return;
  }
  if (passeInstant(t, delta, m.rupture)) {
    const { centre, sens } = boss.placeSpirale;
    boss.phase2 = true;
    boss.secousse = 0;
    commencerGeste(boss, "spirale", centre.x, centre.y, sens, { fin: SCORPION_PLANCHES.spirale.tient }).auSol = true;
    scene.sonCombat?.("scorpionSurgit", 0.85);
    scene.cameras.main.shake(1100, 0.014);
  }
  if (avancerGesteQueue(boss.queue.geste, delta)) {
    const { centre, sens } = boss.placeSpirale;
    commencerGeste(boss, "spirale", centre.x, centre.y, sens, { debut: SCORPION_PLANCHES.spirale.tient, fin: SCORPION_PLANCHES.spirale.arme }).auSol = true;
    if (!boss.criMue) {
      // La spirale formée, il rugit.
      boss.criMue = t;
      scene.sonCombat?.("scorpionCri", 0.88);
      scene.cameras.main.shake(700, 0.007);
    }
  }
  if (!boss.criMue) poserImageScorpion(boss, "tire", t < m.rupture + 80 ? 4 : 5 + Math.floor(t / 80) % 2);
  else poserImageScorpion(boss, "cri", t < boss.criMue + 360 ? Math.floor((t - boss.criMue) / 90) : 4 + Math.floor(t / 80) % 2);
  if (t < m.combat) return;
  boss.cadreScene = null;
  boss.secousse = 0;
  boss.rang = 0;
  boss.attente = 0;
  // La spirale est déjà en place : elle ouvre la seconde phase.
  changerEtatScorpion(scene, boss, "combat");
  lancerAttaqueScorpion(scene, boss, "spirale");
  boss.ordre = SCORPION_CYCLES[1].slice(1);
  boss.rang = 1;
}

function avancerDefaiteScorpion(scene, boss, delta) {
  // Sa queue s’arrache du sable sur toute sa longueur, se tord et retombe morceau par morceau. Il s’écroule, se change en grès, se fend, et le vent emporte son sable.
  // Corps et queue sont peints ensemble sur la planche « fin ». Ses numéros d’image donnent les moments des bruits et des secousses.
  const { fin } = SCORPION_PLANCHES;
  const { queue } = boss;
  const premier = boss.vaincuTemps === 0;
  boss.vaincuTemps += delta;
  const sol = solScorpion(boss);
  const zoom = zoomScorpion(scene.scale);
  if (premier) {
    boss.vagues.length = 0;
    cacherPrisesQueue(scene, boss);
    boss.enfoui = 0;
    if (queue.geste) rappelerQueue(scene, boss);
    for (const mur of queue.murs) mur.rappel = true;
    scene.sonCombat?.("scorpionBlesse", 0.85);
  }
  // La caméra se cale sur lui pour montrer toute sa queue, tant que le joueur reste dans le cadre.
  const limite = scene.scale.width / (zoom * 0.8) * 0.43;
  boss.cadreScene = { x: scene.joueur.x + Math.max(-limite, Math.min(limite, boss.x - scene.joueur.x)), y: centreSceneScorpion(scene, boss).y - 90, zoom: zoom * 0.8, lenteur: 420 };
  if (queue.geste?.nom !== "fin") {
    // Une queue surprise dehors rentre d’abord dans son trou.
    boss.secousse = 5;
    poserImageScorpion(boss, "touche", Math.floor(boss.vaincuTemps / 110) % 2);
    if (queue.geste && !avancerGesteQueue(queue.geste, delta)) return;
    commencerGeste(boss, "fin", boss.x, sol, boss.sens).entier = true;
    scene.sonCombat?.("scorpionSurgit", 0.8);
    scene.sonCombat?.("scorpionCri", 0.8);
    scene.cameras.main.shake(900, 0.012);
  }
  const { geste } = queue;
  boss.secousse = 0;
  boss.finTemps = (boss.finTemps || 0) + delta;
  const termine = avancerGesteQueue(geste, delta);
  if (geste.image !== geste.avant) sonnerFinScorpion(scene, boss, geste.image, sol);
  // La trace de la queue s’efface pendant que le corps devient sable, et son ombre avec lui.
  const part = (debut, dernier) => Math.max(0, Math.min(1, (geste.image - debut) / (dernier - debut)));
  boss.traceAlpha = 1 - part(fin.gres, fin.vent);
  boss.sprite.setAlpha(1 - part(fin.croule, fin.vent));
  if (termine) boss.fini = true;
}

function sonnerFinScorpion(scene, boss, image, sol) {
  // Accompagne la planche de sa mort : un bruit et une secousse pour chaque moment fort.
  const { fin } = SCORPION_PLANCHES;
  if (image < fin.tombe) {
    if (image % 4 === 0) scene.sonCombat?.(image < fin.tord ? "scorpionPercee" : "scorpionFouet", 0.8 + Math.random() * 0.3);
    return;
  }
  if (image < fin.choc) {
    // Un morceau de queue touche le sol toutes les deux images.
    if ((image - fin.tombe) % 2 === 0 && image > fin.tombe + 2) {
      scene.sonCombat?.("scorpionClaque", 0.9 + Math.random() * 0.3);
      scene.cameras.main.shake(130, 0.007);
    }
    return;
  }
  if (image === fin.choc) {
    scene.sonCombat?.("scorpionMort");
    scene.sonCombat?.("scorpionChoc", 0.8);
    scene.cameras.main.shake(420, 0.022);
    afficherBanniereVictoire(scene);
    const { hud } = boss;
    boss.hud = null;
    if (hud) dissiperEffet(scene, hud, 420);
  }
  if (image >= fin.gres && image < fin.croule && (image - fin.gres) % 3 === 0) scene.sonCombat?.("scorpionFissure", 0.7 + Math.random() * 0.2);
  if (image === fin.croule) {
    scene.sonCombat?.("scorpionGronde", 0.75);
    scene.cameras.main.shake(900, 0.009);
  }
  if (image > fin.croule && image < fin.vent && image % 3 === 0) souleverPoussiere(scene, boss, boss.x + (Math.random() - 0.5) * 900, sol + 10);
}
