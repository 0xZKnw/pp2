// Les scènes du Colosse Nekhâros : sortie du tombeau, mue entre les deux phases, puis mort par l’épée du joueur.
// Les instants sont en millisecondes depuis le début de chaque scène.
const NEKHAROS_ENTREE = {
  sortie: 600, sorti: 3000, coups: [3150, 3450], pied: 3750, plantee: 4450, retrait: 4700,
  poings: 5000, appui: 5600, pousse: 5950, debout: 6250, enjambe: 6500, pas: 6750, atterrit: 7000, cri: 7100, enfoui: 7500, combat: 8400,
};
const NEKHAROS_MUE = { tremble: 700, cri: 2700, fin: 3900 };
const NEKHAROS_MORT = { genoux: 1000, lancer: 1350, vol: 280, explosion: 2700, chute: 600, reprise: 3400, rappel: 7000 };
// Taille du tombeau (en pixels du dessin), ligne qui sépare son dessus de sa face avant, et taille de la jambe.
const TOMBEAU = { largeur: 216, hauteur: 92, dessus: 51 };
const JAMBE = { largeur: 60, hauteur: 109 };
// Lignes de la case où se trouvent le haut du crâne et les mains posées sur les bords (images « appui »).
const NEKHAROS_SORTIE = { crane: 100, mains: [164, 170] };

function solTombeau(boss) {
  // Ligne du sol où repose le tombeau, un peu derrière la place finale du boss.
  return boss.tombeauY;
}

function sortirTombeau(boss, visible, image) {
  // Montre la partie haute du tombeau, comme s’il sortait du sable jusqu’à « visible » pixels du dessin.
  const sol = solTombeau(boss);
  const v = Math.max(0, Math.min(TOMBEAU.hauteur, Math.round(visible)));
  boss.tombeauFond.setVisible(v > 0).setFrame(image).setOrigin(0.5, 1);
  boss.tombeauFond.setPosition(boss.tombeauX, sol + (TOMBEAU.hauteur - v) * NEKHAROS_ECHELLE);
  boss.tombeauFond.setCrop(0, 0, TOMBEAU.largeur, v);
  boss.tombeauFace.setVisible(false);
}

function ouvrirTombeau(boss) {
  // Le tombeau ouvert est coupé en deux : le fond passe derrière la momie, la face avant devant.
  const sol = solTombeau(boss);
  boss.tombeauFond.setVisible(true).setFrame(6).setOrigin(0.5, 1).setPosition(boss.tombeauX, sol);
  boss.tombeauFond.setCrop(0, 0, TOMBEAU.largeur, TOMBEAU.dessus);
  boss.tombeauFace.setVisible(true).setFrame(6).setOrigin(0.5, 1).setPosition(boss.tombeauX, sol);
  boss.tombeauFace.setCrop(0, TOMBEAU.dessus, TOMBEAU.largeur, TOMBEAU.hauteur - TOMBEAU.dessus);
}

function enfouirTombeau(boss, progression) {
  // Le tombeau ouvert redescend dans le sable : on coupe sa partie basse au fur et à mesure.
  const v = Math.round(TOMBEAU.hauteur * (1 - progression));
  const decalage = (TOMBEAU.hauteur - v) * NEKHAROS_ECHELLE;
  const sol = solTombeau(boss);
  boss.tombeauFond.setPosition(boss.tombeauX, sol + decalage).setCrop(0, 0, TOMBEAU.largeur, Math.min(TOMBEAU.dessus, v));
  boss.tombeauFace.setPosition(boss.tombeauX, sol + decalage).setCrop(0, TOMBEAU.dessus, TOMBEAU.largeur, Math.max(0, v - TOMBEAU.dessus));
  boss.tombeauFond.setVisible(v > 0);
  boss.tombeauFace.setVisible(v > TOMBEAU.dessus);
}

function passeInstantNekharos(temps, delta, instant) {
  // Vrai seulement à l’image où le temps franchit l’instant donné.
  return temps >= instant && temps - delta < instant;
}

function avancerArriveeNekharos(scene, boss, delta) {
  // Le tombeau sort du sable, la dalle saute d’un coup de pied, puis la momie s’extrait et rugit.
  const t = boss.etatTemps;
  const e = NEKHAROS_ENTREE;
  const sol = solTombeau(boss);
  boss.pointAction = { x: boss.tombeauX, y: sol - 60 };
  if (t < e.sortie) {
    scene.cameras.main.shake(60, 0.002);
    if (Math.random() < delta / 40) semerSable(boss, boss.tombeauX + (Math.random() - 0.5) * 260, sol, 2, 90);
    if (passeInstantNekharos(t, delta, 100)) scene.sonCombat?.("anubisSable");
  } else if (t < e.sorti) {
    // Le tombeau monte et le sable glisse de son couvercle : six étapes de plus en plus propres.
    const p = (t - e.sortie) / (e.sorti - e.sortie);
    sortirTombeau(boss, TOMBEAU.hauteur * (1 - Math.pow(1 - p, 2)), Math.min(5, Math.floor(p * 6)));
    scene.cameras.main.shake(60, 0.004);
    if (Math.random() < delta / 25) {
      const cote = Math.random() < 0.5 ? -1 : 1;
      semerSable(boss, boss.tombeauX + cote * (200 + Math.random() * 30), sol - 20, 3, 120);
    }
    if (passeInstantNekharos(t, delta, e.sortie + 1200)) scene.sonCombat?.("anubisSable");
  } else if (t < e.pied) {
    sortirTombeau(boss, TOMBEAU.hauteur, 5);
    // Deux coups sourds de l’intérieur font trembler le couvercle.
    for (const instant of e.coups) {
      if (passeInstantNekharos(t, delta, instant)) {
        scene.cameras.main.shake(140, 0.006);
        noteBoss(scene, 60, 0.3, 0.2, 0, "sine", 40);
      }
      if (t >= instant && t < instant + 120) boss.tombeauFond.y -= 4;
    }
  }
  if (t >= e.pied) avancerDalleEtJambe(scene, boss, delta, t);
  if (t >= e.poings) avancerSortieMomie(scene, boss, delta, t);
  if (t >= e.enfoui) enfouirTombeau(boss, Math.min(1, (t - e.enfoui) / 1600));
  if (t < e.combat) return;
  boss.hud.setVisible(true).setAlpha(1);
  boss.pointAction = null;
  boss.sprite.setCrop().setDepth(1.5);
  boss.tombeauFond.setVisible(false);
  boss.tombeauFace.setVisible(false);
  boss.dalleDepart = boss.age;
  changerEtatNekharos(scene, boss, "combat", false);
}

function avancerDalleEtJambe(scene, boss, delta, t) {
  // Au coup de pied, la dalle s’envole en tournant, se plante dans le sable, et la jambe reste dressée.
  const e = NEKHAROS_ENTREE;
  const sol = solTombeau(boss);
  if (passeInstantNekharos(t, delta, e.pied)) {
    ouvrirTombeau(boss);
    scene.cameras.main.shake(260, 0.018);
    scene.sonCombat?.("anubisImpact");
    noteBoss(scene, 70, 0.5, 0.22, 0, "sawtooth", 35);
    semerSable(boss, boss.tombeauX, sol - 110, 24, 260, true);
  }
  const depart = { x: boss.tombeauX, y: sol - TOMBEAU.hauteur * NEKHAROS_ECHELLE + 42 };
  // La dalle retombe derrière le tombeau et s’y plante en biais, dans le sable.
  const pointe = { x: boss.tombeauX - 150, y: sol - 205 };
  const angleFinal = -0.5;
  // Le centre est placé pour que le bout bas de la dalle s’enfonce de 40 pixels sous la butte de sable.
  const enfonce = 40;
  const fin = {
    x: pointe.x + Math.cos(angleFinal) * (TOMBEAU.largeur - enfonce),
    y: pointe.y + Math.sin(angleFinal) * (TOMBEAU.largeur - enfonce),
  };
  const p = Math.min(1, (t - e.pied) / (e.plantee - e.pied));
  const x = depart.x + (fin.x - depart.x) * p;
  const y = depart.y + (fin.y - depart.y) * p - 300 * Math.sin(Math.PI * p);
  boss.dalle.setVisible(true).setPosition(Math.round(x), Math.round(y)).setRotation(angleFinal * p - 4 * Math.PI * (1 - p) * p);
  if (p < 1) {
    boss.ombre.fillStyle(0x1c0c16, 0.25);
    boss.ombre.fillEllipse(pointe.x * p + depart.x * (1 - p), sol, 120, 20);
  }
  if (passeInstantNekharos(t, delta, e.plantee)) {
    scene.cameras.main.shake(200, 0.012);
    scene.sonCombat?.("anubisChute");
    semerSable(boss, pointe.x, pointe.y, 20, 200, true);
  }
  if (t >= e.plantee) {
    // Plantée derrière le tombeau : elle passe sous lui à l’écran.
    boss.dalle.setDepth(1.1);
    boss.monticule.setVisible(true).setDepth(1.15).setPosition(pointe.x, pointe.y - 8);
  }
  // La jambe jaillit du côté des pieds, reste dressée et frémit, puis redescend dans le tombeau.
  // Sa base est au fond de l’ouverture : on n’en voit que ce qui dépasse.
  const base = sol - (TOMBEAU.hauteur - TOMBEAU.dessus) * NEKHAROS_ECHELLE - 30;
  const h = JAMBE.hauteur;
  let v = 0;
  if (t < e.retrait) v = Math.min(h, (t - e.pied) / 110 * h);
  else v = Math.max(0, h - (t - e.retrait) / 250 * h);
  const frisson = t < e.retrait ? Math.round(Math.sin(t / 40) * 2) : 0;
  boss.jambe.setVisible(v > 0).setPosition(boss.tombeauX + 125 + frisson, base + (h - v) * NEKHAROS_ECHELLE);
  boss.jambe.setCrop(0, 0, JAMBE.largeur, Math.round(v));
}

function piedsPourLigne(ligneEcran, ligneCase) {
  // Hauteur où placer les pieds pour qu’une ligne de la case du corps tombe sur une ligne de l’écran.
  return ligneEcran + (NEKHAROS_CASE.pieds - ligneCase) * NEKHAROS_ECHELLE;
}

function avancerSortieMomie(scene, boss, delta, t) {
  // Ses poings jaillissent du tombeau, ses mains s’abattent sur le rebord, il se hisse puis enjambe la face avant.
  const e = NEKHAROS_ENTREE;
  const sol = solTombeau(boss);
  const piedsFinal = boss.y + NEKHAROS_PIEDS;
  // Rebord avant de l’ouverture : tout ce qui est plus bas est caché par la face avant du tombeau.
  const rebord = sol - (TOMBEAU.hauteur - TOMBEAU.dessus) * NEKHAROS_ECHELLE;
  const piedsDebout = sol - 20;
  boss.sprite.setVisible(true);
  boss.sens = -1;
  boss.sansOmbre = true;
  if (t < e.enjambe) {
    let pieds;
    if (t < e.appui) {
      // Les deux poings sortent d’un coup avec le haut du crâne, puis ils tremblent de rage.
      const p = Math.min(1, (t - e.poings) / 260);
      const cache = piedsPourLigne(rebord - 24, NEKHAROS_SORTIE.crane);
      pieds = cache + 90 * Math.pow(1 - p, 2) + (p >= 1 ? Math.round(Math.sin(t / 30) * 2) : 0);
      poserNekharos(boss, "poings", 0);
      if (passeInstantNekharos(t, delta, e.poings)) {
        scene.sonCombat?.("anubisGrogne");
        scene.cameras.main.shake(180, 0.01);
        semerSable(boss, boss.tombeauX, rebord - 40, 14, 200, true);
      }
    } else if (t < e.debout) {
      // Les mains s’abattent sur le rebord ; la tête et les épaules montent pendant qu’il pousse.
      const image = t < e.pousse ? 0 : 1;
      const p = (t - e.appui) / (e.debout - e.appui);
      const depart = piedsPourLigne(rebord + 2, NEKHAROS_SORTIE.mains[0]) + 70;
      const fin = piedsPourLigne(rebord + 2, NEKHAROS_SORTIE.mains[1]);
      poserNekharos(boss, "appui", image);
      pieds = depart + (fin - depart) * (1 - Math.pow(1 - p, 3));
      if (passeInstantNekharos(t, delta, e.appui)) {
        scene.cameras.main.shake(220, 0.014);
        scene.sonCombat?.("anubisImpact");
        for (const cote of [-1, 1]) semerSable(boss, boss.tombeauX + cote * 95, rebord, 10, 160, true);
      }
    } else {
      // Dernier effort : il se redresse debout dans le tombeau.
      const p = (t - e.debout) / (e.enjambe - e.debout);
      const depart = piedsPourLigne(rebord + 2, NEKHAROS_SORTIE.mains[1]);
      poserNekharos(boss, "garde", 0);
      pieds = depart + (piedsDebout - depart) * (1 - Math.pow(1 - p, 2));
    }
    boss.hauteurSaut = piedsFinal - pieds;
    // Tout ce qui descend sous le bas du tombeau est coupé.
    const coupe = Math.round(NEKHAROS_CASE.pieds + (sol - 4 - pieds) / NEKHAROS_ECHELLE);
    boss.sprite.setCrop(0, 0, NEKHAROS_CASE.largeur, Math.max(0, Math.min(NEKHAROS_CASE.hauteur, coupe))).setDepth(1.5);
    return;
  }
  boss.sprite.setCrop();
  if (t < e.atterrit) {
    poserNekharos(boss, "enjambe", 0);
    if (t < e.pas) {
      // Il lève la jambe par-dessus le rebord, encore derrière la face avant.
      const p = (t - e.enjambe) / (e.pas - e.enjambe);
      boss.hauteurSaut = piedsFinal - (piedsDebout - 30 * Math.sin(p * Math.PI / 2));
      boss.sprite.setDepth(1.5);
      const coupe = Math.round(NEKHAROS_CASE.pieds + (sol - 4 - (piedsFinal - boss.hauteurSaut)) / NEKHAROS_ECHELLE);
      boss.sprite.setCrop(0, 0, NEKHAROS_CASE.largeur, Math.min(NEKHAROS_CASE.hauteur, coupe));
    } else {
      // Puis il passe devant et pose le pied dans le sable.
      const p = (t - e.pas) / (e.atterrit - e.pas);
      const depart = piedsDebout - 30;
      boss.hauteurSaut = piedsFinal - (depart + (piedsFinal - depart) * p * p);
      boss.sprite.setDepth(1.7);
      boss.sansOmbre = false;
    }
    return;
  }
  boss.sansOmbre = false;
  boss.hauteurSaut = 0;
  if (passeInstantNekharos(t, delta, e.atterrit)) {
    scene.cameras.main.shake(320, 0.022);
    scene.sonCombat?.("anubisChute");
    semerSable(boss, boss.x, piedsFinal, 30, 260, true);
    boss.eclats = boss.eclats || [];
    boss.eclats.push({ x: boss.x, y: piedsFinal, temps: 0 });
  }
  if (t < e.cri) {
    poserNekharos(boss, "garde", 0);
    return;
  }
  bouclerNekharos(boss, "cri", 2, 140);
  if (passeInstantNekharos(t, delta, e.cri + 100)) {
    scene.sonCombat?.("anubisCri");
    scene.cameras.main.shake(900, 0.012);
    boss.hud.setVisible(true);
  }
  boss.hud.setAlpha(Math.min(1, (t - e.cri) / 600));
  // L’onde du cri court sur le sable autour de ses pieds.
  const onde = (t - e.cri) * 0.8;
  boss.effets.lineStyle(6, 0xf2e0b4, Math.max(0, 1 - onde / 600));
  boss.effets.strokeEllipse(boss.x, piedsNekharos(boss), onde * 2, onde * 0.8);
}

function effacerDalle(boss) {
  // La dalle plantée s’efface dans un nuage de sable au début du combat.
  if (boss.dalleDepart === undefined || !boss.dalle?.visible) return;
  const p = (boss.age - boss.dalleDepart) / 700;
  boss.dalle.setAlpha(Math.max(0, 1 - p));
  boss.monticule.setAlpha(Math.max(0, 1 - p));
  if (Math.random() < 0.3 && p < 1) semerSable(boss, boss.monticule.x + (Math.random() - 0.5) * 80, boss.monticule.y, 1, 60);
  if (p < 1) return;
  boss.dalle.setVisible(false);
  boss.monticule.setVisible(false);
}

function commencerMueNekharos(scene, boss) {
  // À mi-vie, tout s’arrête : les bandages vont tomber.
  if (boss.attaque?.image) boss.attaque.image.destroy();
  for (const bloc of boss.blocs) bloc.image.destroy();
  boss.blocs.length = 0;
  boss.tornades.length = 0;
  boss.attaque = null;
  lacherJoueur(boss);
  boss.hauteurSaut = 0;
  changerEtatNekharos(scene, boss, "enrage", false);
  scene.sonCombat?.("anubisGrogne");
  noteBoss(scene, 75, 1, 0.22, 0, "sawtooth", 280);
}

function avancerMueNekharos(scene, boss, delta) {
  // Les bandages se défont du haut vers le bas et tombent, puis le corps nu hurle et la gemme s’allume.
  const t = boss.etatTemps;
  const m = NEKHAROS_MUE;
  repousserJoueurEnrage(scene, boss, delta, 260);
  if (t < m.tremble) {
    poserNekharos(boss, "garde", 0);
    boss.jitterX = Math.sin(t / 25) * 3 * t / m.tremble;
    return;
  }
  if (t < m.cri) {
    boss.jitterX = Math.sin(t / 25) * 2;
    const p = (t - m.tremble) / (m.cri - m.tremble);
    poserNekharos(boss, "mue", Math.min(9, Math.floor(p * 10)));
    // Les lambeaux se détachent à la hauteur où les bandes disparaissent.
    if (Math.random() < delta / 45) {
      const hauteur = 330 * (1 - p) + 20;
      boss.lambeaux.push({
        x: boss.x + (Math.random() - 0.5) * 220, y: piedsNekharos(boss) - hauteur, sol: piedsNekharos(boss) + (Math.random() - 0.5) * 50,
        vx: (Math.random() - 0.5) * 90, vy: -40, angle: Math.random() * 3, tourne: (Math.random() - 0.5) * 6,
        longueur: 18 + Math.random() * 26, temps: 0,
      });
    }
    if (Math.random() < delta / 300) scene.cameras.main.shake(80, 0.004);
    return;
  }
  boss.jitterX = 0;
  bouclerNekharos(boss, "cri2", 2, 120);
  if (passeInstantNekharos(t, delta, m.cri)) {
    scene.sonCombat?.("anubisCri");
    scene.cameras.main.shake(800, 0.016);
    scene.cameras.main.flash(150, 90, 200, 110);
    boss.hudNom.setColor("#c8ffd2");
  }
  const onde = (t - m.cri) * 0.9;
  boss.effets.lineStyle(8, 0x5cf07c, Math.max(0, 1 - onde / 700));
  boss.effets.strokeEllipse(boss.x, piedsNekharos(boss), onde * 2, onde * 0.8);
  dessinerLueurGemme(boss.effets, pointNekharos(boss, NEKHAROS_MAINS.gemme), 1);
  if (t < m.fin) return;
  boss.phase2 = true;
  boss.rang = 0;
  boss.attente = 500;
  changerEtatNekharos(scene, boss, "combat", false);
}

function avancerLambeaux(boss, delta) {
  // Les bandes tombées volent, se posent sur le sable puis s’effacent lentement.
  for (let i = boss.lambeaux.length - 1; i >= 0; i--) {
    const lambeau = boss.lambeaux[i];
    lambeau.temps += delta;
    if (lambeau.y < lambeau.sol) {
      lambeau.vy += 500 * delta / 1000;
      lambeau.x += (lambeau.vx + Math.sin(lambeau.temps / 120) * 40) * delta / 1000;
      lambeau.y = Math.min(lambeau.sol, lambeau.y + lambeau.vy * delta / 1000);
      lambeau.angle += lambeau.tourne * delta / 1000;
    }
    const vie = Math.min(1, (6000 - lambeau.temps) / 1500);
    if (vie <= 0) {
      boss.lambeaux.splice(i, 1);
      continue;
    }
    const posee = lambeau.y >= lambeau.sol;
    const dessin = posee ? boss.sol : boss.effets;
    const dx = Math.cos(lambeau.angle);
    const dy = posee ? Math.sin(lambeau.angle) * 0.25 : Math.sin(lambeau.angle);
    for (let d = 0; d < lambeau.longueur; d += 4) {
      const x = Math.round((lambeau.x + dx * d) / 2) * 2;
      const y = Math.round((lambeau.y + dy * d + Math.sin(d * 0.3 + lambeau.temps / 90) * (posee ? 0 : 3)) / 2) * 2;
      dessin.fillStyle(0x120c14, vie);
      dessin.fillRect(x - 4, y - 4, 8, 8);
      dessin.fillStyle(d % 12 < 6 ? 0xd6b98a : 0xa8875f, vie);
      dessin.fillRect(x - 2, y - 2, 6, 4);
    }
  }
}

function avancerMortNekharos(scene, boss, delta) {
  // Il tombe à genoux. Le joueur lance son épée dans la gemme, le colosse explose et l’épée retombe au sol.
  const m = NEKHAROS_MORT;
  if (!boss.mort) {
    boss.mort = { temps: 0 };
    for (const bloc of boss.blocs) bloc.image.destroy();
    if (boss.attaque?.image) boss.attaque.image.destroy();
    boss.blocs.length = 0;
    boss.tornades.length = 0;
    boss.attaque = null;
    lacherJoueur(boss);
    boss.hauteurSaut = 0;
    boss.jitterX = 0;
    boss.cinematique = true;
    regarderJoueur(scene, boss);
    boss.sprite.setVisible(true).setCrop();
  }
  const mort = boss.mort;
  mort.temps += delta;
  const t = mort.temps;
  if (!mort.explose) {
    poserNekharos(boss, "genoux", Math.min(2, Math.floor(t / (m.genoux / 3))));
    if (passeInstantNekharos(t, delta, m.genoux - 250)) {
      scene.cameras.main.shake(260, 0.014);
      scene.sonCombat?.("anubisChute");
      semerSable(boss, boss.x, piedsNekharos(boss), 20, 200, true);
    }
  }
  // À genoux, la gemme est 45 pixels du dessin plus bas que debout.
  const gemme = pointNekharos(boss, { x: NEKHAROS_MAINS.gemme.x, y: NEKHAROS_MAINS.gemme.y + 45 });
  if (t >= m.lancer && !mort.explose) lancerEpeeDansGemme(scene, boss, mort, gemme, delta);
  if (t >= m.explosion && !mort.explose) faireExploserNekharos(scene, boss, mort, gemme);
  if (mort.explose) avancerEpeeAuSol(scene, boss, mort, delta);
}

function lancerEpeeDansGemme(scene, boss, mort, gemme, delta) {
  // L’épée quitte la main du joueur et file droit dans la gemme, où elle reste plantée.
  const t = mort.temps - NEKHAROS_MORT.lancer;
  const joueur = scene.joueur;
  if (!boss.epeeVolante) {
    boss.epeeLancee = true;
    mort.depart = { x: joueur.x, y: joueur.y - 10 };
    mort.angle = Math.atan2(gemme.y - mort.depart.y, gemme.x - mort.depart.x);
    boss.epeeVolante = scene.add.image(mort.depart.x, mort.depart.y, "epee").setScale(2).setDepth(1.8).setRotation(mort.angle);
    scene.sonCombat?.("anubisFend");
  }
  const p = Math.min(1, t / NEKHAROS_MORT.vol);
  const planteX = gemme.x - Math.cos(mort.angle) * 24;
  const planteY = gemme.y - Math.sin(mort.angle) * 24;
  boss.epeeVolante.setPosition(mort.depart.x + (planteX - mort.depart.x) * p, mort.depart.y + (planteY - mort.depart.y) * p);
  if (p < 1) return;
  if (!mort.percee) {
    mort.percee = true;
    boss.gel = 160;
    scene.sonCombat?.("anubisPercee");
    scene.cameras.main.flash(160, 230, 255, 230);
    scene.cameras.main.shake(300, 0.014);
  }
  // Des fissures de lumière verte s’étirent depuis la gemme, de plus en plus longues.
  const force = Math.min(1, (t - NEKHAROS_MORT.vol) / (NEKHAROS_MORT.explosion - NEKHAROS_MORT.lancer - NEKHAROS_MORT.vol));
  boss.jitterX = Math.sin(mort.temps / 20) * 4 * force;
  for (let i = 0; i < 9; i++) {
    const angle = i * Math.PI * 2 / 9 + 0.3;
    const longueur = 40 + 220 * force * (0.6 + 0.4 * ((i * 7) % 5) / 4);
    boss.effets.lineStyle(10 * force + 2, 0x5cf07c, 0.8);
    boss.effets.lineBetween(gemme.x, gemme.y, gemme.x + Math.cos(angle) * longueur, gemme.y + Math.sin(angle) * longueur * 0.8);
    boss.effets.lineStyle(4 * force + 1, 0xd4ffd8, 1);
    boss.effets.lineBetween(gemme.x, gemme.y, gemme.x + Math.cos(angle) * longueur * 0.8, gemme.y + Math.sin(angle) * longueur * 0.64);
  }
  dessinerLueurGemme(boss.effets, gemme, 1);
  if (Math.floor(mort.temps / 160) !== Math.floor((mort.temps - delta) / 160)) {
    noteBoss(scene, 300 + 500 * force, 0.08, 0.06, 0, "square", 600 + 600 * force);
  }
}

function faireExploserNekharos(scene, boss, mort, gemme) {
  // Le corps éclate. L’épée est projetée en l’air et retombera près du joueur.
  mort.explose = true;
  mort.chute = 0;
  mort.depart = { x: gemme.x, y: gemme.y };
  mort.arrivee = { x: boss.x + boss.sens * -60, y: piedsNekharos(boss) - 6 };
  boss.sprite.setVisible(false);
  boss.sansOmbre = true;
  boss.jitterX = 0;
  explosionFinaleBoss(scene, gemme.x, gemme.y);
  scene.cameras.main.shake(520, 0.03);
  scene.cameras.main.flash(240, 200, 255, 200);
  scene.sonCombat?.("roquette");
  afficherBanniereVictoire(scene);
  if (boss.hud) {
    const hud = boss.hud;
    boss.hud = null;
    dissiperEffet(scene, hud, 420);
  }
  // Les lambeaux de la mue partent avec lui.
  for (let i = 0; i < 30; i++) {
    boss.lambeaux.push({
      x: gemme.x, y: gemme.y, sol: piedsNekharos(boss) + (Math.random() - 0.5) * 120,
      vx: (Math.random() - 0.5) * 520, vy: -200 - Math.random() * 300, angle: Math.random() * 3,
      tourne: (Math.random() - 0.5) * 12, longueur: 10 + Math.random() * 20, temps: 2500,
    });
  }
}

function avancerEpeeAuSol(scene, boss, mort, delta) {
  // L’épée retombe en tournant puis attend le joueur. S’il tarde, elle revient seule dans sa main.
  mort.chute += delta;
  const epee = boss.epeeVolante;
  const p = Math.min(1, mort.chute / NEKHAROS_MORT.chute);
  if (p < 1) {
    const x = mort.depart.x + (mort.arrivee.x - mort.depart.x) * p;
    const y = mort.depart.y + (mort.arrivee.y - mort.depart.y) * p - 160 * Math.sin(Math.PI * p);
    epee.setPosition(x, y).setRotation(mort.angle + p * 9);
    return;
  }
  if (!mort.posee) {
    mort.posee = true;
    epee.setPosition(mort.arrivee.x, mort.arrivee.y).setRotation(-0.35);
    scene.sonCombat?.("acier");
    semerSable(boss, mort.arrivee.x, mort.arrivee.y, 8, 90, true);
  }
  // Un reflet passe sur la lame pour attirer l’œil.
  const reflet = (mort.chute % 900) / 900;
  boss.effets.fillStyle(0xffffff, Math.sin(Math.PI * reflet) * 0.9);
  boss.effets.fillRect(Math.round(mort.arrivee.x - 30 + 60 * reflet), Math.round(mort.arrivee.y - 14 + 10 * reflet), 4, 4);
  if (mort.temps >= NEKHAROS_MORT.reprise) boss.cinematique = false;
  const joueur = scene.joueur;
  const proche = Math.hypot(joueur.x - epee.x, joueur.y - epee.y) < 70;
  if (mort.temps >= NEKHAROS_MORT.rappel && !mort.rappel) mort.rappel = { x: epee.x, y: epee.y, temps: 0 };
  if (mort.rappel) {
    // L’épée oubliée revole vers le joueur.
    mort.rappel.temps += delta;
    const q = Math.min(1, mort.rappel.temps / 300);
    epee.setPosition(mort.rappel.x + (joueur.x - mort.rappel.x) * q, mort.rappel.y + (joueur.y - mort.rappel.y) * q).setRotation(-0.35 + q * 6);
    if (q < 1) return;
  } else if (!proche || boss.cinematique) {
    return;
  }
  ramasserEpee(scene, boss);
}

function ramasserEpee(scene, boss) {
  // Le joueur reprend son épée : la scène se termine et la récompense apparaît.
  boss.epeeLancee = false;
  scene.sonCombat?.("lame");
  boss.cinematique = false;
  terminerBoss(scene, boss);
}
