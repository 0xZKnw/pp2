// Squelette de Nekhâros : la position de chaque articulation pour chaque geste.
// Le dessin du corps autour de ces articulations est dans nekharos-dessin.js.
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
  const tempete = foulee.tempete || 0;
  const amplitude = NEKHAROS_COURSE.pas / NEKHAROS_ECHELLE;
  for (const sens of [-1, 1]) {
    const pied = sens < 0 ? pose.arriere : pose.avant;
    const libre = Math.floor(cycle) % 2 === (sens < 0 ? 0 : 1);
    const avance = amplitude * (libre ? t - 0.5 - Math.sin(2 * Math.PI * t) / Math.PI : 0.5 - t);
    const leve = libre ? Math.sin(Math.PI * t) ** 2 : 0;
    deplacerPoseNekharos(pied, 169 + sens * 32 + avance * foulee.x,
      248 - sens * 2 + avance * foulee.y * 0.55 - (13 + 13 * tempete) * leve, poids);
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
  if (tempete) {
    // Le buste plonge à la réception. Les deux talons quittent le sol juste avant le prochain appui.
    const force = poids * tempete;
    const vol = force * 5 * Math.max(0, -Math.sin(2 * phase)) ** 2;
    pose.arriere.y -= vol;
    pose.avant.y -= vol;
    pose.bassin.y += force * (2 + 3 * appui) - vol;
    pose.angle += force * (0.16 - 0.045 * bras);
    pose.cou -= force * 0.13;
    pose.pagne = force * (0.22 + 0.12 * Math.sin(2 * phase));
    for (const sens of [-1, 1]) {
      balancerBrasTempete(pose, sens, bras, force);
    }
  }
}

function balancerBrasTempete(pose, sens, bras, force) {
  // Les angles partent de la marche. Le poignet décrit ensuite un arc autour du coude.
  const epaule = epauleNekharos(pose, sens);
  const main = sens < 0 ? pose.gauche : pose.droite;
  const coude = coudeNekharos(epaule, main, sens, pose);
  const depart = Math.atan2(coude.x - epaule.x, coude.y - epaule.y);
  const poignet = Math.atan2(main.x - coude.x, main.y - coude.y);
  const elan = -sens * bras;
  const angle = depart + force * (sens * 0.46 - 0.24 + 0.55 * elan - depart);
  const pli = poignet + force * (1.55 + 0.67 * elan + sens * 0.04 - poignet);
  plierBrasNekharos(epaule, main, angle, pli);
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
  const pose = {
    bassin: { x: 170, y: 183 }, angle: 0.04, cou: 0, souffle: 3 * souffle,
    gauche: { x: 117 + 5 * souffle, y: 204 - 4 * souffle },
    droite: { x: 234 + 5 * souffle, y: 194 + 5 * souffle },
    arriere: { x: 122, y: 249 }, avant: { x: 216, y: 249 },
  };
  if (boss.foulee && boss.etat === "combat") {
    marcherNekharos(pose, boss.foulee);
  } else if (geste === "appui") {
    const e = NEKHAROS_ENTREE;
    const temps = boss.etatTemps;
    const traction = f(temps, e.pousse, e.enjambe);
    const rebord = solTombeau(boss) - (TOMBEAU.hauteur - TOMBEAU.dessus) * NEKHAROS_ECHELLE;
    pose.rebord = Math.round(NEKHAROS_CASE.pieds + (rebord - piedsNekharos(boss) + boss.hauteurSaut) / NEKHAROS_ECHELLE);
    pose.ouverte = true;
    pose.angle += 0.23 * traction;
    pose.cou -= 0.19 * traction;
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
    pose.cou = -0.38 * p;
    pose.angle = -0.12 * p;
    pose.souffle = Math.sin(age / 48) * 2;
    deplacerPoseNekharos(pose.gauche, 91, 94 + 5 * souffle, p);
    deplacerPoseNekharos(pose.droite, 247, 91 - 6 * souffle, p);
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
    pose.bassin.y += 30 * bas;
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
  if (!attaque.prise) return;
  const u = attaque.prise.temps;
  const tirer = f(u, 95, 365);
  const charge = f(u, 315, 640);
  const hanche = f(u, 660, 805);
  const coup = f(u, 712, 820);
  const suite = f(u, 820, 908);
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

function genouAuSolNekharos(sens) {
  // Le genou éloigné se pose légèrement plus haut dans la perspective du sol.
  return sens < 0 ? { x: 139, y: 254 } : { x: 197, y: 251 };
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

function epauleNekharos(pose, sens) {
  // Suit le buste en tenant compte de la respiration et du pivot du bassin.
  return { x: pose.bassin.x + sens * 33 * Math.cos(pose.angle) + Math.sin(pose.angle) * 39,
    y: pose.bassin.y - 39 * Math.cos(pose.angle) - pose.souffle + sens * Math.sin(pose.angle) * 33 };
}

function orienterMainNekharos(main, coude, sens, pose) {
  // Choisit la vue avant le miroir du personnage. La paume reste tournée vers l’écran.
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
