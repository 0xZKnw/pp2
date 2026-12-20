// Le combo de la Langue de dragon : deux grandes coupes montantes et croisées, répétées de plus en plus vite.
// Chaque coupe part du sol derrière le joueur et remonte devant lui vers un côté, puis la suivante vers l’autre côté :
// leurs traînées de lave se croisent. Après douze coupes, un dernier coup remonte du sol et ouvre une fissure droite.
// Puis tout recommence lentement. Le mécanisme qui enchaîne les coups est dans choregraphie.js.

const reposLangue = [40, 40]; // Au repos, la pointe descend vers le sol devant le joueur.
const coupesLangue = 12; // Coupes croisées avant la Fissure.
const dureeLenteLangue = 800; // Durée de la première coupe, en unités de coup.
const dureeRapideLangue = 150; // Durée de la douzième coupe.
const forceCoupeLangue = 1.5; // Dégâts d’une coupe, en coups de lame : l’arme est lente à toucher, elle frappe fort.
const longueurFissureLangue = 440; // En pixels.
const demiLargeurFissureLangue = 30;
const dureeOuvertureFissure = 280; // Temps que met la fissure à s’ouvrir jusqu’au bout, en millisecondes.
// Couleurs de la lave, de la croûte froide au blanc brûlant : une case garde toujours la plus claire reçue.
const paletteLangue = [null, [40, 8, 6], [120, 18, 10], [205, 48, 16], [255, 120, 30], [255, 205, 80], [255, 248, 214]];
// Les mêmes couleurs pour les effets dessinés hors de la grille.
const couleursLave = [0x280806, 0x78120a, 0xcd3010, 0xff781e, 0xffcd50, 0xfff8d6];

function creerCoupsLangue() {
  // Construit les douze coupes, chacune plus rapide que la précédente, puis la Fissure.
  // Les angles sont en degrés par rapport à la cible : 0 devant, 90 vers le bas de l’écran (le sol), -90 vers le haut.
  // Pendant la frappe, la pointe file en ligne droite devant le joueur (voir « ligne » dans choregraphie.js) :
  // Croc de braise monte d’en bas près du joueur vers le haut au loin, Croc de cendre d’en bas au loin
  // vers le haut près du joueur. Leurs traînées se croisent en X à environ 140 px devant lui, sur la cible.
  const coups = [];
  for (let k = 0; k < coupesLangue; k++) {
    // La durée baisse un peu à chaque coupe : 800, 687, 590… jusqu’à 150.
    const duree = Math.round(dureeLenteLangue * (dureeRapideLangue / dureeLenteLangue) ** (k / (coupesLangue - 1)));
    if (k % 2 === 0) {
      coups.push({
        nom: "Croc de braise", duree, force: forceCoupeLangue, sens: [1, 1],
        // La première coupe part du repos. Les suivantes partent de la fin du Croc de cendre, en haut :
        // 285 est le même angle que -75, compté un tour plus loin, pour redescendre par l’arrière.
        depart: { l0: k === 0 ? reposLangue[0] : 285 },
        cles: [
          { u: .4, l0: 71, elan: -2, tour: 12 },
          { u: .6, l0: -25, elan: 6, fente: 1, tour: -15, mouvement: "frappe", ligne: [25, .7] },
          { u: 1, l0: -25, elan: 0, fente: 0, tour: -6 },
        ],
        coupes: [{ de: .4, a: .62, mains: [0] }],
        evenements: [{ u: .43, effet: "jaillir" }],
      });
    } else {
      coups.push({
        nom: "Croc de cendre", duree, force: forceCoupeLangue, sens: [-1, -1], depart: { l0: -25 },
        // La lame redescend devant le joueur jusqu’au sol, puis remonte vers le haut, près de lui.
        cles: [
          { u: .4, l0: 21, elan: -2, tour: -12 },
          { u: .6, l0: -75, elan: 6, fente: 1, tour: 15, mouvement: "frappe", ligne: [-25, .7] },
          { u: 1, l0: -75, elan: 0, fente: 0, tour: 6 },
        ],
        coupes: [{ de: .4, a: .62, mains: [0] }],
        evenements: [{ u: .43, effet: "jaillir" }],
      });
    }
  }
  coups.push({
    nom: "Fissure", duree: 1000, force: 2.5, sens: [1, 1], depart: { l0: 285 },
    // La lame passe derrière lui et vient se planter dans le sol à ses pieds : accroupi, il charge.
    // Puis il la remonte d’un seul geste : la pointe file droit vers le haut devant lui, et le sol s’ouvre vers la cible.
    cles: [
      { u: .25, l0: 98, elan: -3, tour: 10 },
      { u: .45, l0: 100, elan: -3, tour: 12 },
      { u: .6, l0: -62, elan: 10, fente: 1, tour: -12, mouvement: "frappe", ligne: [0, .5] },
      { u: .85, l0: -62, elan: 2, fente: 0, tour: -6 },
      { u: 1, l0: reposLangue[0], elan: 0, tour: 0 },
    ],
    coupes: [{ de: .45, a: .62, mains: [0] }],
    evenements: [{ u: .482, effet: "fissure" }],
  });
  return coups;
}

const coupsLangue = creerCoupsLangue();
completerCoups(coupsLangue, reposLangue);

function comboLangue(scene) {
  // Vrai quand la Langue de dragon suit son combo.
  return choregraphie(scene) === choregraphieLangue;
}

function chaleurLangue(scene) {
  // De 0 à la première coupe jusqu’à 1 à la dernière : la lave chauffe à mesure que le combo accélère.
  return Math.min(1, scene.coupCombo / (coupesLangue - 1));
}

const effetsLangue = {
  jaillir(scene) {
    // Des geysers de lave jaillissent du sol le long de l’arc, dans l’ordre où la lame passe.
    const coup = coupChoregraphie(scene);
    const duree = coup.duree;
    const coupe = coup.coupes[0];
    const longueur = longueurLame(scene);
    const chaleur = chaleurLangue(scene);
    // Temps réel du passage de la lame : la durée du coup en unités, ramenée au délai de l’arme.
    const passage = (coupe.a - coupe.de) * duree * scene.lameEquipee.delai / dureeCoup;
    // La pointe trace une diagonale : les geysers suivent cette ligne, sauf là où la lame passe près du joueur.
    for (let i = 0; i < 9; i++) {
      const lame = poseChoregraphie(scene, (coupe.de + (coupe.a - coupe.de) * i / 8) * duree)[0];
      if (lame.portee < .6) continue;
      const distance = .9 * longueur * lame.portee;
      ajouterLave(scene, {
        type: "geyser",
        x: lame.x + distance * Math.cos(lame.angle),
        y: lame.y + distance * Math.sin(lame.angle),
        hauteur: (38 + 26 * hasard(scene.coupLame * 7 + i)) * (1 + .5 * chaleur),
        largeur: 10 + 2 * Math.round(2 * chaleur),
        retard: .5 * passage * i / 8,
        duree: 1300,
      });
    }
    // Les premières coupes, lentes et lourdes, font trembler l’écran.
    if (chaleur < .5) secouerLaser(scene, 90, 3);
  },
  fissure(scene) {
    // Le sol s’ouvre droit devant : tout ce qui est sur la fissure est touché et projeté.
    const angle = scene.visee;
    const { x, y } = scene.joueur;
    const depart = { x: x + 30 * Math.cos(angle), y: y + 30 * Math.sin(angle) };
    const segments = [];
    for (const ecart of [-demiLargeurFissureLangue, 0, demiLargeurFissureLangue]) {
      segments.push({ x: depart.x - ecart * Math.sin(angle), y: depart.y + ecart * Math.cos(angle), angle, longueur: longueurFissureLangue });
    }
    scene.coupLame++;
    toucherEnnemis(scene, 0, 0, false, null, scene.joueur, 3, segments);
    ajouterLave(scene, { type: "fissure", x: depart.x, y: depart.y, angle, retard: 0, duree: 2800 });
    // Un mur de lave monte le long de la fissure (voir dessinerFissure). Deux grands geysers le dominent,
    // au milieu puis tout au bout.
    for (const part of [.45, 1]) {
      ajouterLave(scene, {
        type: "geyser",
        x: depart.x + part * longueurFissureLangue * Math.cos(angle),
        y: depart.y + part * longueurFissureLangue * Math.sin(angle),
        hauteur: part < 1 ? 100 : 150,
        largeur: part < 1 ? 20 : 26,
        retard: dureeOuvertureFissure * part,
        duree: part < 1 ? 1500 : 1800,
      });
    }
    secouerLaser(scene, 320, 14);
    if (!scene.decors?.mouvementReduit.matches) scene.arretImpact = Math.max(scene.arretImpact || 0, 70);
  },
};

// Le combo chorégraphié de la Langue de dragon.
const choregraphieLangue = {
  coups: coupsLangue, repos: reposLangue, effets: effetsLangue, longueurVol: 0, miroir: true, toucher: marquerCoupLangue,
};

function marquerCoupLangue(scene, ennemi) {
  // Chaque ennemi touché reçoit un éclat de lave. Le premier de chaque coupe fige le combat un instant
  // et secoue l’écran : on sent que le coup a porté.
  const centre = ennemi.estBoss && ennemi.sprite && !ennemi.anubis ? ennemi.sprite : ennemi;
  ajouterLave(scene, { type: "impact", x: centre.x, y: centre.y - 10, angle: scene.visee, retard: 0, duree: 420 });
  if (scene.dernierImpactLangue === scene.coupLame) return;
  scene.dernierImpactLangue = scene.coupLame;
  secouerLaser(scene, 110, 6);
  if (!scene.decors?.mouvementReduit.matches) scene.arretImpact = Math.max(scene.arretImpact || 0, 55);
}

function ajouterLave(scene, effet) {
  // Garde au plus quatre-vingts effets de lave. Les plus anciens laissent leur place.
  scene.laveDragon ||= [];
  if (scene.laveDragon.length >= 80) scene.laveDragon.shift();
  scene.laveDragon.push({ ...effet, age: 0, graine: (scene.coupLame || 0) * 31 + scene.laveDragon.length });
}

function dessinerLangue(scene) {
  // Dessine la traînée de lave de la lame sur une grille de gros pixels centrée sur le joueur.
  const temps = scene.tempsCoup;
  const duree = dureeCoupActuel(scene);
  const coup = coupChoregraphie(scene);
  const effets = preparerGrilleEffets(scene, "effetsLangue", scene.joueur.numero === 2 ? "langue-partenaire" : "langue-effets");
  const grille = effets.grille;
  const chaleur = chaleurLangue(scene);
  grille.fill(0);
  for (const coupe of coup.coupes) {
    const debut = coupe.de * duree;
    const fin = coupe.a * duree;
    if (temps < debut) continue;
    // La traînée refroidit après le passage : elle fonce, puis s’éteint en damier.
    const effacement = Math.min(1, Math.max(0, (temps - fin) / 260));
    if (effacement >= 1) continue;
    const niveau = 4 - Math.floor(4 * effacement);
    const fenetre = Math.max(120, .3 * duree);
    traineeLangue(scene, grille, Math.max(debut, Math.min(temps, fin) - fenetre), Math.min(temps, fin), niveau, effacement, chaleur);
    // Des gouttes de lave se détachent de la lame pendant le passage.
    if (temps < fin && hasard(temps * 1.3) < .5) {
      const lame = poseChoregraphie(scene, temps)[0];
      const part = .45 + .55 * hasard(temps * 7);
      const bout = part * longueurLame(scene) * lame.portee;
      ajouterLave(scene, {
        type: "goutte", x: lame.x + bout * Math.cos(lame.angle), y: lame.y + bout * Math.sin(lame.angle),
        vx: 60 * Math.cos(lame.angle) * hasard(temps * 3), retard: 0, duree: 700,
      });
    }
  }
  peindreGrilleEffets(scene, effets, paletteLangue);
}

function traineeLangue(scene, grille, debut, fin, niveau, effacement, chaleur) {
  // Remplit l’espace balayé par la lame : de la lave en fusion, blanche à la pointe, rouge sombre vers la garde.
  if (fin - debut < 1) return;
  const longueur = longueurLame(scene);
  let avant = null;
  for (let i = 0; i <= 16; i++) {
    const lame = poseChoregraphie(scene, debut + (fin - debut) * i / 16)[0];
    const dx = Math.cos(lame.angle);
    const dy = Math.sin(lame.angle);
    const visible = longueur * lame.portee;
    const position = {
      pointe: versGrille(scene, lame.x + (visible + 10) * dx, lame.y + (visible + 10) * dy),
      base: versGrille(scene, lame.x + .2 * visible * dx, lame.y + .2 * visible * dy),
    };
    if (avant) {
      const etapes = Math.max(1, Math.ceil(Math.hypot(position.pointe.x - avant.pointe.x, position.pointe.y - avant.pointe.y)));
      for (let k = 0; k < etapes; k++) {
        const m = k / etapes;
        const age = Math.min(1, 1 - (i - 1 + m) / 16 + effacement);
        bandeLangue(grille, {
          x: avant.pointe.x + (position.pointe.x - avant.pointe.x) * m,
          y: avant.pointe.y + (position.pointe.y - avant.pointe.y) * m,
        }, {
          x: avant.base.x + (position.base.x - avant.base.x) * m,
          y: avant.base.y + (position.base.y - avant.base.y) * m,
        }, age, niveau, chaleur);
      }
    }
    avant = position;
  }
}

function bandeLangue(grille, pointe, base, age, niveau, chaleur) {
  // Allume une position de la lame, de la pointe vers la garde : blanc, jaune, orange, rouge puis croûte.
  // Plus elle est ancienne, plus la bande raccourcit vers la pointe et refroidit.
  // Des veines de croûte sombre et des éclats brûlants dépendent de la case : ils restent en place.
  const longueur = Math.hypot(base.x - pointe.x, base.y - pointe.y);
  if (longueur === 0) return;
  const ux = (base.x - pointe.x) / longueur;
  const uy = (base.y - pointe.y) / longueur;
  const visible = Math.ceil(longueur * (1 - .55 * age));
  const refroidi = age > .75 ? 2 : age > .4 ? 1 : 0;
  for (let j = 0; j <= visible; j++) {
    const part = j / Math.max(1, visible);
    const x = Math.round(pointe.x + ux * j);
    const y = Math.round(pointe.y + uy * j);
    let couleur = part < .06 ? (chaleur > .35 ? 6 : 5) : part < .18 ? 5 : part < .42 ? 4 : part < .72 ? 3 : 2;
    const graine = x * 73 + y * 151;
    if (part > .1 && hasard(graine) < .09) couleur = Math.max(1, couleur - 2);
    else if (hasard(graine * 5) < .03 * (1 + chaleur)) couleur = 6;
    // La bande a de l’épaisseur de part et d’autre de la lame, surtout quand elle est fraîche.
    const epaisseur = age < .5 ? 2 : 1;
    for (let o = -epaisseur; o <= epaisseur; o++) {
      const bord = Math.abs(o) === epaisseur && epaisseur > 1 ? 1 : 0;
      allumer(grille, x - o * uy, y + o * ux, Math.max(1, couleur - refroidi - bord), age > .8 ? Math.min(niveau, 2) : niveau);
    }
  }
}

function rangerLangue(scene) {
  // Cache la traînée quand la Langue de dragon n’a plus son combo, par exemple sous Excalibur.
  scene.effetsLangue?.image.setVisible(false);
}

function animerLave(scene, delta) {
  // Fait vivre les effets de lave : gouttes, geysers, fissure et bombes. Les effets qui attendent leur tour restent cachés.
  // Une bombe qui éclate ajoute un geyser : on parcourt donc la liste à l’envers.
  // La coulée de la queue de dragon passe d’abord, sous les flaques et les geysers.
  if (scene.couleeDragon?.length) dessinerCouleeQueue(scene, delta);
  scene.laveDragon ||= [];
  const effets = scene.laveDragon;
  for (let i = effets.length - 1; i >= 0; i--) {
    const effet = effets[i];
    effet.age += delta;
    const t = (effet.age - effet.retard) / effet.duree;
    if (t >= 1) {
      // Une bombe de lave de la queue de dragon éclate en touchant le sol.
      if (effet.type === "bombe") exploserBombeQueue(scene, effet);
      effets.splice(effets.indexOf(effet), 1);
      continue;
    }
    if (t < 0) continue;
    if (effet.type === "bombe") dessinerBombeLave(scene, effet, t);
    else if (effet.type === "goutte") dessinerGoutteLave(scene, effet, t);
    else if (effet.type === "geyser") dessinerGeyser(scene, effet, t);
    else if (effet.type === "impact") dessinerImpactLave(scene, effet, t);
    else dessinerFissure(scene, effet, t);
  }
}

function couleurRefroidie(t, chaud) {
  // Couleur de la lave posée au sol à la fraction t de sa vie : elle passe du jaune au rouge, puis à la croûte.
  if (t < .3) return chaud ? couleursLave[4] : couleursLave[3];
  if (t < .6) return chaud ? couleursLave[3] : couleursLave[2];
  if (t < .8) return chaud ? couleursLave[2] : couleursLave[1];
  return couleursLave[0];
}

function dessinerGoutteLave(scene, goutte, t) {
  // Une goutte tombe de la lame vers le sol, puis s’étale en petite flaque qui refroidit.
  const chute = Math.min(1, t / .3);
  if (chute < 1) {
    const hauteur = 26 * (1 - chute * chute);
    bloc(scene.etincelles, goutte.x + goutte.vx * t, goutte.y + 26 - hauteur, 4, couleursLave[4], 1);
    bloc(scene.etincelles, goutte.x + goutte.vx * t, goutte.y + 26 - hauteur - 2, 2, couleursLave[5], 1);
    return;
  }
  const p = (t - .3) / .7;
  const x = goutte.x + goutte.vx * .3;
  const y = goutte.y + 26;
  bloc(scene.trace, x, y, 6, couleurRefroidie(p, false), 1 - p * p);
  bloc(scene.trace, x, y, 2, couleurRefroidie(p, true), 1 - p * p);
}

function dessinerGeyser(scene, geyser, t) {
  // Une colonne de lave jaillit du sol, crache des gouttes, retombe et laisse une flaque qui refroidit.
  const { x, y, hauteur, largeur, graine } = geyser;
  const sol = scene.trace;
  const air = scene.etincelles;
  // La flaque, aplatie comme vue de dessus, au bord irrégulier.
  const rayon = largeur * (.7 + .7 * Math.min(1, t * 5));
  const disparition = Math.max(0, (t - .8) / .2);
  for (let i = -rayon; i <= rayon; i += 4) {
    for (let j = -.55 * rayon; j <= .55 * rayon; j += 4) {
      const proche = Math.hypot(i / rayon, j / (.55 * rayon));
      const bord = .75 + .25 * hasard(graine + i * 7 + j * 13);
      if (proche > bord) continue;
      const coeur = proche < .5 && hasard(graine * 3 + i + j * 5) > .2;
      bloc(sol, x + i, y + j, 4, couleurRefroidie(t, coeur), 1 - disparition);
    }
  }
  // La colonne monte vite, tient un instant puis retombe. Elle s’affine vers le haut et ondule.
  let h = 0;
  if (t < .3) h = hauteur * (1 - (1 - Math.min(1, t / .12)) ** 3);
  else if (t < .55) h = hauteur * (1 - (t - .3) / .25);
  if (h > 2) {
    for (let d = 0; d < h; d += 2) {
      const haut = d / h;
      const onde = 1 + .25 * Math.sin(d / 4 + geyser.age / 45 + graine);
      const w = 2 * Math.round(largeur * (1 - .5 * haut) * onde / 2);
      const cx = x + 2 * Math.sin(d / 7 + geyser.age / 60 + graine);
      bloc(air, cx, y - d, w + 4, couleursLave[2], 1);
      bloc(air, cx, y - d, w, couleursLave[3], 1);
      bloc(air, cx, y - d, Math.max(2, 2 * Math.round(.45 * w / 2)), couleursLave[4], 1);
      if (t < .3 && haut < .6) bloc(air, cx, y - d, Math.max(2, 2 * Math.round(.12 * w)), couleursLave[5], 1);
    }
    // En haut, la lave s’épanouit en gerbe de bulles qui s’écartent.
    const ouverture = .5 + Math.min(1, t * 4);
    for (let k = 0; k < 7; k++) {
      const a = k * 2 * Math.PI / 7 + graine;
      const r = .45 * largeur * ouverture * (.7 + .5 * hasard(graine + k));
      const taille = 2 * Math.round(2 + 2 * hasard(graine * 3 + k));
      bloc(air, x + r * Math.cos(a), y - h + .6 * r * Math.sin(a), taille + 2, couleursLave[2], 1);
      bloc(air, x + r * Math.cos(a), y - h + .6 * r * Math.sin(a), taille, couleursLave[k % 3 ? 3 : 4], 1);
    }
    bloc(air, x, y - h, 2 * Math.round(.3 * largeur), couleursLave[5], 1);
  }
  // Au pied, une couronne d’éclaboussures s’ouvre quand la colonne sort du sol.
  if (t < .3) {
    const couronne = largeur * (.6 + 2.5 * t);
    for (let k = 0; k < 10; k++) {
      const a = k * Math.PI / 5;
      bloc(air, x + couronne * Math.cos(a), y + .5 * couronne * Math.sin(a) - 6 * Math.sin(Math.PI * t / .3), 4, couleursLave[k % 2 ? 3 : 4], 1 - t / .3);
    }
  }
  // Huit gouttes jetées par la colonne : elles montent, retombent et disparaissent au sol.
  const secondes = (t - .08) * geyser.duree / 1000;
  if (secondes > 0) {
    for (let k = 0; k < 8; k++) {
      const vx = 160 * (hasard(graine + k * 3) - .5);
      const vy = 120 + 140 * hasard(graine + k * 5);
      const altitude = .7 * hauteur + vy * secondes - 500 * secondes * secondes;
      if (altitude < 0) continue;
      const gx = x + vx * secondes;
      bloc(air, gx, y - altitude, 4, couleursLave[3], 1);
      bloc(air, gx, y - altitude, 2, couleursLave[5], 1);
    }
  }
  // Des braises montent de la flaque encore chaude.
  if (t > .2 && t < .8) {
    for (let k = 0; k < 3; k++) {
      const vie = ((t - .2) * 3 + hasard(graine + k)) % 1;
      bloc(air, x + 12 * (hasard(graine * 7 + k) - .5) + 4 * Math.sin(vie * 6), y - 50 * vie, 2, couleursLave[k % 2 ? 4 : 3], 1 - vie);
    }
  }
}

function dessinerFissure(scene, fissure, t) {
  // La fissure s’ouvre de la lame jusqu’au bout, pleine de lave brûlante, puis refroidit en croûte veinée.
  // Une fissure peut être plus courte que celle du coup final, comme celles de l’écrasement de la queue.
  const { x, y, angle, graine } = fissure;
  const longueur = fissure.longueur || longueurFissureLangue;
  const sol = scene.trace;
  const air = scene.etincelles;
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const ouvert = longueur * Math.min(1, fissure.age / dureeOuvertureFissure) ** .7;
  const disparition = Math.max(0, (t - .85) / .15);
  let avant = { x, y };
  for (let d = 12; d <= ouvert; d += 12) {
    // Le tracé fait des zigzags, toujours les mêmes pour une même fissure.
    const ecart = 14 * (hasard(graine + d) - .5) * Math.min(1, d / 60);
    const point = { x: x + d * dx - ecart * dy, y: y + d * dy + ecart * dx };
    // Le bord vient de s’ouvrir : il reste blanc un court instant.
    const jeunesse = Math.max(0, 1 - (fissure.age - dureeOuvertureFissure * d / longueur) / 160);
    const largeur = 2 * Math.round(5 + 2 * Math.sin(d / 37) + 3 * (1 - t));
    for (let p = 0; p <= 1; p += .25) {
      const px = avant.x + (point.x - avant.x) * p;
      const py = avant.y + (point.y - avant.y) * p;
      // Bord de roche noire, lave rouge, puis un cœur jaune ou blanc tant qu’elle est fraîche.
      bloc(sol, px, py, largeur + 10, couleursLave[0], 1 - disparition);
      bloc(sol, px, py, largeur + 2, t < .5 ? couleursLave[3] : couleurRefroidie(t, false), 1 - disparition);
      bloc(sol, px, py, Math.max(2, largeur - 4), jeunesse > 0 || t < .25 ? couleursLave[5] : couleurRefroidie(t, true), 1 - disparition);
    }
    // Une petite crevasse part sur le côté, un point sur quatre.
    if (d % 48 === 0) {
      const branche = angle + (hasard(graine + d * 3) < .5 ? 1 : -1) * (.6 + .5 * hasard(d));
      const taille = 18 + 22 * hasard(graine + d * 5);
      for (let b = 0; b < taille; b += 3) {
        bloc(sol, point.x + b * Math.cos(branche), point.y + b * Math.sin(branche), 4, couleursLave[0], 1 - disparition);
        bloc(sol, point.x + b * Math.cos(branche), point.y + b * Math.sin(branche), 2, couleurRefroidie(t + .15, true), 1 - disparition);
      }
    }
    // Le mur de lave : une colonne jaillit à chaque point quand la fissure l’atteint, puis retombe.
    const local = fissure.age - dureeOuvertureFissure * d / longueur;
    if (local > 0 && local < 700) {
      const elan = local < 110 ? local / 110 : Math.max(0, 1 - (local - 110) / 590);
      const haut = 70 * elan * (.5 + .5 * hasard(graine + d * 3)) * (1 + .3 * Math.sin(d / 9 + fissure.age / 80));
      for (let pas = 0; pas < 12; pas += 4) {
        const cx = avant.x + (point.x - avant.x) * pas / 12;
        const cy = avant.y + (point.y - avant.y) * pas / 12;
        for (let h = 0; h < haut; h += 3) {
          const chaud = h < .5 * haut;
          bloc(air, cx, cy - h, 8, couleursLave[2], 1);
          bloc(air, cx, cy - h, 4, chaud ? couleursLave[4] : couleursLave[3], 1);
          if (chaud && local < 300) bloc(air, cx, cy - h, 2, couleursLave[5], 1);
        }
        // Le sommet du mur éclabousse.
        if (haut > 6) bloc(air, cx + 4 * Math.sin(d + pas), cy - haut - 4 * hasard(d + pas), 4, couleursLave[4], 1);
      }
    }
    // Des bulles crèvent à la surface de la lave tant qu’elle est chaude.
    const bulle = (fissure.age / 300 + hasard(graine + d * 11)) % 1;
    if (t < .6 && bulle < .35) bloc(sol, point.x, point.y, 2 * Math.round(1 + 4 * bulle), couleursLave[5], 1 - bulle / .35);
    // Une lueur chaude flotte au-dessus de la lave fraîche, et des braises s’en échappent.
    if (t < .5) {
      bloc(air, point.x, point.y - 4, largeur + 14, couleursLave[3], .18 * (1 - 2 * t));
      const vie = (fissure.age / 700 + hasard(graine + d * 9)) % 1;
      bloc(air, point.x + 6 * Math.sin(vie * 7 + d), point.y - 40 * vie, 2, couleursLave[vie < .5 ? 4 : 3], 1 - vie);
    }
    avant = point;
  }
  // La tête de la fissure brille pendant qu’elle s’ouvre.
  if (ouvert < longueur) {
    bloc(air, avant.x, avant.y, 14, couleursLave[4], 1);
    bloc(air, avant.x, avant.y, 8, couleursLave[5], 1);
  }
}

function dessinerImpactLave(scene, impact, t) {
  // L’éclat d’un coup sur un ennemi : un cœur blanc, huit traits de lumière, puis des gouttes de lave projetées.
  const { x, y, graine } = impact;
  const g = scene.etincelles;
  if (t < .3) {
    const p = t / .3;
    bloc(g, x, y, 2 * Math.round(10 * (1 - p)) + 4, couleursLave[4], 1);
    bloc(g, x, y, 2 * Math.round(6 * (1 - p)) + 2, couleursLave[5], 1);
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4 + hasard(graine) * .4;
      const longueur = (k % 2 ? 18 : 32) * (.4 + p);
      for (let d = 6 * p; d < longueur; d += 3) {
        bloc(g, x + d * Math.cos(a), y + .7 * d * Math.sin(a), d < .5 * longueur ? 4 : 2, d < .5 * longueur ? couleursLave[5] : couleursLave[4], 1 - p);
      }
    }
  }
  // Un anneau de lave s’ouvre autour de la cible.
  const rayon = 10 + 30 * Math.min(1, t * 2);
  for (let k = 0; k < 16; k++) {
    const a = k * Math.PI / 8;
    bloc(g, x + rayon * Math.cos(a), y + .6 * rayon * Math.sin(a), 4, couleursLave[k % 2 ? 3 : 4], 1 - t);
  }
  // Des gouttes partent vers l’arrière de la cible et retombent.
  for (let k = 0; k < 6; k++) {
    const a = impact.angle + (hasard(graine + k) - .5) * 1.6;
    const vitesse = 70 + 60 * hasard(graine * 3 + k);
    const d = vitesse * t;
    const saut = 30 * Math.sin(Math.PI * Math.min(1, t * 1.4));
    bloc(g, x + d * Math.cos(a), y + d * Math.sin(a) - saut, 4, couleursLave[3], 1 - t);
    bloc(g, x + d * Math.cos(a), y + d * Math.sin(a) - saut, 2, couleursLave[5], 1 - t);
  }
}
