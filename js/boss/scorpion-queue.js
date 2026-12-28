// La queue de Serkhât : son trajet sous le sable, ses gestes quand elle sort, et tout le sable qu’elle remue.
// Un « sillon » est la bosse de sable laissée au-dessus de la queue enfouie. La liste va du plus vieux au plus récent, la pointe est donc à la fin.
// Un « geste » est une planche d’images entières, où le trou, le sable, la queue et le dard sont peints ensemble. Le jeu ne fait que tourner les pages.
// Il n’y a qu’une queue : un seul geste est montré à la fois, et la pointe ne file sous le sable que lorsque la queue est rentrée.
// Les mesures de chaque planche sont dans scorpion-planches.js. Les éboulis sont peints dans scorpion-traces.js.
const QUEUE_SILLON = 44; // Écart entre deux bosses de sable.
const QUEUE_MEMOIRE = 190; // Nombre de bosses gardées : plus de 8 000 pixels de queue sous le sable.
const QUEUE_BASSE = 46; // Sous cette hauteur, en pixels de dessin, un point de la queue touche le joueur.
const QUEUE_CONTACT = { x: 74, y: 56 }; // Demi-taille de la queue au sol, largeur du joueur comprise.
const QUEUE_PIED_JOUEUR = 40;
const QUEUE_APLATI = 0.72; // Le sol est vu de haut : un rond y devient une ellipse.

function creerQueueScorpion(scene, boss) {
  // Prépare la seule image de queue du combat et la réserve de fissures.
  preparerPlanchesQueue(scene);
  const reserve = (texture) => ({ texture, images: [], nombre: 0 });
  boss.queue = {
    sillons: [], effets: [], mottes: [], geste: null, prise: null, murs: [],
    trous: reserve("scorpion-trou"), fissures: reserve("scorpion-fissure"),
    pointe: { x: boss.x, y: boss.y, cap: Math.PI, phase: Math.random() * 6 },
    sprite: scene.add.image(0, 0, "scorpion-queue-pique").setScale(SCORPION_ECHELLE).setVisible(false),
    spritesMurs: [0, 1].map(() => scene.add.image(0, 0, "scorpion-queue-traversee").setScale(SCORPION_ECHELLE).setVisible(false)),
  };
  creerCalqueTraces(scene, boss);
}

function preparerPlanchesQueue(scene) {
  // Découpe une seule fois chaque planche selon ses mesures.
  for (const [nom, planche] of Object.entries(SCORPION_PLANCHES)) {
    planche.images.forEach(([x, y, largeur, hauteur], numero) => {
      const texture = scene.textures.get(textureQueue(nom, numero));
      if (!texture.has(String(numero))) texture.add(String(numero), 0, x, y, largeur, hauteur);
    });
  }
}

function textureQueue(nom, image) {
  // Une très grande planche est coupée en plusieurs fichiers : donne celui qui contient cette image.
  const { morceaux } = SCORPION_PLANCHES[nom];
  return "scorpion-queue-" + nom + (morceaux ? "-" + morceaux.findLastIndex((premiere) => premiere <= image) : "");
}

function fichiersQueue() {
  // Tous les fichiers d’images de la queue, sans leur extension.
  return Object.entries(SCORPION_PLANCHES).flatMap(([nom, { morceaux }]) => (morceaux || [0]).map((premiere) => textureQueue(nom, premiere)));
}

function devancerImageQueue(scene, nom, image) {
  // Le navigateur déballe en arrière-plan le fichier dont l’animation aura bientôt besoin, pour ne pas figer le jeu.
  const { total } = SCORPION_PLANCHES[nom];
  const suivante = textureQueue(nom, Math.min(total - 1, image + 3));
  if (suivante !== textureQueue(nom, image)) scene.textures.get(suivante).getSourceImage().decode?.().catch(() => {});
}

function piocherImage(scene, reserve, image, x, y, profondeur) {
  // Réutilise une image de la réserve ou en crée une. Les positions tombent sur la grille de pixels du dessin.
  let dessin = reserve.images[reserve.nombre];
  if (!dessin) {
    dessin = scene.add.image(0, 0, reserve.texture, 0).setScale(SCORPION_ECHELLE);
    reserve.images.push(dessin);
  }
  reserve.nombre++;
  dessin.setVisible(true).setFrame(image).setPosition(2 * Math.round(x / 2), 2 * Math.round(y / 2));
  ajusterProfondeur(dessin, profondeur);
  return dessin;
}

function rangerReserve(reserve) {
  // Cache les images qui n’ont pas servi pendant cette image de jeu.
  for (let i = reserve.nombre; i < reserve.images.length; i++) reserve.images[i].setVisible(false);
  reserve.nombre = 0;
}

function plierSillon(scene, boss, x, y) {
  // Prolonge la trace jusqu’à ce point. La plus vieille bosse disparaît quand la mémoire est pleine.
  const { sillons } = boss.queue;
  const dernier = sillons.at(-1);
  if (!dernier) return poserSillon(scene, boss, x, y, 0);
  const distance = Math.hypot(x - dernier.x, y - dernier.y);
  const angle = Math.atan2(y - dernier.y, x - dernier.x);
  const nombre = Math.floor(distance / QUEUE_SILLON);
  for (let i = 1; i <= nombre; i++) {
    poserSillon(scene, boss, dernier.x + Math.cos(angle) * i * QUEUE_SILLON, dernier.y + Math.sin(angle) * i * QUEUE_SILLON, angle);
  }
}

function poserSillon(scene, boss, x, y, angle) {
  // Ajoute une bosse de sable. La plus ancienne disparaît quand la mémoire est pleine.
  const { sillons } = boss.queue;
  if (sillons.length >= QUEUE_MEMOIRE) sillons.shift();
  boss.queue.compte = (boss.queue.compte || 0) + 1;
  sillons.push({ x, y, angle, numero: boss.queue.compte, alerteFin: 0, plat: false });
}

function dessinerSillons(boss) {
  // L’éboulis est aussi large que la queue. Il gonfle juste derrière la pointe, puis s’affaisse au loin mais la trace reste.
  const { sillons, onde } = boss.queue;
  const points = [];
  const reste = boss.traceAlpha ?? 1;
  for (let i = 0; i < sillons.length; i++) {
    const { x, y, numero, plat, alerteFin } = sillons[i];
    const rang = sillons.length - 1 - i;
    let taille = rang < 1 ? 2 : rang < 3 ? 1 : rang < 26 ? 0 : rang < 70 ? 1 : 2;
    if (plat) taille = 2;
    // Une bosse court le long de la queue, du scorpion vers le dard, juste avant une attaque. La pointe soulève aussi ce qu’elle traverse.
    let saut = rang < 6 ? 5 - rang * 0.8 : 0;
    if (onde !== undefined) saut = Math.max(saut, 9 * Math.max(0, 1 - Math.abs(i - onde) / 5));
    const braise = alerteFin > boss.age;
    // Le bout le plus ancien s’enfonce peu à peu, comme toute la trace quand il meurt.
    if (i < 24) taille = Math.max(taille, 3 - Math.floor(i / 12));
    taille += Math.round(4 * (1 - reste));
    points.push({ x, y, taille, braise, numero, saut: Math.round(saut) });
  }
  // Le chemin qui part du trou, derrière lui, prouve que la queue continue au-delà de l’écran.
  for (const sillage of boss.sillages) {
    const use = sillage.fin ? 1 + Math.floor((boss.age - sillage.fin) / 500) : 0;
    for (const p of sillage.points) points.push({ ...p, taille: 1 + use + Math.round(4 * (1 - reste)) });
  }
  peindreTrace(boss, points);
}

function lancerOndeQueue(boss) {
  // Fait partir une bosse du scorpion vers la pointe.
  boss.queue.onde = 0;
}

function avancerOndeQueue(boss, delta) {
  // Fait courir la bosse sur toute la trace en un tiers de seconde.
  const { queue } = boss;
  if (queue.onde === undefined) return;
  queue.onde += queue.sillons.length * delta / 330;
  if (queue.onde > queue.sillons.length) queue.onde = undefined;
}

function filerPointe(scene, boss, x, y, vitesse, delta) {
  // Fait filer la pointe sous le sable vers un point, en ondulant un peu. Renvoie vrai à l’arrivée.
  const { pointe } = boss.queue;
  const dx = x - pointe.x;
  const dy = y - pointe.y;
  const distance = Math.hypot(dx, dy);
  const pas = vitesse * delta / 1000;
  if (distance <= pas + 4) {
    pointe.x = x;
    pointe.y = y;
    plierSillon(scene, boss, x, y);
    return true;
  }
  pointe.phase += pas / 110;
  const ecart = Math.sin(pointe.phase) * 0.45 * Math.min(1, distance / 200);
  pointe.cap = Math.atan2(dy, dx) + ecart;
  pointe.x += Math.cos(pointe.cap) * pas;
  pointe.y += Math.sin(pointe.cap) * pas;
  plierSillon(scene, boss, pointe.x, pointe.y);
  return false;
}

function roderPointe(scene, boss, delta) {
  // Entre deux attaques, la pointe tourne autour du joueur comme un serpent, à bonne distance.
  const { pointe } = boss.queue;
  const joueur = scene.joueur;
  const rayon = boss.phase2 ? 470 : 400;
  const angle = Math.atan2((pointe.y - joueur.y) / 0.8, pointe.x - joueur.x) + 0.55;
  const but = Math.atan2(joueur.y + Math.sin(angle) * rayon * 0.8 - pointe.y, joueur.x + Math.cos(angle) * rayon - pointe.x);
  pointe.phase += delta / 260;
  pointe.cap = Phaser.Math.Angle.RotateTo(pointe.cap, but + 0.5 * Math.sin(pointe.phase), 0.0052 * delta);
  const distance = Math.hypot(joueur.x - pointe.x, joueur.y - pointe.y);
  const pas = (distance > 800 ? 900 : 400) * delta / 1000;
  pointe.x += Math.cos(pointe.cap) * pas;
  pointe.y += Math.sin(pointe.cap) * pas;
  plierSillon(scene, boss, pointe.x, pointe.y);
}

function commencerGeste(boss, nom, x, y, sens, { debut = 0, fin = SCORPION_PLANCHES[nom].total, rythme = 1, sousLeJoueur = false } = {}) {
  // Montre une planche dont le trou est posé en (x, y). sens vaut 1 vers la droite et -1 vers la gauche. « fin » est la première image non jouée.
  boss.queue.geste = { nom, x, y, sens, image: debut, fin, rythme, temps: 0, sousLeJoueur, avant: debut };
  return boss.queue.geste;
}

function avancerGesteQueue(geste, delta) {
  // Tourne les pages au rythme écrit dans la planche. Renvoie vrai quand la dernière image a fini son temps.
  const { images } = SCORPION_PLANCHES[geste.nom];
  geste.avant = geste.image;
  geste.temps += delta;
  while (geste.temps >= images[geste.image][6] * geste.rythme) {
    if (geste.image >= geste.fin - 1) return true;
    geste.temps -= images[geste.image][6] * geste.rythme;
    geste.image++;
  }
  return false;
}

function dureeGeste(nom, debut, fin, rythme = 1) {
  // Temps que prennent les images de debut à fin, sans compter la dernière.
  let duree = 0;
  for (let i = debut; i < fin; i++) duree += SCORPION_PLANCHES[nom].images[i][6] * rythme;
  return duree;
}

function pointsGeste(geste) {
  // Donne les points de la queue visible, en pixels du terrain, avec leur hauteur au-dessus du sol.
  const triplets = SCORPION_PLANCHES[geste.nom].points[geste.image];
  const points = [];
  for (let i = 0; i < triplets.length; i += 3) {
    points.push({ x: geste.x + geste.sens * triplets[i] * SCORPION_ECHELLE, y: geste.y + triplets[i + 1] * SCORPION_ECHELLE, h: triplets[i + 2] });
  }
  return points;
}

function toucheParGeste(geste, joueur) {
  // Cherche un morceau de queue couché sur le sable contre les pieds du joueur.
  const pied = joueur.y + QUEUE_PIED_JOUEUR;
  for (const point of pointsGeste(geste)) {
    if (point.h < QUEUE_BASSE && Math.hypot((joueur.x - point.x) / QUEUE_CONTACT.x, (pied - point.y) / QUEUE_CONTACT.y) < 1) return point;
  }
  return null;
}

function fauchePasseSur(geste, joueur, rayon, { pivot = 0, interieur = 0, depuis } = {}) {
  // Entre deux images, la queue balaie une part de tour. Vrai si le joueur se trouve dans cette part, à portée.
  // « depuis » est l’angle où la zone rouge commence : l’élan qui précède le premier coup ne blesse pas.
  // « pivot » est la place de la base de la queue dans le dessin. Négatif, la queue part vers l’arrière du corps et tourne à l’envers.
  const vers = pivot < 0 ? -1 : 1;
  const centreX = geste.x + geste.sens * pivot * SCORPION_ECHELLE;
  const versJoueur = Math.atan2((joueur.y + QUEUE_PIED_JOUEUR - geste.y) / QUEUE_APLATI, (joueur.x - centreX) * geste.sens * vers);
  const distance = Math.hypot(joueur.x - centreX, (joueur.y + QUEUE_PIED_JOUEUR - geste.y) / QUEUE_APLATI);
  if (distance > rayon || distance < interieur) return false;
  const angle = (image) => {
    const triplets = SCORPION_PLANCHES[geste.nom].points[image];
    const i = 3 * Math.floor(triplets.length / 3 * 0.85);
    return Math.atan2(triplets[i + 1] / QUEUE_APLATI, (triplets[i] - pivot) * vers);
  };
  const tour = (valeur) => (valeur % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
  let debut = angle(geste.avant);
  if (depuis !== undefined && (geste.avant < SCORPION_PLANCHES[geste.nom].coup || tour(debut - depuis) > Math.PI)) debut = depuis;
  // Plus d’un demi-tour en une image : la queue n’a en fait pas encore atteint le départ.
  const balaye = tour(angle(geste.image) - debut);
  return balaye <= Math.PI && tour(versJoueur - debut) <= balaye;
}

function noterPriseQueue(scene, boss) {
  // Retient le morceau de queue sorti le plus proche du joueur : c’est lui que ses armes viseront.
  const { queue } = boss;
  queue.prise = null;
  for (const { x, y, h } of [...queue.murs, queue.geste].flatMap((geste) => geste ? pointsGeste(geste) : [])) {
    const distance = Math.hypot(x - scene.joueur.x, y - QUEUE_PIED_JOUEUR - scene.joueur.y);
    if (!queue.prise || distance < queue.prise.distance) queue.prise = { x, y: y - Math.min(110, h * SCORPION_ECHELLE), distance, sol: y };
  }
}

function dessinerGestesQueue(scene, boss) {
  // Dessine le geste du dard et les longs morceaux de queue restés dehors.
  const { sprite, geste, murs, spritesMurs } = boss.queue;
  dessinerGesteQueue(scene, boss, sprite, geste);
  // Autour de la spirale, les zones rouges se peignent par-dessus les anneaux.
  boss.dessin.setDepth(geste?.auSol ? -0.55 : -0.75);
  spritesMurs.forEach((image, i) => dessinerGesteQueue(scene, boss, image, murs[i]));
}

function dessinerGesteQueue(scene, boss, sprite, geste) {
  // Pose la page en cours sur la grille de pixels, son trou au bon endroit.
  sprite.setVisible(!!geste);
  if (!geste) return;
  const [, , largeur, hauteur, trouX, trouY] = SCORPION_PLANCHES[geste.nom].images[geste.image];
  if (sprite.frame.name !== String(geste.image)) devancerImageQueue(scene, geste.nom, geste.image);
  sprite.setTexture(textureQueue(geste.nom, geste.image), String(geste.image)).setFlipX(geste.sens < 0);
  sprite.setOrigin((geste.sens < 0 ? largeur - trouX : trouX) / largeur, trouY / hauteur);
  const fond = 2 * Math.round((geste.enfoui || 0) / 2);
  sprite.setPosition(2 * Math.round(geste.x / 2), 2 * Math.round(geste.y / 2) + fond);
  if (fond) sprite.setCrop(0, 0, largeur, Math.max(1, trouY - fond / 2 + 10));
  else if (sprite.isCropped) sprite.setCrop();
  // Un grand geste couvre l’écran : c’est la partie la plus proche du joueur qui passe devant ou derrière lui.
  const sol = geste.entier ? boss.queue.prise?.sol ?? geste.y : geste.y;
  // Couchée au sol, la spirale passe sous le scorpion et le joueur. Un mur de queue passe sous les pinces.
  if (geste.auSol) ajusterProfondeur(sprite, -0.6);
  else ajusterProfondeur(sprite, (geste.sousLeJoueur ? -0.5 : profondeurQueue(scene, sol)) + (geste.nom === "traversee" ? -0.03 : 0.05));
}

function profondeurQueue(scene, y) {
  // Ce qui se trouve plus bas que les pieds du joueur passe devant lui.
  return y > scene.joueur.y + QUEUE_PIED_JOUEUR ? 2.6 : -0.5;
}

function trouQueue(scene, boss, x, y, profondeur) {
  // Ouvre un trou dans la dalle : le fond passe derrière la queue, les blocs du bord devant.
  const souffle = Math.floor(boss.age / 140) % 4;
  piocherImage(scene, boss.queue.trous, souffle, x, y - 14, profondeur - 0.02);
  piocherImage(scene, boss.queue.trous, 4 + souffle, x, y - 14, profondeur + 0.02);
}

function peindreZoneScorpion(boss, progression, tracer, bord = true) {
  // Toutes les zones de danger ont la même allure : un fond rouge qui s’épaissit et un bord orange. « tracer » dessine le chemin.
  const { dessin } = boss;
  dessin.fillStyle(0xe0241a, 0.2 + 0.24 * progression);
  dessin.lineStyle(4, 0xff8a2a, 0.7 + 0.3 * progression);
  dessin.beginPath();
  tracer(dessin);
  dessin.closePath();
  dessin.fillPath();
  if (bord) dessin.strokePath();
}

function annoncerRond(scene, boss, x, y, progression, rayon, fissure = false) {
  // Montre l’ellipse exacte du prochain coup. La croûte peut aussi se fendre en son milieu.
  peindreZoneScorpion(boss, progression, (dessin) => {
    for (let i = 0; i < 36; i++) {
      const angle = i / 18 * Math.PI;
      dessin[i ? "lineTo" : "moveTo"](x + Math.cos(angle) * rayon, y + Math.sin(angle) * rayon * QUEUE_APLATI);
    }
  });
  if (fissure) piocherImage(scene, boss.queue.fissures, Math.max(0, Math.min(5, Math.floor(progression * 6))), x, y, -0.7);
}

function annoncerBandeQueue(boss, x, y, sens, angle, debut, fin, demi, progression) {
  // Montre la bande que la queue va couvrir en s’abattant ou en se détendant. « angle » est mesuré sur le sol, avant l’aplatissement.
  const c = Math.cos(angle) * sens;
  const s = Math.sin(angle);
  peindreZoneScorpion(boss, progression, (dessin) => {
    [[debut, -demi], [fin, -demi], [fin + demi * 0.7, 0], [fin, demi], [debut, demi]].forEach(([long, large], i) => {
      dessin[i ? "lineTo" : "moveTo"](x + c * long - s * sens * large, y + (s * long + Math.cos(angle) * large) * QUEUE_APLATI);
    });
  });
}

function annoncerPart(boss, x, y, debut, fin, rayon, progression) {
  // Montre la part de disque que la queue va faucher, du premier angle au dernier.
  peindreZoneScorpion(boss, progression, (dessin) => {
    if (fin - debut < 6.2) dessin.moveTo(x, y);
    for (let i = 0; i <= 40; i++) {
      const angle = debut + (fin - debut) * i / 40;
      dessin[i || fin - debut < 6.2 ? "lineTo" : "moveTo"](x + Math.cos(angle) * rayon, y + Math.sin(angle) * rayon * QUEUE_APLATI);
    }
  });
}

function jaillirSable(scene, boss, x, y, grande = false) {
  // Joue la gerbe dessinée en douze images et projette quelques mottes.
  const texture = grande ? "scorpion-grande-gerbe" : "scorpion-gerbe";
  const image = scene.add.image(2 * Math.round(x / 2), 2 * Math.round(y / 2), texture, 0).setScale(SCORPION_ECHELLE);
  image.setOrigin(0.5, grande ? 200 / 230 : 120 / 150).setDepth(profondeurQueue(scene, y) + 0.05);
  boss.queue.effets.push({ image, age: 0, duree: 46, nombre: 12 });
  projeterMottes(scene, boss, x, y, grande ? 9 : 4, grande ? 330 : 230);
}

function souleverPoussiere(scene, boss, x, y) {
  // Une petite bouffée de sable, en sept images.
  const image = scene.add.image(2 * Math.round(x / 2), 2 * Math.round(y / 2), "scorpion-poussiere", 0).setScale(SCORPION_ECHELLE);
  image.setOrigin(0.5, 22 / 32).setDepth(profondeurQueue(scene, y) + 0.04);
  boss.queue.effets.push({ image, age: 0, duree: 60, nombre: 7 });
}

function projeterMottes(scene, boss, x, y, nombre, force) {
  // Lance des blocs de sable durci qui retombent autour du choc.
  for (let i = 0; i < nombre && boss.queue.mottes.length < 90; i++) {
    const angle = Math.random() * 2 * Math.PI;
    const elan = force * (0.4 + 0.6 * Math.random());
    const image = scene.add.image(x, y, "scorpion-motte", 0).setScale(SCORPION_ECHELLE);
    boss.queue.mottes.push({ image, x, y, h: 10, vx: Math.cos(angle) * elan, vy: Math.sin(angle) * elan * 0.6, vh: force * (0.9 + Math.random()),
      taille: Math.floor(Math.random() * 4), age: Math.random() * 300 });
  }
}

function avancerSable(scene, boss, delta) {
  // Fait défiler les gerbes et retomber les mottes.
  const { effets, mottes } = boss.queue;
  for (let i = effets.length - 1; i >= 0; i--) {
    const effet = effets[i];
    effet.age += delta;
    const image = Math.floor(effet.age / effet.duree);
    if (image < effet.nombre) {
      effet.image.setFrame(image);
      continue;
    }
    effet.image.destroy();
    effets.splice(i, 1);
  }
  for (let i = mottes.length - 1; i >= 0; i--) {
    const motte = mottes[i];
    motte.age += delta;
    motte.vh -= 1300 * delta / 1000;
    motte.x += motte.vx * delta / 1000;
    motte.y += motte.vy * delta / 1000;
    motte.h += motte.vh * delta / 1000;
    if (motte.h <= 0) {
      motte.image.destroy();
      mottes.splice(i, 1);
      continue;
    }
    motte.image.setFrame(motte.taille * 4 + Math.floor(motte.age / 80) % 4);
    motte.image.setPosition(2 * Math.round(motte.x / 2), 2 * Math.round((motte.y - motte.h) / 2));
    ajusterProfondeur(motte.image, profondeurQueue(scene, motte.y) + 0.06);
  }
}

function dessinerQueueScorpion(scene, boss) {
  // Peint la trace, pose la page du geste en cours, puis range les images inutiles.
  if (ouvrirCalqueTraces(scene, boss)) dessinerSillons(boss);
  dessinerGestesQueue(scene, boss);
  noterPriseQueue(scene, boss);
  for (const nom of ["trous", "fissures"]) rangerReserve(boss.queue[nom]);
}

function nettoyerQueue(scene, boss) {
  // Libère toutes les images de la queue et du sable.
  const { queue } = boss;
  for (const nom of ["trous", "fissures"]) {
    for (const image of queue[nom].images) image.destroy();
  }
  for (const element of [...queue.effets, ...queue.mottes]) element.image.destroy();
  queue.sprite.destroy();
  for (const image of queue.spritesMurs) image.destroy();
  nettoyerCalqueTraces(scene, boss);
}
