// La Mue du dragon, l’ultime de la Langue de dragon. Trois temps :
// 1. Gros plan, plus long que les autres : la lame se fend de lave, se couvre d’écailles et s’allonge
//    en une immense queue qui s’enroule autour du joueur. Puis elle se déroule dans un rugissement.
// 2. Six secondes de queue : le joueur se déplace et attaque normalement, mais avec la queue (voir armes/queue-dragon.js).
//    Le réservoir se vide comme un minuteur. Le joueur reste invincible, comme pendant tout ultime.
// 3. Retour : la queue rapetisse et redevient la lame.
const dureeGrosPlanMue = 1700;
const dureeQueueMue = 6000;
const dureeRetourMue = 450;
const rayonRugissementMue = 240; // Les ennemis proches sont repoussés quand la queue se déroule.

function lancerMueDragon(scene) {
  // Fige le combat et ouvre le gros plan de la transformation.
  scene.ultime = {
    arme: "langue", phase: "gros-plan", age: 0, zoom: scene.cameras.main.zoom,
    dureeGrosPlan: dureeGrosPlanMue,
  };
  rangerLangue(scene);
  for (const entaille of scene.entailles || []) entaille.setVisible(false);
  ouvrirGrosPlan(scene, "Mue du dragon", "langue");
  noteBoss(scene, 90, 1.4, .25, 0, "sawtooth", 45);
  noteBoss(scene, 180, .6, .08, 1.2, "square", 60);
}

function avancerMueDragon(scene, delta) {
  // Gros plan figé, puis six secondes de queue pendant lesquelles le combat continue, puis le retour à la lame.
  const ultime = scene.ultime;
  ultime.age += delta;
  if (ultime.phase === "gros-plan") {
    if (avancerGrosPlan(scene, ultime, delta)) return true;
    ultime.phase = "queue";
    ultime.age = 0;
    ultime.libre = true;
    scene.tempsCoup = 0;
    scene.coupCombo = 0;
    scene.coupLame++;
    scene.epee.setAlpha(0);
    rugirMueDragon(scene);
    return false;
  }
  if (ultime.phase === "queue") {
    // Le réservoir sert de minuteur : il se vide pendant les six secondes.
    scene.chargeUnique = jaugeUnique * Math.max(0, 1 - ultime.age / dureeQueueMue);
    afficherUnique(scene);
    if (ultime.age < dureeQueueMue) return false;
    ultime.phase = "retour";
    ultime.age = 0;
    scene.tempsCoup = 0;
    scene.coupCombo = 0;
    scene.coupLame++;
    muerQueue(scene);
    return false;
  }
  if (ultime.age < dureeRetourMue) return false;
  // La jauge reste au repos à partir de la fin de la transformation, pas de son début.
  scene.epee.setAlpha(1);
  scene.chargeUnique = 0;
  scene.finReposUnique = (scene.tempsSurvie || 0) + reposUnique;
  finirUnique(scene);
  return false;
}

function rugirMueDragon(scene) {
  // Le rugissement de la queue qui se déroule : il repousse les ennemis proches et fait trembler l’écran.
  const { x, y } = scene.joueur;
  for (const ennemi of scene.ennemis) {
    if (ennemi.estBoss || ennemi.sousTerre) continue;
    const dx = ennemi.x - x;
    const dy = ennemi.y - y;
    const distance = Math.hypot(dx, dy);
    if (distance === 0 || distance > rayonRugissementMue) continue;
    ennemi.reculX = dx / distance * 700;
    ennemi.reculY = dy / distance * 700;
    ennemi.reculRestant = 300;
    ennemi.projection = 300;
  }
  ajouterLave(scene, { type: "impact", x, y: y - 10, angle: scene.visee, retard: 0, duree: 500 });
  secouerLaser(scene, 400, 16);
  noteBoss(scene, 70, .9, .35, 0, "sawtooth", 35);
}

function muerQueue(scene) {
  // La queue se défait : ses écailles tombent en gouttes de lave tout le long, et la main lance un éclat.
  const points = pointsQueue(scene, scene.tempsCoup);
  for (let i = 1; i < points.length; i++) {
    ajouterLave(scene, { type: "goutte", x: points[i].x, y: points[i].y, vx: 40 * (hasard(i * 13) - .5), retard: 15 * i, duree: 700 });
  }
  ajouterLave(scene, { type: "impact", x: points[0].x, y: points[0].y, angle: scene.visee, retard: 0, duree: 450 });
  secouerLaser(scene, 160, 6);
  noteBoss(scene, 160, .4, .1, 0, "sawtooth", 80);
}

function postureMueDragon(scene) {
  // Pendant le gros plan : la lame levée en diagonale, puis le bras redescend sur le côté quand la queue a poussé.
  const age = scene.ultime.age;
  const posture = { planche: "joueur-marche-sans-bras", image: 6, teteX: 0, teteY: 0, elanX: 0, elanY: 0, ...vueVers(Math.PI / 2) };
  const baisse = Math.min(1, Math.max(0, (age - 700) / 400));
  posture.angleBras = posture.angleLame = -Math.PI / 2 + .8 + 1.1 * baisse * baisse + .06 * Math.sin(age / 200);
  return posture;
}

function dessinerMueDragon(scene, delta) {
  // Dessine le gros plan, puis la queue en jeu, sa traînée de lave et les braises qui s’en échappent.
  const ultime = scene.ultime;
  if (!ultime) return;
  if (ultime.phase === "gros-plan") return dessinerGrosPlanMue(scene, ultime);
  // Au retour, la queue rapetisse jusqu’à la taille de la lame, puis la lame réapparaît.
  const retour = ultime.phase === "retour" ? Math.min(1, ultime.age / dureeRetourMue) : 0;
  const rapide = 1 - (1 - retour) ** 3;
  const longueur = longueurQueueDragon + (longueurLame(scene) - longueurQueueDragon) * rapide;
  const points = pointsQueue(scene, scene.tempsCoup, morceauxQueueDragon, longueur);
  const reste = dureeQueueMue - ultime.age;
  // Dans la dernière seconde, les joints clignotent pour prévenir que la queue va disparaître.
  const clignote = ultime.phase === "queue" && reste < 1200 && Math.floor(reste / 120) % 2 === 0;
  dessinerSillageQueue(scene, longueur);
  if (ultime.phase === "queue") deposerCouleeQueue(scene, points[points.length - 1]);
  dessinerQueue(scene.etincelles, points, scene.tempsSurvie || 0, 1 - .5 * rapide, clignote);
  // Des braises montent de la queue.
  for (let k = 0; k < 4; k++) {
    const vie = ((scene.tempsSurvie || 0) / 600 + k / 4) % 1;
    const point = points[1 + Math.floor(hasard(k * 7 + Math.floor((scene.tempsSurvie || 0) / 600)) * (points.length - 2))];
    bloc(scene.etincelles, point.x + 6 * Math.sin(vie * 6 + k), point.y - 40 * vie, 2, couleursLave[k % 2 ? 4 : 3], 1 - vie);
  }
  if (retour > .7) scene.epee.setAlpha((retour - .7) / .3);
}

function dessinerSillageQueue(scene, longueur) {
  // Le bout de la queue laisse un large ruban de lave qui refroidit vite : on voit chaque grand coup de fouet.
  // On recalcule où était le bout un peu plus tôt dans le coup : le ruban suit une courbe lisse, même quand la queue
  // va plus vite que les images.
  const g = scene.etincelles;
  const fenetre = 90; // En unités de coup.
  let avant = null;
  for (let t = 0; t <= fenetre; t += 3) {
    const temps = scene.tempsCoup - t;
    if (temps < 0) break;
    const points = pointsQueue(scene, temps, 8, longueur);
    const bout = points[points.length - 1];
    if (avant) {
      const vieux = t / fenetre;
      const etapes = Math.ceil(Math.hypot(bout.x - avant.x, bout.y - avant.y) / 3);
      for (let k = 0; k < etapes; k++) {
        const x = avant.x + (bout.x - avant.x) * k / etapes;
        const y = avant.y + (bout.y - avant.y) * k / etapes;
        const taille = 2 * Math.round(10 * (1 - vieux)) + 2;
        bloc(g, x, y, taille + 4, couleursLave[2], .8 * (1 - vieux));
        bloc(g, x, y, taille, vieux < .3 ? couleursLave[4] : couleursLave[3], 1 - vieux);
        if (vieux < .25) bloc(g, x, y, Math.max(2, taille - 8), couleursLave[5], 1);
      }
    }
    avant = bout;
  }
}

function pointsQueueEnroulee(main, angle, longueur, courbure, morceaux) {
  // Une queue qui part de la main dans la direction de la lame, puis tourne sur elle-même :
  // avec une courbure forte, elle s’enroule autour du joueur ; avec une courbure nulle, elle est droite.
  const points = [{ x: main.x, y: main.y }];
  const pas = longueur / morceaux;
  let x = main.x;
  let y = main.y;
  let direction = angle;
  for (let i = 0; i < morceaux; i++) {
    direction += courbure * pas;
    x += pas * Math.cos(direction);
    // Vue de dessus, le cercle autour du joueur paraît aplati.
    y += .65 * pas * Math.sin(direction);
    points.push({ x, y });
  }
  return points;
}

function dessinerGrosPlanMue(scene, ultime) {
  // Le gros plan : la lame se fend de lave, devient une queue qui pousse et s’enroule autour du joueur,
  // puis se déroule dans un rugissement.
  const age = ultime.age;
  const force = forceGrosPlan(age, dureeGrosPlanMue);
  const { x, y } = scene.joueur;
  poserJoueurGrosPlan(scene, postureMueDragon(scene));
  scene.fondUnique.clear();
  remplirFondUnique(scene, 0x0c0306, .93 * force);
  remplirFondUnique(scene, 0xffffff, .7 * Math.max(0, 1 - age / 90));
  // Le rugissement colore l’écran de rouge.
  const rugissement = age - (dureeGrosPlanMue - 420);
  remplirFondUnique(scene, 0xff3a10, .35 * Math.max(0, 1 - Math.abs(rugissement) / 120));

  // Derrière : une lueur de volcan qui pulse, des fissures au sol qui partent des pieds, des braises qui montent.
  const aura = scene.auraUnique;
  const air = scene.airUnique;
  aura.clear();
  air.clear();
  for (let i = -90; i <= 90; i += 6) {
    for (let j = -50; j <= 30; j += 6) {
      const proche = 1 - Math.hypot(i / 90, j / 50);
      if (proche <= 0 || hasard(i * 7 + j * 13) > proche) continue;
      bloc(aura, x + i, y + 10 + j, 6, proche > .6 ? couleursLave[2] : couleursLave[1], force * proche * (.7 + .3 * Math.sin(age / 120)));
    }
  }
  for (let f = 0; f < 6; f++) {
    const angle = f * Math.PI / 3 + .3;
    const longueur = Math.min(1, age / 500) * (80 + 40 * hasard(f));
    for (let d = 28; d < longueur; d += 3) {
      const zig = 4 * (hasard(f * 31 + Math.floor(d / 9)) - .5);
      bloc(aura, x + d * Math.cos(angle) - zig * Math.sin(angle), y + 22 + .5 * d * Math.sin(angle), 4, couleursLave[3], force);
    }
  }
  for (let k = 0; k < 24; k++) {
    const vie = (age / 900 + hasard(k * 3)) % 1;
    bloc(aura, x + 160 * (hasard(k * 5) - .5) + 8 * Math.sin(vie * 5 + k), y + 50 - 140 * vie, k % 3 ? 2 : 4, couleursLave[k % 2 ? 4 : 3], force * (1 - vie));
  }

  const epee = scene.epee;
  const longueurBase = longueurLame(scene);
  const main = { x: epee.x, y: epee.y };
  // 1. La lame se fend : une veine de lave court de la garde jusqu’à la pointe.
  if (age < 650) {
    const fente = Math.min(1, age / 450);
    for (let d = 8; d < longueurBase * fente; d += 3) {
      const zig = 3 * (hasard(Math.floor(d / 7)) - .5);
      const px = main.x + d * Math.cos(epee.rotation) - zig * Math.sin(epee.rotation);
      const py = main.y + d * Math.sin(epee.rotation) + zig * Math.cos(epee.rotation);
      bloc(air, px, py, 4, couleursLave[4], force);
      bloc(air, px, py, 2, couleursLave[5], force);
    }
  }
  // 2. La lame disparaît sous les écailles et la queue pousse en s’enroulant autour du joueur.
  epee.setAlpha(1 - Math.min(1, Math.max(0, (age - 450) / 150)));
  if (age > 450) {
    const pousse = Math.min(1, (age - 450) / 650);
    const deroule = Math.min(1, Math.max(0, rugissement / 300));
    const longueur = longueurBase + (520 - longueurBase) * (1 - (1 - pousse) ** 2);
    const courbure = (1 / 70) * pousse * (1 - deroule);
    const points = pointsQueueEnroulee(main, epee.rotation, longueur, courbure, 24);
    // Les morceaux qui passent sous les pieds du joueur sont devant lui, les autres derrière.
    const devant = (i) => points[i + 1].y > y + 8;
    dessinerQueue(aura, points, age, .8, false, (i) => !devant(i));
    dessinerQueue(air, points, age, .8, false, devant);
  }
  // 3. Le rugissement : des anneaux de lave partent du joueur.
  if (rugissement > 0) {
    for (let anneau = 0; anneau < 3; anneau++) {
      const t = (rugissement - anneau * 70) / 350;
      if (t <= 0 || t >= 1) continue;
      const rayon = 20 + 140 * t;
      for (let k = 0; k < 32; k++) {
        const a = k * Math.PI / 16;
        bloc(air, x + rayon * Math.cos(a), y + .6 * rayon * Math.sin(a), 4, couleursLave[anneau === 0 ? 5 : 4 - anneau], (1 - t) * force);
      }
    }
  }
  // L’éclat du regard juste avant le rugissement.
  const regard = (age - 1050) / 260;
  if (regard > 0 && regard < 1) {
    const corps = scene.corpsJoueur;
    const eclat = Math.sin(Math.PI * regard);
    for (let d = -30 * eclat; d <= 30 * eclat; d += 2) {
      bloc(air, corps.x + d, corps.y - .3 * corps.displayHeight, Math.abs(d) < 4 ? 4 : 2, Math.abs(d) < 8 ? 0xffffff : couleursLave[4], eclat * (1 - Math.abs(d) / 32));
    }
  }
  dessinerBandesCinema(scene, force);
  scene.trace.clear();
}
