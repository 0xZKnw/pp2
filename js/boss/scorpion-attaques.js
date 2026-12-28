// Les attaques de la queue de Serkhât. Chacune reçoit (scene, boss, attaque, delta, temps) à chaque image et avance par étapes.
// Toutes racontent la même histoire : la trace arrive, la queue sort de terre, elle vise une zone rouge, elle frappe, puis elle rentre par son trou.
// Première phase : un coup à la fois. Seconde phase : la queue sort en entier et frappe plusieurs fois avant de rentrer.
const SCORPION_CYCLES = [
  ["pique", "traversee", "percees", "tourbillon", "claque", "fauche"],
  ["spirale", "fronde", "traversee", "dos", "tourbillon", "nid", "percees", "claque"],
];
const SCORPION_ATTAQUES = {
  cisaille: avancerCisaille, marteau: avancerMarteau, plonge: avancerPlongeon,
  pique: avancerPique, percees: avancerPercees, claque: avancerClaque, fauche: avancerFauche, nid: avancerNid,
  dos: avancerDos, fronde: avancerFronde, traversee: avancerTraversee, spirale: avancerSpirale, tourbillon: avancerTourbillon, ruade: avancerRuade,
};
// Les pinces relaient la queue : pour chaque phase, les coups de queue après lesquels elles partent. Leur élan commence quand la queue vient de frapper.
const SCORPION_RELAIS = {
  pique: [[0, 2], [0, 1, 2, 3]], percees: [[1], [0, 2, 4]], claque: [[0, 1], [0, 1, 2]], fauche: [[0], [0, 1]], nid: [[], [1, 3]], traversee: [[0], [0, 2]], spirale: [[], [0, 2]], tourbillon: [[0], [0, 1]],
};
const SCORPION_RELAIS_ATTENTE = { pique: 150, percees: 100, claque: 420, fauche: 620, nid: 0, traversee: 200, spirale: 300, tourbillon: 0 }; // Le temps de voir le coup de queue avant l’élan des pinces.

const COUP_PIQUE = { coups: [3, 4], portee: 444, rayon: 92, vitesse: 1500, rythme: [0.82, 0.72] };
const COUP_PERCEES = { coups: [3, 5], rayon: 96, vitesse: 1500, rythme: [1.35, 1.2] };
const COUP_CLAQUE = { coups: [2, 3], recul: 560, debut: 90, fin: 930, demi: 62, vitesse: 1600, rythme: [0.85, 0.75], onde: 330 };
const COUP_FAUCHE = { coups: [1, 2], haut: 235, cote: 120, rayon: 770, vitesse: 1600, rythme: [0.95, 0.9] };
// La queue traverse tout l’écran et n’en finit pas de passer. « couloir » sépare l’aller du retour, en seconde phase.
const COUP_TRAVERSEE = { long: 2360, devant: 430, demi: 78, annonce: 3.2, coups: [2, 2], rythme: 1.8, couloir: 460, recharge: 850 };
// Trois tours de queue autour du joueur. Le centre et les anneaux frappent chacun leur tour. « creux » remonte les zones jusqu’au vide qu’on voit entre les anneaux, car la queue a de l’épaisseur.
const COUP_SPIRALE = { trou: { x: -480, y: -6 }, coups: ["centre", "anneaux", "centre"], centre: 300, bord: 1040, creux: 100, arme: 2.7, leve: 4, pause: 200, vitesse: 1900 };
// Le sable aspire le joueur vers le fond, puis le dard en jaillit.
const COUP_TOURBILLON = { tourne: [3600, 4400], aspire: [125, 150], devie: 45, portee: 760, fond: 125, final: 1000, rayon: 330, relais: [700, 2300], onde: 760 };
// Contre qui reste collé à lui : il se cabre et s’écrase de tout son poids.
const COUP_RUADE = { patience: 650, repos: 2300, arme: 950, fin: 1500, recul: 130, large: 780, haut: 270, onde: 420 };
// Retourné : « coups » est la suite des gestes, « croupe » la distance entre son centre et la base de sa queue. La fauche épargne qui se colle à lui.
const COUP_DOS = {
  place: 1400, coups: ["claque", "fauche", "claque", "claque"], croupe: 972, angles: [-0.34, 0, 0.34], descend: 400, sous: 520, sort: 520, guette: [600, 230],
  arme: 1.45, debut: 180, bout: 1660, demi: 84, armeFauche: 2, interieur: 560, exterieur: 1660, ouverture: [-1.2, 1.25], onde: 420,
  // Les deux endroits où le dard punit un joueur collé : contre son flanc, puis au pied du tas d’anneaux.
  piques: [{ x: -140, y: 192 }, { x: -1364, y: 140 }], rayonPique: 380, armePique: 1.75, gestes: 7,
};
// Il attrape sa queue, tire dessus et la lâche. « trou » est la distance entre son centre et l’endroit où elle sort.
const COUP_FRONDE = { place: 1200, trou: 860, coups: 2, debut: 90, bout: 1160, demi: 80, onde: 640, claquement: { x: 780, rayon: 150 } };
const NID_QUEUE = { distance: 610, trou: { x: 428, y: 44 }, coups: 4, repos: 260, demi: 66, bout: 1130, rayonTour: 850, arme: 1.9, angles: [-0.8, -0.4, 0, 0.4, 0.8], vitesse: 1700 };

function viserJoueurScorpion(scene, avance) {
  // Donne la position des pieds du joueur dans « avance » secondes, s’il continue tout droit.
  const joueur = scene.joueur;
  const norme = Math.hypot(joueur.marcheX || 0, joueur.marcheY || 0) || 1;
  return { x: joueur.x + (joueur.marcheX || 0) / norme * 240 * avance, y: joueur.y + QUEUE_PIED_JOUEUR + (joueur.marcheY || 0) / norme * 240 * avance };
}

function occuperScorpion(scene, boss, delta) {
  // Pendant que la queue travaille, il reste au contact : il marche vers le joueur, sauf si ses pinces sont déjà en train de frapper.
  if (boss.renfort && !(boss.renfort.delai > 0)) return;
  marcherScorpion(scene, boss, delta);
  if (!boss.enMarche) camperScorpion(boss);
}

function relayerQueue(scene, boss, attaque) {
  // La queue vient de frapper : si ce coup est prévu, les pinces enchaînent pendant qu’elle se replace. De près elles mordent, de loin elles lancent des bosses de sable.
  const coups = SCORPION_RELAIS[attaque.type][boss.phase2 ? 1 : 0];
  if (boss.renfort || !coups.includes(attaque.compte)) return;
  const devant = (scene.joueur.x - boss.x) * boss.sens;
  if (devant < 0) return;
  const ecart = Math.abs(scene.joueur.y + QUEUE_PIED_JOUEUR - solScorpion(boss));
  const type = devant < SCORPION_CISAILLE.avant + SCORPION_CISAILLE.elan && ecart < SCORPION_CISAILLE.haut + 60 ? "cisaille" : "marteau";
  boss.renfort = { type, etape: "", temps: 0, compte: 0, neuve: true, delai: SCORPION_RELAIS_ATTENTE[attaque.type] };
}

function sortirQueue(scene, boss, attaque, nom, cible, trou, sens, options) {
  // Fait courir la trace jusqu’au trou, puis commence la planche. Renvoie vrai dès que la planche est en cours. attaque.delta est la durée de l’image de jeu.
  if (attaque.etape === "geste") return true;
  if (!attaque.etape) {
    Object.assign(attaque, { cible, trou, sens });
    etapeScorpion(attaque, "file");
  }
  if (!filerPointe(scene, boss, attaque.trou.x, attaque.trou.y, options.vitesse, attaque.delta)) return false;
  scene.sonCombat?.("scorpionFissure");
  commencerGeste(boss, nom, attaque.trou.x, attaque.trou.y, attaque.sens, options);
  attaque.frappe = false;
  attaque.blesse = false;
  attaque.sorti = false;
  etapeScorpion(attaque, "geste");
  return true;
}

function suivreGeste(scene, boss, attaque, delta) {
  // Tourne les pages et joue les bruits communs. Renvoie { geste, frappe, fini } : « frappe » est vrai une seule fois, à l’image du coup.
  const { geste } = boss.queue;
  const planche = SCORPION_PLANCHES[geste.nom];
  const fini = avancerGesteQueue(geste, delta);
  if (!attaque.sorti && geste.image >= 3) {
    attaque.sorti = true;
    scene.sonCombat?.("scorpionPercee", 0.92 + Math.random() * 0.14);
    scene.cameras.main.shake(130, 0.006);
    projeterMottes(scene, boss, geste.x, geste.y, 7, 250);
  }
  if (planche.pret && geste.avant < planche.pret && geste.image >= planche.pret) scene.sonCombat?.("scorpionTend", 1.05);
  const frappe = !attaque.frappe && geste.image >= planche.coup;
  if (frappe) attaque.frappe = true;
  return { geste, frappe, fini };
}

function avanceGeste(geste) {
  // Avancement de la menace, de 0 quand la planche commence à 1 quand le coup tombe.
  const { coup } = SCORPION_PLANCHES[geste.nom];
  const total = dureeGeste(geste.nom, 0, coup, geste.rythme);
  return Math.min(1, (dureeGeste(geste.nom, 0, geste.image, geste.rythme) + geste.temps) / total);
}

function finirCoupQueue(scene, boss, attaque, nombre, repos) {
  // Range la queue sous le sable. Passe au coup suivant ou termine l’attaque.
  Object.assign(boss.queue.pointe, { x: attaque.trou.x, y: attaque.trou.y });
  boss.queue.geste = null;
  attaque.compte++;
  if (attaque.compte >= nombre) finirAttaqueScorpion(scene, boss, repos);
  else etapeScorpion(attaque, "");
}

function blesserParGeste(scene, attaque, geste, degats, temps) {
  // Blesse une fois le joueur s’il touche la queue couchée.
  if (attaque.blesse) return;
  const point = toucheParGeste(geste, scene.joueur);
  if (point) attaque.blesse = blesserParScorpion(scene, degats, point.x, point.y - QUEUE_PIED_JOUEUR, temps);
}

function avancerPique(scene, boss, attaque, delta, temps) {
  // La queue se dresse à côté du joueur, se cabre, puis plante son dard dans la zone rouge. Elle y reste coincée un instant : c’est le moment de frapper.
  const p = COUP_PIQUE;
  const phase = boss.phase2 ? 1 : 0;
  attaque.delta = delta;
  occuperScorpion(scene, boss, delta);
  let cible;
  let sens;
  if (!attaque.etape) {
    // Elle sort de l’autre côté du joueur, loin de la carapace.
    cible = viserJoueurScorpion(scene, 0.45);
    sens = scene.joueur.x < boss.x ? 1 : -1;
  }
  if (!sortirQueue(scene, boss, attaque, "pique", cible, cible && { x: cible.x - sens * p.portee, y: cible.y }, sens, { vitesse: p.vitesse, rythme: p.rythme[phase] })) return;
  const { geste, frappe, fini } = suivreGeste(scene, boss, attaque, delta);
  const { x, y } = attaque.cible;
  if (!attaque.frappe) annoncerRond(scene, boss, x, y, avanceGeste(geste), p.rayon);
  if (frappe) {
    relayerQueue(scene, boss, attaque);
    scene.sonCombat?.("scorpionPique", 0.95 + Math.random() * 0.12);
    scene.cameras.main.shake(140, 0.01);
    projeterMottes(scene, boss, x, y, 6, 240);
    if (joueurDansZone(scene, x, y, p.rayon)) blesserParScorpion(scene, SCORPION_DEGATS.dard, x, y, temps);
  }
  if (fini) finirCoupQueue(scene, boss, attaque, p.coups[phase], 0);
}

function avancerPercees(scene, boss, attaque, delta, temps) {
  // La trace s’arrête sous le joueur, le sable gonfle, puis la queue monte tout droit. Elle reste dressée avant de redescendre.
  const p = COUP_PERCEES;
  const phase = boss.phase2 ? 1 : 0;
  attaque.delta = delta;
  occuperScorpion(scene, boss, delta);
  const cible = attaque.etape ? null : viserJoueurScorpion(scene, 0.35);
  if (!sortirQueue(scene, boss, attaque, "percee", cible, cible, scene.joueur.x < boss.x ? 1 : -1, { vitesse: p.vitesse, rythme: p.rythme[phase] })) return;
  const { geste, frappe, fini } = suivreGeste(scene, boss, attaque, delta);
  const { x, y } = attaque.cible;
  if (!attaque.frappe) annoncerRond(scene, boss, x, y, avanceGeste(geste), p.rayon, geste.image < 1);
  if (frappe) {
    relayerQueue(scene, boss, attaque);
    scene.cameras.main.shake(150, 0.01);
    if (joueurDansZone(scene, x, y, p.rayon)) blesserParScorpion(scene, SCORPION_DEGATS.dard, x, y, temps);
  }
  if (fini) finirCoupQueue(scene, boss, attaque, p.coups[phase], 0);
}

function avancerClaque(scene, boss, attaque, delta, temps) {
  // Toute la longueur se dresse, bascule en arrière et s’abat comme un tronc. Le choc chasse des bosses de sable de chaque côté.
  const c = COUP_CLAQUE;
  const phase = boss.phase2 ? 1 : 0;
  attaque.delta = delta;
  occuperScorpion(scene, boss, delta);
  let cible;
  let sens;
  if (!attaque.etape) {
    cible = viserJoueurScorpion(scene, 0.4);
    sens = scene.joueur.x < boss.x ? 1 : -1;
  }
  if (!sortirQueue(scene, boss, attaque, "claque", cible, cible && { x: cible.x - sens * c.recul, y: cible.y }, sens, { vitesse: c.vitesse, rythme: c.rythme[phase] })) return;
  const { geste, frappe, fini } = suivreGeste(scene, boss, attaque, delta);
  if (!attaque.frappe) annoncerBandeQueue(boss, geste.x, geste.y, geste.sens, 0, c.debut, c.fin, c.demi, avanceGeste(geste));
  if (frappe) {
    relayerQueue(scene, boss, attaque);
    scene.sonCombat?.("scorpionClaque");
    scene.cameras.main.shake(300, 0.018);
    // Les bosses partent en quinconce : il reste toujours un passage entre deux.
    for (const [part, cote] of [[0.18, -1], [0.38, 1], [0.58, -1], [0.78, 1], [0.95, -1]]) {
      const x = geste.x + geste.sens * (c.debut + (c.fin - c.debut) * part);
      boss.vagues.push({ x, y: geste.y, angle: cote * Math.PI / 2, distance: 60, semee: 100, portee: c.onde, touche: false });
    }
  }
  if (attaque.frappe && geste.image < SCORPION_PLANCHES.claque.coup + 2) blesserParGeste(scene, attaque, geste, SCORPION_DEGATS.claque, temps);
  if (fini) finirCoupQueue(scene, boss, attaque, c.coups[phase], 100);
}

function avancerFauche(scene, boss, attaque, delta, temps) {
  // La queue sort derrière le joueur, se couche d’un côté et fauche tout le devant de son trou d’un seul geste.
  const f = COUP_FAUCHE;
  const phase = boss.phase2 ? 1 : 0;
  attaque.delta = delta;
  occuperScorpion(scene, boss, delta);
  let cible;
  let sens;
  if (!attaque.etape) {
    cible = viserJoueurScorpion(scene, 0.3);
    sens = attaque.compte % 2 ? -1 : 1;
  }
  if (!sortirQueue(scene, boss, attaque, "fauche", cible, cible && { x: cible.x - sens * f.cote, y: cible.y - f.haut }, sens, { vitesse: f.vitesse, rythme: f.rythme[phase], sousLeJoueur: true })) return;
  const { geste, frappe, fini } = suivreGeste(scene, boss, attaque, delta);
  const planche = SCORPION_PLANCHES.fauche;
  if (!attaque.frappe) annoncerPart(boss, geste.x, geste.y, -0.12, Math.PI + 0.12, f.rayon, avanceGeste(geste));
  if (frappe) {
    relayerQueue(scene, boss, attaque);
    scene.sonCombat?.("scorpionFouet", 0.75);
    scene.cameras.main.shake(320, 0.01);
  }
  if (attaque.frappe && geste.image <= planche.fin) balayerJoueur(scene, attaque, geste, f.rayon, temps, 0);
  if (fini) finirCoupQueue(scene, boss, attaque, f.coups[phase], 100);
}

function balayerJoueur(scene, attaque, geste, rayon, temps, depuis) {
  // Blesse le joueur quand la queue passe sur lui, même entre deux images.
  if (attaque.blesse || geste.image === geste.avant) return;
  if (fauchePasseSur(geste, scene.joueur, rayon, { depuis })) attaque.blesse = blesserParScorpion(scene, SCORPION_DEGATS.queue, geste.x, geste.y, temps);
}

function placerNid(scene, boss) {
  // Le nid s’installe de l’autre côté du joueur : il se retrouve entre le scorpion et sa queue.
  const joueur = scene.joueur;
  const sens = joueur.x < boss.x ? 1 : -1;
  const centre = { x: joueur.x - sens * NID_QUEUE.distance, y: joueur.y + QUEUE_PIED_JOUEUR };
  return { sens, centre, trou: { x: centre.x - sens * NID_QUEUE.trou.x, y: centre.y - NID_QUEUE.trou.y } };
}

function choisirCoupNid(scene, boss, attaque) {
  // Le dard ne file que devant le nid et à sa portée. Sinon, ou une fois sur trois, la queue fait un tour complet.
  const { geste } = boss.queue;
  const dx = (scene.joueur.x - geste.x) * geste.sens;
  const dy = (scene.joueur.y + QUEUE_PIED_JOUEUR - geste.y) / QUEUE_APLATI;
  const angle = Math.atan2(dy, dx);
  if (Math.abs(angle) > 1 || Math.hypot(dx, dy) < 330 || attaque.compte % 3 === 2) return { type: "tour" };
  let meilleur = 0;
  for (let i = 1; i < NID_QUEUE.angles.length; i++) if (Math.abs(NID_QUEUE.angles[i] - angle) < Math.abs(NID_QUEUE.angles[meilleur] - angle)) meilleur = i;
  return { type: "detente", direction: meilleur };
}

function avancerNid(scene, boss, attaque, delta, temps) {
  // La queue entière sort et s’enroule. De là, le dard se détend vers le joueur ou fauche tout autour, puis revient au nid. À la fin, tout rentre sous terre.
  const n = NID_QUEUE;
  const nid = SCORPION_PLANCHES.nid;
  attaque.delta = delta;
  occuperScorpion(scene, boss, delta);
  const poser = (nom, options) => commencerGeste(boss, nom, attaque.centre.x, attaque.centre.y, attaque.sens, options);
  if (!attaque.etape) {
    Object.assign(attaque, placerNid(scene, boss));
    etapeScorpion(attaque, "file");
  }
  if (attaque.etape === "file") {
    if (!filerPointe(scene, boss, attaque.trou.x, attaque.trou.y, n.vitesse, delta)) return;
    scene.sonCombat?.("scorpionGronde", 1.1);
    poser("nid", { fin: nid.repos });
    etapeScorpion(attaque, "sort");
  }
  const { geste } = boss.queue;
  const fini = avancerGesteQueue(geste, delta);
  if (attaque.etape === "sort") {
    if (geste.avant < 3 && geste.image >= 3) {
      scene.sonCombat?.("scorpionSurgit", 1.15);
      scene.cameras.main.shake(500, 0.009);
      projeterMottes(scene, boss, attaque.trou.x, attaque.trou.y, 12, 320);
    }
    if (fini) reposerNid(attaque, poser);
    return;
  }
  if (attaque.etape === "repos") {
    if (fini) reposerNid(attaque, poser, attaque.temps);
    if (attaque.temps < n.repos) return;
    if (attaque.compte >= n.coups) {
      scene.sonCombat?.("scorpionGronde", 1.2);
      poser("nid", { debut: nid.rentre });
      etapeScorpion(attaque, "rentre");
      return;
    }
    attaque.coup = choisirCoupNid(scene, boss, attaque);
    relayerQueue(scene, boss, attaque);
    attaque.compte++;
    attaque.blesse = false;
    scene.sonCombat?.("scorpionTend", attaque.coup.type === "tour" ? 0.8 : 1);
    if (attaque.coup.type === "tour") poser("tour", { rythme: 2.4, fin: SCORPION_PLANCHES.tour.coup });
    else poser("nid", { debut: nid.arme, fin: nid.rentre, rythme: n.arme });
    etapeScorpion(attaque, "arme");
    return;
  }
  if (attaque.etape === "arme") {
    // Tout le corps se tasse avant de partir : la zone rouge montre où.
    const depart = attaque.coup.type === "tour" ? 0 : nid.arme;
    const total = dureeGeste(geste.nom, depart, geste.fin, geste.rythme);
    const k = Math.min(1, attaque.temps / total);
    if (attaque.coup.type === "tour") annoncerPart(boss, geste.x, geste.y, 0, 2 * Math.PI, n.rayonTour, k);
    else annoncerBandeQueue(boss, geste.x, geste.y, geste.sens, n.angles[attaque.coup.direction], 300, n.bout, n.demi, k);
    if (!fini) return;
    if (attaque.coup.type === "tour") {
      poser("tour", { debut: SCORPION_PLANCHES.tour.coup });
      scene.sonCombat?.("scorpionFouet", 0.65);
      scene.cameras.main.shake(700, 0.008);
    } else {
      poser("detente" + attaque.coup.direction);
      scene.sonCombat?.("scorpionFouet", 1.05);
    }
    etapeScorpion(attaque, "frappe");
    return;
  }
  if (attaque.etape === "frappe") {
    if (attaque.coup.type === "tour") {
      if (geste.image <= SCORPION_PLANCHES.tour.fin) balayerJoueur(scene, attaque, geste, n.rayonTour, temps);
    } else {
      if (geste.avant === 0 && geste.image === 1) {
        scene.sonCombat?.("scorpionPique", 0.9);
        scene.cameras.main.shake(180, 0.013);
      }
      if (geste.image > 0 && geste.image < 4) blesserParBande(scene, attaque, geste, geste.sens, n.angles[attaque.coup.direction], { ...n, debut: 260 }, SCORPION_DEGATS.dard, temps);
    }
    if (fini) reposerNid(attaque, poser);
    return;
  }
  // Elle se déroule et rentre anneau par anneau dans son trou.
  if (fini) finirCoupQueue(scene, boss, attaque, 0, 0);
}

function reposerNid(attaque, poser, temps = 0) {
  // La queue respire, enroulée, entre deux coups.
  const { repos, arme } = SCORPION_PLANCHES.nid;
  poser("nid", { debut: repos, fin: arme });
  etapeScorpion(attaque, "repos");
  attaque.temps = temps;
}

function placerBossQueue(scene, boss, nom, options) {
  // Montre une planche où le corps et la queue sont peints ensemble. Le sprite du corps se cache tant qu’elle dure.
  return Object.assign(commencerGeste(boss, nom, boss.x, solScorpion(boss), boss.sens, options), { entier: true });
}

function ondesQueue(boss, x, y, versX, versY, longueurs, portee) {
  // La queue s’est abattue : des bosses de sable partent de chaque côté, en quinconce.
  longueurs.forEach((longueur, i) => {
    boss.vagues.push({ x: x + versX * longueur, y: y + versY * longueur, angle: (i % 2 ? 1 : -1) * Math.PI / 2, distance: 70, semee: 110, portee, touche: false });
  });
}

function avancerFronde(scene, boss, attaque, delta, temps) {
  // Sa propre queue le nargue. Il claque des pinces dans le vide, finit par la saisir, la tend comme un arc et la lâche sur le joueur, deux fois de suite.
  const f = COUP_FRONDE;
  const p = SCORPION_PLANCHES.fronde;
  if (!attaque.etape) etapeScorpion(attaque, "place");
  if (attaque.etape === "place" && !attaque.plongee && Math.hypot(scene.joueur.x - boss.x, scene.joueur.y - boss.y) < 760) {
    // Le joueur est collé à lui : il plonge et ressort à bonne distance.
    attaque.plongee = { etape: "", temps: 0, interne: true, place: f.place };
  }
  if (attaque.plongee && !attaque.plongee.finie) {
    attaque.plongee.temps += delta;
    attaque.temps = 0;
    avancerPlongeon(scene, boss, attaque.plongee, delta);
    return;
  }
  if (attaque.etape === "place") {
    // Il se place, pendant que la trace vient l’attendre devant lui.
    marcherScorpion(scene, boss, delta, f.place);
    const pret = filerPointe(scene, boss, boss.x + boss.sens * f.trou, solScorpion(boss) + 28, 1500, delta);
    if (!pret || (boss.enMarche && attaque.temps < 1700)) return;
    placerBossQueue(scene, boss, "fronde");
    etapeScorpion(attaque, "geste");
  }
  const { geste } = boss.queue;
  const { x, y, sens } = geste;
  const trouX = x + sens * f.trou;
  const sol = y + 28;
  const fini = avancerGesteQueue(geste, delta);
  const passe = (image) => geste.avant < image && geste.image >= image;
  const claquement = (image, reussi) => {
    if (!passe(image)) return;
    scene.sonCombat?.("scorpionPince", reussi ? 0.8 : 1.15);
    scene.cameras.main.shake(120, 0.007);
    if (joueurDansZone(scene, x + sens * f.claquement.x, sol, f.claquement.rayon)) blesserParScorpion(scene, SCORPION_DEGATS.pince, x, y, temps);
  };
  if (passe(4)) {
    scene.sonCombat?.("scorpionPercee", 0.95);
    projeterMottes(scene, boss, trouX, sol, 8, 260);
  }
  // Les deux claquements : le premier dans le vide, le second sur la queue.
  for (const depart of [p.rate, p.prend]) {
    const debut = depart - 4;
    if (geste.image >= debut && geste.image < depart + 2 && !(attaque.compte && depart === p.prend)) {
      const duree = dureeGeste("fronde", debut, depart + 2);
      annoncerRond(scene, boss, x + sens * f.claquement.x, sol, Math.min(1, (dureeGeste("fronde", debut, geste.image) + geste.temps) / duree), f.claquement.rayon);
    }
  }
  if (passe(p.rate)) scene.sonCombat?.("scorpionArme", 1.1);
  claquement(p.rate + 2, false);
  if (!attaque.compte) claquement(p.prend + 2, true);
  if (passe(p.tire)) scene.sonCombat?.("scorpionTend", 0.75);
  if (geste.image >= p.tire - 1 && geste.image < p.coup) {
    const total = dureeGeste("fronde", p.tire - 1, p.coup, geste.rythme);
    annoncerBandeQueue(boss, trouX, sol, sens, 0, f.debut, f.bout, f.demi, Math.min(1, (dureeGeste("fronde", p.tire - 1, geste.image, geste.rythme) + geste.temps) / total));
  }
  // Qui s’abrite sous lui pendant qu’il tire est écrasé quand il retombe.
  if (passe(p.tire)) attaque.ecrase = joueurContreScorpion(scene, boss, 60);
  if (attaque.ecrase && geste.image >= p.tire && geste.image < p.coup) annoncerRuade(boss, dureeGeste("fronde", p.tire, geste.image) / dureeGeste("fronde", p.tire, p.coup));
  if (attaque.ecrase && passe(p.coup)) ecraserSousLui(scene, boss, temps);
  if (geste.image >= p.pret && geste.image < p.lache) boss.secousse = 3;
  else boss.secousse = 0;
  if (passe(p.lache)) scene.sonCombat?.("scorpionFouet", 0.7);
  if (passe(p.coup)) {
    attaque.blesse = false;
    scene.sonCombat?.("scorpionClaque", 0.85);
    scene.cameras.main.shake(420, 0.022);
    ondesQueue(boss, trouX, sol, sens, 0, [170, 320, 470, 620, 770, 920, 1070], f.onde);
  }
  if (geste.image >= p.coup && geste.image < p.coup + 2) blesserParBande(scene, attaque, { x: trouX, y: sol }, sens, 0, f, SCORPION_DEGATS.claque + 4, temps);
  if (passe(p.rentre) && attaque.compte + 1 < f.coups) {
    // La queue n’a pas le temps de rentrer : il la rattrape aussitôt.
    attaque.compte++;
    geste.image = p.prend + 1;
    geste.avant = geste.image;
    geste.temps = 0;
  }
  if (!fini) return;
  Object.assign(boss.queue.pointe, { x: trouX, y: sol });
  boss.queue.geste = null;
  finirAttaqueScorpion(scene, boss, 100);
}

function dansBandeQueue(scene, origine, sens, angle, { debut, bout, demi }) {
  // Vrai si les pieds du joueur sont dans une bande dessinée par annoncerBandeQueue.
  const dx = (scene.joueur.x - origine.x) * sens;
  const dy = (scene.joueur.y + QUEUE_PIED_JOUEUR - origine.y) / QUEUE_APLATI;
  const long = dx * Math.cos(angle) + dy * Math.sin(angle);
  return long > debut && long < bout + 30 && Math.abs(dy * Math.cos(angle) - dx * Math.sin(angle)) < demi + 14;
}

function blesserParBande(scene, attaque, origine, sens, angle, bande, degats, temps) {
  // Blesse une seule fois le joueur resté dans la bande.
  if (attaque.blesse || !dansBandeQueue(scene, origine, sens, angle, bande)) return;
  attaque.blesse = blesserParScorpion(scene, degats, scene.joueur.x - sens * 40, origine.y - QUEUE_PIED_JOUEUR, temps);
}

function gerberCorps(scene, boss, vers = 1) {
  // Le sable gicle sous tout le corps, et sous la base de la queue.
  for (const ecart of [-520, -300, -80, 160, 380]) jaillirSable(scene, boss, boss.x + vers * boss.sens * ecart, solScorpion(boss) + 8, true);
}

function avancerDos(scene, boss, attaque, delta, temps) {
  // Il plonge et ressort de dos, sa queue entière dressée vers le joueur, la tête tournée par-dessus l’épaule pour viser.
  // Il l’abat deux fois, fauche tout l’arrière, l’abat encore, puis replonge pour lui faire face.
  const d = COUP_DOS;
  const { dos } = SCORPION_PLANCHES;
  if (attaque.face) return avancerPlongeon(scene, boss, attaque, delta);
  const { queue } = boss;
  if (!attaque.etape) {
    scene.sonCombat?.("scorpionGronde", 1.1);
    gerberCorps(scene, boss);
    etapeScorpion(attaque, "descend");
  }
  if (attaque.etape === "descend") {
    const k = Math.min(1, attaque.temps / d.descend);
    poserImageScorpion(boss, "marteau", Math.min(4, Math.floor(k * 5)));
    boss.enfoui = k * k;
    if (k < 1) return;
    // Sa queue doit pointer vers le joueur : il lui tourne donc le dos.
    const cote = scene.joueur.x < boss.x ? 1 : -1;
    boss.sens = cote;
    boss.x = scene.joueur.x + cote * d.place;
    boss.y = scene.joueur.y + QUEUE_PIED_JOUEUR - SCORPION_SOL;
    for (const sillage of boss.sillages) sillage.fin ||= boss.age;
    scene.sonCombat?.("scorpionFissure", 0.7);
    scene.cameras.main.shake(d.sous, 0.006);
    etapeScorpion(attaque, "sous");
  }
  if (attaque.etape === "sous") {
    for (const ecart of [-300, 0, 280]) annoncerRond(scene, boss, boss.x + ecart, solScorpion(boss), attaque.temps / d.sous, 130, true);
    if (attaque.temps < d.sous) return;
    placerBossQueue(scene, boss, "dos", { fin: dos.arme }).enfoui = 900;
    gerberCorps(scene, boss, -1);
    scene.sonCombat?.("scorpionSurgit", 0.85);
    scene.cameras.main.shake(700, 0.014);
    etapeScorpion(attaque, "sort");
  }
  const { geste } = queue;
  const fini = avancerGesteQueue(geste, delta);
  const croupe = { x: boss.x - boss.sens * d.croupe, y: solScorpion(boss) };
  const vers = -boss.sens;
  const attendre = () => {
    placerBossQueue(scene, boss, "dos", { fin: dos.arme });
    etapeScorpion(attaque, "guette");
  };
  if (attaque.etape === "sort") {
    // Le corps monte, puis la queue, de plus en plus haut.
    const k = Math.min(1, attaque.temps / d.sort);
    boss.enfoui = 1 - k;
    geste.enfoui = 900 * (1 - k) ** 2;
    if (Math.floor(attaque.temps / 60) !== Math.floor((attaque.temps - delta) / 60)) jaillirSable(scene, boss, boss.x - boss.sens * (Math.random() * 1700 - 350), croupe.y + 10);
    if (k < 1) return;
    boss.enfoui = 0;
    scene.sonCombat?.("scorpionCri", 0.95);
    attendre();
    return;
  }
  if (attaque.etape === "guette") {
    if (fini) placerBossQueue(scene, boss, "dos", { fin: dos.arme });
    if (attaque.temps < d.guette[attaque.compte ? 1 : 0]) return;
    attaque.gestes = (attaque.gestes || 0) + 1;
    if (attaque.compte >= d.coups.length || attaque.gestes > d.gestes) {
      scene.sonCombat?.("scorpionGronde", 1.05);
      gerberCorps(scene, boss, -1);
      etapeScorpion(attaque, "replonge");
      return;
    }
    // Un joueur collé à lui reçoit le dard, une fois sur deux au plus. Sinon, la suite prévue continue.
    const colle = attaque.coup === "pique" ? -1 : d.piques.findIndex((_, i) => joueurDansZone(scene, lieuPique(boss, i).x, lieuPique(boss, i).y, d.rayonPique + 90));
    attaque.coup = colle >= 0 ? "pique" : d.coups[attaque.compte++];
    attaque.blesse = false;
    scene.sonCombat?.("scorpionTend", attaque.coup === "fauche" ? 0.65 : 0.85);
    if (attaque.coup === "pique") {
      attaque.direction = colle;
      placerBossQueue(scene, boss, "dospique" + colle, { fin: SCORPION_PLANCHES["dospique" + colle].coup, rythme: d.armePique });
    } else if (attaque.coup === "fauche") {
      placerBossQueue(scene, boss, "dosfauche", { fin: SCORPION_PLANCHES.dosfauche.coup, rythme: d.armeFauche });
    } else {
      const cible = viserJoueurScorpion(scene, 0.25);
      const angle = Math.atan2((cible.y - croupe.y) / QUEUE_APLATI, Math.max(200, (cible.x - croupe.x) * vers));
      attaque.direction = angle < -0.17 ? 0 : angle > 0.17 ? 2 : 1;
      placerBossQueue(scene, boss, "dos", { debut: dos.arme, rythme: d.arme });
    }
    attaque.duree = dureeGeste(queue.geste.nom, queue.geste.image, queue.geste.fin, queue.geste.rythme);
    etapeScorpion(attaque, "arme");
    return;
  }
  const angle = d.angles[attaque.direction];
  if (attaque.etape === "arme") {
    const k = Math.min(1, attaque.temps / attaque.duree);
    if (attaque.coup === "pique") annoncerRond(scene, boss, lieuPique(boss, attaque.direction).x, lieuPique(boss, attaque.direction).y, k, d.rayonPique);
    else if (attaque.coup === "fauche") annoncerCouronne(boss, croupe, vers, d.ouverture, d.interieur, d.exterieur, k);
    else annoncerBandeQueue(boss, croupe.x, croupe.y, vers, angle, d.debut, d.bout, d.demi, k);
    if (!fini) return;
    if (attaque.coup === "pique") {
      const nom = "dospique" + attaque.direction;
      const { x, y } = lieuPique(boss, attaque.direction);
      placerBossQueue(scene, boss, nom, { debut: SCORPION_PLANCHES[nom].coup });
      scene.sonCombat?.("scorpionPique", 0.75);
      scene.cameras.main.shake(260, 0.016);
      projeterMottes(scene, boss, x, y, 9, 300);
      if (joueurDansZone(scene, x, y, d.rayonPique)) attaque.blesse = blesserParScorpion(scene, SCORPION_DEGATS.dard, x, y - QUEUE_PIED_JOUEUR, temps);
    } else if (attaque.coup === "fauche") {
      placerBossQueue(scene, boss, "dosfauche", { debut: SCORPION_PLANCHES.dosfauche.coup });
      scene.sonCombat?.("scorpionFouet", 0.55);
      scene.cameras.main.shake(620, 0.012);
    } else {
      placerBossQueue(scene, boss, "dosclaque" + attaque.direction);
      scene.sonCombat?.("scorpionFouet", 0.75);
    }
    etapeScorpion(attaque, "frappe");
    return;
  }
  if (attaque.etape === "frappe") {
    if (attaque.coup === "fauche") {
      if (geste.image <= SCORPION_PLANCHES.dosfauche.fin && geste.image !== geste.avant && !attaque.blesse) {
        if (fauchePasseSur(geste, scene.joueur, d.exterieur, { pivot: -d.croupe / SCORPION_ECHELLE, interieur: d.interieur, depuis: d.ouverture[0] })) {
          attaque.blesse = blesserParScorpion(scene, SCORPION_DEGATS.claque + 4, croupe.x, croupe.y - QUEUE_PIED_JOUEUR, temps);
        }
      }
    } else if (attaque.coup === "claque") {
      if (geste.avant === 0 && geste.image === 1) {
        scene.sonCombat?.("scorpionClaque", 0.75);
        scene.cameras.main.shake(460, 0.026);
        const versX = Math.cos(angle) * vers;
        ondesQueue(boss, croupe.x, croupe.y, versX, Math.sin(angle) * QUEUE_APLATI, [300, 520, 740, 960, 1180, 1400], d.onde);
      }
      if (geste.image > 0 && geste.image < 3) blesserParBande(scene, attaque, croupe, vers, angle, d, SCORPION_DEGATS.claque + 4, temps);
    }
    if (fini) attendre();
    return;
  }
  // Il s’enfonce avec sa queue, puis ressort de face comme après un plongeon.
  if (fini) placerBossQueue(scene, boss, "dos", { fin: dos.arme });
  const k = Math.min(1, attaque.temps / d.descend);
  boss.enfoui = k;
  queue.geste.enfoui = 900 * k * k;
  if (k < 1) return;
  Object.assign(queue.pointe, { x: croupe.x + vers * 200, y: croupe.y });
  queue.geste = null;
  attaque.face = true;
  retournerScorpion(scene, boss, attaque);
}

function annoncerCouronne(boss, centre, vers, [debut, fin], interieur, exterieur, progression) {
  // Montre la part d’anneau que la grande fauche va balayer. L’intérieur, contre le scorpion, reste sûr.
  const point = (angle, rayon) => [centre.x + vers * Math.cos(angle) * rayon, centre.y + Math.sin(angle) * rayon * QUEUE_APLATI];
  peindreZoneScorpion(boss, progression, (dessin) => {
    for (let i = 0; i <= 36; i++) dessin[i ? "lineTo" : "moveTo"](...point(debut + (fin - debut) * i / 36, exterieur));
    for (let i = 36; i >= 0; i--) dessin.lineTo(...point(debut + (fin - debut) * i / 36, interieur));
  });
}

function annoncerAnneau(boss, x, y, interieur, exterieur, progression) {
  // Montre un anneau entier. Ses deux bords se dessinent à part, pour ne laisser aucun trait entre eux.
  const { dessin } = boss;
  const tour = (rayon, sens) => {
    for (let i = 0; i <= 48; i++) {
      const angle = sens * i * Math.PI / 24;
      dessin[i || sens < 0 ? "lineTo" : "moveTo"](x + Math.cos(angle) * rayon, y + Math.sin(angle) * rayon * QUEUE_APLATI);
    }
  };
  peindreZoneScorpion(boss, progression, () => {
    tour(exterieur, 1);
    tour(interieur, -1);
  }, false);
  for (const rayon of [interieur, exterieur]) {
    dessin.beginPath();
    tour(rayon, 1);
    dessin.strokePath();
  }
}

function lieuPique(boss, numero) {
  // L’endroit du sol où le dard se plante quand il punit un joueur collé à lui.
  const { x, y } = COUP_DOS.piques[numero];
  return { x: boss.x + boss.sens * x, y: solScorpion(boss) + y };
}

function tendreMur(boss, nom, x, y, sens, options) {
  // Ajoute un long morceau de queue qui reste dehors pendant que le dard travaille ailleurs. Il tourne en boucle jusqu’à son rappel.
  const mur = { nom, x, y, sens, image: 0, avant: 0, temps: 0, fin: SCORPION_PLANCHES[nom].total, rythme: 1, prochain: 0, ...options };
  boss.queue.murs.push(mur);
  return mur;
}

function avancerMurs(boss, delta) {
  // Tourne les pages des longs morceaux de queue. Rappelés, ils rentrent sous le sable puis disparaissent de la liste.
  const { queue } = boss;
  for (const mur of queue.murs) {
    const { boucle, rentre } = SCORPION_PLANCHES[mur.nom];
    if (mur.rappel && mur.image < rentre) Object.assign(mur, { image: rentre, temps: 0 });
    mur.fini = avancerGesteQueue(mur, delta) && mur.rappel;
    if (mur.image >= boucle) mur.rythme = mur.rappel && mur.lenteur || 1;
    if (!mur.rappel && mur.image >= rentre) mur.image = boucle + (mur.image - rentre) % (rentre - boucle);
  }
  queue.murs = queue.murs.filter((mur) => !mur.fini);
}

function blesserParMur(scene, mur, temps, recharge) {
  // La queue qui défile au ras du sol râpe tout ce qu’elle touche. Un dash passe par-dessus.
  if (temps < mur.prochain || scene.joueur.enDash) return;
  const point = toucheParGeste(mur, scene.joueur);
  if (point && blesserParScorpion(scene, SCORPION_DEGATS.queue, point.x, point.y - QUEUE_PIED_JOUEUR, temps)) mur.prochain = temps + recharge;
}

function avancerTraversee(scene, boss, attaque, delta, temps) {
  // La queue sort au loin, traverse tout l’écran et replonge devant lui. Elle n’en finit pas de passer, et le dard ressort déjà sous le joueur.
  // En seconde phase, elle fait aussi le chemin du retour : le joueur se retrouve dans un couloir entre deux murs de queue.
  const t = COUP_TRAVERSEE;
  const phase = boss.phase2 ? 1 : 0;
  const { murs } = boss.queue;
  attaque.delta = delta;
  if (attaque.etape !== "annonce") occuperScorpion(scene, boss, delta);
  else camperScorpion(boss);
  if (!attaque.etape) {
    // Le chemin finit sous ses pinces et commence bien au-delà du bord de l’écran.
    const cible = viserJoueurScorpion(scene, 0.2);
    const cote = scene.joueur.x < boss.x ? 1 : -1;
    attaque.chemins = [{ x: boss.x - cote * (t.devant + t.long), y: cible.y, sens: cote }];
    etapeScorpion(attaque, "file");
  }
  if (attaque.etape === "file") {
    const { x, y } = attaque.chemins[0];
    if (!filerPointe(scene, boss, x, y, 2600, delta)) return;
    scene.sonCombat?.("scorpionGronde", 1.05);
    tendreMur(boss, "traversee", x, y, attaque.chemins[0].sens, { rythme: t.annonce });
    etapeScorpion(attaque, "annonce");
    return;
  }
  for (const mur of murs) {
    if (mur.image >= 3) {
      if (mur.avant < 3) {
        // Le premier passage : tout l’écran gronde.
        mur.rythme = 1;
        scene.sonCombat?.("scorpionSurgit", 1.1);
        scene.cameras.main.shake(900, 0.009);
      }
      blesserParMur(scene, mur, temps, t.recharge);
    } else {
      const progression = (dureeGeste(mur.nom, 0, mur.image, mur.rythme) + mur.temps) / dureeGeste(mur.nom, 0, 3, mur.rythme);
      annoncerBandeQueue(boss, mur.x, mur.y, mur.sens, 0, 0, t.long, t.demi, Math.min(1, progression));
    }
  }
  if (attaque.etape === "annonce") {
    const dernier = murs.at(-1);
    if (dernier.image < SCORPION_PLANCHES.traversee.boucle) return;
    if (phase && murs.length < 2) {
      // Le retour, du côté où se trouve le joueur.
      const [aller] = attaque.chemins;
      const cote = scene.joueur.y + QUEUE_PIED_JOUEUR < aller.y ? -1 : 1;
      const retour = { x: aller.x + aller.sens * t.long, y: aller.y + cote * t.couloir, sens: -aller.sens };
      tendreMur(boss, "traversee", retour.x, retour.y, retour.sens, { rythme: t.annonce });
      return;
    }
    Object.assign(boss.queue.pointe, { x: dernier.x + dernier.sens * t.long, y: dernier.y });
    etapeScorpion(attaque, "perce");
  }
  if (attaque.etape === "perce" || attaque.etape === "geste" || attaque.etape === "suite") {
    // Le dard, lui, est déjà reparti sous le sable.
    if (attaque.etape !== "geste") {
      attaque.cible ||= viserJoueurScorpion(scene, 0.35);
      if (!filerPointe(scene, boss, attaque.cible.x, attaque.cible.y, 1500, delta)) return;
      scene.sonCombat?.("scorpionFissure");
      commencerGeste(boss, "percee", attaque.cible.x, attaque.cible.y, attaque.chemins[0].sens, { rythme: t.rythme });
      Object.assign(attaque, { frappe: false, sorti: false });
      etapeScorpion(attaque, "geste");
    }
    const { x, y } = attaque.cible;
    const { geste, frappe, fini } = suivreGeste(scene, boss, attaque, delta);
    if (!attaque.frappe) annoncerRond(scene, boss, x, y, avanceGeste(geste), COUP_PERCEES.rayon, geste.image < 1);
    if (frappe) {
      relayerQueue(scene, boss, attaque);
      scene.cameras.main.shake(150, 0.01);
      if (joueurDansZone(scene, x, y, COUP_PERCEES.rayon)) blesserParScorpion(scene, SCORPION_DEGATS.dard, x, y, temps);
    }
    if (!fini) return;
    Object.assign(boss.queue.pointe, { x, y });
    boss.queue.geste = null;
    attaque.cible = null;
    attaque.compte++;
    etapeScorpion(attaque, attaque.compte < t.coups[phase] ? "suite" : "rappel");
    return;
  }
  // Il tire dessus : toute la queue repasse à l’envers, le dernier passage d’abord.
  const { rentre } = SCORPION_PLANCHES.traversee;
  murs.forEach((mur, i) => {
    const suivant = murs[i + 1];
    if (mur.rappel || (suivant && suivant.image < rentre + 4)) return;
    scene.sonCombat?.("scorpionFouet", 0.6);
    mur.rappel = true;
  });
  if (murs.length) return;
  Object.assign(boss.queue.pointe, { x: attaque.chemins[0].x, y: attaque.chemins[0].y });
  finirAttaqueScorpion(scene, boss, 100);
}

function placerSpirale(scene, boss) {
  // Le centre est sous le joueur. Le trou est au bord, du côté opposé au scorpion.
  const { trou } = COUP_SPIRALE;
  const sens = scene.joueur.x < boss.x ? 1 : -1;
  const centre = { x: scene.joueur.x, y: scene.joueur.y + QUEUE_PIED_JOUEUR };
  return { centre, sens, trou: { x: centre.x + sens * trou.x * SCORPION_ECHELLE, y: centre.y + trou.y * SCORPION_ECHELLE } };
}

function avancerSpirale(scene, boss, attaque, delta, temps) {
  // Toute la queue sort et s’enroule en trois tours autour du joueur. Le dard frappe le centre, puis les anneaux claquent tous ensemble, puis le dard encore.
  const c = COUP_SPIRALE;
  const p = SCORPION_PLANCHES.spirale;
  attaque.delta = delta;
  occuperScorpion(scene, boss, delta);
  const poser = (options) => Object.assign(commencerGeste(boss, "spirale", attaque.centre.x, attaque.centre.y, attaque.sens, options), { auSol: true });
  if (!attaque.etape) {
    const { geste } = boss.queue;
    if (geste?.nom === "spirale") {
      // La mue l’a déjà sortie.
      Object.assign(attaque, { centre: { x: geste.x, y: geste.y }, sens: geste.sens, trou: { x: geste.x + geste.sens * c.trou.x * SCORPION_ECHELLE, y: geste.y } });
      etapeScorpion(attaque, "tient");
    } else {
      Object.assign(attaque, placerSpirale(scene, boss));
      etapeScorpion(attaque, "file");
    }
  }
  if (attaque.etape === "file") {
    if (!filerPointe(scene, boss, attaque.trou.x, attaque.trou.y, c.vitesse, delta)) return;
    scene.sonCombat?.("scorpionGronde", 0.95);
    poser({ fin: p.tient });
    etapeScorpion(attaque, "sort");
  }
  const { geste } = boss.queue;
  const { x } = attaque.centre;
  const y = attaque.centre.y - c.creux;
  const fini = avancerGesteQueue(geste, delta);
  if (attaque.etape === "sort") {
    if (geste.avant < 3 && geste.image >= 3) {
      scene.sonCombat?.("scorpionSurgit", 1);
      scene.cameras.main.shake(900, 0.008);
    }
    if (!fini) return;
    poser({ debut: p.tient, fin: p.arme });
    etapeScorpion(attaque, "tient");
    return;
  }
  if (attaque.etape === "tient") {
    if (fini) poser({ debut: p.tient, fin: p.arme });
    if (attaque.temps < c.pause) return;
    if (attaque.compte >= c.coups.length) {
      scene.sonCombat?.("scorpionGronde", 1.15);
      poser({ debut: p.rentre });
      etapeScorpion(attaque, "rentre");
      return;
    }
    attaque.coup = c.coups[attaque.compte];
    relayerQueue(scene, boss, attaque);
    attaque.compte++;
    scene.sonCombat?.("scorpionTend", attaque.coup === "centre" ? 0.9 : 0.6);
    if (attaque.coup === "centre") poser({ debut: p.arme, fin: p.coup, rythme: c.arme });
    else poser({ debut: p.leve, fin: p.claque, rythme: c.leve });
    etapeScorpion(attaque, "arme");
    return;
  }
  if (attaque.etape === "arme") {
    const centre = attaque.coup === "centre";
    const total = dureeGeste("spirale", centre ? p.arme : p.leve, centre ? p.coup : p.claque, geste.rythme);
    const k = Math.min(1, attaque.temps / total);
    if (centre) annoncerRond(scene, boss, x, y, k, c.centre);
    else annoncerAnneau(boss, x, y, c.centre, c.bord, k);
    if (!fini) return;
    const rayon = Math.hypot(scene.joueur.x - x, (scene.joueur.y + QUEUE_PIED_JOUEUR - y) / QUEUE_APLATI);
    if (centre) {
      poser({ debut: p.coup, fin: p.leve });
      scene.sonCombat?.("scorpionPique", 0.75);
      scene.cameras.main.shake(260, 0.018);
      projeterMottes(scene, boss, x, attaque.centre.y, 10, 320);
      if (rayon < c.centre) blesserParScorpion(scene, SCORPION_DEGATS.dard, x, y, temps);
    } else {
      poser({ debut: p.claque, fin: p.rentre });
      scene.sonCombat?.("scorpionClaque", 0.7);
      scene.cameras.main.shake(520, 0.026);
      for (let i = 0; i < 9; i++) jaillirSable(scene, boss, x + Math.cos(i * 0.7) * (560 + 330 * (i % 2)), y + Math.sin(i * 0.7) * (560 + 330 * (i % 2)) * QUEUE_APLATI);
      if (rayon > c.centre && rayon < c.bord) blesserParScorpion(scene, SCORPION_DEGATS.claque + 4, x, y, temps);
    }
    etapeScorpion(attaque, "frappe");
    return;
  }
  if (attaque.etape === "frappe") {
    if (!fini) return;
    poser({ debut: p.tient, fin: p.arme });
    etapeScorpion(attaque, "tient");
    return;
  }
  if (fini) finirCoupQueue(scene, boss, attaque, 0, 100);
}

function avancerTourbillon(scene, boss, attaque, delta, temps) {
  // Sous le sable, la queue tourne en rond si vite qu’elle creuse un entonnoir. Il aspire le joueur, puis le dard jaillit du fond.
  const t = COUP_TOURBILLON;
  const phase = boss.phase2 ? 1 : 0;
  const p = SCORPION_PLANCHES.tourbillon;
  const joueur = scene.joueur;
  attaque.delta = delta;
  occuperScorpion(scene, boss, delta);
  if (!attaque.etape) {
    attaque.cible = viserJoueurScorpion(scene, 0.3);
    etapeScorpion(attaque, "file");
  }
  const { x, y } = attaque.cible;
  if (attaque.etape === "file") {
    if (!filerPointe(scene, boss, x, y, 1700, delta)) return;
    scene.sonCombat?.("scorpionGronde", 0.8);
    attaque.mur = tendreMur(boss, "tourbillon", x, y, 1, { auSol: true });
    etapeScorpion(attaque, "tourne");
  }
  const { mur } = attaque;
  if (attaque.etape === "tourne" || attaque.etape === "final") {
    // La force grandit vers le centre. Le sable entraîne aussi un peu sur le côté.
    const dx = x - joueur.x;
    const dy = y - joueur.y - QUEUE_PIED_JOUEUR;
    const distance = Math.hypot(dx, dy / QUEUE_APLATI);
    if (attaque.etape === "tourne" && mur.image >= p.aspire && distance > 20 && distance < t.portee && !scene.tempsFige) {
      const force = t.aspire[phase] * Math.min(1, 0.45 + 0.55 * (1 - distance / t.portee) * 1.6) * delta / 1000;
      const cote = t.devie * delta / 1000;
      joueur.x += dx / distance * force - dy / QUEUE_APLATI / distance * -cote;
      joueur.y += dy / distance * force - dx / distance * cote * QUEUE_APLATI;
    }
    if (attaque.etape === "tourne" && mur.image >= p.boucle) {
      blesserParMur(scene, mur, temps, 900);
      if (distance < t.fond && !joueur.enDash) blesserParScorpion(scene, SCORPION_DEGATS.queue, x, y, temps);
    }
    if (Math.floor(attaque.temps / 420) !== Math.floor((attaque.temps - delta) / 420)) {
      scene.sonCombat?.("scorpionFissure", 0.7);
      scene.cameras.main.shake(420, 0.003);
    }
  }
  if (attaque.etape === "tourne") {
    annoncerRond(scene, boss, x, y, 0.5, t.fond);
    if (attaque.compte < t.relais.length && attaque.temps > t.relais[attaque.compte]) {
      relayerQueue(scene, boss, attaque);
      attaque.compte++;
    }
    // Elle finit son tour, pour que l’image suivante la montre au même endroit.
    if (attaque.temps < t.tourne[phase] || mur.image !== p.rentre - 1) return;
    // La queue s’enfonce, l’entonnoir se referme : c’est le moment de fuir le centre.
    scene.sonCombat?.("scorpionTend", 0.7);
    mur.rappel = true;
    etapeScorpion(attaque, "final");
    return;
  }
  if (attaque.etape === "final") {
    annoncerRond(scene, boss, x, y, Math.min(1, attaque.temps / t.final), t.rayon);
    if (attaque.temps < t.final) return;
    commencerGeste(boss, "percee", x, y, joueur.x < x ? -1 : 1, { debut: SCORPION_PLANCHES.percee.coup });
    scene.sonCombat?.("scorpionPercee", 0.75);
    scene.cameras.main.shake(420, 0.022);
    for (const ecart of [-190, 0, 190]) jaillirSable(scene, boss, x + ecart, y + 6, true);
    if (joueurDansZone(scene, x, y, t.rayon)) blesserParScorpion(scene, SCORPION_DEGATS.dard + 2, x, y, temps);
    // Tout le sable avalé repart en couronne.
    for (let i = 0; i < 8; i++) boss.vagues.push({ x, y, angle: (i + 0.5) * Math.PI / 4, distance: t.rayon * 0.6, semee: t.rayon * 0.7, portee: t.onde, touche: false });
    etapeScorpion(attaque, "jaillit");
    return;
  }
  if (!avancerGesteQueue(boss.queue.geste, delta)) return;
  Object.assign(boss.queue.pointe, { x, y });
  boss.queue.geste = null;
  finirAttaqueScorpion(scene, boss, 0);
}

function joueurContreScorpion(scene, boss, marge = 0) {
  // Vrai si le joueur est dans l’ellipse que son corps écrase, de ses pinces jusqu’à la base de sa queue.
  const r = COUP_RUADE;
  const dx = scene.joueur.x - boss.x + boss.sens * r.recul;
  const dy = scene.joueur.y + QUEUE_PIED_JOUEUR - solScorpion(boss);
  return Math.hypot(dx / (r.large + marge), dy / (r.haut + marge)) < 1;
}

function surveillerCorpsACorps(scene, boss, delta) {
  // Il ne se laisse pas frapper sans réagir : dès que le joueur s’attarde contre lui, il se cabre. La queue, elle, continue son attaque.
  const r = COUP_RUADE;
  boss.colle = joueurContreScorpion(scene, boss, -40) ? (boss.colle || 0) + delta : 0;
  const occupe = boss.renfort || boss.enfoui > 0 || boss.queue.geste?.entier || ["dos", "plonge"].includes(boss.attaque?.type) || (boss.attaque?.plongee && !boss.attaque.plongee.finie);
  if (occupe || boss.colle < r.patience || boss.age < (boss.prochaineRuade || 0)) return;
  boss.renfort = { type: "ruade", etape: "", temps: 0, compte: 0, neuve: true };
}

function avancerRuade(scene, boss, attaque, delta, temps) {
  // Il dresse tout l’avant de son corps, pinces en l’air, puis s’écrase. Le choc chasse le sable au-dessus et au-dessous de lui.
  const r = COUP_RUADE;
  const t = attaque.temps;
  const x = boss.x - boss.sens * r.recul;
  const sol = solScorpion(boss);
  if (attaque.neuve) {
    attaque.neuve = false;
    scene.sonCombat?.("scorpionArme", 0.65);
  }
  if (t < r.arme) {
    const k = t / r.arme;
    poserImageScorpion(boss, "ruade", k < 0.45 ? Math.floor(k / 0.15) : 3 + Math.floor(t / 100) % 2);
    annoncerRuade(boss, k);
    return;
  }
  poserImageScorpion(boss, "ruade", 5 + Math.min(3, Math.floor((t - r.arme) / (r.fin - r.arme) * 4)));
  if (!attaque.claque) {
    attaque.claque = true;
    scene.cameras.main.shake(420, 0.024);
    ecraserSousLui(scene, boss, temps);
    for (const cote of [-1, 1]) for (const ecart of [-430, 0, 430]) {
      boss.vagues.push({ x: x + ecart + cote * 110, y: sol, angle: cote * Math.PI / 2, distance: 300, semee: 340, portee: 300 + r.onde, touche: false });
    }
  }
  if (t < r.fin) return;
  boss.prochaineRuade = boss.age + r.repos;
  finirAttaqueScorpion(scene, boss, 0, attaque);
}

function annoncerRuade(boss, progression) {
  // Montre l’ellipse que son corps va écraser.
  const r = COUP_RUADE;
  const x = boss.x - boss.sens * r.recul;
  peindreZoneScorpion(boss, progression, (dessin) => {
    for (let i = 0; i < 40; i++) dessin[i ? "lineTo" : "moveTo"](x + Math.cos(i * Math.PI / 20) * r.large, solScorpion(boss) + Math.sin(i * Math.PI / 20) * r.haut);
  });
}

function ecraserSousLui(scene, boss, temps) {
  // Tout son poids retombe : le sable jaillit d’un bout à l’autre du corps.
  scene.sonCombat?.("scorpionChoc", 0.75);
  for (const ecart of [-620, -340, -60, 220, 480]) jaillirSable(scene, boss, boss.x - boss.sens * COUP_RUADE.recul + ecart, solScorpion(boss) + 10, true);
  if (joueurContreScorpion(scene, boss)) blesserParScorpion(scene, SCORPION_DEGATS.marteau + 4, boss.x, boss.y, temps);
}

function camperScorpion(boss) {
  // Pattes ancrées et tête basse, il commande sa queue.
  if (!boss.renfort || boss.renfort.delai > 0) poserScorpion(boss, "campe", boss.age / 640 % 1);
}
