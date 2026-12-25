// Les attaques où le Prédateur se sert de tout son corps : il attrape sa proie, il aspire l’air, il chasse dans le noir,
// il s’abat de tout son long, puis il referme sa gueule sur le nid entier. Elles complètent BETE_ACTIONS, de predateur-bete.js.
// Les distances sont en pixels du jeu, les durées en millisecondes.
const PROIE = {
  suit: 520, fige: 780, elan: 230, avant: 420, apres: 160, demi: 104, museau: 690, // La bouchée : une bande devant sa gueule, de avant à apres autour du joueur.
  vol: 2300, haut: 900, gueule: { x: 604, y: 612 }, rx: 130, ry: 92, // Le vol du joueur, puis la place de sa gueule levée et la zone où elle le rattrape.
  pas: [260, 700, 1140], foulee: 150, saut: 130, garde: 300, crache: 420, // Il fait trois pas sous sa proie. S’il la rattrape, il la garde un instant et la recrache.
};
const ASPIRATION = { place: 620, duree: 2700, gueule: 690, loin: 95, pres: 205, portee: 1000, rx: 170, ry: 108, salves: 2, autour: 5, rayon: 250 }; // loin et pres : force qui tire le joueur, en pixels par seconde. Il marche à 240.
const NOIR = { trou: 450, bruit: 620, haut: -180, bas: 330, nuit: 0.93, charge: 0.55 }; // Attente avant le premier bruit, durée d’un bruit, hauteurs possibles de sa charge, puis force de la nuit avant et pendant sa course.
const ABATTU = { place: 620, suit: 520, devant: 320, rx: 680, ry: 230, sol: 340, onde: 450, vitesse: 0.0021, fin: 2.9, bord: 26 }; // La zone écrasée par son corps, puis l’onde qui en part. vitesse : agrandissement par milliseconde.
const DEVORE = { place: 500, annonce: 1150, ecart: 560, coups: 5, premier: -500, pas: 250, cou: 190, elan: 150, rx: 185, ry: 112, crocs: 13, croc: 52 }; // Ses bouchées : temps d’annonce, temps entre deux, puis distance entre deux. cou : écart de côté possible d’une bouchée à l’autre.
const POURSUITE = { pauses: [1000, 560, 420, 560, 260, 260, 480, 220, 220], vise: 740, elan: 150, loin: 880, dessous: 380, demiTour: 740, tours: [2, 4, 7], reprise: 180, rx: 112, ry: 84 }; // Course avant chaque morsure, temps entre sa décision et le coup, puis zone mordue. En marchant de côté dès qu’il ouvre la gueule, on l’évite.

Object.assign(BETE_ACTIONS, {
  happer(scene, boss, geste, delta, temps) {
    // La gueule ouverte au ras du sol, il ramasse ce qui est devant lui. S’il attrape le joueur, il l’emporte.
    if (geste.pris !== undefined) return emporterProie(scene, boss, geste, delta, temps);
    const { bete } = boss.colosse;
    const { sens } = bete;
    const { joueur } = scene;
    const { avant, apres, demi, museau, elan, fige } = PROIE;
    const t = geste.temps;
    const annonce = PROIE.suit * geste.rythme + fige;
    geste.but ??= { x: joueur.x, y: joueur.y + 34 };
    const { but } = geste;
    const dedans = Math.abs(joueur.y + 34 - but.y) < demi;
    if (t < annonce) {
      if (t < annonce - fige) {
        const suivi = 1 - Math.exp(-delta / 110);
        but.x += (joueur.x - but.x) * suivi;
        but.y += (joueur.y + 34 - but.y) * suivi;
      }
      annoncerBouchee(boss, but, sens, t / annonce);
      surveillerZone(scene, boss, geste, dedans);
      const reste = annonce - t;
      if (reste < 560) armerBete(bete, "happe", 560 - reste);
      else if (deplacerBete(scene, boss, but.x - sens * (avant + museau), but.y + 10, reste - 560, delta)) patienterBete(boss);
      if (passeInstant(t, delta, annonce - 500)) gronderBete(scene, boss, "predateurGrogne", 0.55);
      return false;
    }
    if (passeInstant(t, delta, annonce)) {
      scene.sonCombat?.("predateurBond", 0.7);
      scene.cameras.main.shake(elan, 0.009);
    }
    const suite = t - annonce - elan;
    if (suite < 0) {
      bondirBete(bete, geste, but.x + sens * (apres - museau), but.y + 10, 1 + suite / elan);
      repeterBete(bete, "happe", t, "attend");
      semerGrains(boss, bete.x + sens * museau, but.y, 3, { couleurs: PREDATEUR_TERRES, force: 300, gravite: 460, etendue: 50, duree: 560, taille: 12 });
      const passe = (bete.x + sens * museau - joueur.x) * sens;
      const touche = dedans && passe > 0 && passe < 260 && blesserParPredateur(scene, boss, PREDATEUR_DEGATS.proie, joueur.x, joueur.y - 40, temps);
      // En coop, il mord sans emporter : l’autre joueur doit pouvoir continuer à se battre.
      if (touche && !scene.autre) geste.pris = t;
      return false;
    }
    if (passeInstant(t, delta, annonce + elan)) {
      bete.marche = false;
      scene.sonCombat?.("predateurClaque", 0.8);
      soulevement(boss, but.x + sens * apres, but.y, 0.8);
      if (!dedans) jugerEsquive(scene, boss, geste);
    }
    jouerBete(bete, "morsure", suite, "choc", "fin");
    return suite > 520;
  },
  aspirer(scene, boss, geste, delta, temps) {
    // Il aspire tout l’air du nid et tire le joueur vers ses crocs. Ses mâchoires se referment, puis il recrache des pierres.
    const { bete } = boss.colosse;
    const { sens } = bete;
    const { arene } = boss;
    const { joueur } = scene;
    const { place, duree, gueule, rx, ry, salves } = ASPIRATION;
    const t = geste.temps;
    geste.ligne ??= Math.max(arene.y - 180, Math.min(arene.y + 180, joueur.y + 34));
    if (t < place) {
      const elan = dureeBete("aspire", "arme");
      if (place - t < elan) jouerBete(bete, "aspire", elan - place + t, "arme");
      else if (deplacerBete(scene, boss, arene.x - sens * (gueule + 300), geste.ligne, place - elan - t, delta)) patienterBete(boss);
      return false;
    }
    const x = bete.x + sens * gueule;
    const y = bete.y - 10;
    if (geste.ferme === undefined) {
      const souffle = t - place;
      bete.marche = false;
      if (Math.floor(souffle / 700) !== Math.floor((souffle - delta) / 700)) scene.sonCombat?.("predateurSouffle", 0.5);
      repeterBete(bete, "aspire", souffle, "inspire");
      annoncerEcrasement(boss, x, y, rx, ry, Math.min(1, souffle / duree));
      tirerVersGueule(scene, boss, x, y, souffle, delta);
      surveillerZone(scene, boss, geste, dansEllipse(joueur, x, y, rx, ry));
      // Une proie déjà entre ses crocs est mordue tout de suite.
      if (souffle >= duree || (souffle > 400 && dansEllipse(joueur, x, y, rx / 2, ry / 2))) geste.ferme = t;
      return false;
    }
    const age = t - geste.ferme;
    if (passeInstant(age, delta, 44)) {
      scene.sonCombat?.("predateurMachoire", 0.7);
      soulevement(boss, x, y, 1.2);
      if (dansEllipse(joueur, x, y, rx, ry)) blesserParPredateur(scene, boss, PREDATEUR_DEGATS.morsure, x, y - 60, temps);
      else jugerEsquive(scene, boss, geste);
    }
    const fermee = dureeBete("aspire", "ferme");
    const gonfle = dureeBete("aspire", "gonfle");
    const tour = gonfle + dureeBete("aspire", "crache");
    if (age < fermee) {
      jouerBete(bete, "aspire", age, "ferme");
      return false;
    }
    const rang = Math.floor((age - fermee) / tour);
    for (let i = 0; i < salves; i++) if (passeInstant(age, delta, fermee + i * tour + gonfle)) cracherPierres(scene, boss, i);
    if (rang < salves) {
      jouerBete(bete, "aspire", (age - fermee) % tour, "gonfle", "crache");
      return false;
    }
    return jouerBete(bete, "aspire", age - fermee - salves * tour, "fin");
  },
  epier(scene, boss, geste, delta) {
    // La lumière s’éteint. Les buissons bougent ici, puis là. Un silence, et il jaillit du dernier endroit : rien d’autre ne prévient.
    const { arene, colosse } = boss;
    colosse.noir = true;
    if (!geste.bruits) {
      geste.bruits = bruitsDansLeNoir();
      scene.sonCombat?.("predateurCoeur");
    }
    const t = geste.temps;
    const bruit = geste.bruits.find(({ debut, silence }) => t < debut + NOIR.bruit + silence);
    if (!bruit) {
      // Les feuilles ne mentent jamais : la charge part du dernier buisson qui a bougé.
      const { sens, y } = geste.bruits[geste.bruits.length - 1];
      Object.assign(colosse.suite[1], { sens, ligne: y });
      return true;
    }
    if (t < bruit.debut || t > bruit.debut + NOIR.bruit) return false;
    if (bruit.y === undefined) {
      const hauteur = bruit.vise ? scene.joueur.y + 34 - arene.y : 300 * (2 * Math.random() - 1);
      bruit.y = arene.y + Math.max(NOIR.haut, Math.min(NOIR.bas, hauteur));
      scene.sonCombat?.(bruit.sens > 0 ? "predateurFeuillesGauche" : "predateurFeuillesDroite", 0.8);
    }
    const angle = angleDesFeuilles(arene, bruit.sens, bruit.y);
    agiterFeuillage(boss, angle, 0.7, 0.35);
    const place = placerSurNid(arene, angle, 1.02);
    if (Math.random() < delta / 70) arracherFeuilles(boss, place.x, place.y, 2, 120);
    return false;
  },
  abattre(scene, boss, geste, delta, temps) {
    // Il se dresse au-dessus du nid, son ombre couvre la moitié du sol, puis il s’abat de tout son poids. Il reste sonné.
    const { arene } = boss;
    const { bete } = boss.colosse;
    const { joueur } = scene;
    const { place, suit, devant, rx, ry, sol } = ABATTU;
    const t = geste.temps;
    const monte = dureeBete("dresse", "monte");
    const debout = place + monte + suit * geste.rythme;
    const choc = debout + dureeBete("dresse", "tombe");
    geste.sens ??= bete.sens;
    const vise = Math.max(arene.y - 160, Math.min(arene.y + 160, joueur.y + 34));
    geste.ligne ??= vise;
    if (t < choc) {
      if (t < place) {
        geste.ligne += (vise - geste.ligne) * (1 - Math.exp(-delta / 110));
        if (deplacerBete(scene, boss, arene.x - geste.sens * devant, geste.ligne, place - t, delta)) patienterBete(boss);
      } else if (t < place + monte) jouerBete(bete, "dresse", t - place, "monte");
      else if (t < debout) repeterBete(bete, "dresse", t - place - monte, "tient");
      else jouerBete(bete, "dresse", t - debout, "tombe");
      if (passeInstant(t, delta, place + monte - 200)) crierBete(scene, boss, 500);
      if (t > place + monte) baverBete(boss, delta);
      annoncerEcrasement(boss, arene.x, geste.ligne, rx, ry, t / choc);
      surveillerZone(scene, boss, geste, dansEllipse(joueur, arene.x, geste.ligne, rx, ry));
      return false;
    }
    if (passeInstant(t, delta, choc)) ecraserDeToutSonLong(scene, boss, geste, temps);
    if (geste.dash) avancerOndeDuCorps(scene, boss, geste, t - choc - ABATTU.onde, temps);
    if (t < choc + sol) {
      jouerBete(bete, "chute", t - choc, "choc");
      return false;
    }
    // Ensuite, c’est la même ouverture que lorsqu’il trébuche pendant une charge : 640 est la durée de cette chute.
    return tomberBete(scene, boss, geste, t - choc - sol + 640, BETE.museau - devant, delta);
  },
  devorer(scene, boss, geste, delta, temps) {
    // La gueule au ras du sol, il traverse le nid en mordant la terre, une bouchée après l’autre. Chaque empreinte a la taille de sa mâchoire.
    const { bete } = boss.colosse;
    const { sens } = bete;
    const { joueur } = scene;
    const { place, annonce, ecart, coups, elan, rx, ry } = DEVORE;
    const t = geste.temps;
    const choc = (i) => place + annonce + i * ecart;
    geste.coups ??= [];
    // Il choisit chaque bouchée bien avant de mordre : la zone ne bouge plus ensuite.
    if (geste.coups.length < coups && t >= choc(geste.coups.length) - annonce) geste.coups.push({ but: viserBouchee(boss, joueur, geste.coups, sens) });
    geste.coups.forEach((coup, i) => {
      if (t >= choc(i)) return;
      annoncerMachoire(boss, coup.but, sens, 1 - (choc(i) - t) / annonce);
      surveillerZone(scene, boss, coup, dansEllipse(joueur, coup.but.x, coup.but.y, rx, ry));
    });
    for (let i = 0; i < geste.coups.length; i++) if (passeInstant(t, delta, choc(i))) refermerMachoire(scene, boss, geste.coups[i], DEVORE, PREDATEUR_DEGATS.devore, temps);
    const rang = Math.max(0, Math.min(coups, Math.ceil((t - choc(0)) / ecart)));
    const suivant = geste.coups[rang];
    const age = t - choc(rang - 1);
    if (!suivant) {
      if (rang < coups) patienterBete(boss);
      else jouerBete(bete, "morsure", age, "choc", "fin");
      return rang >= coups && age > dureeBete("morsure", "choc", "fin");
    }
    const but = placeDeMorsure(suivant.but, sens);
    const reste = choc(rang) - t;
    if (reste < elan) {
      // Un bond par bouchée : il part de l’endroit où la précédente s’est refermée.
      bondirBete(bete, suivant, but.x, but.y, 1 - reste / elan);
      jouerBete(bete, "morsure", elan - reste, "bond");
    } else if (rang) jouerBete(bete, "morsure", age, "choc");
    else if (reste < 610) armerBete(bete, "morsure", 610 - reste);
    else if (deplacerBete(scene, boss, but.x - 90 * sens, but.y, reste - 610, delta)) patienterBete(boss);
    return false;
  },
  poursuivre(scene, boss, geste, delta, temps) {
    // Presque mort, il court après le joueur et mord, encore et encore. Rien n’est dessiné au sol : il faut regarder sa tête.
    if (geste.plantee !== undefined) return resterBete(scene, boss, geste, geste.temps - geste.plantee, delta);
    const { bete } = boss.colosse;
    const { joueur } = scene;
    const { pauses, vise, elan, loin, dessous, demiTour, tours, reprise } = POURSUITE;
    const coup = geste.coup ??= { rang: 0, debut: 0 };
    const t = geste.temps - coup.debut;
    boss.voileCouleur = 0x1c0306;
    boss.voileOpacite = Math.max(boss.voileOpacite, 0.4);
    if (coup.pause === undefined) {
      // Si le joueur s’est glissé sous lui, et à trois autres moments, il le dépasse en courant puis se retourne.
      coup.depasse = tours.includes(coup.rang) || (joueur.x - bete.x) * bete.sens < dessous;
      coup.pause = Math.max(pauses[coup.rang], coup.depasse ? demiTour : 0);
    }
    if (t < coup.pause) {
      const x = joueur.x + (coup.depasse ? 1 : -1) * bete.sens * loin;
      if (coup.rang && t < reprise) jouerBete(bete, "morsure", t, "choc");
      else if (deplacerBete(scene, boss, x, joueur.y - BETE.gueule.y - 6, coup.pause - t, delta)) patienterBete(boss);
      return false;
    }
    if (!coup.but) {
      // Il s’arrête et ouvre la gueule : sa morsure est décidée. Une fois sur deux, il vise là où le joueur court.
      if (coup.depasse) bete.sens = -bete.sens;
      bete.marche = false;
      const but = Math.random() < 0.5 ? devancerJoueur(scene, boss) : { x: joueur.x, y: joueur.y + 34 };
      coup.but = garderDansNid(boss.arene, but.x, but.y, 60);
      scene.sonCombat?.("predateurGrogne", 1.1);
    }
    const reste = coup.pause + vise - t;
    if (reste > 0) {
      const place = placeDeMorsure(coup.but, bete.sens);
      surveillerZone(scene, boss, coup, dansEllipse(joueur, coup.but.x, coup.but.y, POURSUITE.rx, POURSUITE.ry));
      if (reste < elan) {
        bondirBete(bete, coup, place.x, place.y, 1 - reste / elan);
        jouerBete(bete, "morsure", elan - reste, "bond");
      } else armerBete(bete, "morsure", vise - reste);
      return false;
    }
    refermerMachoire(scene, boss, coup, POURSUITE, PREDATEUR_DEGATS.poursuite, temps);
    if (coup.rang < pauses.length - 1) geste.coup = { rang: coup.rang + 1, debut: geste.temps };
    else Object.assign(geste, { plantee: geste.temps, but: coup.but });
    return false;
  },
});

function annoncerBouchee(boss, but, sens, p) {
  // Montre la bande que sa gueule va ramasser. Deux rangées de dents la bordent.
  const { dessin } = boss;
  const { avant, apres, demi } = PROIE;
  const gauche = but.x - (sens > 0 ? avant : apres);
  const large = avant + apres;
  dessin.fillStyle(0xc81e28, 0.12 + 0.2 * p).fillRect(gauche, but.y - demi, large, 2 * demi);
  dessin.fillStyle(0xff5a4a, 0.5 + 0.5 * p).fillRect(gauche, but.y - demi, large, 5).fillRect(gauche, but.y + demi - 5, large, 5);
  dessin.fillStyle(0xffa07a, 0.25 + 0.6 * p);
  const dent = 12 + 58 * p;
  for (let x = gauche; x < gauche + large - 20; x += 58) for (let k = 0; k < 4; k++) {
    // Chaque dent est un petit escalier de pixels, plus fin vers la pointe.
    const haut = dent / 4;
    dessin.fillRect(x + 6 * k, but.y - demi + k * haut, 46 - 12 * k, haut + 1).fillRect(x + 6 * k, but.y + demi - (k + 1) * haut, 46 - 12 * k, haut + 1);
  }
}

function emporterProie(scene, boss, geste, delta, temps) {
  // Il soulève le joueur, le secoue, puis le jette en l’air.
  const { bete, tete } = boss.colosse;
  const { joueur } = scene;
  const k = geste.temps - geste.pris;
  const tenue = dureeBete("happe", "prise", "secoue", "lance");
  if (joueur.pv <= 0) {
    relacherProie(boss);
    return true;
  }
  // Une liste vide suffit : dans sa gueule, le joueur n’attaque plus, mais il ne perd aucune arme.
  // Dès qu’il retombe au sol, il attaque de nouveau.
  if (!geste.pose) boss.desarme ??= [];
  if (k >= tenue) return attendreProie(scene, boss, geste, k - tenue, delta, temps);
  jouerBete(bete, "happe", k, "prise", "secoue", "lance");
  // Le dash ne sert à rien entre ses crocs : la touche ne le dépense pas.
  geste.dash ??= scene.prochainDash;
  scene.dashRestant = 0;
  scene.prochainDash = Math.max(geste.dash, temps + 60);
  const place = garderDansNid(boss.arene, tete.x + 150 * bete.sens, bete.y - 6, 60);
  joueur.x = place.x;
  joueur.y = place.y - 34;
  geste.hauteur = joueur.y - tete.y - 80;
  const secousse = Math.floor(k / 92);
  boss.marionnette = { image: MALMENE.cambre + secousse % 2, rotation: secousse % 2 ? 0.45 : -0.45, hauteur: geste.hauteur };
  if (k < 250 || Math.floor((k - delta) / 184) === Math.floor(k / 184)) return false;
  scene.sonCombat?.("predateurChair", 1.1);
  scene.cameras.main.shake(110, 0.01);
  semerGrains(boss, joueur.x, joueur.y - geste.hauteur, 9, { couleurs: PREDATEUR_SANG, force: 340, gravite: 700, duree: 620, taille: 9 });
  return false;
}

function hauteurProie(depart, p) {
  // Donne la hauteur du joueur pendant son vol. p va de 0, quand il est lancé, à 1, quand il touche le sol.
  return depart * (1 - p) + 4 * PROIE.haut * p * (1 - p);
}

function attendreProie(scene, boss, geste, v, delta, temps) {
  // Le joueur retombe et choisit où, avec ses touches de marche. La bête l’attend dessous, la gueule ouverte vers le ciel.
  const { bete } = boss.colosse;
  const { joueur } = scene;
  const { sens } = bete;
  const { vol, gueule, rx, ry, pas, garde, crache } = PROIE;
  if (!geste.zone) {
    geste.zone = { x: bete.x + sens * gueule.x, y: bete.y };
    scene.prochainDash = geste.dash;
    scene.sonCombat?.("predateurBond", 0.8);
  }
  const { zone } = geste;
  const p = v / vol;
  const hauteur = Math.max(0, hauteurProie(geste.hauteur, p));
  if (geste.juge === undefined) {
    for (const debut of pas) avancerSousProie(scene, boss, geste, v, debut, delta);
    Object.assign(bete, { x: zone.x - sens * gueule.x, y: zone.y });
    repeterBete(bete, "happe", v, "guette");
    annoncerEcrasement(boss, zone.x, zone.y, rx, ry, Math.min(1, v / (0.82 * vol)));
    if (p > 0.5 && hauteur <= gueule.y) {
      geste.juge = v;
      scene.sonCombat?.("predateurClaque", 0.7);
      geste.croque = dansEllipse(joueur, zone.x, zone.y, rx, ry) && blesserParPredateur(scene, boss, PREDATEUR_DEGATS.croque, zone.x, joueur.y - 40, temps);
    }
  }
  const age = v - (geste.juge ?? v);
  const finie = geste.juge !== undefined && jouerBete(bete, "happe", age, "avale", "fin");
  if (geste.pose) return finie;
  // L’ombre du joueur montre où il va retomber.
  boss.ombre.fillStyle(0x030506, 0.6);
  remplirOvale(boss.ombre, joueur.x, joueur.y + 38, 84, 34);
  boss.dessin.lineStyle(4, 0x9ff4ff, 0.8);
  tracerOvale(boss.dessin, joueur.x, joueur.y + 38, 100, 44);
  if (!geste.croque) {
    boss.marionnette = { image: MALMENE.cambre + Math.floor(v / 80) % 2, rotation: Math.PI / 4 * Math.floor(v / 110), hauteur };
    if (p < 1) return false;
  } else {
    // Il l’a rattrapé : il le garde entre ses crocs, puis le recrache devant lui.
    const q = part(age, garde, garde + crache);
    const place = garderDansNid(boss.arene, zone.x + sens * 220 * q, zone.y, 60);
    joueur.x = place.x;
    joueur.y = place.y - 34;
    boss.marionnette = { image: q ? MALMENE.cambre : MALMENE.plie, rotation: -Math.PI / 4 * Math.floor(6 * q), hauteur: gueule.y * (1 - q * q) };
    if (q < 1) return false;
  }
  relacherProie(boss);
  geste.pose = true;
  scene.sonCombat?.("predateurPas");
  soulevement(boss, joueur.x, joueur.y + 34, 0.4);
  return false;
}

function avancerSousProie(scene, boss, geste, v, debut, delta) {
  // Fait un pas rapide pour rester sous le joueur. Entre deux pas, il ne bouge plus.
  const { zone } = geste;
  const { joueur } = scene;
  const { foulee, saut } = PROIE;
  if (passeInstant(v, delta, debut)) {
    const dx = joueur.x - zone.x;
    const dy = joueur.y + 34 - zone.y;
    const pas = Math.min(1, saut / Math.max(1, Math.hypot(dx, dy)));
    geste.pas = { depart: { ...zone }, but: garderDansNid(boss.arene, zone.x + dx * pas, zone.y + dy * pas, 60) };
    scene.sonCombat?.("predateurPasLourd", 0.8);
    scene.cameras.main.shake(120, 0.006);
  }
  if (v < debut || v - delta > debut + foulee) return;
  const p = adoucir(part(v, debut, debut + foulee));
  const { depart, but } = geste.pas;
  zone.x = depart.x + (but.x - depart.x) * p;
  zone.y = depart.y + (but.y - depart.y) * p;
}

function relacherProie(boss) {
  // Le joueur retrouve ses mouvements et ses armes.
  boss.marionnette = null;
  boss.desarme = null;
}

function tirerVersGueule(scene, boss, x, y, souffle, delta) {
  // Tire les joueurs et les rochers vers sa gueule. En marchant à l’opposé, on s’éloigne quand même.
  const { loin, pres, portee } = ASPIRATION;
  for (const membre of membresPredateur(scene)) {
    const dx = x - membre.x;
    const dy = y - 34 - membre.y;
    const distance = Math.max(1, Math.hypot(dx, dy));
    const force = pres - (pres - loin) * Math.min(1, distance / portee);
    const pas = Math.min(distance, force * delta / 1000);
    membre.x += dx / distance * pas;
    membre.y += dy / distance * pas;
  }
  for (const rocher of [...boss.colosse.rochers]) {
    const distance = Math.hypot(x - rocher.x, y - rocher.y);
    if (distance < 90) briserRocher(scene, boss, rocher);
    else {
      rocher.x += (x - rocher.x) / distance * 0.32 * delta;
      rocher.y += (y - rocher.y) / distance * 0.32 * delta;
      rocher.image.setPosition(rocher.x, rocher.y + 14);
    }
  }
  dessinerAspiration(boss, x, y, souffle);
}

function dessinerAspiration(boss, x, y, souffle) {
  // Des traits d’air et des feuilles filent vers sa gueule, de plus en plus vite.
  const { sens } = boss.colosse.bete;
  const cap = (i) => (sens > 0 ? 0 : Math.PI) + 1.25 * Math.sin(i * 2.4);
  for (let i = 0; i < 22; i++) {
    const p = (souffle / 640 + i * 0.37) % 1;
    const rayon = 80 + 1050 * (1 - p) ** 1.5;
    const angle = cap(i + Math.floor(souffle / 640 + i * 0.37));
    const point = (r) => ({ x: x + Math.cos(angle) * r, y: y - 70 + Math.sin(angle) * r * 0.62 });
    boss.bras.lineStyle(6, 0xd8ece4, 0.1 + 0.4 * p);
    boss.bras.strokePoints(enMarches([point(rayon), point(rayon + 60 + 150 * p)], PIXEL_SOL, false));
  }
  const angle = cap(30 * Math.random());
  const loin = 500 + 500 * Math.random();
  semerGrains(boss, x + Math.cos(angle) * loin, y + Math.sin(angle) * loin * 0.6, 1, { couleurs: [...PREDATEUR_FEUILLES, ...PREDATEUR_TERRES], force: 1500, angle: angle + Math.PI, ouverture: 0.15, duree: 520, taille: 11 });
}

function cracherPierres(scene, boss, rang) {
  // Recrache une volée de pierres : une sur le joueur, les autres en couronne. Entre deux pierres, il y a la place de passer.
  const { bete, tete, chutes } = boss.colosse;
  const { joueur } = scene;
  const { autour, rayon } = ASPIRATION;
  scene.sonCombat?.("predateurJaillit", 0.8);
  scene.sonCombat?.("predateurRoche", 1.2);
  scene.cameras.main.shake(260, 0.012);
  const gueule = { x: tete.x + bete.sens * 170, y: tete.y + 70 };
  semerGrains(boss, gueule.x, gueule.y, 26, { couleurs: PREDATEUR_TERRES, force: 520, angle: bete.sens > 0 ? 0.3 : Math.PI - 0.3, ouverture: 0.9, gravite: 500, duree: 700, taille: 13 });
  const places = [{ x: joueur.x, y: joueur.y + 34 }];
  for (let i = 0; i < autour; i++) {
    // La couronne tourne à chaque volée.
    const angle = 2 * Math.PI * (i + rang / 2) / autour;
    places.push({ x: joueur.x + rayon * Math.cos(angle), y: joueur.y + 34 + 0.75 * rayon * Math.sin(angle) });
  }
  places.forEach(({ x, y }, i) => {
    if (ecartNid(boss.arene, x, y) > 1) return;
    const image = scene.add.image(gueule.x, gueule.y, "predateur-debris", i % 8).setScale(5).setDepth(4.4);
    chutes.push({ image, x, y, temps: 0, depart: gueule });
  });
}

function bruitsDansLeNoir() {
  // Tire au hasard les buissons qui bougent : un ou deux, puis celui d’où il charge. Le dernier silence n’a jamais la même durée.
  const nombre = Math.random() < 0.5 ? 2 : 3;
  let debut = NOIR.trou;
  return Array.from({ length: nombre }, (vide, i) => {
    const vise = i === nombre - 1;
    const silence = vise ? 300 + 600 * Math.random() : 150 + 350 * Math.random();
    const bruit = { debut, silence, vise, sens: Math.random() < 0.5 ? 1 : -1 };
    debut += NOIR.bruit + silence;
    return bruit;
  });
}

function angleDesFeuilles(arene, sens, y) {
  // Donne l’angle des plantes à cette hauteur, du côté d’où il vient. sens : direction de sa course.
  const angle = Math.asin(Math.max(-1, Math.min(1, (y - arene.y) / NID.y)));
  return sens > 0 ? Math.PI - angle : angle;
}

function ecraserDeToutSonLong(scene, boss, geste, temps) {
  // Tout son poids tombe d’un coup : la terre se soulève d’un bout à l’autre de son corps.
  const { arene } = boss;
  const { rx, ry, onde } = ABATTU;
  const y = geste.ligne;
  boss.colosse.bete.marche = false;
  boss.gel = 90;
  scene.sonCombat?.("predateurChute");
  scene.sonCombat?.("predateurPasLourd", 0.6);
  soulevement(boss, arene.x, y, 2.4);
  for (const ecart of [-460, -150, 160, 440]) {
    marquerNid(boss, "cratere", arene.x + ecart, y, 1.6);
    casserNid(scene, boss, arene.x + ecart, y, 230, 190);
    semerGrains(boss, arene.x + ecart, y, 26, { couleurs: PREDATEUR_TERRES, force: 620, gravite: 900, angle: -Math.PI / 2, ouverture: 2.4, etendue: 110, duree: 900, taille: 15 });
  }
  for (const rocher of [...boss.colosse.rochers]) if (dansEllipse({ x: rocher.x, y: rocher.y - 34 }, arene.x, y, rx, ry)) briserRocher(scene, boss, rocher);
  if (dansEllipse(scene.joueur, arene.x, y, rx, ry)) blesserParPredateur(scene, boss, PREDATEUR_DEGATS.pied, scene.joueur.x, y - 60, temps);
  else jugerEsquive(scene, boss, geste);
  // L’onde se traverse au dash. Si le joueur vient de le dépenser, il n’y en a pas.
  exigerDash(scene, boss, geste, onde, temps);
}

function avancerOndeDuCorps(scene, boss, geste, age, temps) {
  // Une vague de terre s’éloigne de son corps dans toutes les directions. Avant de partir, elle bat sur place.
  const { rx, ry, vitesse, fin, bord } = ABATTU;
  const taille = 1 + vitesse * Math.max(0, age);
  if (taille > fin) return;
  const { arene, dessin } = boss;
  const { joueur } = scene;
  const force = age < 0 ? 0.5 + 0.5 * Math.abs(Math.sin(age / 60)) : 1 - 0.6 * (taille - 1) / (fin - 1);
  for (const [epaisseur, couleur, opacite] of [[34, 0x4e3927, 0.8], [18, COUP_DASH.couleur, 0.9], [7, 0xffffff, 0.9]]) {
    dessin.lineStyle(epaisseur, couleur, opacite * force);
    tracerOvale(dessin, arene.x, geste.ligne, 2 * rx * taille, 2 * ry * taille);
  }
  if (age < 0) return;
  for (let i = 0; i < 5; i++) {
    const angle = 2 * Math.PI * Math.random();
    const place = { x: arene.x + Math.cos(angle) * rx * taille, y: geste.ligne + Math.sin(angle) * ry * taille };
    if (ecartNid(arene, place.x, place.y) < 1) semerGrains(boss, place.x, place.y, 2, { couleurs: PREDATEUR_TERRES, force: 200, gravite: 600, angle: -Math.PI / 2, ouverture: 1, duree: 460, taille: 12 });
  }
  const ecart = (Math.hypot((joueur.x - arene.x) / rx, (joueur.y + 34 - geste.ligne) / ry) - taille) * ry;
  if (!geste.vague && Math.abs(ecart) < bord && !joueur.enDash) geste.vague = blesserParPredateur(scene, boss, PREDATEUR_DEGATS.onde, joueur.x, geste.ligne, temps);
}

function viserBouchee(boss, joueur, coups, sens) {
  // Place la prochaine bouchée : toujours plus loin devant lui, à la hauteur du joueur. Son cou limite l’écart avec la précédente.
  const { arene } = boss;
  const { premier, pas, cou } = DEVORE;
  const place = sens * (premier + pas * coups.length);
  const bord = NID.y * Math.sqrt(1 - (place / NID.x) ** 2) - 60;
  const avant = coups[coups.length - 1]?.but.y;
  let y = Math.max(arene.y - bord, Math.min(arene.y + bord, joueur.y + 34));
  if (avant !== undefined) y = Math.max(avant - cou, Math.min(avant + cou, y));
  return { x: arene.x + place, y };
}

function placeDeMorsure(but, sens) {
  // Donne la place de ses pieds pour que ses crocs tombent sur ce point.
  return { x: but.x - sens * BETE.gueule.x, y: but.y - BETE.gueule.y - 40 };
}

function annoncerMachoire(boss, but, sens, p) {
  // Montre au sol l’empreinte de sa mâchoire : ses crocs, à leur vraie taille, se resserrent autour de la zone.
  const { dessin } = boss;
  const { rx, ry, crocs, croc } = DEVORE;
  annoncerEcrasement(boss, but.x, but.y, rx, ry, p);
  dessin.fillStyle(0xffd8b0, 0.35 + 0.6 * p);
  for (let i = 0; i < crocs; i++) {
    // Les crocs font le tour, sauf du côté de sa gorge.
    const angle = (i / (crocs - 1) - 0.5) * 1.5 * Math.PI;
    const x = but.x + sens * Math.cos(angle) * rx;
    const y = but.y + Math.sin(angle) * ry;
    const vers = Math.atan2(but.y - y, but.x - x);
    const long = croc * (0.35 + 0.65 * p);
    const cote = { x: -Math.sin(vers) * 15, y: Math.cos(vers) * 15 };
    dessin.fillPoints(enMarches([{ x: x + cote.x, y: y + cote.y }, { x: x + Math.cos(vers) * long, y: y + Math.sin(vers) * long }, { x: x - cote.x, y: y - cote.y }], PIXEL_SOL), true);
  }
}

function refermerMachoire(scene, boss, coup, { rx, ry }, degats, temps) {
  // Ses crocs se plantent, arrachent la terre et laissent leur empreinte.
  const { bete } = boss.colosse;
  const { but } = coup;
  Object.assign(bete, placeDeMorsure(but, bete.sens), { marche: false });
  boss.gel = 40;
  mordreRocher(scene, boss, coup);
  marquerNid(boss, "cratere", but.x, but.y, 1.3);
  casserNid(scene, boss, but.x, but.y, 160, 100);
  scene.sonCombat?.("predateurMachoire", 0.75);
  scene.sonCombat?.("predateurPasLourd");
  soulevement(boss, but.x, but.y, 0.9);
  if (dansEllipse(scene.joueur, but.x, but.y, rx, ry)) blesserParPredateur(scene, boss, degats, but.x, but.y - 80, temps);
  else jugerEsquive(scene, boss, coup);
}
