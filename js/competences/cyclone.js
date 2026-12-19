// Cyclone, l’ultime de l’Épée laser double. En gros plan, le joueur fait tournoyer son sabre au-dessus de sa tête
// comme une hélice. Puis tous les ennemis visibles sont aspirés contre lui, et un grand coup circulaire bleu et violet
// les tranche et repousse très loin ceux qui survivent. Les dégâts restent modérés : l’aspiration rassemble déjà beaucoup d’ennemis.
const dureeAspirationCycloneLaser = 460; // En millisecondes, pour amener les ennemis contre le joueur.
const dureeCoupCycloneLaser = 520;
const rayonCycloneLaser = 230; // Tout ennemi à cette distance du joueur est tranché par le coup circulaire.
const anneauAspirationCycloneLaser = 58; // Les ennemis aspirés s’arrêtent en cercle à cette distance du joueur.
const forceCycloneLaser = 5; // Dégâts du coup, en coups d’épée.
const forceCycloneBoss = 2;
const vitesseRepousseCycloneLaser = 900;
const dureeRepousseCycloneLaser = 700; // Les ennemis projetés volent environ 600 pixels.
// Du plus sombre au plus clair : violet, rose, bleu, blanc.
const couleursCycloneLaser = [0x3a1170, 0x8622bf, 0xff2a7f, 0x1fc8ff, 0xa6f6ff, 0xffffff];

function lancerCycloneLaser(scene) {
  // Fige le combat et ouvre le gros plan. Les ennemis à aspirer sont choisis à la fin du gros plan.
  const camera = scene.cameras.main;
  scene.dashRestant = 0;
  scene.ultime = { arme: "laser", phase: "gros-plan", age: 0, zoom: camera.zoom, aspires: [] };
  rangerLaser(scene);
  for (const entaille of scene.entailles) entaille.setVisible(false);
  ouvrirGrosPlan(scene, "Cyclone", "laser");
  noteBoss(scene, 220, .9, .25, 0, "sawtooth", 880);
  noteBoss(scene, 1200, .3, .05, .15, "square", 600);
}

function avancerCycloneLaser(scene, delta) {
  // Gros plan figé, aspiration des ennemis visibles, puis le coup circulaire.
  const ultime = scene.ultime;
  ultime.age += delta;
  if (ultime.phase === "gros-plan") {
    if (avancerGrosPlan(scene, ultime, delta)) return true;
    ultime.phase = "aspiration";
    ultime.age = 0;
    aspirerCycloneLaser(scene, ultime);
    jouerSon(sonDash);
    noteBoss(scene, 90, .5, .3, 0, "sawtooth", 300);
    return true;
  }
  if (ultime.phase === "aspiration") {
    // Les ennemis glissent vers le joueur, d’abord doucement puis d’un coup. Le reste du combat continue.
    const t = Math.min(1, ultime.age / dureeAspirationCycloneLaser);
    const avance = t * t * t;
    for (const aspire of ultime.aspires) {
      const ennemi = aspire.ennemi;
      if (!scene.ennemis.includes(ennemi)) continue;
      ennemi.x = aspire.depart.x + (aspire.arrivee.x - aspire.depart.x) * avance;
      ennemi.y = aspire.depart.y + (aspire.arrivee.y - aspire.depart.y) * avance;
      ennemi.reculRestant = 0;
    }
    if (t >= 1) {
      ultime.phase = "coup";
      ultime.age = 0;
      trancherCycloneLaser(scene);
    }
    return false;
  }
  if (ultime.age >= dureeCoupCycloneLaser) finirUnique(scene);
  return false;
}

function aspirerCycloneLaser(scene, ultime) {
  // Retient tous les ennemis visibles, sauf les boss, et leur donne une place en cercle autour du joueur.
  const joueur = scene.joueur;
  const vue = scene.cameras.main.worldView;
  const cibles = scene.ennemis.filter(ennemi => !ennemi.estBoss && !ennemi.sousTerre && vue.contains(ennemi.x, ennemi.y));
  cibles.forEach((ennemi, numero) => {
    const angle = Math.atan2(ennemi.y - joueur.y, ennemi.x - joueur.x);
    // Les ennemis s’empilent sur deux ou trois rangs quand ils sont nombreux.
    const rang = anneauAspirationCycloneLaser + 22 * (numero % 3) + 8 * hasard(numero);
    ultime.aspires.push({
      ennemi,
      depart: { x: ennemi.x, y: ennemi.y },
      arrivee: { x: joueur.x + rang * Math.cos(angle), y: joueur.y + rang * Math.sin(angle) },
    });
  });
}

function trancherCycloneLaser(scene) {
  // Blesse tout ce qui est proche, puis projette très loin ceux qui tiennent encore debout.
  const joueur = scene.joueur;
  const degats = degatsLame(scene);
  for (const ennemi of [...scene.ennemis]) {
    const centre = ennemi.estBoss && ennemi.sprite && !ennemi.anubis ? ennemi.sprite : ennemi;
    const zone = zoneTouchee(ennemi);
    const distance = Math.hypot(centre.x - joueur.x, centre.y - joueur.y);
    if (ennemi.sousTerre || distance > rayonCycloneLaser + Math.max(zone.width, zone.height) / 2) continue;
    const angle = Math.atan2(centre.y - joueur.y, centre.x - joueur.x);
    const impact = { angle, id: "laser", direct: true, final: true, projete: true };
    const elimine = blesserEnnemi(ennemi, degats * (ennemi.estBoss ? forceCycloneBoss : forceCycloneLaser), scene, true, impact);
    if (elimine || ennemi.estBoss) continue;
    ennemi.reculX = vitesseRepousseCycloneLaser * Math.cos(angle);
    ennemi.reculY = vitesseRepousseCycloneLaser * Math.sin(angle);
    ennemi.reculRestant = ennemi.projection = dureeRepousseCycloneLaser;
  }
  scene.sonCombat?.("lame");
  scene.sonCombat?.("impact", .8);
  noteBoss(scene, 140, .5, .35, 0, "sine", 40);
  noteBoss(scene, 1800, .2, .08, 0, "square", 400);
  if (scene.decors?.mouvementReduit.matches) return;
  scene.arretImpact = 120;
  secouerLaser(scene, 320, 16);
}

function postureCycloneLaser(scene) {
  // Gros plan : debout, le bras levé, le sabre tourne au-dessus de la tête comme une hélice.
  // Aspiration : le joueur pivote sur lui-même, sabre tendu. Coup : il finit le tour, bras tendu.
  const ultime = scene.ultime;
  const age = ultime.age;
  const posture = {
    planche: "joueur-marche-sans-bras", image: 6,
    teteX: 0, teteY: 0, elanX: 0, elanY: 0,
  };
  if (ultime.phase === "gros-plan") {
    Object.assign(posture, vueVers(Math.PI / 2));
    posture.angleBras = -Math.PI / 2 - .2;
    posture.angleLame = age / 28;
    return posture;
  }
  // Le tour ralentit pendant le coup jusqu’à l’arrêt.
  const tour = ultime.phase === "aspiration"
    ? age / 55
    : dureeAspirationCycloneLaser / 55 + 3 * Math.PI * (1 - (1 - Math.min(1, age / dureeCoupCycloneLaser)) ** 3);
  Object.assign(posture, vueVers(tour));
  posture.planche = "joueur-course-sans-bras";
  posture.image = ultime.phase === "aspiration" ? Math.floor(age / 50) % 8 : 2;
  posture.angleBras = tour;
  posture.angleLame = tour + Math.PI / 2 + (ultime.phase === "aspiration" ? age / 40 : 0);
  return posture;
}

function dessinerCycloneLaser(scene, delta) {
  // Dessine le gros plan, l’aspiration puis l’anneau du coup circulaire.
  const ultime = scene.ultime;
  if (!ultime) return;
  if (ultime.phase === "gros-plan") return dessinerGrosPlanCycloneLaser(scene, ultime);
  const g = scene.etincelles;
  const { x, y } = scene.joueur;
  if (ultime.phase === "aspiration") {
    const t = Math.min(1, ultime.age / dureeAspirationCycloneLaser);
    dessinerTourbillonCycloneLaser(g, x, y, ultime.age, 1);
    // Un fil de lumière relie chaque ennemi aspiré au joueur, de plus en plus vif.
    for (const aspire of ultime.aspires) {
      const ennemi = aspire.ennemi;
      const longueur = Math.hypot(ennemi.x - x, ennemi.y - y);
      for (let d = 30; d < longueur; d += 6) {
        const p = d / longueur;
        bloc(g, x + (ennemi.x - x) * p, y + (ennemi.y - y) * p, 2, p < .5 ? couleursCycloneLaser[4] : couleursCycloneLaser[1], .25 + .6 * t * (1 - p));
      }
    }
    // Le sabre laisse un disque de lumière en tournant.
    dessinerDisqueCycloneLaser(g, x, y, 62, ultime.age, 1);
    return;
  }
  // Le coup : deux anneaux s’ouvrent très vite, puis des éclats partent vers l’extérieur.
  const t = Math.min(1, ultime.age / dureeCoupCycloneLaser);
  for (const [retard, couleurs] of [[0, [1, 3, 4, 5]], [.12, [0, 1, 2, 4]]]) {
    const u = Math.max(0, (t - retard) / (1 - retard));
    if (u <= 0 || u >= 1) continue;
    const rayon = 40 + (rayonCycloneLaser - 20) * (1 - (1 - u) ** 3);
    dessinerAnneauCycloneLaser(g, x, y, rayon, Math.round(26 * (1 - u)), couleurs, 1 - u * u);
  }
  if (t < .2) bloc(g, x, y, 2 * Math.round(60 * (1 - t / .2)), 0xffffff, .6 * (1 - t / .2));
  for (let i = 0; i < 36; i++) {
    const angle = i * Math.PI / 18 + .2 * hasard(i);
    const distance = 50 + (rayonCycloneLaser + 60) * Math.min(1, t * (1.2 + .6 * hasard(i * 3)));
    const couleur = couleursCycloneLaser[[2, 3, 4, 1][i % 4]];
    for (let d = 0; d < 16 * (1 - t); d += 4) {
      bloc(g, x + (distance - d) * Math.cos(angle), y + (distance - d) * Math.sin(angle), d ? 2 : 4, couleur, 1 - t);
    }
  }
}

function dessinerAnneauCycloneLaser(g, x, y, rayon, epaisseur, couleurs, alpha) {
  // Un anneau en blocs : bord sombre, corps coloré, puis cœur clair. Il est un peu ondulé pour rester vivant.
  if (epaisseur <= 0) return;
  const nombre = Math.ceil(2 * Math.PI * rayon / 4);
  for (let i = 0; i < nombre; i++) {
    const angle = i * 2 * Math.PI / nombre;
    const r = rayon + 3 * Math.sin(angle * 7);
    const px = x + r * Math.cos(angle);
    const py = y + r * Math.sin(angle);
    bloc(g, px, py, epaisseur + 6, couleursCycloneLaser[couleurs[0]], alpha * .8);
    bloc(g, px, py, epaisseur, couleursCycloneLaser[couleurs[1]], alpha);
    if (epaisseur > 6) bloc(g, px, py, epaisseur - 6, couleursCycloneLaser[couleurs[2]], alpha);
    if (epaisseur > 14) bloc(g, px, py, 2, couleursCycloneLaser[couleurs[3]], alpha);
  }
}

function dessinerTourbillonCycloneLaser(g, x, y, age, force) {
  // Des bras de spirale tournent et se resserrent vers le joueur : on voit l’air aspiré.
  for (let bras = 0; bras < 6; bras++) {
    for (let k = 0; k < 40; k++) {
      const p = ((k / 40 + age / 500) % 1);
      const rayon = 40 + 300 * (1 - p);
      const angle = bras * Math.PI / 3 + age / 160 + 3.2 * (1 - p);
      const couleur = couleursCycloneLaser[bras % 2 ? 1 : 3];
      bloc(g, x + rayon * Math.cos(angle), y + .8 * rayon * Math.sin(angle), p > .5 ? 4 : 2, couleur, force * Math.min(1, .3 + p));
    }
  }
}

function dessinerDisqueCycloneLaser(g, x, y, rayon, age, force) {
  // Deux arcs suivent les deux bouts du sabre qui tourne : rose d’un côté, bleu de l’autre.
  for (let bout = 0; bout < 2; bout++) {
    const tete = age / 28 + bout * Math.PI;
    for (let k = 0; k < 18; k++) {
      const angle = tete - k * .09;
      const couleur = couleursCycloneLaser[k < 3 ? 5 : bout ? 3 : 2];
      bloc(g, x + rayon * Math.cos(angle), y + .45 * rayon * Math.sin(angle), k < 6 ? 4 : 2, couleur, force * (1 - k / 18));
    }
  }
}

function dessinerGrosPlanCycloneLaser(scene, ultime) {
  // Le joueur sur un fond de nuit bleue, sabre en hélice au-dessus de la tête, dans un vent qui tourne.
  const { x, y } = scene.joueur;
  poserJoueurGrosPlan(scene, postureCycloneLaser(scene));
  const age = ultime.age;
  const force = forceGrosPlan(age);
  scene.fondUnique.clear();
  remplirFondUnique(scene, 0x070a1f, .88 * force);
  remplirFondUnique(scene, 0xffffff, .8 * Math.max(0, 1 - age / 90));
  remplirFondUnique(scene, 0x1fc8ff, .4 * Math.max(0, 1 - Math.abs(age - dureeGrosPlan + 170) / 70));

  // Derrière le joueur : un grand cercle violet et des étoiles qui scintillent.
  const aura = scene.auraUnique;
  aura.clear();
  const pop = Math.min(1, age / 120);
  const rayon = (46 + 3 * Math.sin(age / 60)) * (pop < 1 ? 1.2 * pop : 1);
  aura.fillStyle(couleursCycloneLaser[0], .9 * force).fillCircle(x, y - 6, rayon + 10);
  aura.fillStyle(couleursCycloneLaser[1], .9 * force).fillCircle(x, y - 6, rayon);
  if (rayon > 10) aura.fillStyle(0x5b2fd1, force).fillCircle(x, y - 6, rayon - 10);
  for (let i = 0; i < 40; i++) {
    const brille = .5 + .5 * Math.sin(age / 80 + i * 2.1);
    const sx = x + 300 * (hasard(i * 3) - .5);
    const sy = y + 170 * (hasard(i * 7) - .5);
    bloc(aura, sx, sy, brille > .8 ? 4 : 2, i % 3 ? couleursCycloneLaser[4] : couleursCycloneLaser[2], force * brille);
  }
  dessinerAnneauCycloneLaser(aura, x, y - 6, rayon + 26 + 6 * Math.sin(age / 90), 4, [0, 3, 4, 5], .7 * force);

  // Devant : le vent qui tourne autour de lui, le disque du sabre au-dessus de la tête et l’éclat du regard.
  const air = scene.airUnique;
  air.clear();
  for (let i = 0; i < 30; i++) {
    const angle = i * 2 * Math.PI / 30 + age / 220;
    const rayonVent = 70 + 60 * hasard(i * 5);
    for (let k = 0; k < 10; k++) {
      const a = angle - k * .06;
      bloc(air, x + rayonVent * Math.cos(a), y + 10 + .35 * rayonVent * Math.sin(a), 2, couleursCycloneLaser[i % 2 ? 3 : 1], force * (1 - k / 10) * .8);
    }
  }
  const corps = scene.corpsJoueur;
  dessinerDisqueCycloneLaser(air, scene.epee.x, scene.epee.y, 58, age, force);
  const regard = (age - 600) / 260;
  if (regard > 0 && regard < 1) {
    const eclat = Math.sin(Math.PI * regard);
    const oeil = { x: corps.x, y: corps.y - .3 * corps.displayHeight };
    for (let d = -30 * eclat; d <= 30 * eclat; d += 2) {
      bloc(air, oeil.x + d, oeil.y, Math.abs(d) < 4 ? 4 : 2, Math.abs(d) < 8 ? 0xffffff : couleursCycloneLaser[3], eclat * (1 - Math.abs(d) / 32));
    }
  }
  dessinerBandesCinema(scene, force);
  scene.trace.clear();
}
