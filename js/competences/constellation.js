// Constellation, l’ultime de la Lame du chaos. Quatre temps :
// 1. Gros plan : le joueur lève la lame vers un ciel étoilé.
// 2. Bonds : le temps se fige, le monde s’assombrit. La caméra recule pour montrer toute la scène.
//    Le joueur va chercher les ennemis les plus éloignés tout autour de lui et les relie par des fils de lumière :
//    ils forment une figure fermée. Sans assez d’ennemis, il trace un pentagone autour de lui.
// 3. Rengainage : la caméra revient sur lui. Il rengaine lentement sa lame. Au déclic, éclair blanc.
// 4. Explosion : le temps reprend. Les fils explosent l’un après l’autre, avec une colonne de lumière par étoile,
//    puis une explosion cosmique remplit toute la figure : tout ce qui est à l’intérieur est touché.
const secteursConstellation = 8; // Le tour du joueur est coupé en 8 parts : une étoile au plus par part.
const dureeSautConstellation = 110; // En millisecondes par bond.
const dureeRengaineConstellation = 700;
const delaiChaineConstellation = 70; // Temps entre l’explosion de deux fils qui se suivent.
const demiLargeurConstellation = 75; // Tout ennemi à cette distance d’un fil est touché.
const forceConstellation = 20; // Dégâts de l’explosion, en coups de lame. Les ennemis non boss meurent dans tous les cas.
const forceConstellationBoss = 4;
const rayonEtoileConstellation = 230; // Rayon du pentagone tracé quand il n’y a pas assez d’ennemis.
const dureeExplosionInterieure = 700;
const zoomRengaineConstellation = 1.6;

function lancerConstellation(scene) {
  // Fige le combat, choisit le chemin d’étoile en étoile et ouvre le gros plan.
  const joueur = scene.joueur;
  const camera = scene.cameras.main;
  const depart = { x: joueur.x, y: joueur.y };
  const figure = cheminConstellation(scene, depart);
  // Le joueur rejoint la première étoile, fait tout le tour, referme la figure, puis revient au centre.
  const points = [depart, ...figure, figure[0], depart];
  // La caméra des bonds montre tout le chemin, avec une marge, sans trop dézoomer.
  let gauche = depart.x;
  let droite = depart.x;
  let haut = depart.y;
  let bas = depart.y;
  for (const point of points) {
    gauche = Math.min(gauche, point.x);
    droite = Math.max(droite, point.x);
    haut = Math.min(haut, point.y);
    bas = Math.max(bas, point.y);
  }
  const zoomBonds = Math.max(.6, Math.min(camera.zoom, camera.width / (droite - gauche + 280), camera.height / (bas - haut + 220)));
  scene.dashRestant = 0;
  scene.ultime = {
    arme: "chaos", phase: "gros-plan", age: 0, zoom: camera.zoom, depart, points, figure,
    centreFigure: centreDe(figure), interieur: false,
    centre: { x: (gauche + droite) / 2, y: (haut + bas) / 2 }, zoomBonds,
    decalage: { x: camera.followOffset.x, y: camera.followOffset.y },
    segment: 0, trace: 0, direction: scene.visee, arrivees: [], touches: new Set(), explose: 0,
  };
  rangerChaos(scene);
  for (const entaille of scene.entailles) entaille.setVisible(false);
  scene.voileUnique ||= scene.add.graphics().setScrollFactor(0).setDepth(2.6);
  ouvrirGrosPlan(scene, "Constellation", "chaos");
  noteBoss(scene, 330, 1, .2, 0, "sine", 660);
  noteBoss(scene, 990, .6, .06, .2, "triangle", 1320);
}

function cheminConstellation(scene, depart) {
  // Dans chacune des 8 parts du tour, garde l’ennemi visible le plus éloigné du joueur.
  // Rangées dans l’ordre du tour, ces étoiles forment une figure fermée autour de lui.
  // Avec moins de trois étoiles, le joueur trace un pentagone autour de lui.
  const vue = scene.cameras.main.worldView;
  const plusLoin = [];
  for (const ennemi of scene.ennemis) {
    if (ennemi.sousTerre) continue;
    const centre = ennemi.estBoss && ennemi.sprite && !ennemi.anubis ? ennemi.sprite : ennemi;
    if (!vue.contains(centre.x, centre.y)) continue;
    const angle = Math.atan2(centre.y - depart.y, centre.x - depart.x);
    // L’angle va de -π à π : on le ramène entre 0 et 1 pour trouver sa part du tour.
    const part = Math.floor((angle + Math.PI) / (2 * Math.PI) * secteursConstellation) % secteursConstellation;
    const distance = Math.hypot(centre.x - depart.x, centre.y - depart.y);
    if (!plusLoin[part] || distance > plusLoin[part].distance) plusLoin[part] = { x: centre.x, y: centre.y, distance };
  }
  let tour = plusLoin.filter(Boolean).map(point => ({ x: point.x, y: point.y }));
  if (tour.length < 3) {
    tour = [];
    for (let k = 0; k < 5; k++) {
      const angle = -Math.PI / 2 + k * 2 * Math.PI / 5;
      tour.push({ x: depart.x + rayonEtoileConstellation * Math.cos(angle), y: depart.y + rayonEtoileConstellation * Math.sin(angle) });
    }
  }
  return tour;
}

function dansFigure(point, figure) {
  // Vrai si le point est à l’intérieur de la figure : on compte combien de bords une demi-droite horizontale croise.
  let dedans = false;
  for (let i = 0, j = figure.length - 1; i < figure.length; j = i++) {
    const a = figure[i];
    const b = figure[j];
    if ((a.y > point.y) !== (b.y > point.y) && point.x < a.x + (b.x - a.x) * (point.y - a.y) / (b.y - a.y)) dedans = !dedans;
  }
  return dedans;
}

function centreDe(figure) {
  // Moyenne des sommets de la figure : le cœur de l’explosion cosmique.
  let x = 0;
  let y = 0;
  for (const point of figure) {
    x += point.x;
    y += point.y;
  }
  return { x: x / figure.length, y: y / figure.length };
}

function lisserConstellation(p) {
  // Départ et arrivée en douceur, pour les mouvements de caméra.
  const t = Math.min(1, Math.max(0, p));
  return t * t * (3 - 2 * t);
}

function viserCameraConstellation(scene, centre, zoom) {
  // La caméra suit toujours le joueur : on la décale pour qu’elle regarde le centre voulu.
  const camera = scene.cameras.main;
  camera.setZoom(zoom);
  camera.setFollowOffset(scene.joueur.x - centre.x, scene.joueur.y - centre.y);
}

function avancerConstellation(scene, delta) {
  // Gros plan, bonds dans le temps figé, rengainage, puis l’explosion en chaîne quand le temps reprend.
  const ultime = scene.ultime;
  ultime.age += delta;
  const joueur = scene.joueur;
  const age = ultime.age;
  if (ultime.phase === "gros-plan") {
    // Le cadre monte un peu au-dessus du joueur pour garder la lame levée dans l’image.
    const monte = 34 * lisserConstellation(age / 200) * (1 - lisserConstellation((age - dureeGrosPlan + 200) / 200));
    scene.cameras.main.setFollowOffset(ultime.decalage.x, ultime.decalage.y + monte);
    if (avancerGrosPlan(scene, ultime, delta)) return true;
    ultime.phase = "bonds";
    ultime.age = 0;
    jouerSon(sonDash);
    return true;
  }
  if (ultime.phase === "bonds") {
    // Le reste du combat reste figé. Chaque bond file d’un trait puis marque une courte pause sur l’étoile.
    scene.dureePauses += delta;
    const k = lisserConstellation(age / 220);
    const depart = ultime.depart;
    viserCameraConstellation(scene, {
      x: depart.x + (ultime.centre.x - depart.x) * k,
      y: depart.y + (ultime.centre.y - depart.y) * k,
    }, ultime.zoom + (ultime.zoomBonds - ultime.zoom) * k);
    const segment = Math.floor(age / dureeSautConstellation);
    if (segment >= ultime.points.length - 1) {
      joueur.x = depart.x;
      joueur.y = depart.y;
      ultime.trace = ultime.points.length - 1;
      ultime.phase = "rengaine";
      ultime.age = 0;
      noteBoss(scene, 520, .5, .08, 0, "sine", 260);
      return true;
    }
    const a = ultime.points[segment];
    const b = ultime.points[segment + 1];
    const p = Math.min(1, (age - segment * dureeSautConstellation) / (.35 * dureeSautConstellation));
    joueur.x = a.x + (b.x - a.x) * p;
    joueur.y = a.y + (b.y - a.y) * p;
    ultime.trace = segment + p;
    if (Math.hypot(b.x - a.x, b.y - a.y) > 0) ultime.direction = Math.atan2(b.y - a.y, b.x - a.x);
    if (p >= 1 && ultime.arrivees.length <= segment) {
      // Arrivée sur une étoile : une croix de lumière tranche la cible, avec un petit à-coup.
      ultime.arrivees.push({ x: b.x, y: b.y, angle: ultime.direction, age: 0 });
      scene.sonCombat?.("lame");
      secouerLaser(scene, 70, 4);
    }
    const avant = scene.derniereSilhouette;
    laisserSilhouette(scene, postureConstellation(scene));
    if (scene.derniereSilhouette !== avant) scene.derniereSilhouette.setTint(segment % 2 ? 0x96e6ff : 0xb05cff).setDepth(2.8);
    return true;
  }
  if (ultime.phase === "rengaine") {
    // La caméra revient sur le joueur et se rapproche. Il rengaine lentement, le monde toujours figé.
    scene.dureePauses += delta;
    const k = lisserConstellation(age / 260);
    const depart = ultime.depart;
    viserCameraConstellation(scene, {
      x: ultime.centre.x + (depart.x - ultime.centre.x) * k,
      y: ultime.centre.y + (depart.y - 14 - ultime.centre.y) * k,
    }, ultime.zoomBonds + (zoomRengaineConstellation - ultime.zoomBonds) * k);
    if (age < dureeRengaineConstellation) return true;
    // Le déclic : le temps reprend.
    ultime.phase = "explosion";
    ultime.age = 0;
    scene.cameras.main.setZoom(ultime.zoom).setFollowOffset(ultime.decalage.x, ultime.decalage.y);
    scene.bandesUnique.clear();
    noteBoss(scene, 2400, .08, .12, 0, "square", 1800);
    noteBoss(scene, 70, .7, .35, .05, "sine", 30);
    if (!scene.decors?.mouvementReduit.matches) secouerLaser(scene, 420, 18);
    return false;
  }
  // Explosion : chaque fil explose à son tour et blesse les ennemis proches.
  const fils = ultime.points.length - 1;
  while (ultime.explose < fils && age >= ultime.explose * delaiChaineConstellation) {
    exploserFilConstellation(scene, ultime, ultime.explose);
    ultime.explose++;
  }
  const debutInterieur = fils * delaiChaineConstellation;
  if (!ultime.interieur && age >= debutInterieur) {
    ultime.interieur = true;
    exploserInterieurConstellation(scene, ultime);
  }
  if (age >= debutInterieur + dureeExplosionInterieure) {
    scene.voileUnique.clear();
    finirUnique(scene);
  }
  return false;
}

function frapperConstellation(scene, ennemi, impact) {
  // Un boss encaisse un gros coup. Tout autre ennemi meurt : ses points de vie restants sont retirés d’un coup,
  // et une élite perd la protection de ses premiers impacts.
  const degats = degatsLame(scene);
  if (ennemi.estBoss) return blesserEnnemi(ennemi, degats * forceConstellationBoss, scene, true, impact);
  if (ennemi.espece?.elite) ennemi.coupsRecus = Math.max(ennemi.coupsRecus || 0, 4);
  return blesserEnnemi(ennemi, Math.max(degats * forceConstellation, ennemi.pv), scene, true, impact);
}

function exploserFilConstellation(scene, ultime, numero) {
  // Blesse les ennemis proches d’un fil, chacun une seule fois. Les boss reçoivent bien moins.
  const a = ultime.points[numero];
  const b = ultime.points[numero + 1];
  for (const ennemi of [...scene.ennemis]) {
    if (ennemi.sousTerre || ultime.touches.has(ennemi)) continue;
    const centre = ennemi.estBoss && ennemi.sprite && !ennemi.anubis ? ennemi.sprite : ennemi;
    const zone = zoneTouchee(ennemi);
    if (distanceAuTrajet(centre, a, b) > demiLargeurConstellation + Math.max(zone.width, zone.height) / 2) continue;
    ultime.touches.add(ennemi);
    const impact = { angle: Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2, id: "chaos", direct: true, final: true };
    frapperConstellation(scene, ennemi, impact);
  }
  scene.sonCombat?.("impact", .6);
  if (!scene.decors?.mouvementReduit.matches) scene.arretImpact = Math.max(scene.arretImpact || 0, 40);
}

function exploserInterieurConstellation(scene, ultime) {
  // L’explosion cosmique : tout ennemi à l’intérieur de la figure est touché, sauf ceux déjà blessés par un fil.
  const coeur = ultime.centreFigure;
  for (const ennemi of [...scene.ennemis]) {
    if (ennemi.sousTerre || ultime.touches.has(ennemi)) continue;
    const centre = ennemi.estBoss && ennemi.sprite && !ennemi.anubis ? ennemi.sprite : ennemi;
    if (!dansFigure(centre, ultime.figure)) continue;
    ultime.touches.add(ennemi);
    const impact = { angle: Math.atan2(centre.y - coeur.y, centre.x - coeur.x), id: "chaos", direct: true, final: true };
    frapperConstellation(scene, ennemi, impact);
  }
  scene.sonCombat?.("impact", 1);
  noteBoss(scene, 55, .9, .4, 0, "sine", 25);
  noteBoss(scene, 700, .5, .1, 0, "sawtooth", 90);
  if (scene.decors?.mouvementReduit.matches) return;
  scene.arretImpact = Math.max(scene.arretImpact || 0, 110);
  secouerLaser(scene, 500, 22);
}

function postureConstellation(scene) {
  // Gros plan : la lame levée vers le ciel, en diagonale. Bonds : penché en avant, la lame traînant derrière.
  // Rengainage : la lame redescend lentement le long du corps. Explosion : immobile, lame baissée.
  const ultime = scene.ultime;
  const posture = { planche: "joueur-marche-sans-bras", image: 6, teteX: 0, teteY: 0, elanX: 0, elanY: 0 };
  if (ultime.phase === "gros-plan") {
    // En diagonale, la pointe reste visible entre les bandes noires malgré le zoom.
    Object.assign(posture, vueVers(Math.PI / 2));
    posture.angleBras = posture.angleLame = -Math.PI / 2 + .8 + .08 * Math.sin(ultime.age / 200);
    return posture;
  }
  if (ultime.phase === "bonds") {
    const direction = ultime.direction;
    Object.assign(posture, vueVers(direction));
    posture.planche = "joueur-course-sans-bras";
    posture.image = 3;
    posture.teteX = Math.round(5 * Math.cos(direction));
    posture.angleBras = posture.angleLame = direction + Math.PI - .6;
    return posture;
  }
  // De face, la lame part de l’épaule et descend vers la hanche, de plus en plus lentement.
  Object.assign(posture, vueVers(Math.PI / 2));
  const geste = ultime.phase === "rengaine" ? 1 - (1 - Math.min(1, ultime.age / dureeRengaineConstellation)) ** 3 : 1;
  posture.teteY = Math.round(2 * geste);
  posture.angleBras = posture.angleLame = -Math.PI / 2 + .8 + (Math.PI / 2 + .1 - (-Math.PI / 2 + .8)) * geste;
  return posture;
}

function dessinerConstellation(scene, delta) {
  // Dessine le gros plan, le temps figé et les fils, le rengainage, puis l’explosion en chaîne.
  const ultime = scene.ultime;
  if (!ultime) return;
  if (ultime.phase === "gros-plan") return dessinerGrosPlanConstellation(scene, ultime);
  const g = scene.etincelles;
  const points = ultime.points;
  const voile = scene.voileUnique;
  const { width: largeur, height: hauteur } = scene.scale;
  voile.clear();
  if (ultime.phase !== "explosion") {
    // Le temps figé : un voile bleu nuit sur le monde. Le joueur et les fils restent au-dessus.
    voile.fillStyle(0x0a0620, .62 * Math.min(1, ultime.age / 120 + (ultime.phase === "rengaine" ? 1 : 0)));
    voile.fillRect(-largeur, -hauteur, 3 * largeur, 3 * hauteur);
    for (const objet of [scene.corpsJoueur, scene.bras, scene.secondBras, scene.epee]) objet?.setDepth(objet.depth + 3);
    const vibre = ultime.phase === "rengaine" ? ultime.age / dureeRengaineConstellation : 0;
    for (let i = 1; i < points.length; i++) {
      const part = Math.min(1, ultime.trace - (i - 1));
      if (part <= 0) break;
      dessinerFilConstellation(g, points[i - 1], points[i], part, 1, vibre, i);
    }
    for (let i = 1; i < points.length - 1; i++) {
      if (ultime.trace < i) break;
      etoileChaos(g, points[i].x, points[i].y, 4 + Math.round(2 * Math.sin(ultime.age / 60 + i)), couleursChaos[4], 1);
    }
    for (const arrivee of ultime.arrivees) {
      arrivee.age += delta;
      dessinerCroixConstellation(g, arrivee, Math.min(1, arrivee.age / 320));
    }
    if (ultime.phase === "rengaine") dessinerRengaineConstellation(scene, ultime);
    return;
  }
  // Le déclic : un éclair blanc couvre l’écran puis s’efface, le voile part avec lui.
  const age = ultime.age;
  const eclair = Math.max(0, 1 - age / 220);
  if (eclair > 0) {
    voile.fillStyle(0xffffff, .85 * eclair);
    voile.fillRect(-largeur, -hauteur, 3 * largeur, 3 * hauteur);
  }
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const depuis = age - (i - 1) * delaiChaineConstellation;
    if (depuis < 0) {
      // Pas encore explosé : le fil brûle en blanc.
      dessinerFilConstellation(g, a, b, 1, 1, .6, i, true);
      continue;
    }
    dessinerEclatsFilConstellation(g, a, b, Math.min(1, depuis / 450), i);
    if (i < points.length - 1) dessinerColonneConstellation(g, b, Math.min(1, depuis / 500), i);
  }
  // Quand la chaîne a fait le tour, une explosion cosmique remplit la figure.
  const interieur = age - (points.length - 1) * delaiChaineConstellation;
  if (interieur > 0 && interieur < dureeExplosionInterieure) dessinerInterieurConstellation(g, ultime, interieur / dureeExplosionInterieure);
}

function dessinerInterieurConstellation(g, ultime, t) {
  // Le vide étoilé jaillit du cœur et remplit toute la figure, bordé de violet, puis se dissout en étoiles.
  const figure = ultime.figure;
  const coeur = ultime.centreFigure;
  let rayonMax = 0;
  for (const point of figure) rayonMax = Math.max(rayonMax, Math.hypot(point.x - coeur.x, point.y - coeur.y));
  const front = rayonMax * (1 - (1 - Math.min(1, t * 2.5)) ** 3);
  const disparition = Math.max(0, (t - .45) / .55);
  for (let i = -rayonMax; i <= rayonMax; i += 8) {
    for (let j = -rayonMax; j <= rayonMax; j += 8) {
      const point = { x: coeur.x + i, y: coeur.y + j };
      const distance = Math.hypot(i, j);
      if (distance > front || !dansFigure(point, figure)) continue;
      const graine = Math.round(i * 7 + j * 13);
      // En s’effaçant, le vide se troue en damier depuis le bord.
      if (hasard(graine) < disparition * (.6 + .4 * distance / rayonMax)) continue;
      // Le front est blanc puis violet clair ; derrière, le vide noir veiné de nébuleuses violettes.
      const ecart = front - distance;
      // Les nébuleuses forment trois bras en spirale qui tournent autour du cœur, comme une galaxie.
      const spirale = Math.sin(3 * Math.atan2(j, i) - distance / 45 + t * 5) + .5 * (hasard(graine * 5) - .5);
      let couleur = spirale > .75 ? couleursChaos[2] : spirale > .2 ? couleursChaos[1] : couleursChaos[0];
      if (t < .5 && ecart < 10) couleur = 0xffffff;
      else if (ecart < 26) couleur = couleursChaos[4];
      else if (ecart < 40) couleur = couleursChaos[3];
      bloc(g, point.x, point.y, 8, couleur, .94 * (1 - disparition * .6));
      if (ecart >= 40 && hasard(graine * 3 + Math.floor(t * 12)) < .1) bloc(g, point.x, point.y, hasard(graine) < .3 ? 4 : 2, couleursChaos[5], 1);
    }
  }
  // Un cœur blanc, puis des étoiles projetées vers les bords.
  if (t < .35) etoileChaos(g, coeur.x, coeur.y, Math.round(22 * (1 - t / .35)), couleursChaos[4], 1 - t / .35);
  for (let k = 0; k < 18; k++) {
    const angle = k * Math.PI / 9 + hasard(k);
    const r = rayonMax * Math.min(1, t * 1.6) * (.5 + .5 * hasard(k * 3));
    etoileChaos(g, coeur.x + r * Math.cos(angle), coeur.y + r * Math.sin(angle), t < .5 ? 3 : 2, couleursChaos[3 + (k % 2)], 1 - t);
  }
}

function dessinerRengaineConstellation(scene, ultime) {
  // Bandes de cinéma, petites étoiles qui glissent le long de la lame, et le déclic final.
  const t = ultime.age / dureeRengaineConstellation;
  dessinerBandesCinema(scene, Math.min(1, ultime.age / 150));
  const g = scene.etincelles;
  const longueur = longueurLame(scene);
  const epee = scene.epee;
  for (let i = 0; i < 6; i++) {
    const p = (t * 2 + i / 6) % 1;
    bloc(g, epee.x + longueur * p * Math.cos(epee.rotation), epee.y + longueur * p * Math.sin(epee.rotation), 2, couleursChaos[4 + (i % 2)], 1 - p);
  }
  if (t > .88) {
    // Le déclic : une étoile blanche éclate sur la garde.
    const declic = (t - .88) / .12;
    etoileChaos(g, epee.x, epee.y, Math.round(4 + 10 * declic), 0xffffff, 1);
  }
}

function dessinerCroixConstellation(g, arrivee, t) {
  // Deux traits croisés tranchent l’étoile d’arrivée, puis s’effacent. Une étoile éclate au centre.
  if (t >= 1) return;
  const { x, y, angle } = arrivee;
  const ouverture = Math.min(1, t * 5);
  for (const ecart of [Math.PI / 4, -Math.PI / 4]) {
    const a = angle + ecart;
    for (let d = -46 * ouverture; d <= 46 * ouverture; d += 3) {
      const epaisseur = 2 * Math.ceil(4 * (1 - Math.abs(d) / 50) * (1 - t));
      if (epaisseur <= 0) continue;
      bloc(g, x + d * Math.cos(a), y + d * Math.sin(a), epaisseur + 4, couleursChaos[3], 1 - t);
      bloc(g, x + d * Math.cos(a), y + d * Math.sin(a), epaisseur, 0xffffff, 1 - t);
    }
  }
  etoileChaos(g, x, y, Math.round(8 * (1 - t)), couleursChaos[4], 1 - t);
}

function dessinerEclatsFilConstellation(g, a, b, t, numero) {
  // Le fil se brise en éclats d’étoiles qui s’écartent de chaque côté.
  const longueur = Math.hypot(b.x - a.x, b.y - a.y);
  if (!longueur) return;
  const nx = -(b.y - a.y) / longueur;
  const ny = (b.x - a.x) / longueur;
  if (t < .25) dessinerFilConstellation(g, a, b, 1, 1 - t / .25, 0, numero, true);
  for (let d = 0; d < longueur; d += 8) {
    const graine = numero * 97 + d;
    const cote = hasard(graine) < .5 ? -1 : 1;
    const ecart = cote * (6 + 90 * t * hasard(graine * 3));
    const px = a.x + (b.x - a.x) * d / longueur + nx * ecart;
    const py = a.y + (b.y - a.y) * d / longueur + ny * ecart;
    if (graine % 9 === 0) etoileChaos(g, px, py, 2, couleursChaos[4], 1 - t);
    else bloc(g, px, py, t < .5 ? 4 : 2, couleursChaos[[3, 4, 5][graine % 3]], 1 - t);
  }
}

function dessinerColonneConstellation(g, point, t, numero) {
  // Une colonne de lumière jaillit de l’étoile, avec un anneau au sol et une grande étoile.
  const { x, y } = point;
  const hauteurColonne = 260 * (1 - (1 - Math.min(1, t * 3)) ** 2);
  const largeur = 2 * Math.round(14 * (1 - t));
  if (largeur > 0) {
    for (let d = 0; d < hauteurColonne; d += 4) {
      const fin = 1 - d / 260;
      bloc(g, x, y - d, largeur + 8, couleursChaos[2], (1 - t) * fin);
      bloc(g, x, y - d, largeur, couleursChaos[4], (1 - t) * fin);
      bloc(g, x, y - d, Math.max(2, largeur - 8), 0xffffff, (1 - t) * fin);
    }
  }
  const rayon = 20 + 80 * t;
  for (let k = 0; k < 24; k++) {
    const angle = k * Math.PI / 12;
    bloc(g, x + rayon * Math.cos(angle), y + .5 * rayon * Math.sin(angle), 4, couleursChaos[k % 2 ? 3 : 4], 1 - t);
  }
  if (t < .5) etoileChaos(g, x, y, Math.round(14 * (1 - 2 * t)), couleursChaos[4 + (numero % 2)], 1 - 2 * t);
}

function dessinerFilConstellation(g, a, b, part, alpha, vibre, numero, blanc = false) {
  // Un fil de lumière entre deux étoiles : un ruban de vide bordé de violet, au cœur bleu clair.
  // Juste avant l’explosion, il tremble de plus en plus.
  const total = Math.hypot(b.x - a.x, b.y - a.y);
  const longueur = total * part;
  if (!longueur) return;
  const ux = (b.x - a.x) / total;
  const uy = (b.y - a.y) / total;
  for (let d = 0; d < longueur; d += 3) {
    const tremble = vibre * 4 * Math.sin(d / 7 + vibre * 40 + numero);
    const x = a.x + ux * d - uy * tremble;
    const y = a.y + uy * d + ux * tremble;
    bloc(g, x, y, 14, couleursChaos[blanc ? 4 : 2], alpha * .6);
    bloc(g, x, y, 8, couleursChaos[blanc ? 5 : 0], alpha);
    bloc(g, x, y, 4, blanc ? 0xffffff : couleursChaos[4], alpha);
    if (hasard(d * 13 + numero) < .06) bloc(g, x - uy * 10, y + ux * 10, 2, couleursChaos[5], alpha);
  }
}

function dessinerGrosPlanConstellation(scene, ultime) {
  // Le joueur lève la lame vers un ciel étoilé : nébuleuses, étoiles filantes et constellations qui se relient.
  const { x, y } = scene.joueur;
  poserJoueurGrosPlan(scene, postureConstellation(scene));
  const age = ultime.age;
  const force = forceGrosPlan(age);
  scene.fondUnique.clear();
  remplirFondUnique(scene, 0x05030f, .94 * force);
  remplirFondUnique(scene, 0xffffff, .8 * Math.max(0, 1 - age / 90));
  remplirFondUnique(scene, 0xb05cff, .35 * Math.max(0, 1 - Math.abs(age - dureeGrosPlan + 170) / 70));

  // Derrière : deux nébuleuses en damier, un anneau d’étoiles qui tourne, et trois constellations.
  const aura = scene.auraUnique;
  aura.clear();
  for (const [cx, cy, couleur] of [[x - 90, y - 50, couleursChaos[2]], [x + 100, y - 10, 0x10306e]]) {
    for (let i = -70; i <= 70; i += 6) {
      for (let j = -40; j <= 40; j += 6) {
        const proche = 1 - Math.hypot(i / 70, j / 40);
        if (proche <= 0 || hasard(i * 7 + j * 13) > proche) continue;
        bloc(aura, cx + i + 4 * Math.sin(age / 300 + j), cy + j, 6, couleur, force * .8 * proche);
      }
    }
  }
  for (let i = 0; i < 70; i++) {
    const brille = .5 + .5 * Math.sin(age / 90 + i * 1.7);
    const sx = x + 320 * (hasard(i * 3 + 1) - .5);
    const sy = y + 180 * (hasard(i * 7 + 2) - .5);
    bloc(aura, sx, sy, brille > .85 ? 4 : 2, i % 4 ? 0xffffff : couleursChaos[4], force * (.3 + .7 * brille));
  }
  for (let i = 0; i < 24; i++) {
    const angle = i * Math.PI / 12 + age / 700;
    bloc(aura, x + 62 * Math.cos(angle), y - 6 + 62 * Math.sin(angle), i % 3 ? 2 : 4, couleursChaos[i % 2 ? 4 : 3], force);
  }
  for (let c = 0; c < 3; c++) {
    const cx = x + [-110, 115, 20][c];
    const cy = y + [-55, -45, -80][c];
    const etoiles = [];
    for (let k = 0; k < 5; k++) etoiles.push({ x: cx + 50 * (hasard(c * 11 + k) - .5), y: cy + 34 * (hasard(c * 13 + k * 2) - .5) });
    const relie = Math.max(0, Math.min(4, (age - 150 - 120 * c) / 90));
    for (let k = 1; k <= Math.floor(relie); k++) {
      const a = etoiles[k - 1];
      const b = etoiles[k];
      for (let p = 0; p < 1; p += .08) bloc(aura, a.x + (b.x - a.x) * p, a.y + (b.y - a.y) * p, 2, couleursChaos[3], force);
    }
    for (const etoile of etoiles) etoileChaos(aura, etoile.x, etoile.y, 2, couleursChaos[4], force);
  }
  // Deux étoiles filantes traversent le ciel.
  for (let s = 0; s < 2; s++) {
    const p = (age / 500 + s * .5) % 1;
    const sx = x - 160 + 320 * p;
    const sy = y - 90 + 40 * s + 50 * p;
    for (let d = 0; d < 40; d += 3) bloc(aura, sx - d, sy - d * .3, d ? 2 : 4, d ? couleursChaos[4] : 0xffffff, force * (1 - d / 40));
  }

  // Devant : la lumière se rassemble à la pointe de la lame levée, puis l’éclat du regard.
  const air = scene.airUnique;
  air.clear();
  const longueur = longueurLame(scene);
  const pointe = {
    x: scene.epee.x + longueur * Math.cos(scene.epee.rotation),
    y: scene.epee.y + longueur * Math.sin(scene.epee.rotation),
  };
  for (let i = 0; i < 20; i++) {
    const vie = (age / 420 + hasard(i * 5)) % 1;
    const angle = i * Math.PI / 10 + age / 500;
    const r = 80 * (1 - vie);
    bloc(air, pointe.x + r * Math.cos(angle), pointe.y + r * Math.sin(angle), vie > .7 ? 4 : 2, i % 2 ? couleursChaos[4] : couleursChaos[3], force * vie);
  }
  etoileChaos(air, pointe.x, pointe.y, Math.round(3 + 5 * Math.min(1, age / 700)), couleursChaos[4], force);
  const corps = scene.corpsJoueur;
  const regard = (age - 600) / 260;
  if (regard > 0 && regard < 1) {
    const eclat = Math.sin(Math.PI * regard);
    const oeil = { x: corps.x, y: corps.y - .3 * corps.displayHeight };
    for (let d = -30 * eclat; d <= 30 * eclat; d += 2) {
      bloc(air, oeil.x + d, oeil.y, Math.abs(d) < 4 ? 4 : 2, Math.abs(d) < 8 ? 0xffffff : couleursChaos[3], eclat * (1 - Math.abs(d) / 32));
    }
  }
  dessinerBandesCinema(scene, force);
  scene.trace.clear();
}
