function adapterEcran() {
  // Couvre la fenêtre avec une marge de grille et garde la recharge en bas à droite.
  const largeur = this.scale.width;
  const hauteur = this.scale.height;
  this.bulleDash.setPosition(largeur - 36, hauteur - 36);
  this.barreVie.setPosition(20, hauteur - 42);
  this.grille.clear();
  this.grille.lineStyle(1, 0x343434);
  const margeX = Math.ceil(largeur / 128) * 64 + 64;
  const margeY = Math.ceil(hauteur / 128) * 64 + 64;
  for (let x = -margeX; x <= margeX; x += 64) {
    this.grille.lineBetween(x, -margeY, x, margeY);
  }
  for (let y = -margeY; y <= margeY; y += 64) {
    this.grille.lineBetween(-margeX, y, margeX, y);
  }
}

function preparerPleinEcran(clavier) {
  // Active le bouton et le raccourci si le navigateur autorise le plein écran.
  const bouton = document.querySelector("#plein-ecran");
  if (!document.fullscreenEnabled) {
    return;
  }
  bouton.hidden = false;
  bouton.onclick = async () => {
    // Agrandit toute la page pour garder le menu accessible pendant la partie.
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      bouton.textContent = "Plein écran refusé · Réessayer (F)";
    }
  };
  document.onfullscreenchange = () => {
    // Actualise aussi le bouton quand Échap ferme le plein écran.
    bouton.textContent = document.fullscreenElement ? "Quitter (F)" : "Plein écran (F)";
  };
  clavier.on("keydown-F", (event) => {
    // Ignore les répétitions et les raccourcis du navigateur.
    if (!event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) {
      bouton.click();
    }
  });
}

function preload() {
  // Charge le cristal, l’épée et les 16 images du personnage.
  this.load.image("cristal", "assets/images/cristal.png");
  this.load.image("epee", "assets/images/epee.png");
  this.load.spritesheet("joueur-attente", "assets/images/joueur-attente.png", {
    frameWidth: 32,
    frameHeight: 48,
  });
}

function create() {
  // Prépare une nouvelle partie et le retour au menu principal.
  quitter.onclick = () => {
    // Quitte la scène de jeu.
    this.scene.start("menu");
  };
  // La grille reste sous l’épée même quand elle passe derrière le personnage.
  this.grille = this.add.graphics().setDepth(-3);
  this.joueur = this.add.sprite(0, 0, "joueur-attente");
  this.joueur.setScale(2);
  this.joueur.pvMax = 100;
  this.joueur.pv = 100;
  this.joueur.prochainDegat = 0;
  this.estMort = false;
  this.joueur.anims.create({
    key: "attente",
    frames: "joueur-attente",
    duration: 1280, // En millisecondes, pour les 16 images.
    repeat: -1,
  });
  this.joueur.play("attente");
  creerEpee(this);
  this.touches = this.input.keyboard.addKeys("Z,Q,S,D,UP,LEFT,DOWN,RIGHT,SHIFT");
  this.rechargeDash = 4000; // En millisecondes.
  this.prochainDash = 0;
  this.dashRestant = 0;
  this.bulleDash = this.add.graphics();
  this.bulleDash.setScrollFactor(0);
  this.barreVie = this.add.graphics();
  this.barreVie.setScrollFactor(0);
  this.cameras.main.startFollow(this.joueur);
  adapterEcran.call(this);
  dessinerBarreVie(this.barreVie, this.joueur.pv, this.joueur.pvMax);
  this.scale.on("resize", adapterEcran, this);
  this.events.once("shutdown", () => {
    // Ne plus redessiner la grille de la partie quittée lors d’un redimensionnement.
    this.scale.off("resize", adapterEcran, this);
  });
  preparerPleinEcran(this.input.keyboard);
  preparerCompetences(this);
  preparerExperience(this);
  this.ennemis = [];
  this.projectiles = [];
  this.telegraphes = this.add.graphics();
  for (let i = 0; i < 2; i++) {
    ajouterEnnemi(this);
  }
  this.minuteurEnnemis = this.time.addEvent({
    delay: 2500,
    loop: true,
    callback: () => {
      // Tente une apparition toutes les 2,5 secondes.
      ajouterEnnemi(this);
    },
  });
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

// Fige la partie, affiche l’écran de mort et permet de relancer avec Entrée.
function declencherMort(scene) {
  scene.estMort = true;
  scene.minuteurEnnemis.paused = true;
  scene.joueur.anims.stop();
  scene.joueur.setTint(0x777777);

  const centreX = scene.scale.width / 2;
  const centreY = scene.scale.height / 2;
  scene.add
    .text(centreX, centreY - 16, "Vous êtes mort", {
      fontSize: "36px",
      color: "#ffffff",
      backgroundColor: "#181818",
      padding: { x: 16, y: 8 },
    })
    .setOrigin(0.5)
    .setScrollFactor(0);
  scene.add
    .text(centreX, centreY + 34, "Entrée pour rejouer · Échap pour le menu", {
      fontSize: "16px",
      color: "#bcbcbc",
      backgroundColor: "#181818",
      padding: { x: 12, y: 6 },
    })
    .setOrigin(0.5)
    .setScrollFactor(0);

  scene.input.keyboard.once("keydown-ENTER", () => {
    scene.scene.restart();
  });
}

function dessinerRecharge(bulle, progression) {
  // Dessine la recharge et efface l’anneau quand le dash est prêt.
  bulle.clear();
  if (progression >= 1) {
    return;
  }

  const rayon = 18;
  bulle.lineStyle(3, 0x484848);
  bulle.strokeCircle(0, 0, rayon);

  const debut = -Math.PI / 2;
  bulle.lineStyle(3, 0xbcbcbc);
  bulle.beginPath();
  bulle.arc(0, 0, rayon, debut, debut + progression * 2 * Math.PI);
  bulle.strokePath();
}

function update(temps, delta) {
  // Déplace le joueur selon les touches, ses compétences et le temps écoulé.
  if (this.estMort) {
    return;
  }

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
    this.dashRestant = distancesDash[this.competences["Dash prolongé"] || 0];
    this.rechargeDash = recharges[this.competences["Recharge rapide"] || 0];
    this.prochainDash = temps + this.rechargeDash;
  }

  const progression = 1 - (this.prochainDash - temps) / this.rechargeDash;
  dessinerRecharge(this.bulleDash, progression);
  const personnages = this.ennemis.concat(this.joueur);
  deplacerEnnemis(this.ennemis, this.joueur, delta, personnages, this, temps);

  const joueur = this.joueur;
  if (enMouvement || this.dashRestant > 0) {
    avancerJoueur(this, x, y, delta, personnages);
  } else {
    repousserJoueur(joueur, this.ennemis, delta, personnages);
  }

  const degatsContact = verifierContactEnnemis(joueur, this.ennemis, temps, this);
  const degatsProjectile = mettreAJourProjectiles(this, delta, temps);
  if (degatsContact || degatsProjectile) {
    dessinerBarreVie(this.barreVie, joueur.pv, joueur.pvMax);
    if (joueur.pv <= 0) {
      declencherMort(this);
      return;
    }
  }

  // Décaler la grille par cases entières conserve les repères sans créer de nouvelles cases.
  this.grille.x = Math.floor(joueur.x / 64) * 64;
  this.grille.y = Math.floor(joueur.y / 64) * 64;
}

function avancerJoueur(scene, x, y, delta, personnages) {
  // Calcule la distance de marche ou de dash et pousse les ennemis devant le joueur.
  const joueur = scene.joueur;
  const sprint = scene.competences.Sprint || 0;
  const diagonale = scene.competences["Pas croisé"] || 0;
  let vitesse = 240 * (1 + 0.15 * sprint);
  if (x !== 0 && y !== 0) {
    vitesse *= 1 + 0.25 * diagonale;
  }
  let distance = (vitesse * delta) / 1000;
  if (scene.dashRestant > 0) {
    // On garde la direction de départ et on avance de 1 pixel par milliseconde.
    x = scene.dashX;
    y = scene.dashY;
    distance = Math.min(delta, scene.dashRestant);
    scene.dashRestant -= distance;
  }

  // La division évite de gagner de la vitesse en diagonale.
  const pas = distance / Math.hypot(x, y);
  deplacerCarre(joueur, x * pas, y * pas, personnages, true);
}

if (window.Phaser) {
  new Phaser.Game({
    type: Phaser.CANVAS,
    parent: "jeu",
    scale: { mode: Phaser.Scale.RESIZE },
    backgroundColor: "#252525",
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
