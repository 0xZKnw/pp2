// Le combo de la Lame du chaos : six gestes amples et légers qui s’enchaînent sans s’arrêter.
// Chaque coup part de la pose où le précédent a fini. La lame laisse une grande traînée de vide étoilé.
// Le mécanisme qui enchaîne les coups est dans choregraphie.js.

const reposChaos = [-30, 30];
const porteeEtoileChaos = 340; // Distance parcourue par l’étoile filante du quatrième coup, en pixels.
const rayonCroissantChaos = 170; // Portée du croissant de lune du deuxième coup, en pixels.
const rayonGalaxieChaos = 185; // Rayon de la galaxie du dernier coup, en pixels.
// Couleurs de la traînée, de la plus sombre à la plus claire : une case garde toujours la plus claire reçue.
const paletteChaos = [null, [8, 5, 20], [30, 10, 58], [84, 32, 150], [176, 92, 255], [150, 230, 255], [255, 255, 255]];
// Les mêmes couleurs pour les effets dessinés hors de la grille.
const couleursChaos = [0x080514, 0x1e0a3a, 0x542096, 0xb05cff, 0x96e6ff, 0xffffff];

const coupsChaos = [
  {
    nom: "Comète", duree: 400, force: 1, sens: [1, 1],
    // Un long revers qui monte en diagonale.
    cles: [
      { u: .22, l0: -120, elan: -1, tour: -10 },
      { u: .62, l0: 75, elan: 4, fente: 1, tour: 15 },
      { u: 1, l0: 60, elan: 0, fente: 0, tour: 0 },
    ],
    coupes: [{ de: .24, a: .62, mains: [0] }],
  },
  {
    nom: "Croissant", duree: 440, force: 1, sens: [-1, -1], depart: { l0: 60 },
    // Le retour du revers, avec un demi-tour du buste : un croissant de lune reste suspendu devant le joueur.
    cles: [
      { u: .2, l0: 95, tour: 20 },
      { u: .62, l0: -140, elan: 3, fente: 1, tour: -45 },
      { u: 1, l0: -120, elan: 0, fente: 0, tour: -20 },
    ],
    coupes: [{ de: .2, a: .62, mains: [0] }],
    evenements: [{ u: .6, effet: "croissant" }],
  },
  {
    nom: "Pirouette", duree: 600, force: 1.1, sens: [1, 1], depart: { l0: -120, tour: -20 },
    // Le joueur tourne sur lui-même, lame tendue sur le côté : des étoiles s’envolent autour de lui.
    cles: [
      { u: .15, l0: 80, tour: -20 },
      { u: .7, mouvement: "lineaire", tour: 380, fente: 1 },
      { u: 1, l0: 30, tour: 360, fente: 0 },
    ],
    coupes: [{ de: .15, a: .72, mains: [0] }],
    evenements: [{ u: .45, effet: "poussiere" }],
  },
  {
    nom: "Étoile filante", duree: 460, force: 1, sens: [1, 1], depart: { l0: 30 },
    // Une longue fente : une étoile part de la pointe et file droit devant.
    cles: [
      { u: .25, l0: -10, elan: -4, tour: -10 },
      { u: .45, l0: 0, elan: 12, fente: 1, tour: 0 },
      { u: 1, l0: -40, elan: 0, fente: 0 },
    ],
    coupes: [{ de: .25, a: .5, mains: [0] }],
    evenements: [{ u: .42, effet: "etoile" }],
  },
  {
    nom: "Arabesque", duree: 620, force: .8, sens: [1, 1], depart: { l0: -40 },
    // Deux courbes liées en S, aller puis retour. La seconde peut toucher de nouveau.
    cles: [
      { u: .15, l0: -125 },
      { u: .45, l0: 110, elan: 3, fente: 1, tour: 20 },
      { u: .75, l0: -100, tour: -20 },
      { u: 1, l0: -60, elan: 0, fente: 0, tour: 0 },
    ],
    coupes: [{ de: .15, a: .45, mains: [0] }, { de: .45, a: .75, mains: [0], nouveau: true }],
  },
  {
    nom: "Voie lactée", duree: 820, force: 2, sens: [1, 1], depart: { l0: -60 },
    // La lame passe derrière le joueur puis décrit un immense arc : une galaxie éclate et projette.
    cles: [
      { u: .3, l0: -200, elan: -2, tour: -30 },
      { u: .58, l0: 130, elan: 8, fente: 1, tour: 30 },
      { u: 1, l0: reposChaos[0], elan: 0, fente: 0, tour: 0 },
    ],
    coupes: [{ de: .3, a: .6, mains: [0] }],
    evenements: [{ u: .55, effet: "galaxie" }],
  },
];

completerCoups(coupsChaos, reposChaos);

function comboChaos(scene) {
  // Vrai quand la Lame du chaos suit son combo.
  return choregraphie(scene) === choregraphieChaos;
}

const effetsChaos = {
  croissant(scene) {
    // Un croissant de lune reste devant le joueur et tranche tout l’arc devant lui.
    const angle = scene.visee;
    const { x, y } = scene.joueur;
    const segments = [];
    for (let i = -5; i <= 5; i++) segments.push({ x, y, angle: angle + i * 18 * degre, longueur: rayonCroissantChaos });
    scene.coupLame++;
    toucherEnnemis(scene, 0, 0, false, null, scene.joueur, .6, segments);
    ajouterAstre(scene, "croissant", x, y, angle, 520);
  },
  poussiere(scene) {
    // Des étoiles s’envolent tout autour du joueur.
    ajouterAstre(scene, "poussiere", scene.joueur.x, scene.joueur.y, scene.visee, 700);
  },
  etoile(scene) {
    // L’étoile file droit devant : tout ce qui est sur sa route, sur 40 px de large, est touché.
    const angle = scene.visee;
    const { x, y } = scene.joueur;
    const segments = [];
    for (const ecart of [-20, 0, 20]) {
      segments.push({ x: x - ecart * Math.sin(angle), y: y + ecart * Math.cos(angle), angle, longueur: porteeEtoileChaos });
    }
    scene.coupLame++;
    toucherEnnemis(scene, 0, 0, false, null, scene.joueur, .9, segments);
    ajouterAstre(scene, "etoile", x, y, angle, 420);
  },
  galaxie(scene) {
    // Une galaxie tourne et s’étend autour du joueur, puis tout le disque est touché.
    const { x, y } = scene.joueur;
    scene.coupLame++;
    toucherEnnemis(scene, 0, 0, false, null, scene.joueur, 1, segmentsRayonnants(x, y, rayonGalaxieChaos, 24));
    ajouterAstre(scene, "galaxie", x, y, scene.visee, 800);
    secouerLaser(scene, 160, 8);
  },
};

// Le combo chorégraphié de la Lame du chaos.
const choregraphieChaos = { coups: coupsChaos, repos: reposChaos, effets: effetsChaos, longueurVol: 0 };

function ajouterAstre(scene, type, x, y, angle, duree) {
  // Garde au plus vingt effets d’astres. Les plus anciens laissent leur place.
  scene.astresChaos ||= [];
  if (scene.astresChaos.length >= 20) scene.astresChaos.shift();
  scene.astresChaos.push({ type, x, y, angle, duree, age: 0, graine: scene.coupLame });
}

function dessinerChaos(scene) {
  // Dessine la traînée de vide étoilé de la lame sur une grille de gros pixels centrée sur le joueur.
  const temps = scene.tempsCoup;
  const duree = dureeCoupActuel(scene);
  const coup = coupChoregraphie(scene);
  const effets = preparerGrilleEffets(scene, "effetsChaos", scene.joueur.numero === 2 ? "chaos-partenaire" : "chaos-effets");
  const grille = effets.grille;
  grille.fill(0);
  for (const coupe of coup.coupes) {
    const debut = coupe.de * duree;
    const fin = coupe.a * duree;
    if (temps < debut) continue;
    // La traînée garde une longue queue, puis s’éteint en damier après la fin du passage.
    const effacement = Math.min(1, Math.max(0, (temps - fin) / 220));
    if (effacement >= 1) continue;
    const niveau = 4 - Math.floor(4 * effacement);
    traineeChaos(scene, grille, Math.max(debut, Math.min(temps, fin) - 230), Math.min(temps, fin), niveau);
    // Des étoiles se détachent de la pointe pendant le passage.
    if (temps < fin && hasard(temps) < .4) {
      const lame = poseChoregraphie(scene, temps)[0];
      const bout = longueurLame(scene);
      ajouterAstre(scene, "eclat", lame.x + bout * Math.cos(lame.angle), lame.y + bout * Math.sin(lame.angle), lame.angle, 500);
    }
  }
  peindreGrilleEffets(scene, effets, paletteChaos);
}

function traineeChaos(scene, grille, debut, fin, niveau) {
  // Remplit l’espace balayé par la lame entière : un ruban noir bordé de violet, semé d’étoiles.
  if (fin - debut < 1) return;
  const longueur = longueurLame(scene);
  let avant = null;
  for (let i = 0; i <= 16; i++) {
    const lame = poseChoregraphie(scene, debut + (fin - debut) * i / 16)[0];
    const dx = Math.cos(lame.angle);
    const dy = Math.sin(lame.angle);
    const position = {
      pointe: versGrille(scene, lame.x + (longueur + 8) * dx, lame.y + (longueur + 8) * dy),
      base: versGrille(scene, lame.x + .15 * longueur * dx, lame.y + .15 * longueur * dy),
    };
    if (avant) {
      const etapes = Math.max(1, Math.ceil(Math.hypot(position.pointe.x - avant.pointe.x, position.pointe.y - avant.pointe.y)));
      for (let k = 0; k < etapes; k++) {
        const m = k / etapes;
        const age = 1 - (i - 1 + m) / 16;
        bandeChaos(grille, {
          x: avant.pointe.x + (position.pointe.x - avant.pointe.x) * m,
          y: avant.pointe.y + (position.pointe.y - avant.pointe.y) * m,
        }, {
          x: avant.base.x + (position.base.x - avant.base.x) * m,
          y: avant.base.y + (position.base.y - avant.base.y) * m,
        }, age, niveau, scene.tempsCoup);
      }
    }
    avant = position;
  }
}

function bandeChaos(grille, pointe, base, age, niveau, temps) {
  // Allume une position de la lame : un liseré lumineux au bord, puis du vide noir où brillent des étoiles fixes.
  // Plus elle est ancienne, plus la bande raccourcit vers la pointe et plus le liseré s’assombrit.
  const longueur = Math.hypot(base.x - pointe.x, base.y - pointe.y);
  if (longueur === 0) return;
  const ux = (base.x - pointe.x) / longueur;
  const uy = (base.y - pointe.y) / longueur;
  const visible = Math.ceil(longueur * (1 - .45 * age));
  for (let j = 0; j <= visible; j++) {
    const part = j / Math.max(1, visible);
    const x = Math.round(pointe.x + ux * j);
    const y = Math.round(pointe.y + uy * j);
    let couleur = part < .07 ? 4 : part < .14 ? 3 : part > .9 ? 2 : 1;
    if (age > .5 && couleur > 2) couleur--;
    // Les étoiles dépendent de la case : elles restent en place et scintillent doucement.
    const graine = x * 73 + y * 151;
    if (couleur === 1 && hasard(graine) < .045) {
      couleur = hasard(graine * 3 + Math.floor(temps / 70)) < .7 ? 6 : 5;
    }
    allumer(grille, x, y, couleur, age > .75 ? Math.min(niveau, 2) : niveau);
  }
}

function rangerChaos(scene) {
  // Cache la traînée quand la Lame du chaos n’a plus son combo, par exemple sous Excalibur.
  scene.effetsChaos?.image.setVisible(false);
}

function etoileChaos(g, x, y, taille, couleur, alpha) {
  // Une étoile à quatre branches : un cœur blanc et des branches de la couleur donnée.
  bloc(g, x, y, 4, 0xffffff, alpha);
  for (let k = 1; k <= taille; k++) {
    const t = k > taille / 2 ? 2 : 4;
    bloc(g, x + 2 * k, y, t, couleur, alpha);
    bloc(g, x - 2 * k, y, t, couleur, alpha);
    bloc(g, x, y + 2 * k, t, couleur, alpha);
    bloc(g, x, y - 2 * k, t, couleur, alpha);
  }
}

function animerAstres(scene, delta) {
  // Fait vivre les effets d’astres : éclats, croissant de lune, étoile filante, poussière et galaxie.
  const astres = scene.astresChaos;
  const g = scene.etincelles;
  for (let i = astres.length - 1; i >= 0; i--) {
    const astre = astres[i];
    astre.age += delta;
    const t = astre.age / astre.duree;
    if (t >= 1) {
      astres.splice(i, 1);
      continue;
    }
    dessinerAstre(g, astre, t);
  }
}

function dessinerAstre(g, astre, t) {
  // Dessine un effet d’astre à la fraction t de sa vie.
  const { x, y, angle, graine } = astre;
  const alpha = 1 - t * t;
  if (astre.type === "eclat") {
    // Une petite étoile qui dérive doucement et s’éteint.
    const derive = 30 * t;
    etoileChaos(g, x + derive * Math.cos(angle + 1.2), y + derive * Math.sin(angle + 1.2) - 10 * t, t < .3 ? 2 : 1, couleursChaos[3 + (graine % 2)], alpha);
    return;
  }
  if (astre.type === "croissant") {
    // Un croissant de lune noir bordé de violet, plus épais au milieu, semé d’étoiles.
    const distance = 70 + 30 * t;
    for (let a = -95; a <= 95; a += 3) {
      const r = a * degre;
      const epaisseur = 2 * Math.round(12 * Math.cos(r * .95) * (1 - .4 * t));
      if (epaisseur <= 0) continue;
      const px = x + distance * Math.cos(angle + r);
      const py = y + distance * Math.sin(angle + r);
      bloc(g, px, py, epaisseur + 4, couleursChaos[3], alpha);
      bloc(g, px, py, epaisseur, couleursChaos[0], alpha);
      if (hasard(a + graine) < .15) bloc(g, px, py, 2, couleursChaos[5], alpha);
    }
    return;
  }
  if (astre.type === "etoile") {
    // L’étoile file en ralentissant, suivie d’une queue de vide étoilé.
    const avance = porteeEtoileChaos * (1 - (1 - Math.min(1, t * 1.6)) ** 2);
    const tete = { x: x + avance * Math.cos(angle), y: y + avance * Math.sin(angle) };
    for (let d = 0; d < Math.min(avance, 160); d += 3) {
      const p = d / 160;
      const px = tete.x - d * Math.cos(angle);
      const py = tete.y - d * Math.sin(angle);
      const largeur = 2 * Math.round(5 * (1 - p));
      if (largeur > 0) {
        bloc(g, px, py, largeur + 4, couleursChaos[2], alpha * (1 - p));
        bloc(g, px, py, largeur, couleursChaos[0], alpha * (1 - p));
      }
      if (hasard(d + graine) < .12) bloc(g, px + 6 * (hasard(d * 3) - .5), py + 6 * (hasard(d * 5) - .5), 2, couleursChaos[5], alpha * (1 - p));
    }
    etoileChaos(g, tete.x, tete.y, 5, couleursChaos[4], alpha);
    return;
  }
  if (astre.type === "poussiere") {
    // Douze étoiles partent en spirale autour du joueur.
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6 + 2 * t;
      const r = 40 + 110 * t;
      etoileChaos(g, x + r * Math.cos(a), y + r * Math.sin(a), 3 - Math.floor(2 * t), couleursChaos[i % 2 ? 4 : 3], alpha);
    }
    return;
  }
  // Galaxie : deux bras de spirale qui tournent en s’étendant, autour d’un cœur lumineux.
  const etendue = rayonGalaxieChaos * (1 - (1 - Math.min(1, t * 2)) ** 3);
  for (let bras = 0; bras < 2; bras++) {
    for (let k = 0; k < 60; k++) {
      const p = k / 60;
      const a = bras * Math.PI + 4 * p + 3 * t;
      const r = etendue * p;
      const px = x + r * Math.cos(a);
      const py = y + .8 * r * Math.sin(a);
      bloc(g, px, py, 2 * Math.round(6 * (1 - p) + 2), couleursChaos[1], alpha);
      bloc(g, px, py, 2 * Math.round(3 * (1 - p) + 1), couleursChaos[p < .3 ? 4 : 3], alpha);
      if (k % 7 === 0) etoileChaos(g, px, py, 2, couleursChaos[4], alpha);
    }
  }
  if (t < .3) etoileChaos(g, x, y, Math.round(10 * (1 - t / .3)), couleursChaos[4], 1 - t / .3);
}
