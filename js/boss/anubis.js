// Anubis, boss majeur du désert. Ce fichier contient son entrée, sa première phase et ce qui sert à tout le combat.
// La suite est dans anubis-sphinx.js (fausse mort et Sphinx) puis anubis-jugement.js (course, jugement et exécution).
// boss.etat choisit dans ANUBIS_ETAPES la fonction appelée à chaque image. Les durées sont en millisecondes.
const ANUBIS_PV = 2400;
const ANUBIS_ECHELLE = 2;
const ANUBIS_PIEDS = 110; // Distance entre le centre du corps et les pieds.
const ANUBIS_ENVOL = 130; // Hauteur à laquelle il apparaît dans le soleil.
const ANUBIS_DEGATS = { baton: 14, vague: 12, rayon: 14, ankh: 16, piques: 8, jugement: 10 }; // Réglés pour un joueur de niveau 1.
// La musique part quand le nom se fige sur la carte de titre, 900 ms après son début (ANUBIS_CARTE.forme - 250).
const ANUBIS_AUBE = { soleil: 500, zenith: 3000, revele: 4400, ankhs: [5000, 5320, 5640], carte: 6050, musique: 6950, descente: 8850, pose: 10750, fin: 11550 };
const ANUBIS_ANNONCE_VAGUE = 850; // Le sable frémit au bord de l’écran pendant cette durée avant chaque vague.
const ANUBIS_CYCLE = ["baton", "laterales", "rayons", "baton", "frontales", "rayons", "laterales", "baton", "frontales"];
// Une salve de vagues continue pendant qu’Anubis enchaîne ses autres attaques. Le premier nombre vaut hors furie, le second en furie.
// En furie, les vagues restent aussi espacées qu’au début et n’accélèrent qu’un peu.
const ANUBIS_SALVES = {
  laterales: { nombre: [4, 6], intervalle: [1050, 1050], vitesse: [310, 330], trou: [215, 190] },
  frontales: { nombre: [4, 5], intervalle: [1200, 1200], vitesse: [290, 310], trou: [215, 190] },
};
// Chaque geste : planche, première image, nombre d’images, durée totale et lecture en boucle.
const ANUBIS_POSES = {
  levite: ["anubis-corps", 0, 16, 1500, true], garde: ["anubis-corps", 16, 16, 1500, true],
  glisse: ["anubis-corps", 32, 16, 1100, true], balaie: ["anubis-corps", 48, 16, 800],
  revers: ["anubis-corps", 64, 16, 800], abat: ["anubis-corps", 80, 16, 1000],
  invoque: ["anubis-corps", 96, 10, 760], invoqueTenu: ["anubis-corps", 106, 6, 600, true],
  atterrit: ["anubis-corps", 112, 8, 640],
  agonie: ["anubis-chute", 0, 24, 2700], reveil: ["anubis-chute", 24, 16, 1300],
  bond: ["anubis-chute", 40, 8, 620], cielTenu: ["anubis-chute", 48, 8, 800, true],
  rage: ["anubis-rage", 0, 16, 900, true], lance: ["anubis-rage", 16, 16, 900],
  arme: ["anubis-rage", 32, 8, 480], armeTenue: ["anubis-rage", 40, 8, 640, true],
  elanCri: ["anubis-ruee", 0, 8, 520], cri: ["anubis-ruee", 8, 8, 560, true],
  armePoing: ["anubis-charge", 0, 8, 420], poing: ["anubis-charge", 8, 8, 360, true], marteau: ["anubis-charge", 16, 8, 800],
  epuise: ["anubis-epuise", 0, 16, 1700, true], souffleSable: ["anubis-epuise", 16, 8, 620],
  recul: ["anubis-epuise", 24, 16, 1050], releve: ["anubis-epuise", 40, 8, 620], debout: ["anubis-epuise", 48, 8, 900],
  sansBaton: ["anubis-epuise", 56, 8, 560], sansBras: ["anubis-epuise", 64, 8, 480],
  uneJambe: ["anubis-epuise", 72, 8, 420], sansJambes: ["anubis-epuise", 80, 8, 520],
  supplie: ["anubis-epuise", 88, 8, 800, true], sansTete: ["anubis-epuise", 96, 8, 700, true],
};
// La planche de rage a une case réduite. La ligne des pieds y reste proportionnelle.
const ANUBIS_CASE = { largeur: 280, hauteur: 236 };
const ANUBIS_LIGNE_PIEDS = 206 / 236;

const ANUBIS_ATTAQUES = {
  baton: avancerBatonAnubis, laterales: avancerVaguesLaterales,
  frontales: avancerVaguesFrontales, rayons: avancerSoleilAnubis,
};

// Les fonctions des deux autres fichiers n’existent pas encore quand celui-ci est lu.
const ANUBIS_ETAPES = {
  arrivee: avancerArriveeAnubis, combat: avancerCombatAnubis,
  fausseMort: (...tout) => avancerFausseMort(...tout), venueSphinx: (...tout) => avancerVenueSphinx(...tout),
  poursuite: (...tout) => avancerPoursuiteSphinx(...tout), effondrement: (...tout) => avancerEffondrement(...tout),
  saisie: (...tout) => avancerSaisie(...tout), exil: (...tout) => avancerExil(...tout),
  jugement: (...tout) => avancerDuelAnubis(...tout), expulsion: (...tout) => avancerExpulsion(...tout),
  execution: (...tout) => avancerExecution(...tout),
};

function demarrerAnubis(scene) {
  // Plonge le désert dans la nuit et prépare Anubis, encore invisible au-dessus du joueur.
  // Une forte secousse découvre le fond au bord de l’écran : il prend la couleur du sable.
  scene.cameras.main.setBackgroundColor("#d99a50");
  const boss = scene.add.rectangle(scene.joueur.x, scene.joueur.y - 210, 96, 200).setVisible(false);
  initialiserBoss(scene, boss, "Anubis", vieBoss(scene, ANUBIS_PV));
  boss.aube = ANUBIS_CINEMATIQUE ? ANUBIS_AUBE_CINE : ANUBIS_AUBE;
  boss.messageVictoire = "ANUBIS VAINCU !";
  boss.avancer = avancerAnubis;
  Object.assign(boss, {
    anubis: true, solide: false, age: 0, etatTemps: 0, cinematique: false,
    attente: 500, rang: 0, elan: 0,
    hauteurSaut: ANUBIS_ENVOL, sens: 1, rotation: 0, echelle: ANUBIS_ECHELLE, jitterX: 0, jitterY: 0, gel: 0,
    impactTemps: 0, prochainRicochet: 0, dernierTrou: 0,
    vagues: [], rayons: [], ankhsGeants: [], grains: [], eclats: [], ondes: [], tranches: [],
    voileCouleur: ANUBIS_NUIT, voileOpacite: 0, eclair: 0, eclairCouleur: ANUBIS_BLANC, bandes: 0, traits: 0, vitre: null,
    masqueCouleur: "#140a22", masqueOpacite: 1, centre: { x: scene.joueur.x, y: scene.joueur.y }, cadre: null,
    ankhsMode: "tete", ankhsRestants: 3, marionnette: null,
  });
  boss.ombre = scene.add.graphics().setDepth(-0.2);
  boss.dessin = scene.add.graphics().setDepth(0.7);
  boss.calqueGrains = scene.add.graphics().setDepth(4);
  boss.bras = scene.add.graphics().setDepth(5);
  boss.calqueLames = scene.add.graphics().setDepth(6);
  boss.voile = scene.add.graphics().setScrollFactor(0).setDepth(0.6);
  boss.ecran = scene.add.graphics().setScrollFactor(0).setDepth(19);
  boss.soleil = scene.add.image(boss.x, boss.y, "anubis-soleil", 0).setDepth(1.1).setVisible(false);
  boss.sprite = scene.add.image(boss.x, boss.y, "anubis-corps", 0).setDepth(1.5).setVisible(false);
  boss.masque = creerMasqueAnubis(scene);
  boss.ankhs = [0, 1, 2].map((rang) => ({
    rang, allume: 0, eteint: true,
    image: scene.add.image(boss.x, boss.y, "anubis-ankh", 0).setScale(2).setDepth(1.7).setVisible(false),
  }));
  creerHudBoss(scene, boss);
}

function creerMasqueAnubis(scene) {
  // Prépare une petite toile qui recopie l’image courante d’Anubis dans une seule couleur.
  // Le rendu Canvas ignore les teintes de Phaser. Cette copie sert aux silhouettes et aux éclairs des coups.
  if (!scene.textures.exists("anubis-masque")) {
    scene.textures.createCanvas("anubis-masque", ANUBIS_CASE.largeur, ANUBIS_CASE.hauteur);
  }
  return scene.add.image(0, 0, "anubis-masque").setDepth(1.55).setVisible(false);
}

function dessinerMasqueAnubis(scene, boss) {
  // Recolore l’image actuelle et la pose exactement sur le corps.
  const masque = boss.masque;
  const sprite = boss.sprite;
  const coup = Math.min(0.85, boss.frappeTemps / 80);
  const opacite = Math.max(boss.masqueOpacite, coup);
  masque.setVisible(opacite > 0.01 && sprite.visible);
  if (!masque.visible) return;
  const pinceau = scene.textures.get("anubis-masque").getContext();
  const cadre = sprite.frame;
  const x = Math.round((ANUBIS_CASE.largeur - cadre.cutWidth) / 2);
  const y = Math.round((ANUBIS_CASE.hauteur - cadre.cutHeight) * ANUBIS_LIGNE_PIEDS);
  pinceau.globalCompositeOperation = "source-over";
  pinceau.clearRect(0, 0, ANUBIS_CASE.largeur, ANUBIS_CASE.hauteur);
  pinceau.drawImage(cadre.source.image, cadre.cutX, cadre.cutY, cadre.cutWidth, cadre.cutHeight, x, y, cadre.cutWidth, cadre.cutHeight);
  // Ne garde que les pixels déjà peints, puis les couvre d’une seule couleur.
  pinceau.globalCompositeOperation = "source-in";
  pinceau.fillStyle = boss.masqueOpacite > 0.01 ? boss.masqueCouleur : "#fffbe6";
  pinceau.fillRect(0, 0, ANUBIS_CASE.largeur, ANUBIS_CASE.hauteur);
  pinceau.globalCompositeOperation = "source-over";
  masque.setAlpha(opacite * sprite.alpha).setPosition(sprite.x, sprite.y).setRotation(sprite.rotation).setFlipX(sprite.flipX);
  masque.setOrigin(sprite.originX, sprite.originY).setScale(sprite.scaleX, sprite.scaleY);
}

function poserAnubis(boss, geste, temps) {
  // Choisit l’image d’un geste selon le temps écoulé depuis son début.
  const [planche, debut, nombre, duree, boucle] = ANUBIS_POSES[geste];
  const avance = Math.floor(Math.max(0, temps) / duree * nombre);
  boss.sprite.setTexture(planche, debut + (boucle ? avance % nombre : Math.min(nombre - 1, avance)));
}

function frapperEnTroisTemps(temps, annonce, frappe, retour) {
  // Retient l’élan, accélère la frappe puis laisse le corps revenir. Le geste complet tient sur 800.
  if (temps < annonce) return 300 * Math.pow(temps / annonce, 0.7);
  if (temps < annonce + frappe) return 300 + 150 * (temps - annonce) / frappe;
  return 450 + 350 * Math.min(1, (temps - annonce - frappe) / retour);
}

function changerEtatAnubis(scene, boss, etat, cinematique) {
  // Ouvre une nouvelle étape. Pendant une cinématique, le joueur ne peut ni bouger ni être blessé.
  boss.etat = etat;
  boss.etatTemps = 0;
  // Le retour dans le temps du joueur ne doit pas annuler une scène déjà jouée.
  if (scene.historique) scene.historique.length = 0;
  boss.attaque = null;
  boss.salve = null;
  boss.cinematique = cinematique;
  const index = scene.ennemis.indexOf(boss);
  const attaquable = etat === "combat" || etat === "jugement";
  if (attaquable && index === -1) scene.ennemis.push(boss);
  if (!attaquable && index !== -1) {
    scene.grilleHorde?.oublier(boss);
    scene.ennemis.splice(index, 1);
  }
}

function blesserParAnubis(scene, boss, degats, sourceX, sourceY, temps) {
  // Blesse le joueur s’il n’est pas protégé. Renvoie vrai quand le coup compte.
  const joueur = scene.joueur;
  if (boss.cinematique || temps < joueur.prochainDegat) return false;
  infligerDegatsJoueur(joueur, degatsBoss(scene, degats), sourceX, sourceY, temps, scene);
  return true;
}

function blesserAnubis(scene, boss, degats) {
  // Répartit les coups du joueur selon la phase. Aucun ne le tue directement : sa mort a ses propres scènes.
  if (boss.etat === "jugement") frapperAnubisEpuise(scene, boss);
  if (boss.etat !== "combat") return;
  boss.pv = Math.max(0, boss.pv - degats);
  if (scene.nombresDegats) afficherDegats(scene, boss, degats);
  encaisserCoupBoss(scene, boss, degats);
  semerGrains(boss, boss.x + (Math.random() - 0.5) * 60, boss.y - 20 + (Math.random() - 0.5) * 90, 4, { couleurs: ANUBIS_BRAISES, force: 190, duree: 380 });
  if (boss.pv === 0) commencerFausseMort(scene, boss);
}

function placerAnubis(scene, boss) {
  // Pose le corps et son ombre. Pendant une pirouette, le pivot passe des pieds au centre.
  const sprite = boss.sprite;
  let x = boss.x + boss.jitterX;
  let y = boss.y + ANUBIS_PIEDS - boss.hauteurSaut + boss.jitterY;
  if (boss.impactTemps > 0) {
    const recul = Math.sin(boss.impactTemps / BOSS_REACTION_DUREE * Math.PI);
    x += boss.impactX * 8 * recul;
    y += boss.impactY * 4 * recul;
  }
  if (boss.rotation) {
    sprite.setOrigin(0.5, 0.5);
    y -= (ANUBIS_LIGNE_PIEDS - 0.5) * sprite.frame.cutHeight * boss.echelle;
  } else {
    sprite.setOrigin(0.5, ANUBIS_LIGNE_PIEDS);
  }
  sprite.setPosition(Math.round(x), Math.round(y)).setScale(boss.echelle).setRotation(boss.rotation).setFlipX(boss.sens < 0);
  if (sprite.visible && !boss.sansOmbre) {
    const taille = Math.max(0.35, 1 - boss.hauteurSaut / 520);
    boss.ombre.fillStyle(0x1c0c26, 0.34 * taille * sprite.alpha);
    boss.ombre.fillEllipse(boss.x, boss.y + ANUBIS_PIEDS, 85 * taille * boss.echelle, 20 * taille * boss.echelle);
  }
  dessinerMasqueAnubis(scene, boss);
}

function placerAnkhs(boss, delta) {
  // Fait flotter les trois ankhs : en arc au-dessus de lui, plus bas quand il tombe, ou en orbite sur le Sphinx.
  const pieds = boss.y + ANUBIS_PIEDS - boss.hauteurSaut;
  const suivi = 1 - Math.exp(-delta / 90);
  for (const ankh of boss.ankhs) {
    if (!ankh.image.visible) continue;
    const cote = ankh.rang - 1;
    let x = boss.x + cote * 66;
    let y = pieds - (boss.ankhsMode === "bas" ? 310 : 356) - (cote ? 0 : 30);
    if (boss.ankhsMode === "orbite") {
      const angle = boss.age / 900 + ankh.rang * 2 * Math.PI / 3;
      x = boss.x + Math.cos(angle) * 142;
      y = pieds - 96 + Math.sin(angle) * 34;
      ajusterProfondeur(ankh.image, Math.sin(angle) > 0 ? 2.5 : 2.2);
    } else if (boss.ankhsMode === "large") {
      // Ils s’écartent quand son bâton se tend vers le ciel.
      x = cote ? boss.x + cote * 170 : boss.x - boss.sens * 90;
      y = pieds - (cote ? 270 : 385);
    }
    y += Math.sin(boss.age / 420 + ankh.rang * 2.1) * 7;
    if (!ankh.pose) {
      ankh.pose = true;
      ankh.image.setPosition(x, y);
    }
    ankh.image.x += (x - ankh.image.x) * suivi;
    ankh.image.y += (y - ankh.image.y) * suivi;
    ankh.allume += ((ankh.eteint ? 0 : 1) - ankh.allume) * (1 - Math.exp(-delta / 140));
    ankh.image.setFrame(ankh.eteint ? 0 : Math.floor(boss.age / 95 + ankh.rang * 3) % 8);
    ankh.image.setAlpha(0.35 + 0.65 * ankh.allume);
    if (ankh.allume > 0.05) {
      const battement = 1 + 0.12 * Math.sin(boss.age / 210 + ankh.rang * 2);
      boss.dessin.fillStyle(0xffb63d, 0.15 * ankh.allume);
      boss.dessin.fillCircle(ankh.image.x, ankh.image.y, 50 * battement);
      boss.dessin.fillStyle(0xffe9a8, 0.2 * ankh.allume);
      boss.dessin.fillCircle(ankh.image.x, ankh.image.y, 31 * battement);
    }
  }
}

function allumerAnkh(scene, boss, rang) {
  // Enflamme un ankh avec une croix de lumière et une pluie de braises.
  const ankh = boss.ankhs[rang];
  ankh.image.setVisible(true);
  ankh.eteint = false;
  ankh.pose = false;
  placerAnkhs(boss, 0);
  for (const angle of [0, Math.PI / 2]) trancher(boss, ankh.image.x, ankh.image.y, angle, 130, 340, 9);
  semerGrains(boss, ankh.image.x, ankh.image.y, 16, { couleurs: ANUBIS_BRAISES, force: 210, duree: 520 });
  scene.sonCombat?.("anubisAnkh");
}

function briserAnkh(scene, boss) {
  // Fait voler en éclats un ankh au-dessus de lui et sur sa barre. Il perd ainsi une vie.
  boss.ankhsRestants--;
  const ankh = boss.ankhs[boss.ankhsRestants];
  const { x, y } = ankh.image;
  ankh.image.setVisible(false);
  lancerEclat(scene, boss, "anubis-ankh", x, y, {
    frame: 8, echelle: 3, vz: 40, tour: 0, duree: 640, rebonds: 0, profondeur: 5,
    suivi: (eclat) => eclat.objet.setFrame(8 + Math.min(7, Math.floor(eclat.age / 78))),
  });
  semerGrains(boss, x, y, 46, { couleurs: ANUBIS_BRAISES, force: 420, duree: 900, taille: 8 });
  ondeAnubis(boss, x, y, 170, 420, 0xffffff, 1);
  boss.hudAnkhs[boss.ankhsRestants].briseA = boss.age;
  scene.sonCombat?.("anubisBrise");
}

function cadrerAnubis(scene, boss, delta) {
  // Amène la caméra sur boss.cadre pendant les scènes. En combat, elle suit le joueur en penchant vers le boss.
  const camera = scene.cameras.main;
  const joueur = scene.joueur;
  const centre = boss.centre;
  let cible = boss.cadre;
  if (!cible) {
    const { width, height } = scene.scale;
    const limite = (valeur, maximum) => Math.max(-maximum, Math.min(maximum, valeur));
    cible = {
      x: joueur.x + limite((boss.x - joueur.x) * 0.3, width * 0.1),
      // Décalée vers le haut, elle garde les trois ankhs sous la barre de vie.
      y: joueur.y + limite((boss.y - joueur.y) * 0.5 - 60, height * 0.17), lenteur: 90,
    };
  }
  const suivi = cible.lenteur === 0 ? 1 : 1 - Math.exp(-delta / (cible.lenteur ?? 220));
  centre.x += (cible.x - centre.x) * suivi;
  centre.y += (cible.y - centre.y) * suivi;
  camera.setFollowOffset(joueur.x - centre.x, joueur.y - centre.y);
  const zoom = cible.zoom || 1;
  if (Math.abs(camera.zoom - zoom) > 0.002) camera.setZoom(camera.zoom + (zoom - camera.zoom) * (1 - Math.exp(-delta / 130)));
  else if (camera.zoom !== zoom) camera.setZoom(zoom);
  compenserRecul(scene, boss);
}

function compenserRecul(scene, boss) {
  // Quand la caméra recule, étend le sol et garde la barre du boss à sa place et à sa taille.
  const { width, height } = scene.scale;
  const zoom = Math.min(1, scene.cameras.main.zoom);
  const vue = [zoom, width, height].join();
  if (vue === (boss.vueCompensee || [1, width, height].join())) return;
  boss.vueCompensee = vue;
  adapterEcran.call(scene);
  scene.prairie.setSize(Math.ceil(width / zoom), Math.ceil(height / zoom)).setPosition((width - width / zoom) / 2, (height - height / zoom) / 2);
  positionnerPrairie(scene);
  // La barre du boss peut déjà avoir disparu pendant le retour de la caméra.
  const { hud } = boss;
  hud?.setPosition(width / 2 + (hud.x - width / 2) / zoom, height / 2 + (hud.y - height / 2) / zoom).setScale(hud.scaleX / zoom);
}

function tenirMarionnette() {
  // Après le dessin normal du joueur, penche son corps et range ses armes pendant qu’Anubis le malmène.
  const corps = this.corpsJoueur;
  const pose = this.estMort ? null : this.boss?.marionnette;
  const armes = [this.epee, this.bras, this.secondBras, this.lameJumelle, this.secondeHache, this.effetsLaser?.image, ...(this.lamesLaser || []), ...this.entailles, ...this.armesActives.map((arme) => arme.image)];
  if (!pose) {
    if (!this.marionnetteTenue) return;
    corps.setRotation(0);
    ajusterProfondeur(corps, this.marionnetteTenue.profondeur);
    // Mort ou à terre, il n’a plus rien en main.
    for (const [arme, visible] of this.marionnetteTenue.armes) if (arme.active) arme.setVisible(visible && !this.estMort && !this.joueur.aTerre);
    this.marionnetteTenue = null;
    return;
  }
  if (!this.marionnetteTenue) {
    this.marionnetteTenue = { profondeur: corps.depth, armes: armes.filter(Boolean).map((arme) => [arme, arme.visible]) };
  }
  for (const arme of armes) arme?.setVisible(false);
  dessinerMalmene(this, pose);
  corps.setRotation(pose.rotation || 0).setPosition(this.joueur.x, this.joueur.y - (pose.hauteur || 0));
  ajusterProfondeur(corps, pose.profondeur ?? 1.6);
}

function brancherMarionnette(scene, boss) {
  // Se place derrière terminerImage, que la scène n’installe qu’après avoir créé le boss.
  boss.branche = true;
  scene.marionnetteTenue = null;
  scene.events.on("postupdate", tenirMarionnette, scene);
  scene.events.once("shutdown", () => {
    // La scène sert aussi à la partie suivante : ce rappel ne doit pas s’accumuler.
    scene.events.off("postupdate", tenirMarionnette, scene);
    scene.indicateurVague.style.visibility = "";
    document.getElementById("partie").classList.remove("cinematique");
    retirerCarteAnubis(boss);
    retirerCineAnubis(boss);
  });
}

function dessinerHudAnubis(boss) {
  // À partir du Sphinx, trois ankhs remplacent la barre rouge. Un filet d’or mesure le temps à tenir.
  const largeur = boss.hudLargeur;
  const bas = boss.hudTemps > 0 ? 60 : 50;
  const fond = boss.hudFond;
  fond.clear();
  fond.fillStyle(0x140a22, 0.92).fillRect(-largeur / 2 - 14, -36, largeur + 28, bas + 36);
  fond.lineStyle(2, 0xc98f4a, 1).strokeRect(-largeur / 2 - 14, -36, largeur + 28, bas + 36);
  fond.fillStyle(0xffd27a, 1);
  for (const x of [-largeur / 2 - 9, largeur / 2 + 9]) {
    for (const y of [-31, bas - 5]) fond.fillRect(x - 2, y - 2, 4, 4);
  }
  // Le calque de la barre est décalé de 11 pixels par rapport au panneau.
  const barre = boss.hudBarre;
  barre.clear();
  if (boss.hudTemps > 0) {
    const plein = largeur * boss.hudTemps;
    barre.fillStyle(0x2c1a3a, 1).fillRect(-largeur / 2, 39, largeur, 5);
    barre.fillStyle(0xffce5c, 1).fillRect(-largeur / 2, 39, plein, 5);
    barre.fillStyle(0xfffbe6, 1).fillRect(-largeur / 2 + plein - 3, 37, 6, 9);
  }
  for (const icone of boss.hudAnkhs) {
    if (icone.briseA !== undefined) {
      const image = Math.floor((boss.age - icone.briseA) / 80);
      if (image > 7) icone.image.setFrame(0).setScale(1.35).setAlpha(0.14);
      else icone.image.setFrame(8 + image).setScale(1.8);
    } else {
      const battement = 1 + 0.05 * Math.sin(boss.age / 260 + icone.image.x);
      barre.fillStyle(0xffb63d, 0.18).fillCircle(icone.image.x, icone.image.y - 11, 26 * battement);
      icone.image.setScale(1.35 * battement);
    }
  }
}

function passerHudAuxAnkhs(scene, boss) {
  // Remplace la barre de vie par trois ankhs : les trois coups qui l’achèveront.
  boss.hudAnkhs = [-1, 0, 1].map((cote) => {
    const image = scene.add.image(cote * 74, 18, "anubis-ankh", 0).setScale(1.35);
    boss.hud.add(image);
    return { image };
  });
  boss.hudTemps = 1;
  boss.hudNom.setY(-20);
  boss.hud.setVisible(true).setAlpha(0);
  scene.tweens.add({ targets: boss.hud, alpha: 1, duration: 500 });
  boss.vueCompensee = null;
  adapterHudBoss(scene);
}

function avancerArriveeAnubis(scene, boss, delta) {
  // Le soleil descend du ciel, illumine le désert, puis dévoile Anubis en son centre.
  // Avec la cinématique, la même scène se joue aussi vue de dos, par-dessus le jeu, jusqu’à la carte de titre.
  const aube = boss.aube;
  if (aube.cinematique && scene.chuteTemporelle) {
    // La scène attend que le joueur ait atterri.
    boss.etatTemps = 0;
    return;
  }
  const t = boss.etatTemps;
  if (aube.cinematique) avancerCineAnubis(scene, boss, t, delta);
  if (passeInstant(t, delta, aube.soleil - 440)) scene.sonCombat?.("anubisAube");
  avancerCarteAnubis(scene, boss, t - aube.carte, delta);
  const centreY = boss.y + ANUBIS_PIEDS - ANUBIS_ENVOL - 165;
  const descente = adoucir(part(t, aube.descente, aube.pose));
  boss.cadre = { x: boss.x, y: boss.y - 120 + 110 * descente, lenteur: 380 };
  const soleil = boss.soleil;
  const chute = adoucir(part(t, aube.soleil, aube.zenith));
  const jour = part(t, aube.zenith - 900, aube.zenith);
  const retrait = adoucir(part(t, aube.descente - 200, aube.descente + 900));
  // La nuit recule à mesure que le soleil approche, puis une brume d’or recouvre le désert.
  boss.voileCouleur = t < aube.zenith ? ANUBIS_NUIT : 0xffb347;
  boss.voileOpacite = t < aube.zenith ? 0.84 * part(t, 0, 450) * (1 - 0.75 * jour) : 0.26 * (1 - part(t, aube.zenith, aube.pose));
  soleil.setVisible(t > aube.soleil && retrait < 1);
  const gonfle = Math.sin(Math.PI * part(t, aube.zenith - 500, aube.zenith + 600));
  soleil.setPosition(boss.x, centreY - (1 - chute) * scene.scale.height * 0.95);
  soleil.setScale((1.1 + 1.3 * chute + 0.35 * gonfle) * (1 - 0.35 * retrait)).setAlpha(1 - retrait);
  soleil.setFrame(Math.floor(t / 110) % 4);
  dessinerLumiereAube(boss, soleil, t, chute, retrait);
  if (passeInstant(t, delta, aube.zenith)) {
    // Le plein jour éclate : une silhouette noire est apparue dans le disque.
    // La lumière cache tout l’écran, donc le désert peut changer sans que cela se voie. Il reste éclairé ensuite.
    eclairerDesert(scene, true);
    boss.eclair = 1;
    boss.sprite.setVisible(true);
    scene.cameras.main.shake(420, 0.008);
    ondeAnubis(boss, boss.x, centreY + 160, 720, 1000, ANUBIS_BLANC);
    scene.sonCombat?.("anubisRayon");
  }
  if (!boss.sprite.visible) return;
  boss.masqueOpacite = 1 - adoucir(part(t, aube.revele - 100, aube.revele + 700));
  boss.sens = scene.joueur.x < boss.x - 4 ? -1 : 1;
  for (let i = 0; i < 3; i++) if (passeInstant(t, delta, aube.ankhs[i])) allumerAnkh(scene, boss, i);
  if (passeInstant(t, delta, aube.revele - 450)) {
    // Son regard s’allume avant que ses couleurs ne reviennent.
    const oeilY = boss.y + ANUBIS_PIEDS - boss.hauteurSaut - 266;
    trancher(boss, boss.x + boss.sens * 32, oeilY, 0, 230, 650, 9);
    semerGrains(boss, boss.x + boss.sens * 32, oeilY, 10, { couleurs: ANUBIS_BRAISES, force: 120, duree: 600, etendue: 4 });
    scene.sonCombat?.("anubisGrogne");
  }
  if (t < aube.pose) {
    const flottement = Math.sin(t / 380) * 5 * (1 - descente);
    boss.hauteurSaut = ANUBIS_ENVOL * (1 - descente) + flottement;
    poserAnubis(boss, "levite", t);
    if (t > aube.revele && Math.random() < delta / 24) {
      semerGrains(boss, boss.x, boss.y + ANUBIS_PIEDS - boss.hauteurSaut + 8, 1, { couleurs: ANUBIS_BRAISES, force: 70, angle: Math.PI / 2, ouverture: 1, etendue: 34, duree: 800 });
    }
    return;
  }
  boss.hauteurSaut = 0;
  if (t < aube.pose + 640) poserAnubis(boss, "atterrit", t - aube.pose);
  else poserAnubis(boss, "garde", boss.age);
  if (passeInstant(t, delta, aube.pose)) {
    const pieds = boss.y + ANUBIS_PIEDS;
    scene.cameras.main.shake(380, 0.014);
    boss.eclair = 0.35;
    ondeAnubis(boss, boss.x, pieds, 480, 750);
    ondeAnubis(boss, boss.x, pieds, 270, 520, 0xd99a50);
    for (const cote of [0, Math.PI]) semerGrains(boss, boss.x, pieds, 46, { force: 520, angle: cote, ouverture: 0.8, duree: 950, taille: 9 });
    scene.sonCombat?.("anubisPose");
    boss.hud.setVisible(true).setAlpha(0);
    scene.tweens.add({ targets: boss.hud, alpha: 1, duration: 420 });
  }
  if (t < aube.fin) return;
  soleil.setVisible(false);
  boss.masqueOpacite = 0;
  boss.cadre = null;
  boss.solide = true;
  changerEtatAnubis(scene, boss, "combat", false);
}

function dessinerLumiereAube(boss, soleil, temps, chute, retrait) {
  // Ouvre les rayons du soleil sur le désert, puis les éteint quand Anubis descend.
  const force = chute * (1 - retrait);
  if (force <= 0) return;
  const { width, height } = boss.scene.scale;
  const portee = Math.hypot(width, height);
  for (let i = 0; i < 16; i++) {
    const angle = i * Math.PI / 8 + temps / 5200 + Math.sin(temps / 900 + i) * 0.05;
    const ouverture = 0.07 + 0.045 * Math.sin(i * 2.4);
    boss.dessin.fillStyle(i % 2 ? 0xffc45a : 0xffe6a0, 0.17 * force);
    boss.dessin.fillTriangle(soleil.x, soleil.y,
      soleil.x + Math.cos(angle - ouverture) * portee, soleil.y + Math.sin(angle - ouverture) * portee,
      soleil.x + Math.cos(angle + ouverture) * portee, soleil.y + Math.sin(angle + ouverture) * portee);
  }
  for (const [rayon, opacite] of [[420, 0.1], [300, 0.14], [200, 0.2]]) {
    boss.dessin.fillStyle(0xffd27a, opacite * force);
    boss.dessin.fillCircle(soleil.x, soleil.y, rayon * (0.5 + 0.8 * chute) * (1 + 0.03 * Math.sin(temps / 120)));
  }
}

function avancerCombatAnubis(scene, boss, delta, temps) {
  // Alterne repos et attaques. Sous la moitié de sa vie, Anubis enchaîne plus vite et plus fort.
  const joueur = scene.joueur;
  const furie = boss.pv <= boss.pvMax / 2;
  avancerSalveAnubis(scene, boss, delta);
  if (boss.attaque) {
    boss.attaque.temps += delta;
    ANUBIS_ATTAQUES[boss.attaque.type](scene, boss, boss.attaque, delta, temps, furie);
    ecarterJoueurDuBoss(scene, boss);
    return;
  }
  boss.attente -= delta;
  boss.sens = joueur.x < boss.x ? -1 : 1;
  // Entre deux attaques, il glisse au-dessus du sable pour garder le joueur à portée.
  const dx = joueur.x - boss.x;
  const dy = joueur.y - 40 - boss.y;
  const distance = Math.hypot(dx, dy) || 1;
  const vitesse = distance > 300 ? (furie ? 215 : 165) : 0;
  boss.elan += (vitesse - boss.elan) * (1 - Math.exp(-delta / 180));
  if (boss.elan > 8) {
    boss.x += dx / distance * boss.elan * delta / 1000;
    boss.y += dy / distance * boss.elan * delta / 1000;
    boss.hauteurSaut += (16 + 4 * Math.sin(boss.age / 260) - boss.hauteurSaut) * (1 - Math.exp(-delta / 120));
    poserAnubis(boss, "glisse", boss.age);
    if (Math.random() < delta / 60) semerGrains(boss, boss.x, boss.y + ANUBIS_PIEDS, 2, { force: 90, etendue: 30 });
  } else {
    boss.hauteurSaut *= Math.exp(-delta / 90);
    poserAnubis(boss, "garde", boss.age);
  }
  ecarterJoueurDuBoss(scene, boss);
  const type = ANUBIS_CYCLE[boss.rang % ANUBIS_CYCLE.length];
  // Il frappe et tire par-dessus ses vagues, mais n’en lance pas de nouvelles tant que les dernières n’ont pas dépassé le joueur.
  if (boss.attente > 0) return;
  if (ANUBIS_SALVES[type] && (boss.salve || boss.vagues.some((vague) => vagueApproche(vague, joueur)))) return;
  boss.hauteurSaut = 0;
  boss.elan = 0;
  boss.attaque = { type, temps: 0, coup: 0, compte: 0 };
  boss.rang++;
}

function vagueApproche(vague, joueur) {
  // Vrai tant que cette vague n’a pas dépassé le joueur.
  return ((vague.horizontale ? joueur.x : joueur.y) - vague.position) * vague.sens > -50;
}

function lancerSalveAnubis(boss, type, furie) {
  // Prépare les vagues d’une salve. Elles partiront une à une, même pendant ses autres attaques.
  const reglage = ANUBIS_SALVES[type];
  const rang = furie ? 1 : 0;
  boss.salve = {
    type, temps: 0, compte: 0, annonces: [], furie, cote: Math.random() < 0.5 ? -1 : 1,
    nombre: reglage.nombre[rang], intervalle: reglage.intervalle[rang], vitesse: reglage.vitesse[rang], trou: reglage.trou[rang],
  };
}

function avancerSalveAnubis(scene, boss, delta) {
  // Annonce la vague suivante à son heure et fait sortir du sable celles qui sont prêtes.
  const salve = boss.salve;
  if (!salve) return;
  salve.temps += delta;
  if (salve.compte < salve.nombre && salve.temps >= salve.compte * salve.intervalle) {
    let direction;
    if (salve.type === "laterales") {
      // Hors furie, le côté change toutes les deux vagues. En furie, à chaque vague.
      const cote = (salve.furie ? salve.compte : Math.floor(salve.compte / 2)) % 2 ? -salve.cote : salve.cote;
      direction = cote < 0 ? "droite" : "gauche";
    } else {
      direction = salve.compte % 2 ? (salve.cote < 0 ? "bas" : "haut") : (salve.cote < 0 ? "haut" : "bas");
    }
    annoncerVagueAnubis(scene, boss, salve, direction, salve.vitesse, salve.trou);
    salve.compte++;
  }
  avancerAnnoncesVagues(scene, boss, salve, delta);
  if (salve.compte >= salve.nombre && !salve.annonces.length) boss.salve = null;
}

function finirAttaqueAnubis(boss, furie, repos) {
  // Rend un court répit au joueur avant l’attaque suivante.
  boss.attaque = null;
  boss.attente = furie ? repos * 0.45 : repos;
}

function avancerBatonAnubis(scene, boss, attaque, delta, temps, furie) {
  // S’approche, balaie deux fois, puis abat son bâton. Le premier coup est annoncé longtemps, puis les deux autres s’enchaînent vite.
  const joueur = scene.joueur;
  if (attaque.coup === 0) {
    const dx = joueur.x - boss.x;
    const dy = joueur.y - 30 - boss.y;
    const distance = Math.hypot(dx, dy);
    boss.sens = dx < 0 ? -1 : 1;
    if (distance > 160 && attaque.temps < 1500) {
      const pas = Math.min(distance - 150, (attaque.temps < 350 ? 60 : 400) * delta / 1000);
      boss.x += dx / distance * pas;
      boss.y += dy / distance * pas;
      boss.hauteurSaut = 18;
      poserAnubis(boss, "glisse", attaque.temps * 1.3);
      if (Math.random() < delta / 18) semerGrains(boss, boss.x, boss.y + ANUBIS_PIEDS, 2, { force: 130, etendue: 24 });
      return;
    }
    attaque.coup = 1;
    attaque.temps = 0;
    boss.hauteurSaut = 0;
  }
  const rythme = !furie ? 1 : attaque.coup === 1 ? 0.85 : 0.78;
  const geste = ["", "balaie", "revers", "abat"][attaque.coup];
  const annonce = [0, 950, 340, 620][attaque.coup] * rythme;
  const retour = [0, 330, 170, 520][attaque.coup] * rythme;
  if (attaque.angle === undefined) {
    attaque.angle = Math.atan2(joueur.y - boss.y - 20, joueur.x - boss.x);
    boss.sens = Math.cos(attaque.angle) < 0 ? -1 : 1;
    attaque.x = boss.x + Math.cos(attaque.angle) * 140;
    attaque.y = boss.y + 46 + Math.sin(attaque.angle) * 115;
  }
  const mesure = frapperEnTroisTemps(attaque.temps, annonce, 110, retour);
  poserAnubis(boss, geste, geste === "abat" ? mesure * 1.25 : mesure);
  if (attaque.temps < annonce) {
    const p = attaque.temps / annonce;
    if (geste === "abat") dessinerCercleDanger(boss.dessin, attaque.x, attaque.y, 118, p, false);
    else dessinerArcAnubis(boss, attaque.angle, p);
    return;
  }
  // Le corps accompagne le coup : il glisse de quelques pas vers sa cible.
  if (geste !== "abat" && attaque.temps < annonce + 110) {
    boss.x += Math.cos(attaque.angle) * 320 * delta / 1000;
    boss.y += Math.sin(attaque.angle) * 200 * delta / 1000;
  }
  if (!attaque.porte) {
    attaque.porte = true;
    porterCoupBaton(scene, boss, attaque, geste, temps);
  }
  if (attaque.temps < annonce + 110 + retour) return;
  if (geste === "abat") return finirAttaqueAnubis(boss, furie, 950);
  attaque.coup++;
  attaque.temps = 0;
  attaque.porte = false;
  attaque.angle = undefined;
}

function dessinerArcAnubis(boss, angle, progression) {
  // Montre la zone que le bâton va balayer. Son contour se referme jusqu’au coup.
  const dessin = boss.dessin;
  dessin.fillStyle(0xff8a2e, 0.16 + 0.28 * progression);
  dessin.slice(boss.x, boss.y + 20, 218, angle - 1.45, angle + 1.45, false);
  dessin.fillPath();
  dessin.lineStyle(5, ANUBIS_OR, 0.5 + 0.5 * progression);
  dessin.beginPath();
  dessin.arc(boss.x, boss.y + 20, 218, angle - 1.45 * progression, angle + 1.45 * progression, false);
  dessin.strokePath();
}

function porterCoupBaton(scene, boss, attaque, geste, temps) {
  // Vérifie la portée au moment exact de la frappe et dessine sa traînée.
  const joueur = scene.joueur;
  if (geste === "abat") {
    scene.sonCombat?.("anubisImpact");
    scene.cameras.main.shake(240, 0.014);
    ondeAnubis(boss, attaque.x, attaque.y, 260, 480);
    briserPierre(scene, boss, attaque.x, attaque.y, 7, 300);
    if (joueurDansCercle(joueur, attaque.x, attaque.y, 118)) blesserParAnubis(scene, boss, ANUBIS_DEGATS.baton, attaque.x, attaque.y, temps);
    return;
  }
  scene.sonCombat?.("anubisBaton");
  const sens = (geste === "balaie" ? 1 : -1) * boss.sens;
  for (let i = -5; i <= 5; i++) {
    const angle = attaque.angle + i * 0.27;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    trancher(boss, boss.x + cos * 178, boss.y + 20 + sin * 178, angle + Math.PI / 2, 92, 150 + (i * sens + 5) * 16, 20 - Math.abs(i) * 1.6);
    semerGrains(boss, boss.x + cos * 190, boss.y + 24 + sin * 190, 2, { force: 220, angle: angle + sens * 1.2, ouverture: 0.8, couleurs: i % 2 ? ANUBIS_SABLES : ANUBIS_BRAISES, duree: 420 });
  }
  const dx = joueur.x - boss.x;
  const dy = joueur.y - boss.y - 20;
  const distance = Math.hypot(dx, dy);
  const ecart = Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - attaque.angle));
  if (distance < 226 && (ecart < 1.5 || distance < 60)) blesserParAnubis(scene, boss, ANUBIS_DEGATS.baton, boss.x, boss.y, temps);
}

function annoncerVagueAnubis(scene, boss, salve, direction, vitesse, taille) {
  // Prépare un mur qui naîtra au bord de l’écran, avec deux passages dont un proche du joueur.
  const { width, height } = scene.scale;
  const joueur = scene.joueur;
  const horizontale = direction === "droite" || direction === "gauche";
  const axe = horizontale ? joueur.y : joueur.x;
  const demi = (horizontale ? height : width) / 2 + 260;
  boss.dernierTrou = tirerTrou(boss.dernierTrou, 190, 230);
  const centre = axe + boss.dernierTrou;
  const second = centre + (boss.dernierTrou > 0 ? -1 : 1) * (430 + Math.random() * 120);
  salve.annonces.push({
    temps: 0, direction, debut: axe - demi, fin: axe + demi, trous: [{ centre, taille }, { centre: second, taille }],
    vitesse, portee: (horizontale ? width : height) + 320, degats: ANUBIS_DEGATS.vague,
  });
}

function avancerAnnoncesVagues(scene, boss, salve, delta) {
  // Fait frémir le bord de l’écran là où le sable va sortir. Les passages y sont déjà visibles.
  for (let i = salve.annonces.length - 1; i >= 0; i--) {
    const { temps, ...vague } = salve.annonces[i];
    const horizontale = vague.direction === "droite" || vague.direction === "gauche";
    const sens = vague.direction === "droite" || vague.direction === "bas" ? 1 : -1;
    const bord = (horizontale ? boss.centre.x : boss.centre.y) - sens * (horizontale ? scene.scale.width : scene.scale.height) / 2;
    salve.annonces[i].temps += delta;
    if (temps >= ANUBIS_ANNONCE_VAGUE) {
      creerVagueSable(scene, boss, { ...vague, position: bord - sens * 70 });
      scene.sonCombat?.("anubisSable");
      salve.annonces.splice(i, 1);
      continue;
    }
    const p = temps / ANUBIS_ANNONCE_VAGUE;
    const epaisseur = (30 + 50 * p) * (1 + 0.08 * Math.sin(temps / 35));
    let debut = vague.debut;
    for (const trou of [...vague.trous, { centre: Infinity, taille: 0 }].sort((a, b) => a.centre - b.centre)) {
      const fin = Math.min(vague.fin, trou.centre - trou.taille / 2);
      dessinerAnnonceVague(boss, horizontale, sens, bord, debut, fin, epaisseur, p);
      debut = trou.centre + trou.taille / 2;
    }
  }
}

function dessinerAnnonceVague(boss, horizontale, sens, bord, debut, fin, epaisseur, progression) {
  // Colore une portion dangereuse du bord et y fait jaillir du sable.
  if (fin <= debut) return;
  for (const [taille, couleur, opacite] of [[1, 0xff8a2e, 0.16 + 0.3 * progression], [0.5, 0xffc45a, 0.2 + 0.4 * progression]]) {
    const avance = sens > 0 ? bord : bord - epaisseur * taille;
    boss.dessin.fillStyle(couleur, opacite);
    if (horizontale) boss.dessin.fillRect(avance, debut, epaisseur * taille, fin - debut);
    else boss.dessin.fillRect(debut, avance, fin - debut, epaisseur * taille);
  }
  const place = debut + Math.random() * (fin - debut);
  const angle = horizontale ? (sens > 0 ? 0 : Math.PI) : sens * Math.PI / 2;
  semerGrains(boss, horizontale ? bord + sens * 12 : place, horizontale ? place : bord + sens * 12, 1, { force: 130 + 160 * progression, angle, ouverture: 1.2, taille: 8 });
}

function avancerVaguesLaterales(scene, boss, attaque, delta, temps, furie) {
  // Plante son bâton : des murs de sable vont traverser l’écran depuis les côtés, comme une pluie d’épées.
  // Il reprend le combat peu après, pendant que la salve continue.
  const t = attaque.temps;
  if (t < 760) poserAnubis(boss, "invoque", t);
  else poserAnubis(boss, "invoqueTenu", t - 760);
  if (passeInstant(t, delta, 40)) scene.sonCombat?.("anubisCri");
  if (passeInstant(t, delta, 620)) {
    scene.sonCombat?.("anubisImpact");
    scene.cameras.main.shake(260, 0.01);
    ondeAnubis(boss, boss.x + boss.sens * 82, boss.y + ANUBIS_PIEDS, 330, 600);
    lancerSalveAnubis(boss, "laterales", furie);
  }
  if (t >= 1150) finirAttaqueAnubis(boss, furie, 600);
}

function avancerVaguesFrontales(scene, boss, attaque, delta, temps, furie) {
  // Abat son bâton d’un grand coup : le choc réveille des vagues en haut et en bas de l’écran, l’une après l’autre.
  const duree = furie ? 950 : 1200;
  poserAnubis(boss, "abat", frapperEnTroisTemps(attaque.temps, duree * 0.52, 100, duree * 0.36) * 1.25);
  if (passeInstant(attaque.temps, delta, duree * 0.56)) {
    const pied = { x: boss.x + boss.sens * 60, y: boss.y + ANUBIS_PIEDS };
    semerGrains(boss, pied.x, pied.y, 30, { force: 300, duree: 650, taille: 8 });
    ondeAnubis(boss, pied.x, pied.y, 300, 560, 0xd99a50);
    scene.cameras.main.shake(220, 0.012);
    scene.sonCombat?.("anubisImpact");
    lancerSalveAnubis(boss, "frontales", furie);
  }
  if (attaque.temps >= duree) finirAttaqueAnubis(boss, furie, 600);
}

function avancerSoleilAnubis(scene, boss, attaque, delta, temps, furie) {
  // Son bâton devient un soleil : plusieurs éventails de rayons se succèdent, chacun décalé du précédent.
  const t = attaque.temps;
  const depart = 720;
  if (t < 760) poserAnubis(boss, "invoque", t);
  else poserAnubis(boss, "invoqueTenu", t - 760);
  const x = boss.x + boss.sens * 82;
  const y = boss.y - 158;
  const nombre = furie ? 5 : 3;
  const cycle = furie ? 900 : 1120;
  const annonce = furie ? 520 : 680;
  const fin = depart + nombre * cycle;
  if (passeInstant(t, delta, 120)) scene.sonCombat?.("anubisCharge");
  dessinerSoleilBaton(boss, x, y, part(t, 100, depart) * (1 - part(t, fin, fin + 250)), t);
  if (attaque.compte < nombre && t >= depart + attaque.compte * cycle) {
    const rayons = furie ? 10 : 8;
    const ecart = 2 * Math.PI / rayons;
    // Le premier éventail vise le joueur. Les suivants tombent dans les intervalles.
    if (attaque.compte === 0) attaque.angle = Math.atan2(scene.joueur.y - y, scene.joueur.x - x);
    else attaque.angle += ecart / 2 + (Math.random() - 0.5) * 0.1;
    for (let i = 0; i < rayons; i++) creerRayonAnubis(boss, x, y, attaque.angle + i * ecart, { annonce });
    if (attaque.compte) scene.sonCombat?.("anubisCharge");
    attaque.compte++;
  }
  if (t > fin + 350) finirAttaqueAnubis(boss, furie, 900);
}

function dessinerSoleilBaton(boss, x, y, charge, temps) {
  // Fait grossir un petit soleil au sommet du bâton. Il aspire la lumière autour de lui.
  if (charge <= 0) return;
  const dessin = boss.bras;
  for (const [rayon, couleur, opacite] of [[54, 0xff9a2e, 0.25], [36, 0xffc93c, 0.6], [21, ANUBIS_BLANC, 1]]) {
    dessin.fillStyle(couleur, opacite * charge);
    dessin.fillCircle(x, y, rayon * charge * (1 + 0.09 * Math.sin(temps / 45)));
  }
  for (let i = 0; i < 12; i++) {
    const avance = (temps / 620 + i * 0.37) % 1;
    const angle = i * Math.PI / 6 + temps / 900;
    const distance = 30 + (1 - avance) * 130;
    dessin.fillStyle(0xffe07a, charge * avance);
    dessin.fillRect(x + Math.cos(angle) * distance - 3, y + Math.sin(angle) * distance - 3, 6, 6);
  }
}

function avancerAnubis(scene, boss, delta, temps) {
  // Fait avancer l’étape en cours, puis ses effets, et dessine le tout.
  if (!boss.branche) brancherMarionnette(scene, boss);
  delta = Math.min(delta, 50);
  // Arrêt sur image : à l’impact, tout se fige un instant.
  if (boss.gel > 0) {
    boss.gel -= delta;
    delta = 0;
  }
  // L’arrêt du temps du joueur suspend le combat, mais jamais une cinématique.
  if (scene.tempsFige && !boss.cinematique && boss.etat !== "arrivee") delta = 0;
  boss.age += delta;
  boss.etatTemps += delta;
  boss.frappeTemps = Math.max(0, boss.frappeTemps - delta);
  boss.impactTemps = Math.max(0, boss.impactTemps - delta);
  boss.pvAffiche = Math.max(boss.pv, boss.pvAffiche - 480 * delta / 1000);
  const pvAvant = scene.joueur.pv;
  ANUBIS_ETAPES[boss.etat](scene, boss, delta, temps);
  if (!boss.active) return false;
  avancerEffetsAnubis(scene, boss, delta, temps);
  placerAnkhs(boss, delta);
  placerAnubis(scene, boss);
  dessinerEcranAnubis(scene, boss, delta);
  if (boss.hud) dessinerBarreBoss(boss);
  return scene.joueur.pv !== pvAvant;
}

function nettoyerAnubis(scene, boss) {
  // Libère tout ce que terminerBoss ne connaît pas, puis rend la caméra au joueur.
  for (const vague of boss.vagues) viderCombat(vague.images);
  for (const eclat of boss.eclats) eclat.objet.destroy();
  for (const ankh of [...boss.ankhsGeants, ...boss.ankhs]) ankh.image.destroy();
  for (const nom of ["soleil", "masque", "voile", "ecran", "calqueGrains", "calqueLames", "bouclier", "titre", "obstacle"]) boss[nom]?.destroy();
  if (boss.arene) viderCombat(boss.arene.piliers);
  retirerSphinx(boss);
  retirerCarteAnubis(boss);
  retirerCineAnubis(boss);
  boss.marionnette = null;
  boss.cinematique = false; // Le joueur peut bouger pendant que les cristaux le rejoignent.
  scene.cameras.main.setZoom(1);
  compenserRecul(scene, boss);
}
