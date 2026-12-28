// Lire dans cet ordre : create prépare la scène, update applique les règles, terminerImage synchronise les dessins.

function adapterEcran() {
  // Adapte le terrain et repositionne les indicateurs quand la fenêtre change de taille.
  const largeur = this.scale.width;
  const hauteur = this.scale.height;
  this.prairie.setSize(largeur, hauteur);
  positionnerPrairie(this);
  adapterHudBoss(this);
}

function positionnerPrairie(scene) {
  // La caméra suit le joueur. Le coin supérieur gauche donne le point de départ du motif.
  const prairie = scene.prairie;
  if (scene.autre) {
    prairie.tilePositionX = Math.round(scene.centreDuo.x - scene.cameras.main.followOffset.x - prairie.width / 2);
    prairie.tilePositionY = Math.round(scene.centreDuo.y - scene.cameras.main.followOffset.y - prairie.height / 2);
    return;
  }
  const decalage = scene.boss ? scene.cameras.main.followOffset.x : 0;
  prairie.tilePositionX = Math.round(scene.joueur.x - decalage - prairie.width / 2);
  prairie.tilePositionY = Math.round(scene.joueur.y - (scene.boss ? scene.cameras.main.followOffset.y : 0) - prairie.height / 2);
}

function preload() {
  // Chaque image porte le même nom que sa clé Phaser. Les armes utilisent directement leur identifiant.
  const chargement = this.load;
  function planche(nom, largeur, hauteur, fichier = nom) {
    // Indique à Phaser la taille d’une seule image de l’animation.
    chargement.spritesheet(nom, "assets/images/" + fichier + ".png", {
      frameWidth: largeur, frameHeight: hauteur,
    });
  }

  const images = [
    "cristal", "cristal-jaune", "poing-cuivre", "aeronef-boss", "poing-surchauffe",
    "fleche-archer", "balle", "balleRapide", "balleSniper", "missile", "roquette", "epee-celeste",
    "joueur-genou", "joueur-dos", "anubis-eclot", "epine-spinosaure", "brume-spinosaure", "anubis-obelisque", "sphinx-corps", "coffre-boss",
    "nekharos-dalle", "nekharos-bloc", "nekharos-monticule", "nekharos-jambe",
    "nid-sol", "nid-foret", "cine-jungle", "bete-main", "bete-tranchee", "predateur-croc",
    "fonderie-salle", "fonderie-tapis", "fonderie-bati-long", "fonderie-bati-court", "fonderie-portique", "fonderie-portique-bas", "fonderie-chaine",
    "fonderie-halle", "fonderie-jauge", "fonderie-puits", "fonderie-galerie", "fonderie-compteur", "fonderie-repere", "fonderie-fleche",
  ];
  for (const epoque of epoquesCartes) images.push("sol-" + epoque);
  for (const arme of catalogueArmes) {
    if (arme.balle && !images.includes(arme.balle)) images.push(arme.balle);
  }
  for (const nom of images) chargement.image(nom, "assets/images/" + nom + ".png");
  const modeles = new Map();
  for (const arme of catalogueArmes) modeles.set(arme.double ? arme.modele : arme.id, fichierImageArme(arme));
  for (const [cle, fichier] of modeles) chargement.image(cle, fichier);

  planche("decors", 64, 64);
  planche("decors-nuit", 64, 64);
  planche("herbes", 32, 32);
  planche("boule-vapeur", 64, 32);
  planche("colosse-surchauffe", 128, 128);
  planche("colosse-cuivre", 128, 128);
  planche("coup-bouclier", 56, 56);
  planche("coup-chevalier", 56, 56);
  chargement.image("caillou", "assets/images/caillou.png");
  planche("terre-mineur", 28, 28);
  planche("orbe", 14, 14);
  planche("impact-mammouth", 96, 96);
  planche("explosion-tank", 36, 36);
  for (const suffixe of ["", "-surchauffe"]) {
    planche("foreuse" + suffixe, 176, 176);
    planche("foret" + suffixe, 48, 48);
  }
  planche("meche-foreuse-surchauffe", 96, 96);
  planche("mammouth-alpha-defaite", 192, 192);
  planche("mammouth-alpha-frappe", 192, 192);
  chargement.image("pelage-alpha", "assets/images/pelage-alpha.png");
  chargement.image("trompe-alpha", "assets/images/trompe-alpha.png");
  planche("mammouth-alpha-angles", 112, 96);
  planche("mammouth-alpha-face", 112, 96);
  planche("onde-alpha", 48, 48);
  planche("brume-alpha", 48, 48);
  planche("mammouth-alpha", 112, 96);
  planche("chevalier-ecarlate", 272, 240);
  planche("chevalier-ecarlate-rage", 272, 240);
  planche("croissant-ecarlate", 36, 48);
  planche("entaille-ecarlate", 124, 214);
  planche("lame-titanesque", 264, 60);
  planche("attaques-spinosaure", 192, 128);
  planche("spinosaure", 96, 96);
  for (const nom of ["stanley", "stanley-combat", "stanley-mitrailleuse", "stanley-rpg", "stanley-tube", "stanley-carapace"]) {
    planche(nom, 128, 117);
  }
  for (const usure of [0, 1, 2]) planche("pilon-" + usure, 208, 184);
  planche("pilon-yeux", 80, 28);
  planche("pilon-pilier", 36, 92);
  planche("pilon-fissures", 150, 92);
  planche("pilon-debris", 20, 20);
  for (const rang of [1, 2, 3]) planche("fonderie-generateur-" + rang, 176, 200);
  planche("fonderie-ilots", 150, 230);
  planche("fonderie-fonte", 128, 128);
  planche("fonderie-trou", 200, 140);
  planche("fonderie-coulee", 64, 150);
  planche("fonderie-oeil", 168, 136);
  planche("fonderie-baril", 48, 60);
  planche("fonderie-levier", 64, 72);
  planche("fonderie-presse", 120, 250);
  planche("fonderie-scie", 84, 68);
  planche("fonderie-pince", 100, 104);
  planche("fonderie-aimant", 132, 124);
  planche("fonderie-boum", 190, 190);
  planche("fonderie-grand-boum", 330, 320);
  planche("fonderie-mecha", 240, 210);
  planche("fonderie-mecha-face", 240, 264);
  planche("fonderie-mecha-dos", 240, 264);
  planche("fonderie-commandes", 34, 48);
  planche("fonderie-ouvrier", 112, 84);
  planche("fonderie-garde", 112, 84);
  planche("fonderie-drone", 84, 72);
  planche("fonderie-tourelle", 88, 84);
  planche("fonderie-bras", 170, 300);
  planche("fonderie-verin", 150, 230);
  planche("fonderie-objets", 72, 72);
  planche("fonderie-vapeur", 72, 72);
  planche("fonderie-onde", 300, 150);
  planche("fonderie-boulet", 24, 24);
  planche("fonderie-coeur", 264, 260);
  planche("fonderie-dalles", 80, 84);
  planche("fonderie-vanne", 96, 104);
  planche("fonderie-tourne", 64, 64);
  planche("fonderie-artere", 250, 190);
  planche("fonderie-jet", 72, 170);
  planche("fonderie-lave", 110, 210);
  planche("fonderie-tuyau", 130, 60);
  planche("fonderie-chiffres", 40, 50);
  planche("stanley-armes", 70, 32);
  planche("stanley-balle", 20, 10);
  planche("stanley-roquette", 32, 16);
  planche("parachute", 72, 80);
  for (const nom of ["anubis-corps", "anubis-chute", "anubis-ruee", "anubis-charge", "anubis-epuise"]) planche(nom, 280, 236);
  planche("joueur-malmene", 64, 64);
  planche("anubis-rage", 210, 177);
  planche("anubis-sable", 64, 72);
  planche("anubis-soleil", 240, 240);
  planche("anubis-bouclier", 180, 180);
  planche("anubis-ankh", 30, 40);
  planche("anubis-ankh-geant", 120, 150);
  planche("anubis-membres", 150, 150);
  planche("nekharos-tombeau", 216, 92);
  for (const numero of [0, 1]) planche("scorpion-" + numero, 932, 510);
  planche("scorpion-trou", 200, 110);
  planche("scorpion-gerbe", 160, 150);
  planche("scorpion-grande-gerbe", 240, 230);
  planche("scorpion-poussiere", 40, 32);
  planche("scorpion-motte", 16, 16);
  planche("scorpion-fissure", 200, 110);
  planche("scorpion-eboulis", 128, 96);
  for (const nom of fichiersQueue()) chargement.image(nom, "assets/images/" + nom + ".png");
  for (const nom of imagesDesert()) chargement.image(nom + "-nuit", "assets/images/" + nom + "-nuit.png");
  planche("nid-feuillage", 128, 112);
  planche("nid-branches", 52, 40);
  // Ces animations sont rangées sans vide dans plusieurs planches : preparerPlanches y retrouve chaque image.
  for (const [nom, { planches }] of Object.entries(PREDATEUR_PLANCHES)) {
    for (let i = 0; i < planches; i++) chargement.image(nom + "-" + i, "assets/images/" + nom + "-" + i + ".png");
  }
  planche("predateur-rocher", 72, 60);
  planche("predateur-debris", 22, 22);
  planche("sphinx-patte", 76, 118);
  planche("sphinx-piques", 20, 30);
  planche("sphinx-tete", 54, 39);
  planche("sphinx-debris", 22, 22);
  for (const type of bestiaire) {
    if (!["rat", "colosse", "tireur", "fantassin"].includes(type.image)) {
      const grandFormat = type.melee || ["chevalier", "archer", "lanceur"].includes(type.image);
      const largeur = grandFormat || type.image === "gobelin" ? 80 : 48;
      planche(type.image, largeur, grandFormat ? 72 : 44);
    }
  }
  planche("rat", 56, 44, "rat-course");
  planche("colosse", 56, 44, "colosse-marche");
  planche("tireur", 40, 36, "tireur-marche");
  planche("fantassin", 64, 36);
  for (const nom of ["joueur-attente", "joueur-marche", "joueur-course", "joueur-marche-sans-bras", "joueur-course-sans-bras", "joueur-dash-sans-bras"]) {
    planche(nom, 32, 48);
  }
  planche("joueur-bras", 44, 44);
  planche("joueur-second-bras", 44, 44);
  planche("entaille", 65, 116);
  planche("grande-entaille", 76, 152);
  planche("souffle-batte", 65, 116);
  planche("souffle-batte-final", 76, 152);
}

function retirerToilesIllisibles() {
  // Phaser relit les pixels des toiles recyclées. En file://, Zen peut refuser cette lecture.
  const toiles = Phaser.Display.Canvas.CanvasPool.pool;
  for (let i = toiles.length - 1; i >= 0; i--) {
    if (toiles[i].parent) continue;
    try {
      toiles[i].canvas.getContext("2d").getImageData(0, 0, 1, 1);
    } catch (erreur) {
      if (erreur.name !== "SecurityError") throw erreur;
      toiles.splice(i, 1);
    }
  }
}

function create(options) {
  // Prépare une nouvelle partie et le retour au menu principal.
  retirerToilesIllisibles();
  this.coop = options.coop || null;
  this.autre = null;
  this.membres = null;
  this.centreDuo = null;
  this.vueInvite = null;
  preparerPause(this);
  this.boss = null;
  this.bossDemo = options.bossDemo;
  this.chevalierDemo = this.bossDemo === "ouvrir-chevalier-demo";
  this.prairie = this.add.tileSprite(0, 0, this.scale.width, this.scale.height, solInitial(this.bossDemo));
  this.prairie.setOrigin(0).setScrollFactor(0).setDepth(-3);
  this.estMort = false;
  this.tempsSurvie = 0;
  this.totalEliminations = 0;
  preparerSonsCombat(this);
  preparerSonsChevalier(this);
  preparerMusiquesPartie(this);
  preparerSonSynchronise(this, sonParadoxe);
  for (const son of sonsAttaques) preparerSonSynchronise(this, son);
  preparerSonSynchronise(this, sonsCombat.spinoCri);
  preparerSonSynchronise(this, sonsCombat.spinoMue);
  preparerSonSynchronise(this, sonsCombat.spinoRage);
  for (const nom of ["nekhCri", "nekhAppel", "nekhVent", "nekhTombe", "nekhMue", "nekhPouls", "nekhFissure", "nekhBrise"]) {
    preparerSonSynchronise(this, sonsCombat[nom]);
  }
  creerTexturesArmes(this);
  preparerJoueur(this);
  preparerCompetences(this);
  preparerActives(this);
  preparerUniques(this);
  preparerExperience(this);
  creerMarche(this);
  creerLame(this);
  if (this.coop) preparerDuo(this);
  preparerEnnemis(this, options.enfer);
  preparerCartes(this);
  preparerDecors(this);
  if (!this.coop) lancerChuteTemporelle(this);

  this.events.on("postupdate", terminerImage, this);
  if (this.coop) this.events.on("postupdate", transmettrePartie, this);
  this.events.once("shutdown", () => {
    // Une nouvelle partie réutilise la scène. Ne garder ni les anciens rappels ni leur texture.
    this.events.off("postupdate", terminerImage, this);
    this.scale.off("resize", adapterEcran, this);
    this.textures.remove("effets-actifs");
  });
}

function creerCombattant(scene) {
  // Chaque personnage possède ses animations, ses armes et sa propre recharge de dash.
  scene.joueur = scene.add.sprite(0, 0, "joueur-attente");
  scene.joueur.setScale(2);
  scene.joueur.pvMax = 100;
  scene.invincibleTerminal = false;
  scene.joueur.pv = 100;
  scene.joueur.prochainDegat = 0;
  scene.joueur.anims.create({
    key: "attente",
    frames: "joueur-attente",
    duration: 1280, // En millisecondes, pour les 16 images.
    repeat: -1,
  });
  scene.joueur.play("attente");
  creerEpee(scene);
  preparerArmes(scene);
  scene.touches = touchesJoueur(scene);
  scene.rechargeDash = 4000; // En millisecondes.
  scene.prochainDash = 0;
  scene.dashRestant = 0;
}

function touchesJoueur(scene) {
  // Les deux navigateurs utilisent les mêmes commandes.
  return scene.input.keyboard.addKeys("Z,Q,S,D,UP,LEFT,DOWN,RIGHT,SHIFT,F");
}

function preparerJoueur(scene) {
  // La caméra et les indicateurs suivent le premier personnage dès la première image.
  // Hors démo, un coffre propose l’arme de départ après la chute d’arrivée.
  scene.armeDepart = scene.bossDemo ? tirerArmeDepart() : null;
  creerCombattant(scene);
  scene.cameras.main.startFollow(scene.joueur);
  adapterEcran.call(scene);
  dessinerBarreVie(scene.joueur);
  scene.scale.on("resize", adapterEcran, scene);
}

function preparerEnnemis(scene, enfer) {
  // Crée les listes de combat et lance la première vague ou la horde selon le mode.
  function creerImpact(nom, nombreImages, duree) {
    // Phaser conserve ces animations entre deux parties.
    if (scene.anims.exists(nom)) return;
    scene.anims.create({
      key: nom,
      frames: scene.anims.generateFrameNumbers(nom, { start: 0, end: nombreImages - 1 }),
      duration: duree,
    });
  }

  scene.grilleHorde = null;
  scene.ennemis = [];
  scene.projectiles = [];
  scene.nombresDegats = [];
  for (const type of bestiaire) {
    const cle = "mort-" + type.image;
    if (scene.anims.exists(cle)) continue;
    // Les seize dernières images de chaque planche forment la mort de cette espèce.
    const fin = scene.textures.get(type.image).getFrameNames().length - 1;
    scene.anims.create({
      key: cle,
      frames: scene.anims.generateFrameNumbers(type.image, { start: fin - 15, end: fin }),
      duration: 480,
    });
  }
  creerImpact("coup-chevalier", 8, 240);
  creerImpact("coup-bouclier", 8, 240);
  creerImpact("explosion-tank", 10, 420);
  creerImpact("impact-mammouth", 12, 450);

  scene.telegraphes = scene.add.graphics().setDepth(1);
  scene.enfer = enfer;
  scene.tempsEnfer = 0;
  scene.indicateurVague = document.getElementById("vague");
  scene.chronoVague = document.getElementById("chrono-vague");
  scene.alerteVague = document.getElementById("alerte-vague");
  scene.chronoVague.hidden = true;
  scene.alerteVague.hidden = true;
  if (scene.enfer) {
    scene.vague = null;
    scene.indicateurVague.textContent = "Mode Enfer";
    for (let i = 0; i < 100; i++) {
      ajouterEnnemiEnfer(scene);
    }
    scene.prochainSpawnEnnemi = 1000;
  } else {
    scene.mondes = scene.bossDemo ? [epoquesDemos[scene.bossDemo]] : [];
    if (!scene.coop) preparerTerminal(scene);
    commencerVague(scene, 1);
    if (scene.bossDemo) demarrerBoss(scene);
  }
}

function terminerImage(temps, delta) {
  // Phaser a fini les déplacements. Cet ordre garde les armes, les effets et le corps au même endroit.
  if (this.coop && !this.coop.pret) return;
  if (this.pauseImpact > 0 && !this.estMort) {
    delta -= this.pauseImpact;
    if (delta <= 0) return;
  }
  if (this.lots?.[0]?.type === "depart" && !this.chuteTemporelle) {
    // Le combat attend l’arme de départ. Le joueur est déjà dessiné derrière le coffre, les mains vides.
    dessinerCombattant(this, delta);
    if (this.autre) dessinerCombattant(this.autre, delta);
    return ouvrirRecompenseArme(this);
  }
  if (this.cartes && !this.estMort) avancerCartes(this, delta);
  if (!this.estMort) animerDecors(this, delta);
  this.etincelles.clear();
  // Pendant le gros plan d’une compétence unique, seul le joueur est dessiné.
  if (this.ultime?.phase === "gros-plan") return dessinerUnique(this, delta);
  if (!this.estMort && !this.rembobinage && !this.chuteTemporelle) {
    this.trace.clear();
    if (!this.joueur.aTerre) {
      // Une compétence unique remplace le combo le temps de son attaque.
      if (!this.ultime || this.ultime.libre) animerEpee(this, delta);
      animerArmes(this, delta);
    }
    dessinerUnique(this, delta);
    if (this.autre) animerPartenaire(this.autre, delta);
    dessinerTirs(this);
    animerImpacts(this, delta);
  }
  if (this.flashs?.length) animerFlashs(this, delta);
  // Après le dernier sort, effacer le calque une dernière fois pour enlever aussi le décompte.
  if (this.sorts.length || this.effetsActifs.visible) {
    this.effetsActifs.setVisible(this.sorts.length > 0);
    dessinerActives(this);
  }
  // Même après la mort du joueur, les derniers nombres finissent de s’effacer.
  animerDegats(this, delta);
  // Pendant la chute d’arrivée, seule la silhouette qui tombe représente le joueur.
  if (this.estMort || this.chuteTemporelle) return;
  if (this.revelerLot && !document.querySelector("dialog[open]")) return ouvrirRecompenseArme(this);

  ramasserCristaux(this, delta);
  if (!this.joueur.aTerre) dessinerCombattant(this, delta);
}

function dessinerCombattant(scene, delta) {
  // Accorde les bras, les jambes et la lame à la même posture.
  animerMarche(scene.joueur);
  const posture = choisirPosture(scene, scene.rembobinage ? delta : 0);
  if (scene.coop) scene.corpsJoueur.posture = posture;
  if (scene.joueur.enDash) laisserSilhouette(scene, posture);
  dessinerCorps(scene, posture);
  tenirLame(scene, posture);
  animerEntailles(scene);
}

function animerCercle(scene, x, y, debut, fin, couleur) {
  // Montre la portée de l’explosion ou de l’attraction puis retire le cercle.
  const cercle = scene.add.circle(x, y, 1).setStrokeStyle(3, couleur);
  cercle.setRadius(debut);
  scene.tweens.add({
    targets: cercle, radius: fin, alpha: 0, duration: 250,
    onComplete() {
      // Libère le dessin à la fin de l’effet.
      cercle.destroy();
    },
  });
}

function update(temps, delta) {
  // Phaser appelle cette fonction une fois par image de jeu, hors pause.
  if (this.estMort || (this.coop && !this.coop.pret)) return;
  // Conserve la fraction de l’image qui suit la reprise, même sur un écran lent.
  this.pauseImpact = Math.min(delta, this.arretImpact || 0);
  if (this.pauseImpact > 0) {
    this.arretImpact -= this.pauseImpact;
    this.dureePauses += this.pauseImpact;
    delta -= this.pauseImpact;
    if (delta <= 0) return;
  }
  // Une compétence unique peut figer tout le combat pendant son gros plan.
  if (this.ultime && avancerUnique(this, delta, temps - (this.dureePauses || 0))) return;
  // Les échéances utilisent l’horloge corrigée des pauses. La survie repart de zéro à chaque partie.
  temps -= this.dureePauses || 0;
  this.tempsSurvie += delta;
  if (this.orage) avancerOrage(this, delta);
  avancerPassifs(this, delta);
  if (this.autre) avancerPassifs(this.autre, delta);

  const etatBoss = this.boss?.etat;
  const bossBloque = etatBoss === "arrivee" || etatBoss === "demarrage" || etatBoss === "enrage" || Boolean(this.boss?.cinematique);
  const joueurBloque = bossBloque || this.chuteTemporelle;
  const { x, y } = lireDirection(this.touches);
  actualiserDash(this, temps, x, y, joueurBloque || this.boss?.aBord || this.joueur.pv <= 0 || Boolean(this.ultime && !this.ultime.libre));
  if (this.autre) preparerMouvementDuo(this, temps, joueurBloque);
  avancerApparitions(this, delta);
  if (this.vague) afficherChronoVague(this);

  if (this.equipees) {
    avancerActives(this, delta);
    // Le sort a déjà replacé les personnages sur leur trajet passé. Ne pas les déplacer deux fois.
    if (this.rembobinage) {
      this.grilleHorde = null;
      animerEnnemis(this.ennemis, this.joueur);
      positionnerPrairie(this);
      return;
    }
  }
  // Pendant l’arrêt du temps, le joueur traverse la foule sans la pousser.
  const grille = preparerCollisions(this);
  const personnages = this.tempsFige ? [] : grille;
  const proches = grille.horde ? actualiserHorde(this, delta, grille) : this.ennemis;
  // Les survivants ne blessent pas le joueur immobilisé par le Colosse ou par sa chute d’arrivée.
  if (joueurBloque) this.joueur.prochainDegat = Math.max(this.joueur.prochainDegat, temps + 1);
  const pvAvantAttaques = this.joueur.pv;
  if (!this.tempsFige) deplacerEnnemis(proches, this.joueur, delta, personnages, this, temps);

  const joueur = this.joueur;
  const enMouvement = x !== 0 || y !== 0;
  if (this.autre) deplacerPartenaire(this, delta, personnages, proches, joueurBloque);
  if (joueur.pv <= 0 && this.autre) {
    joueur.marcheX = joueur.marcheY = 0;
  } else if (this.ultime && !this.ultime.libre) {
    // La compétence unique déplace elle-même le joueur, à travers la foule.
  } else if (!joueurBloque && (enMouvement || this.dashRestant > 0)) {
    avancerJoueur(this, x, y, delta, personnages);
  } else {
    joueur.marcheX = 0;
    joueur.marcheY = 0;
    if (!this.tempsFige) repousserJoueur(joueur, proches, delta, personnages);
  }

  // Chaque appel fait aussi avancer le jeu. Un contact ne doit pas empêcher un projectile de bouger.
  let degatsBoss = false;
  if (this.boss) {
    if (this.autre) this.joueur = cibleDuo(this, this.boss);
    degatsBoss = mettreAJourBoss(this, delta, temps);
    this.joueur = joueur;
    if (!this.autre || this.boss?.nekharos || this.boss?.pilon) cadrerBoss(this, delta);
  }
  animerEnnemis(proches, joueur, delta);
  const degatsContact = verifierContactEnnemis(joueur, proches, temps, this);
  const degatsProjectile = mettreAJourProjectiles(this, delta, temps);
  if (this.autre) {
    verifierContactEnnemis(this.autre.joueur, proches, temps, this);
    actualiserDuo(this, delta, temps, joueurBloque);
  } else if (joueur.pv !== pvAvantAttaques || degatsContact || degatsProjectile || degatsBoss) {
    dessinerBarreVie(joueur);
    if (joueur.pv <= 0) return declencherMort(this);
  }

  positionnerPrairie(this);
}

if (window.Phaser) {
  new Phaser.Game({
    type: Phaser.CANVAS,
    parent: "jeu",
    scale: { mode: Phaser.Scale.RESIZE },
    backgroundColor: "#509e4e",
    pixelArt: true,
    // Sans cette option, le navigateur bloque les images quand la page est ouverte en file://.
    loader: { imageLoadType: "HTMLImageElement" },
    scene: [
      { key: "menu", create: creerMenu },
      { key: "infini", preload, create, update },
      { key: "invite", preload, create: creerInvite, update: jouerInvite },
    ],
  });
} else {
  document.querySelector("#aide").textContent =
    "Phaser indisponible. Vérifiez votre connexion et rechargez la page.";
}
