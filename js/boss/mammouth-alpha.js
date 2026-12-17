function demarrerAlpha(scene) {
  // Prépare l’arrivée du Mammouth au-dessus de la caméra.
  scene.prochainSpawnEnnemi = Infinity;
  const x = scene.joueur.x;
  const y = scene.joueur.y - scene.scale.height / 2 - 300;
  const boss = scene.add.rectangle(x, y, 196, 176).setVisible(false);
  const pv = vieBoss(scene, 2700);
  Object.assign(boss, {
    direction: 0, estBoss: true, mammouthAlpha: true, solide: true, pv, pvMax: pv, pvAffiche: pv,
    departY: y, arretY: scene.joueur.y - 200, etat: "arrivee", age: 0, cycle: 0, dernierCoup: "", troupeauAppele: false, frappeTemps: 0,
    prochainSonImpact: 0, prochaineSecousse: 0,
    ombre: scene.add.graphics().setDepth(0.5),
    dessin: scene.add.graphics().setDepth(2),
    sprite: scene.add.image(x, y, "mammouth-alpha-face", 0).setScale(2.5).setDepth(1.5)
  });
  // La pose de face sert aussi de base au souffle, à la résolution native du sprite.
  if (!scene.textures.exists("alpha-souffle")) scene.textures.createCanvas("alpha-souffle", 112, 96);
  boss.poseSouffle = scene.textures.get("alpha-souffle");
  boss.diagonale = scene.textures.get("mammouth-alpha-angles").get(0);
  boss.face = scene.textures.get("mammouth-alpha-face").get(8);
  // Réutilise les mêmes nuages pendant tous les souffles du combat.
  boss.brume = scene.add.container(0, 0).setDepth(-0.5).setVisible(false);
  for (let i = 0; i < 45; i++) boss.brume.add(scene.add.image(0, 0, "brume-alpha", i % 8));
  boss.cretes = scene.add.container(0, 0).setDepth(1.9).setVisible(false);
  for (let i = 0; i < 5; i++) boss.cretes.add(scene.add.image(0, 0, "onde-alpha", 0).setScale(3));
  scene.boss = boss;
  creerHudBoss(scene, boss);
  noteBoss(scene, 65, 1, 0.2, 0, "triangle", 230);
}

function chocAlpha(scene, boss) {
  // Un choc au sol soulève une couronne de givre et fait trembler la caméra.
  scene.cameras.main.shake(270, 0.012);
  noteBoss(scene, 130, 0.45, 0.3, 0, "triangle", 30);
  for (let i = 0; i < 16; i++) {
    const angle = i * Math.PI / 8;
    souffleBoss(scene, boss.x, boss.y + 75, 16, i % 2 ? 0xbffaff : 0x519cd0,
      Math.cos(angle) * 170, Math.sin(angle) * 68 - 30, 470);
  }
}

function choisirCoupAlpha(boss, distance) {
  // La distance prime sur le cycle. Au contact, laisser une ouverture entre deux coups.
  if (distance > 500) return "charge";
  if (distance < 190 && boss.dernierCoup !== "defenses") return "defenses";
  const cycle = ["saut", "glace", "charge", "glace", "saut", "charge"];
  return cycle[boss.cycle++ % cycle.length];
}

function pasDirectionAlpha(depart, cible) {
  // Les huit orientations forment un cercle, avec la face au numéro zéro.
  const ecart = (cible - depart + 8) % 8;
  if (!ecart) return depart;
  return (depart + (ecart <= 4 ? 1 : 7)) % 8;
}

function poseDirectionAlpha(boss, pose) {
  // Partage les poses de droite et de gauche par symétrie.
  const vue = Math.min(boss.direction, 8 - boss.direction);
  const texture = ["mammouth-alpha-face", "mammouth-alpha-angles", "mammouth-alpha",
    "mammouth-alpha-angles", "mammouth-alpha-angles"][vue];
  const debut = [0, 0, 0, 8, 16][vue];
  boss.sprite.setFlipX(boss.direction > 4);
  if (boss.sprite.texture.key !== texture) boss.sprite.setTexture(texture);
  boss.sprite.setFrame(debut + pose);
}

const PREPARATION_SAUT_ALPHA = 380;
const PREPARATION_GIVRE_ALPHA = 720;

function viserAlpha(scene, boss) {
  // Prépare la cible du coup. Seul le souffle peut encore pivoter après l’annonce.
  const dx = scene.joueur.x - boss.x;
  const dy = scene.joueur.y - boss.y;
  const distance = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);
  const type = choisirCoupAlpha(boss, distance);
  const durees = {
    saut: PREPARATION_SAUT_ALPHA + 700,
    glace: PREPARATION_GIVRE_ALPHA + 1550,
    defenses: 530,
    charge: 760,
  };
  const attaque = {
    direction: (Math.round(Math.atan2(dx, dy) * 4 / Math.PI) + 8) % 8,
    type, angle, departX: boss.x, departY: boss.y, x: scene.joueur.x, y: scene.joueur.y,
    duree: durees[type], distanceCharge: Math.max(RUEE_DISTANCE, distance + 80)
  };
  if (type === "charge") attaque.demiLargeur = 105;
  if (type === "saut") attaque.directions = directionsAlpha(angle);
  if (type === "glace") {
    // Le cône reste fixe pendant la préparation, même si le joueur bouge.
    attaque.inclinaison = Math.atan2(dx, dy);
    const vue = Math.min(attaque.direction, 8 - attaque.direction);
    const sens = dx < 0 ? -1 : 1;
    if (vue === 1) attaque.decalage = sens * 40;
    const bout = vue <= 1 ? courbeTrompeAlpha(boss, attaque, 1, 0).at(-1) : {
      x: boss.x + sens * [0, 0, 114, 100, 0][vue],
      y: boss.y + (vue === 4 ? -104 : vue === 3 ? -75 : 43)
    };
    attaque.x = bout.x;
    attaque.y = bout.y;
    attaque.angle = Math.atan2(scene.joueur.y - bout.y, scene.joueur.x - bout.x);
  }
  if (type === "defenses") {
    attaque.x = boss.x + 123 * Math.cos(angle);
    attaque.y = boss.y + 123 * Math.sin(angle);
  }
  boss.attaque = attaque;
  boss.etat = "attaque";
  boss.age = 0;
  boss.prochainPas = 0;
  noteBoss(scene, 95, 0.52, 0.13, 0, "sawtooth", 48);
}

function crierAlpha(scene, boss) {
  // Le cri interrompt le coup en cours une seule fois, même si les quatre renforts meurent.
  boss.troupeauAppele = true;
  boss.brume.setVisible(false);
  boss.etat = "enrage";
  boss.attaque = { type: "appel", direction: 0, duree: 1550 };
  boss.prochainPas = 0;
  boss.age = 0;
  boss.ondes = null;
  boss.cretes.setVisible(false);
  scene.cameras.main.shake(300, 0.005, true);
  noteBoss(scene, 90, 0.38, 0.18, 0, "triangle", 260);
}

function animerCriAlpha(scene, boss, p) {
  // Le choc arrive au sommet de l’inspiration, puis trois anneaux traversent le terrain.
  const a = boss.attaque;
  if (boss.age < 320) return;
  if (!a.cri) {
    a.cri = true;
    scene.sonCombat?.("alpha-appel");
    scene.cameras.main.shake(980, 0.016, true);
    for (let i = 0; i < 16; i++) {
      const angle = i * Math.PI / 8;
      souffleBoss(scene, boss.x, boss.y + 75, 16, 0xd7e9ef,
        Math.cos(angle) * 235, Math.sin(angle) * 95, 680);
    }
  }
  for (let i = 0; i < 3; i++) {
    const t = (boss.age - 320 - i * 165) / 900;
    if (t < 0 || t >= 1) continue;
    const rayon = 42 + 535 * t;
    boss.dessin.lineStyle(12 * (1 - t), 0x7be6ff, 0.5 * (1 - t)).strokeCircle(boss.x, boss.y, rayon);
    boss.dessin.lineStyle(3, 0xffffff, 1 - t).strokeCircle(boss.x, boss.y, rayon + 5);
  }
  boss.sprite.y -= Math.sin(p * Math.PI) * 12;
}

function appelerTroupeau(scene) {
  // Un mammouth entre par chaque bord, juste hors du champ de la caméra.
  const type = { ...bestiaire.find(e => e.image === "mammouth"), troupeauAlpha: true };
  const vue = scene.cameras.main.worldView;
  creerEnnemi(scene, type, vue.left - 60, vue.centerY);
  creerEnnemi(scene, type, vue.right + 60, vue.centerY);
  creerEnnemi(scene, type, vue.centerX, vue.top - 60);
  creerEnnemi(scene, type, vue.centerX, vue.bottom + 60);
}

const PORTEE_SOUFFLE = 540;
const OUVERTURE_SOUFFLE = 0.46;

function dansSouffleAlpha(joueur, a, longueur) {
  // Projette le joueur sur l’axe du jet et mesure son écart à cet axe.
  const dx = joueur.x - a.x;
  const dy = joueur.y - a.y;
  const avance = dx * Math.cos(a.angle) + dy * Math.sin(a.angle);
  const ecart = dy * Math.cos(a.angle) - dx * Math.sin(a.angle);
  return avance >= 0 && avance <= longueur && Math.abs(ecart) <= avance * OUVERTURE_SOUFFLE;
}

function courbeTrompeAlpha(boss, attaque, levee, vibration) {
  // La trompe va de la ligne 47 aux narines (76) sur le sprite de face.
  let x = boss.x + (attaque.decalage || 0);
  let y = boss.y - 2.5 + (attaque.decalage ? 7.5 : 0);
  const points = [{ x, y }];
  const visee = Math.max(-2.55, Math.min(2.55, attaque.inclinaison));
  for (let i = 1; i <= 29; i++) {
    const t = i / 29;
    const p = Math.max(0, Math.min(1, (levee - 0.15 * t) / 0.85));
    const angle = visee * (1 - (1 - t) ** 3) * p * p * (3 - 2 * p)
      + vibration * t ** 3 * Math.sin(boss.age * 0.049 - 4 * t);
    x += 2.5 * Math.sin(angle);
    y += 2.5 * Math.cos(angle);
    points.push({ x, y, angle });
  }
  return points;
}

function animerTrompeAlpha(boss, levee, vibration) {
  // Reprend les lignes du véritable sprite, en gardant la racine et les narines intactes.
  const a = boss.attaque;
  const vue = Math.min(boss.direction, 8 - boss.direction);
  if (vue >= 2) {
    const pose = vibration ? Math.floor(boss.age / 100) % 4 : Math.floor(levee * 3);
    poseDirectionAlpha(boss, vue === 2 ? 30 + pose + (vibration ? 4 : 0) : pose);
    a.boutX = a.x + vibration * 20 * Math.sin(boss.age * 0.049);
    a.boutY = a.y + vibration * 20 * Math.cos(boss.age * 0.049);
    return;
  }
  if (boss.sprite.texture.key !== "alpha-souffle") boss.sprite.setTexture("alpha-souffle");
  boss.sprite.setFlipX(false);
  const points = courbeTrompeAlpha(boss, a, levee, vibration);
  const g = boss.poseSouffle.getContext();
  const image = boss.face.source.image;
  const origine = boss.face.cutX;
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, 112, 96);
  const base = a.decalage ? boss.diagonale : boss.face;
  g.save();
  if (a.decalage < 0) {
    g.translate(112, 0);
    g.scale(-1, 1);
  }
  g.drawImage(base.source.image, base.cutX, 0, 112, 96, 0, 0, 112, 96);
  g.restore();
  const bout = points.at(-1);
  a.boutX = bout.x;
  a.boutY = bout.y;
  if (levee < 0.06 && vibration === 0) return;
  // Fourrure derrière la partie mobile, entre les deux défenses.
  g.save();
  if (a.decalage) g.translate(a.decalage / 2.5, 3);
  g.fillStyle = "#171329";
  g.fillRect(48, 47, 16, 34);
  g.fillStyle = "#542947";
  g.fillRect(50, 50, 12, 17);
  g.fillStyle = "#864042";
  g.fillRect(49, 56, 14, 8);
  g.fillRect(51, 61, 4, 9);
  g.fillRect(57, 61, 4, 9);
  g.restore();
  for (let i = 1; i <= 26; i++) {
    const point = points[i];
    const ligne = 46 + i;
    const rayon = ligne < 58 ? 8 : ligne < 66 ? 7 : 6;
    g.save();
    g.translate(56 + (point.x - boss.x) / 2.5, 48 + (point.y - boss.y) / 2.5);
    g.rotate(-point.angle);
    // Le léger recouvrement évite les trous sur les courbes serrées.
    g.drawImage(image, origine + 56 - rayon, ligne, 2 * rayon, 1, -rayon, -1.6, 2 * rayon, 2);
    g.restore();
  }
  g.save();
  g.translate(56 + (bout.x - boss.x) / 2.5, 48 + (bout.y - boss.y) / 2.5);
  g.rotate(-bout.angle);
  g.drawImage(image, origine + 49, 73, 14, 8, -7, -3, 14, 8);
  g.restore();
}

function suivreSouffleAlpha(boss, joueur, delta) {
  // Seul le temps écoulé depuis la sortie de la glace compte pour la rotation.
  const temps = Math.min(delta, boss.age - PREPARATION_GIVRE_ALPHA);
  if (temps <= 0) return;
  const a = boss.attaque;
  const cible = Math.atan2(joueur.y - a.y, joueur.x - a.x);
  const ecart = cible - a.angle;
  const rotation = Math.atan2(Math.sin(ecart), Math.cos(ecart));
  const limite = 25 * Math.PI / 180 * temps / 1000;
  const pas = Math.max(-limite, Math.min(limite, rotation));
  a.angle += pas;

  // De face et de trois quarts, la trompe est dessinée depuis la verticale.
  if (a.direction === 0 || a.direction === 1 || a.direction === 7) {
    a.inclinaison -= pas;
    const bout = courbeTrompeAlpha(boss, a, 1, 0).at(-1);
    a.x = bout.x;
    a.y = bout.y;
  }
}

function soufflerGlaceAlpha(scene, boss, temps, delta) {
  // Le cône annoncé, la brume et les dégâts utilisent la même visée.
  const a = boss.attaque;
  suivreSouffleAlpha(boss, scene.joueur, delta);
  const g = boss.dessin;
  g.setDepth(-0.5);
  const age = boss.age - PREPARATION_GIVRE_ALPHA;
  const levee = Math.min(1, boss.age / PREPARATION_GIVRE_ALPHA);
  animerTrompeAlpha(boss, levee, age < 0 ? 0 : 0.14);
  const longueur = PORTEE_SOUFFLE * Math.min(1, Math.max(0, age / 300));
  const portee = age < 0 ? PORTEE_SOUFFLE : longueur;
  const largeur = portee * OUVERTURE_SOUFFLE;
  const dx = Math.cos(a.angle);
  const dy = Math.sin(a.angle);
  const x = a.x + dx * portee;
  const y = a.y + dy * portee;
  const x1 = x - dy * largeur;
  const y1 = y + dx * largeur;
  const x2 = x + dy * largeur;
  const y2 = y - dx * largeur;
  if (age < 0) {
    g.fillStyle(0x349bff, 0.12).fillTriangle(a.x, a.y, x1, y1, x2, y2);
    g.lineStyle(3, 0xb9ffff, 0.85).strokeTriangle(a.x, a.y, x1, y1, x2, y2);
    g.strokeCircle(a.boutX, a.boutY, 6 - age / 32);
    return false;
  }
  if (!a.souffle) {
    a.souffle = true;
    scene.sonCombat?.("alpha-glace");
  }
  // Trois courants de brume s’élargissent en roulant sur eux-mêmes.
  boss.brume.setVisible(true);
  for (let i = 0; i < boss.brume.list.length; i++) {
    const nuage = boss.brume.list[i];
    const voie = i % 3 - 1;
    const distance = (age * (0.88 - Math.abs(voie) * 0.15) + i * 12) % PORTEE_SOUFFLE;
    nuage.setVisible(distance <= longueur);
    if (!nuage.visible) continue;
    const t = distance / PORTEE_SOUFFLE;
    const ecart = distance * (voie * 0.29 + 0.085 * Math.sin(i * 42 + age / 220));
    // Le frémissement de la trompe ne modifie pas la zone de dégâts.
    nuage.setPosition(Math.round(a.x + (a.boutX - a.x) * (1 - t) + dx * distance - dy * ecart),
      Math.round(a.y + (a.boutY - a.y) * (1 - t) + dy * distance + dx * ecart));
    nuage.setScale(0.68 + t * (3.9 + Math.sin(i) * 0.7));
    nuage.setRotation(i + age * (voie || 1) / 650);
    nuage.setAlpha((0.72 - 0.43 * t) * Math.min(1, (1 - t) * 6));
  }
  for (let i = 0; i < 54; i++) {
    const distance = (age * (0.78 + i % 4 * 0.12) + i * 137) % PORTEE_SOUFFLE;
    if (distance > longueur) continue;
    const ecart = Math.sin(i * 35 + age / 350) * distance * OUVERTURE_SOUFFLE;
    const px = Math.round(a.x + dx * distance - dy * ecart);
    const py = Math.round(a.y + dy * distance + dx * ecart);
    const taille = 3 + i % 5 * 2;
    g.fillStyle(i % 3 ? 0xffffff : 0x88ebff, 0.9).fillRect(px, py, taille, taille);
  }
  return degatsSouffleAlpha(scene, a, longueur, temps);
}

function degatsSouffleAlpha(scene, a, longueur, temps) {
  // Le délai reste valable même si le joueur sort du jet puis y revient.
  if (temps < a.prochainGivre || temps < scene.joueur.prochainDegat) return false;
  if (!dansSouffleAlpha(scene.joueur, a, longueur)) return false;
  a.prochainGivre = temps + 800;
  infligerDegatsJoueur(scene.joueur, degatsBoss(scene, 24), a.x, a.y, temps, scene);
  return true;
}

function directionsAlpha(angle) {
  // Le premier rayon suit la direction du saut. Les quatre autres sont espacés de 72 degrés.
  const directions = [];
  for (let i = 0; i < 5; i++) {
    const cap = angle + i * 2 * Math.PI / 5;
    directions.push({ dx: Math.cos(cap), dy: Math.sin(cap) });
  }
  return directions;
}

function avancerOndesAlpha(scene, boss, delta, temps) {
  // Les cinq fronts continuent leur course depuis l’impact pendant que l’Alpha récupère.
  const ondes = boss.ondes;
  if (!ondes) return false;
  boss.cretes.setVisible(true);
  const avant = ondes.distance;
  ondes.distance += delta * 0.39;
  let touche = false;
  for (const [index, onde] of ondes.directions.entries()) {
    const { dx, dy } = onde;
    const x = ondes.x + dx * ondes.distance;
    const y = ondes.y + dy * ondes.distance;
    const crete = boss.cretes.list[index];
    crete.setPosition(x, y).setRotation(Math.atan2(dy, dx));
    crete.setFrame((Math.floor(ondes.distance / 22) + index) % 8);
    crete.setAlpha(Math.max(0, Math.min(1, (800 - ondes.distance) / 100)));
    // Teste tout le trajet entre deux images pour ne pas traverser le joueur à faible FPS.
    const px = scene.joueur.x - ondes.x;
    const py = scene.joueur.y - ondes.y;
    const projection = Math.max(avant, Math.min(ondes.distance, px * dx + py * dy));
    if (Math.hypot(px - dx * projection, py - dy * projection) <= 38) {
      touche = blesserParForeuse(scene, onde, 16, ondes.x, ondes.y, temps) || touche;
    }
  }
  if (ondes.distance >= 800) {
    boss.ondes = null;
    boss.cretes.setVisible(false);
  }
  return touche;
}

function animerCoupAlpha(boss, progression) {
  // Choisit l’image de l’attaque selon l’orientation du mammouth.
  const type = boss.attaque.type;
  const pose = Math.min(7, Math.floor(progression * 8));
  const face = boss.direction === 0;
  const profil = boss.direction === 2 || boss.direction === 6;
  if (!face && !profil && type !== "appel") {
    poseDirectionAlpha(boss, pose);
    return;
  }

  poseDirectionAlpha(boss, 0);
  if (type === "appel") {
    boss.sprite.setFrame([8, 10, 12, 13, 14, 15, 14, 13][pose]);
  } else if (type === "saut") {
    const imagesFace = [8, 9, 10, 12, 14, 15, 13, 10];
    const imagesProfil = [14, 16, 17, 18, 19, 19, 20, 16];
    boss.sprite.setFrame(face ? imagesFace[pose] : imagesProfil[pose]);
  } else if (type === "charge") {
    boss.sprite.setFrame(face ? 8 + pose % 3 : 38 + pose % 2);
  } else if (type === "defenses") {
    if (progression > 0.72) {
      const debut = face ? 14 : 26;
      boss.sprite.setFrame(progression < 0.87 ? debut : debut + 1);
    } else {
      boss.sprite.setFrame(face ? 8 + Math.floor(4 * progression) : 22 + Math.floor(6 * progression));
    }
  }
}

function avancerSautAlpha(scene, boss, fin) {
  // Après la préparation, le mammouth traverse les obstacles jusqu’à son atterrissage.
  const attaque = boss.attaque;
  const dureeVol = attaque.duree - PREPARATION_SAUT_ALPHA;
  const vol = Math.max(0, Math.min(1, (boss.age - PREPARATION_SAUT_ALPHA) / dureeVol));
  boss.solide = vol === 0 || vol === 1;
  boss.sousTerre = !boss.solide;
  boss.x = attaque.departX + (attaque.x - attaque.departX) * vol;
  boss.y = attaque.departY + (attaque.y - attaque.departY) * vol;
  // La hauteur vaut zéro au sol et atteint 245 pixels à mi-parcours.
  const hauteur = 245 * 4 * vol * (1 - vol);
  boss.sprite.setPosition(boss.x, boss.y - hauteur);
  if (fin) {
    scene.sonCombat?.("alpha-choc");
    chocAlpha(scene, boss);
    boss.ondes = { x: attaque.x, y: attaque.y, distance: 0, directions: attaque.directions };
  }
}

function avancerChargeAlpha(scene, boss, temps) {
  // Vérifie tout le trajet depuis l’image précédente pour ne pas traverser le joueur sans le toucher.
  const attaque = boss.attaque;
  if (attaque.avance === undefined) scene.sonCombat?.("alpha-charge");
  const debut = attaque.avance || 0;
  attaque.avance = Math.min(attaque.distanceCharge, (boss.age - attaque.duree) * 1.15);
  boss.x = attaque.departX + Math.cos(attaque.angle) * attaque.avance;
  boss.y = attaque.departY + Math.sin(attaque.angle) * attaque.avance;
  boss.sprite.setPosition(boss.x, boss.y);
  const profil = boss.direction === 2 || boss.direction === 6;
  const nombreImages = profil ? 4 : 8;
  poseDirectionAlpha(boss, Math.floor(attaque.avance / 50) % nombreImages);
  if (!joueurDansRuee(scene.joueur, attaque, debut - 30, attaque.avance + RUEE_POINTE)) return false;
  return blesserParForeuse(scene, attaque, 26, boss.x, boss.y, temps);
}

function avancerCoupAlpha(scene, boss, delta, temps) {
  // Joue l’attaque en cours et indique si le joueur a subi des dégâts.
  const attaque = boss.attaque;
  const progression = Math.min(1, boss.age / attaque.duree);
  let fin = progression === 1;
  let touche = false;
  if (attaque.type !== "glace") animerCoupAlpha(boss, progression);

  if (attaque.type === "appel") {
    if (fin) appelerTroupeau(scene);
    animerCriAlpha(scene, boss, progression);
    if (attaque.cri) repousserJoueurEnrage(scene, boss, delta, 360);
  } else if (attaque.type === "glace") {
    touche = soufflerGlaceAlpha(scene, boss, temps, delta);
  } else if (attaque.type === "charge") {
    dessinerCouloirRuee(boss, progression);
    if (progression < 1) return false;
    touche = avancerChargeAlpha(scene, boss, temps);
    fin = attaque.avance === attaque.distanceCharge;
  } else {
    const saut = attaque.type === "saut";
    const rayon = saut ? 168 : 108;
    dessinerCercleDanger(boss.dessin, attaque.x, attaque.y, rayon, progression, fin);
    if (saut) {
      avancerSautAlpha(scene, boss, fin);
    } else if (progression > 0.72) {
      if (boss.age - delta <= attaque.duree * 0.72) scene.sonCombat?.("alpha-defenses");
      boss.sprite.x += (attaque.x - boss.x) * 0.28;
      boss.sprite.y += (attaque.y - boss.y) * 0.28;
    }
    if (fin && joueurDansCercle(scene.joueur, attaque.x, attaque.y, rayon)) {
      const degats = saut ? 30 : 20;
      touche = blesserParForeuse(scene, attaque, degats, boss.x, boss.y, temps);
    }
  }
  if (fin) {
    boss.brume.setVisible(false);
    boss.etat = "repos";
    boss.dernierCoup = attaque.type;
    boss.age = 0;
  }
  return touche;
}

function entreeAlpha(scene, boss, avant) {
  // La foulée accélère, les pieds se plantent puis glissent sur la terre.
  const age = boss.age;
  const t = Math.min(1, age / 1080);
  const frein = Math.min(1, Math.max(0, (age - 1080) / 270));
  const distance = boss.arretY - boss.departY;
  const glissade = distance * 0.15;
  boss.y = boss.departY + (distance - glissade) * (0.6 * t + 0.4 * t * t)
    + glissade * (1 - (1 - frein) ** 2);
  boss.sprite.setPosition(boss.x, boss.y);
  dessinerOmbreBoss(boss, 0.4, 220, 55);
  if (age < 1080) {
    const pas = Math.floor(age / 68);
    boss.sprite.setFrame(pas % 8);
    if (Math.floor(avant / 272) !== Math.floor(age / 272)) {
      noteBoss(scene, 108, 0.18, 0.25, 0, "triangle", 35);
      scene.cameras.main.shake(95, 0.004);
      const sens = pas % 8 < 4 ? 1 : -1;
      souffleBoss(scene, boss.x + sens * 62, boss.y + 85, 15, 0xdcb888, sens * 42, -60, 350);
    }
    return;
  }
  if (avant < 1080) {
    chocAlpha(scene, boss);
    scene.sonCombat?.("alpha-entree");
  }
  const p = Math.min(1, (age - 1080) / 820);
  boss.sprite.setFrame(8 + Math.min(7, Math.floor(p * 9)));
  for (const sens of [-1, 1]) {
    const x = boss.x + sens * 62;
    boss.ombre.fillStyle(0x392937, 0.48 * (1 - p)).fillRect(x - 16, boss.arretY + 82 - glissade,
      32, boss.y - boss.arretY + glissade);
    if (frein < 1 && Math.floor(age / 50) !== Math.floor(avant / 50)) {
      souffleBoss(scene, x, boss.y + 84, 19, 0xeecf94, sens * 82, 32, 440);
    }
  }
  dessinerEclatsBoss(boss.dessin, boss.x, boss.y + 74, p, 240, 0xe9b264);
  if (avant < 1410 && age >= 1410) {
    boss.hud.setVisible(true).setAlpha(1);
  }
  if (age >= 1950) {
    scene.ennemis.push(boss);
    viserAlpha(scene, boss);
  }
}

function briserGlaceAlpha(scene, boss) {
  // Les fragments retombent selon leur vitesse et la gravité, avec une ombre au sol.
  boss.sprite.setVisible(false);
  scene.sonCombat?.("alpha-bris");
  scene.cameras.main.shake(310, 0.012, true);
  for (let i = 0; i < 12; i++) {
    const cap = i * Math.PI / 6;
    souffleBoss(scene, boss.x, boss.y + 44, 22, 0xb9faff,
      180 * Math.cos(cap), 84 * Math.sin(cap) - 48, 620);
  }
}

function dessinerDebrisAlpha(boss, t) {
  // Projette les éclats de la statue, puis laisse le joyau de son front rebondir.
  const g = boss.dessin;
  for (let i = 0; i < 42; i++) {
    const angle = i * 2.4;
    const distance = 55 + (100 + i % 7 * 40) * t;
    const x = Math.round(boss.x + Math.cos(angle) * distance);
    const sol = boss.y + 82 + Math.sin(angle) * distance * 0.44;
    const hauteur = Math.max(0, 60 + (140 + i % 5 * 90) * t - 760 * t * t);
    const y = Math.round(sol - hauteur);
    const r = (5 + i % 9) * Math.min(1, (1 - t) * 4);
    boss.ombre.fillStyle(0x171329, 0.3).fillEllipse(x, sol, 2 * r, r);
    g.fillStyle(0x35689f).fillTriangle(x - r, y, x + r, y + r, x, y - 2 * r);
    g.fillStyle(0xa6faff).fillTriangle(x - r, y, x + r, y + r, x, y - r);
    g.fillStyle(0xffffff).fillRect(x - r / 2, y - r, r / 2, r);
  }
  const x = boss.x;
  const y = boss.y + 68 - (t < 0.65 ? 78 + 300 * t - 646 * t * t : 32 * Math.sin((t - 0.65) * Math.PI / 0.35));
  for (const [r, couleur] of [[22, 0x241733], [18, 0xffaa44], [13, 0x23dddd], [7, 0xeaffff]]) {
    g.fillStyle(couleur).fillTriangle(x - r, y, x + r, y, x, y - r * 1.3);
    g.fillTriangle(x - r, y, x + r, y, x, y + r * 1.3);
  }
}

function defaiteAlpha(scene, boss, delta) {
  // Face au joueur, l’Alpha tombe à genoux avant de se figer et de voler en éclats.
  const avant = boss.vaincuTemps;
  boss.vaincuTemps += delta;
  const age = boss.vaincuTemps;
  boss.pvAffiche = Math.max(0, boss.pvAffiche - boss.pvMax * delta / 650);
  dessinerBarreBoss(boss);
  boss.hud.setAlpha(Math.max(0, 1 - age / 950));
  if (age < 320) {
    if (Math.floor(age / 80) !== Math.floor(avant / 80)) {
      boss.direction = pasDirectionAlpha(boss.direction, 0);
      poseDirectionAlpha(boss, 0);
    }
    return;
  }
  if (avant < 320) boss.sprite.setTexture("mammouth-alpha-defaite").setFlipX(false);
  // Les 20 premières images gardent la chute initiale. Le gel prend ensuite 8 images.
  const gel = 320 + 20 * 68;
  const fissures = gel + 800;
  const rupture = fissures + 1500;
  if (avant < 796 && age >= 796) chocAlpha(scene, boss);
  if (avant < 1408 && age >= 1408) chocAlpha(scene, boss);
  if (avant < gel && age >= gel) scene.sonCombat?.("alpha-gel");
  if (avant < fissures && age >= fissures) scene.sonCombat?.("alpha-fissures");

  if (age < gel) {
    boss.sprite.setFrame(Math.floor((age - 320) / 68));
  } else if (age < fissures) {
    boss.sprite.setFrame(20 + Math.floor((age - gel) / 100));
  } else if (age < rupture) {
    // Les trois fissures grandissent au rythme des craquements, puis la glace blanchit.
    const temps = age - fissures;
    let pose = 28;
    if (temps >= 530) pose = 29;
    if (temps >= 960) pose = 30;
    if (temps >= 1320) pose = 31;
    boss.sprite.setFrame(pose);
    boss.sprite.x += Math.round(Math.sin(temps / 17) * (pose - 27));
  }
  if (age < rupture) return;
  if (!boss.explose) {
    boss.explose = true;
    briserGlaceAlpha(scene, boss);
    creerRecompenseBoss(scene, boss);
  }
  const depuisRupture = age - rupture;
  dessinerDebrisAlpha(boss, Math.min(1, depuisRupture / 1000));
  if (avant < rupture + 700 && depuisRupture >= 700) afficherBanniereVictoire(scene);
  if (depuisRupture >= 1200) terminerBoss(scene, boss);
}

function avancerAlpha(scene, boss, delta, temps) {
  // L’Alpha charge puis alterne attaques et récupération.
  if (boss.dessin.depth !== 2 && boss.etat !== "attaque") boss.dessin.setDepth(2);
  const avant = boss.age;
  boss.age += delta;
  if (boss.etat === "arrivee") {
    entreeAlpha(scene, boss, avant);
    return false;
  }
  boss.sprite.setPosition(boss.x, boss.y);
  if (!boss.explose) dessinerOmbreBoss(boss, 0.38, 216, 58);
  if (boss.etat === "vaincu") {
    defaiteAlpha(scene, boss, delta);
    return false;
  }
  boss.pvAffiche = Math.max(boss.pv, boss.pvAffiche - delta * 0.5);
  dessinerBarreBoss(boss);
  if (boss.frappeTemps > 0 && (boss.frappeTemps -= delta) <= 0) boss.sprite.clearTint();
  const enAction = boss.etat === "attaque" || boss.etat === "enrage";
  const toucheOnde = avancerOndesAlpha(scene, boss, delta, temps);
  if (enAction && boss.direction !== boss.attaque.direction) {
    // Une pose tous les 80 ms avant de lancer le compte à rebours de l’attaque.
    boss.prochainPas -= delta;
    if (boss.prochainPas <= 0) {
      boss.direction = pasDirectionAlpha(boss.direction, boss.attaque.direction);
      poseDirectionAlpha(boss, 0);
      boss.prochainPas = 80;
    }
    boss.age = 0;
    return toucheOnde;
  }
  if (enAction) return avancerCoupAlpha(scene, boss, delta, temps) || toucheOnde;
  const a = boss.attaque;
  if (boss.age < 420 && a.type !== "appel" && a.type !== "glace") {
    const p = boss.age / 420;
    const x = a.type === "charge" ? boss.x : a.x;
    const y = a.type === "charge" ? boss.y : a.y;
    dessinerEclatsBoss(boss.dessin, x, y, p, 190, 0xffc66a);
  }
  if (a.type === "glace" && boss.age < 460) {
    animerTrompeAlpha(boss, 1 - boss.age / 460, 0);
  } else {
    const pose = Math.floor(boss.age / 89) % 8;
    if (boss.direction === 0) poseDirectionAlpha(boss, 12 - Math.min(4, Math.floor(boss.age / 110)));
    else if (boss.direction === 2 || boss.direction === 6) poseDirectionAlpha(boss, 6 + pose);
    else poseDirectionAlpha(boss, pose);
  }
  if (boss.age >= 710) viserAlpha(scene, boss);
  return toucheOnde;
}
