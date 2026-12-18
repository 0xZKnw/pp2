// Aratyr du Chaos, chevalier corrompu de la cathédrale en ruine. Ce fichier le crée et contient ce qui sert à tout le combat.
// Le décor est dans aratyr-cathedrale.js, son apparition dans aratyr-apparition.js, la carte de son nom dans aratyr-titre.js
// et sa première phase de combat dans aratyr-combat.js. Son déchaînement, entre ses deux phases, est dans aratyr-dechainement.js
// et le disque où se poursuit le combat dans aratyr-abime.js. Sa mue en démon est dans aratyr-mue.js,
// sa deuxième phase de combat dans aratyr-demon.js, son duel final dans aratyr-duel.js et ses deux fins dans aratyr-fins.js.
// Ses images viennent d’outils/aratyr.py, d’outils/aratyr-demon.py et d’outils/aratyr-duel.py, ses sons d’outils/aratyr-sons.py.
// boss.etat choisit dans ARATYR_ETAPES la fonction appelée à chaque image. Les durées sont en millisecondes.
const ARATYR_PV = 3000;
// Le joueur arrive près de l’entrée : le centre de l’arène est 330 pixels plus haut que lui.
const ARATYR_DEPART_JOUEUR = 330;
const ARATYR_ECHELLE = 2;
const ARATYR_PIEDS = 110; // Distance entre le centre du corps et les pieds, en pixels du jeu.
// Les pieds sont à la ligne 232 de chaque case, qui en mesure 256.
const ARATYR_LIGNE_PIEDS = 232 / 256;
// Chaque geste : planche, première image, nombre d’images, durée totale et lecture en boucle.
// Les coups d’épée sont dans une planche aux cases plus larges : leur lame tendue dépasse.
// Leur durée est nulle : l’attaque choisit elle-même l’image, au rythme de son annonce et de sa frappe.
const ARATYR_GESTES = {
  attente: ["aratyr", 0, 8, 1700, true], marche: ["aratyr", 8, 8, 1600, true], avance: ["aratyr", 8, 8, 900, true],
  plante: ["aratyr", 16, 4, 800, false], ancre: ["aratyr", 17, 1, 100, false], hurle: ["aratyr", 20, 4, 260, true],
  balaye: ["aratyr-coups", 0, 8, null, false], abat: ["aratyr-coups", 8, 8, null, false], revers: ["aratyr-coups", 16, 8, null, false],
};
// Démonisé, il a ses propres planches. La mue, l’envol, le plongeon et le lancer choisissent eux-mêmes leur image.
const ARATYR_GESTES_DEMON = {
  attente: ["aratyr-demon", 0, 8, 1700, true], marche: ["aratyr-demon", 8, 8, 1600, true], avance: ["aratyr-demon", 8, 8, 900, true],
  mue: ["aratyr-demon", 16, 8, null, false], rugit: ["aratyr-demon", 22, 2, 260, true], envol: ["aratyr-demon", 24, 8, null, false],
  plonge: ["aratyr-demon", 32, 8, null, false], lancer: ["aratyr-demon", 40, 8, null, false],
  balaye: ["aratyr-demon-coups", 0, 8, null, false], abat: ["aratyr-demon-coups", 8, 8, null, false],
  revers: ["aratyr-demon-coups", 16, 8, null, false], croix: ["aratyr-demon-coups", 24, 8, null, false],
  taille: ["aratyr-demon-coups", 32, 8, null, false], duel: ["aratyr-duel", 0, 32, null, false],
};
// Œil en garde, et pointe de l’épée qu’il traîne en marchant : en pixels du dessin, depuis le point entre ses pieds.
const ARATYR_OEIL = { x: 24, y: -141 };
const ARATYR_POINTE_TRAINEE = { x: -104, y: -2 };
// Ses cris (outils/aratyr-sons.py) ne commencent pas par la voix : celui du chevalier commence par une inspiration,
// celui du démon par un grondement. Leur son part plus tôt, de ces durées, pour que la voix éclate avec l’image du cri.
const ARATYR_CRI_INSPIRATION = 350;
const ARATYR_CRI_GRONDEMENT = 580;

// Les fonctions des autres fichiers n’existent pas encore quand celui-ci est lu.
const ARATYR_ETAPES = {
  apparition: (...tout) => avancerApparitionAratyr(...tout),
  combat: (...tout) => avancerCombatAratyr(...tout),
  rupture: (...tout) => avancerRuptureAratyr(...tout),
  dechainement: (...tout) => avancerDechainementAratyr(...tout),
  mue: (...tout) => avancerMueAratyr(...tout),
  fureur: (...tout) => avancerFureurAratyr(...tout),
  duel: (...tout) => avancerDuelAratyr(...tout),
  estoc: (...tout) => avancerEstocAratyr(...tout),
  fin: (...tout) => avancerFinAratyr(...tout),
};

function demarrerAratyr(scene) {
  // Bâtit la cathédrale autour du joueur et cache Aratyr dans le chœur, devant l’autel.
  scene.prochainSpawnEnnemi = Infinity;
  const joueur = scene.joueur;
  const arene = construireCathedrale(scene, joueur.x, joueur.y - ARATYR_DEPART_JOUEUR);
  const choeur = versJeu(arene, CATHEDRALE_CENTRE.x, ARATYR_DESCENTE.depart);
  const boss = scene.add.rectangle(choeur.x, choeur.y - ARATYR_PIEDS, 130, 230).setVisible(false);
  scene.boss = boss;
  Object.assign(boss, {
    estBoss: true, aratyr: true, solide: false, etat: "apparition", age: 0, etatTemps: 0, cinematique: true,
    pvMax: ARATYR_PV, pv: ARATYR_PV, pvAffiche: ARATYR_PV, arene, sens: 1, geste: "attente", gesteTemps: 0,
    centre: { x: joueur.x, y: joueur.y }, cadre: null, coupe: false,
    grains: [], ondes: [], brume: [], brumeReserve: 0, nuit: 0, noirceur: 0, oeil: false,
    bandes: 0, eclair: 0, eclairCouleur: 0xb46cff, pas: -1, image: 0, presence: 1, regard: -1, demon: false, hauteur: 0,
    attaque: null, attente: 1200, rang: 0, failles: [], blocs: [], chutes: [],
    frappeTemps: 0, impactTemps: 0, prochainSonImpact: 0, prochaineSecousse: 0, ralenti: 1, deltaReel: 0, duel: null,
  });
  // Son ombre reste sous lui, même quand il passe derrière le joueur.
  boss.ombre = scene.add.graphics().setDepth(-0.48);
  // Les ondes du chaos brillent dans le noir : elles passent au-dessus de la nuit.
  boss.dessin = scene.add.graphics().setDepth(3.05);
  boss.sprite = scene.add.image(boss.x, boss.y, "aratyr", 0).setOrigin(0.5, ARATYR_LIGNE_PIEDS).setScale(ARATYR_ECHELLE).setDepth(1.5).setVisible(false);
  // La nuit couvre tout le décor. La brume passe derrière ou devant Aratyr selon sa place sur les dalles.
  boss.voile = scene.add.graphics().setScrollFactor(0).setDepth(2.95);
  boss.brumeDerriere = scene.add.graphics().setDepth(3.1);
  boss.silhouette = creerSilhouetteAratyr(scene);
  boss.brumeDevant = scene.add.graphics().setDepth(3.3);
  boss.lueur = scene.add.graphics().setDepth(3.4).setBlendMode(Phaser.BlendModes.ADD);
  // Son œil seul, quand il se cache dans la brume. regard donne l’image de l’œil à montrer, ou -1 pour le cacher.
  boss.oeilBrume = scene.add.image(0, 0, "aratyr-eclats", ARATYR_ECLATS.oeil).setScale(2).setDepth(3.45).setVisible(false);
  creerAnimationsAratyr(scene);
  boss.calqueGrains = scene.add.graphics().setDepth(4);
  boss.grosPlan = scene.add.image(0, 0, "aratyr-casque", 0).setScrollFactor(0).setDepth(18).setVisible(false);
  boss.silhouettePlan = scene.add.image(0, 0, "aratyr-plans", 0).setScrollFactor(0).setDepth(18.1).setVisible(false);
  boss.ecran = scene.add.graphics().setScrollFactor(0).setDepth(19);
  creerHudBoss(scene, boss);
  // Le numéro de vague n’a pas de sens dans ce duel.
  scene.indicateurVague.style.visibility = "hidden";
  // Les compétences et l’expérience sont des éléments de la page, posés par-dessus le jeu.
  boss.interfacePage = [document.querySelector("#actives"), document.querySelector("#progression")];
  scene.events.once("shutdown", () => {
    // La scène sert aussi à la partie suivante : on rend l’en-tête et l’interface tels qu’on les a trouvés.
    scene.indicateurVague.style.visibility = "";
    for (const element of boss.interfacePage) element.style.opacity = "";
    retirerCarteAratyr(boss);
  });
}

function creerSilhouetteAratyr(scene) {
  // Prépare une petite toile qui recopie l’image courante d’Aratyr dans une seule couleur sombre.
  // Le rendu Canvas ignore les teintes de Phaser : cette copie sert à le faire surgir de la brume comme une ombre.
  // Elle a la largeur des cases des coups d’épée, les plus larges.
  if (!scene.textures.exists("aratyr-silhouette")) scene.textures.createCanvas("aratyr-silhouette", 384, 256);
  return scene.add.image(0, 0, "aratyr-silhouette").setDepth(3.2).setVisible(false);
}

function dessinerSilhouetteAratyr(scene, boss) {
  // Repeint la silhouette d’après l’image du moment et la pose exactement sur le corps.
  const silhouette = boss.silhouette;
  const sprite = boss.sprite;
  silhouette.setVisible(boss.noirceur > 0.01 && sprite.visible);
  if (!silhouette.visible) return;
  const pinceau = scene.textures.get("aratyr-silhouette").getContext();
  const cadre = sprite.frame;
  // Une case de 256 pixels est centrée dans la toile de 384 : le milieu du corps tombe au milieu de la toile.
  const gauche = (384 - cadre.cutWidth) / 2;
  pinceau.globalCompositeOperation = "source-over";
  pinceau.clearRect(0, 0, 384, 256);
  pinceau.drawImage(cadre.source.image, cadre.cutX, cadre.cutY, cadre.cutWidth, cadre.cutHeight, gauche, 0, cadre.cutWidth, cadre.cutHeight);
  // Ne garde que les pixels déjà peints, puis les couvre d’une seule couleur.
  pinceau.globalCompositeOperation = "source-in";
  pinceau.fillStyle = "#06030b";
  pinceau.fillRect(0, 0, 384, 256);
  pinceau.globalCompositeOperation = "source-over";
  silhouette.setAlpha(boss.noirceur * boss.presence).setPosition(sprite.x, sprite.y).setFlipX(sprite.flipX);
  silhouette.setOrigin(sprite.originX, sprite.originY).setScale(sprite.scaleX);
}

function poserAratyr(boss, geste) {
  // Change de geste. Le même geste demandé deux fois continue sans repartir de sa première image.
  if (boss.geste === geste) return;
  boss.geste = geste;
  boss.gesteTemps = 0;
}

function placerAratyr(scene, boss) {
  // Choisit l’image du geste, pose le corps sur ses pieds, puis son ombre, sa silhouette et la lueur de son œil.
  // Quand il vole, boss.hauteur le soulève au-dessus de ses pieds : son ombre reste au sol, plus petite.
  const gestes = boss.demon ? ARATYR_GESTES_DEMON : ARATYR_GESTES;
  const [planche, debut, nombre, duree, boucle] = gestes[boss.geste];
  let image = boss.image;
  if (duree !== null) {
    const avance = Math.floor(boss.gesteTemps / duree * nombre);
    image = boucle ? avance % nombre : Math.min(nombre - 1, avance);
  }
  const sprite = boss.sprite;
  const pieds = boss.y + ARATYR_PIEDS;
  let x = boss.x;
  if (boss.impactTemps > 0) {
    // Il encaisse le coup : son corps recule un instant.
    x += boss.impactX * 6 * Math.sin(boss.impactTemps / BOSS_REACTION_DUREE * Math.PI);
  }
  sprite.setTexture(planche, debut + image).setAlpha(boss.presence);
  sprite.setPosition(Math.round(x), Math.round(pieds - boss.hauteur)).setFlipX(boss.sens < 0);
  // Il passe derrière le joueur quand celui-ci se tient plus bas que lui sur les dalles.
  ajusterProfondeur(sprite, scene.joueur.y + CATHEDRALE_PIEDS > pieds ? -0.45 : 1.5);
  if (sprite.visible) {
    const loin = 1 - 0.5 * Math.min(1, boss.hauteur / 600);
    boss.ombre.fillStyle(0x07040c, 0.45 * boss.presence);
    boss.ombre.fillEllipse(boss.x, pieds, 180 * loin, 40 * loin);
  }
  dessinerSilhouetteAratyr(scene, boss);
  boss.lueur.clear();
  const oeilX = boss.x + ARATYR_OEIL.x * ARATYR_ECHELLE * boss.sens;
  const oeilY = pieds + ARATYR_OEIL.y * ARATYR_ECHELLE;
  if (boss.oeil && boss.geste === "attente" && boss.presence > 0.5) {
    const battement = 1 + 0.15 * Math.sin(boss.age / 140);
    for (const [rayon, opacite] of [[26, 0.08], [14, 0.16], [6, 0.35]]) {
      boss.lueur.fillStyle(0xb46cff, opacite);
      boss.lueur.fillCircle(oeilX, oeilY, rayon * battement);
    }
  }
  // Caché dans la brume, il ne reste de lui que son œil, qui s’embrase juste avant qu’il surgisse.
  boss.oeilBrume.setVisible(boss.regard >= 0);
  if (boss.regard >= 0) {
    boss.oeilBrume.setFrame(ARATYR_ECLATS.oeil + boss.regard).setPosition(Math.round(oeilX), Math.round(oeilY)).setFlipX(boss.sens < 0);
  }
}

function changerEtatAratyr(scene, boss, etat, cinematique) {
  // Ouvre une nouvelle étape. Pendant une cinématique, le joueur ne peut ni bouger ni être blessé.
  boss.etat = etat;
  boss.etatTemps = 0;
  // Le retour dans le temps du joueur ne doit pas annuler une scène déjà jouée.
  if (scene.historique) scene.historique.length = 0;
  boss.cinematique = cinematique;
  rendreAratyrAttaquable(scene, boss, etat === "combat");
}

function rendreAratyrAttaquable(scene, boss, attaquable) {
  // Ajoute Aratyr à la liste des ennemis que visent les armes du joueur, ou l’en retire.
  const index = scene.ennemis.indexOf(boss);
  if (attaquable && index === -1) scene.ennemis.push(boss);
  if (!attaquable && index !== -1) {
    scene.grilleHorde?.oublier(boss);
    scene.ennemis.splice(index, 1);
  }
}

function cadrerAratyr(scene, boss, delta) {
  // Amène la caméra sur boss.cadre pendant les scènes. Sinon, elle suit le joueur en penchant vers Aratyr.
  // boss.coupe change de plan d’un coup, comme un montage de cinéma, au lieu de glisser.
  const camera = scene.cameras.main;
  const joueur = scene.joueur;
  const { width: largeur, height: hauteur } = scene.scale;
  const limite = (valeur, maximum) => Math.max(-maximum, Math.min(maximum, valeur));
  // En combat, la caméra recule un peu : Aratyr est trois fois plus grand que le joueur.
  // Démonisé, ses ailes et ses cornes le grandissent encore : elle recule davantage et vise plus haut sur son corps.
  const haut = boss.demon ? 140 : 60;
  const cible = boss.cadre || {
    x: joueur.x + limite((boss.x - joueur.x) * 0.4, largeur * 0.25),
    y: joueur.y + limite((boss.y - haut - joueur.y) * 0.45, hauteur * (boss.demon ? 0.35 : 0.28)),
    zoom: boss.demon ? 0.75 : 0.85, lenteur: 200,
  };
  const suivi = boss.coupe ? 1 : 1 - Math.exp(-delta / (cible.lenteur ?? 150));
  const suiviZoom = boss.coupe ? 1 : 1 - Math.exp(-delta / 120);
  boss.coupe = false;
  boss.centre.x += (cible.x - boss.centre.x) * suivi;
  boss.centre.y += (cible.y - boss.centre.y) * suivi;
  camera.setFollowOffset(joueur.x - boss.centre.x, joueur.y - boss.centre.y);
  const zoom = cible.zoom ?? 1;
  camera.setZoom(Math.abs(zoom - camera.zoom) < 0.002 ? zoom : camera.zoom + (zoom - camera.zoom) * suiviZoom);
  compenserRecul(scene, boss);
}

function piedsAratyr(boss) {
  // Décrit Aratyr à ordonnerPiliers comme le joueur : un centre placé CATHEDRALE_PIEDS au-dessus des pieds.
  return { x: boss.x, y: boss.y + ARATYR_PIEDS - CATHEDRALE_PIEDS, displayWidth: 150, displayHeight: 300 };
}

function avancerAratyr(scene, boss, delta, temps) {
  // Fait avancer l’étape en cours, le décor et les effets, puis dessine le tout.
  delta = Math.min(delta, 50);
  // L’arrêt du temps du joueur suspend le combat, mais jamais une cinématique.
  if (scene.tempsFige && !boss.cinematique) delta = 0;
  // Pendant le duel, le monde ralentit quand une flèche attend : boss.deltaReel garde le temps réel écoulé.
  boss.deltaReel = delta;
  delta *= boss.ralenti;
  boss.age += delta;
  boss.etatTemps += delta;
  boss.gesteTemps += delta;
  boss.pvAffiche = Math.max(boss.pv, boss.pvAffiche - 480 * delta / 1000);
  boss.impactTemps = Math.max(0, boss.impactTemps - delta);
  const pvAvant = scene.joueur.pv;
  ARATYR_ETAPES[boss.etat](scene, boss, delta, temps);
  // Sa défaite libère tout ce qui le dessine.
  if (!boss.active) return false;
  // Après son déchaînement, la cathédrale a laissé place au disque de l’abîme. Après sa défaite, il n’y a plus ni l’un ni l’autre.
  if (boss.abime) {
    retenirSurDisque(boss.abime, scene.joueur);
    animerAbime(scene, boss.abime, delta);
  } else if (boss.arene) {
    const arene = boss.arene;
    retenirDansCathedrale(arene, scene.joueur);
    ordonnerPiliers(arene, boss.sprite.visible ? [scene.joueur, piedsAratyr(boss)] : [scene.joueur]);
    animerCathedrale(scene, arene, delta);
  }
  avancerBrume(boss, delta);
  avancerOndesAnubis(boss, delta);
  avancerGrains(boss, delta);
  placerAratyr(scene, boss);
  dessinerEcranAratyr(scene, boss, delta);
  if (boss.hud.visible) dessinerBarreBoss(boss);
  return scene.joueur.pv !== pvAvant;
}
