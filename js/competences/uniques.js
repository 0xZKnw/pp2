// Les compétences uniques des armes spéciales : leur « ultime ». Elles se lancent avec Espace, à part des trois
// compétences actives, quand la jauge est pleine. La jauge se remplit en touchant et surtout en éliminant des ennemis.
// Pour qu’une vague très peuplée ne permette pas de l’enchaîner, la jauge gagne au plus quelques points par seconde
// et reste vide un moment après chaque utilisation : il faut au moins une trentaine de secondes entre deux ultimes.
const jaugeUnique = 100;
const pointsCoupUnique = 1; // Un coup de l’arme qui touche. Le coup qui projette compte double.
const pointsEliminationUnique = 3;
const pointsEliteUnique = 8;
const pointsBossUnique = 30;
const plafondUnique = 5; // Points gagnés au plus par seconde, quoi qu’il arrive.
const reposUnique = 10000; // En millisecondes après un ultime, pendant lesquelles la jauge ne se remplit pas.
const competencesUniques = {
  mjolnir: { nom: "Courroux du ciel", lancer: lancerMjolnir, avancer: avancerMjolnir, dessiner: dessinerMjolnir, posture: postureMjolnir },
  doublehache: { nom: "Saignée", lancer: lancerSaignee, avancer: avancerSaignee, dessiner: dessinerSaignee, posture: postureSaignee },
  chaos: { nom: "Constellation", lancer: lancerConstellation, avancer: avancerConstellation, dessiner: dessinerConstellation, posture: postureConstellation },
  laser: { nom: "Cyclone", lancer: lancerCycloneLaser, avancer: avancerCycloneLaser, dessiner: dessinerCycloneLaser, posture: postureCycloneLaser },
  langue: { nom: "Mue du dragon", lancer: lancerMueDragon, avancer: avancerMueDragon, dessiner: dessinerMueDragon, posture: postureMueDragon },
};

// La Saignée : gros plan sur le joueur, puis une ruée sur toute la largeur de l’écran qui tranche tout sur son passage.
const dureeGrosPlan = 1100; // En millisecondes. Le combat est figé pendant ce temps.
const zoomGrosPlan = 2.6;
const dureeRueeSaignee = 230; // En millisecondes, pour traverser l’écran.
const attenteCoupeSaignee = 260; // Temps entre l’arrivée et la chute de tous les ennemis tranchés.
const dureeCoupeSaignee = 720;
const demiLargeurSaignee = 135; // Demi-largeur de la zone touchée, bien plus large que la traînée de sang.
const forceSaignee = 30; // Dégâts de la Saignée, en coups de hache.
const forceSaigneeBoss = 4; // Les boss encaissent bien moins.
const dureeTraineeSaignee = 3500; // Temps avant que la traînée de sang au sol ait disparu.

function preparerUniques(scene) {
  // Vide la jauge et écoute la touche Espace pendant la partie.
  scene.chargeUnique = 0;
  scene.reserveUnique = plafondUnique;
  scene.dernierGainUnique = 0;
  scene.finReposUnique = 0;
  scene.uniquesOffertes = new Set();
  scene.ultime = null;
  scene.orage = null;
  scene.imageOrage = null;
  scene.traineeSaignee = null;
  scene.caseUnique = document.getElementById("unique");
  afficherUnique(scene);
  scene.input.keyboard.on("keydown-SPACE", (touche) => {
    // Empêche aussi Espace d’activer un bouton resté sélectionné dans la page.
    touche.originalEvent?.preventDefault();
    if (!touche.repeat) lancerUnique(scene);
  });
}

function uniqueEquipee(scene) {
  // Donne la compétence unique de l’arme tenue. Elle n’existe pas encore en coopération.
  if (scene.coop || scene.competences?.Excalibur) return null;
  return competencesUniques[scene.lameEquipee?.id] || null;
}

function chargerUnique(scene, points) {
  // Ajoute des points à la jauge, sans dépasser le plein, et seulement hors compétence en cours et hors repos.
  // Une réserve se remplit de plafondUnique points par seconde : chaque gain y puise.
  if (scene.ultime || scene.chargeUnique === undefined || !uniqueEquipee(scene)) return;
  const maintenant = scene.tempsSurvie || 0;
  if (maintenant < scene.finReposUnique) return;
  const ecoule = Math.max(0, maintenant - scene.dernierGainUnique) / 1000;
  scene.reserveUnique = Math.min(plafondUnique, scene.reserveUnique + ecoule * plafondUnique);
  scene.dernierGainUnique = maintenant;
  const gain = Math.min(points, scene.reserveUnique);
  scene.reserveUnique -= gain;
  scene.chargeUnique = Math.min(jaugeUnique, scene.chargeUnique + gain);
  afficherUnique(scene);
}

function offrirUnique(scene) {
  // La première fois que le joueur obtient une arme spéciale, son ultime est prêt tout de suite.
  const id = scene.lameEquipee?.id;
  if (uniqueEquipee(scene) && scene.uniquesOffertes && !scene.uniquesOffertes.has(id)) {
    scene.uniquesOffertes.add(id);
    scene.chargeUnique = jaugeUnique;
  }
  afficherUnique(scene);
}

function eliminationUnique(scene, ennemi) {
  // Une élimination recharge bien plus qu’un coup. Les élites et les boss comptent davantage.
  chargerUnique(scene, ennemi.estBoss ? pointsBossUnique : ennemi.espece?.elite ? pointsEliteUnique : pointsEliminationUnique);
}

function afficherUnique(scene) {
  // La case n’apparaît qu’avec une arme qui a une compétence unique. Elle brille quand la jauge est pleine.
  const caseUnique = scene.caseUnique;
  if (!caseUnique) return;
  const unique = uniqueEquipee(scene);
  const part = Math.round(100 * (scene.chargeUnique || 0) / jaugeUnique);
  const repos = (scene.tempsSurvie || 0) < (scene.finReposUnique || 0);
  const etat = unique ? unique.nom + part + repos : "";
  if (caseUnique.dataset.etat === etat) return;
  caseUnique.dataset.etat = etat;
  caseUnique.hidden = !unique;
  if (!unique) return;
  caseUnique.title = unique.nom;
  // Le réservoir prend l’icône et la couleur de l’arme : du sang pour la hache, de l’énergie pour le laser.
  caseUnique.dataset.arme = scene.lameEquipee.id;
  caseUnique.style.setProperty("--charge", part + "%");
  caseUnique.classList.toggle("prete", part >= 100);
  caseUnique.classList.toggle("repos", repos);
  caseUnique.classList.toggle("vide", part <= 0);
}

function lancerUnique(scene) {
  // Refuse pendant les scènes, les menus, la mort, le rembobinage et quand la jauge n’est pas pleine.
  const unique = uniqueEquipee(scene);
  if (!unique || scene.ultime || scene.chargeUnique < jaugeUnique) return;
  if (scene.estMort || scene.joueur.aTerre || !scene.scene.isActive() || scene.rembobinage || scene.chuteTemporelle) return;
  if (attaquesSuspendues(scene) || scene.garde > 0 || document.querySelector("dialog[open]")) return;
  scene.chargeUnique = 0;
  scene.finReposUnique = (scene.tempsSurvie || 0) + reposUnique;
  unique.lancer(scene);
  afficherUnique(scene);
}

function avancerUnique(scene, delta, temps) {
  // Fait avancer la compétence en cours. Vrai tant que le reste du combat doit rester figé.
  // Quand l’ultime est « libre », le joueur se déplace et attaque normalement, avec une arme transformée.
  const unique = competencesUniques[scene.ultime.arme];
  // Le joueur ne peut pas être blessé pendant toute la compétence, ni juste après.
  scene.joueur.prochainDegat = Math.max(scene.joueur.prochainDegat, temps + 500);
  return unique.avancer(scene, delta, temps);
}

function finirUnique(scene) {
  // Rend la main au joueur : le combo repart de son premier coup.
  scene.ultime = null;
  scene.tempsCoup = 0;
  scene.coupCombo = 0;
  scene.coupLame++;
  afficherUnique(scene);
}

function lancerSaignee(scene) {
  // Fige le combat et prépare le gros plan. La ruée part vers les pas du joueur, ou vers sa cible à l’arrêt.
  const joueur = scene.joueur;
  const camera = scene.cameras.main;
  const { x, y } = lireDirection(scene.touches);
  const direction = x || y ? Math.atan2(y, x) : scene.visee;
  scene.dashRestant = 0;
  scene.ultime = {
    arme: "doublehache", phase: "gros-plan", age: 0, direction,
    zoom: camera.zoom, longueur: .92 * camera.width / camera.zoom,
    depart: { x: joueur.x, y: joueur.y }, parcouru: 0, gouttes: [], tranche: false,
  };
  scene.traineeSaignee = { points: [{ x: joueur.x, y: joueur.y }], age: 0 };
  rangerHaches(scene);
  for (const entaille of scene.entailles) entaille.setVisible(false);
  ouvrirGrosPlan(scene, "Saignée", "doublehache");
  noteBoss(scene, 70, .5, .3, 0, "sawtooth", 40);
  noteBoss(scene, 900, .25, .05, .1, "square", 300);
}

function avancerSaignee(scene, delta, temps) {
  // Gros plan figé, ruée qui traverse l’écran, puis tous les ennemis tranchés tombent d’un coup.
  const ultime = scene.ultime;
  ultime.age += delta;
  if (ultime.phase === "gros-plan") {
    if (avancerGrosPlan(scene, ultime, delta)) return true;
    ultime.phase = "ruee";
    ultime.age = 0;
    jouerSon(sonDash);
    noteBoss(scene, 1400, .12, .2, 0, "sawtooth", 120);
    return true;
  }
  const joueur = scene.joueur;
  if (ultime.phase === "ruee") {
    // Le joueur traverse la foule sans la pousser. La caméra le suit.
    const pas = Math.min(ultime.longueur - ultime.parcouru, ultime.longueur * delta / dureeRueeSaignee);
    ultime.parcouru += pas;
    joueur.x += pas * Math.cos(ultime.direction);
    joueur.y += pas * Math.sin(ultime.direction);
    joueur.marcheX = Math.cos(ultime.direction);
    joueur.marcheY = Math.sin(ultime.direction);
    scene.traineeSaignee.points.push({ x: joueur.x, y: joueur.y });
    // Les haches traînées au sol font gicler le sang sur les côtés.
    for (const cote of [-1, 1]) {
      const angle = ultime.direction + Math.PI + cote * (1.1 + .5 * hasard(ultime.parcouru + cote));
      const ecart = cote * .38 * demiLargeurSaignee;
      projeterGoutte(scene, joueur.x - ecart * Math.sin(ultime.direction), joueur.y + 22 + ecart * Math.cos(ultime.direction), angle, 120 + 140 * hasard(ultime.parcouru * 3), 70);
    }
    if (ultime.parcouru >= ultime.longueur) {
      ultime.phase = "coupe";
      ultime.age = 0;
      ultime.arrivee = { x: joueur.x, y: joueur.y };
    }
    return false;
  }
  joueur.marcheX = joueur.marcheY = 0;
  if (!ultime.tranche && ultime.age >= attenteCoupeSaignee) trancherSaignee(scene, ultime);
  if (ultime.age >= dureeCoupeSaignee) finirUnique(scene);
  return false;
}

function distanceAuTrajet(point, a, b) {
  // Distance d’un point au segment qui va de a à b.
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const longueur = dx * dx + dy * dy;
  const t = longueur ? Math.min(1, Math.max(0, ((point.x - a.x) * dx + (point.y - a.y) * dy) / longueur)) : 0;
  return Math.hypot(point.x - a.x - t * dx, point.y - a.y - t * dy);
}

function trancherSaignee(scene, ultime) {
  // Tous les ennemis proches du trajet sont blessés en même temps. Les boss reçoivent bien moins.
  ultime.tranche = true;
  const degats = degatsLame(scene);
  const angle = ultime.direction + Math.PI / 2;
  for (const ennemi of [...scene.ennemis]) {
    const centre = ennemi.estBoss && ennemi.sprite && !ennemi.anubis ? ennemi.sprite : ennemi;
    const zone = zoneTouchee(ennemi);
    // La moitié de la taille de l’ennemi s’ajoute : un gros ennemi au bord de la zone est quand même touché.
    const marge = Math.max(zone.width, zone.height) / 2;
    if (ennemi.sousTerre || distanceAuTrajet(centre, ultime.depart, ultime.arrivee) > demiLargeurSaignee + marge) continue;
    const impact = { angle, id: "sang", direct: true, final: true };
    blesserEnnemi(ennemi, degats * (ennemi.estBoss ? forceSaigneeBoss : forceSaignee), scene, true, impact);
    for (let i = 0; i < 8; i++) projeterGoutte(scene, centre.x, centre.y, angle + (i % 2 ? Math.PI : 0) + .5 * (hasard(i + centre.x) - .5), 110 + 150 * hasard(i * 7 + centre.y), 150);
  }
  scene.sonCombat?.("lame");
  scene.sonCombat?.("impact", .7);
  noteBoss(scene, 110, .45, .35, 0, "sine", 30);
  if (scene.decors?.mouvementReduit.matches) return;
  scene.arretImpact = 110;
  secouerLaser(scene, 300, 16);
}

function postureSaignee(scene) {
  // Pendant le gros plan et la ruée, le joueur court penché, une hache de chaque côté, lames vers l’arrière.
  // Après la coupe, il se redresse, les bras écartés.
  const ultime = scene.ultime;
  const direction = ultime.direction;
  const { vue, retourne } = vueVers(direction);
  const coupe = ultime.phase === "coupe";
  const cadence = ultime.phase === "ruee" ? 40 : 110;
  const posture = {
    vue, retourne,
    planche: coupe ? "joueur-marche-sans-bras" : "joueur-course-sans-bras",
    image: coupe ? 6 : Math.floor(ultime.age / cadence) % 8,
    teteX: Math.round((coupe ? -3 : 6) * Math.cos(direction)),
    teteY: coupe ? 0 : 2,
    elanX: 0, elanY: 0,
    flip: [false, true],
  };
  if (coupe) {
    posture.angleBras = posture.angleLame = direction - 1.9;
    posture.angleLame2 = direction + 1.9;
    return posture;
  }
  // Les haches traînent derrière le joueur, écartées, et penchent vers le bas de l’écran.
  const arriere = direction + Math.PI;
  const versLeBas = angle => angle + .35 * Phaser.Math.Angle.Wrap(Math.PI / 2 - angle);
  posture.angleBras = posture.angleLame = versLeBas(arriere - .45);
  posture.angleLame2 = versLeBas(arriere + .45);
  return posture;
}

function dessinerUnique(scene, delta) {
  // Dessine la compétence en cours et ce qu’elle laisse derrière elle, comme la traînée de la Saignée.
  if (scene.orage) dessinerOrage(scene);
  if (scene.ultime) competencesUniques[scene.ultime.arme].dessiner(scene, delta);
  else if (scene.traineeSaignee) dessinerSaignee(scene, delta);
}

function ouvrirGrosPlan(scene, nom, arme) {
  // Cache le texte des sorts (il grossirait avec le zoom), prépare les calques du gros plan
  // et affiche le nom de l’ultime en grand.
  scene.etatActives?.setVisible(false);
  // Du fond vers l’avant : fond sombre (9), aura (9.5), joueur et arme (10 à 13), effets devant lui (13.5), bandes (14).
  scene.fondUnique ||= scene.add.graphics().setScrollFactor(0).setDepth(9);
  scene.auraUnique ||= scene.add.graphics().setDepth(9.5);
  scene.airUnique ||= scene.add.graphics().setDepth(13.5);
  scene.bandesUnique ||= scene.add.graphics().setScrollFactor(0).setDepth(14);
  const titre = document.getElementById("nom-unique");
  titre.textContent = nom;
  titre.dataset.arme = arme;
  titre.hidden = false;
  document.getElementById("partie").classList.add("unique-en-cours");
  secouerLaser(scene, 180, 10);
}

function avancerGrosPlan(scene, ultime, delta) {
  // Fige le combat, zoome vite sur le joueur puis revient. Vrai tant que le gros plan dure.
  // Un ultime peut demander un gros plan plus long que les autres.
  scene.dureePauses += delta;
  const camera = scene.cameras.main;
  const duree = ultime.dureeGrosPlan || dureeGrosPlan;
  const entree = 1 - (1 - Math.min(1, ultime.age / 160)) ** 3;
  const sortie = Math.min(1, Math.max(0, (ultime.age - duree + 200) / 200));
  camera.setZoom(ultime.zoom + ((ultime.zoomPlan || zoomGrosPlan) - ultime.zoom) * entree * (1 - sortie * sortie * (3 - 2 * sortie)));
  if (ultime.age < duree) return true;
  camera.setZoom(ultime.zoom);
  document.getElementById("nom-unique").hidden = true;
  document.getElementById("partie").classList.remove("unique-en-cours");
  scene.etatActives?.setVisible(true);
  for (const calque of [scene.fondUnique, scene.bandesUnique, scene.airUnique, scene.auraUnique]) calque.clear();
  return false;
}

function forceGrosPlan(age, duree = dureeGrosPlan) {
  // Monte vite à 1 à l’ouverture, puis redescend à 0 pendant les 200 dernières millisecondes.
  return Math.min(1, age / 140) * (1 - Math.min(1, Math.max(0, (age - duree + 200) / 200)));
}

function dessinerBandesCinema(scene, force) {
  // Deux bandes noires de cinéma. Le zoom agrandit ce calque depuis le centre : on divise par le zoom
  // pour qu’elles gardent 12 % de la hauteur de l’écran.
  const { width: largeur, height: hauteur } = scene.scale;
  const bandes = scene.bandesUnique;
  bandes.clear();
  const zoom = scene.cameras.main.zoom;
  const marge = (1 - 1 / zoom) * hauteur / 2;
  const bande = hauteur * .12 * force;
  bandes.fillStyle(0x050208, 1);
  bandes.fillRect(-largeur, marge - 90 / zoom, 3 * largeur, (bande + 90) / zoom);
  bandes.fillRect(-largeur, hauteur - marge - bande / zoom, 3 * largeur, (bande + 90) / zoom);
}

function remplirFondUnique(scene, couleur, alpha) {
  // Couvre tout l’écran d’une couleur, sous le joueur du gros plan.
  const { width: largeur, height: hauteur } = scene.scale;
  if (alpha > 0) scene.fondUnique.fillStyle(couleur, alpha).fillRect(-largeur, -hauteur, 3 * largeur, 3 * hauteur);
}

function poserJoueurGrosPlan(scene, posture) {
  // Dessine le joueur et son arme au-dessus du fond sombre du gros plan.
  // Une lame levée passe derrière le corps (profondeur -1) : on décale tout de 11 pour qu’elle reste devant l’aura.
  dessinerCorps(scene, posture);
  tenirLame(scene, posture);
  for (const objet of [scene.corpsJoueur, scene.bras, scene.secondBras, scene.epee, scene.secondeHache]) {
    objet?.setDepth(objet.depth + 11);
  }
}

function dessinerSaignee(scene, delta) {
  // Dessine le gros plan, puis la traînée de sang et l’éclair de la coupe.
  const ultime = scene.ultime;
  if (ultime?.phase === "gros-plan") return dessinerGrosPlan(scene, ultime, delta);
  // Pendant la compétence, le combo est arrêté : les gouttes tombent quand même.
  if (ultime) animerSang(scene, delta);
  const trainee = scene.traineeSaignee;
  if (!trainee) return;
  trainee.age += delta;
  if (ultime?.phase === "ruee") {
    // Des silhouettes rouges restent derrière le joueur.
    const avant = scene.derniereSilhouette;
    laisserSilhouette(scene, postureSaignee(scene));
    if (scene.derniereSilhouette !== avant) scene.derniereSilhouette.setTint(0xff3040);
  }
  const reste = ultime ? 1 : 1 - trainee.age / dureeTraineeSaignee;
  if (reste <= 0) {
    scene.traineeSaignee = null;
    return;
  }
  dessinerTraineeSaignee(scene.trace, trainee.points, reste);
  if (ultime?.phase === "coupe" && ultime.tranche) {
    // Un trait blanc puis rouge marque tout le trajet au moment où les ennemis tombent.
    const t = (ultime.age - attenteCoupeSaignee) / 320;
    if (t < 1) dessinerEclairSaignee(scene.etincelles, ultime.depart, ultime.arrivee, t);
  }
}

function dessinerTraineeSaignee(g, points, reste) {
  // Le sang au sol couvre toute la zone tranchée, de part et d’autre du trajet :
  // une coulée épaisse au centre, deux sillons de haches, deux entailles plus loin, puis des gerbes
  // et des postillons jusqu’au bord. Frais, il brille. En séchant il fonce, puis se troue en s’effaçant.
  const etendue = demiLargeurSaignee;
  const alpha = Math.min(1, 2 * reste);
  const frais = reste > .7;
  const [bord, fond, milieu, vif, reflet] = frais
    ? [0x3a0610, 0x7a0c1c, 0xa8142a, 0xd01f33, 0xff7a6a]
    : [0x2a050c, 0x52070f, 0x7a0c1c, 0x9c1224, 0xb3162b];
  let s = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const distance = Math.hypot(b.x - a.x, b.y - a.y);
    if (!distance) continue;
    const ux = (b.x - a.x) / distance;
    const uy = (b.y - a.y) / distance;
    for (let d = 0; d < distance; d += 4, s += 4) {
      const n = s / 4;
      if (reste < .5 && hasard(n * 1.3) > 2 * reste) continue;
      // Le centre du trajet, au niveau des pieds. « ecart » se compte de côté, vers la gauche ou la droite.
      const x = a.x + ux * d;
      const y = a.y + 22 + uy * d;
      const poser = (ecart, avance, taille, couleur, opacite = 1) =>
        bloc(g, x - ecart * uy + avance * ux, y + ecart * ux + avance * uy, taille, couleur, opacite * alpha);
      // La coulée centrale s’épaissit en paquets puis s’amincit, selon un bruit lissé.
      const cran = Math.floor(n / 7);
      const melange = (n % 7) / 7;
      const bruit = hasard(cran) * (1 - melange) + hasard(cran + 1) * melange;
      const largeur = 2 * Math.round(8 + 14 * bruit * bruit + 2 * hasard(n));
      poser(0, 0, largeur + 6, bord, .9);
      poser(0, 0, largeur, fond);
      poser(-2, 0, largeur - 8, milieu);
      if (hasard(n * 9) < .3) poser(-2, 0, Math.max(2, largeur / 3), vif);
      if (frais && hasard(n * 3) < .3) poser(.3 * largeur, 0, 2, reflet);
      // Deux sillons de haches, puis deux entailles plus fines vers le bord de la zone, avec des trous.
      for (const cote of [-1, 1]) {
        if (hasard(n * 7 + cote) > .18) {
          const ecart = cote * (.38 * etendue + 4 * Math.sin(s / 23 + cote));
          const epais = hasard(n * 29 + cote) < .12;
          poser(ecart, 0, epais ? 10 : 8, bord, .85);
          poser(ecart, 0, epais ? 8 : 6, fond);
          poser(ecart - cote, 0, 2, vif);
        }
        if (hasard(n * 59 + cote) > .4) {
          const ecart = cote * (.72 * etendue + 6 * Math.sin(s / 41 + 2 * cote));
          poser(ecart, 0, 4, bord, .7);
          poser(ecart, 0, 2, milieu, .9);
        }
      }
      // Des postillons partout dans la zone, plus serrés près du centre.
      for (let k = 0; k < 2; k++) {
        if (hasard(n * 31 + k) > .55) continue;
        const ecart = (hasard(n * 37 + k) < .5 ? -1 : 1) * (largeur / 2 + (etendue - largeur / 2) * hasard(n * 41 + k) ** 1.6);
        poser(ecart, 6 * (hasard(n * 43 + k) - .5), hasard(n * 47 + k) < .2 ? 4 : 2, hasard(n * 53 + k) < .5 ? milieu : fond);
      }
      // Une gerbe part de côté et un peu en arrière, en gouttes de plus en plus petites, jusqu’au bord.
      if (hasard(n * 5) < .12) {
        const cote = hasard(n * 11) < .5 ? -1 : 1;
        const longueur = largeur / 2 + (etendue - largeur / 2) * (.3 + .7 * hasard(n * 13));
        for (let k = largeur / 2; k < longueur; k += 3) {
          const p = k / longueur;
          poser(cote * k, -.45 * k, p > .9 ? 6 : p > .5 ? 2 : 4, p > .9 ? fond : milieu);
        }
        poser(cote * (longueur + 6), -.45 * longueur + 4, 2, milieu);
        poser(cote * (longueur - 8), -.45 * longueur - 6, 2, fond);
      }
      // De loin en loin, une flaque à plusieurs lobes, sur la coulée ou sur un sillon.
      if (n % 20 === 0 && hasard(n * 17) > .3) {
        const ecart = [0, .38 * etendue, -.38 * etendue][Math.floor(3 * hasard(n * 61))];
        const taille = 2 * Math.round(8 + 6 * hasard(n * 19));
        poser(ecart, 0, taille + 6, bord, .9);
        poser(ecart, 0, taille + 2, fond);
        for (let k = 0; k < 5; k++) {
          const angle = k * 2 * Math.PI / 5 + hasard(n * 23 + k);
          poser(ecart + .7 * taille * Math.sin(angle), .7 * taille * Math.cos(angle), taille / 2 + 2, fond);
        }
        poser(ecart - 2, -2, taille / 2, milieu);
        if (frais) poser(ecart - taille / 4, -taille / 4, 2, reflet);
      }
    }
  }
}

function dessinerEclairSaignee(g, depart, arrivee, t) {
  // L’éclair de la coupe : un trait blanc dentelé bordé de rouge, avec des pointes qui partent sur les côtés.
  const longueur = Math.hypot(arrivee.x - depart.x, arrivee.y - depart.y);
  if (!longueur) return;
  const ux = (arrivee.x - depart.x) / longueur;
  const uy = (arrivee.y - depart.y) / longueur;
  const force = 1 - t;
  for (let s = 0; s < longueur; s += 4) {
    const n = s / 4;
    const decale = 3 * Math.sin(s / 11) + 3 * (hasard(n) - .5);
    const x = depart.x + ux * s - decale * uy;
    const y = depart.y + uy * s + decale * ux;
    // Le trait s’affine aux deux bouts.
    const epaisseur = 2 * Math.round(9 * force * (.4 + .6 * Math.sin(Math.PI * s / longueur)));
    if (epaisseur <= 0) continue;
    bloc(g, x, y, epaisseur + 6, 0x6e0a18, force);
    bloc(g, x, y, epaisseur + 2, 0xe0243a, force);
    if (t < .55) bloc(g, x, y, Math.max(2, epaisseur - 4), 0xfff1e4, 1 - t / .55);
    if (hasard(n * 7) < .06) {
      const cote = hasard(n * 3) < .5 ? -1 : 1;
      const pointe = (20 + 40 * hasard(n * 5)) * force;
      for (let k = 0; k < pointe; k += 3) {
        bloc(g, x - cote * k * uy + .4 * k * ux, y + cote * k * ux + .4 * k * uy, k < pointe / 2 ? 4 : 2, k < 6 && t < .4 ? 0xfff1e4 : 0xe0243a, force);
      }
    }
  }
}

function dessinerAuraSaignee(scene, ultime, force) {
  // Derrière le joueur : une lune de sang qui pulse, des rayons qui tournent et des flammes rouges qui montent.
  const aura = scene.auraUnique;
  aura.clear();
  const { x, y } = scene.joueur;
  const age = ultime.age;
  const pop = Math.min(1, age / 120);
  const rayon = (44 + 4 * Math.sin(age / 70)) * (pop < 1 ? 1.25 * pop : 1);
  aura.fillStyle(0x3a0610, .9 * force).fillCircle(x, y - 6, rayon + 10);
  aura.fillStyle(0x8c1022, .95 * force).fillCircle(x, y - 6, rayon);
  // Le canvas refuse un rayon négatif : le cœur n’apparaît qu’une fois la lune assez grande.
  if (rayon > 8) aura.fillStyle(0xc4182e, force).fillCircle(x, y - 6, rayon - 8);
  // Des rayons en blocs tournent lentement sur la lune et la dépassent.
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6 + age / 900;
    const longueur = rayon + 40 + 30 * hasard(i * 3);
    for (let d = rayon - 10; d < longueur; d += 4) {
      bloc(aura, x + d * Math.cos(angle), y - 6 + d * Math.sin(angle), i % 2 ? 2 : 4, i % 2 ? 0x6e0a18 : 0xe0243a, force * (1 - (d - rayon + 10) / (longueur - rayon + 10)));
    }
  }
  // Des flammes de sang montent autour du corps et ondulent.
  for (let i = 0; i < 18; i++) {
    const base = x + 56 * (i / 17 - .5);
    const hauteur = (30 + 40 * hasard(i * 5)) * (.75 + .25 * Math.sin(age / 60 + i * 1.7));
    for (let d = 0; d < hauteur; d += 4) {
      const p = d / hauteur;
      const couleur = p < .3 ? 0x6e0a18 : p < .7 ? 0xd01f33 : 0xff5a4c;
      bloc(aura, base + 5 * Math.sin(age / 80 + d / 9 + i), y + 30 - d, p > .8 ? 2 : 4, couleur, force * (1 - p * p));
    }
  }
  // Une mare de sang s’étale sous les pieds.
  const mare = 30 * Math.min(1, age / 300);
  for (let i = -mare; i <= mare; i += 4) {
    const epaisseur = 2 * Math.round(3 * Math.sqrt(1 - (i / (mare + 1)) ** 2) + hasard(i) * 2);
    bloc(aura, x + i, y + 30, 4, 0x3a0610, force);
    if (epaisseur > 2) bloc(aura, x + i, y + 30, epaisseur, 0x8c1022, force);
  }
}

function dessinerGrosPlan(scene, ultime, delta) {
  // Le joueur apparaît seul sur un fond rouge sombre, entre deux bandes noires. Ses haches dégoulinent de sang.
  const joueur = scene.joueur;
  poserJoueurGrosPlan(scene, postureSaignee(scene));
  const age = ultime.age;
  const force = forceGrosPlan(age);
  scene.fondUnique.clear();
  remplirFondUnique(scene, 0x12020a, .88 * force);
  // Un éclair blanc à l’ouverture, un éclair rouge juste avant la ruée.
  remplirFondUnique(scene, 0xfff1e4, .8 * Math.max(0, 1 - age / 90));
  remplirFondUnique(scene, 0xe0243a, .45 * Math.max(0, 1 - Math.abs(age - dureeGrosPlan + 170) / 70));
  dessinerAuraSaignee(scene, ultime, force);

  // Des traits de vitesse filent vers le joueur depuis les bords.
  const air = scene.airUnique;
  air.clear();
  for (let i = 0; i < 34; i++) {
    const angle = i * 2 * Math.PI / 34 + .3 * hasard(i);
    const phase = (ultime.age / 260 + hasard(i * 3)) % 1;
    const loin = 260 - 170 * phase;
    const longueur = 26 + 40 * hasard(i * 5);
    const couleur = i % 3 ? 0x6e0a18 : 0xe0243a;
    for (let d = 0; d < longueur; d += 4) {
      const r = loin + d;
      bloc(air, joueur.x + r * Math.cos(angle), joueur.y + r * Math.sin(angle), 2, couleur, force * (1 - d / longueur));
    }
  }
  // Des braises de sang montent autour du joueur.
  for (let i = 0; i < 26; i++) {
    const vie = (age / (500 + 300 * hasard(i * 9)) + hasard(i * 13)) % 1;
    const x = joueur.x + 70 * (hasard(i * 17) - .5) + 6 * Math.sin(age / 90 + i);
    const y = joueur.y + 30 - 90 * vie;
    bloc(air, x, y, vie < .3 ? 4 : 2, vie < .5 ? 0xff5a4c : 0xb3162b, force * (1 - vie));
  }
  // Une onde de choc à l’ouverture.
  if (age < 320) {
    const t = age / 320;
    const rayon = 20 + 150 * (1 - (1 - t) ** 2);
    for (let i = 0; i < 48; i++) {
      const angle = i * Math.PI / 24;
      bloc(air, joueur.x + rayon * Math.cos(angle), joueur.y + 4 + .55 * rayon * Math.sin(angle), t < .4 ? 4 : 2, t < .3 ? 0xfff1e4 : 0xe0243a, 1 - t);
    }
  }
  // Le regard s’allume juste avant la ruée : un trait de lumière rouge passe sur les yeux.
  const regard = (age - 620) / 260;
  if (regard > 0 && regard < 1) {
    const corps = scene.corpsJoueur;
    const oeil = { x: corps.x + 4 * Math.cos(ultime.direction), y: corps.y - .3 * corps.displayHeight };
    const eclat = Math.sin(Math.PI * regard);
    for (let d = -30 * eclat; d <= 30 * eclat; d += 2) {
      bloc(air, oeil.x + d, oeil.y, Math.abs(d) < 4 ? 4 : 2, Math.abs(d) < 8 ? 0xfff1e4 : 0xff3040, eclat * (1 - Math.abs(d) / 32));
    }
    for (let d = -10 * eclat; d <= 10 * eclat; d += 2) bloc(air, oeil.x, oeil.y + d, 2, 0xff7a6a, eclat * (1 - Math.abs(d) / 12));
  }
  // Le sang coule de la tête de chaque hache puis tombe en gouttes jusqu’au sol.
  const sol = joueur.y + 30;
  const longueurHache = longueurLame(scene);
  for (const hache of [scene.epee, scene.secondeHache]) {
    if (!hache) continue;
    const tete = {
      x: hache.x + .8 * longueurHache * Math.cos(hache.rotation),
      y: hache.y + .8 * longueurHache * Math.sin(hache.rotation),
    };
    for (let k = 0; k < 3; k++) {
      const coulee = Math.min(14, age / 50 + 4 * k) % 14;
      for (let d = 0; d < coulee; d += 2) bloc(air, tete.x + (k - 1) * 4, tete.y + d, 2, d > coulee - 3 ? 0xff5a4c : 0xb3162b, force);
    }
    if (age % 90 < delta) ultime.gouttes.push({ x: tete.x + 4 * (hasard(ultime.age) - .5), y: tete.y + 10, vy: 20 });
  }
  for (let i = ultime.gouttes.length - 1; i >= 0; i--) {
    const goutte = ultime.gouttes[i];
    goutte.vy += 900 * delta / 1000;
    goutte.y += goutte.vy * delta / 1000;
    if (goutte.y >= sol) {
      ultime.gouttes.splice(i, 1);
      projeterGoutte(scene, goutte.x, sol, Math.PI * hasard(goutte.x), 20, 10);
      continue;
    }
    bloc(air, goutte.x, goutte.y, 2, 0xd01f33, force);
  }
  // Les flaques sous les haches restent visibles sur le fond.
  for (const flaque of scene.flaquesSang || []) {
    if (Math.abs(flaque.y - sol) < 6) bloc(air, flaque.x, flaque.y, flaque.taille + 2, 0x8c1022, force);
  }

  dessinerBandesCinema(scene, force);
  scene.trace.clear();
  animerSang(scene, delta);
}
