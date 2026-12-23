// Mjölnir lève la foudre, frappe le sol puis laisse l’orage se poursuivre pendant le combat.
const rayonOrage = 540;
const dureeOndeOrage = 950;

function lancerMjolnir(scene) {
  // Le joueur se tourne vers sa cible et arme la frappe au-dessus de son épaule.
  scene.dashRestant = 0;
  scene.ultime = {
    arme: "mjolnir", phase: "gros-plan", age: 0, zoom: scene.cameras.main.zoom,
    zoomPlan: Math.min(2.6, scene.scale.height / 500, scene.scale.width / 365),
    sens: Math.cos(scene.visee) < 0 ? -1 : 1,
  };
  for (const entaille of scene.entailles) entaille.setVisible(false);
  ouvrirGrosPlan(scene, "Courroux du ciel", "mjolnir");
  scene.sonCombat?.("mjolnir-charge");
}

const instantFrappeMjolnir = 1040;

function bondMjolnir(scene) {
  // La poussée ralentit au sommet. La chute s’accélère jusqu’au contact.
  const u = scene.ultime;
  const t = u.phase === "gros-plan" ? 0 : u.age;
  const elan = Math.min(1, t / 165);
  const montee = Math.min(1, Math.max(0, (t - 165) / 440));
  const chute = Math.min(1, Math.max(0, (t - 765) / (instantFrappeMjolnir - 765)));
  const retour = Math.min(1, Math.max(0, (t - instantFrappeMjolnir - 95) / 300));
  const hauteur = montee * (2 - montee) - chute * chute;
  const plafond = Math.max(55, Math.min(280, scene.scale.height / (2 * u.zoom) - 185));
  const saut = scene.decors?.mouvementReduit.matches ? 50 : plafond;
  return { elan, montee, chute, retour, hauteur, y: -Math.round(hauteur * saut) };
}

function postureMjolnir(scene) {
  // Le héros fléchit les genoux, ramène le marteau derrière la tête puis l’abat à deux mains.
  const u = scene.ultime;
  const plan = u.phase === "gros-plan";
  const { elan, montee, chute, retour, hauteur, y } = bondMjolnir(scene);
  const armer = plan ? Math.min(1, u.age / 580) : 1;
  const lever = -.18 - .89 * armer * (2 - armer);
  const pli = elan * (1 - montee) + chute ** 4 * (1 - retour);
  const frappe = chute * chute * (3 - 2 * chute);
  const angle = lever + .32 * elan - 1.77 * montee + 2.67 * frappe - .48 * retour;
  const bras = angle + .43 * Math.sin(frappe * Math.PI);
  return {
    ...vueVers(u.sens > 0 ? 0 : Math.PI),
    planche: hauteur > .12 ? "joueur-course-sans-bras" : "joueur-marche-sans-bras",
    image: hauteur > .12 ? 2 : 6,
    teteX: Math.round(6 * pli - 4 * hauteur), teteY: Math.round(8 * pli + 4 * hauteur),
    elanX: Math.round(u.sens * (7 * pli - 15 * hauteur)), elanY: y,
    angleBras: u.sens > 0 ? bras : Math.PI - bras,
    angleLame: u.sens > 0 ? angle : Math.PI - angle,
  };
}

function teteMjolnir(scene) {
  // Suit le centre de la tête métallique du sprite, à 40 pixels de la poignée.
  const pose = positionLame(scene, postureMjolnir(scene));
  const d = longueurLame(scene) * 40 / 53;
  return { x: pose.x + Math.cos(pose.angle) * d, y: pose.y + Math.sin(pose.angle) * d };
}

function avancerMjolnir(scene, delta) {
  // À l’impact, l’onde reste centrée sur la frappe même quand le joueur repart.
  const u = scene.ultime;
  u.age += delta;
  if (u.phase === "gros-plan") {
    if (avancerGrosPlan(scene, u, delta)) return true;
    u.phase = "frappe";
    u.age = 0;
  }
  if (u.age >= instantFrappeMjolnir && !u.frappe) {
    u.frappe = true;
    const centre = teteMjolnir(scene);
    scene.orage = {
      centre, age: 0, puissance: degatsLame(scene), electrises: new Map(),
      eclairs: [centre], prochain: 0,
    };
    for (let i = 0; i < 12; i++) {
      const angle = i * 2.4 + .3;
      const r = 145 + (i * 137) % 370;
      const point = { x: scene.joueur.x + Math.cos(angle) * r, y: scene.joueur.y + Math.sin(angle) * r };
      // Privilégie une cible proche du point sans concentrer la tempête sur un seul ennemi.
      let cible = point;
      let distance = 145;
      for (const ennemi of scene.ennemis) {
        if (ennemi.sousTerre) continue;
        const d = Math.hypot(ennemi.x - point.x, ennemi.y - point.y);
        if (d < distance) {
          distance = d;
          cible = ennemi;
        }
      }
      scene.orage.eclairs.push({ x: cible.x, y: cible.y });
    }
    secouerLaser(scene, 270, 14);
    scene.sonCombat?.("mjolnir-foudre");
  }
  if (u.age >= instantFrappeMjolnir + 395) finirUnique(scene);
  return false;
}

function electrocuter(scene, orage, cible, facteur) {
  // Une seule décharge par cible et par source. Les éclairs suivants ne cumulent pas les dégâts périodiques.
  const etat = orage.electrises.get(cible);
  if (etat && (facteur === 1 ? etat.foudre : etat.onde)) return;
  const effet = etat || { prochain: orage.age + 500 };
  if (facteur === 1) effet.foudre = true;
  else effet.onde = true;
  effet.fin = orage.age + 2000;
  orage.electrises.set(cible, effet);
  if (!cible.estBoss) cible.arretRestant = Math.max(cible.arretRestant || 0, 1500);
  blesserEnnemi(cible, Math.round(orage.puissance * facteur * (cible.estBoss ? .55 : 1)), scene, true);
}

function avancerOrage(scene, delta) {
  // Chaque éclair frappe son disque une fois. Seul le front de l’onde touche les nouvelles cibles.
  const o = scene.orage;
  const avant = o.age;
  o.age += delta;
  while (o.prochain < o.eclairs.length && o.prochain * 100 <= o.age) {
    const point = o.eclairs[o.prochain++];
    for (const cible of [...scene.ennemis]) {
      if (!cible.sousTerre && Math.hypot(cible.x - point.x, cible.y - point.y) <= 95) electrocuter(scene, o, cible, 1);
    }
  }
  if (avant < dureeOndeOrage) {
    const rayon = rayonOrage * Math.min(1, o.age / dureeOndeOrage);
    for (const cible of [...scene.ennemis]) {
      if (cible.sousTerre || o.electrises.get(cible)?.onde) continue;
      const d = Math.hypot(cible.x - o.centre.x, cible.y - o.centre.y);
      if (d <= rayon + 20 && d >= rayonOrage * avant / dureeOndeOrage - 35) {
        electrocuter(scene, o, cible, 2);
      }
    }
  }
  for (const [cible, effet] of o.electrises) {
    while (cible.active !== false && effet.prochain <= o.age && effet.prochain <= effet.fin) {
      effet.prochain += 500;
      blesserEnnemi(cible, Math.round(o.puissance * .2), scene, true);
    }
    if (cible.active === false || o.age >= effet.fin) o.electrises.delete(cible);
  }
  if (o.age >= 1600 && !o.electrises.size) {
    scene.orage = null;
    scene.imageOrage?.setVisible(false);
  }
}

function toileMjolnir(scene, plan) {
  // Un pixel du dessin couvre deux pixels du monde. Le calque suit aussi le zoom du gros plan.
  const camera = scene.cameras.main;
  const w = Math.ceil(camera.width / Math.min(1, camera.zoom) / 4) * 2 + 40;
  const h = Math.ceil(camera.height / Math.min(1, camera.zoom) / 4) * 2 + 40;
  if (!scene.imageOrage) {
    const cle = "effets-mjolnir";
    scene.toileOrage = scene.textures.createCanvas(cle, w, h);
    scene.imageOrage = scene.add.image(0, 0, cle).setScale(2);
    scene.events.once("shutdown", () => {
      // La texture ne doit pas survivre à la partie.
      scene.textures.remove(cle);
    });
  }
  const toile = scene.toileOrage;
  if (toile.width !== w || toile.height !== h) {
    toile.setSize(w, h);
    scene.imageOrage.setSizeToFrame().setOrigin(.5);
  }
  const x = Math.round(camera.midPoint.x), y = Math.round(camera.midPoint.y);
  scene.imageOrage.setVisible(true).setPosition(x, y);
  ajusterProfondeur(scene.imageOrage, plan ? 13.5 : 3.2);
  const c = toile.getContext();
  c.resetTransform();
  c.clearRect(0, 0, w, h);
  c.setTransform(.5, 0, 0, .5, (w - x) / 2, (h - y) / 2);
  c.lineJoin = "round";
  c.lineCap = "round";
  return c;
}

function haloMjolnir(c, x, y, rayon, intensite) {
  // Un cœur blanc entouré de cyan et d’indigo éclaire le sol et les nuages.
  const halo = c.createRadialGradient(x, y, 0, x, y, rayon);
  halo.addColorStop(0, "#ffffff");
  halo.addColorStop(.14, "#a5fbff");
  halo.addColorStop(.38, "#309bffaa");
  halo.addColorStop(.7, "#412eff45");
  halo.addColorStop(1, "#2200ff00");
  c.globalAlpha = intensite;
  c.fillStyle = halo;
  c.fillRect(x - rayon, y - rayon, rayon * 2, rayon * 2);
}

function plasmaMjolnir(c, chemin, largeur, force) {
  // Superpose le halo, la gaine électrique puis le filament blanc sur le même tracé.
  for (const [taille, couleur, alpha] of [[6, "#5030fa", .17], [3, "#147aff", .44], [1.65, "#40edff", .95], [.75, "#fffeea", 1]]) {
    c.globalAlpha = force * alpha;
    c.lineWidth = Math.max(1.6, taille * largeur);
    c.strokeStyle = couleur;
    c.stroke(chemin);
  }
}

function foudreMjolnir(c, x, y, X, Y, graine, largeur, force, fourches = true) {
  // Deux échelles de cassures donnent une direction au tronc et des ramifications plus fines.
  const d = Math.hypot(X - x, Y - y) || 1;
  const n = Math.max(5, Math.ceil(d / 14));
  const axeX = (Y - y) / d, axeY = (x - X) / d;
  const canal = new Path2D();
  canal.moveTo(x, y);
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const fine = hasard(graine * 31 + i) - .5;
    const coude = Math.sin(t * 13 + graine) + .55 * Math.cos(t * 27 - graine);
    const ecart = Math.sin(Math.PI * t) * (coude + fine * 1.65) * Math.min(28, d * .09);
    const px = x + (X - x) * t + axeX * ecart;
    const py = y + (Y - y) * t + axeY * ecart;
    canal.lineTo(px, py);
    if (fourches && i % 6 === 3 && t < .86) {
      const cote = hasard(i + graine) > .5 ? 1 : -1;
      const l = Math.min(135, d * .35) * (.5 + hasard(i * 5 + graine) * .5);
      foudreMjolnir(c, px, py, px + cote * l, py + l * .81, graine + i, largeur * .33, force * .78, false);
    }
  }
  plasmaMjolnir(c, canal, largeur, force);
}

function eclatMjolnir(c, x, y, taille, force) {
  // Une étoile aux branches effilées marque la rencontre entre l’acier et la foudre.
  haloMjolnir(c, x, y, taille * 1.7, force * .84);
  c.globalAlpha = force;
  c.fillStyle = "#fffddd";
  c.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8;
    const r = taille * (i % 2 ? .085 : i % 4 ? .35 : 1);
    c.lineTo(x + r * Math.cos(a), y + r * Math.sin(a) * .78);
  }
  c.closePath();
  c.fill();
}

function dessinerMjolnir(scene) {
  // Le halo suit la tête du marteau. L’ombre reste au sol pendant toute la montée.
  const u = scene.ultime;
  if (u.frappe) return;
  const plan = u.phase === "gros-plan";
  const c = toileMjolnir(scene, plan);
  const { x, y } = scene.joueur;
  const p = teteMjolnir(scene);
  const pose = bondMjolnir(scene);
  const reduit = scene.decors?.mouvementReduit.matches;
  const frame = Math.floor(u.age / (reduit ? 210 : 80));
  const force = plan ? forceGrosPlan(u.age) : 1;
  if (plan) {
    scene.fondUnique.clear();
    remplirFondUnique(scene, 0x080f34, .9 * force);
    poserJoueurGrosPlan(scene, postureMjolnir(scene));
    dessinerBandesCinema(scene, force);
  } else {
    c.fillStyle = "#090f39";
    c.globalAlpha = .32 * pose.hauteur;
    c.fillRect(x - 2500, y - 1800, 5000, 3600);
    c.globalAlpha = .55;
    c.beginPath();
    c.ellipse(x, y + 44, 41 - pose.hauteur * 17, 8, 0, 0, 2 * Math.PI);
    c.fill();
    const t = Math.min(1, Math.max(0, (u.age - 165) / 460));
    c.strokeStyle = "#9cffff";
    c.globalAlpha = Math.sin(t * Math.PI);
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(x, y + 44, 22 + 118 * t, 7 + 27 * t, 0, 0, 2 * Math.PI);
    c.stroke();
    if (pose.chute > .22) {
      // La traînée décrit le même arc que le balancement de l’arme.
      const trace = new Path2D();
      const angle = Math.atan2(p.y - y - pose.y, p.x - x);
      trace.arc(x, y + pose.y, 137, angle - u.sens * pose.chute * 1.65, angle, u.sens < 0);
      plasmaMjolnir(c, trace, 6, pose.chute * .7);
    }
  }
  for (let i = 0; i < 33; i++) {
    const t = (u.age / 610 + hasard(i + 11)) % 1;
    const a = i * 2.4 + t;
    const r = (1 - t) * 120 + 20;
    c.globalAlpha = Math.sin(t * Math.PI) * force;
    c.fillStyle = i % 3 ? "#78edff" : "#ffd664";
    c.fillRect(p.x + r * Math.cos(a), p.y + r * Math.sin(a), 3, 5);
  }
  const haut = Math.min(p.y - 220, scene.cameras.main.worldView.top - 50);
  foudreMjolnir(c, p.x + 56 * u.sens, haut, p.x, p.y, frame, 5, force);
  for (const sens of [-1, 1]) {
    foudreMjolnir(c, p.x + sens * 225, haut, p.x, p.y, frame + 5 * sens, 2, .65 * force);
  }
  eclatMjolnir(c, p.x, p.y, 28 + 9 * Math.sin(u.age / 65), force * .8);
  scene.toileOrage.refresh();
}

function ondeMjolnir(c, x, y, age, frame) {
  // La crête irrégulière progresse au même rythme que les dégâts.
  const p = Math.min(1, age / dureeOndeOrage);
  const r = rayonOrage * p;
  const force = Math.min(1, 5 * (1 - p));
  if (r > 0 && p < 1) {
    const bord = c.createRadialGradient(x, y, .54 * r, x, y, r);
    bord.addColorStop(0, "#291a9200");
    bord.addColorStop(.58, "#493eff33");
    bord.addColorStop(.91, "#187fffa0");
    bord.addColorStop(1, "#9dffffef");
    c.globalAlpha = force;
    c.fillStyle = bord;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
    for (let couche = 0; couche < 2; couche++) {
      const anneau = new Path2D();
      for (let i = 0; i < 180; i++) {
        const a = i * Math.PI / 90;
        const bruit = hasard(i + frame * 213 + couche * 61);
        const pic = i % 9 === 0 ? 20 * bruit : 0;
        const d = r * (1 - couche * .17) + Math.min(1, r / 95) * (pic + 10 * (bruit - .5) + 4 * Math.sin(a * 14 + frame));
        anneau.lineTo(x + d * Math.cos(a), y + d * Math.sin(a));
      }
      anneau.closePath();
      plasmaMjolnir(c, anneau, couche ? 2 : 5, force * (couche ? .62 : 1));
    }
    for (let i = 0; i < 18; i++) {
      const a = 2 * Math.PI * i / 18 + .09 * p;
      const dx = Math.cos(a), dy = Math.sin(a);
      const longueur = Math.min(r, 33 + 85 * hasard(i + frame));
      foudreMjolnir(c, x + r * dx, y + r * dy, x + (r - longueur) * dx + dy * 18, y + (r - longueur) * dy - dx * 18, frame + i, 2, force * .84, false);
    }
  }
  // Les fissures restent dans le sol et s’éteignent après le passage de la vague.
  const reste = Math.max(0, 1 - age / 1500);
  for (let i = 0; i < 11 && reste > 0; i++) {
    const a = i * 2.4;
    const d = Math.min(r, 105 + hasard(i + 31) * 145);
    foudreMjolnir(c, x, y, x + d * Math.cos(a), y + d * Math.sin(a), i + 21, 2.8, reste * .86, false);
  }
  for (let i = 0; i < 68; i++) {
    const t = age / (420 + 560 * hasard(i + 4));
    if (t >= 1) continue;
    const a = i * 2.4;
    const d = t * (70 + 285 * hasard(i));
    const X = x + d * Math.cos(a), Y = y + d * Math.sin(a) * .68 - 4 * t * (1 - t) * (24 + 110 * hasard(i + 90));
    const taille = 3 + 7 * hasard(i + 31);
    c.globalAlpha = 1 - t * t;
    c.fillStyle = i % 3 ? "#291c40" : "#ffbc3e";
    c.fillRect(X, Y, taille, taille);
    c.fillStyle = i % 3 ? "#8fcbfc" : "#fffbd0";
    c.fillRect(X, Y, taille, 2);
  }
}

function dessinerOrage(scene) {
  // Chaque éclair s’abat sur le point calculé par le combat puis s’éteint en laissant des étincelles.
  const o = scene.orage;
  const c = toileMjolnir(scene, false);
  const reduit = scene.decors?.mouvementReduit.matches;
  const frame = Math.floor(o.age / (reduit ? 220 : 76));
  const haut = scene.cameras.main.worldView.top - 80;
  ondeMjolnir(c, o.centre.x, o.centre.y, o.age, frame);
  for (let i = 0; i < o.prochain; i++) {
    const { x, y } = o.eclairs[i];
    const t = (o.age - i * 100) / (i ? 320 : 460);
    if (t >= 1) continue;
    const force = (1 - t) * (reduit ? .55 : 1);
    const dx = (hasard(i + 17) - .5) * 320;
    const pied = new Path2D();
    pied.ellipse(x, y, 95 * Math.sqrt(t), 34 * Math.sqrt(t), 0, 0, Math.PI * 2);
    plasmaMjolnir(c, pied, 2, force);
    foudreMjolnir(c, x + dx, haut, x, y, frame + 13 * i, i ? 5 : 12, force);
    eclatMjolnir(c, x, y, (i ? 58 : 152) * (1 - t), force);
  }
  for (const [cible, effet] of o.electrises) {
    if (!cible.sprite?.visible) continue;
    const x = cible.x, y = cible.y - (cible.hauteur || 0);
    const a = o.age / 120;
    const force = Math.min(1, (effet.fin - o.age) / 300);
    haloMjolnir(c, x, y, 50, .33 * force);
    foudreMjolnir(c, x - 23, y + 15, x + 17, y - 27, frame + x, 2.6, force, false);
    if (!cible.estBoss && effet.fin - o.age > 500) {
      for (let i = 0; i < 3; i++) {
        const angle = a + i * Math.PI * 2 / 3;
        etoileArme(scene.etincelles, x + 17 * Math.cos(angle), y - 34 + 5 * Math.sin(angle), angle, 7, 0xffd24c, 1);
      }
    }
  }
  scene.toileOrage.refresh();
}
