// Les scènes de Nekhâros : sortie du tombeau, mue entre les deux phases, puis mort par l’épée du joueur.
// Les instants sont en millisecondes depuis le début de chaque scène.
const NEKHAROS_ENTREE = {
  sortie: 850, sorti: 4250, coups: [5100, 6550], pied: 7870, plantee: 8570, retrait: 9100,
  poings: 9580, mains: [9890, 10200], pousse: 10200,
  enjambe: 10810, pas: 11200, atterrit: 11690, cri: 12510, enfoui: 12810, combat: 14510,
};
const NEKHAROS_MUE = { tremble: 700, cri: 2700, fin: 3900 };
const NEKHAROS_MORT = {
  distance: 400, placement: 1720, genou: 990, chuteGenoux: 1690,
  lancer: 3610, vol: 340, saut: 4960, pied: 6670, porteePied: 38, poussee: 480,
  explosion: 8020, reception: 9420, recul: 220, chute: 1690, prise: 10520, reprise: 12400,
};
// Taille du tombeau (en pixels du dessin), ligne qui sépare son dessus de sa face avant, et taille de la jambe.
const TOMBEAU = { largeur: 216, hauteur: 92, dessus: 51 };
const JAMBE = { largeur: 60, hauteur: 109, axeX: 32, axeY: 44 };
// Ligne du sommet du crâne dans la case du sprite.
const NEKHAROS_SORTIE = { crane: 100 };

function progressionNekharos(t, debut, fin) {
  // Démarre et termine un mouvement en douceur entre deux instants.
  const p = Math.min(1, Math.max(0, (t - debut) / (fin - debut)));
  return p * p * (3 - 2 * p);
}

function cadrerNekharos(scene, boss, delta) {
  // Suit le sujet du plan sans déplacer le joueur, puis lui rend progressivement le cadre.
  const camera = scene.cameras.main;
  const joueur = scene.centreDuo || scene.joueur;
  const { width, height } = scene.scale;
  const t = boss.etatTemps;
  const e = NEKHAROS_ENTREE;
  let x = boss.x;
  let y = piedsNekharos(boss) - 173;
  let zoom = Math.min(1, width / 440, height / 490);
  let poids = 1;
  let vitesse = 140;
  if (boss.etat === "arrivee") {
    // Recule avant le coup de pied pour inclure le sommet de la trajectoire.
    const vol = progressionNekharos(t, e.pied - 680, e.pied) * (1 - progressionNekharos(t, e.plantee, e.poings + 250));
    const lever = progressionNekharos(t, e.pousse, e.pas);
    const descente = progressionNekharos(t, e.enjambe, e.atterrit + 180);
    y = solTombeau(boss) - 98 - 239 * vol - 120 * lever + 135 * descente;
    const dalle = progressionNekharos(t, e.pied - 440, e.plantee) * (1 - progressionNekharos(t, e.poings, e.enjambe));
    x += 87 * dalle;
    zoom = Math.min(1, width / (530 + 185 * dalle), height / (460 + 346 * vol + 120 * lever));
    poids = 1 - progressionNekharos(t, e.combat - 650, e.combat);
    vitesse = 95;
  } else if (boss.etat === "enrage") {
    poids = 1 - progressionNekharos(t, NEKHAROS_MUE.fin - 550, NEKHAROS_MUE.fin);
  } else if (boss.etat === "vaincu" || boss.attaque?.prise) {
    // Le lanceur et la gemme restent ensemble dans le plan jusqu’à la traversée de l’épée.
    const mort = boss.mort;
    let duo = 1;
    if (mort) {
      const temps = mort.temps;
      const m = NEKHAROS_MORT;
      const retour = progressionNekharos(temps, m.explosion - 180, m.explosion + m.chute);
      duo = 1 - progressionNekharos(temps, m.saut, m.pied - 260);
      x += boss.sens * 90 * (1 - duo);
      y += 86 * progressionNekharos(temps, 0, m.chuteGenoux);
      const grosPlan = progressionNekharos(temps, m.saut, m.pied - 100)
        - progressionNekharos(temps, m.explosion - 400, m.explosion + 150);
      zoom = Math.min(1 + 0.72 * grosPlan, width / 440, height / (490 - 130 * grosPlan));
      if (retour > 0) {
        const trajet = progressionNekharos(temps, m.explosion - 200, m.explosion + 210);
        duo = trajet * (1 - retour);
        x += (joueur.x - x) * retour;
        y += (joueur.y - 44 - y) * retour - 124 * Math.sin(retour * Math.PI);
      }
      // Reste sur le héros pendant qu’il relève l’épée, puis rend le cadre au jeu.
      const victoire = progressionNekharos(temps, m.explosion + m.chute, m.prise + 600);
      const salto = progressionNekharos(temps, m.explosion + 80, m.explosion + 550)
        - progressionNekharos(temps, m.reception - 420, m.reception + 100);
      zoom += Math.min(0.35, width / 1800, height / 1450) * salto;
      y -= 42 * salto;
      zoom += 0.24 * victoire;
      poids = 1 - progressionNekharos(temps, m.reprise - 680, m.reprise);
    }
    const dx = (joueur.x - x) * duo;
    const dy = (joueur.y - y) * duo;
    x += dx / 2;
    y += dy / 2;
    zoom = Math.min(zoom, width / (Math.abs(dx) + 370), height / (Math.abs(dy) + 390));
    if (boss.attaque?.prise) {
      // Resserre le plan sur les deux adversaires, puis accompagne la projection.
      const u = boss.attaque.prise.temps;
      const approche = progressionNekharos(u, 120, 680) - progressionNekharos(u, 820, 1090);
      zoom = Math.min(1 + 0.22 * approche, width / (Math.abs(dx) + 370), height / (Math.abs(dy) + 390));
    }
    vitesse = 70;
  } else {
    poids = 0;
  }
  // Sur petit écran, dégage le rebord du tombeau et le visage pendant la saisie.
  const interfaceVisible = boss.etat === "vaincu" || height < 600 ? 1 - poids : 1;
  boss.interfacePartie.classList.toggle("cinematique", interfaceVisible < 0.5);
  if (boss.etat === "combat") boss.hud.setAlpha(interfaceVisible);
  const margeX = Math.max(0, width / 2 - 95);
  const margeY = Math.max(0, height / 2 - 128);
  const combatX = scene.autre ? 0 : Phaser.Math.Clamp((joueur.x - boss.x) * 0.37, -margeX, margeX);
  const combatY = scene.autre ? 0 : Phaser.Math.Clamp((joueur.y - boss.y) * 0.55 + 55, -margeY, margeY);
  const cibleX = combatX * (1 - poids) + (joueur.x - x) * poids;
  const cibleY = combatY * (1 - poids) + (joueur.y - y) * poids;
  const suivi = 1 - Math.exp(-delta / vitesse);
  const origine = camera.followOffset;
  camera.setFollowOffset(origine.x + (cibleX - origine.x) * suivi, origine.y + (cibleY - origine.y) * suivi);
  if (scene.autre) return;
  // Sous la barre de vie, ménage assez de place pour le pied et le cercle au sol.
  const combat = boss.etat === "vaincu" ? 1 : Math.min(1, width / 850, height / 680);
  const recul = combat + (zoom - combat) * poids;
  if (recul === 1 && camera.zoom === 1) return;
  const prochain = camera.zoom + (recul - camera.zoom) * suivi;
  camera.setZoom(Math.abs(prochain - recul) < 0.002 ? recul : prochain);
  compenserRecul(scene, boss);
}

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

function secouerTombeau(scene, boss, t, delta) {
  // Le second coup soulève davantage la pierre. La vibration retombe avant le coup suivant.
  for (const [rang, instant] of NEKHAROS_ENTREE.coups.entries()) {
    const age = t - instant;
    if (age < 0 || age > 960) continue;
    const force = rang ? 1.4 : 1;
    const vibration = force * Math.exp(-age / 175);
    const x = 6 * Math.sin(age / 25) * vibration;
    const y = 12 * Math.abs(Math.sin(age / 48)) * vibration;
    boss.tombeauFond.setPosition(boss.tombeauX + Math.round(x), solTombeau(boss) - Math.round(y));
    if (passeInstantNekharos(t, delta, instant)) {
      scene.cameras.main.shake(rang ? 230 : 160, 0.005 * force);
      scene.sonCombat?.("nekhHeurt", rang ? 0.87 : 1);
    }
    // Trois petites coulées décalées tombent du rebord jusqu’au sol, même à faible fréquence d’affichage.
    for (const retard of [40, 160, 320]) {
      if (!passeInstantNekharos(t, delta, instant + retard)) continue;
      for (const bord of [-186, -116, 72, 152, 192]) {
        const nombre = Math.round(force * (9 - retard / 50));
        for (let i = 0; i < nombre; i++) {
          const sol = solTombeau(boss) + Math.random() * 9;
          boss.grains.push({
            x: boss.tombeauX + bord + Math.random() * 22 - 11, y: sol - 90 - Math.random() * 14,
            sol, vx: (Math.random() - 0.5) * 55, vy: -Math.random() * 85 * force,
            temps: 0, duree: 770 + Math.random() * 180, couleur: [0xffd18a, 0xe9a550, 0xab6737][i % 3],
          });
        }
      }
    }
  }
}

function avancerArriveeNekharos(scene, boss, delta) {
  // Le tombeau sort du sable, la dalle saute d’un coup de pied, puis la momie s’extrait et rugit.
  const t = boss.etatTemps;
  const e = NEKHAROS_ENTREE;
  const sol = solTombeau(boss);
  boss.pointAction = { x: boss.tombeauX, y: sol - 60 };
  if (t < e.sortie) {
    scene.cameras.main.shake(60, 0.002);
    if (Math.random() < delta / 40) semerSable(scene, boss, boss.tombeauX + (Math.random() - 0.5) * 260, sol, 2, 90);
    if (passeInstantNekharos(t, delta, 100)) scene.sonCombat?.("nekhTombe");
  } else if (t < e.sorti) {
    // Le tombeau monte et le sable glisse de son couvercle : six étapes de plus en plus propres.
    const p = (t - e.sortie) / (e.sorti - e.sortie);
    sortirTombeau(boss, TOMBEAU.hauteur * (1 - Math.pow(1 - p, 2)), Math.min(5, Math.floor(p * 6)));
    scene.cameras.main.shake(60, 0.004);
    if (Math.random() < delta / 25) {
      const cote = Math.random() < 0.5 ? -1 : 1;
      semerSable(scene, boss, boss.tombeauX + cote * (200 + Math.random() * 30), sol - 20, 3, 120);
    }
    if (passeInstantNekharos(t, delta, (e.sortie + e.sorti) / 2)) scene.sonCombat?.("nekhGravier");
  } else if (t < e.pied) {
    sortirTombeau(boss, TOMBEAU.hauteur, 5);
    secouerTombeau(scene, boss, t, delta);
  }
  if (t >= e.pied) avancerDalleEtJambe(scene, boss, delta, t);
  if (t >= e.poings) avancerSortieMomie(scene, boss, delta, t);
  if (t >= e.enfoui) enfouirTombeau(boss, progressionNekharos(t, e.enfoui, e.combat - 100));
  if (t < e.combat) return;
  boss.hud.setVisible(true).setAlpha(1);
  boss.pointAction = null;
  boss.sprite.setCrop().setDepth(1.5);
  boss.tombeauFond.setVisible(false);
  boss.tombeauFace.setVisible(false);
  boss.dalleDepart = boss.age;
  changerEtatNekharos(scene, boss, "combat", false);
}

function animerCoupDePied(boss, t, sol) {
  // Le tibia se déplie, la pointe fouette la dalle puis la cheville amortit le retour.
  const e = NEKHAROS_ENTREE;
  const age = t - e.pied;
  const f = progressionNekharos;
  const retrait = f(t, e.retrait - 160, e.poings - 100);
  if (retrait >= 1) {
    if (boss.ombreCuve.visible) ouvrirTombeau(boss);
    boss.ombreCuve.setVisible(false);
    boss.jambe.setVisible(false);
    boss.pied.setVisible(false);
    return;
  }
  const extension = 1 - Math.pow(1 - Math.min(1, age / 205), 3);
  const recul = f(age, 205, 500);
  const hauteur = (54 + 158 * extension - 28 * recul + 10 * f(age, 500, 840)) * (1 - retrait);
  const angle = 0.56 - 0.72 * f(age, 0, 220) + 0.23 * recul - 0.09 * f(age, 500, 880) + 0.65 * retrait;
  const flexion = -0.5 + 0.66 * f(age, 0, 145) - 0.28 * f(age, 145, 370) + 0.1 * recul - 0.45 * retrait;
  // Le genou reste derrière la paroi avant, même lorsque le pied se replie.
  const longueur = hauteur - JAMBE.axeY * NEKHAROS_ECHELLE;
  const x = Math.round(boss.tombeauX + 74 + Math.sin(angle) * longueur + 26 * (1 - extension) - 25 * retrait);
  const rebord = sol - (TOMBEAU.hauteur - TOMBEAU.dessus) * NEKHAROS_ECHELLE;
  boss.ombreCuve.setPosition(boss.tombeauX, rebord).setVisible(true);
  const y = Math.round(rebord + 5 - Math.cos(angle) * longueur);
  const coupe = JAMBE.axeY - 3;
  const visible = Math.min(JAMBE.hauteur, Math.ceil(hauteur / NEKHAROS_ECHELLE) + 9);
  boss.jambe.setVisible(visible > coupe).setPosition(x, y).setRotation(angle);
  if (visible > coupe) boss.jambe.setCrop(0, coupe, JAMBE.largeur, visible - coupe);
  boss.pied.setVisible(hauteur > 4).setPosition(x, y).setRotation(angle + flexion);
}

function avancerDalleEtJambe(scene, boss, delta, t) {
  // Au coup de pied, la dalle s’envole en tournant, se plante dans le sable, et laisse voir le pied.
  const e = NEKHAROS_ENTREE;
  const sol = solTombeau(boss);
  if (passeInstantNekharos(t, delta, e.pied)) {
    ouvrirTombeau(boss);
    // Pendant le coup de pied, la lèvre dorée reste entièrement devant la jambe.
    boss.tombeauFace.setCrop(0, 47, TOMBEAU.largeur, TOMBEAU.hauteur - 47);
    scene.cameras.main.shake(260, 0.018);
    scene.sonCombat?.("nekhDalle");
    noteBoss(scene, 70, 0.5, 0.22, 0, "sawtooth", 35);
    semerSable(scene, boss, boss.tombeauX + 110, sol - 145, 22, 240, true);
    semerSable(scene, boss, boss.tombeauX - 145, sol - 130, 9, 125, true);
  }
  const depart = { x: boss.tombeauX, y: sol - TOMBEAU.hauteur * NEKHAROS_ECHELLE + 42 };
  // Le bord inférieur est le pivot. Après l’impact il ne peut plus glisser dans le décor.
  const pointe = { x: boss.tombeauX + 296, y: sol - 35 };
  const p = Math.min(1, (t - e.pied) / (e.plantee - e.pied));
  const impact = Math.max(0, t - e.plantee);
  const angleFinal = -1.32;
  // Le côté frappé monte en premier, sans faire repasser la dalle devant la jambe.
  const angle = angleFinal * (1 - Math.pow(1 - p, 2)) + 0.045 * Math.sin(impact / 24) * Math.exp(-impact / 95);
  const profondeur = 42 * progressionNekharos(impact, 0, 94);
  const distance = TOMBEAU.largeur - profondeur;
  const x = depart.x + (pointe.x + Math.cos(angleFinal) * distance - depart.x) * p;
  const finY = pointe.y + Math.sin(angleFinal) * distance;
  const y = depart.y + (finY - depart.y) * p - 1110 * p * (1 - p);
  // Le couvercle masque les orteils au contact, puis se détache de la jambe.
  boss.dalle.setDepth(1.55).setVisible(true).setPosition(Math.round(x), Math.round(y)).setRotation(angle);
  if (p < 1) {
    boss.ombre.fillStyle(0x1c0c16, 0.2 + 0.14 * p);
    boss.ombre.fillEllipse(x, sol - 35 * p, 180 - 65 * p, 20);
  } else {
    // Coupe la partie enfouie et couvre l’intersection de sable.
    boss.dalle.setCrop(Math.round(profondeur / 2), 0, TOMBEAU.largeur - Math.round(profondeur / 2), 60);
    boss.ombre.fillStyle(0x321727, 0.3);
    boss.ombre.fillEllipse(pointe.x + 12, pointe.y, 150, 24);
  }
  if (passeInstantNekharos(t, delta, e.plantee)) {
    scene.cameras.main.shake(200, 0.012);
    scene.sonCombat?.("nekhPierre");
    semerSable(scene, boss, pointe.x, pointe.y, 20, 200, true);
  }
  if (t >= e.plantee) {
    // Plantée derrière le tombeau : elle passe sous lui à l’écran.
    boss.dalle.setDepth(1.1);
    boss.monticule.setVisible(true).setDepth(1.15).setPosition(pointe.x, pointe.y - 2);
  }
  animerCoupDePied(boss, t, sol);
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
  // Une seule impulsion depuis la deuxième prise jusqu’au sommet du saut.
  const bas = piedsPourLigne(rebord, NEKHAROS_SORTIE.crane - 5);
  const sommet = rebord - 26;
  const elan = progressionNekharos(t, e.pousse, e.pas);
  const pieds = bas + (sommet - bas) * elan;
  boss.hauteurSaut = piedsFinal - pieds;
  boss.sprite.setVisible(true);
  boss.sens = -1;
  boss.sansOmbre = true;
  if (t < e.pas) {
    boss.geste = t < e.enjambe ? "appui" : "enjambe";
    if (passeInstantNekharos(t, delta, e.pousse + 80)) scene.sonCombat?.("nekhEffort");
    if (passeInstantNekharos(t, delta, e.enjambe)) {
      semerSable(scene, boss, boss.x, rebord, 14, 150, true);
      scene.cameras.main.shake(100, 0.004);
    }
    for (const sens of [-1, 1]) {
      const instant = e.mains[sens === -1 ? 0 : 1];
      const x = boss.tombeauX + (sens === -1 ? -114 : 86);
      if (passeInstantNekharos(t, delta, instant)) {
        scene.sonCombat?.("nekhPrise");
        scene.cameras.main.shake(120, 0.008);
        semerSable(scene, boss, x, rebord, 9, 125, true);
      }
    }
    if (boss.geste === "appui") {
      // Pendant la prise, le corps est masqué dans la texture pour laisser passer les doigts.
      boss.sprite.setCrop().setDepth(1.7);
      return;
    }
    // Tout ce qui descend sous le bas du tombeau est coupé.
    const coupe = Math.round(NEKHAROS_CASE.pieds + (sol - 4 - pieds) / NEKHAROS_ECHELLE);
    const hauteurVisible = Math.round(boss.sprite.height * coupe / NEKHAROS_CASE.hauteur);
    boss.sprite.setCrop(0, 0, boss.sprite.width, Math.max(0, Math.min(boss.sprite.height, hauteurVisible))).setDepth(1.5);
    return;
  }
  boss.sprite.setCrop();
  if (t < e.atterrit) {
    // La trajectoire repart du sommet, devant le rebord, avec une accélération constante.
    const p = (t - e.pas) / (e.atterrit - e.pas);
    boss.geste = "enjambe";
    boss.hauteurSaut = (piedsFinal - sommet) * (1 - p * p);
    boss.sprite.setDepth(1.7);
    boss.sansOmbre = false;
    return;
  }
  boss.sansOmbre = false;
  boss.hauteurSaut = 0;
  if (passeInstantNekharos(t, delta, e.atterrit)) {
    scene.cameras.main.shake(320, 0.022);
    scene.sonCombat?.("nekhSol");
    semerSable(scene, boss, boss.x, piedsFinal, 30, 260, true);
    boss.eclats = boss.eclats || [];
    boss.eclats.push({ x: boss.x, y: piedsFinal, temps: 0 });
  }
  if (t < e.cri) {
    boss.geste = "garde";
    return;
  }
  boss.geste = "cri";
  if (passeInstantNekharos(t, delta, e.cri + 210)) {
    scene.sonCombat?.("nekhCri");
    scene.cameras.main.shake(900, 0.012);
    boss.hud.setVisible(true);
  }
  boss.hud.setAlpha(progressionNekharos(t, e.combat - 600, e.combat));
  // L’onde du cri court sur le sable autour de ses pieds.
  for (let i = 0; i < 3; i++) {
    const onde = (t - e.cri - 110 - i * 300) * 0.8;
    if (onde <= 0 || onde > 600) continue;
    boss.effets.lineStyle(6 - i, 0xf2e0b4, 1 - onde / 600);
    boss.effets.strokeEllipse(boss.x, piedsNekharos(boss), onde * 2, onde * 0.8);
  }
}

function effacerDalle(scene, boss) {
  // La dalle plantée s’efface dans un nuage de sable au début du combat.
  if (boss.dalleDepart === undefined || !boss.dalle?.visible) return;
  const p = (boss.age - boss.dalleDepart) / 700;
  boss.dalle.setAlpha(Math.max(0, 1 - p));
  boss.monticule.setAlpha(Math.max(0, 1 - p));
  if (Math.random() < 0.3 && p < 1) semerSable(scene, boss, boss.monticule.x + (Math.random() - 0.5) * 80, boss.monticule.y, 1, 60);
  if (p < 1) return;
  boss.dalle.setVisible(false);
  boss.monticule.setVisible(false);
}

function commencerMueNekharos(scene, boss) {
  // À mi-vie, tout s’arrête : les bandages vont tomber.
  for (const bloc of boss.blocs) bloc.image.destroy();
  boss.blocs.length = 0;
  boss.tornades.length = 0;
  boss.attaque = null;
  lacherJoueur(boss);
  boss.hauteurSaut = 0;
  changerEtatNekharos(scene, boss, "enrage", true);
  boss.hud.setVisible(false);
  scene.sonCombat?.("nekhMue");
  noteBoss(scene, 75, 1, 0.22, 0, "sawtooth", 280);
}

function avancerMueNekharos(scene, boss, delta) {
  // Les bandages se défont du haut vers le bas et tombent, puis le corps nu hurle et la gemme s’allume.
  const t = boss.etatTemps;
  const m = NEKHAROS_MUE;
  repousserJoueurEnrage(scene, boss, delta, 260);
  if (t < m.tremble) {
    boss.geste = "garde";
    boss.jitterX = Math.sin(t / 25) * 3 * t / m.tremble;
    return;
  }
  if (t < m.cri) {
    boss.jitterX = Math.sin(t / 25) * 2;
    boss.geste = "mue";
    detacherLinNekharos(scene, boss, t, delta);
    if (passeInstantNekharos(t, delta, 1390)) {
      scene.cameras.main.shake(210, 0.008);
      scene.sonCombat?.("nekhGemme");
    }
    if (t > 1440) dessinerLueurGemme(boss.effets, gemmeNekharos(boss), progressionNekharos(t, 1440, 1850));
    return;
  }
  boss.jitterX = 0;
  boss.geste = "cri2";
  if (passeInstantNekharos(t, delta, m.cri)) {
    scene.sonCombat?.("nekhAppel");
    scene.cameras.main.shake(800, 0.016);
    scene.cameras.main.flash(150, 90, 200, 110);
    boss.hudNom.setColor("#c8ffd2");
  }
  const onde = (t - m.cri) * 0.9;
  boss.effets.lineStyle(8, 0x5cf07c, Math.max(0, 1 - onde / 700));
  boss.effets.strokeEllipse(boss.x, piedsNekharos(boss), onde * 2, onde * 0.8);
  dessinerLueurGemme(boss.effets, gemmeNekharos(boss), 1);
  if (t < m.fin) return;
  boss.hud.setVisible(true);
  boss.phase2 = true;
  boss.rang = 0;
  boss.attente = 500;
  changerEtatNekharos(scene, boss, "combat", false);
}

// Instant, partie du corps, longueur déroulée, largeur et impulsion vers le haut.
const BANDES_MUE = [
  [940, "front", 116, 14, 86],
  [1110, "cou", 152, 16, 120],
  [1270, "epaule", 180, 21, 182],
  [1380, "torse", 212, 24, 242],
  [1480, "bras", 144, 16, 205],
  [1610, "poignet", 108, 13, 135],
  [1750, "taille", 178, 19, 110],
  [1980, "genou", 128, 16, 88],
  [2180, "cheville", 94, 12, 72],
];

function attacheLinNekharos(pose, partie, cote) {
  // Retrouve l’attache sur le membre animé, même pendant le redressement.
  const epaule = epauleNekharos(pose, cote);
  const main = cote < 0 ? pose.gauche : pose.droite;
  const pied = cote < 0 ? pose.arriere : pose.avant;
  const bassin = pose.bassin;
  switch (partie) {
    case "front": return { x: bassin.x + 57 * Math.sin(pose.angle) + cote * 10, y: bassin.y - 72 };
    case "cou": return { x: bassin.x + 45 * Math.sin(pose.angle) + cote * 17, y: bassin.y - 54 };
    case "epaule": return epaule;
    case "torse": return { x: bassin.x + 8 * cote, y: bassin.y - 31 };
    case "bras": return coudeNekharos(epaule, main, cote, pose);
    case "poignet": return main;
    case "taille": return { x: bassin.x + cote * 20, y: bassin.y - 9 };
    case "genou": return { x: pied.x - cote * 12, y: pied.y - 26 };
    case "cheville": return { x: pied.x, y: pied.y - 9 };
  }
}

function detacherLinNekharos(scene, boss, t, delta) {
  // Décale les ruptures pour que chaque pan de lin se détache à son tour.
  for (let i = 0; i < BANDES_MUE.length; i++) {
    const [instant, partie, longueur, largeur, souffle] = BANDES_MUE[i];
    for (const cote of [-1, 1]) {
      const debut = instant + cote * (i % 2 ? 38 : -32);
      if (!passeInstantNekharos(t, delta, debut)) continue;
      const origine = pointNekharos(boss, attacheLinNekharos(squeletteNekharos(boss), partie, cote));
      const phase = i * 2.4 + cote;
      const devant = (i + (cote > 0 ? 1 : 0)) % 3 !== 0;
      boss.lambeaux.push({ origine, partie, cote, longueur, largeur, souffle, phase, devant,
        sens: cote * boss.sens, temps: t - debut - delta, duree: 125 + longueur,
        sol: piedsNekharos(boss) + (devant ? 14 : -18) + Math.sin(phase) * 13 });
    }
  }
  if (!boss.lambeaux.length || boss.lin) return;
  // Deux plans fixes dans le monde permettent au boss de passer devant le tissu posé.
  boss.lin = [];
  for (const devant of [false, true]) {
    const cle = devant ? "nekharos-lin-devant" : "nekharos-lin-fond";
    const toile = scene.textures.exists(cle) ? scene.textures.get(cle) : scene.textures.createCanvas(cle, 560, 300);
    const image = scene.add.image(boss.x, piedsNekharos(boss) - 200, cle).setScale(2).setDepth(devant ? 1.58 : 1.35);
    boss.lin.push({ toile, image });
  }
}

function pointLinNekharos(bande, u) {
  // Le bout libre s’envole le premier. Chaque pli garde sa propre vitesse et son instant de contact.
  const { temps, duree, origine, phase, sens, longueur, sol } = bande;
  const age = Math.max(0, temps - (1 - u) * duree) / 1000;
  const vent = 1 - Math.exp(-age * 3);
  const ondulation = u * 8 + phase - age * 5;
  const vitesse = longueur * (0.36 + 0.86 * u);
  const avance = vent * (vitesse + 31 * Math.cos(ondulation) + 13 * Math.sin(u * 15 + phase + age * 6));
  const chute = 590 * age * age - bande.souffle * age;
  const hauteur = origine.y + chute + vent * (28 * Math.sin(ondulation) + 10 * Math.sin(ondulation * 2));
  const pose = progressionNekharos(hauteur, Math.max(origine.y - 15, sol - 165), sol);
  const pli = Math.sin(phase + 13 * u);
  const tas = longueur * (0.35 + 0.22 * Math.sin(phase * 3.1) + 0.58 * u) + 23 * pli;
  const x = origine.x + sens * (avance + (tas - avance) * pose);
  const y = Math.min(hauteur, sol - 9 - 5 * pli + 4 * Math.cos(phase + u * 24));
  const torsion = Math.sin(phase + u * 9 - 5 * Math.min(age, 1) * (1 - pose));
  return { x, y, pose, torsion };
}

function tracerLinNekharos(c, bande, centre) {
  // Suit la courbe du ruban sur la grille du sprite. Le revers est plus sombre et les bouts s’effilochent.
  const debut = Math.max(0, 1 - bande.temps / bande.duree);
  const points = [];
  for (let i = 0; i <= 36; i++) {
    const u = debut + (1 - debut) * i / 36;
    const point = pointLinNekharos(bande, u);
    point.x = 280 + (point.x - centre.x) / 2;
    point.y = 150 + (point.y - centre.y) / 2;
    points.push(point);
  }
  c.globalAlpha = 1 - progressionNekharos(bande.temps, 2350, 3700);
  for (const contour of [true, false]) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 0.05) continue;
      const largeur = bande.largeur * (0.42 + 0.58 * Math.abs(b.torsion)) * (1 - 0.3 * b.pose) / 4;
      const angle = Math.atan2(dy, dx);
      c.save();
      c.translate(a.x, a.y);
      c.rotate(angle);
      const h = Math.round(largeur);
      const l = Math.ceil(distance);
      if (contour) {
        c.fillStyle = "#281729";
        c.fillRect(-1, -h - 1, l + 2, h * 2 + 2);
      } else {
        const clair = b.torsion > 0;
        c.fillStyle = clair ? "#b97748" : "#6e3931";
        c.fillRect(-0.5, -h, l + 1, 2 * h);
        c.fillStyle = clair ? "#ffe0a4" : "#c58958";
        c.fillRect(-0.5, -h, l + 1, Math.max(1, h * 2 - 2));
        c.fillStyle = clair ? "#fff2cc" : "#e9ab70";
        c.fillRect(0, -h, l, 1);
        if (i % 7 === 0) {
          c.fillStyle = "#935138";
          c.fillRect(0, h - 2, 1, 2);
        }
        if (i === 36) {
          c.fillStyle = "#f3ca84";
          c.fillRect(l, -h, 4, 1);
          c.fillRect(l, 0, 2, 1);
        }
      }
      c.restore();
    }
  }
  c.globalAlpha = 1;
}

function avancerLambeaux(boss, delta) {
  // Fige les attaches au lâcher et conserve la position des bandes quand le combat reprend.
  if (!boss.lin) return;
  for (const plan of boss.lin) plan.toile.context.clearRect(0, 0, 560, 300);
  const pose = boss.geste === "mue" ? squeletteNekharos(boss) : null;
  for (let i = boss.lambeaux.length - 1; i >= 0; i--) {
    const bande = boss.lambeaux[i];
    bande.temps += delta;
    if (bande.temps >= 3700) {
      boss.lambeaux.splice(i, 1);
      continue;
    }
    if (pose && bande.temps < bande.duree) {
      bande.origine = pointNekharos(boss, attacheLinNekharos(pose, bande.partie, bande.cote));
    }
    const plan = boss.lin[Number(bande.devant && bande.temps < 1550)];
    tracerLinNekharos(plan.toile.context, bande, plan.image);
  }
  if (!boss.lambeaux.length) effacerLinNekharos(boss);
}

function effacerLinNekharos(boss) {
  // Libère les deux plans de tissu à la fin de la mue ou si la partie s’arrête.
  for (const plan of boss.lin || []) plan.image.destroy();
  boss.lin = null;
}

function placerHerosFinalNekharos(joueur, boss) {
  // Garde le côté du dernier coup et rejoint la même marque, même en venant de biais.
  const mort = boss.mort;
  const x = boss.x + boss.sens * NEKHAROS_MORT.distance;
  const y = boss.y + 52;
  const p = progressionNekharos(mort.temps, 80, NEKHAROS_MORT.placement);
  joueur.x = mort.herosX + (x - mort.herosX) * p;
  joueur.y = mort.herosY + (y - mort.herosY) * p;
  const distance = Math.hypot(x - mort.herosX, y - mort.herosY);
  const direction = (x - mort.herosX) * boss.sens > 0 ? -1 : 1;
  const pas = Math.round(distance / 118) * 16;
  mort.imagePas = (6 + direction * Math.round(p * pas) % 16 + 16) % 16;
}

function lumiereFinaleNekharos(scene, boss, t) {
  // Le sable s’assombrit pendant la charge. L’éclat de la gemme dévoile à nouveau l’arène.
  const m = NEKHAROS_MORT;
  const f = progressionNekharos;
  const voile = 0.21 * f(t, m.genou, m.lancer) + 0.2 * f(t, m.saut, m.pied)
    + 0.29 * f(t, m.explosion - 420, m.explosion) - 0.7 * f(t, m.explosion, m.explosion + 850);
  if (voile > 0) {
    const vue = scene.cameras.main.worldView;
    boss.sol.fillStyle(0x160f2e, voile);
    boss.sol.fillRect(vue.x - 600, vue.y - 600, vue.width + 1200, vue.height + 1200);
  }
  // Les fragments d’émeraude retombent lentement autour du héros après l’onde de choc.
  const age = t - m.explosion;
  if (age <= 0) return;
  const vie = f(age, 150, 820) * (1 - f(t, m.prise + 300, m.reprise));
  for (let i = 0; i < 54; i++) {
    const p = (age / (2300 + i % 7 * 250) + i * 0.618) % 1;
    const x = boss.x + (i * 197 % 843) - 420 + 34 * Math.sin(i + p * 7);
    const y = piedsNekharos(boss) - 450 + p * 510;
    const taille = 2 + i % 4;
    boss.effets.fillStyle(i % 3 ? 0xb9ff97 : 0xffe6a1, vie * Math.sin(Math.PI * p));
    boss.effets.fillRect(Math.round(x), Math.round(y), taille, taille + 2);
  }
}

function avancerMortNekharos(scene, boss, delta) {
  // Il tombe à genoux. Le joueur lance son épée dans la gemme, le colosse explose et l’épée retombe au sol.
  const m = NEKHAROS_MORT;
  if (!boss.mort) {
    scene.arreterSonCombat?.("nekhVent");
    scene.sonCombat?.("nekhPouls");
    boss.mort = { temps: 0, herosX: scene.joueur.x, herosY: scene.joueur.y };
    for (const bloc of boss.blocs) bloc.image.destroy();
    boss.blocs.length = 0;
    boss.tornades.length = 0;
    boss.attaque = null;
    lacherJoueur(boss);
    boss.hauteurSaut = 0;
    boss.jitterX = 0;
    boss.cinematique = true;
    boss.hud.setVisible(false);
    regarderJoueur(scene, boss);
    boss.sprite.setVisible(true).setCrop();
  }
  const mort = boss.mort;
  mort.temps += delta;
  const t = mort.temps;
  lumiereFinaleNekharos(scene, boss, t);
  if (!mort.explose) {
    boss.geste = "genoux";
    placerHerosFinalNekharos(scene.joueur, boss);
    for (const instant of [m.genou, m.chuteGenoux]) {
      if (!passeInstantNekharos(t, delta, instant)) continue;
      scene.cameras.main.shake(170, 0.011);
      noteBoss(scene, 82, 0.4, 0.16, 0, "sine", 31);
      scene.sonCombat?.(instant === m.genou ? "nekhPas" : "nekhSol");
      const genou = pointNekharos(boss, genouAuSolNekharos(instant === m.genou ? -1 : 1));
      semerSable(scene, boss, genou.x, genou.y + 12 * NEKHAROS_ECHELLE, 16, 164, true);
    }
    const gemme = gemmeNekharos(boss);
    if (!boss.epeeVolante) {
      boss.epeeVolante = scene.add.image(0, 0, "epee").setScale(2).setDepth(2.4);
      boss.epeeVolante.setOrigin(13.5 / boss.epeeVolante.width, 0.5);
    }
    if (t < m.lancer && mort.main) {
      // Un éclat remonte la lame pendant que le héros arme son lancer.
      const p = progressionNekharos(t, m.lancer - 880, m.lancer - 220);
      const a = boss.epeeVolante.rotation;
      const x = mort.main.x + 82 * p * Math.cos(a);
      const y = mort.main.y + 82 * p * Math.sin(a);
      const r = Math.round(25 * Math.sin(p * Math.PI));
      boss.effets.fillStyle(0xd0ffff, 0.95);
      boss.effets.fillRect(x - r, y - 2, 2 * r, 4);
      boss.effets.fillRect(x - 2, y - r, 4, 2 * r);
    }
    if (t >= m.lancer) lancerEpeeDansGemme(scene, boss, mort, gemme, delta);
    if (passeInstantNekharos(t, delta, m.saut)) {
      semerSable(scene, boss, scene.joueur.x, scene.joueur.y + 42, 12, 150, true);
      scene.sonCombat?.("nekhJet");
    }
    if (t >= m.explosion) faireExploserNekharos(scene, boss, mort, gemme);
  }
  if (passeInstantNekharos(t, delta, m.reception)) {
    semerSable(scene, boss, scene.joueur.x, scene.joueur.y + 44, 14, 110, true);
    scene.sonCombat?.("nekhGravier");
  }
  if (mort.explose) avancerEpeeAuSol(scene, boss, mort);
}

function sautFinalNekharos(joueur, mort, sens) {
  // L’élan ralentit au sommet. Le pied reste solidaire du pommeau jusqu’à la rupture.
  const m = NEKHAROS_MORT;
  const t = mort.temps;
  const u = Math.max(0, Math.min(1, (t - m.saut) / (m.pied - m.saut)));
  const vol = 0.47 * u + 0.53 * (1 - (1 - u) ** 3);
  // Le temps défile plus lentement au milieu du salto, puis accélère à la descente.
  const temps = Math.max(0, Math.min(1, (t - m.explosion) / (m.reception - m.explosion)));
  const chute = temps + 0.105 * Math.sin(2 * Math.PI * temps);
  const groupe = progressionNekharos(chute, 0.07, 0.36) - progressionNekharos(chute, 0.65, 0.91);
  const appui = progressionNekharos(t, m.pied, m.pied + m.poussee);
  const x = mort.pommeau.x - sens * m.porteePied;
  const y = mort.pommeau.y - 12;
  return {
    x: (x - joueur.x) * vol * (1 - chute),
    y: ((y - joueur.y) * vol - 426 * vol * (1 - vol)) * (1 - chute * chute) - 548 * chute * (1 - chute),
    rotation: -sens * 2 * Math.PI * progressionNekharos(chute, 0, 0.96),
    groupe,
    plie: progressionNekharos(u, 0, 0.36) - progressionNekharos(chute, 0.35, 1),
    tend: progressionNekharos(u, 0.76, 1) - progressionNekharos(chute, 0, 0.32),
    appui: appui * (1 - chute),
  };
}

function dessinerBotteNekharos(scene, saut, sens) {
  // Articule la jambe au niveau de la ceinture sur la grille du personnage de profil.
  const texture = scene.corpsJoueur.texture;
  const c = texture.getContext();
  c.save();
  c.translate(32, 32);
  c.scale(sens, 1);
  // La jambe arrière se replie sous la cape et se déploie à la réception.
  c.clearRect(-15, 7, 46, 22);
  const repli = saut.plie;
  const talon = Math.round(-1 - 12 * repli + 11 * saut.groupe);
  const hauteur = Math.round(20 - 7 * repli - 4 * saut.groupe);
  c.fillStyle = "#573329";
  for (let i = 0; i < 10; i++) c.fillRect(-3 - Math.round(i * (0.6 + repli)), 7 + i, 5, 2);
  for (const bord of [true, false]) {
    c.lineCap = "round";
    c.lineWidth = bord ? 6 : 4;
    c.strokeStyle = bord ? "#171623" : "#333847";
    c.beginPath();
    c.moveTo(-1, 6);
    c.lineTo(-1 - 3 * repli + 10 * saut.groupe, 13 + 2 * repli - 11 * saut.groupe);
    c.lineTo(talon, hauteur);
    c.stroke();
  }
  c.fillStyle = "#191622";
  c.fillRect(talon - 3, hauteur - 2, 9, 5);
  c.fillStyle = "#41606a";
  c.fillRect(talon - 2, hauteur - 2, 6, 4);
  c.fillStyle = "#ef994e";
  c.fillRect(talon - 2, hauteur - 2, 5, 1);
  const genou = { x: 5 + 5 * saut.plie, y: 12 - 13 * saut.plie + 6 * saut.tend - 3 * saut.groupe };
  const botte = { x: 6 - 4 * saut.plie + 14 * saut.tend, y: 19 - 10 * saut.plie - 3 * saut.tend };
  for (const bord of [true, false]) {
    c.lineCap = "round";
    c.lineWidth = bord ? 6 : 4;
    c.strokeStyle = bord ? "#171623" : "#404453";
    c.beginPath();
    c.moveTo(3, 6);
    c.lineTo(genou.x, genou.y);
    c.lineTo(botte.x, botte.y);
    c.stroke();
  }
  c.translate(Math.round(botte.x), Math.round(botte.y));
  c.rotate(-Math.PI / 2 * saut.tend);
  c.fillStyle = "#191622";
  c.fillRect(-3, -3, 7, 6);
  c.fillRect(2, -1, 4, 4);
  c.fillStyle = "#41606a";
  c.fillRect(-2, -2, 5, 4);
  c.fillRect(2, 0, 3, 2);
  c.fillStyle = "#ef994e";
  c.fillRect(-2, -3, 5, 1);
  c.fillRect(3, 1, 2, 1);
  c.restore();
  texture.refresh();
}

function tracerSaltoNekharos(boss, corps, saut) {
  // Deux traînées de la couleur de la gemme suivent les bottes et la cape.
  const dessin = boss.effets;
  for (let cote = 0; cote < 2; cote++) {
    for (let i = 0; i < 24; i++) {
      const angle = saut.rotation + cote * Math.PI - boss.sens * (0.95 + i * 0.075);
      const rayon = 42 + i * 0.5;
      const x = Math.round(corps.x + rayon * Math.cos(angle));
      const y = Math.round(corps.y + rayon * Math.sin(angle));
      const force = saut.groupe * (1 - i / 24);
      dessin.fillStyle(0x13b790, force * 0.55).fillRect(x - 3, y - 3, 7, 7);
      dessin.fillStyle(0xd2ffca, force).fillRect(x - 1, y - 1, 3, 3);
    }
  }
}

function tournerHerosNekharos(scene, rotation) {
  // Les deux épaules tournent autour du bassin en conservant la pose de chaque bras.
  const corps = scene.corpsJoueur;
  corps.setRotation(rotation);
  for (const bras of [scene.bras, scene.secondBras]) {
    const x = bras.x - corps.x;
    const y = bras.y - corps.y;
    bras.setPosition(corps.x + x * Math.cos(rotation) - y * Math.sin(rotation),
      corps.y + x * Math.sin(rotation) + y * Math.cos(rotation));
    bras.setRotation(rotation);
  }
}

function animerHerosNekharos(scene, boss) {
  // La même épée reste dans la main, en vol puis dans le sable jusqu’au ramassage.
  const mort = boss.mort;
  const t = mort.temps;
  const f = progressionNekharos;
  const m = NEKHAROS_MORT;
  const sens = -boss.sens;
  const arme = f(t, m.placement, m.lancer - 450);
  const jet = f(t, m.lancer - 240, m.lancer);
  const repos = f(t, m.lancer + 90, m.lancer + 700);
  const saisir = f(t, m.prise - 690, m.prise);
  const relever = f(t, m.prise + 70, m.prise + 910);
  const salut = f(t, m.prise + 450, m.prise + 1060) - f(t, m.reprise - 620, m.reprise - 80);
  const baisse = saisir - relever;
  const fente = jet - repos;
  const enMain = t < m.lancer || t >= m.prise;
  const angle = sens === 1 ? 0 : Math.PI;
  const posture = {
    vue: "cote", retourne: sens < 0, planche: "joueur-marche-sans-bras", image: fente > 0.32 ? 7 : mort.imagePas,
    teteX: Math.round(sens * (-4 * arme + 10 * jet - 6 * repos + 6 * baisse)),
    teteY: Math.round(3 * fente + 10 * baisse),
    elanX: Math.round(sens * (13 * fente + 5 * baisse)), elanY: 0,
    angleBras: angle + sens * (0.6 - 2.96 * arme + 2.33 * jet + 1.18 * repos - 0.13 * saisir - 1.24 * relever - 0.85 * salut),
    angleLame: angle + sens * (-0.3 - 1.76 * arme + 2.06 * jet - 0.52 * relever - 0.87 * salut),
  };
  const flexion = f(t, m.saut - 270, m.saut - 60) - f(t, m.saut - 60, m.saut + 60)
    + f(t, m.reception - 35, m.reception + 75) - f(t, m.reception + 75, m.reception + 350);
  posture.teteY += Math.round(7 * flexion);
  const saut = mort.pommeau && t >= m.saut && t < m.reception ? sautFinalNekharos(scene.joueur, mort, sens) : null;
  if (saut) {
    posture.elanX = saut.x;
    posture.elanY = saut.y;
    posture.teteX = Math.round(sens * (4 * saut.plie - 11 * saut.tend + 7 * saut.appui));
    posture.teteY += Math.round(3 * saut.groupe);
    posture.angleBras += sens * (1.55 * saut.plie + 0.46 * saut.tend - 1.24 * saut.appui - 1.8 * saut.groupe);
  }
  dessinerCorps(scene, posture);
  if (saut) {
    // Le héros passe devant le bras du boss et pose sa semelle sur le pommeau.
    if (mort.profondeurHeros === undefined) {
      mort.profondeurHeros = scene.corpsJoueur.depth;
      mort.profondeurBras = scene.secondBras.depth;
    }
    scene.corpsJoueur.setDepth(2.45);
    scene.secondBras.setDepth(2.42);
    dessinerBotteNekharos(scene, saut, sens);
  } else if (mort.profondeurHeros !== undefined) {
    scene.corpsJoueur.setDepth(mort.profondeurHeros);
    scene.secondBras.setDepth(mort.profondeurBras);
  }
  const bras = positionLame(scene, posture);
  scene.bras.setVisible(true).setFrame(Phaser.Math.Wrap(bras.numero, 0, 24)).setPosition(bras.brasX, bras.brasY);
  scene.bras.setDepth(2.5);
  scene.epee.setVisible(false);
  scene.lameJumelle?.setVisible(false);
  scene.secondeHache?.setVisible(false);
  const seconde = positionEpaule(scene, posture, vuesCorps.cote.second);
  scene.secondBras.setVisible(true).setPosition(seconde.x, seconde.y);
  scene.secondBras.setFrame(6 * 24 + Phaser.Math.Wrap(Math.round((angle + sens * (1.3 + fente - 2.25 * (saut?.plie || 0))) / pasBras), 0, 24));
  tournerHerosNekharos(scene, saut?.rotation || 0);
  if (saut?.groupe > 0) tracerSaltoNekharos(boss, scene.corpsJoueur, saut);
  if (enMain) {
    boss.epeeVolante.setPosition(bras.x, bras.y).setRotation(posture.angleLame);
    mort.main = { x: bras.x, y: bras.y };
    if (t >= m.prise) {
      // Un dernier reflet parcourt le fil de la lame pendant le salut.
      const p = f(t, m.prise + 730, m.prise + 1210);
      const r = Math.round(16 * Math.sin(Math.PI * p));
      const x = bras.x + Math.cos(posture.angleLame) * (24 + 59 * p);
      const y = bras.y + Math.sin(posture.angleLame) * (24 + 59 * p);
      boss.effets.fillStyle(0xe4ffcd, 1);
      boss.effets.fillRect(x - r, y - 1, r * 2, 2);
      boss.effets.fillRect(x - 1, y - r, 2, r * 2);
    }
  }
}

function lancerEpeeDansGemme(scene, boss, mort, gemme, delta) {
  // Le tranchant atteint le cristal avant la poignée. Les fractures partent du point de contact.
  const m = NEKHAROS_MORT;
  const t = mort.temps - m.lancer;
  const epee = boss.epeeVolante;
  if (!mort.depart) {
    mort.depart = mort.main || { x: scene.joueur.x, y: scene.joueur.y };
    mort.angle = Math.atan2(gemme.y - mort.depart.y, gemme.x - mort.depart.x);
    scene.sonCombat?.("nekhLame");
  }
  const dx = Math.cos(mort.angle);
  const dy = Math.sin(mort.angle);
  const p = Math.min(1, t / m.vol);
  // La pointe arrive juste au contact avant le gel. Puis la lame disparaît dans le cristal.
  const longueurLame = (epee.width - epee.displayOriginX) * epee.scaleX;
  const x = mort.depart.x + (gemme.x - longueurLame * dx - mort.depart.x) * p;
  const y = mort.depart.y + (gemme.y - longueurLame * dy - mort.depart.y) * p;
  if (p < 1) {
    for (let i = -1; i <= 1; i++) {
      const longueur = Math.min(75 + i * 18, p * 180);
      boss.effets.lineStyle(i ? 2 : 5, i ? 0x7be6fc : 0xffffff, 0.68);
      boss.effets.lineBetween(x - dy * i * 9, y + dx * i * 9, x - dx * longueur - dy * i * 9, y - dy * longueur + dx * i * 9);
    }
    epee.setPosition(x, y).setRotation(mort.angle);
    return;
  }
  if (!mort.percee) {
    mort.percee = true;
    boss.gel = 105;
    scene.sonCombat?.("nekhPercee");
    scene.cameras.main.flash(90, 193, 255, 216);
    scene.cameras.main.shake(170, 0.01);
  }
  const frappe = mort.temps - m.pied;
  const force = 0.18 * progressionNekharos(t, m.vol, m.vol + 400)
    + 0.82 * progressionNekharos(mort.temps, m.pied, m.explosion);
  const depuisChoc = t - m.vol;
  const penetration = 1 - (1 - Math.min(1, depuisChoc / 125)) ** 3;
  const masque = Math.round(11 * penetration + 21 * progressionNekharos(frappe, 0, m.poussee));
  const visible = longueurLame - masque * epee.scaleX;
  // La poignée oscille autour du point d’entrée et suit l’inclinaison de la poitrine.
  const angle = mort.angle + boss.sens * squeletteNekharos(boss).angle
    + Math.sin(depuisChoc / 21) * 0.075 * Math.exp(-depuisChoc / 135);
  boss.jitterX = Math.sin(t / 22) * 4 * force;
  const ancrage = { x: gemme.x + boss.jitterX, y: gemme.y + boss.jitterY };
  epee.setCrop(0, 0, epee.width - masque, epee.height);
  epee.setPosition(ancrage.x - visible * Math.cos(angle), ancrage.y - visible * Math.sin(angle)).setRotation(angle);
  const distance = visible + epee.displayOriginX * epee.scaleX;
  mort.pommeau = { x: ancrage.x - distance * Math.cos(angle), y: ancrage.y - distance * Math.sin(angle) };
  if (frappe >= 0 && !mort.coupPied) {
    mort.coupPied = true;
    boss.gel = 155;
    scene.cameras.main.shake(250, 0.016);
    scene.sonCombat?.("nekhPoing");
    scene.sonCombat?.("nekhFissure");
    noteBoss(scene, 130, 0.28, 0.23, 0, "sine", 36);
  }
  if (frappe >= 0 && frappe < 430) {
    const p = frappe / 430;
    boss.effets.lineStyle(5, 0xfff1ab, 1 - p);
    boss.effets.strokeCircle(mort.pommeau.x, mort.pommeau.y, 13 + 86 * p);
  }
  eclaterGemmeNekharos(boss, ancrage, force);
  if (depuisChoc < 340) {
    const q = depuisChoc / 340;
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4;
      const r = 12 + q * (50 + i % 4 * 19);
      boss.effets.fillStyle(i % 2 ? 0xfaffbf : 0x45ff89, 1 - q);
      boss.effets.fillRect(Math.round(ancrage.x + r * Math.cos(a)), Math.round(ancrage.y + r * Math.sin(a)), 5, 5);
    }
  }
  // Deux battements graves avant le saut, puis un crescendo coupé juste avant la rupture.
  if (passeInstantNekharos(mort.temps, delta, m.saut - 430) || passeInstantNekharos(mort.temps, delta, m.saut - 195)) {
    noteBoss(scene, 94, 0.19, 0.15, 0, "sine", 38);
  }
  if (frappe >= 0 && mort.temps < m.explosion - 220 && Math.floor(t / 180) !== Math.floor((t - delta) / 180)) {
    noteBoss(scene, 250 + 520 * force, 0.09, 0.07, 0, "sine", 400 + 620 * force);
  }
}

function eclaterGemmeNekharos(boss, gemme, force) {
  // Les fissures projettent des rais de lumière derrière le corps, puis aspirent les débris.
  const fond = boss.sol;
  const p = Math.min(1, force);
  const x = gemme.x;
  const y = gemme.y;
  const pulsation = Math.sin(17 * p + 12 * p * p);
  // Les anneaux se contractent vers le point de rupture en décalé.
  for (let i = 0; i < 3; i++) {
    const q = progressionNekharos(p, 0.2 + 0.14 * i, 0.86 + 0.06 * i);
    if (q <= 0 || q >= 1) continue;
    fond.lineStyle(2 + 3 * q, i === 1 ? 0xffef99 : 0x89ffb5, 0.78 * Math.sin(q * Math.PI));
    fond.strokeCircle(x, y, 24 + 244 * (1 - q));
  }
  for (let i = 0; i < 13; i++) {
    const ouverture = progressionNekharos(p, 0.09 + i * 0.05, 0.33 + i * 0.05);
    if (!ouverture) continue;
    const a = i * 2.4 + 0.18 * p;
    const longueur = (150 + (i * 43) % 120 + 40 * pulsation) * ouverture;
    const dx = Math.cos(a) * longueur;
    const dy = Math.sin(a) * longueur;
    const largeur = 0.018 + 0.09 * p ** 3;
    fond.fillStyle(0x20ee89, 0.32 + 0.24 * p);
    fond.fillTriangle(x, y, x + dx - dy * largeur, y + dy + dx * largeur,
      x + dx + dy * largeur, y + dy - dx * largeur);
    fond.lineStyle(2 + 3 * ouverture, 0xe0ffba, 0.9);
    fond.lineBetween(x, y, x + dx, y + dy);
  }
  for (let i = 0; i < 38; i++) {
    const q = (p * 2 + i * 0.618) % 1;
    const a = i * 2.4 + q * 1.5;
    const r = 220 * (1 - q);
    const taille = Math.ceil(6 * q);
    boss.effets.fillStyle(i % 3 ? 0x94ff9f : 0xffffff, p * q);
    boss.effets.fillRect(Math.round(x + r * Math.cos(a)), Math.round(y + r * Math.sin(a)), taille, taille);
  }
  dessinerLueurGemme(boss.effets, gemme, 0.65 + p + 0.35 * pulsation);
}

function faireExploserNekharos(scene, boss, mort, gemme) {
  // Éclats d’émeraude, de métal et de lin lancés dans des directions différentes.
  // La rupture projette le héros en arrière. L’épée rebondit juste devant lui.
  scene.joueur.x = mort.pommeau.x + boss.sens * (NEKHAROS_MORT.porteePied + NEKHAROS_MORT.recul);
  mort.explose = true;
  boss.epeeVolante.setCrop();
  mort.angle = boss.epeeVolante.rotation;
  mort.depart = { x: boss.epeeVolante.x, y: boss.epeeVolante.y };
  mort.arrivee = { x: scene.joueur.x - boss.sens * 26, y: scene.joueur.y + 42 };
  mort.centre = gemme;
  boss.sprite.setVisible(false);
  boss.sansOmbre = true;
  boss.jitterX = 0;
  scene.cameras.main.shake(350, 0.022);
  scene.cameras.main.flash(155, 176, 255, 190);
  scene.sonCombat?.("nekhBrise");
  noteBoss(scene, 118, 0.82, 0.27, 0, "sine", 26);
  noteBoss(scene, 73, 1.14, 0.13, 0.14, "triangle", 33);
  semerSable(scene, boss, boss.x, piedsNekharos(boss), 40, 350, true);
}

function avancerEpeeAuSol(scene, boss, mort) {
  // Suit la parabole de la lame puis ses deux rebonds. Le joueur se baisse pour la reprendre.
  const m = NEKHAROS_MORT;
  const t = mort.temps - m.explosion;
  const p = Math.min(1, t / m.chute);
  const dessin = boss.effets;
  if (t < 1960) {
    const vie = 1 - t / 1960;
    const souffle = progressionNekharos(t, 0, 750);
    boss.sol.lineStyle(18 * (1 - souffle), 0xffe6aa, 1 - souffle);
    boss.sol.strokeEllipse(mort.centre.x, piedsNekharos(boss), 960 * souffle, 300 * souffle);
    const eclair = 1 - progressionNekharos(t, 0, 470);
    boss.sol.fillStyle(0xadffbf, 0.7 * eclair);
    boss.sol.fillRect(mort.centre.x - 56 * eclair, mort.centre.y - 650, 112 * eclair, 1300);
    const onde = 440 * (1 - vie ** 3);
    dessin.lineStyle(12 * vie, 0x68ff91, vie);
    dessin.strokeEllipse(mort.centre.x, mort.centre.y, onde * 2, onde * 1.55);
    for (let i = 0; i < 72; i++) {
      const angle = i * 2.4;
      const r = (1 - vie * vie) * (70 + (i * 43) % 310);
      const x = mort.centre.x + r * Math.cos(angle);
      const y = mort.centre.y + r * Math.sin(angle) - 0.31 * t + 0.00026 * t * t;
      const taille = Math.ceil(vie * (3 + i % 10));
      dessin.fillStyle([0x064341, 0x32dd72, 0xcaff91, 0xf3b13e, 0x302338][i % 5], vie);
      dessin.fillRect(Math.round(x), Math.round(y), taille, taille * 1.6);
    }
  }
  if (mort.temps < m.prise) {
    // La lame part vers le tombeau avant de revenir devant le héros, hors du salto.
    const x = mort.depart.x + (mort.arrivee.x - mort.depart.x) * p - boss.sens * 440 * p * (1 - p);
    const sol = mort.depart.y + (mort.arrivee.y - mort.depart.y) * p;
    const rebond = Math.max(0, t - m.chute);
    const y = sol - 740 * p * (1 - p) - 19 * Math.abs(Math.sin(rebond / 51)) * Math.exp(-rebond / 103);
    const angleFinal = (boss.sens < 0 ? 0 : Math.PI);
    const tour = Phaser.Math.Angle.Wrap(angleFinal - mort.angle) + Math.PI * 2 * boss.sens;
    boss.epeeVolante.setPosition(x, y).setRotation(mort.angle + tour * p);
    boss.ombre.fillStyle(0x291824, 0.32 * p);
    boss.ombre.fillEllipse(x - 25 * boss.sens, mort.arrivee.y + 3, 106, 13);
    if (p === 1 && !mort.posee) {
      mort.posee = true;
      scene.sonCombat?.("acier");
      semerSable(scene, boss, x, mort.arrivee.y, 9, 110, true);
    }
  } else if (!mort.reprise) {
    mort.reprise = true;
    scene.sonCombat?.("lame");
  }
  if (mort.temps >= m.reprise) ramasserEpee(scene, boss);
}

function ramasserEpee(scene, boss) {
  // Le joueur reprend son épée : la scène se termine et la récompense apparaît.
  afficherBanniereVictoire(scene);
  boss.cinematique = false;
  if (scene.cameras.main.zoom !== 1) {
    scene.cameras.main.setZoom(1);
    compenserRecul(scene, boss);
  }
  terminerBoss(scene, boss);
}
