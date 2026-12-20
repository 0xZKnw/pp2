// La queue de dragon : pendant la Mue du dragon, la Langue de dragon devient une immense queue écaillée.
// Elle enchaîne deux grands coups de fouet puis un écrasement, et projette des bombes de lave qui éclatent au sol.
// La queue est souple : chaque morceau suit, avec un petit retard, le geste du morceau précédent.
// L’ultime lui-même (gros plan, minuteur, retour à la lame) est dans competences/mue-dragon.js.

const longueurQueueDragon = 350; // En pixels, près de deux fois la lame.
const morceauxQueueDragon = 16;
const retardQueueDragon = 5; // Retard de chaque morceau sur le précédent, en unités de coup.
const forceBombeQueue = .8; // Dégâts d’une bombe de lave, en coups de lame.
const rayonBombeQueue = 55;
const forceEcrasementQueue = 2.5;
const rayonEcrasementQueue = 110;

const coupsQueue = [
  {
    nom: "Fouet", duree: 420, force: 2, sens: [1, 1], depart: { l0: 0 },
    // La queue part en arrière, puis balaie tout le devant d’un côté à l’autre.
    cles: [
      { u: .25, l0: 150, elan: -2, tour: 20 },
      { u: .6, l0: -150, elan: 6, fente: 1, tour: -30, mouvement: "frappe" },
      { u: 1, l0: -150, elan: 0, fente: 0, tour: -10 },
    ],
    coupes: [{ de: .25, a: .62, mains: [0] }],
    evenements: [{ u: .27, effet: "projeter" }],
  },
  {
    nom: "Revers", duree: 420, force: 2, sens: [-1, -1], depart: { l0: -150 },
    // Le même balayage dans l’autre sens.
    cles: [
      { u: .2, l0: -170, tour: -15 },
      { u: .55, l0: 150, elan: 6, fente: 1, tour: 30, mouvement: "frappe" },
      { u: 1, l0: 150, elan: 0, fente: 0, tour: 10 },
    ],
    coupes: [{ de: .2, a: .57, mains: [0] }],
    evenements: [{ u: .22, effet: "projeter" }],
  },
  {
    nom: "Écrasement", duree: 600, force: 2.5, sens: [1, 1], depart: { l0: 150 },
    // La queue passe derrière le joueur et se dresse vers le ciel (elle paraît courte), puis s’abat devant lui.
    // 265 est le haut de l’écran, compté par l’arrière ; 360 est droit devant.
    cles: [
      { u: .35, l0: 265, portee: .35, elan: -3, tour: 10 },
      { u: .45, l0: 268, portee: .3 },
      { u: .55, l0: 360, portee: 1, elan: 10, fente: 1, tour: -10, mouvement: "frappe" },
      { u: 1, l0: 360, elan: 0, fente: 0, tour: 0 },
    ],
    coupes: [{ de: .45, a: .57, mains: [0] }],
    evenements: [{ u: .53, effet: "ecrasement" }],
  },
];

completerCoups(coupsQueue, [0, 0]);

const effetsQueue = {
  projeter(scene) {
    // Sept bombes de lave partent du bout de la queue au fil du balayage, vers l’extérieur.
    const coup = coupChoregraphie(scene);
    const coupe = coup.coupes[0];
    const passage = (coupe.a - coupe.de) * coup.duree * scene.lameEquipee.delai / dureeCoup;
    const joueur = scene.joueur;
    for (let k = 0; k < 7; k++) {
      const points = pointsQueue(scene, (coupe.de + (coupe.a - coupe.de) * (.15 + .7 * k / 6)) * coup.duree, 4);
      const bout = points[points.length - 1];
      const angle = Math.atan2(bout.y - joueur.y, bout.x - joueur.x);
      const portee = 90 + 120 * hasard(scene.coupLame * 11 + k);
      ajouterLave(scene, {
        type: "bombe", x: bout.x, y: bout.y,
        x1: bout.x + portee * Math.cos(angle), y1: bout.y + portee * Math.sin(angle),
        hauteur: 60 + 50 * hasard(scene.coupLame * 5 + k), retard: .6 * passage * k / 6, duree: 460,
      });
    }
  },
  ecrasement(scene) {
    // Le bout de la queue s’abat : une grande explosion de lave, le sol qui se fend en étoile,
    // un cercle de geysers et des bombes tout autour.
    const points = pointsQueue(scene, scene.tempsCoup, 4);
    const { x, y } = points[points.length - 1];
    blesserZoneQueue(scene, x, y, rayonEcrasementQueue, forceEcrasementQueue);
    ajouterLave(scene, { type: "geyser", x, y, hauteur: 120, largeur: 26, retard: 0, duree: 1500 });
    ajouterLave(scene, { type: "impact", x, y: y - 10, angle: scene.visee, retard: 0, duree: 500 });
    for (let k = 0; k < 4; k++) {
      const angle = scene.visee + (k - 1.5) * .9;
      ajouterLave(scene, { type: "fissure", x, y, angle, longueur: 130 + 50 * hasard(scene.coupLame + k), retard: 0, duree: 1800 });
    }
    for (let k = 0; k < 6; k++) {
      const angle = k * Math.PI / 3 + hasard(scene.coupLame + k);
      ajouterLave(scene, {
        type: "geyser", x: x + 60 * Math.cos(angle), y: y + 40 * Math.sin(angle),
        hauteur: 50 + 30 * hasard(k * 7), largeur: 14, retard: 60 + 20 * k, duree: 1200,
      });
      ajouterLave(scene, {
        type: "bombe", x, y, x1: x + 170 * Math.cos(angle), y1: y + 120 * Math.sin(angle),
        hauteur: 90, retard: 0, duree: 520,
      });
    }
    secouerLaser(scene, 260, 14);
    if (!scene.decors?.mouvementReduit.matches) scene.arretImpact = Math.max(scene.arretImpact || 0, 70);
  },
};

// Le combo de la queue. Ses tranchants suivent la forme courbée de la queue, pas une ligne droite.
const choregraphieQueue = {
  coups: coupsQueue, repos: [0, 0], effets: effetsQueue, longueurVol: 0, miroir: true,
  segments: segmentsQueue, toucher: marquerCoupLangue,
};

function pointsQueue(scene, temps, morceaux = morceauxQueueDragon, longueur = longueurQueueDragon) {
  // Donne les points de la queue, de la main jusqu’au bout. Chaque morceau prend l’angle que la lame avait
  // un peu plus tôt : la queue traîne derrière le geste comme un fouet.
  const main = poseChoregraphie(scene, temps)[0];
  const points = [{ x: main.x, y: main.y }];
  const pas = longueur * main.portee / morceaux;
  let x = main.x;
  let y = main.y;
  for (let i = 0; i < morceaux; i++) {
    const retard = i * retardQueueDragon * morceauxQueueDragon / morceaux;
    const geste = anglesChoregraphie(scene, Math.max(0, temps - retard));
    // Au repos, la queue ondule doucement.
    const ondulation = .08 * Math.sin((scene.tempsSurvie || 0) / 180 + i * .5) * i / morceaux;
    const angle = scene.visee + geste.l0 + geste.tour + ondulation;
    x += pas * Math.cos(angle);
    y += pas * Math.sin(angle);
    points.push({ x, y });
  }
  return points;
}

function segmentsQueue(scene, debut, fin) {
  // Relève la forme de la queue toutes les 4 unités : chaque morceau devient un tranchant.
  const segments = [];
  const etapes = Math.max(1, Math.ceil((fin - debut) / 4));
  for (let e = 0; e <= etapes; e++) {
    const points = pointsQueue(scene, debut + (fin - debut) * e / etapes, 8);
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      segments.push({ x: a.x, y: a.y, angle: Math.atan2(b.y - a.y, b.x - a.x), longueur: Math.hypot(b.x - a.x, b.y - a.y) });
    }
  }
  return segments;
}

function blesserZoneQueue(scene, x, y, rayon, force) {
  // Blesse et enflamme tous les ennemis dans un cercle. Les boss encaissent moitié moins.
  const arme = scene.lameEquipee;
  const degats = degatsLame(scene) * force;
  for (const ennemi of [...scene.ennemis]) {
    if (ennemi.sousTerre) continue;
    const centre = ennemi.estBoss && ennemi.sprite && !ennemi.anubis ? ennemi.sprite : ennemi;
    const zone = zoneTouchee(ennemi);
    if (Math.hypot(centre.x - x, centre.y - y) > rayon + Math.max(zone.width, zone.height) / 2) continue;
    const impact = { angle: Math.atan2(centre.y - y, centre.x - x), id: "langue", direct: true };
    const elimine = blesserEnnemi(ennemi, ennemi.estBoss ? degats / 2 : degats, scene, true, impact);
    if (!elimine && arme?.incendie) enflammer(ennemi, arme.incendie);
  }
}

function exploserBombeQueue(scene, bombe) {
  // La bombe touche le sol : elle blesse autour d’elle et laisse un petit geyser.
  blesserZoneQueue(scene, bombe.x1, bombe.y1, rayonBombeQueue, forceBombeQueue);
  ajouterLave(scene, { type: "geyser", x: bombe.x1, y: bombe.y1, hauteur: 46, largeur: 14, retard: 0, duree: 1100 });
}

function dessinerBombeLave(scene, bombe, t) {
  // Une boule de lave vole en cloche vers son point de chute, avec son ombre au sol et une traînée de gouttes.
  for (let k = 3; k >= 0; k--) {
    const p = Math.max(0, t - k * .05);
    const x = bombe.x + (bombe.x1 - bombe.x) * p;
    const y = bombe.y + (bombe.y1 - bombe.y) * p - bombe.hauteur * 4 * p * (1 - p);
    const taille = k === 0 ? 12 : 8 - 2 * k;
    bloc(scene.etincelles, x, y, taille + 2, couleursLave[2], 1 - .2 * k);
    bloc(scene.etincelles, x, y, taille, couleursLave[k === 0 ? 4 : 3], 1 - .2 * k);
    if (k === 0) bloc(scene.etincelles, x - 2, y - 2, 4, couleursLave[5], 1);
  }
  const ombre = { x: bombe.x + (bombe.x1 - bombe.x) * t, y: bombe.y + (bombe.y1 - bombe.y) * t };
  bloc(scene.trace, ombre.x, ombre.y, 10, 0x000000, .25);
}

function dessinerQueue(g, points, temps, epaisseur = 1, clignote = false, garder = null) {
  // Dessine la queue morceau par morceau, de la main jusqu’au bout, en s’affinant : un contour sombre,
  // des écailles en chevrons qui se chevauchent sur le dos, un ventre de lave qui rougeoie entre les plaques,
  // et une rangée de piques. Un fer de roche bordé de lave termine la queue.
  // garder(i), s’il est donné, choisit les morceaux à dessiner : le gros plan sépare ceux devant et derrière le joueur.
  const n = points.length - 1;
  const largeurs = [];
  for (let i = 0; i <= n; i++) largeurs.push(epaisseur * (17 * (1 - i / n) ** .7 + 4));
  // Trois passes : le contour de toute la queue, puis le corps, puis les écailles par-dessus. Sinon le contour
  // d’un morceau recouvrirait les écailles du morceau précédent.
  for (const passe of ["contour", "corps", "ecailles"]) {
    for (let i = 0; i < n; i++) {
      if (garder && !garder(i)) continue;
      const a = points[i];
      const b = points[i + 1];
      const longueur = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const ux = (b.x - a.x) / longueur;
      const uy = (b.y - a.y) / longueur;
      // La normale (nx, ny) pointe vers le dos de la queue, du côté des piques.
      const nx = uy;
      const ny = -ux;
      for (let d = 0; d < longueur; d += 2) {
        const p = d / longueur;
        const x = a.x + (b.x - a.x) * p;
        const y = a.y + (b.y - a.y) * p;
        const largeur = largeurs[i] + (largeurs[i + 1] - largeurs[i]) * p;
        if (passe === "contour") {
          bloc(g, x, y, 2 * Math.round(largeur / 2) + 4, 0x140405, 1);
          continue;
        }
        if (passe === "corps") {
          // Le dos sombre, puis le ventre qui rougeoie et sa ligne de lave.
          bloc(g, x + nx * largeur * .15, y + ny * largeur * .15, 2 * Math.round(largeur * .4), 0x4a100e, 1);
          bloc(g, x - nx * largeur * .25, y - ny * largeur * .25, 2 * Math.round(largeur * .25), couleursLave[1], 1);
          bloc(g, x - nx * largeur * .3, y - ny * largeur * .3, 2, couleursLave[3], .8 + .2 * Math.sin(temps / 80 + i + p));
          continue;
        }
      }
      if (passe !== "ecailles") continue;
      // Deux chevrons d’écailles par morceau, pointés vers le bout : un bord clair, une fente de lave derrière.
      const largeur = largeurs[i];
      for (const p of [.25, .75]) {
        const cx = a.x + (b.x - a.x) * p;
        const cy = a.y + (b.y - a.y) * p;
        const lueur = clignote ? 1 : .75 + .25 * Math.sin(temps / 110 - i * .7 + p * 3);
        for (let o = -largeur / 2; o <= largeur * .3; o += 2) {
          const recul = Math.abs(o) * .7;
          const x = cx + nx * o - ux * recul;
          const y = cy + ny * o - uy * recul;
          bloc(g, x, y, 2, o > 0 ? 0x7a2618 : 0xa8452a, 1);
          bloc(g, x - ux * 2, y - uy * 2, 2, clignote ? couleursLave[5] : o < 0 ? couleursLave[4] : couleursLave[3], lueur);
          bloc(g, x - ux * 4, y - uy * 4, 2, 0x2a0808, 1);
        }
      }
      // Une pique sur le dos, un morceau sur deux : une corne sombre à pointe de braise, couchée vers le bout.
      if (i % 2 === 0 && i < n - 1) {
        const hauteur = Math.round(epaisseur * (10 * (1 - i / n) + 4));
        for (let h = 0; h <= hauteur; h += 2) {
          const base = largeur / 2 + h;
          const x = a.x + nx * base + ux * h * .8;
          const y = a.y + ny * base + uy * h * .8;
          const epais = h < hauteur * .4 ? 6 : h < hauteur * .8 ? 4 : 2;
          bloc(g, x, y, epais + 2, 0x140405, 1);
          bloc(g, x, y, epais, h > hauteur - 3 ? couleursLave[4] : 0x3a0d0c, 1);
        }
      }
    }
  }
  // Le fer au bout de la queue : une pointe de roche en losange, bordée de lave, qui luit.
  if (garder && !garder(n - 1)) return;
  const fin = points[n];
  const avant = points[n - 1];
  const longueur = Math.hypot(fin.x - avant.x, fin.y - avant.y) || 1;
  const ux = (fin.x - avant.x) / longueur;
  const uy = (fin.y - avant.y) / longueur;
  const taille = Math.round(18 * epaisseur);
  for (let d = -4; d < taille; d += 2) {
    const largeur = 2 * Math.round((d < taille * .3 ? d + 6 : (taille - d) * .6) * .5 + 1);
    bloc(g, fin.x + ux * d, fin.y + uy * d, largeur + 4, 0x140405, 1);
    bloc(g, fin.x + ux * d, fin.y + uy * d, largeur + 2, couleursLave[3], 1);
    bloc(g, fin.x + ux * d, fin.y + uy * d, Math.max(2, largeur - 2), 0x2a0808, 1);
  }
  bloc(g, fin.x + ux * taille, fin.y + uy * taille, 4, couleursLave[5], 1);
}

// La coulée : pendant chaque coup de fouet, le bout de la queue laisse au sol un ruban de lave qui refroidit lentement.
const dureeCouleeQueue = 4500; // En millisecondes, avant que la coulée ait disparu.
const pasCouleeQueue = 6; // Écart en pixels entre deux taches de la coulée.
const tachesCouleeQueue = 700; // Au plus. Les plus anciennes laissent leur place.

function deposerCouleeQueue(scene, bout) {
  // Pose des taches de lave tout le long du trajet du bout de la queue depuis l’image précédente,
  // seulement pendant les coupes (quand la queue frappe). Une goutte jaillit de temps en temps.
  const ultime = scene.ultime;
  const coup = coupChoregraphie(scene);
  const u = scene.tempsCoup / coup.duree;
  let frappe = false;
  for (const coupe of coup.coupes) {
    if (u >= coupe.de - .03 && u <= coupe.a + .08) frappe = true;
  }
  const avant = ultime.dernierBout;
  ultime.dernierBout = frappe ? { x: bout.x, y: bout.y } : null;
  if (!frappe || !avant) return;
  scene.couleeDragon ||= [];
  const coulee = scene.couleeDragon;
  const distance = Math.hypot(bout.x - avant.x, bout.y - avant.y);
  for (let d = 0; d < distance; d += pasCouleeQueue) {
    const p = d / distance;
    ultime.taches = (ultime.taches || 0) + 1;
    const graine = ultime.taches * 7;
    coulee.push({
      x: avant.x + (bout.x - avant.x) * p + 8 * (hasard(graine) - .5),
      y: avant.y + (bout.y - avant.y) * p + 8 * (hasard(graine + 1) - .5),
      taille: 8 + 16 * hasard(graine + 2) ** 2, age: 0, graine,
    });
    if (coulee.length > tachesCouleeQueue) coulee.shift();
    if (ultime.taches % 5 === 0) {
      ajouterLave(scene, { type: "goutte", x: coulee.at(-1).x, y: coulee.at(-1).y, vx: 50 * (hasard(graine + 3) - .5), retard: 0, duree: 900 });
    }
  }
}

function dessinerCouleeQueue(scene, delta) {
  // Dessine la coulée au sol : d’abord blanche et jaune, elle rougit, puis devient une croûte sombre qui s’efface.
  // Quelques bulles crèvent à sa surface tant qu’elle est chaude.
  const coulee = scene.couleeDragon;
  const sol = scene.trace;
  for (const tache of coulee) tache.age += delta;
  while (coulee.length && coulee[0].age > dureeCouleeQueue) coulee.shift();
  // Trois passes : les bords, puis le cœur, puis les reflets, pour que les taches se fondent en un seul ruban.
  for (const passe of [0, 1, 2]) {
    for (const tache of coulee) {
      const t = tache.age / dureeCouleeQueue;
      const alpha = Math.min(1, (1 - t) / .2);
      const taille = 2 * Math.round(tache.taille * (1 - .35 * t) / 2);
      if (passe === 0) bloc(sol, tache.x, tache.y, taille + 4, couleurRefroidie(t, false), alpha);
      else if (passe === 1) bloc(sol, tache.x, tache.y, taille, couleurRefroidie(t, true), alpha);
      else if (t < .15) bloc(sol, tache.x, tache.y, Math.max(2, taille - 8), couleursLave[5], 1);
      else if (t > .2 && t < .85 && hasard(tache.graine + 5) > .55) {
        // Des plaques de croûte se forment en refroidissant et grandissent.
        const croute = 2 * Math.round(1 + 2 * Math.min(1, (t - .2) / .3));
        bloc(sol, tache.x + 6 * (hasard(tache.graine + 6) - .5), tache.y + 6 * (hasard(tache.graine + 7) - .5), croute, couleursLave[0], alpha);
      } else if (t < .55 && hasard(tache.graine + Math.floor(tache.age / 160)) > .93) {
        bloc(sol, tache.x + 3, tache.y - 2, 4, couleursLave[4], 1);
      }
    }
  }
}
