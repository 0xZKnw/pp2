// Deuxième phase du combat contre Aratyr, démonisé, sur le disque de l’abîme (aratyr-abime.js).
// Il garde le balayage, le coup vertical et l’assaut dans la brume de sa première phase (aratyr-combat.js),
// mais plus d’attaque du décor : la cathédrale est tombée. Sa lame du chaos et ses ailes lui donnent quatre attaques :
// la rafale des deux lames, la lame lancée, la croix du chaos et le plongeon ailé.
// Quand sa deuxième barre de vie tombe à zéro, il s’arrête : sa fureur et le duel final commencent (aratyr-duel.js).
// Les distances sont mesurées sur les dalles, en pixels du jeu, et les durées en millisecondes.
const ARATYR_CYCLE_DEMON = ["rafale", "lancer", "balaye", "croix", "plongeon", "abat", "lancer", "rafale", "brume", "croix", "plongeon", "balaye"];
const ARATYR_ATTAQUES_DEMON = {
  balaye: avancerBalayage, abat: avancerAbattage, brume: avancerAssautBrume,
  rafale: avancerRafaleAratyr, lancer: avancerLameLancee, croix: avancerCroixChaos, plongeon: avancerPlongeon,
};
const ARATYR_DEGATS_DEMON = { rafale: 14, lame: 18, croix: 20, explosion: 16, plongeon: 26 }; // Réglés pour un joueur de niveau 1.
// La rafale : quatre coups, l’espadon et la lame du chaos en alternance. Pour chacun : geste, annonce, et s’il remonte.
const ARATYR_RAFALE = [["balaye", 560, false], ["taille", 440, false], ["revers", 340, true], ["taille", 270, false]];
const ARATYR_RAFALE_TEMPS = { frappe: 110, enchaine: 130, dernier: 820 };
// La lame lancée vole à 90 pixels au-dessus des dalles : son ombre montre où elle passe.
const ARATYR_LANCER = { annonce: 760, portee: 620, aller: 620, retour: 720, rayon: 64, vol: 90, demiLargeur: 56 };
// Sa main gauche, depuis ses pieds, en pixels du jeu : quand il lance la lame (image 3 de la ligne « lancer »)
// et quand il la rattrape (image 6).
const ARATYR_MAIN_LANCER = { x: 104, y: -212 };
const ARATYR_MAIN_PRISE = { x: 54, y: -238 };
// La croix : son centre est à 190 pixels devant lui, et chacun de ses quatre bras mesure 250 pixels.
const ARATYR_CROIX = { approche: 260, annonce: 900, ecart: 150, devant: 190, bras: 250, demiLargeur: 44, braise: 850, explosion: 450 };
// Le plongeon : il monte à 1100 pixels, bien au-dessus de l’image. Son ombre suit le joueur à 0,55 pixel par milliseconde.
const ARATYR_PLONGEON = {
  accroupi: 380, envol: 520, traque: 1500, verrou: 520, chute: 230, rayon: 160, plante: 1250, arrache: 520,
  hauteur: 1100, vitesse: 0.55,
};

function approcherAratyr(scene, boss, attaque, delta, approche, furie) {
  // Marche vers le joueur jusqu’à la bonne distance, ou un court moment au plus. Renvoie vrai tant qu’il approche.
  const { dx, dy, distance } = mesurerJoueur(scene, boss);
  boss.sens = dx < 0 ? -1 : 1;
  if (distance <= approche || attaque.temps >= 1800) return false;
  marcherVersJoueur(boss, dx, dy, distance, (furie ? 230 : 190) * delta / 1000);
  return true;
}

// ---------- Rafale des deux lames ----------

function avancerRafaleAratyr(scene, boss, attaque, delta, temps, furie) {
  // S’approche, puis enchaîne quatre coups des deux lames en avançant sur le joueur, de plus en plus vite.
  if (attaque.coup === 0) {
    if (approcherAratyr(scene, boss, attaque, delta, ARATYR_BALAYAGE.approche, furie)) return;
    attaque.coup = 1;
    attaque.temps = 0;
  }
  const [geste, annonceBase, remonte] = ARATYR_RAFALE[attaque.coup - 1];
  const dernier = attaque.coup === ARATYR_RAFALE.length;
  const annonce = annonceBase * (furie ? 0.85 : 1);
  const frappe = ARATYR_RAFALE_TEMPS.frappe;
  const retour = dernier ? ARATYR_RAFALE_TEMPS.dernier : ARATYR_RAFALE_TEMPS.enchaine;
  if (attaque.angle === undefined) viserBalayage(scene, boss, attaque);
  poserAratyr(boss, geste);
  boss.image = imageDuCoup(attaque.temps, annonce, frappe, retour);
  // Il enchaîne sans revenir en garde entre deux coups.
  if (attaque.coup > 1 && boss.image === 0) boss.image = 1;
  if (!dernier && boss.image === 7) boss.image = 6;
  if (attaque.temps < annonce) {
    const centre = centreBalayage(boss);
    dessinerArcDanger(boss.dessin, centre.x, centre.y, attaque.angle, attaque.temps / annonce);
    if (passeInstant(attaque.temps, delta, annonce - 140)) scene.sonCombat?.("aratyrTaille");
    return;
  }
  if (!attaque.porte) {
    attaque.porte = true;
    porterBalayage(scene, boss, attaque.angle, ARATYR_DEGATS_DEMON.rafale, temps, remonte);
  }
  // Le corps suit la lame : il avance d’un grand pas à chaque coup.
  if (attaque.temps < annonce + frappe) {
    boss.x += Math.cos(attaque.angle) * 330 * delta / 1000;
    boss.y += Math.sin(attaque.angle) * 200 * delta / 1000;
  }
  if (attaque.temps < annonce + frappe + retour) return;
  if (dernier) return finirAttaqueAratyr(boss, furie, 1000);
  attaque.coup++;
  attaque.temps = 0;
  attaque.porte = false;
  attaque.angle = undefined;
}

// ---------- Lame lancée ----------

function avancerLameLancee(scene, boss, attaque, delta, temps, furie) {
  // Arme la lame du chaos et vise le joueur, la lance, la regarde voler, puis la rattrape.
  const L = ARATYR_LANCER;
  const pieds = boss.y + ARATYR_PIEDS;
  poserAratyr(boss, "lancer");
  if (!attaque.vol) {
    const p = attaque.temps / L.annonce;
    boss.image = p < 0.15 ? 0 : p < 0.55 ? 1 : 2;
    // Il suit le joueur des yeux, puis fige sa visée juste avant de lancer.
    if (p < 0.75) {
      boss.sens = scene.joueur.x < boss.x ? -1 : 1;
      attaque.depart = { x: boss.x + ARATYR_MAIN_LANCER.x * boss.sens, y: pieds };
      attaque.angle = Math.atan2(scene.joueur.y + CATHEDRALE_PIEDS - attaque.depart.y, scene.joueur.x - attaque.depart.x);
    }
    dessinerCouloirAratyr(boss.dessin, attaque.depart.x, attaque.depart.y, attaque.angle, L.portee, L.demiLargeur, p);
    if (passeInstant(attaque.temps, delta, L.annonce - 140)) scene.sonCombat?.("aratyrTaille");
    if (attaque.temps >= L.annonce) lancerLameChaos(scene, boss, attaque);
    return;
  }
  const vol = attaque.vol;
  vol.age += delta;
  if (vol.prise !== undefined) {
    // Il a rattrapé la lame : il revient en garde.
    boss.image = vol.age - vol.prise < 260 ? 6 : 7;
    if (vol.age - vol.prise >= 520) finirAttaqueAratyr(boss, furie, 800);
    return;
  }
  const rythme = furie ? 0.85 : 1;
  if (vol.age < 120) boss.image = 3;
  else if (vol.age < 320) boss.image = 4;
  else boss.image = 5;
  if (vol.demiTour === undefined) {
    // À l’aller, elle ralentit en approchant de sa portée.
    const u = Math.min(1, vol.age / (L.aller * rythme));
    const p = 1 - (1 - u) * (1 - u);
    vol.x = attaque.depart.x + (vol.loin.x - attaque.depart.x) * p;
    vol.y = attaque.depart.y + (vol.loin.y - attaque.depart.y) * p;
    vol.hauteur = -ARATYR_MAIN_LANCER.y + (L.vol + ARATYR_MAIN_LANCER.y) * part(vol.age, 0, 150);
    if (u >= 1) retournerLameChaos(scene, boss, attaque);
  } else {
    // Au retour, elle accélère et repasse par l’endroit où se tenait le joueur quand elle a fait demi-tour.
    const u = Math.min(1, (vol.age - vol.demiTour) / (L.retour * rythme));
    const p = u * u;
    const main = { x: boss.x + ARATYR_MAIN_PRISE.x * boss.sens, y: pieds };
    const point = pointCourbe(vol.loin, vol.controle, main, p);
    vol.x = point.x;
    vol.y = point.y;
    vol.hauteur = L.vol + (-ARATYR_MAIN_PRISE.y - L.vol) * part(u, 0.8, 1);
    dessinerRetourLame(boss.dessin, vol, main, p);
    if (u >= 1) return rattraperLameChaos(scene, boss, attaque);
  }
  faireTournoyerLame(scene, boss, attaque, delta, temps);
}

function lancerLameChaos(scene, boss, attaque) {
  // La lame quitte sa main en tournoyant vers le point visé.
  const L = ARATYR_LANCER;
  scene.sonCombat?.("aratyrBrume");
  attaque.lame = scene.add.image(0, 0, "aratyr-lame-chaos").setOrigin(62 / 128, 0.5).setScale(2).setDepth(3.08);
  attaque.vol = {
    age: 0, x: attaque.depart.x, y: attaque.depart.y, hauteur: -ARATYR_MAIN_LANCER.y, touche: false,
    loin: { x: attaque.depart.x + Math.cos(attaque.angle) * L.portee, y: attaque.depart.y + Math.sin(attaque.angle) * L.portee },
  };
}

function retournerLameChaos(scene, boss, attaque) {
  // Au bout de sa course, la lame fait demi-tour. Elle visera l’endroit où se tient le joueur à cet instant.
  const vol = attaque.vol;
  const pieds = boss.y + ARATYR_PIEDS;
  const main = { x: boss.x + ARATYR_MAIN_PRISE.x * boss.sens, y: pieds };
  const joueur = { x: scene.joueur.x, y: scene.joueur.y + CATHEDRALE_PIEDS };
  // Une courbe passe à mi-chemin par le point de contrôle moitié moins que par ses bouts :
  // ce contrôle la fait passer exactement par le joueur.
  vol.controle = { x: 2 * joueur.x - (vol.loin.x + main.x) / 2, y: 2 * joueur.y - (vol.loin.y + main.y) / 2 };
  vol.demiTour = vol.age;
  vol.touche = false;
  scene.sonCombat?.("aratyrTaille");
}

function pointCourbe(debut, controle, fin, p) {
  // Un point d’une courbe qui part de debut, se penche vers controle et arrive à fin. p va de 0 à 1.
  const a = (1 - p) * (1 - p);
  const b = 2 * (1 - p) * p;
  const c = p * p;
  return { x: a * debut.x + b * controle.x + c * fin.x, y: a * debut.y + b * controle.y + c * fin.y };
}

function dessinerRetourLame(dessin, vol, main, p) {
  // Montre le chemin qui reste à la lame jusqu’à sa main.
  const points = [];
  for (let i = 0; i <= 12; i++) points.push(pointCourbe(vol.loin, vol.controle, main, p + (1 - p) * i / 12));
  dessin.lineStyle(2 * ARATYR_LANCER.demiLargeur, ARATYR_DANGER[0], 0.14);
  dessin.strokePoints(points);
  dessin.lineStyle(2, ARATYR_DANGER[1], 0.6);
  dessin.strokePoints(points);
}

function faireTournoyerLame(scene, boss, attaque, delta, temps) {
  // La lame tourne sur elle-même, laisse des étincelles, et blesse le joueur une fois par passage.
  const vol = attaque.vol;
  attaque.lame.setPosition(Math.round(vol.x), Math.round(vol.y - vol.hauteur));
  attaque.lame.rotation += boss.sens * 0.03 * delta;
  boss.ombre.fillStyle(0x07040c, 0.4);
  boss.ombre.fillEllipse(vol.x, vol.y, 120, 28);
  semerGrains(boss, vol.x, vol.y - vol.hauteur, 1, { couleurs: ARATYR_ETINCELLES, force: 50, duree: 320, taille: 3, etendue: 30 });
  const pieds = { x: scene.joueur.x, y: scene.joueur.y + CATHEDRALE_PIEDS };
  if (!vol.touche && Math.hypot(pieds.x - vol.x, pieds.y - vol.y) < ARATYR_LANCER.rayon) {
    vol.touche = blesserParAratyr(scene, boss, ARATYR_DEGATS_DEMON.lame, pieds.x, pieds.y, temps);
  }
}

function rattraperLameChaos(scene, boss, attaque) {
  // Il rattrape la lame au vol dans une gerbe d’étincelles.
  const vol = attaque.vol;
  attaque.lame.destroy();
  attaque.lame = null;
  vol.prise = vol.age;
  boss.image = 6;
  scene.sonCombat?.("aratyrPoigne");
  scene.cameras.main.shake(120, 0.005);
  semerGrains(boss, vol.x, vol.y - vol.hauteur, 12, { couleurs: ARATYR_ETINCELLES, force: 200, duree: 400, taille: 3 });
}

// ---------- Croix du chaos ----------

function avancerCroixChaos(scene, boss, attaque, delta, temps, furie) {
  // Croise ses deux lames au-dessus de sa tête, puis les abat en X : la croix reste gravée dans les dalles,
  // brûle de plus en plus fort, puis explose du centre vers ses quatre bouts.
  const C = ARATYR_CROIX;
  if (attaque.coup === 0) {
    if (approcherAratyr(scene, boss, attaque, delta, C.approche, furie)) return;
    attaque.coup = 1;
    attaque.temps = 0;
    attaque.branches = [];
    attaque.braise = 0;
  }
  const annonce = C.annonce * (furie ? 0.85 : 1);
  const seconde = annonce + C.ecart;
  const explosion = seconde + C.braise * (furie ? 0.8 : 1);
  const fin = explosion + C.explosion;
  const t = attaque.temps;
  poserAratyr(boss, "croix");
  if (t < annonce) {
    // Il vise le joueur, puis fige la croix juste avant de frapper.
    if (t < annonce * 0.75) viserCroix(scene, boss, attaque);
    boss.image = Math.min(3, Math.floor(4 * t / annonce));
    for (const angle of [attaque.angle + Math.PI / 4, attaque.angle - Math.PI / 4]) {
      const debut = { x: attaque.centre.x - Math.cos(angle) * C.bras, y: attaque.centre.y - Math.sin(angle) * C.bras };
      dessinerCouloirAratyr(boss.dessin, debut.x, debut.y, angle, 2 * C.bras, C.demiLargeur, t / annonce);
    }
    if (passeInstant(t, delta, annonce - 140)) scene.sonCombat?.("aratyrTaille");
    return;
  }
  if (passeInstant(t, delta, seconde - 140)) scene.sonCombat?.("aratyrTaille");
  if (!attaque.premiere) {
    attaque.premiere = true;
    graverCroix(scene, boss, attaque, attaque.angle + Math.PI / 4, false, temps);
  }
  if (t >= seconde && !attaque.seconde) {
    attaque.seconde = true;
    graverCroix(scene, boss, attaque, attaque.angle - Math.PI / 4, true, temps);
  }
  if (t < seconde) boss.image = 4;
  else if (t < fin) boss.image = t < seconde + 150 ? 5 : 6;
  else boss.image = 7;
  // La croix palpite de plus en plus vite avant d’exploser, puis s’éteint.
  attaque.braise += delta * (0.015 + 0.05 * part(t, seconde, explosion));
  let lueur = 0.6 + 0.4 * Math.sin(attaque.braise);
  if (t >= explosion) lueur = 1 - part(t, fin, fin + 500);
  if (t >= seconde && t < explosion) {
    for (const branche of attaque.branches) {
      dessinerCouloirAratyr(boss.dessin, attaque.centre.x, attaque.centre.y, branche.angle, branche.longueur, C.demiLargeur, part(t, seconde, explosion));
    }
  }
  dessinerBalafres(boss, attaque.branches, lueur);
  if (t >= explosion) faireExploserCroix(scene, boss, attaque, part(t, explosion, fin), delta, temps);
  if (t >= fin + 500) finirAttaqueAratyr(boss, furie, 800);
}

function viserCroix(scene, boss, attaque) {
  // Place le centre de la croix devant lui, vers le joueur, sans qu’elle sorte du disque.
  const { dx, dy } = mesurerJoueur(scene, boss);
  boss.sens = dx < 0 ? -1 : 1;
  attaque.angle = Math.atan2(dy, dx);
  const pieds = boss.y + ARATYR_PIEDS;
  let devant = ARATYR_CROIX.devant;
  let centre = { x: boss.x + Math.cos(attaque.angle) * devant, y: pieds + Math.sin(attaque.angle) * devant };
  while (devant > 0 && !surDisque(boss.abime, centre.x, centre.y)) {
    devant -= 20;
    centre = { x: boss.x + Math.cos(attaque.angle) * devant, y: pieds + Math.sin(attaque.angle) * devant };
  }
  attaque.centre = centre;
}

function graverCroix(scene, boss, attaque, angle, remonte, temps) {
  // Une lame tranche un bras de la croix : la traînée de lumière passe, puis la balafre reste dans les dalles.
  // Les deux traînées de lumière visent le même côté, l’une descend, l’autre remonte : elles se croisent devant lui.
  const C = ARATYR_CROIX;
  const centre = centreBalayage(boss);
  montrerTaillade(scene, centre.x, centre.y, attaque.angle, remonte);
  scene.cameras.main.shake(160, 0.008);
  const pieds = { x: scene.joueur.x, y: scene.joueur.y + CATHEDRALE_PIEDS };
  let touche = false;
  for (const direction of [angle, angle + Math.PI]) {
    // Chaque moitié de la balafre part du centre de la croix et s’arrête au bord du disque.
    const points = [];
    for (let avance = 0; avance <= C.bras; avance += 25) {
      const ecart = avance === 0 ? 0 : (Math.random() - 0.5) * 14;
      points.push({
        x: attaque.centre.x + Math.cos(direction) * avance - Math.sin(direction) * ecart,
        y: attaque.centre.y + Math.sin(direction) * avance + Math.cos(direction) * ecart,
      });
    }
    const gardes = garderSurDisque(boss.abime, points);
    const longueur = (gardes.length - 1) * 25;
    attaque.branches.push({ angle: direction, points: gardes, longueur, eclats: 1 });
    for (const point of gardes) {
      semerGrains(boss, point.x, point.y, 2, { couleurs: ARATYR_ETINCELLES, force: 180, angle: -Math.PI / 2, ouverture: 1.4, gravite: 500, duree: 420, taille: 3 });
    }
    if (joueurDansCouloir(pieds, attaque.centre.x, attaque.centre.y, direction, longueur, C.demiLargeur)) touche = true;
  }
  if (touche) blesserParAratyr(scene, boss, ARATYR_DEGATS_DEMON.croix, pieds.x, pieds.y, temps);
}

function dessinerBalafres(boss, branches, lueur) {
  // Dessine les balafres de la croix sur les dalles : une lueur violette, une fente noire, un cœur clair.
  for (const branche of branches) {
    boss.ombre.lineStyle(16, 0x5a1fa8, 0.4 * lueur);
    boss.ombre.strokePoints(branche.points);
    boss.ombre.lineStyle(5, 0x0c0912, Math.min(1, 2 * lueur));
    boss.ombre.strokePoints(branche.points);
    boss.ombre.lineStyle(2, 0xe2b8ff, lueur);
    boss.ombre.strokePoints(branche.points);
  }
}

function faireExploserCroix(scene, boss, attaque, progression, delta, temps) {
  // L’explosion court du centre vers les quatre bouts de la croix. Elle blesse le joueur qu’elle atteint.
  const C = ARATYR_CROIX;
  if (!attaque.explose) {
    attaque.explose = true;
    scene.sonCombat?.("aratyrFracas");
    scene.sonCombat?.("aratyrPilier");
    scene.cameras.main.shake(500, 0.016);
    boss.eclair = 0.25;
    ondeAnubis(boss, attaque.centre.x, attaque.centre.y, 320, 700, ARATYR_VIOLET, 0.42);
    jouerEffetAratyr(scene, attaque.centre.x, attaque.centre.y, "aratyr-eclat", 3.05);
  }
  const pieds = { x: scene.joueur.x, y: scene.joueur.y + CATHEDRALE_PIEDS };
  for (const branche of attaque.branches) {
    const front = Math.min(branche.longueur, C.bras * progression);
    // Un éclat jaillit tous les 50 pixels atteints par l’explosion.
    while (branche.eclats * 50 <= front) {
      const point = branche.points[Math.min(branche.points.length - 1, branche.eclats * 2)];
      jouerEffetAratyr(scene, point.x, point.y, "aratyr-eclat", 3.05);
      semerGrains(boss, point.x, point.y, 5, { couleurs: ARATYR_ETINCELLES, force: 260, angle: -Math.PI / 2, ouverture: 1.6, gravite: 600, duree: 500, taille: 4 });
      branche.eclats++;
    }
    if (!attaque.touche && joueurDansCouloir(pieds, attaque.centre.x, attaque.centre.y, branche.angle, front, C.demiLargeur)) {
      attaque.touche = blesserParAratyr(scene, boss, ARATYR_DEGATS_DEMON.explosion, pieds.x, pieds.y, temps);
    }
  }
}

// ---------- Plongeon ailé ----------

function avancerPlongeon(scene, boss, attaque, delta, temps, furie) {
  // S’accroupit, s’envole hors de l’image, traque le joueur par son ombre, puis plonge et plante ses deux lames.
  const P = ARATYR_PLONGEON;
  const decolle = P.accroupi;
  const vole = decolle + P.envol;
  const plonge = vole + P.traque * (furie ? 0.8 : 1);
  const touche = plonge + P.chute;
  const arrache = touche + P.plante * (furie ? 0.75 : 1);
  const fin = arrache + P.arrache;
  const t = attaque.temps;
  const pieds = boss.y + ARATYR_PIEDS;
  if (t < decolle) {
    poserAratyr(boss, "envol");
    boss.image = t < decolle / 2 ? 0 : 1;
    boss.sens = scene.joueur.x < boss.x ? -1 : 1;
    return;
  }
  if (passeInstant(t, delta, decolle)) decollerAratyr(scene, boss);
  if (t < plonge) {
    poserAratyr(boss, "envol");
    if (t < decolle + 100) boss.image = 2;
    else if (t < decolle + 200) boss.image = 3;
    else boss.image = 4 + Math.floor(t / 90) % 4;
    const u = part(t, decolle, vole);
    boss.hauteur = P.hauteur * u * u;
    traquerJoueur(scene, boss, plonge - P.verrou, t, delta, furie);
    dessinerCercleAratyr(boss.dessin, boss.x, pieds, P.rayon, part(t, plonge - P.verrou, plonge));
    if (passeInstant(t, delta, plonge - P.verrou)) scene.sonCombat?.("aratyrOeil");
    return;
  }
  if (t < touche) {
    // Il tombe de plus en plus vite, les lames pointées vers le sol.
    poserAratyr(boss, "plonge");
    boss.image = t < plonge + P.chute / 2 ? 0 : 1;
    const u = part(t, plonge, touche);
    boss.hauteur = P.hauteur * (1 - u * u);
    dessinerCercleAratyr(boss.dessin, boss.x, pieds, P.rayon, 1);
    if (passeInstant(t, delta, plonge)) scene.sonCombat?.("aratyrTaille");
    return;
  }
  if (passeInstant(t, delta, touche)) planterLames(scene, boss, temps);
  if (t < arrache) {
    // Ses lames restent plantées : c’est le moment de le frapper.
    boss.image = t < touche + 120 ? 2 : 3 + Math.floor((t - touche) / 220) % 3;
    return;
  }
  if (passeInstant(t, delta, arrache)) scene.sonCombat?.("aratyrRacle");
  boss.image = t < arrache + P.arrache / 2 ? 6 : 7;
  if (t >= fin) finirAttaqueAratyr(boss, furie, 700);
}

function decollerAratyr(scene, boss) {
  // D’un coup d’ailes, il s’arrache au disque dans un nuage de poussière. En l’air, on ne peut plus le toucher.
  const pieds = boss.y + ARATYR_PIEDS;
  scene.sonCombat?.("aratyrBrume");
  scene.cameras.main.shake(220, 0.008);
  ondeAnubis(boss, boss.x, pieds, 260, 600, ARATYR_VIOLET, 0.42);
  for (const cote of [-1, 1]) jouerEffetAratyr(scene, boss.x + cote * 60, pieds + 10, "aratyr-poussiere", 1.6);
  semerGrains(boss, boss.x, pieds, 30, { couleurs: ARATYR_POUSSIERE, force: 340, angle: -Math.PI / 2, ouverture: 3, gravite: 700, duree: 700, taille: 5 });
  rendreAratyrAttaquable(scene, boss, false);
}

function traquerJoueur(scene, boss, verrou, t, delta, furie) {
  // Son ombre glisse vers les pieds du joueur, puis s’arrête un instant avant qu’il plonge.
  if (t >= verrou) return;
  const { dx, dy, distance } = mesurerJoueur(scene, boss);
  boss.sens = dx < 0 ? -1 : 1;
  const pas = Math.min(distance, ARATYR_PLONGEON.vitesse * (furie ? 1.3 : 1) * delta);
  boss.x += dx / distance * pas;
  boss.y += dy / distance * pas;
}

function planterLames(scene, boss, temps) {
  // Il s’écrase sur le disque et y plante ses deux lames : le choc blesse le joueur pris sous lui.
  const P = ARATYR_PLONGEON;
  const pieds = boss.y + ARATYR_PIEDS;
  const lames = { x: boss.x + 90 * boss.sens, y: pieds + 4 };
  boss.hauteur = 0;
  rendreAratyrAttaquable(scene, boss, true);
  poserAratyr(boss, "plonge");
  scene.sonCombat?.("aratyrFracas");
  scene.sonCombat?.("aratyrPilier");
  scene.cameras.main.shake(500, 0.022);
  boss.eclair = 0.4;
  ondeAnubis(boss, boss.x, pieds, 2 * P.rayon, 700, ARATYR_VIOLET, 0.42);
  ondeAnubis(boss, boss.x, pieds, 3 * P.rayon, 1000, ARATYR_VIOLET, 0.42);
  jouerEffetAratyr(scene, lames.x, lames.y, "aratyr-eclat", 3.05);
  for (const cote of [-1, 1]) jouerEffetAratyr(scene, boss.x + cote * 80, pieds + 10, "aratyr-poussiere", 1.6);
  semerGrains(boss, lames.x, lames.y, 30, { couleurs: ARATYR_POUSSIERE, force: 360, angle: -Math.PI / 2, ouverture: 2.6, gravite: 900, duree: 700, taille: 5 });
  semerGrains(boss, lames.x, lames.y, 20, { couleurs: ARATYR_ETINCELLES, force: 280, duree: 450, taille: 4 });
  if (piedsDansCercle(scene, boss.x, pieds, P.rayon)) blesserParAratyr(scene, boss, ARATYR_DEGATS_DEMON.plongeon, boss.x, pieds, temps);
}

// ---------- Fin de la deuxième phase ----------

function commencerFureurAratyr(scene, boss) {
  // Sa deuxième barre de vie est vide : il arrête tout, la lame lancée disparaît et il redescend s’il volait.
  // Puis la caméra coupe sur lui : sa fureur commence, et avec elle le duel final.
  if (boss.attaque && boss.attaque.lame) boss.attaque.lame.destroy();
  boss.attaque = null;
  boss.hauteur = 0;
  boss.presence = 1;
  boss.noirceur = 0;
  boss.regard = -1;
  boss.nuit = 0;
  chasserBrume(boss);
  changerEtatAratyr(scene, boss, "fureur", true);
  boss.coupe = true;
  preparerDuelAratyr(scene, boss);
}
