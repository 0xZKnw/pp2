const seuilCourse = 0.3; // Le personnage court à partir de 30 % de vitesse en plus.

function adapterEcran() {
  // Adapte le terrain et repositionne les indicateurs quand la fenêtre change de taille.
  const largeur = this.scale.width;
  const hauteur = this.scale.height;
  this.indicateurDash.setPosition(largeur - 16, hauteur - 36);
  placerBarreArmes(this);
  this.barreVie.setPosition(20, hauteur - 42);
  this.prairie.setSize(largeur, hauteur);
  positionnerPrairie(this);
}

function placerBarreArmes(scene) {
  // Réserve la place des trois raccourcis quand la collection déborde de la barre.
  const largeur = scene.scale.width;
  const hauteur = scene.scale.height;
  const margeArmes = largeur <= 700 ? 150 : 92;
  const centre = largeur / 2;
  const disponible = largeur - (largeur > 620 ? 212 : 12);
  const taille = scene.armesPossedees.length * 32;
  const echelle = Math.min(1, disponible / taille);
  scene.inventaireArmes.setPosition(largeur > 620 ? centre - 100 : centre, hauteur - margeArmes);
  scene.inventaireArmes.setScale(echelle);
  document.querySelector("#actives").style.setProperty("--demi-armes", Math.ceil(taille * echelle / 2) + "px");
}

function positionnerPrairie(scene) {
  // La caméra suit le joueur. Le coin supérieur gauche donne le point de départ du motif.
  const prairie = scene.prairie;
  prairie.tilePositionX = Math.round(scene.joueur.x - prairie.width / 2);
  prairie.tilePositionY = Math.round(scene.joueur.y - prairie.height / 2);
}

function preload() {
  // Charge les personnages, le sol, les cristaux et l’épée.
  this.load.spritesheet("explosion-tank", "assets/images/explosion-tank.png", { frameWidth: 36, frameHeight: 36 });
  this.load.spritesheet("rat", "assets/images/rat-course.png", { frameWidth: 56, frameHeight: 44 });
  this.load.spritesheet("colosse", "assets/images/colosse-marche.png", { frameWidth: 56, frameHeight: 44 });
  this.load.spritesheet("tireur", "assets/images/tireur-marche.png", { frameWidth: 40, frameHeight: 36 });
  this.load.image("prairie", "assets/images/prairie.png");
  this.load.image("cristal", "assets/images/cristal.png");
  this.load.image("cristal-jaune", "assets/images/cristal-jaune.png");
  this.load.spritesheet("joueur-marche", "assets/images/joueur-marche.png", {
    frameWidth: 32,
    frameHeight: 48,
  });
}

function chargerMenu() {
  // Le portail et les parties réutilisent les mêmes planches de pixels.
  if (this.textures.exists("epee")) return;
  this.load.image("epee", "assets/images/epee.png");
  this.load.spritesheet("joueur-attente", "assets/images/joueur-attente.png", {
    frameWidth: 32,
    frameHeight: 48,
  });
  this.load.spritesheet("joueur-course", "assets/images/joueur-course.png", {
    frameWidth: 32,
    frameHeight: 48,
  });
}

function create(options) {
  // Prépare une nouvelle partie et le retour au menu principal.
  preparerPause(this);
  this.prairie = this.add.tileSprite(0, 0, this.scale.width, this.scale.height, "prairie");
  this.prairie.setOrigin(0).setScrollFactor(0).setDepth(-3);
  this.joueur = this.add.sprite(0, 0, "joueur-attente");
  this.joueur.setScale(2);
  this.joueur.pvMax = 100;
  this.joueur.pv = 100;
  this.joueur.prochainDegat = 0;
  this.estMort = false;
  this.tempsSurvie = 0;
  this.totalEliminations = 0;
  this.joueur.anims.create({
    key: "attente",
    frames: "joueur-attente",
    duration: 1280, // En millisecondes, pour les 16 images.
    repeat: -1,
  });
  this.joueur.play("attente");
  creerEpee(this);
  preparerArmes(this);
  this.touches = this.input.keyboard.addKeys("Z,Q,S,D,UP,LEFT,DOWN,RIGHT,SHIFT");
  this.rechargeDash = 4000; // En millisecondes.
  this.prochainDash = 0;
  this.dashRestant = 0;
  this.indicateurDash = creerIndicateurDash(this);
  this.barreVie = this.add.graphics();
  this.barreVie.setScrollFactor(0).setDepth(10);
  this.cameras.main.startFollow(this.joueur);
  adapterEcran.call(this);
  dessinerBarreVie(this.barreVie, this.joueur.pv, this.joueur.pvMax);
  this.scale.on("resize", adapterEcran, this);
  this.events.once("shutdown", () => {
    // Ne plus redimensionner la prairie de la partie quittée lors d’un redimensionnement.
    this.scale.off("resize", adapterEcran, this);
  });
  preparerCompetences(this);
  preparerActives(this);
  preparerExperience(this);
  creerMarche(this);
  this.ennemis = [];
  this.projectiles = [];
  // Les impacts partagent la même animation, même après une nouvelle partie.
  if (!this.anims.exists("explosion-tank")) {
    this.anims.create({
      key: "explosion-tank",
      frames: this.anims.generateFrameNumbers("explosion-tank", { start: 0, end: 9 }),
      duration: 420,
    });
  }
  this.telegraphes = this.add.graphics().setDepth(1);
  this.enfer = options.enfer;
  this.tempsEnfer = 0;
  const nombreInitial = this.enfer ? 100 : 4;
  for (let i = 0; i < nombreInitial; i++) {
    ajouterEnnemi(this);
  }
  this.delaiSpawnEnnemis = 2000;
  this.prochainSpawnEnnemi = this.enfer ? 1000 : this.delaiSpawnEnnemis;
}

// Dessine la barre de vie du joueur en bas à gauche de l’écran.
function dessinerBarreVie(barre, pv, pvMax) {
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
  // Fige la partie avant de lire les statistiques finales.
  scene.estMort = true;
  scene.joueur.anims.stop();
  scene.joueur.setTint(0x777777);
  scene.scene.pause();
  afficherFinPartie(scene);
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
    for (let i = scene.ennemis.length - 1; i >= 0; i--) {
      const ennemi = scene.ennemis[i];
      if (Math.hypot(ennemi.x - joueur.x, ennemi.y - joueur.y) <= 200) {
        blesserEnnemi(ennemi, 100, scene);
      }
    }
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

function update(temps, delta) {
  // Les échéances du dash et des ennemis excluent les pauses manuelles.
  temps -= this.dureePauses || 0;
  // Déplace le joueur selon les touches, ses compétences et le temps écoulé.
  if (this.estMort) {
    return;
  }
  // Phaser n’appelle pas update pendant la pause ou les choix de compétences.
  this.tempsSurvie += delta;

  const touches = this.touches;
  let x = 0;
  let y = 0;
  if (touches.D.isDown || touches.RIGHT.isDown) {
    x++;
  }
  if (touches.Q.isDown || touches.LEFT.isDown) {
    x--;
  }
  if (touches.S.isDown || touches.DOWN.isDown) {
    y++;
  }
  if (touches.Z.isDown || touches.UP.isDown) {
    y--;
  }
  const demandeDash = Phaser.Input.Keyboard.JustDown(touches.SHIFT);
  const enMouvement = x !== 0 || y !== 0;
  if (demandeDash && enMouvement && temps >= this.prochainDash) {
    this.dashX = x;
    this.dashY = y;
    this.dashRestant = 120 + 60 * (this.competences["Dash prolongé"] || 0);
    this.rechargeDash = 4000 / (1 + 0.25 * (this.competences["Recharge rapide"] || 0));
    this.prochainDash = temps + this.rechargeDash;
    effetsDash(this);
  }

  const progression = 1 - (this.prochainDash - temps) / this.rechargeDash;
  dessinerRecharge(this.indicateurDash, progression);
  if (this.enfer) {
    avancerEnfer(this, delta);
  } else if (this.tempsSurvie >= this.prochainSpawnEnnemi) {
    renforcerInfini(this);
  }
  if (this.equipees) {
    avancerActives(this, delta);
    if (this.rembobinage) {
      animerEnnemis(this.ennemis, this.joueur);
      positionnerPrairie(this);
      return;
    }
  }
  // Pendant l’arrêt du temps, le joueur traverse la foule sans la pousser.
  const personnages = this.tempsFige ? [] : this.ennemis.concat(this.joueur);
  if (!this.tempsFige) deplacerEnnemis(this.ennemis, this.joueur, delta, personnages, this, temps);

  const joueur = this.joueur;
  if (this.dashRestant > 0 && this.competences.Esquive) {
    joueur.prochainDegat = Math.max(joueur.prochainDegat, temps + 1);
  }
  if (enMouvement || this.dashRestant > 0) {
    avancerJoueur(this, x, y, delta, personnages);
  } else {
    joueur.marcheX = 0;
    joueur.marcheY = 0;
    if (!this.tempsFige) repousserJoueur(joueur, this.ennemis, delta, personnages);
  }

  animerEnnemis(this.ennemis, joueur);
  const degatsContact = verifierContactEnnemis(joueur, this.ennemis, temps, this);
  const degatsProjectile = mettreAJourProjectiles(this, delta, temps);
  if (degatsContact || degatsProjectile) {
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
      { key: "menu", preload: chargerMenu, create: creerMenu, update: animerMenu },
      { key: "infini", preload, create, update },
    ],
  });
} else {
  document.querySelector("#aide").textContent =
    "Phaser indisponible. Vérifiez votre connexion et rechargez la page.";
}
