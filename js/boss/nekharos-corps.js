// Chaque pièce est prélevée une fois sur la planche, avec son pivot dans le dessin d’origine.
function decouperNekharos(planche, image, pivotX, pivotY, contour) {
  // Garde seulement les pixels du membre, sans lire les données du fichier local.
  const cadre = planche.get(image);
  const toile = document.createElement("canvas");
  const x = Math.min(...contour.map(point => point[0]));
  const y = Math.min(...contour.map(point => point[1]));
  toile.width = Math.max(...contour.map(point => point[0])) - x;
  toile.height = Math.max(...contour.map(point => point[1])) - y;
  const c = toile.getContext("2d");
  c.beginPath();
  for (const point of contour) c.lineTo(point[0] - x, point[1] - y);
  c.closePath();
  c.clip();
  c.drawImage(cadre.source.image, cadre.cutX + x, cadre.cutY + y, toile.width, toile.height, 0, 0, toile.width, toile.height);
  return { toile, x: x - pivotX, y: y - pivotY };
}

function assemblerNekharos(planche, nu) {
  // Les deux costumes partagent les mêmes os et les mêmes articulations.
  const bras = nu ? 73 : 17;
  const jambe = nu ? 79 : 23;
  const tete = nu ? 40 : 0;
  return {
    tete: decouperNekharos(planche, tete, nu ? 164 : 168, 126,
      nu ? [[149,94],[180,94],[178,118],[182,132],[165,135],[150,128]] :
        [[154,95],[183,95],[182,124],[177,132],[158,130],[154,118]]),
    buste: decouperNekharos(planche, bras, 170, 182,
      [[132,135],[155,119],[183,120],[205,134],[205,162],[193,169],[192,187],[148,187],[146,174],[132,161]]),
    pagne: decouperNekharos(planche, bras, 170, 182,
      [[148,178],[192,178],[192,188],[196,209],[179,251],[160,235],[166,199],[157,188],[148,188]]),
    bras: decouperNekharos(planche, bras, 130, 144,
      [[85,145],[101,137],[117,128],[135,128],[146,135],[147,147],[133,162],[113,166],[85,166]]),
    poignet: decouperNekharos(planche, bras, 95, 155,
      [[61,150],[96,140],[106,150],[104,165],[76,175],[60,172]]),
    poing: decouperNekharos(planche, 73, 65, 165,
      [[48,148],[69,148],[79,159],[78,178],[57,182],[48,171]]),
    cuisse: decouperNekharos(planche, jambe, 155, 199,
      [[130,204],[147,189],[166,189],[166,211],[145,236],[127,233],[120,221]]),
    mollet: decouperNekharos(planche, jambe, 136, 226,
      [[115,227],[134,214],[152,224],[135,253],[111,250]]),
    pied: decouperNekharos(planche, jambe, 123, 249,
      [[111,241],[137,244],[137,270],[101,270],[101,252]]),
  };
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

function marcherNekharos(pose, foulee) {
  // Le pied en appui compense le déplacement du corps. L’autre décolle par le talon.
  const cycle = foulee.distance / NEKHAROS_COURSE.pas;
  const t = cycle % 1;
  const poids = progressionNekharos(foulee.poids, 0, 1);
  const amplitude = NEKHAROS_COURSE.pas / NEKHAROS_ECHELLE;
  for (const sens of [-1, 1]) {
    const pied = sens < 0 ? pose.arriere : pose.avant;
    const libre = Math.floor(cycle) % 2 === (sens < 0 ? 0 : 1);
    const avance = amplitude * (libre ? t - 0.5 - Math.sin(2 * Math.PI * t) / Math.PI : 0.5 - t);
    const leve = libre ? Math.sin(Math.PI * t) ** 2 : 0;
    deplacerPoseNekharos(pied, 169 + sens * 32 + avance * foulee.x,
      248 - sens * 2 + avance * foulee.y * 0.55 - 13 * leve, poids);
    pied.angle = poids * leve * (0.32 - 0.6 * t);
  }
  // Le bassin amortit la pose du pied, puis remonte au passage de la jambe libre.
  const phase = cycle * Math.PI;
  const appui = Math.cos(2 * phase - 0.75);
  const bras = Math.cos(phase - 0.38);
  pose.bassin.y += poids * (-1 + 2.4 * appui);
  pose.bassin.x += poids * (6 * Math.cos(phase - 0.65) + 2);
  pose.angle += poids * (0.08 - 0.048 * bras);
  pose.cou -= poids * (0.07 - 0.04 * bras);
  pose.souffle += poids * (1.5 * appui - pose.souffle);
  deplacerPoseNekharos(pose.gauche, 129 + 24 * bras, 205 - 8 * bras - 6 * bras ** 2, poids);
  deplacerPoseNekharos(pose.droite, 226 - 19 * bras, 199 + 9 * bras - 4 * bras ** 2, poids);
  pose.marche = poids;
}

function squeletteNekharos(boss) {
  // Les poignets, chevilles et le bassin pilotent le geste. Le sol est à la ligne 266.
  const f = progressionNekharos;
  const age = boss.age;
  const t = boss.attaque?.temps || 0;
  const geste = boss.geste;
  const souffle = Math.sin(age / (boss.phase2 ? 210 : 330));
  const pose = {
    bassin: { x: 170, y: 183 }, angle: 0.04, cou: 0, souffle: 3 * souffle,
    gauche: { x: 117 + 5 * souffle, y: 204 - 4 * souffle },
    droite: { x: 234 + 5 * souffle, y: 194 + 5 * souffle },
    arriere: { x: 122, y: 249 }, avant: { x: 216, y: 249 },
  };
  if (boss.foulee && boss.etat === "combat") {
    marcherNekharos(pose, boss.foulee);
  } else if (geste === "appui") {
    const y = 266 + (solTombeau(boss) - 82 - piedsNekharos(boss) + boss.hauteurSaut) / 2;
    const e = NEKHAROS_ENTREE;
    const temps = boss.etatTemps;
    const traction = f(temps, e.pousse, e.enjambe);
    const relache = f(temps, e.enjambe - 110, e.enjambe);
    pose.angle += 0.23 * traction;
    pose.cou -= 0.19 * traction;
    deplacerPoseNekharos(pose.gauche, 127, Math.max(114, y), 1 - relache);
    deplacerPoseNekharos(pose.droite, 227, Math.max(114, y), 1 - relache);
  } else if (geste === "enjambe") {
    const e = NEKHAROS_ENTREE;
    const temps = boss.etatTemps;
    const saut = f(temps, e.enjambe, e.pas) - f(temps, e.pas, e.atterrit - 55);
    const retard = f(temps, e.enjambe + 90, e.pas + 70) - f(temps, e.pas + 70, e.atterrit);
    const elan = 1 - f(temps, e.enjambe, e.pas);
    pose.angle += 0.23 * elan - 0.09 * saut + 0.12 * retard;
    pose.cou -= 0.19 * elan;
    pose.avant.y -= 42 * saut;
    pose.avant.x += 13 * saut;
    pose.arriere.y -= 27 * retard;
    pose.arriere.x -= 8 * retard;
    pose.gauche.x -= 28 * saut;
    pose.gauche.y -= 46 * retard;
    pose.droite.x += 12 * saut;
    pose.droite.y -= 67 * saut;
  } else if (geste === "mue") {
    // Il se contracte puis écarte les poignets pour rompre les dernières attaches.
    const temps = boss.etatTemps;
    const serre = f(temps, 700, 1220) - f(temps, 1240, 1530);
    const ouvre = f(temps, 1240, 1560) - f(temps, 2030, 2640);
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
    pose.levee = cri;
    pose.bassin.y += 14 * charge - 6 * cri;
    pose.angle += 0.21 * charge - 0.19 * cri;
    pose.cou += 0.16 * charge - 0.37 * cri;
    pose.gauche.x += 44 * charge - 29 * cri;
    pose.droite.x -= 24 * charge - 21 * cri;
    pose.gauche.y -= 30 * charge + 104 * cri;
    pose.droite.y -= 26 * charge + 108 * cri;
  } else if (geste === "cri" || geste === "cri2") {
    const debut = boss.etat === "arrivee" ? boss.etatTemps - NEKHAROS_ENTREE.cri :
      boss.etat === "enrage" ? boss.etatTemps - NEKHAROS_MUE.cri : t;
    const duree = boss.etat === "arrivee" ? NEKHAROS_ENTREE.combat - NEKHAROS_ENTREE.cri :
      boss.etat === "enrage" ? NEKHAROS_MUE.fin - NEKHAROS_MUE.cri : NEKHAROS_TORNADES.cri;
    const entree = boss.etat === "arrivee";
    const p = f(debut, 0, entree ? 450 : 280) - f(debut, duree - (entree ? 530 : 300), duree);
    pose.levee = p;
    pose.cou = -0.38 * p;
    pose.angle = -0.12 * p;
    pose.souffle = Math.sin(age / 48) * 2;
    deplacerPoseNekharos(pose.gauche, 75, 96 + 5 * souffle, p);
    deplacerPoseNekharos(pose.droite, 260, 90 - 6 * souffle, p);
  } else if (geste === "pietine" || geste === "pietine2") {
    const pied = NEKHAROS_PIETINE;
    const p = f(t, 0, pied.leve) - f(t, pied.tenu - 134, pied.tenu);
    pose.bassin.x -= 19 * p;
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
    pose.cou = -0.18 * charge - 0.21 * choc;
  } else if (geste === "recul") {
    // Fléchit les jambes, ramène le genou avant et amortit le poids à la réception.
    const r = NEKHAROS_RECUL;
    const elan = f(t, 0, r.impulsion) - f(t, r.impulsion, r.impulsion + 140);
    const vol = f(t, r.impulsion, r.impulsion + 190) - f(t, r.sol - 180, r.sol);
    const choc = f(t, r.sol - 40, r.sol + 60) - f(t, r.sol + 60, r.fin);
    pose.bassin.y += 15 * elan - 5 * vol + 18 * choc;
    pose.angle += 0.19 * elan - 0.16 * vol + 0.22 * choc;
    pose.avant.y -= 32 * vol;
    pose.arriere.y -= 9 * vol;
    pose.arriere.x -= 9 * vol;
    pose.gauche.x += 28 * vol;
    pose.gauche.y += 12 * elan - 54 * vol;
    pose.droite.y += 10 * elan - 41 * vol;
  } else if (geste === "arrache" || geste === "souleve" || geste === "lance") {
    const cycle = t % NEKHAROS_BLOC.duree;
    const bas = f(cycle, 0, 220) - f(cycle, 300, 610);
    const lever = f(cycle, 300, 825);
    const jet = f(cycle, 885, 1020);
    const retour = f(cycle, 1020, NEKHAROS_BLOC.duree);
    const prise = f(cycle, 0, 170) - retour;
    pose.bassin.y += 30 * bas;
    pose.angle += 0.38 * bas - 0.17 * lever + 0.42 * jet - 0.25 * retour;
    pose.bassin.x += -7 * lever + 20 * jet - 13 * retour;
    deplacerPoseNekharos(pose.gauche, 128 - 8 * lever + 57 * jet, 205 + 33 * bas - 116 * lever + 66 * jet, prise);
    deplacerPoseNekharos(pose.droite, 211 - 8 * lever + 57 * jet, 195 + 43 * bas - 106 * lever + 66 * jet, prise);
    pose.bloc = { prise, lever, jet };
  } else if (geste === "genoux") {
    agenouillerNekharos(pose, boss.mort.temps);
  } else if (boss.attaque?.type === "bande") {
    animerBrasBandeNekharos(pose, boss.attaque);
  } else if (boss.etat === "arrivee") {
    const chute = boss.etatTemps - NEKHAROS_ENTREE.atterrit;
    const choc = f(chute, 0, 95) - f(chute, 95, 510);
    pose.bassin.y += 23 * choc;
    pose.angle += 0.26 * choc;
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
  pose.chute = [premier, second];
  pose.bassin.x -= 12 * premier;
  pose.bassin.y += 20 * premier + 20 * second;
  // Les genoux restent devant les chevilles. Le talon éloigné disparaît sous le pagne.
  deplacerPoseNekharos(pose.arriere, 122, 245, premier);
  deplacerPoseNekharos(pose.avant, 171, 240, second);
  pose.arriere.angle = -0.44 * premier;
  pose.avant.angle = 0.63 * second;
  pose.souffle *= 1 - second;
  pose.angle = 0.21 * (premier - second) + 0.36 * effondre - 0.26 * recul - 0.14 * dernier;
  pose.cou = 0.48 * premier - 0.74 * f(t, m.chuteGenoux + 510, m.lancer - 450) - 0.34 * recul - 0.24 * dernier;
  deplacerPoseNekharos(pose.gauche, 103, 221 + 24 * effondre, premier);
  deplacerPoseNekharos(pose.droite, 228, 219 + 25 * effondre + 24 * f(t, impact, m.saut), second);
  deplacerPoseNekharos(pose.gauche, 71, 192, dernier);
  deplacerPoseNekharos(pose.droite, 269, 190, dernier);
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
  if (!attaque.prise) return;
  const u = attaque.prise.temps;
  const tirer = f(u, 95, 365);
  const charge = f(u, 315, 640);
  const hanche = f(u, 660, 805);
  const coup = f(u, 712, 820);
  const suite = f(u, 820, 908);
  pose.direct = charge - coup;
  const retour = f(u, 990, 1380);
  // Le bassin pivote avant le poing, puis l’épaule poursuit sa course après l’impact.
  pose.angle += -0.37 * tirer - 0.08 * charge + 0.55 * hanche + 0.06 * suite - 0.35 * retour;
  pose.cou = -0.65 * pose.angle * (1 - retour);
  pose.bassin.x += -26 * tirer - 6 * charge + 40 * hanche + 7 * suite - 26 * retour;
  pose.bassin.y += 9 * charge - 15 * hanche + 2 * retour;
  deplacerPoseNekharos(main, seconde ? 141 : 198, 180, tirer);
  deplacerPoseNekharos(pose.gauche, 174, 151, charge);
  deplacerPoseNekharos(pose.gauche, 111, 201, coup);
  deplacerPoseNekharos(pose.droite, 189, 128, charge);
  deplacerPoseNekharos(pose.droite, 291 + 12 * suite, 171 - 6 * suite, coup);
  deplacerPoseNekharos(pose.droite, 234, 194, retour);
  deplacerPoseNekharos(pose.gauche, 117, 204, retour);
}

function jambeNekharos(c, pieces, pose, sens) {
  // Chaque talon a sa propre trajectoire et reste au sol quand le bassin pivote.
  const hanche = { x: pose.bassin.x + sens * 15, y: pose.bassin.y + 13 };
  const pied = sens < 0 ? pose.arriere : pose.avant;
  const chute = pose.chute?.[sens < 0 ? 0 : 1] || 0;
  const genou = articulationNekharos(hanche, pied, 30, -sens);
  if (pose.marche) {
    // De trois quarts, le genou proche passe devant la hanche lorsque le talon décolle.
    const pli = Math.max(0, 249 - pied.y);
    deplacerPoseNekharos(genou, (hanche.x + pied.x) / 2 + 7 + sens * 5 + pli * 0.85,
      (hanche.y + pied.y) / 2, pose.marche);
  }
  if (chute) {
    // Le tibia se couche vers l’arrière, le genou se pose sur le sable en premier.
    deplacerPoseNekharos(genou, sens < 0 ? 157 : 206, sens < 0 ? 253 : 248, chute);
  }
  pieceNekharos(c, pieces.pied, pied.x, pied.y, pied.angle || 0, -sens);
  osNekharos(c, pieces.mollet, genou, pied, -13, 23, -sens);
  osNekharos(c, pieces.cuisse, hanche, genou, -19, 27, -sens);
}

function brasNekharos(c, pieces, pose, sens, boss) {
  // Oriente le bracelet et les phalanges dans l’axe de l’avant-bras.
  const epaule = { x: pose.bassin.x + sens * 33 + Math.sin(pose.angle) * 40,
    y: pose.bassin.y - 39 - pose.souffle + sens * Math.sin(pose.angle) * 33 };
  const main = sens < 0 ? pose.gauche : pose.droite;
  const coude = articulationNekharos(epaule, main, 35, -sens);
  if (boss.geste === "appui") {
    const e = NEKHAROS_ENTREE;
    const pli = progressionNekharos(boss.etatTemps, e.pousse, e.enjambe - 150);
    const relache = progressionNekharos(boss.etatTemps, e.enjambe - 240, e.enjambe);
    deplacerPoseNekharos(coude, epaule.x + sens * (20 + 10 * pli),
      epaule.y + 16 * (1 - pli) - 12 * pli, 1 - relache);
  }
  // Lors d’un direct le coude suit le poing, il ne repasse pas au-dessus de l’épaule.
  if (sens > 0) {
    const direct = progressionNekharos(main.x - epaule.x, 23, 58);
    deplacerPoseNekharos(coude, (epaule.x + main.x) / 2, (epaule.y + main.y) / 2 + 5, direct);
  }
  if (pose.marche) {
    // Le coude reste près des côtes, légèrement derrière le poing.
    deplacerPoseNekharos(coude, epaule.x + sens * 14 + (main.x - epaule.x) * 0.38 - 9,
      epaule.y + 32, pose.marche);
  }
  // Au passage de la main devant l’épaule, la direction du bras devient ambiguë.
  // Guide le coude sur un arc extérieur et oriente le poing indépendamment du coude.
  let guide = 0;
  let poignet = 0;
  if (pose.bloc) {
    const { prise, lever, jet } = pose.bloc;
    guide = prise;
    const ouverture = 26 - 12 * jet;
    deplacerPoseNekharos(coude, (epaule.x + main.x) / 2 + sens * ouverture - jet * 8,
      (epaule.y + main.y) / 2 + 8 + 5 * jet, prise);
    poignet = sens * (1.3 - 2.65 * lever + 1.1 * jet);
  } else if (pose.levee) {
    guide = progressionNekharos(pose.levee, 0, 0.34);
    deplacerPoseNekharos(coude, epaule.x + sens * 33, epaule.y + 32 - 40 * pose.levee, guide);
    poignet = sens * (1.15 - 2.48 * pose.levee);
  } else if (pose.direct && sens > 0) {
    guide = pose.direct;
    deplacerPoseNekharos(coude, epaule.x - 24, epaule.y + 25, guide);
    poignet = -0.68;
  }
  osNekharos(c, pieces.bras, epaule, coude, -35, 11, -sens);
  osNekharos(c, pieces.poignet, coude, main, -28, 13, -sens);
  const angle = Math.atan2(main.y - coude.y, main.x - coude.x) - Math.atan2(10, sens * 30);
  const rotation = Math.atan2(Math.sin(poignet - angle), Math.cos(poignet - angle));
  pieceNekharos(c, pieces.poing, main.x, main.y, angle + guide * rotation, -sens, 1);
  if ((boss.geste === "garde" || pose.marche) && !boss.phase2) {
    const bout = { x: main.x + sens * 16 - 21 * (pose.marche || 0), y: main.y + 36 };
    rubanNekharos(c, main, bout, boss.age + sens * 150, 6);
  }
}

function visageNekharos(c, pieces, pose, nu) {
  // La fente est dans le repère du crâne. Elle suit sa rotation, y compris à genoux.
  c.save();
  c.translate(2, -56);
  c.rotate(pose.cou);
  c.scale(-1, 1);
  c.drawImage(pieces.tete.toile, pieces.tete.x, pieces.tete.y);
  const x = nu ? -9 : -8;
  const y = nu ? -11 : -8;
  c.fillStyle = "#650d21";
  c.fillRect(x - 2, y - 2, 6, 4);
  c.fillStyle = "#ff1e15";
  c.fillRect(x - 2, y - 1, 5, 2);
  c.fillRect(x + 2, y, 2, 2);
  c.fillStyle = "#fff4aa";
  c.fillRect(x - 1, y - 1, 2, 1);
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

function dessinerCorpsNekharos(boss) {
  // Compose les membres dans l’ordre de profondeur, puis les deux costumes pendant la mue.
  if (!boss.pieces) boss.pieces = [assemblerNekharos(boss.planche, false), assemblerNekharos(boss.planche, true)];
  const c = boss.toile.context;
  c.clearRect(0, 0, 340, 276);
  c.imageSmoothingEnabled = false;
  const pose = squeletteNekharos(boss);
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
    } else c.rect(0, 0, 340, 276);
    c.clip();
    jambeNekharos(c, pieces, pose, 1);
    jambeNekharos(c, pieces, pose, -1);
    brasNekharos(c, pieces, pose, 1, boss);
    c.save();
    c.translate(Math.round(bassin.x), Math.round(bassin.y));
    c.rotate(pose.angle);
    c.scale(1, 1 + pose.souffle / 56);
    pieceNekharos(c, pieces.buste, 0, 0);
    if (nu) taillerGemmeNekharos(c, boss.age);
    visageNekharos(c, pieces, pose, nu);
    if (boss.mort) fissurerNekharos(c, boss.mort.temps);
    c.restore();
    pieceNekharos(c, pieces.pagne, bassin.x, bassin.y, -pose.angle * 0.35, 1.08, Math.min(1, (266 - bassin.y) / 70));
    brasNekharos(c, pieces, pose, -1, boss);
    c.restore();
  }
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
