// Lire dans cet ordre : create prépare la scène, update applique les règles, terminerImage synchronise les dessins.
const seuilCourse = 0.3; // Le personnage court à partir de 30 % de vitesse en plus.

function adapterEcran() {
  // Adapte le terrain et repositionne les indicateurs quand la fenêtre change de taille.
  const largeur = this.scale.width;
  const hauteur = this.scale.height;
  this.indicateurDash.setPosition(largeur - 16, hauteur - 36);
  // Sur les petits écrans, la barre d’expérience remonte de 58 pixels.
  const margeArmes = largeur <= 700 ? 150 : 92;
  const centre = largeur / 2;
  this.inventaireArmes.setPosition(largeur > 620 ? centre - 100 : centre, hauteur - margeArmes);
  this.inventaireArmes.setScale(Math.min(1, (largeur - 12) / 352));
  this.barreVie.setPosition(20, hauteur - 42);
  this.prairie.setSize(largeur, hauteur);
  positionnerPrairie(this);
  adapterHudBoss(this);
}

function positionnerPrairie(scene) {
  // La caméra suit le joueur. Le coin supérieur gauche donne le point de départ du motif.
  const prairie = scene.prairie;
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
    "joueur-genou", "epine-spinosaure", "brume-spinosaure",
  ];
  for (const epoque of epoquesCartes) images.push("sol-" + epoque);
  for (const nom of images) chargement.image(nom, "assets/images/" + nom + ".png");
  const modeles = new Map();
  for (const arme of catalogueArmes) modeles.set(arme.double ? arme.modele : arme.id, fichierImageArme(arme));
  for (const [cle, fichier] of modeles) chargement.image(cle, fichier);

  planche("decors", 64, 64);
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
  planche("mammouth-alpha-defaite", 112, 96);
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
  planche("stanley-armes", 70, 32);
  planche("stanley-balle", 20, 10);
  planche("stanley-roquette", 32, 16);
  planche("parachute", 72, 80);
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
  for (const nom of ["joueur-attente", "joueur-marche-sans-bras", "joueur-course-sans-bras", "joueur-dash-sans-bras"]) {
    planche(nom, 32, 48);
  }
  planche("joueur-bras", 44, 44);
  planche("joueur-second-bras", 44, 44);
  planche("entaille", 65, 116);
  planche("grande-entaille", 76, 152);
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
  preparerSonSynchronise(this, sonParadoxe);
  preparerSonSynchronise(this, sonsCombat.spinoCri);
  preparerSonSynchronise(this, sonsCombat.spinoMue);
  preparerSonSynchronise(this, sonsCombat.spinoRage);
  creerTexturesArmes(this);
  preparerJoueur(this);
  preparerCompetences(this);
  preparerActives(this);
  preparerExperience(this);
  creerMarche(this);
  creerLame(this);
  preparerEnnemis(this, options.enfer);
  preparerCartes(this);
  preparerDecors(this);
  lancerChuteTemporelle(this);

  this.events.on("postupdate", terminerImage, this);
  this.events.once("shutdown", () => {
    // Une nouvelle partie réutilise la scène. Ne garder ni les anciens rappels ni leur texture.
    this.events.off("postupdate", terminerImage, this);
    this.scale.off("resize", adapterEcran, this);
    this.textures.remove("effets-actifs");
  });
}

function preparerJoueur(scene) {
  // La caméra et les indicateurs ont besoin du joueur et de son équipement dès la première image.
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
  scene.touches = scene.input.keyboard.addKeys("Z,Q,S,D,UP,LEFT,DOWN,RIGHT,SHIFT");
  scene.rechargeDash = 4000; // En millisecondes.
  scene.prochainDash = 0;
  scene.dashRestant = 0;
  scene.indicateurDash = creerIndicateurDash(scene);
  scene.barreVie = scene.add.graphics();
  scene.barreVie.setScrollFactor(0).setDepth(11);
  scene.cameras.main.startFollow(scene.joueur);
  adapterEcran.call(scene);
  dessinerBarreVie(scene.barreVie, scene.joueur.pv, scene.joueur.pvMax);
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
    preparerTerminal(scene);
    commencerVague(scene, 1);
    if (scene.bossDemo) {
      demarrerBoss(scene);
    }
  }
}

function terminerImage(temps, delta) {
  // Phaser a fini les déplacements. Cet ordre garde les armes, les effets et le corps au même endroit.
  if (this.pauseImpact > 0 && !this.estMort) {
    delta -= this.pauseImpact;
    if (delta <= 0) return;
  }
  if (this.cartes && !this.estMort) avancerCartes(this, delta);
  if (!this.estMort) animerDecors(this, delta);
  this.etincelles.clear();
  if (!this.estMort && !this.rembobinage && !this.chuteTemporelle) {
    this.trace.clear();
    animerEpee(this, delta);
    animerArmes(this, delta);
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
  if (this.revelerLot && !document.querySelector("dialog[open]")) {
    ouvrirRecompenseArme(this);
    return;
  }

  ramasserCristaux(this, delta);
  animerMarche(this.joueur);
  const posture = choisirPosture(this, this.rembobinage ? delta : 0);
  if (this.joueur.enDash) laisserSilhouette(this, posture);
  dessinerCorps(this, posture);
  tenirLame(this, posture);
  animerEntailles(this);
}

function dessinerBarreVie(barre, pv, pvMax) {
  // Dessine la barre de vie du joueur en bas à gauche de l’écran.
  barre.clear();
  const largeur = 160;
  const hauteur = 16;
  const ratio = Math.max(0, pv / pvMax);

  barre.fillStyle(0x181818);
  barre.fillRect(0, 0, largeur, hauteur);
  barre.fillStyle(0xe04f4f);
  barre.fillRect(2, 2, (largeur - 4) * ratio, hauteur - 4);
  barre.lineStyle(2, 0xbcbcbc);
  barre.strokeRect(0, 0, largeur, hauteur);
}

function declencherMort(scene) {
  // Arrête le combat et le chronomètre, mais laisse Phaser animer la chute.
  if (scene.estMort) return;
  scene.estMort = true;
  sonParadoxe.pause();
  const joueur = scene.joueur;
  joueur.anims.stop();
  // Le zoom sur la chute ne doit pas figer une frappe ou un tir devant le personnage.
  scene.trace.clear();
  scene.etincelles.clear();
  for (const objet of scene.armesActives) {
    objet.image.setVisible(false);
    objet.garde?.setVisible(false);
  }
  for (const image of [...scene.fantomes, ...scene.tirsAllies, ...scene.entailles]) image.setVisible(false);

  function terminer() {
    // Rétablit les commandes pour la prochaine partie et ouvre le bilan.
    scene.scene.pause();
    partie.inert = false;
    afficherFinPartie(scene);
  }

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    jouerSon(sonImpactSol);
    terminer();
    return;
  }

  partie.inert = true;
  jouerSon(sonChute);
  const camera = scene.cameras.main;
  camera.setFollowOffset(0, 0);
  camera.stopFollow();
  camera.centerOn(joueur.x, joueur.y);
  camera.zoomTo(Math.min(3.5, camera.width / 165, camera.height / 180), 650, "Sine.easeInOut");
  for (const objet of scene.children.list) {
    // Garde le terrain, mais retire les indicateurs fixes pendant le zoom.
    if (objet.scrollFactorX === 0 && objet !== scene.prairie) objet.setVisible(false);
    if (objet.anims) objet.anims.pause();
  }
  scene.epee.setVisible(false);
  scene.bras.setVisible(false);
  scene.secondBras.setVisible(false);
  scene.corpsJoueur.setVisible(false);
  if (scene.lameJumelle) scene.lameJumelle.setVisible(false);
  const voile = scene.add.rectangle(joueur.x, joueur.y, camera.width * 2, camera.height * 2, 0x100b32)
    .setDepth(20).setAlpha(0);
  scene.tweens.add({ targets: voile, alpha: .76, duration: 750 });
  const sens = joueur.flipX ? -1 : 1;
  const ombre = scene.add.ellipse(joueur.x, joueur.y + 46, 54, 12, 0x090621, .65).setDepth(21);
  scene.tweens.add({ targets: ombre, delay: 650, duration: 380, scaleX: 2, x: joueur.x + sens * 14 });

  // Deux découpes de la même image pivotent à la ceinture, à la ligne 32 sur 48.
  joueur.setVisible(false);
  const corps = scene.add.container(joueur.x, joueur.y + 16).setDepth(22);
  corps.setScale(sens, 1);
  const jambes = scene.add.image(0, -16, "joueur-attente").setScale(2).setCrop(0, 32, 32, 16);
  const buste = scene.add.image(0, 0, "joueur-attente").setScale(2).setCrop(1, 0, 31, 34);
  buste.setOrigin(.5, 32 / 48);
  corps.add([jambes, buste]);
  // Le buste se penche avant que les jambes ne cèdent.
  scene.tweens.chain({
    targets: buste,
    tweens: [
      { angle: -12, duration: 180, ease: "Quad.easeOut" },
      { angle: 26, duration: 470, ease: "Sine.easeInOut" },
      { angle: 0, duration: 380, ease: "Quad.easeIn" },
    ],
  });
  scene.tweens.chain({
    targets: corps,
    tweens: [
      { delay: 650, angle: 90, y: joueur.y + 25, duration: 380, ease: "Quad.easeIn",
        onComplete: () => {
          // Synchronise le choc avec la poussière, même si le jeu ralentit.
          jouerSon(sonImpactSol);
          poussiereImpact(scene, joueur.x + sens * 14, joueur.y + 45);
        } },
      { angle: 85, y: joueur.y + 21, duration: 85, ease: "Quad.easeOut" },
      { angle: 90, y: joueur.y + 25, duration: 110, ease: "Quad.easeIn" },
      { alpha: .55, duration: 650 },
    ],
    onComplete: terminer,
  });
}

function poussiereImpact(scene, x, y) {
  // Soulève quelques pixels de poussière des deux côtés du corps à l'impact.
  for (const sens of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const grain = scene.add.rectangle(x + sens * (30 + i * 3), y, 3, 3, 0xffdaa4).setDepth(23);
      scene.tweens.add({
        targets: grain, x: grain.x + sens * (8 + i * 3), y: y - 5 - (i * 7) % 17,
        alpha: 0, duration: 380, ease: "Quad.easeOut",
      });
    }
  }
}

function annoncerVague(scene, numero) {
  // Réserve la grande annonce dorée aux multiples de dix.
  scene.children.getByName("annonce-vague")?.destroy();
  const palier = numero % 10 === 0;
  if (!scene.cartes || carteDeVague(scene.vague) === scene.cartes.epoque) {
    sonVague(scene.sound.context, palier);
  }
  const largeur = scene.scale.width;
  const taille = palier ? Math.min(96, Math.floor(largeur / 6)) : Math.min(56, Math.floor(largeur / 9));
  const titre = scene.add.text(largeur / 2, scene.scale.height * 0.3, "VAGUE " + numero, {
    font: taille + 'px "Jersey 10", monospace',
    color: palier ? "#ffcd56" : "#fff6db", stroke: "#181335", strokeThickness: palier ? 6 : 4,
  });
  titre.setName("annonce-vague").setOrigin(0.5).setScrollFactor(0).setDepth(9);
  const echelle = Math.min(1, largeur * 0.85 / titre.width);
  titre.setScale(echelle);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    titre.setScale(echelle * 0.65);
    scene.tweens.add({ targets: titre, scale: echelle, duration: 260, ease: "Back.Out" });
  }
  scene.tweens.add({
    targets: titre, alpha: 0, delay: palier ? 1050 : 650, duration: 300,
    onComplete() {
      // Retire le texte une fois le fondu terminé.
      titre.destroy();
    },
  });
}

function creerIndicateurDash(scene) {
  // Regroupe le fond et les deux libellés pour les garder fixes à l’écran.
  const indicateur = scene.add.container(0, 0).setScrollFactor(0).setDepth(10);
  const fond = scene.add.rectangle(-64, 0, 136, 48, 0x181335);
  const cadre = scene.add.rectangle(-64, 0, 128, 40, 0x211d51);
  const recharge = scene.add.rectangle(-126, 0, 124, 36, 0x5347a3).setOrigin(0, 0.5);
  const touche = scene.add.rectangle(-95, 0, 50, 24, 0xfff6db);
  const shift = scene.add.text(-95, 0, "Shift", {
    font: '22px "Jersey 10", monospace', color: "#211d51",
  }).setOrigin(0.5);
  const dash = scene.add.text(-36, 0, "DASH", {
    font: '26px "Jersey 10", monospace', color: "#fff6db",
  }).setOrigin(0.5);
  indicateur.add([fond, cadre, recharge, touche, shift, dash]);
  indicateur.recharge = recharge;
  indicateur.cadre = cadre;
  return indicateur;
}

function dessinerRecharge(indicateur, progression) {
  // Remplit le rectangle de gauche à droite et signale que le dash est prêt.
  indicateur.recharge.scaleX = Phaser.Math.Clamp(progression, 0, 1);
  const pret = progression >= 1;
  indicateur.recharge.setFillStyle(pret ? 0x12665c : 0x5347a3);
  indicateur.cadre.setStrokeStyle(2, pret ? 0x78ffdb : 0x9687db);
}

function effetsDash(scene) {
  // Applique les soins et l’explosion à la position de départ du dash.
  const joueur = scene.joueur;
  if (scene.competences.Élan) {
    joueur.pv = Math.min(joueur.pvMax, joueur.pv + 2);
    dessinerBarreVie(scene.barreVie, joueur.pv, joueur.pvMax);
  }
  if (scene.competences.Supernova) {
    animerCercle(scene, joueur.x, joueur.y, 0, 200, 0xffc568);
    blesserDansRayon(scene, joueur, 200, 100);
  }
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

function lireDirection(touches) {
  // Deux touches pour le même sens comptent une seule fois. Droite et gauche s’annulent.
  let x = 0;
  let y = 0;
  if (touches.D.isDown || touches.RIGHT.isDown) x++;
  if (touches.Q.isDown || touches.LEFT.isDown) x--;
  if (touches.S.isDown || touches.DOWN.isDown) y++;
  if (touches.Z.isDown || touches.UP.isDown) y--;
  return { x, y };
}

function actualiserDash(scene, temps, x, y, bossBloque) {
  // L’arrivée et le cri du boss interrompent même un dash commencé à l’image précédente.
  if (bossBloque) scene.dashRestant = 0;
  const demandeDash = !bossBloque && Phaser.Input.Keyboard.JustDown(scene.touches.SHIFT);
  const enMouvement = x !== 0 || y !== 0;
  if (demandeDash && enMouvement && temps >= scene.prochainDash) {
    // La distance est en pixels et la recharge en millisecondes. Ruée modifie seulement la vitesse.
    scene.dashX = x;
    scene.dashY = y;
    scene.dashRestant = 120 + 60 * (scene.competences["Dash prolongé"] || 0);
    scene.rechargeDash = 4000 / (1 + 0.25 * (scene.competences["Recharge rapide"] || 0));
    scene.prochainDash = temps + scene.rechargeDash;
    effetsDash(scene);
    jouerSon(sonDash);
  }
  // Retenu avant le déplacement, qui peut terminer le dash dès cette image.
  scene.joueur.enDash = scene.dashRestant > 0 && !scene.rembobinage;

  const progression = 1 - (scene.prochainDash - temps) / scene.rechargeDash;
  dessinerRecharge(scene.indicateurDash, progression);
}

function afficherChronoVague(scene) {
  // Utilise le temps de jeu pour suspendre le décompte pendant les menus et les pauses.
  const vague = scene.vague;
  const chrono = scene.chronoVague;
  const alerte = scene.alerteVague;
  const reste = scene.prochainSpawnEnnemi - scene.tempsSurvie;
  if (vague.boss || vague.miniBoss || scene.boss || !Number.isFinite(reste)) {
    if (!chrono.hidden) chrono.hidden = true;
    if (!alerte.hidden) alerte.hidden = true;
    return;
  }

  // Arrondit les millisecondes pour éviter une seconde de trop à la première image.
  const secondes = Math.ceil(Math.round(reste) / 1000);
  if (!chrono.hidden && vague.secondesAffichees === secondes) return;
  vague.secondesAffichees = secondes;
  chrono.hidden = false;
  chrono.textContent = Math.floor(secondes / 60) + " : " + String(secondes % 60).padStart(2, "0");

  const prochaine = (vague.numero + 1) % 10;
  let danger = "";
  if (secondes <= 10 && prochaine === 5) danger = "mini-boss";
  if (secondes <= 10 && prochaine === 0) danger = "boss";
  chrono.className = danger;
  alerte.className = danger;

  // Si la carte se vide tôt, le délai peut passer directement de 15 à 3 secondes.
  if (danger && !vague.debutAlerte) vague.debutAlerte = secondes;
  alerte.hidden = !danger || vague.debutAlerte - secondes >= 2;
  if (!alerte.hidden) {
    alerte.textContent = "Il reste " + secondes + " secondes avant le " + danger;
  }
}

function avancerApparitions(scene, delta) {
  // En Enfer les renforts dépendent du temps. En Normal ils dépendent de la vague en cours.
  if (scene.boss) return;
  if (scene.enfer) {
    avancerEnfer(scene, delta);
  } else if (scene.tempsSurvie >= scene.prochainSpawnEnnemi) {
    if (scene.vague.restants.length) {
      // La démo du Colosse reprend sa première vague après le combat.
      faireEntrerVague(scene);
    } else {
      commencerVague(scene, scene.vague.numero + 1);
    }
  }
}

function update(temps, delta) {
  // Phaser appelle cette fonction une fois par image de jeu, hors pause.
  if (this.estMort) return;
  // Conserve la fraction de l’image qui suit la reprise, même sur un écran lent.
  this.pauseImpact = Math.min(delta, this.arretImpact || 0);
  if (this.pauseImpact > 0) {
    this.arretImpact -= this.pauseImpact;
    this.dureePauses += this.pauseImpact;
    delta -= this.pauseImpact;
    if (delta <= 0) return;
  }
  // Les échéances utilisent l’horloge corrigée des pauses. La survie repart de zéro à chaque partie.
  temps -= this.dureePauses || 0;
  this.tempsSurvie += delta;

  const etatBoss = this.boss?.etat;
  const bossBloque = etatBoss === "arrivee" || etatBoss === "demarrage" || etatBoss === "enrage";
  const joueurBloque = bossBloque || this.chuteTemporelle;
  const { x, y } = lireDirection(this.touches);
  actualiserDash(this, temps, x, y, joueurBloque);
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
  if (this.dashRestant > 0 && this.competences.Esquive) {
    joueur.prochainDegat = Math.max(joueur.prochainDegat, temps + 1);
  }
  const enMouvement = x !== 0 || y !== 0;
  if (!joueurBloque && (enMouvement || this.dashRestant > 0)) {
    avancerJoueur(this, x, y, delta, personnages);
  } else {
    joueur.marcheX = 0;
    joueur.marcheY = 0;
    if (!this.tempsFige) repousserJoueur(joueur, proches, delta, personnages);
  }

  // Chaque appel fait aussi avancer le jeu. Un contact ne doit pas empêcher un projectile de bouger.
  let degatsBoss = false;
  if (this.boss) {
    degatsBoss = mettreAJourBoss(this, delta, temps);
    cadrerBoss(this, delta);
  }
  animerEnnemis(proches, joueur, delta);
  const degatsContact = verifierContactEnnemis(joueur, proches, temps, this);
  const degatsProjectile = mettreAJourProjectiles(this, delta, temps);
  if (joueur.pv !== pvAvantAttaques || degatsContact || degatsProjectile || degatsBoss) {
    dessinerBarreVie(this.barreVie, joueur.pv, joueur.pvMax);
    if (joueur.pv <= 0) {
      declencherMort(this);
      return;
    }
  }

  positionnerPrairie(this);
}

function avancerJoueur(scene, x, y, delta, personnages) {
  // Calcule la distance de marche ou de dash et pousse les ennemis devant le joueur.
  const joueur = scene.joueur;
  const sprint = scene.competences.Sprint || 0;
  const vitesse = 240 * (1 + 0.15 * sprint);
  joueur.court = vitesse >= 240 * (1 + seuilCourse);
  let distance = (vitesse * delta) / 1000;
  if (scene.dashRestant > 0) {
    // La vitesse de base du dash est de 1 pixel par milliseconde.
    x = scene.dashX;
    y = scene.dashY;
    const vitesseDash = 1 + 0.25 * (scene.competences.Ruée || 0);
    distance = Math.min(delta * vitesseDash, scene.dashRestant);
    scene.dashRestant -= distance;
  }
  joueur.marcheX = x;
  joueur.marcheY = y;

  // La division évite de gagner de la vitesse en diagonale.
  const pas = distance / Math.hypot(x, y);
  deplacerCarre(joueur, x * pas, y * pas, personnages, true);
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
    ],
  });
} else {
  document.querySelector("#aide").textContent =
    "Phaser indisponible. Vérifiez votre connexion et rechargez la page.";
}
