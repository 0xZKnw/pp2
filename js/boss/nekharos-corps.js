function assemblerNekharos(nu) {
  // Prépare une fois les membres de chaque costume autour des pivots de la momie d’origine.
  const pieces = { jambeLointaine: {} };
  for (const [nom, { x, y, lignes }] of Object.entries(NEKHAROS_COSTUMES[Number(nu)])) {
    const toile = document.createElement("canvas");
    toile.width = lignes[0].length;
    toile.height = lignes.length;
    const c = toile.getContext("2d");
    for (let ligne = 0; ligne < lignes.length; ligne++) {
      for (let colonne = 0; colonne < toile.width; colonne++) {
        const pixel = lignes[ligne][colonne];
        if (pixel === ".") continue;
        c.fillStyle = NEKHAROS_COULEURS[pixel];
        c.fillRect(colonne, ligne, 1, 1);
      }
    }
    pieces[nom] = { toile, x, y };
    // La jambe éloignée reste dans l’ombre lorsque les deux pieds se dépassent.
    if (["cuisse", "mollet", "pied"].includes(nom)) {
      const ombre = document.createElement("canvas");
      ombre.width = toile.width;
      ombre.height = toile.height;
      const fond = ombre.getContext("2d");
      fond.drawImage(toile, 0, 0);
      fond.globalCompositeOperation = "source-atop";
      fond.fillStyle = "rgba(20, 10, 39, 0.32)";
      fond.fillRect(0, 0, ombre.width, ombre.height);
      pieces.jambeLointaine[nom] = { toile: ombre, x, y };
    }
  }
  pieces.hanche = dessinerHancheNekharos();
  pieces.appui = nu ? null : dessinerAppuiNekharos();
  pieces.mains = mainsNekharos(nu);
  pieces.cuissePliee = nu ? cuissePlieeNekharos() : null;
  return pieces;
}

function pieceNekharos(c, piece, x, y, angle = 0, echelleX = 1, echelleY = 1) {
  // Pose une pièce sur son pivot et laisse la grille de pixels bien nette.
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.rotate(angle);
  c.scale(echelleX, echelleY);
  c.drawImage(piece.toile, piece.x, piece.y);
  c.restore();
}

function osNekharos(c, piece, a, b, largeur, hauteur, miroir = 1) {
  // Relie deux articulations sans changer l’épaisseur du membre.
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  const repos = Math.atan2(hauteur, largeur * miroir);
  const longueur = Math.hypot(b.x - a.x, b.y - a.y);
  const facteur = longueur / Math.hypot(largeur, hauteur);
  c.save();
  c.translate(Math.round(a.x), Math.round(a.y));
  c.rotate(angle);
  c.scale(facteur, 1);
  c.rotate(-repos);
  c.scale(miroir, 1);
  c.drawImage(piece.toile, piece.x, piece.y);
  c.restore();
}

function articulationNekharos(a, b, longueur, sens) {
  // Plie le coude ou le genou du côté choisi en gardant les deux segments de longueur comparable.
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distance = Math.hypot(dx, dy) || 1;
  const pli = sens * Math.sqrt(Math.max(0, longueur * longueur - distance * distance / 4));
  return { x: (a.x + b.x) / 2 - dy * pli / distance, y: (a.y + b.y) / 2 + dx * pli / distance };
}

function deplacerPoseNekharos(point, x, y, p) {
  // Interpole la position d’une articulation entre deux temps forts du geste.
  point.x += (x - point.x) * p;
  point.y += (y - point.y) * p;
}

function courirDansTornades(pied, libre, pas, force) {
  // Le talon se lève avant la poussée. La jambe repart du même angle au changement de pas.
  const f = progressionNekharos;
  const poussee = f(pas, 0.66, 1);
  const repli = f(pas, 0, 0.3);
  const extension = f(pas, 0.3, 1);
  const hauteur = libre ? 10 + 13 * repli - 23 * extension : 10 * poussee;
  const angle = libre ? 0.46 + 0.3 * repli - 0.76 * f(pas, 0.28, 0.8) : 0.46 * poussee;
  pied.y -= force * hauteur;
  pied.angle += force * (angle - pied.angle);
}

function marcherNekharos(pose, foulee, boss) {
  // Le pied en appui compense le déplacement du corps. L’autre décolle par le talon.
  const cycle = foulee.distance / NEKHAROS_COURSE.pas;
  const pas = cycle % 1;
  const poids = progressionNekharos(foulee.poids, 0, 1);
  const vent = poids * progressionNekharos(foulee.tempete || 0, 0, 1);
  const amplitude = NEKHAROS_COURSE.pas / NEKHAROS_ECHELLE;
  for (const sens of [-1, 1]) {
    const pied = sens < 0 ? pose.arriere : pose.avant;
    const libre = Math.floor(cycle) % 2 === (sens < 0 ? 0 : 1);
    const appui = foulee.appuis?.[sens < 0 ? 0 : 1];
    const departX = appui ? 170 + (appui.x - boss.x) * boss.sens / NEKHAROS_ECHELLE :
      170 + NEKHAROS_COURSE.avance + amplitude * ((libre ? -0.5 : 0.5) - pas) * foulee.x;
    const departY = appui ? 249 + (appui.y - boss.y) / NEKHAROS_ECHELLE :
      249 - sens * NEKHAROS_COURSE.profondeur + amplitude * ((libre ? -0.5 : 0.5) - pas) * foulee.y;
    // Le talon décolle avant la pointe. Le genou passe en avant puis la jambe se déplie.
    const avance = libre ? progressionNekharos(pas, 0.11, 0.96) : 0;
    const leve = libre ? progressionNekharos(pas, 0.1, 0.54) - progressionNekharos(pas, 0.54, 1) : 0;
    const portee = amplitude * (1.5 - pas);
    // Le premier appui part de la garde large. Les suivants passent sur deux lignes décalées en profondeur.
    const x = departX + (170 + NEKHAROS_COURSE.avance + portee * foulee.x - departX) * avance;
    const y = departY + (249 - sens * NEKHAROS_COURSE.profondeur + portee * foulee.y - departY) * avance;
    // À l’arrêt, le pied libre se pose en premier. L’autre rejoint la garde à son tour.
    const retour = 1 - foulee.poids;
    const reprise = libre ? progressionNekharos(retour, 0, 0.55) : progressionNekharos(retour, 0.45, 1);
    const appuiActif = boss.court ? 1 : 1 - reprise;
    deplacerPoseNekharos(pied, x, y - 14 * leve * (1 - vent), appuiActif);
    pied.angle = appuiActif * leve * (0.68 - 1.12 * pas);
    if (vent) courirDansTornades(pied, libre, pas, vent * appuiActif);
    if (!boss.court) pied.y -= 6 * Math.sin(Math.PI * reprise);
  }
  // Le bassin amortit la pose du pied, puis remonte au passage de la jambe libre.
  const phase = cycle * Math.PI;
  // Le bassin descend juste après le contact, puis remonte lentement sur la jambe porteuse.
  const appui = progressionNekharos(pas, 0, 0.17) - progressionNekharos(pas, 0.17, 0.8);
  const transfert = Math.sin(2 * phase - 0.6);
  const bras = Math.cos(phase - 0.16);
  pose.bassin.y += poids * (0.5 + 3.8 * appui);
  pose.bassin.x += poids * (1.4 * transfert + 1);
  pose.angle += poids * (0.08 + 0.032 * appui);
  pose.cou -= poids * (0.08 + 0.028 * appui);
  pose.souffle += poids * (-1.1 * appui - pose.souffle);
  // En course, le bassin amortit la réception puis remonte pendant la suspension.
  const impulsion = Math.cos(2 * Math.PI * (pas - 0.27));
  pose.bassin.y += vent * (4.8 * impulsion - 2 * appui);
  pose.angle += vent * (0.13 + 0.025 * impulsion);
  pose.cou -= vent * (0.11 + 0.025 * impulsion);
  pose.pagne += vent * (0.27 + 0.055 * Math.sin(2 * phase - 0.6));
  pose.marche = poids;
  // La hanche du pied qui avance précède légèrement le contact du talon.
  pose.rotationBassin = poids * 6 * Math.cos(phase + 0.18);
  // Les épaules tournent à l’inverse des hanches. Le poignet suit le coude avec un léger retard.
  pose.rotationEpaules = poids * bras * 1.5;
  for (const sens of [-1, 1]) {
    const epaule = epauleNekharos(pose, sens);
    const main = sens < 0 ? pose.gauche : pose.droite;
    const elan = -sens * bras;
    const angle = sens * 0.31 - 0.26 + 0.22 * elan;
    const pli = sens * 0.09 + 0.39 - sens * 0.26 * Math.cos(phase - 0.52);
    // Interpole les angles au démarrage et au freinage pour ne pas étirer les bras.
    const coude = coudeNekharos(epaule, main, sens, pose);
    const depart = Math.atan2(coude.x - epaule.x, coude.y - epaule.y);
    const poignet = Math.atan2(main.x - coude.x, main.y - coude.y);
    // Le bras opposé au genou levé entraîne le buste. Le coude reste fléchi en arrière.
    const brasCourse = -0.49 + 0.18 * sens + 0.61 * elan;
    const avantBrasCourse = 0.99 - sens * 0.57 * Math.cos(phase - 0.36);
    plierBrasNekharos(epaule, main,
      depart + poids * (angle - depart) + vent * (brasCourse - angle),
      poignet + poids * (pli - poignet) + vent * (avantBrasCourse - pli));
  }
}

function plierBrasNekharos(epaule, main, angle, pli) {
  // Les deux angles sont mesurés depuis la verticale, avec les longueurs de la planche.
  main.coude = {
    x: epaule.x + Math.hypot(28, 10) * Math.sin(angle),
    y: epaule.y + Math.hypot(28, 10) * Math.cos(angle),
  };
  main.x = main.coude.x + Math.hypot(31, 11) * Math.sin(pli);
  main.y = main.coude.y + Math.hypot(31, 11) * Math.cos(pli);
}

function squeletteNekharos(boss) {
  // Les poignets, chevilles et le bassin pilotent le geste. Le sol est à la ligne 266.
  const f = progressionNekharos;
  const age = boss.age;
  const t = boss.attaque?.temps || 0;
  const geste = boss.geste;
  const souffle = Math.sin(age / (boss.phase2 ? 210 : 330));
  const rythme = age / (boss.phase2 ? 210 : 330);
  const pose = {
    pagne: 0.045 * Math.sin(rythme - 1),
    bassin: { x: 170, y: 183 }, angle: 0.04, cou: 0, souffle: 3 * souffle,
    gauche: { x: 117 + 5 * souffle, y: 204 - 4 * souffle },
    droite: { x: 234 + 5 * souffle, y: 194 + 5 * souffle },
    arriere: { x: 122, y: 249 }, avant: { x: 216, y: 249 },
  };
  if (boss.foulee && boss.etat === "combat") {
    marcherNekharos(pose, boss.foulee, boss);
    const pas = Math.PI * boss.foulee.distance / NEKHAROS_COURSE.pas;
    const poids = progressionNekharos(boss.foulee.poids, 0, 1);
    pose.pagne += poids * (0.12 + 0.09 * Math.sin(pas - 0.8));
    pose.cou += poids * 0.024 * Math.sin(2 * pas - 1.1);
    pose.effort = poids;
  } else if (geste === "appui") {
    const e = NEKHAROS_ENTREE;
    const temps = boss.etatTemps;
    const traction = f(temps, e.pousse, e.enjambe);
    const rebord = solTombeau(boss) - (TOMBEAU.hauteur - TOMBEAU.dessus) * NEKHAROS_ECHELLE;
    pose.rebord = Math.round(NEKHAROS_CASE.pieds + (rebord - piedsNekharos(boss) + boss.hauteurSaut) / NEKHAROS_ECHELLE);
    pose.ouverte = true;
    pose.angle += 0.23 * traction;
    pose.effort = traction;
    pose.cou += 0.25 * Math.sin(Math.PI * traction) - 0.19 * traction;
    pose.bassin.x -= 6 * Math.sin(Math.PI * traction);
    pose.souffle -= 4 * Math.sin(Math.PI * traction);
    for (const sens of [-1, 1]) {
      // La main passe derrière la pierre à la montée, puis se referme devant le rebord.
      const main = sens > 0 ? pose.droite : pose.gauche;
      const instant = e.mains[sens > 0 ? 0 : 1];
      const lever = f(temps, instant - 310, instant - 95);
      const poser = f(temps, instant - 95, instant);
      const fin = e.enjambe - 160 + (sens > 0 ? 0 : 24);
      const relache = f(temps, fin, e.enjambe);
      main.devant = lever === 1;
      main.prise = 1 - relache;
      // Les doigts du milieu accrochent la pierre en premier. L’auriculaire se décolle avant l’index.
      main.serrage = f(temps, instant - 70, instant + 100) - f(temps, fin - 65, fin + 55);
      main.pression = f(temps, instant, instant + 45) - f(temps, instant + 45, instant + 135);
      main.decolle = relache;
      main.ombre = poser * (1 - f(temps, fin, fin + 55));
      main.rebord = pose.rebord;
      deplacerPoseNekharos(main, sens > 0 ? 227 : 127,
        pose.rebord + 21 - 39 * lever + 16 * poser - 10 * Math.sin(Math.PI * relache), main.prise);
    }
  } else if (geste === "enjambe") {
    const e = NEKHAROS_ENTREE;
    const temps = boss.etatTemps;
    const saut = f(temps, e.enjambe, e.pas) - f(temps, e.pas, e.atterrit - 55);
    const retard = f(temps, e.enjambe + 90, e.pas + 70) - f(temps, e.pas + 70, e.atterrit);
    const elan = 1 - f(temps, e.enjambe, e.pas);
    pose.angle += 0.23 * elan - 0.09 * saut + 0.12 * retard;
    pose.cou -= 0.19 * elan;
    pose.ouverte = temps < e.atterrit - 55;
    pose.pagne += 0.35 * retard - 0.2 * saut;
    pose.avant.angle = -0.46 * saut;
    pose.arriere.angle = 0.38 * retard;
    pose.cou += 0.16 * retard;
    pose.avant.y -= 42 * saut;
    pose.avant.x += 13 * saut;
    pose.arriere.y -= 27 * retard;
    pose.arriere.x -= 8 * retard;
    pose.gauche.x -= 28 * saut;
    pose.gauche.y -= 31 * retard;
    pose.droite.x += 26 * saut;
    pose.droite.y -= 38 * saut;
  } else if (geste === "mue") {
    // Il se contracte puis écarte les poignets pour rompre les dernières attaches.
    const temps = boss.etatTemps;
    const serre = f(temps, 700, 1220) - f(temps, 1240, 1530);
    const ouvre = f(temps, 1240, 1560) - f(temps, 2030, 2640);
    pose.ouverture = serre + ouvre;
    pose.effort = serre;
    pose.machoire = 0.56 * ouvre;
    const rupture = Math.sin(Math.PI * f(temps, 1240, 1750));
    pose.pagne += 0.36 * rupture;
    pose.cou += 0.09 * serre * Math.sin(temps / 42) - 0.18 * rupture;
    pose.bassin.x -= 7 * rupture;
    pose.droite.y -= 14 * rupture;
    pose.angle += 0.21 * serre - 0.16 * ouvre;
    pose.cou += 0.29 * serre - 0.2 * ouvre;
    pose.bassin.y += 10 * serre - 5 * ouvre;
    pose.gauche.x += 38 * serre - 35 * ouvre;
    pose.droite.x -= 33 * serre - 28 * ouvre;
    pose.gauche.y -= 32 * serre + 56 * ouvre;
    pose.droite.y -= 28 * serre + 48 * ouvre;
  } else if (boss.attaque?.type === "tornades") {
    // Ramasse les poings contre la gemme, se redresse sur le cri puis relâche les épaules.
    const charge = f(t, 0, 310) - f(t, 310, 480);
    const cri = f(t, 310, 510) - f(t, 880, NEKHAROS_TORNADES.cri);
    pose.machoire = cri;
    pose.effort = charge;
    pose.pagne -= 0.29 * cri;
    pose.cou += 0.07 * cri * Math.sin(t / 57);
    pose.bassin.y += 14 * charge - 6 * cri;
    pose.angle += 0.21 * charge - 0.19 * cri;
    pose.cou += 0.16 * charge - 0.37 * cri;
    // Les coudes s’écartent et les poings remontent au-dessus des épaules.
    const leve = f(t, 290, 550) - f(t, 900, NEKHAROS_TORNADES.cri);
    for (const sens of [-1, 1]) {
      const epaule = epauleNekharos(pose, sens);
      const main = sens < 0 ? pose.gauche : pose.droite;
      const angle = 0.62 + 0.22 * charge + 1.44 * cri;
      const pli = 0.12 - 1.78 * charge + 2.58 * leve;
      plierBrasNekharos(epaule, main, sens * angle, sens * pli);
    }
  } else if (geste === "cri" || geste === "cri2") {
    const debut = boss.etat === "arrivee" ? boss.etatTemps - NEKHAROS_ENTREE.cri :
      boss.etat === "enrage" ? boss.etatTemps - NEKHAROS_MUE.cri : t;
    const duree = boss.etat === "arrivee" ? NEKHAROS_ENTREE.combat - NEKHAROS_ENTREE.cri :
      boss.etat === "enrage" ? NEKHAROS_MUE.fin - NEKHAROS_MUE.cri : NEKHAROS_TORNADES.cri;
    const entree = boss.etat === "arrivee";
    const p = f(debut, 0, entree ? 450 : 280) - f(debut, duree - (entree ? 530 : 300), duree);
    // Il inspire en se tassant, projette le torse, puis laisse retomber les bras l’un après l’autre.
    const inspire = f(debut, 0, 155) - f(debut, 155, 330);
    const onde = Math.sin(debut / 80) * p;
    pose.machoire = (0.88 + 0.12 * onde) * (f(debut, 145, 300) - f(debut, duree - 460, duree - 120));
    pose.effort = inspire;
    pose.bassin.y += 12 * inspire - 5 * p + 2 * onde;
    pose.pagne += 0.18 * p - 0.25 * inspire;
    pose.cou = -0.38 * p + 0.24 * inspire + 0.06 * onde;
    pose.angle += 0.25 * inspire - 0.18 * p;
    pose.souffle += 3 * onde;
    deplacerPoseNekharos(pose.gauche, 91, 94 + 5 * souffle, p);
    const avant = f(debut, 85, entree ? 510 : 345) - f(debut, duree - 410, duree - 40);
    deplacerPoseNekharos(pose.droite, 247 + 6 * onde, 91 - 6 * souffle, avant);
    pose.gauche.x -= 6 * onde;
    pose.gauche.y -= 21 * Math.sin(p * Math.PI);
    pose.droite.y -= 17 * Math.sin(avant * Math.PI);
  } else if (geste === "pietine" || geste === "pietine2") {
    const pied = NEKHAROS_PIETINE;
    const p = f(t, 0, pied.leve) - f(t, pied.tenu - 134, pied.tenu);
    const choc = f(t, pied.tenu - 65, pied.tenu + 65) - f(t, pied.tenu + 65, pied.fin);
    pose.effort = p;
    pose.machoire = 0.65 * choc;
    // Le pied libre revient au-dessus du repère avant le coup, le talon arrière pousse au sol.
    const bascule = f(t, pied.tenu - 155, pied.tenu) - f(t, pied.tenu, pied.fin);
    pose.arriere.angle = 0.15 * bascule;
    pose.arriere.y -= 3 * bascule;
    pose.avant.angle = -0.25 * p;
    pose.cou += 0.24 * p - 0.19 * choc;
    pose.angle += 0.25 * choc;
    pose.pagne += 0.26 * p - 0.3 * choc;
    pose.gauche.y -= 28 * choc;
    pose.droite.x += 18 * choc;
    pose.bassin.x += 12 * choc - 19 * p;
    pose.bassin.y += 12 * (f(t, 610, 700) - f(t, 700, 1000));
    pose.avant.y -= 48 * p;
    pose.avant.x += 6 * p;
    pose.gauche.x -= 28 * p;
    pose.droite.y -= 76 * p;
    pose.angle -= 0.21 * p;
  } else if (geste === "rayon") {
    pose.souffle = 0;
    pose.angle = 0;
    const r = NEKHAROS_RAYON;
    const tir = t % (r.charge + r.tir + 80);
    const charge = f(tir, 0, r.charge) - f(tir, r.charge, r.charge + r.tir);
    // La main se desserre pendant la charge de la gemme, puis se contracte au recul.
    pose.ouverte = charge > 0.55;
    pose.gauche.x -= 12 + 19 * charge;
    pose.droite.x += 15 + 13 * charge;
    pose.gauche.y -= 34 * charge;
    pose.droite.y -= 18 * charge;
    // Le buste reste aligné sur le couloir, les épaules encaissent chaque décharge.
    const choc = f(tir, r.charge, r.charge + 48) - f(tir, r.charge + 48, r.charge + r.tir + 80);
    pose.gauche.x -= 17 * choc;
    pose.droite.x += 12 * choc;
    pose.gauche.y += 15 * choc;
    pose.droite.y += 16 * choc;
    // Le bassin tourne autour de la gemme pour garder le rayon au même endroit.
    pose.angle = 0.13 * charge - 0.23 * choc;
    pose.bassin.x += 5 * (1 - Math.cos(pose.angle)) - 29 * Math.sin(pose.angle);
    pose.bassin.y += 29 * (Math.cos(pose.angle) - 1) - 5 * Math.sin(pose.angle);
    pose.effort = charge;
    pose.machoire = 0.55 * choc;
    pose.pagne -= 0.32 * choc;
    pose.cou = -0.18 * charge - 0.21 * choc;
  } else if (geste === "recul") {
    // Fléchit les jambes, ramène le genou avant et amortit le poids à la réception.
    const r = NEKHAROS_RECUL;
    const elan = f(t, 0, r.impulsion) - f(t, r.impulsion, r.impulsion + 140);
    const vol = f(t, r.impulsion, r.impulsion + 190) - f(t, r.sol - 180, r.sol);
    const choc = f(t, r.sol - 40, r.sol + 60) - f(t, r.sol + 60, r.fin);
    pose.bassin.y += 15 * elan - 5 * vol + 18 * choc;
    pose.angle += 0.19 * elan - 0.16 * vol + 0.22 * choc;
    pose.pagne -= 0.4 * vol - 0.27 * choc;
    pose.cou += 0.19 * vol - 0.13 * choc;
    pose.avant.angle = -0.48 * vol;
    pose.arriere.angle = 0.38 * vol;
    pose.avant.x += 12 * vol;
    pose.avant.y -= 32 * vol;
    pose.arriere.y -= 9 * vol;
    pose.arriere.x -= 9 * vol;
    pose.gauche.x += 28 * vol;
    pose.equilibre = f(t, 0, r.impulsion) - f(t, r.sol - 80, r.sol + 130);
    pose.balance = 0.9 - vol;
    pose.gauche.y += 12 * elan - 54 * vol;
    pose.droite.x += 16 * choc;
    pose.droite.y += 10 * elan - 41 * vol + 11 * choc;
  } else if (geste === "arrache" || geste === "souleve" || geste === "lance") {
    const cycle = t % NEKHAROS_BLOC.duree;
    const bas = f(cycle, 0, 220) - f(cycle, 300, 610);
    const lever = f(cycle, 300, 825);
    const jet = f(cycle, 885, 1020);
    const retour = f(cycle, 1000, NEKHAROS_BLOC.duree);
    pose.retourPierre = f(cycle, 880, 990) - f(cycle, 1090, NEKHAROS_BLOC.duree);
    const prise = f(cycle, 0, 170) - retour;
    pose.cou += 0.23 * bas + 0.17 * lever - 0.42 * jet + 0.25 * retour;
    pose.pagne += 0.16 * bas - 0.18 * lever + 0.49 * jet - 0.31 * retour;
    pose.effort = bas + lever - jet;
    pose.machoire = 0.55 * (jet - retour);
    const poussee = f(cycle, 800, 990) - f(cycle, 990, NEKHAROS_BLOC.duree);
    pose.arriere.angle = 0.27 * poussee;
    pose.arriere.y -= 4 * poussee;
    pose.bassin.y += 30 * bas - 4 * poussee;
    pose.angle += 0.38 * bas - 0.17 * lever + 0.42 * jet - 0.25 * retour;
    pose.bassin.x += -7 * lever + 20 * jet - 13 * retour;
    // Les poings se referment sur les deux angles du bloc et accompagnent son départ.
    const centre = 169.5 - 8 * lever + 57 * jet;
    const hauteur = 178 + 38 * bas - 111 * lever + 66 * jet;
    const soutien = f(cycle, 260, 730);
    const ecart = 29 - 6 * soutien;
    const paume = hauteur + 13 + 9 * soutien;
    deplacerPoseNekharos(pose.gauche, centre - ecart, paume, prise);
    deplacerPoseNekharos(pose.droite, centre + ecart, paume, prise);
    if (cycle >= 180 && cycle < 1120) {
      // La main reste ouverte pendant le suivi du lancer, même une fois le bloc parti.
      pose.prisePierre = { serrage: f(cycle, 180, 320) - f(cycle, 940, 1030), retour: f(cycle, 1000, 1120) };
    }
    if (cycle >= 200 && cycle < NEKHAROS_BLOC.lancer) {
      pose.blocTenu = { x: centre, y: hauteur };
    }
  } else if (geste === "genoux") {
    pose.ouverte = boss.mort.temps > NEKHAROS_MORT.genou;
    agenouillerNekharos(pose, boss.mort.temps);
  } else if (boss.attaque?.type === "bande") {
    animerBrasBandeNekharos(pose, boss.attaque);
  } else if (boss.etat === "arrivee") {
    const chute = boss.etatTemps - NEKHAROS_ENTREE.atterrit;
    const choc = f(chute, 0, 95) - f(chute, 95, 510);
    pose.bassin.y += 23 * choc;
    pose.angle += 0.26 * choc;
    const amorti = f(chute, 40, 180) - f(chute, 180, 680);
    pose.gauche.x -= 13 * amorti;
    pose.droite.x += 12 * amorti;
    pose.gauche.y += 24 * amorti;
    pose.droite.y += 26 * amorti;
    pose.cou += 0.27 * amorti;
    pose.pagne -= 0.29 * amorti;
  } else {
    // Les pieds restent plantés. Les épaules suivent le transfert du poids avec un léger retard.
    const poids = Math.sin(rythme * 0.5);
    pose.bassin.x += 6 * poids;
    pose.bassin.y += 3 * Math.cos(rythme);
    pose.angle += 0.07 * Math.sin(rythme - 0.5);
    pose.cou -= 0.1 * Math.sin(rythme - 1.1);
    pose.gauche.x -= 8 * Math.cos(rythme);
    pose.droite.y -= 9 * Math.sin(rythme - 0.7);
    if (boss.phase2) {
      pose.angle += 0.1;
      pose.droite.y -= 21;
      pose.gauche.y -= 11;
    }
  }
  return pose;
}

function agenouillerNekharos(pose, t) {
  // Un genou lâche, puis l’autre. Le torse se redresse une dernière fois pour exposer la gemme.
  const f = progressionNekharos;
  const m = NEKHAROS_MORT;
  const premier = f(t, 180, m.genou);
  const second = f(t, m.genou + 200, m.chuteGenoux);
  const effondre = f(t, m.chuteGenoux - 210, m.chuteGenoux + 240) - f(t, m.chuteGenoux + 510, m.lancer - 510);
  const impact = m.lancer + m.vol;
  const recul = f(t, impact, impact + 150) - f(t, impact + 150, impact + 620);
  const dernier = f(t, m.pied, m.explosion - 220);
  const souffle = Math.sin(t / 185) * second * (1 - dernier);
  const heurt = Math.sin(Math.PI * f(t, m.pied, m.pied + 400));
  pose.machoire = 0.55 * effondre + 0.9 * recul + 0.8 * dernier;
  pose.pagne += 0.26 * (premier - second) - 0.25 * recul;
  pose.chute = [premier, second];
  pose.bassin.x += -13 * premier + 9 * second;
  pose.bassin.y += 22 * premier + 17 * second + 2 * effondre;
  // Les genoux restent devant les chevilles. Le talon éloigné disparaît sous le pagne.
  deplacerPoseNekharos(pose.arriere, 112, 251, premier);
  deplacerPoseNekharos(pose.avant, 185, 249, second);
  pose.arriere.angle = -0.18 * premier;
  pose.avant.angle = 0.12 * second;
  pose.souffle *= 1 - second;
  pose.angle = 0.21 * (premier - second) + 0.36 * effondre - 0.26 * recul - 0.14 * dernier;
  pose.cou = 0.48 * premier - 0.74 * f(t, m.chuteGenoux + 510, m.lancer - 450) - 0.34 * recul - 0.24 * dernier;
  deplacerPoseNekharos(pose.gauche, 103, 221 + 24 * effondre, premier);
  deplacerPoseNekharos(pose.droite, 228, 219 + 25 * effondre + 24 * f(t, impact, m.saut), second);
  deplacerPoseNekharos(pose.gauche, 71, 192, dernier);
  deplacerPoseNekharos(pose.droite, 269, 190, dernier);
  const impactGenoux = Math.sin(Math.PI * f(t, m.genou, m.genou + 260)) +
    Math.sin(Math.PI * f(t, m.chuteGenoux, m.chuteGenoux + 320));
  pose.cou += 0.09 * souffle - 0.24 * heurt + 0.13 * impactGenoux;
  pose.gauche.y += 7 * impactGenoux;
  pose.droite.y += 4 * impactGenoux;
  pose.gauche.y += 4 * souffle - 21 * recul - 13 * heurt;
  pose.droite.y -= 3 * souffle + 14 * recul + 22 * heurt;
}

function animerBrasBandeNekharos(pose, attaque) {
  // Le premier lancer part du bras avant. Le second traverse le torse depuis l’autre épaule.
  const f = progressionNekharos;
  const t = attaque.temps;
  const seconde = attaque.compte === 1;
  const main = seconde ? pose.gauche : pose.droite;
  const libre = seconde ? pose.droite : pose.gauche;
  // Le bassin précède le bras. La deuxième main balaie le torse en revers.
  const phase = t / NEKHAROS_BANDE.armer;
  const arme = f(phase, 0, 0.58);
  const transfert = f(phase, 0.49, 0.93);
  const lancer = f(phase, 0.63, 1);
  const arc = Math.sin(lancer * Math.PI);
  const tension = attaque.retour ? f(attaque.longueur, 0, NEKHAROS_BANDE.portee) : 1;
  const recul = attaque.retour ? Math.sin(Math.PI * tension) : 0;
  pose.angle = (-0.22 * arme + 0.41 * transfert) * tension - 0.08 * recul;
  pose.cou -= pose.angle * 0.65;
  pose.bassin.x += (-13 * arme + 24 * transfert) * tension;
  pose.bassin.y += (10 * arme - 6 * transfert - 5 * arc) * tension + 4 * recul;
  const cible = seconde ? NEKHAROS_MAINS.bande2 : NEKHAROS_MAINS.bande;
  const departX = seconde ? 85 : 211;
  const departY = seconde ? 144 : 102;
  deplacerPoseNekharos(main, departX + (cible.x - departX) * lancer + 12 * arc,
    departY + (cible.y - departY) * lancer - (seconde ? 29 : 14) * arc, arme * tension);
  main.y -= 13 * recul;
  deplacerPoseNekharos(libre, seconde ? 240 : 106, 167 + 31 * transfert, arme * tension);
  libre.x -= 14 * arc;
  if (!seconde) {
    // Le bras libre se replie près des côtes, puis s’ouvre pour équilibrer le lancer.
    pose.equilibre = arme * tension;
    pose.balance = transfert;
  }
  pose.pagne += 0.32 * arc - 0.19 * recul;
  pose.effort = arme * tension;
  if (!attaque.prise) return;
  const u = attaque.prise.temps;
  const tirer = f(u, 95, 365);
  const charge = f(u, 315, 640);
  const hanche = f(u, 660, 805);
  const coup = f(u, 712, 820);
  const suite = f(u, 820, 908);
  pose.machoire = 0.55 * (coup - f(u, 920, 1170));
  pose.pagne += 0.32 * (charge - coup) - 0.29 * (coup - f(u, 900, 1190));
  const pousse = hanche - f(u, 885, 1110);
  pose.arriere.angle = 0.32 * pousse;
  pose.arriere.y -= 5 * pousse;
  pose.direct = charge - coup;
  pose.equilibre = (pose.equilibre || 0) * (1 - tirer);
  pose.rabat = f(u, 590, 685) - f(u, 800, 900);
  pose.descente = f(u, 654, 820);
  const retour = f(u, 990, 1380);
  // Le bassin pivote avant le poing, puis l’épaule poursuit sa course après l’impact.
  pose.angle += -0.37 * tirer - 0.08 * charge + 0.55 * hanche + 0.06 * suite - 0.35 * retour;
  pose.cou = -0.65 * pose.angle * (1 - retour);
  pose.bassin.x += -26 * tirer - 6 * charge + 40 * hanche + 7 * suite - 26 * retour;
  pose.bassin.y += 9 * charge - 15 * hanche + 2 * retour;
  deplacerPoseNekharos(main, seconde ? 141 : 198, 180, tirer);
  deplacerPoseNekharos(pose.gauche, 174, 151, charge);
  deplacerPoseNekharos(pose.gauche, 111, 201, pose.descente);
  deplacerPoseNekharos(pose.droite, 189, 128, charge);
  deplacerPoseNekharos(pose.droite, 291 + 12 * suite, 171 - 6 * suite, coup);
  deplacerPoseNekharos(pose.droite, 234, 194, retour);
  deplacerPoseNekharos(pose.gauche, 117, 204, retour);
}

function ajusterJambeNekharos(c, piece, sens, hanche, genou, pied) {
  // Courbe la jambe sur une seule silhouette. Chaque rangée de lin ne sert qu’une fois.
  const largeur = piece.toile.width;
  const hauteur = Math.round(pied.y) - Math.round(hanche.y);
  const amplitude = pied.x - hanche.x - sens * 32;
  const flexion = Math.max(-6, Math.min(6, (genou.x - (hanche.x + pied.x) / 2) * 0.38));
  c.save();
  c.translate(Math.round(hanche.x), Math.round(hanche.y));
  c.scale(-sens, 1);
  // Sur la planche, 50 pixels séparent la hanche de la cheville.
  for (let y = Math.round(piece.y * hauteur / 50); y < hauteur; y++) {
    const t = Math.max(0, y / hauteur);
    const ligne = Math.max(0, Math.floor(y * 50 / hauteur) - piece.y);
    const decalage = t * amplitude + 4 * t * (1 - t) * flexion;
    c.drawImage(piece.toile, 0, ligne, largeur, 1, piece.x - sens * Math.round(decalage), y, largeur, 1);
  }
  c.translate(-sens * (Math.round(pied.x) - Math.round(hanche.x)), hauteur);
  c.rotate(-sens * (pied.angle || 0));
  const marge = pied.angle ? 2 : 0;
  c.drawImage(piece.toile, 0, 50 - piece.y - marge, largeur, 19 + marge,
    piece.x + 32, -marge, largeur, 19 + marge);
  c.restore();
}

function cuissePlieeNekharos() {
  // La crête du quadriceps descend jusqu’à la rotule, avec une ombre plate sous le genou.
  return toileMainNekharos([
    "          ##############",
    "        ##ovvvvppppppvvv##",
    "       #ovvvppptppppvvvvd#",
    "      #ovvvpppttppvvvvdvv#",
    "     #dvvvppttppvvvddvvvpv#",
    "    #dvppptthppvvvddvvvpppv#",
    "   #dvppttppppvvvdovvvppppv#",
    "  #dvpptnppppvvvdovvvppptpvd#",
    "  #vppthppppvvvdovvvppptppvd#",
    " #dvpthppppvvvddvvvpppptppvvd#",
    " #vpphppppvvvddovvpppptpppvvdd#",
    " #vpppppvvvvddovvvppptpppvvdvd#",
    "#dvptppvvvvddovvvpppttpppvvdvv#",
    "#vppppvvvvddovvvpppptpppvvddvv#",
    "#vptpvvvddovvvvpppptpppvvddvvv#",
    "#vppvvddoovvvvpppptppppvvddvvd#",
    "#vpvvddovvvvpppppttpppvvddvvvd#",
    "#vvvddovvvvpppppthpppvvvddvvpvd#",
    "#vvddovvvppppppthpppvvvddovvpvd#",
    "#vddovvvppptpphppppvvvddovvpvvd#",
    "#ddovvvppptppppppvvvvddovvppvvd#",
    "#dovvvppptppppppvvvvddovvppvvdd#",
    "#dvvvpppppppppvvvvddoovvppvvdd#",
    "#dvvppppppppvvvvddoovvvppvvvdd#",
    "#dvvppppppvvvvvdooovvvppvvvdd#",
    " #dvppppvvvvvddovvvvvppvvvddd#",
    " #dvvppvvvddoovvvvvpppvvvddd#",
    " #dvvvvddoovvvppppppvvvvddod#",
    "  #dvddovvvppptpppvvvvdddovd#",
    "  #ddovvpppttpppvvvvddddovvd#",
    "  #dovppptppppvvvvdddddovvvd#",
    "  #dvvppppvvvddddddooodvvvd#",
    "  #rsvdvddddooovvvvvdovvvdd#",
    "  #dddovvvppppppppvvvddvvdd#",
    "  #dovvppttthhpppppvvvddvd#",
    "  #dvvptthhpppppvvppvvvddd#",
    "  #dvpnhtppppvvvvvvppvvvdd#",
    "  #dvpppppvvvvvddvvvpvvvdd#",
    "  #dvvppvvvvvddovvvvpvvvdd#",
    "  #dvvvvvvvddovvvvvvvvvddd#",
    "   #dvvvddoovvvvppvvvddod#",
    "   #dddoovvvvvpppvvvddodd#",
    "    #dvvvvvvppvvvddooddd#",
    "    #ddvvvppvvvddooodddd#",
    "     #ddvvvvddoooddddd##",
    "      ##dddddddddddd##",
    "        ############",
  ]);
}

function genouAuSolNekharos(sens) {
  // Le genou éloigné se pose légèrement plus haut dans la perspective du sol.
  return sens < 0 ? { x: 139, y: 254 } : { x: 197, y: 251 };
}

function dessinerChevilleNekharos(c, pieces, genou, pied, largeur, hauteur = 1) {
  // La cheville accompagne le tibia sur un quart de sa rotation. Six rangées restent sous le bracelet quand le pied pivote.
  const botte = pieces.pied;
  const angle = pied.angle || 0;
  const tibia = Math.atan2(genou.x - pied.x, pied.y - genou.y);
  const bracelet = -botte.y - 6;
  c.save();
  c.translate(Math.round(pied.x), Math.round(pied.y));
  c.rotate(angle);
  c.save();
  c.rotate((tibia - angle) / 4);
  c.scale(largeur, hauteur);
  c.drawImage(botte.toile, 0, 0, botte.toile.width, bracelet + 6,
    botte.x, botte.y, botte.toile.width, bracelet + 6);
  c.restore();
  c.scale(largeur, hauteur);
  const bas = botte.toile.height - bracelet;
  c.drawImage(botte.toile, 0, bracelet, botte.toile.width, bas, botte.x, -6, botte.toile.width, bas);
  c.restore();
  osNekharos(c, pieces.mollet, genou, pied, -13, 23, Math.sign(largeur));
}

function poserJambeNekharos(c, pieces, pose, sens, chute) {
  // Le pied roule sur les orteils, puis le tibia se replie derrière la cuisse.
  const proche = sens < 0;
  const pied = proche ? pose.arriere : pose.avant;
  const hanche = pose.bassin.x + sens * 15;
  const genou = genouAuSolNekharos(sens);
  const departX = hanche + 16 * sens;
  const departY = pose.bassin.y + 34;
  const x = Math.round(departX + (genou.x - departX) * chute);
  const y = Math.round(departY + (genou.y - departY) * chute);
  const repli = progressionNekharos(chute, 0.18, 0.94);
  const largeur = proche ? 1 - 0.26 * repli : 1 - 0.38 * repli;
  if (proche || repli < 1) {
    dessinerChevilleNekharos(c, pieces, { x, y }, pied, -sens * largeur, 1 - 0.36 * repli);
  }
  // Garde le genou sur son point de contact pendant que le bassin descend du côté opposé.
  const cuisse = pieces.cuissePliee;
  const haut = Math.round(pose.bassin.y + 1);
  const bas = y + 12;
  c.save();
  c.translate(x, haut);
  c.scale(-sens, 1);
  for (let ligne = 0; ligne < bas - haut; ligne++) {
    const p = ligne / (bas - haut);
    const source = Math.floor(p * cuisse.height);
    const decalage = Math.round((hanche - x) * (1 - p) * -sens);
    c.drawImage(cuisse, 0, source, cuisse.width, 1, decalage - 15, ligne, cuisse.width, 1);
  }
  c.restore();
}

function dessinerHancheNekharos() {
  // Le pan gauche du pagne couvre la hanche lorsque le genou passe devant la ceinture.
  const toile = toileMainNekharos([
    "   ##########################",
    "  ##dddddddddddddddddddddddd##",
    "  #ddvvvvvvvddddddddddddddddd#",
    " ##dvpvddvvvvvvvddddddddddddd#",
    " #ddvppvdddvvvvvvvvdddddddddd#",
    " #ddvvpppvddddvvvvvvvvddddddd#",
    " #nddvvppppvddddvvvvvvvvddddd#",
    " #enddvvvppppvdddddvvvvvvvvdd#",
    " #rendddvvvppppvddddddvvvvvvv#",
    " ##rendddvvvvppppvddddddddvvv#",
    "  #rrenndddvvvvppppvvdddddddd#",
    "   ##rrenndddvvvvvppppvvddddd#",
    "    ###rrenndddvvvvvvppppvvdd#",
    "      ###rrennddddvvvvvvppppv#",
    "        ###rrennnddddvvvvvvvv#",
    "          ###rrrennnndddvvvvv#",
    "            ####rrrreennddddd#",
    "               #####rrrennndd#",
    "                   #####rrren#",
    "                       #######",
  ]);
  return { toile, x: -23, y: 0 };
}

function articulerJambeNekharos(pose, sens) {
  // Décale ensemble la hanche et la cheville en profondeur pour garder deux jambes de même longueur.
  const marche = pose.marche || 0;
  const hanche = {
    x: pose.bassin.x + sens * (15 * (1 - marche) + (pose.rotationBassin || 0)) - 2 * marche,
    y: pose.bassin.y + 13 - sens * marche * NEKHAROS_COURSE.profondeur,
  };
  const pied = sens < 0 ? pose.arriere : pose.avant;
  const genou = articulationNekharos(hanche, pied, 30, -sens);
  if (marche) {
    // À pleine extension, le genou garde un léger pli au lieu de se verrouiller avant l’appui.
    const dx = pied.x - hanche.x;
    const dy = pied.y - hanche.y;
    const distance = Math.hypot(dx, dy) || 1;
    const pli = 4 + 0.66 * Math.max(0, 64 - distance);
    const x = (hanche.x + pied.x) / 2 + dy * pli / distance;
    const y = (hanche.y + pied.y) / 2 - dx * pli / distance;
    deplacerPoseNekharos(genou, x, y, marche);
  }
  return { hanche, genou, pied };
}

function jambeNekharos(c, pieces, pose, sens) {
  // Chaque talon a sa propre trajectoire et reste au sol quand le bassin pivote.
  const { hanche, genou, pied } = articulerJambeNekharos(pose, sens);
  const chute = pose.chute?.[sens < 0 ? 0 : 1] || 0;
  if (chute) {
    poserJambeNekharos(c, pieces, pose, sens, chute);
    return;
  }
  if (!pose.marche && pied.y - hanche.y >= 34) {
    ajusterJambeNekharos(c, pieces.jambe, sens, hanche, genou, pied);
    return;
  }
  if (pose.marche && sens > 0) pieces = pieces.jambeLointaine;
  const orientation = pose.marche ? -1 : -sens;
  dessinerChevilleNekharos(c, pieces, genou, pied, orientation);
  osNekharos(c, pieces.cuisse, hanche, genou, -19, 27, orientation);
}

function coudeNekharos(epaule, main, sens, pose) {
  // Pendant les tornades les deux angles du bras sont déjà connus.
  if (main.coude) return main.coude;
  const dx = main.x - epaule.x;
  const dy = main.y - epaule.y;
  const distance = Math.hypot(dx, dy);
  const haut = progressionNekharos(-dy, 0, 52);
  const cote = progressionNekharos(Math.abs(dx), 0, 45);
  const pli = 31 * (1 - progressionNekharos(distance, 20, 72));
  const coude = {
    x: epaule.x + dx / 2 + sens * pli * (1 - cote * (1 - haut)),
    y: epaule.y + dy / 2 + pli * (0.32 + 0.68 * cote),
  };
  if (pose.marche) {
    deplacerPoseNekharos(coude, epaule.x + sens * 14 + dx * 0.38 - 9, epaule.y + 32, pose.marche);
  }
  if (pose.direct && sens > 0) {
    deplacerPoseNekharos(coude, epaule.x - 24, epaule.y + 25, pose.direct);
  }
  // Répartit la longueur entre les deux segments sans inverser le pli au passage de l’épaule.
  const projection = ((coude.x - epaule.x) * dx + (coude.y - epaule.y) * dy - distance ** 2 / 2)
    / (distance ** 2 + 225);
  coude.x -= dx * projection;
  coude.y -= dy * projection;
  // Guide le coude quand le bras revient de face et que la perspective raccourcit le poignet.
  if (pose.ouverture) {
    deplacerPoseNekharos(coude, epaule.x + sens * 19 + dx * 0.35,
      epaule.y + 31 + dy * 0.18, Math.min(1, pose.ouverture));
  }
  if (sens < 0 && pose.equilibre) {
    const angle = 0.57 + 1.76 * pose.balance;
    deplacerPoseNekharos(coude, main.x - Math.cos(angle) * 23, main.y - Math.sin(angle) * 23, pose.equilibre);
  }
  if (sens < 0 && pose.rabat) {
    const angle = 2.25 * pose.descente;
    deplacerPoseNekharos(coude, main.x - Math.cos(angle) * 29, main.y - Math.sin(angle) * 29, pose.rabat);
  }
  if (sens > 0 && pose.retourPierre) {
    deplacerPoseNekharos(coude, epaule.x + dx * 0.33 - sens * 11,
      epaule.y + 27, pose.retourPierre);
  }
  return coude;
}

function dessinerAppuiNekharos() {
  // Le dos de la main est vu du dessus. Le pouce s’oppose aux doigts sur le plat de la corniche.
  const dos = toileMainNekharos([
    "          ##########",
    "        ##maaawwwaam##",
    "      ##mawwwwaaammoma#",
    "     #aawwaaammmommaawa#",
    "    #awammomomaaawwwwam#",
    "   #amomaaawwwwwwammmaam#",
    "  #momaawwwwaammmmaaawwa#",
    "  #aawwaammmomaaawwwaammm#",
    " #awammomaaawwwaammmoosss#",
    " #mmomaawwwwaaamooosshhsso#",
    " #oaawwaammosssoopptpvpvvvd#",
    "#omaammoosshhsoovptpvvovvppd#",
    "#ossooshhppvvovpppvvvdoovptvd#",
    "#osssssppvvdoovpvvdvvvd#dvpvd#",
    " #ooovvvvddodvvvvdooood#dvvvd#",
    "  ##oddooodddooodddd##  #drrd#",
    "    ################     #nn#",
    "                          ##",
  ]);
  const phalange = toileMainNekharos([
    "  ###",
    " #rnt#",
    "#vtppv#",
    "#pppvv#",
    "#vvvvd#",
    "#vddvd#",
    "#dppvd#",
    "#vpvvd#",
    "#vvdvd#",
    "#dvovd#",
    "#vpvvd#",
    "#vpvvd#",
    " #vvd#",
  ]);
  const bout = toileMainNekharos([
    " #vpvd#",
    " #ppvd#",
    " #vvvd#",
    " #drnd#",
    " #rne#",
    "  #n#",
    "   #",
  ]);
  return { dos, phalange, bout };
}

function agripperNekharos(c, appui, main, sens) {
  // Les articulations roulent sur l’arête, les extrémités se rabattent sur la face avant.
  c.save();
  c.translate(Math.round(main.x), Math.round(main.y));
  c.scale(-sens, 1);
  const pression = Math.round(2 * main.pression);
  if (main.ombre > 0) {
    const bord = main.rebord - Math.round(main.y);
    c.fillStyle = "rgba(45, 19, 25, " + 0.48 * main.ombre + ")";
    c.fillRect(-15, bord, 34, 3);
    c.fillRect(-12, bord + 3, 26, 3);
  }
  c.drawImage(appui.dos, -14, -13 + pression);
  for (let i = 0; i < 4; i++) {
    const pli = progressionNekharos(main.serrage, [0.28, 0.1, 0, 0.06][i], 1);
    const ecart = (i - 1.5) * (1 - pli);
    const x = -14 + 6 * i + Math.round(ecart);
    const y = [1, -1, -2, -1][i] + pression;
    const longueur = [4, 7, 9, 7][i];
    const bas = y + Math.round(3 + longueur * pli);
    if (main.ombre > 0) {
      c.fillStyle = "rgba(36, 16, 25, " + 0.42 * main.ombre + ")";
      const bord = main.rebord - Math.round(main.y);
      c.fillRect(x + 2, bord, 6, Math.max(0, bas + 8 - bord));
    }
    // Recouvre la première rangée du bout même lorsque le majeur atteint sa pleine extension.
    const hauteur = bas - y + 1;
    c.drawImage(appui.phalange, 0, 0, 7, hauteur, x, y, 7, hauteur);
    const courbe = Math.round((1.5 - i) * pli * 0.75);
    c.drawImage(appui.bout, x + courbe, bas);
  }
  c.restore();
}

function poingNekharos(c, pieces, main, sens) {
  // La main se rouvre dès qu’elle quitte la pierre et suit ensuite le bras pendant le saut.
  if (main.prise && main.decolle < 0.45) {
    agripperNekharos(c, pieces.appui, main, sens);
    return;
  }
  pieceNekharos(c, pieces.mains[main.vue], main.x, main.y, main.rotation, -main.direction);
}

function ajusterBrasNekharos(c, piece, coude, cible, avant) {
  // Les deux moitiés de la même étoffe partagent la ligne de coupe au coude.
  const dx = avant ? -31 : 28;
  const dy = avant ? 11 : -10;
  const x = avant ? piece.x : 0;
  const largeur = avant ? 1 - x : piece.toile.width + piece.x;
  const { u, v } = coude.normale;
  c.save();
  c.translate(coude.x, coude.y);
  c.transform((cible.x - coude.x - dy * u) / dx, (cible.y - coude.y - dy * v) / dx, u, v, 0, 0);
  c.drawImage(piece.toile, x - piece.x, 0, largeur, piece.toile.height, x, piece.y, largeur, piece.toile.height);
  c.restore();
}

function epauleNekharos(pose, sens) {
  // Suit le buste en tenant compte de la respiration et du pivot du bassin.
  return { x: pose.bassin.x + sens * (33 - (pose.rotationEpaules || 0)) * Math.cos(pose.angle) + Math.sin(pose.angle) * 39,
    y: pose.bassin.y - 39 * Math.cos(pose.angle) - pose.souffle + sens * Math.sin(pose.angle) * 33 };
}

function brasNekharos(c, pieces, pose, sens) {
  // Sépare le biceps de l’avant-bras uniquement quand le coude est replié.
  const epaule = epauleNekharos(pose, sens);
  const main = sens < 0 ? pose.gauche : pose.droite;
  const coude = coudeNekharos(epaule, main, sens, pose);
  const dx = main.x - epaule.x;
  const dy = main.y - epaule.y;
  const deviation = Math.hypot(coude.x - (main.x + epaule.x) / 2, coude.y - (main.y + epaule.y) / 2);
  if (!main.coude && Math.hypot(dx, dy) >= 50 && deviation < 12) {
    const angle = Math.atan2(dy, dx) - Math.atan2(21, sens * 59);
    coude.normale = { u: -Math.sin(angle), v: Math.cos(angle) };
    ajusterBrasNekharos(c, pieces.brasTendu, coude, epaule, false);
  } else {
    // Lorsque le poing revient à l’épaule, l’avant-bras passe devant le biceps.
    osNekharos(c, pieces.bras, epaule, coude, -28, 10, -sens);
  }
  return coude;
}

function orienterMainNekharos(main, coude, sens, pose) {
  // Choisit la vue avant le miroir du personnage. Le pouce reste du côté intérieur.
  const dx = (main.x - coude.x) * sens;
  const dy = main.y - coude.y;
  main.direction = sens;
  if (pose.ouverte) {
    main.vue = "ouverte";
    main.rotation = sens * Math.max(-0.45, Math.min(0.45, -dx / 65));
  } else if (dy < -10 && -dy > Math.abs(dx) * 0.58) {
    main.vue = "haute";
    main.rotation = sens * Math.max(-0.48, Math.min(0.48, dx / 55));
  } else if (Math.abs(dx) > 14 && dy < 16) {
    main.vue = "direct";
    // En revers les phalanges suivent la cible, le bord bandé rejoint toujours le coude.
    main.direction = dx < 0 ? -sens : sens;
    main.rotation = main.direction * Math.atan2(dy, Math.abs(dx));
  } else {
    main.vue = "garde";
    main.rotation = -sens * Math.max(-0.4, Math.min(0.4, dx / 65));
  }
}

function avantBrasNekharos(c, pieces, pose, sens, coude, boss) {
  // Les poignets passent devant le torse pendant le revers et la préparation du coup de poing.
  const main = sens < 0 ? pose.gauche : pose.droite;
  if (coude.normale) ajusterBrasNekharos(c, pieces.brasTendu, coude, main, true);
  else osNekharos(c, pieces.poignet, coude, main, -31, 11, -sens);
  orienterMainNekharos(main, coude, sens, pose);
  if (!pose.prisePierre && !main.devant) poingNekharos(c, pieces, main, sens);
  if ((boss.geste === "garde" || pose.marche) && !boss.phase2) {
    const bout = { x: main.x + sens * 16 - 21 * (pose.marche || 0), y: main.y + 36 };
    rubanNekharos(c, main, bout, boss.age + sens * 150, 6);
  }
}

function visageNekharos(c, pieces, pose, nu, sens) {
  // La tête reprend le pivot et le profil de la planche d’origine.
  const tete = pieces.tete;
  c.save();
  c.translate(2, -56);
  c.rotate(pose.cou);
  c.scale(-1, 1);
  c.drawImage(tete.toile, tete.x, tete.y);

  // La bande oblique recouvre l’œil gauche. Après la mue, il reste en retrait sous l’arcade.
  const y = nu ? -11 : -8;
  const rouge = nu ? (sens < 0 ? 1 : -9) : -8;
  if (nu) {
    // L’autre orbite reste dans l’ombre comme sur la planche d’origine.
    const ombre = sens < 0 ? -9 : 1;
    c.fillStyle = "#20142e";
    c.fillRect(ombre - 2, y - 2, 5, 3);
    c.fillStyle = "#10091c";
    c.fillRect(ombre - 2, y - 1, 4, 2);
  }
  c.fillStyle = "#650d21";
  c.fillRect(rouge - 2, y - 2, 6, pose.effort > 0.6 ? 3 : 4);
  c.fillStyle = "#ff1e15";
  c.fillRect(rouge - 2, y - 1, 5, 2);
  c.fillRect(rouge + 2, y, 2, 2);
  c.fillStyle = "#fff4aa";
  c.fillRect(rouge - 1, y - 1, 2, 1);

  // Le lin recouvre la bouche même pendant le cri. Seul le visage découvert ouvre la mâchoire.
  const ouverture = Math.round(5 * (pose.machoire || 0));
  if (ouverture && nu) {
    // Ouvre la bouche sous le nez et décale le menton sans recopier la lèvre.
    c.fillStyle = "#150a1d";
    c.fillRect(-10, -4, 12, 2 + ouverture);
    c.fillStyle = "#78233a";
    c.fillRect(-8, -4 + ouverture, 8, 1);
    c.drawImage(tete.toile, -10 - tete.x, -2 - tete.y, 12, 5, -10, -2 + ouverture, 12, 5);
  }
  c.restore();
}

function gemmeNekharos(boss) {
  // Applique à la gemme la même rotation et la même respiration que celles du torse.
  const pose = squeletteNekharos(boss);
  const x = 5;
  const y = -29 * (1 + pose.souffle / 56);
  const cos = Math.cos(pose.angle);
  const sin = Math.sin(pose.angle);
  return pointNekharos(boss, {
    x: pose.bassin.x + x * cos - y * sin,
    y: pose.bassin.y + x * sin + y * cos,
  });
}

function taillerGemmeNekharos(c, age) {
  // Facettes en pixels à l’intérieur de la monture d’or, dans le repère du torse.
  const reflet = Math.floor(age / 55) % 42 - 12;
  for (let y = -8; y <= 8; y++) {
    const demi = Math.floor((9 - Math.abs(y)) * 0.58);
    for (let x = -demi; x <= demi; x++) {
      const centre = Math.abs(x) * 2 + Math.abs(y) < 6;
      const clair = x * 2 < y;
      let couleur = y < 0 ? (clair ? "#76ffaf" : "#10d88c") : (clair ? "#00a965" : "#04634e");
      if (centre) couleur = y < 0 ? "#eaffb5" : "#54ff70";
      if (x + y === reflet) couleur = "#f4ffce";
      c.fillStyle = couleur;
      c.fillRect(5 + x, -29 + y, 1, 1);
    }
  }
}

function fissurerNekharos(c, temps) {
  // La lumière suit les cassures de la poitrine sans déborder sur le décor.
  const m = NEKHAROS_MORT;
  const p = 0.16 * progressionNekharos(temps, m.lancer + m.vol, m.saut) + 0.84 * progressionNekharos(temps, m.pied, m.explosion);
  if (!p) return;
  c.save();
  c.globalCompositeOperation = "source-atop";
  const chemins = [
    [[-4,-35],[-9,-33],[-18,-38],[-29,-36],[-34,-42]],
    [[12,-37],[19,-35],[22,-39],[31,-41],[39,-48]],
    [[10,-23],[17,-20],[14,-14],[21,-7],[18,-2]],
    [[-2,-24],[-11,-20],[-8,-17],[-12,-11],[-18,-7]],
    [[6,-38],[4,-42],[8,-47],[5,-52],[9,-57]],
    [[12,-29],[19,-26],[24,-30],[33,-26],[38,-28]],
  ];
  for (const chemin of chemins) {
    let x = 5;
    let y = -29;
    for (let i = 0; i < chemin.length && i < p * 5; i++) {
      const [u, v] = chemin[i];
      const q = Math.min(1, p * 5 - i);
      for (let j = 0; j <= q * 12; j++) {
        const px = Math.round(x + (u - x) * j / 12);
        const py = Math.round(y + (v - y) * j / 12);
        c.fillStyle = "#1aca62";
        c.fillRect(px - 1, py - 1, 3, 3);
        c.fillStyle = "#eaffb5";
        c.fillRect(px, py, 1, 1);
      }
      x = u;
      y = v;
    }
  }
  c.fillStyle = "rgba(201,255,170," + p ** 5 + ")";
  c.fillRect(-94, -88, 188, 136);
  c.restore();
}

function dessinerBlocTenu(c, image, bloc, sens) {
  // Garde le bloc dans le même sens que le projectile Phaser au moment du lâcher.
  c.save();
  c.translate(Math.round(bloc.x), Math.round(bloc.y));
  c.scale(sens, 1);
  c.drawImage(image, -image.width / 2, -image.height / 2);
  c.restore();
}

function tenirPierreNekharos(c, pose, prise) {
  // Les doigts s’enroulent devant la pierre puis accompagnent la détente du poignet.
  const { serrage, retour } = pose.prisePierre;
  for (const cote of [-1, 1]) {
    const main = cote < 0 ? pose.gauche : pose.droite;
    c.save();
    c.translate(Math.round(main.x), Math.round(main.y));
    c.scale(-cote, 1);
    c.rotate(-0.2 - 0.18 * (1 - serrage) + 0.46 * retour);
    c.drawImage(prise, -13, -13);
    c.restore();
  }
}

function dessinerPriseNekharos() {
  // Prépare une seule fois la main ouverte sur le bloc, vue du côté des phalanges.
  const pixels = [
    "          ######          ",
    "       ###osshss###       ",
    "      #osshhhssoosh##     ",
    "     #ossssoooo#osshs#    ",
    "    #sooo######o#ooo#     ",
    "   #os##oshhhssso#######  ",
    "  #ossoosssssssooshhhsss# ",
    "  #soooosoooooo#ossssooo# ",
    " #ossooo#######ooooo####  ",
    " #ooo###osshhsso####      ",
    " #wssoosssshsssoosshhhs#  ",
    " #wwoossooooooo#ossssoo#  ",
    " #awwoo#o######ooooo###   ",
    " #mawwwo#osshsso####      ",
    "  #maawwwoosssoosshhs#    ",
    "  #omaawwwwoooo#ossoo#    ",
    "   #somaawwwwwooo###      ",
    "   #oso#maawwwwwwm#       ",
    "    #oowwoomaaaam#        ",
    "    #mawwwwooooo#         ",
    "     #mmawwwwwam#         ",
    "       #mmaaaam#          ",
    "         ######           ",
  ];
  return toileMainNekharos(pixels);
}

function toileMainNekharos(pixels) {
  // Imprime la grille pixel par pixel. Les teintes du lin sont réservées aux mains de la première phase.
  const couleurs = { "#": "#100c1e", o: "#251931", s: "#443047", h: "#755060", l: "#b17256",
    m: "#915039", a: "#ebb27c", w: "#ffe6b4",
    d: "#191529", v: "#342840", p: "#51405b", t: "#786078", r: "#914b38", n: "#c28b61", e: "#ffda89" };
  const toile = document.createElement("canvas");
  toile.width = Math.max(...pixels.map(ligne => ligne.length));
  toile.height = pixels.length;
  const c = toile.getContext("2d");
  for (let y = 0; y < pixels.length; y++) {
    for (let x = 0; x < pixels[y].length; x++) {
      const couleur = couleurs[pixels[y][x]];
      if (!couleur) continue;
      c.fillStyle = couleur;
      c.fillRect(x, y, 1, 1);
    }
  }
  return toile;
}

function doigtsBandesNekharos() {
  // Vues de la main à gauche de l’image, avec le pouce à droite et les ombres sous les doigts.
  const ouverte = [
    "        #########",
    "      ##maaaaawwam##",
    "     #aawwwwwaaammma#",
    "    #awwaaammmmaaawwa#",
    "    #ammoomaaawwwwamm#",
    "   #moomaawwwwaammmoso#",
    "  #oosmawwaammosshhhso#",
    "  #osshmammosssoosshsso#",
    " #ohhsoshhhsohhssoosshso#",
    " #ssoosshssooshhso#osshho#",
    "#oso#oshso#oshhso# #oshhs#",
    "#os##shso##oshso#   #osso#",
    "#os#oshso#ossho#    #oso#",
    "#oo#osso##osso#     #oo#",
    "#os#osso#ossho#      ##",
    " #o#oso##osso#",
    "  ##oso#osso#",
    "   #oso#osso#",
    "   #ooo#oso#",
    "    #oo#oso#",
    "     ###ooo#",
    "        #oo#",
    "         ##",
  ];
  const haute = [
    "          ####  ####",
    "     #####oshh##ohhh#",
    "  ###ohhsohhlhsohllhso#",
    " #ohsohhsoshhssohhssso#",
    "#oshsoossoossoossssosso#",
    "#osso#osso#osso#ossooso#",
    "#osoo#osoo#osoo#oso##so#",
    "#oooo#oooo#oooo#o##hhsso#",
    " #oo###oo##ooo###shlhhso#",
    "  ##oso##oo###oshhhsssoo#",
    "  #oshssososhhhssssooso#",
    "  #ossooo#ossssooooosso#",
    "  #ooosso#oooooossssoo#",
    "   #ooosso#####osssso#",
    "   #mmooooooosssssso#",
    "    #aammmooooossoom#",
    "    #wwwaaaammmmmmaa#",
    "     #maawwwwwwwwwam#",
    "     #oommaaaaaammm#",
    "      #aammmmooomaa#",
    "      #mwwwwwwwwam#",
    "       #maaaaaamm#",
    "         ########",
  ];
  const garde = [
    "       ###########",
    "     ##mmaaaawwwam#",
    "    #maaawwwwammoma#",
    "   #awwwaammmoomaawa#",
    "   #ammmmoomaawwwwam#",
    "  #momaaawwwwwaammoso#",
    "  #aawwwaaammmosshhsso#",
    " #awwaammooosshhhhsosh#",
    " #mmoosssooshhhsssoohso#",
    " #oshhhhhsshhhssoo#osso#",
    "#oshhssossshhsooo#oshso#",
    "#ossooshhooshsoos#osso#",
    "#ossooshsoossoohso#ooo#",
    "#ooo#ossoo#osoohso####",
    " #oo#ossoo#osoosso#",
    " #oo#ooooo#osoooso#",
    "  ###ooooo#oooooo#",
    "    ##ooo##ooooo#",
    "      ######ooo#",
    "           ####",
  ];
  const direct = [
    "          ########",
    "     #####oshhssso##",
    "   ##ohhsohllhhsoomam#",
    "  #oshlhsoohhhsoomawwa#",
    " #oshhhsooossssoomawwa#",
    " #ossssooshhhhssoomawa#",
    "#oohhsooshllhhsooomaaw#",
    "#ohllhsooshhhssosoomam#",
    "#ohhhsoooossssooshhsoo#",
    "#osssossssoooo#ohllhso#",
    "#ooosshhhsooo#oshhhso#",
    "#oshhsohsooo#osshssso#",
    "#ohhsooosoo#osssssoo#",
    " #oso#oooo#oooooooam#",
    " #ooo#oooo######mawa#",
    "  #oo#ooooooommawwam#",
    "   ##oooooommawwaam#",
    "     ##ooomaaamm##",
    "       #########",
  ];
  return { ouverte, haute, garde, direct };
}

function doigtsNusNekharos() {
  // Main desséchée de trois quarts. Les tendons se séparent vers les jointures et le pouce se replie côté torse.
  const ouverte = [
    "          ##########",
    "         #vppvvdpvvd#",
    "        #vptpvvdvpvod#",
    "       #vptvvppdvpvvod#",
    "      #vptvvptpovppvdd#",
    "     #vppovptpvovppvovd#",
    "    #vvpdvptpvvovptpovvd#",
    "   #vprdvppvvvdovvppdvppd#",
    "  #vtpdvptpvdpvdovpvdovtpd#",
    " #vppdvtnpvoptpvovttvdovpvd#",
    " #pvodvppvovptpvovppvo#dvppd#",
    "#vvd#dvvddovvvodovvdd# #dvvd#",
    "#pv# #pvd#dppvd#dppvd#  #dvp#",
    "#vd##vpd# #ptvd# vtpvd#  #rn#",
    "#dd#vppd# #pvd#  #vppd#  #n#",
    "#rn#vvd# #vpvd#  #dvv#   ##",
    " #n#vpd# #vpvd#   #ppd#",
    "  ##vvd# #ptvd#   #vvd#",
    "   #dvv# #vppd#   #drn#",
    "    #drn# dvvd#    #ne#",
    "     #rn# #vpd#    #n#",
    "      ##  #vvd#    ##",
    "           #rn#",
    "           #ne#",
    "            #n#",
    "             ##",
  ];
  const haute = [
    "           ######",
    "      #####rnpptd#####",
    "   ###rntpvttpvvdpttrp#",
    "  #rptppvovppvvovptpvv#",
    " #ppptvvdovvvodovvvvdd#",
    "#vtpvvovpdovvvdovpvdodo#",
    "#ppvddovvdovpvdovvddvppd#",
    "#vvdvvdpvdovvvdod##vptpvo#",
    "#dvdrvdvddovdd##dvppttpvd#",
    " #ddvddddd##drnpttpvvvvod#",
    " #dd##d###dvenppvvoodvvod#",
    "  #dvvddodvnrpvooodvpvvd#",
    "  #dvppvdodddddddovptpvd#",
    "   #dvvpvovvvvvvdvpppvd#",
    "   #ddvppvoovpvdovppvv#",
    "    #ddvppvddvvdorpvv#",
    "     #dvvppvovvodpvd#",
    "      #dvvppovvdpvvd#",
    "      #ddvvpvdvopvd#",
    "       #dvvpvdvovvd#",
    "       #ddvpvddovvd#",
    "        #dvvvddovd#",
    "         #########",
  ];
  const garde = [
    "          #########",
    "         #dpvvovppd#",
    "        #vppvovvppod#",
    "       #vptvdovppvod#",
    "      #vppvdovptpvovd#",
    "     #vpvvdovpppvoovd#",
    "    #vpvdovptpvvovpvv#",
    "   #orpvovptpvvovppvvd#",
    "  #vptvdvppvvoovptpovvd#",
    " #rntpovpvvvovpvtpvdvppd#",
    "#vptpovptrvovppvvvd#vptvd#",
    "#vvvovtntpovptppvvd#dvpvd#",
    "#ddovpppvdvtrnppvvd#dvvvd#",
    "#vpdvvvvodvppvovptvd#drr#",
    "#vvdoovpdovvvdvptrvd#dn#",
    " #dd#vppddovpdovvvd# ##",
    "  ##dvvvdovppdovpvd#",
    "    #ddd#dvvvdovvdd#",
    "     ### #dddddvod#",
    "          #dd#####",
    "           ##",
  ];
  const direct = [
    "      ######",
    "    ##rnptpv#######",
    "  ##vttppvovpppptpv###",
    " #vptpvvvdpptppppvvvvd##",
    "#vppvvddovvvvvoovvppvvvd#",
    "#vvdovpptpvvodovvvvvvvvd#",
    "#ddvrntppvovpppvvvodovvd#",
    "#dovptpvvvpppvvvddovvpvd#",
    " #dvvvoovvvvvoovpptppvvd#",
    " #vprpvvoodovptpppvovvvd#",
    "#vtntpvovdovppvvvoodvvvd#",
    "#vppvvdoddovvvvddvpppvd#",
    "#dvvddovpvdoodovppvvvvd#",
    " #dvppdvvvdddvppvvvvdd#",
    " #vptvdddooodvrrpvdd##",
    " #vvvddodvphvddddd##",
    "  #dddvddvppvdd###",
    "   ##dddddvvdd#",
    "     ###dddd##",
    "        ####",
  ];
  return { ouverte, haute, garde, direct };
}

function mainsNekharos(nu) {
  // Conserve un pivot commun au poignet malgré les silhouettes distinctes des deux phases.
  const dessins = nu ? doigtsNusNekharos() : doigtsBandesNekharos();
  const mains = {};
  for (const [vue, pixels] of Object.entries(dessins)) {
    const toile = toileMainNekharos(pixels);
    mains[vue] = { toile, x: -Math.floor(toile.width / 2), y: vue === "ouverte" ? -8 : -Math.floor(toile.height / 2) };
  }
  return mains;
}

function raccorderPoseNekharos(boss, pose) {
  // Relie le dernier appui à la garde ou au départ du coup, avant le premier contact.
  const geste = boss.attaque?.type || boss.geste;
  if (boss.etat !== "combat") {
    boss.transitionPose = null;
    boss.dernierePose = null;
    return;
  }
  if (boss.dernierePose && boss.gestePrecedent !== geste) {
    boss.transitionPose = { depart: boss.dernierePose, debut: boss.age };
  }
  const transition = boss.transitionPose;
  if (transition) {
    const reste = 1 - progressionNekharos(boss.age - transition.debut, 0, 110);
    const depart = transition.depart;
    const membres = boss.court || boss.foulee ? ["gauche", "droite"] : ["gauche", "droite", "arriere", "avant"];
    for (const nom of membres) {
      deplacerPoseNekharos(pose[nom], depart[nom].x, depart[nom].y, reste);
    }
    // Pendant la visée, le torse reste verrouillé sur l’origine du faisceau.
    if (geste !== "rayons") {
      deplacerPoseNekharos(pose.bassin, depart.bassin.x, depart.bassin.y, reste);
      pose.angle += (depart.angle - pose.angle) * reste;
    }
    pose.cou += (depart.cou - pose.cou) * reste;
    pose.pagne += (depart.pagne - pose.pagne) * reste;
    if (!reste) boss.transitionPose = null;
  }
  boss.gestePrecedent = geste;
  boss.dernierePose = pose;
}

function dessinerCorpsNekharos(boss) {
  // Compose les membres dans l’ordre de profondeur, puis les deux costumes pendant la mue.
  if (!boss.pieces) boss.pieces = [assemblerNekharos(false), assemblerNekharos(true)];
  const c = boss.toile.context;
  c.clearRect(0, 0, 340, 276);
  c.imageSmoothingEnabled = false;
  const pose = squeletteNekharos(boss);
  raccorderPoseNekharos(boss, pose);
  let limite = boss.phase2 || boss.geste === "cri2" || boss.geste === "genoux" ? 276 : 0;
  if (boss.geste === "mue") limite = 84 + 192 * progressionNekharos(boss.etatTemps, NEKHAROS_MUE.tremble, NEKHAROS_MUE.cri);
  for (const nu of [false, true]) {
    if (nu && limite === 0 || !nu && limite === 276) continue;
    const pieces = boss.pieces[Number(nu)];
    const bassin = pose.bassin;
    c.save();
    c.beginPath();
    // Les bords de lin se défont en biais, avec un léger décalage entre les deux épaules.
    if (boss.geste === "mue") {
      for (let x = 0; x < 340; x += 3) {
        const bord = Math.round(limite + 6 * Math.sin(x / 18 + limite / 24) + 3 * Math.sin(x / 7));
        c.rect(x, nu ? 0 : bord, 3, nu ? bord : 276 - bord);
      }
    } else c.rect(0, 0, 340, pose.rebord ?? 276);
    c.clip();
    jambeNekharos(c, pieces, pose, 1);
    // Le bassin passe devant la jambe éloignée et derrière la cuisse proche.
    if (pose.marche) pieceNekharos(c, pieces.hanche, bassin.x, bassin.y, -0.07 + 0.02 * pose.rotationBassin, 1, 1.65);
    jambeNekharos(c, pieces, pose, -1);
    const droit = brasNekharos(c, pieces, pose, 1);
    c.save();
    c.translate(Math.round(bassin.x), Math.round(bassin.y));
    c.rotate(pose.angle);
    c.scale(1, 1 + pose.souffle / 56);
    pieceNekharos(c, pieces.buste, 0, 0);
    if (nu) taillerGemmeNekharos(c, boss.age);
    visageNekharos(c, pieces, pose, nu, boss.sens);
    if (boss.mort) fissurerNekharos(c, boss.mort.temps);
    c.restore();
    pieceNekharos(c, pieces.pagne, bassin.x, bassin.y, -pose.angle * 0.35 + (pose.pagne || 0), 1.08, Math.min(1, (266 - bassin.y) / 70));
    avantBrasNekharos(c, pieces, pose, 1, droit, boss);
    const gauche = brasNekharos(c, pieces, pose, -1);
    avantBrasNekharos(c, pieces, pose, -1, gauche, boss);
    c.restore();
    if (pose.blocTenu) dessinerBlocTenu(c, boss.imageBloc, pose.blocTenu, boss.sens);
    if (pose.prisePierre) {
      boss.prisePierre ??= dessinerPriseNekharos();
      tenirPierreNekharos(c, pose, boss.prisePierre);
    }
    if (pose.droite.devant) poingNekharos(c, pieces, pose.droite, 1);
    if (pose.gauche.devant) poingNekharos(c, pieces, pose.gauche, -1);
  }
  cernerNekharos(boss, c);
}

function cernerNekharos(boss, c) {
  // Décale la silhouette d’un pixel derrière le corps entier pour ne pas souligner les articulations.
  if (!boss.contour) {
    const toile = document.createElement("canvas");
    toile.width = c.canvas.width;
    toile.height = c.canvas.height;
    boss.contour = toile.getContext("2d");
  }
  const masque = boss.contour;
  masque.globalCompositeOperation = "copy";
  masque.drawImage(c.canvas, 0, 0);
  masque.globalCompositeOperation = "source-in";
  masque.fillStyle = NEKHAROS_COULEURS.X;
  masque.fillRect(0, 0, c.canvas.width, c.canvas.height);
  c.save();
  c.globalCompositeOperation = "destination-over";
  c.drawImage(masque.canvas, -1, 0);
  c.drawImage(masque.canvas, 1, 0);
  c.drawImage(masque.canvas, 0, -1);
  c.drawImage(masque.canvas, 0, 1);
  c.restore();
}

function rubanNekharos(c, depart, fin, t, ampleur) {
  // Le bord sombre et le pli clair restent continus jusque dans le fouetté du tissu.
  const dx = fin.x - depart.x;
  const dy = fin.y - depart.y;
  const longueur = Math.hypot(dx, dy) || 1;
  for (let i = 0; i <= longueur; i++) {
    const p = i / longueur;
    const pli = Math.sin(p * 7 - t / 96);
    const onde = ampleur * pli * Math.sin(Math.PI * p);
    const x = Math.round(depart.x + p * dx - dy / longueur * onde);
    const y = Math.round(depart.y + p * dy + dx / longueur * onde);
    c.fillStyle = "#271829";
    c.fillRect(x - 3, y - 1, 7, 3);
    c.fillStyle = pli > 0 ? "#ffe6b4" : "#b77a51";
    c.fillRect(x - 2, y - 1, 5, 2);
  }
}
