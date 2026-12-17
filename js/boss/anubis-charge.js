// Passage de la phase 2 à la phase 3 : Anubis enfonce son poing dans le ventre du joueur, l’emporte à travers le désert, puis l’abat au sol.
// La charge file en diagonale. boss.prise retient la position du poing, sa vitesse et la distance parcourue.
const ANUBIS_CHARGE = { elan: 560, contact: 740, percees: [1500, 2450], lache: 3550, rattrape: 4000, frappe: 4430, sol: 4850, depose: 5950 };
const CHARGE_ANGLE = 0.5; // En radians, vers le bas à droite.
const CHARGE_VITESSES = [3000, 4800, 6600]; // En pixels par seconde, avant puis après chaque mur du son.
const CHARGE_OBELISQUES = [1250, 2600, 4400, 6300, 8300, 10400]; // Distance de chaque choc. Le dernier rang en compte trois.
const CHARGE_GEL = 430; // Durée de l’arrêt sur image au contact, en millisecondes.
const CHARGE_RECUL = 1330; // Distance entre Anubis et le joueur au début de la phase 3.
// Images de la planche du joueur malmené.
const MALMENE = { plie: 0, cambre: 4, etale: 6, genou: 7 };

function commencerSaisie(scene, boss) {
  // Anubis se ramasse sur le visage brisé. Les indicateurs s’effacent pour laisser voir la scène.
  changerEtatAnubis(scene, boss, "saisie", true);
  boss.sprite.setDepth(2.6);
  boss.masque.setDepth(2.65);
  boss.voile.setDepth(2.5);
  boss.dessin.setDepth(2.52);
  boss.avance = 0;
  boss.depart = { x: boss.x, y: boss.y };
  boss.sens = 1;
  boss.allees = [];
  document.getElementById("partie").classList.add("cinematique");
  scene.tweens.add({ targets: [boss.hud, scene.inventaireArmes, scene.barreVie, scene.indicateurDash], alpha: 0, duration: 200 });
  scene.sonCombat?.("anubisCharge");
}

function avancerSaisie(scene, boss, delta) {
  // Enchaîne l’élan, le coup de poing, la charge, puis le coup de bâton qui écrase le joueur au sol.
  const t = boss.etatTemps;
  if (t < ANUBIS_CHARGE.contact) return armerPoing(scene, boss, t, delta);
  if (passeInstant(t, delta, ANUBIS_CHARGE.contact)) enfoncerPoing(scene, boss);
  if (t < ANUBIS_CHARGE.lache) return emporterJoueur(scene, boss, t - ANUBIS_CHARGE.contact, delta);
  abattreJoueur(scene, boss, t, delta);
  if (t < ANUBIS_CHARGE.depose) return;
  finirCharge(scene, boss);
}

function zoomCharge(scene, force) {
  // Un petit écran recule davantage : Anubis et le joueur doivent toujours tenir ensemble dans le cadre.
  const { width, height } = scene.scale;
  return force * Math.max(0.5, Math.min(1.5, width / 1150, height / 640));
}

function placerPoing(boss, x, y) {
  // Place Anubis pour que son poing tendu arrive exactement sur ce point.
  const cos = Math.cos(boss.rotation);
  const sin = Math.sin(boss.rotation);
  boss.x = x - 132 * cos + 38 * sin;
  boss.y = y + 66 - 132 * sin - 38 * cos;
}

function armerPoing(scene, boss, temps, delta) {
  // Il ramène son poing en arrière, le poing s’embrase, puis il fond sur le joueur.
  const joueur = scene.joueur;
  const bond = part(temps, ANUBIS_CHARGE.elan, ANUBIS_CHARGE.contact);
  placerSphinx(boss);
  joueur.regardX = 0;
  joueur.regardY = -1;
  boss.voileCouleur = ANUBIS_NUIT;
  boss.voileOpacite = 0.5 * part(temps, 60, ANUBIS_CHARGE.elan);
  boss.cadre = {
    x: boss.depart.x + (joueur.x - boss.depart.x) * bond,
    y: boss.depart.y + 30 + (joueur.y - boss.depart.y - 30) * bond, lenteur: 110, zoom: zoomCharge(scene, 1.25),
  };
  if (bond > 0) {
    if (passeInstant(temps, delta, ANUBIS_CHARGE.elan)) {
      scene.sonCombat?.("anubisBond");
      ondeAnubis(boss, boss.x, boss.y + ANUBIS_PIEDS, 320, 380, 0xffffff);
      briserPierre(scene, boss, boss.x, boss.y + ANUBIS_PIEDS, 10, 420);
    }
    poserAnubis(boss, "poing", temps);
    boss.rotation = CHARGE_ANGLE;
    placerPoing(boss, joueur.x, joueur.y);
    const reste = 1 - bond * bond;
    boss.x += (boss.depart.x - boss.x) * reste;
    boss.y += (boss.depart.y - boss.y) * reste;
    laisserTrainee(scene, boss);
    return;
  }
  poserAnubis(boss, "armePoing", temps);
  boss.jitterX = Math.round(Math.sin(temps / 14) * 3 * part(temps, 260, 500));
  // Les braises convergent vers le poing serré contre son torse.
  const poing = { x: boss.x - 8, y: boss.y - 28 };
  const angle = Math.random() * 2 * Math.PI;
  semerGrains(boss, poing.x + Math.cos(angle) * 120, poing.y + Math.sin(angle) * 120, 2, {
    couleurs: ANUBIS_BRAISES, force: 420, angle: angle + Math.PI, ouverture: 0.2, duree: 300, etendue: 4,
  });
  boss.bras.fillStyle(0xff8a2e, 0.3 * part(temps, 120, 420));
  boss.bras.fillCircle(poing.x, poing.y, 34 + 8 * Math.sin(temps / 25));
  if (passeInstant(temps, delta, 330)) {
    for (const eclat of [0, Math.PI / 2]) trancher(boss, poing.x, poing.y, eclat, 300, 260, 12);
    scene.cameras.main.shake(220, 0.006);
  }
}

function enfoncerPoing(scene, boss) {
  // Le poing s’enfonce dans le ventre : l’image se fige, puis l’onde de choc les emporte.
  const joueur = scene.joueur;
  boss.gel = CHARGE_GEL;
  // L’éclair blanc disparaît pour qui a demandé moins d’animations à son système.
  boss.impact = { duree: CHARGE_GEL, clair: !matchMedia("(prefers-reduced-motion: reduce)").matches };
  boss.sansOmbre = false;
  boss.jitterX = 0;
  boss.grains.length = 0; // Rien ne doit cacher le coup.
  for (const ankh of boss.ankhs) ankh.image.setVisible(false);
  boss.prise = {
    x: joueur.x, y: joueur.y, depart: { x: joueur.x, y: joueur.y },
    vitesse: 700, cible: CHARGE_VITESSES[0], distance: 0, zoom: 1.5, choc: 0, prochainPilier: 900, rang: 0,
  };
  scene.sonCombat?.("anubisPoing");
  scene.sonCombat?.("anubisSaisie");
  scene.cameras.main.shake(520, 0.02);
  ondeAnubis(boss, joueur.x, joueur.y, 620, 460, 0xffffff, 1);
  ondeAnubis(boss, joueur.x, joueur.y, 380, 620, ANUBIS_OR, 1);
}

function dessinerImpact(scene, boss) {
  // Dessine l’arrêt sur image : deux silhouettes noires sur fond blanc, puis l’inverse, entourées de rayons.
  const age = boss.impact.duree - Math.max(0, boss.gel);
  const clair = boss.impact.clair && age < 110;
  const x = scene.joueur.x;
  const y = scene.joueur.y - boss.marionnette.hauteur;
  boss.voileCouleur = clair ? ANUBIS_BLANC : 0x0a0512;
  boss.voileOpacite = clair ? 1 : 0.94;
  boss.masqueCouleur = "#0a0512";
  boss.masqueOpacite = clair ? 1 : 0;
  boss.marionnette.silhouette = clair;
  // Chaque rayon est un triangle dont la pointe vise le coup. Le tirage change toutes les 55 ms.
  const tirage = Math.floor(age / 55);
  for (let i = 0; i < 44; i++) {
    const angle = (i + 0.7 * Math.sin(i * 12.9 + tirage * 4.1)) / 44 * 2 * Math.PI;
    const debut = 130 + 90 * Math.abs(Math.sin(i * 7.3 + tirage * 2.7));
    const demi = 0.012 + 0.024 * Math.abs(Math.sin(i * 3.1 + tirage));
    const couleur = i % 3 ? 0xffffff : 0xffb63d;
    boss.dessin.fillStyle(clair ? 0x0a0512 : couleur, 1);
    boss.dessin.fillPoints([
      { x: x + Math.cos(angle) * debut, y: y + Math.sin(angle) * debut },
      { x: x + Math.cos(angle - demi) * 2000, y: y + Math.sin(angle - demi) * 2000 },
      { x: x + Math.cos(angle + demi) * 2000, y: y + Math.sin(angle + demi) * 2000 },
    ], true);
  }
  // Une étoile éclate derrière le joueur, au point d’impact.
  const taille = 1 + 0.25 * Math.sin(age / 22);
  for (const [rayon, couleur] of [[118, clair ? 0xc0281c : 0xff8a2e], [84, clair ? 0xffb63d : ANUBIS_BLANC]]) {
    const points = [];
    for (let i = 0; i < 20; i++) {
      const longueur = rayon * taille * (i % 2 ? 0.46 : 0.8 + 0.35 * Math.abs(Math.sin(i * 5.7 + tirage)));
      points.push({ x: x + Math.cos(i / 10 * Math.PI) * longueur, y: y + Math.sin(i / 10 * Math.PI) * longueur });
    }
    boss.dessin.fillStyle(couleur, 1);
    boss.dessin.fillPoints(points, true);
  }
}

function emporterJoueur(scene, boss, course, delta) {
  // File en diagonale de plus en plus vite, le joueur plié en deux autour du poing.
  const joueur = scene.joueur;
  const prise = boss.prise;
  const cos = Math.cos(CHARGE_ANGLE);
  const sin = Math.sin(CHARGE_ANGLE);
  if (passeInstant(course, delta, 60)) scene.sonCombat?.("anubisTraine");
  ANUBIS_CHARGE.percees.forEach((instant, rang) => {
    if (passeInstant(course, delta, instant - ANUBIS_CHARGE.contact)) percerLeSon(scene, boss, rang);
  });
  prise.vitesse += (prise.cible - prise.vitesse) * (1 - Math.exp(-delta / 190));
  const pas = prise.vitesse * delta / 1000;
  prise.distance += pas;
  prise.x += cos * pas;
  prise.y += sin * pas;
  prise.choc = Math.max(0, prise.choc - delta / 420);
  const vibre = delta ? 1.5 + prise.vitesse / 1600 : 0;
  boss.rotation = CHARGE_ANGLE + 0.025 * Math.sin(course / 37);
  boss.hauteurSaut = 0;
  boss.jitterX = Math.round((Math.random() - 0.5) * 2 * vibre);
  boss.jitterY = Math.round((Math.random() - 0.5) * 2 * vibre);
  poserAnubis(boss, "poing", course);
  placerPoing(boss, prise.x, prise.y);
  joueur.x = prise.x + 17 * cos;
  joueur.y = prise.y + 17 * sin;
  boss.marionnette = { image: MALMENE.plie + Math.floor(course / 45) % 4, rotation: CHARGE_ANGLE, hauteur: -boss.jitterY, profondeur: 2.58 };
  if (boss.gel > 0 && boss.impact) {
    dessinerImpact(scene, boss);
  } else {
    boss.impact = null;
    boss.masqueOpacite = 0;
    boss.voileOpacite *= Math.exp(-delta / 90);
  }
  // La caméra se laisse distancer au départ, puis rattrape le poing.
  const retard = 90 + 230 * Math.sin(Math.PI * part(course, 0, 620)) - 50 * part(course, 0, 620);
  prise.zoom += (0.98 - 0.16 * prise.choc - prise.zoom) * (1 - Math.exp(-delta / 260));
  boss.cadre = { x: prise.x - cos * retard, y: prise.y - sin * retard, lenteur: course < 1 ? 60 : 0, zoom: zoomCharge(scene, prise.zoom) };
  boss.traits = part(course, 60, 400) * (0.55 + 0.45 * part(prise.vitesse, 3000, 6000));
  boss.traitsAngle = CHARGE_ANGLE;
  if (boss.sphinx && course > 700) retirerSphinx(boss);
  else if (boss.sphinx) placerSphinx(boss);
  dessinerSillon(boss, prise);
  dessinerEtrave(boss, prise, course);
  if (delta > 0) {
    laisserTrainee(scene, boss);
    souleverSable(boss, prise);
  }
  avancerAllee(scene, boss);
}

function laisserTrainee(scene, boss) {
  // Laisse derrière Anubis une copie de son corps qui pâlit, et un filet de lumière.
  const sprite = boss.sprite;
  const fantome = scene.add.image(sprite.x, sprite.y, sprite.texture.key, sprite.frame.name);
  fantome.setOrigin(sprite.originX, sprite.originY).setScale(sprite.scaleX).setRotation(sprite.rotation).setAlpha(0.34).setDepth(2.3);
  dissiperEffet(scene, fantome, 170);
  const cos = Math.cos(CHARGE_ANGLE);
  const sin = Math.sin(CHARGE_ANGLE);
  const ecart = (Math.random() - 0.5) * 190;
  trancher(boss, boss.x - 190 * cos - ecart * sin, boss.y - 66 - 190 * sin + ecart * cos, CHARGE_ANGLE, 420, 190, 3);
}

function percerLeSon(scene, boss, rang) {
  // Une nouvelle accélération franchit le mur du son : des anneaux s’ouvrent derrière eux.
  const prise = boss.prise;
  prise.cible = CHARGE_VITESSES[rang + 1];
  prise.vitesse = prise.cible * 0.9;
  prise.choc = 1;
  boss.gel = 60;
  boss.eclair = 0.32;
  scene.cameras.main.shake(520, 0.022);
  scene.sonCombat?.("anubisPercee");
  scene.sonCombat?.("anubisCri");
  for (const [recul, rayon, duree] of [[0, 520, 520], [130, 380, 620], [260, 260, 720]]) {
    const x = prise.x - Math.cos(CHARGE_ANGLE) * recul;
    const y = prise.y - Math.sin(CHARGE_ANGLE) * recul;
    ondeAnubis(boss, x, y, rayon, duree, rang ? 0xff8a2e : ANUBIS_OR, 0.34, CHARGE_ANGLE + Math.PI / 2);
  }
  semerGrains(boss, prise.x, prise.y, 90, { force: 900, angle: CHARGE_ANGLE + Math.PI, ouverture: 2.6, duree: 700, taille: 10, etendue: 40 });
}

function dessinerSillon(boss, prise) {
  // Creuse une tranchée sous leur passage. Elle garde les 1 500 derniers pixels.
  const cos = Math.cos(CHARGE_ANGLE);
  const sin = Math.sin(CHARGE_ANGLE);
  const longueur = Math.min(1500, prise.distance);
  const x = prise.x - 40 * cos;
  const y = prise.y - 40 * sin + 84;
  for (const [largeur, couleur, opacite] of [[74, 0x8a4f2c, 0.4], [42, 0x5f3122, 0.5], [12, 0xffa733, 0.35]]) {
    const pointe = 0.3 * largeur;
    boss.ombre.fillStyle(couleur, opacite);
    boss.ombre.fillPoints([
      { x: x + sin * pointe, y: y - cos * pointe },
      { x: x + cos * 60, y: y + sin * 60 },
      { x: x - sin * pointe, y: y + cos * pointe },
      { x: x - cos * longueur - sin * largeur, y: y - sin * longueur + cos * largeur },
      { x: x - cos * (longueur + 110), y: y - sin * (longueur + 110) },
      { x: x - cos * longueur + sin * largeur, y: y - sin * longueur - cos * largeur },
    ], true);
  }
}

function dessinerEtrave(boss, prise, course) {
  // L’air comprimé devant le joueur forme une pointe de lumière, comme l’avant d’un bateau.
  const force = part(prise.vitesse, 1200, 4800);
  const cos = Math.cos(CHARGE_ANGLE);
  const sin = Math.sin(CHARGE_ANGLE);
  for (let rang = 0; rang < 3; rang++) {
    const pointe = 70 + rang * 20 + 5 * Math.sin(course / 19 + rang * 2);
    const points = [];
    for (let i = -7; i <= 7; i++) {
      const cote = i / 7;
      const avant = pointe - (190 + 90 * rang) * cote * cote;
      const travers = (118 + 46 * rang) * cote;
      points.push({ x: prise.x + cos * avant - sin * travers, y: prise.y + sin * avant + cos * travers });
    }
    boss.bras.lineStyle(9 - 3 * rang, [0xffffff, 0xffe07a, 0xff8a2e][rang], force * (0.85 - 0.25 * rang));
    boss.bras.strokePoints(points, false);
  }
}

function souleverSable(boss, prise) {
  // Deux murs de sable s’ouvrent de chaque côté, et le réacteur du joueur crache des braises.
  const cos = Math.cos(CHARGE_ANGLE);
  const sin = Math.sin(CHARGE_ANGLE);
  for (const cote of [-1, 1]) {
    semerGrains(boss, prise.x - sin * cote * 30, prise.y + cos * cote * 30 + 50, 5, {
      force: 900, angle: CHARGE_ANGLE + cote * 2.1, ouverture: 0.6, duree: 560, taille: 12, etendue: 20,
    });
  }
  semerGrains(boss, prise.x + 40, prise.y + 10, 2, { couleurs: ANUBIS_BRAISES, force: 700, angle: CHARGE_ANGLE + Math.PI, ouverture: 1.6, duree: 340 });
}

function dresserObelisque(scene, boss, distance, travers, central) {
  // Pose un obélisque à cette distance du départ, décalé sur le côté de la route.
  const depart = boss.prise.depart;
  const x = depart.x + Math.cos(CHARGE_ANGLE) * distance - Math.sin(CHARGE_ANGLE) * travers;
  const y = depart.y + Math.sin(CHARGE_ANGLE) * distance + Math.cos(CHARGE_ANGLE) * travers;
  const objet = scene.add.image(x, y + 84, "anubis-obelisque").setOrigin(0.5, 0.94);
  objet.setScale(central ? 3 : 2).setDepth(travers > 200 ? 2.7 : 1.4);
  boss.allees.push({ objet, distance, central });
}

function avancerAllee(scene, boss) {
  // Borde la route d’obélisques, en dresse d’autres sur leur chemin, et les fait exploser à leur passage.
  const prise = boss.prise;
  const vue = prise.distance + 1300;
  while (prise.prochainPilier < vue) {
    for (const cote of [-1, 1]) dresserObelisque(scene, boss, prise.prochainPilier, cote * 330, false);
    prise.prochainPilier += 430;
  }
  while (prise.rang < CHARGE_OBELISQUES.length && CHARGE_OBELISQUES[prise.rang] < vue) {
    const dernier = prise.rang === CHARGE_OBELISQUES.length - 1;
    for (const travers of dernier ? [-120, 0, 120] : [0]) dresserObelisque(scene, boss, CHARGE_OBELISQUES[prise.rang], travers, true);
    prise.rang++;
  }
  for (let i = boss.allees.length - 1; i >= 0; i--) {
    const { objet, distance, central } = boss.allees[i];
    // Le poing atteint les obélisques centraux. L’onde de choc brise les autres juste après son passage.
    if (prise.distance < distance - (central ? 60 : -40)) continue;
    boss.allees.splice(i, 1);
    const { x, y } = objet;
    objet.destroy();
    if (!central) {
      briserPierre(scene, boss, x, y - 90, 3, 480);
      continue;
    }
    boss.gel = 55;
    boss.eclair = 0.16;
    prise.choc = Math.max(prise.choc, 0.6);
    scene.cameras.main.shake(320, 0.022);
    scene.sonCombat?.("anubisImpact");
    briserPierre(scene, boss, x, y - 90, 12, 1100);
    ondeAnubis(boss, x, y - 60, 420, 380, 0xffe6b0, 1);
  }
}

function abattreJoueur(scene, boss, temps, delta) {
  // Le lance dans le ciel, disparaît, réapparaît au-dessus de lui et l’abat au sol d’un coup de bâton.
  const joueur = scene.joueur;
  const prise = boss.prise;
  const { lache, rattrape, frappe, sol } = ANUBIS_CHARGE;
  const cos = Math.cos(CHARGE_ANGLE);
  const sin = Math.sin(CHARGE_ANGLE);
  if (passeInstant(temps, delta, lache)) lancerAuCiel(scene, boss);
  const envol = 1 - Math.pow(1 - part(temps, lache, rattrape), 2.4);
  const chute = part(temps, frappe, sol);
  const glisse = 1 - Math.pow(1 - part(temps, sol, sol + 800), 2.4);
  // Au sommet, il flotte presque immobile : la frappe n’en paraît que plus violente.
  const flotte = part(temps, rattrape, frappe);
  const hauteur = (330 * envol + 26 * flotte) * (1 - chute * chute);
  const avance = 720 * envol + 30 * flotte;
  joueur.x = boss.lancer.x + cos * avance;
  joueur.y = boss.lancer.y + sin * avance + 1500 * chute + 760 * glisse;
  boss.marionnette = { image: MALMENE.cambre + Math.floor(temps / 90) % 2, rotation: -0.4 - 5.6 * envol - 0.5 * flotte, hauteur, profondeur: 2.58 };
  if (temps >= frappe && chute < 1) {
    boss.marionnette.image = MALMENE.plie + Math.floor(temps / 45) % 4;
    boss.marionnette.rotation = Math.PI / 2;
  } else if (chute === 1) {
    // Il rebondit deux fois sur le dos avant de glisser.
    boss.marionnette.image = MALMENE.etale;
    boss.marionnette.rotation = 0.16 * Math.sin(Math.PI * part(temps, sol, sol + 560));
    boss.marionnette.hauteur = 70 * Math.sin(Math.PI * part(temps, sol, sol + 330)) + 22 * Math.sin(Math.PI * part(temps, sol + 330, sol + 560));
  }
  boss.ombre.fillStyle(0x1c0c26, 0.4 * (1 - hauteur / 520));
  boss.ombre.fillEllipse(joueur.x, joueur.y + 34, 62 - hauteur / 12, 18 - hauteur / 40);
  placerBourreauDuCiel(scene, boss, temps, delta, hauteur);
  if (passeInstant(temps, delta, frappe)) {
    boss.gel = 260;
    boss.impact = { duree: 260, clair: false };
    scene.cameras.main.shake(420, 0.026);
    scene.sonCombat?.("anubisPoing");
    scene.sonCombat?.("anubisBaton");
    trancher(boss, joueur.x - 70, joueur.y - hauteur - 120, 1.1, 420, 240, 12);
  }
  if (boss.gel > 0 && boss.impact) {
    dessinerImpact(scene, boss);
  } else {
    boss.impact = null;
    const penombre = 0.42 * part(temps, lache + 120, rattrape) * (1 - part(temps, frappe, frappe + 80));
    boss.voileCouleur = ANUBIS_NUIT;
    boss.voileOpacite = Math.max(penombre, boss.voileOpacite * Math.exp(-delta / 80));
  }
  if (passeInstant(temps, delta, sol)) creuserCratere(scene, boss);
  if (boss.cratere) dessinerCratere(boss, glisse);
  if (delta > 0 && chute > 0 && chute < 1) trancher(boss, joueur.x + (Math.random() - 0.5) * 90, joueur.y - hauteur - 220, Math.PI / 2, 460, 170, 4);
  if (glisse > 0 && glisse < 0.97) semerGrains(boss, joueur.x, joueur.y + 34, 4, { force: 420, angle: -Math.PI / 2, ouverture: 2.4, duree: 520, taille: 9 });
  boss.traits = temps < rattrape ? 0.9 * (1 - envol) : part(temps, frappe, frappe + 60) * (1 - part(temps, sol, sol + 420));
  boss.traitsAngle = temps < frappe ? CHARGE_ANGLE : Math.PI / 2;
  // La caméra glisse du poing vers le joueur, puis plonge avec lui.
  const suivi = part(temps, lache, lache + 260);
  const zoom = 0.98 + 0.06 * envol;
  // Elle remonte un peu quand Anubis reparaît, pour le montrer en entier.
  const bourreau = part(temps, lache + 200, rattrape) * (1 - part(temps, frappe + 40, sol));
  const debut = { x: prise.x - 40 * cos, y: prise.y - 40 * sin };
  boss.cadre = {
    x: debut.x + (joueur.x - debut.x) * suivi - 100 * bourreau,
    y: debut.y + (joueur.y - hauteur - debut.y) * suivi - 40 * suivi - 10 * bourreau + 90 * chute * (1 - glisse),
    lenteur: 0, zoom: zoomCharge(scene, zoom),
  };
}

function lancerAuCiel(scene, boss) {
  // Le poing remonte d’un coup et arrache le joueur du sol.
  const joueur = scene.joueur;
  boss.lancer = { x: joueur.x, y: joueur.y };
  boss.cratere = null;
  boss.gel = 110;
  boss.eclair = 0.4;
  boss.jitterX = 0;
  boss.jitterY = 0;
  for (const { objet } of boss.allees) objet.destroy();
  boss.allees.length = 0;
  scene.cameras.main.shake(380, 0.024);
  scene.sonCombat?.("anubisPercee");
  briserPierre(scene, boss, joueur.x, joueur.y + 60, 14, 700);
  semerGrains(boss, joueur.x, joueur.y + 60, 90, { force: 900, angle: -Math.PI / 3, ouverture: 1.4, duree: 900, taille: 10 });
  ondeAnubis(boss, joueur.x, joueur.y + 60, 460, 560, 0xffe6b0);
}

function placerBourreauDuCiel(scene, boss, temps, delta, hauteur) {
  // Anubis s’évapore dans un éclair, reparaît au-dessus du joueur et abat son bâton.
  const joueur = scene.joueur;
  const { lache, rattrape, frappe, sol } = ANUBIS_CHARGE;
  const depart = lache + 170;
  const retour = rattrape - 60;
  boss.sprite.setVisible(temps < depart || temps >= retour);
  if (passeInstant(temps, delta, depart)) {
    trancher(boss, boss.x, boss.y - 60, Math.PI / 2, 700, 300, 18);
    semerGrains(boss, boss.x, boss.y - 60, 50, { couleurs: ANUBIS_BRAISES, force: 420, duree: 500, etendue: 60 });
    scene.sonCombat?.("anubisBond");
  }
  if (temps < depart) {
    const montee = part(temps, lache, depart);
    const avance = 150 * (1 - (1 - montee) * (1 - montee));
    poserAnubis(boss, "poing", temps);
    boss.rotation = CHARGE_ANGLE - 0.75 * montee;
    placerPoing(boss, boss.prise.x + Math.cos(CHARGE_ANGLE) * avance, boss.prise.y + Math.sin(CHARGE_ANGLE) * avance);
    return;
  }
  if (temps < retour) return;
  boss.rotation = 0;
  if (temps < frappe) {
    // La pointe du bâton tombera à 225 pixels devant son centre.
    boss.x = joueur.x - 225;
    boss.y = joueur.y - 60;
    boss.hauteurSaut = hauteur - 105 + 40 * (1 - part(temps, retour, frappe));
  } else {
    boss.hauteurSaut = 251 * (1 - Math.pow(part(temps, frappe + 120, sol + 200), 2));
  }
  if (passeInstant(temps, delta, retour)) {
    trancher(boss, boss.x, boss.y - hauteur, Math.PI / 2, 620, 260, 16);
    scene.sonCombat?.("anubisCharge");
  }
  poserAnubis(boss, "marteau", 400 + temps - frappe);
}

function creuserCratere(scene, boss) {
  // Le joueur s’écrase : le sol explose, puis il glisse encore dans un long sillon.
  const joueur = scene.joueur;
  boss.gel = 120;
  boss.eclair = 0.45;
  boss.cratere = { x: joueur.x, y: joueur.y + 34 };
  scene.cameras.main.shake(760, 0.032);
  scene.sonCombat?.("anubisPercee");
  scene.sonCombat?.("anubisImpact");
  jouerSon(sonImpactSol);
  briserPierre(scene, boss, joueur.x, joueur.y + 20, 24, 900);
  semerGrains(boss, joueur.x, joueur.y + 30, 130, { force: 820, duree: 1100, taille: 12 });
  for (const [rayon, duree, couleur] of [[640, 620, 0xffffff], [460, 760, 0xe8b468], [260, 900, 0xff8a2e]]) {
    ondeAnubis(boss, joueur.x, joueur.y + 34, rayon, duree, couleur);
  }
}

function dessinerCratere(boss, glisse, opacite = 1) {
  // Garde au sol la trace du choc, ses fissures et le sillon laissé par la glissade.
  const { x, y } = boss.cratere;
  boss.ombre.fillStyle(0x8a4f2c, 0.45 * opacite);
  boss.ombre.fillEllipse(x, y, 270, 108);
  boss.ombre.fillRoundedRect(x - 34, y, 68, 34 + 760 * glisse, 30);
  boss.ombre.fillStyle(0x5f3122, 0.55 * opacite);
  boss.ombre.fillEllipse(x, y + 4, 190, 72);
  boss.ombre.fillRoundedRect(x - 19, y, 38, 24 + 760 * glisse, 18);
  boss.ombre.lineStyle(5, 0x4a2418, 0.6 * opacite);
  for (let i = 0; i < 11; i++) {
    const angle = i / 11 * 2 * Math.PI + 0.3 * Math.sin(i * 4.7);
    const longueur = 170 + 90 * Math.abs(Math.sin(i * 2.9));
    boss.ombre.lineBetween(x + Math.cos(angle) * 90, y + Math.sin(angle) * 34, x + Math.cos(angle) * longueur, y + Math.sin(angle) * longueur * 0.42);
  }
}

function finirCharge(scene, boss) {
  // Remet Anubis au bout du couloir, hors de l’écran, et rend leur place aux calques.
  const joueur = scene.joueur;
  boss.x = joueur.x;
  boss.y = joueur.y - CHARGE_RECUL;
  boss.rotation = 0;
  boss.hauteurSaut = 0;
  boss.traits = 0;
  boss.traitsAngle = null;
  boss.voileOpacite = 0;
  boss.sprite.setVisible(true);
  for (const ankh of boss.ankhs) {
    ankh.pose = false;
    ankh.image.setVisible(true);
  }
  boss.voile.setDepth(0.6);
  boss.dessin.setDepth(0.7);
  document.getElementById("partie").classList.remove("cinematique");
  scene.tweens.add({ targets: [boss.hud, scene.inventaireArmes, scene.barreVie, scene.indicateurDash], alpha: 1, duration: 400 });
  changerEtatAnubis(scene, boss, "exil", true);
  boss.vueBasse = joueur.y - scene.scale.height * 0.26;
}

function dessinerMalmene(scene, pose) {
  // Remplace le corps du joueur par une image de la planche, ou par sa silhouette noire.
  const texture = scene.corpsJoueur.texture;
  const pinceau = texture.getContext();
  const cadre = scene.textures.getFrame("joueur-malmene", pose.image);
  pinceau.clearRect(0, 0, 64, 64);
  pinceau.drawImage(cadre.source.image, cadre.cutX, cadre.cutY, 64, 64, 0, 0, 64, 64);
  if (pose.silhouette) {
    pinceau.globalCompositeOperation = "source-in";
    pinceau.fillStyle = "#0a0512";
    pinceau.fillRect(0, 0, 64, 64);
    pinceau.globalCompositeOperation = "source-over";
  }
  texture.refresh();
}
