function adapterEcran() {
  // Couvre la fenêtre avec une marge de grille et garde la recharge en bas à droite.
  const largeur = this.scale.width;
  const hauteur = this.scale.height;
  this.bulleDash.setPosition(largeur - 36, hauteur - 36);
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
  // Charge la planche du joueur, composée de 16 images de 32 × 48 pixels.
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
  this.grille = this.add.graphics();
  this.joueur = this.add.sprite(0, 0, "joueur-attente");
  this.joueur.setScale(2);
  this.joueur.anims.create({
    key: "attente",
    frames: "joueur-attente",
    duration: 1280, // En millisecondes, pour les 16 images.
    repeat: -1,
  });
  this.joueur.play("attente");
  this.touches = this.input.keyboard.addKeys("Z,Q,S,D,UP,LEFT,DOWN,RIGHT,SHIFT");
  this.rechargeDash = 4000; // En millisecondes.
  this.prochainDash = 0;
  this.dashRestant = 0;
  this.bulleDash = this.add.graphics();
  this.bulleDash.setScrollFactor(0);
  this.cameras.main.startFollow(this.joueur);
  adapterEcran.call(this);
  this.scale.on("resize", adapterEcran, this);
  this.events.once("shutdown", () => {
    // Ne plus redessiner la grille de la partie quittée lors d’un redimensionnement.
    this.scale.off("resize", adapterEcran, this);
  });
  preparerPleinEcran(this.input.keyboard);
  this.competences = [];
  const ouvrir = document.querySelector("#ouvrir");
  const menu = document.querySelector("dialog");
  const liste = document.querySelector("#choix");
  liste.replaceChildren();
  ouvrir.textContent = "Compétences (C)";
  ouvrir.disabled = false;
  ouvrir.onclick = () => {
    // Met le jeu en pause et affiche les choix conservés ou un nouveau tirage.
    if (menu.open) {
      return;
    }
    if (liste.childElementCount === 0) {
      const choix = tirerCompetences(this.joueur.arme, this.competences);
      for (const competence of choix) {
        const bouton = document.createElement("button");
        const titre = document.createElement("strong");
        titre.style.color = competence.rarete.couleur;
        titre.textContent = competence.nom + " · " + competence.rarete.nom;
        bouton.append(titre, competence.effet);
        bouton.onclick = () => {
          // Applique le choix et met à jour le nombre de compétences acquises.
          this.competences.push(competence.nom);
          if (competence.nom === "Petit gabarit") {
            this.joueur.setScale(1.5);
          }
          liste.replaceChildren();
          menu.close();
          ouvrir.textContent = "Compétences (C) · " + this.competences.length;
          ouvrir.disabled = true;
          for (const universelle of universelles) {
            if (!this.competences.includes(universelle.nom)) {
              ouvrir.disabled = false;
              break;
            }
          }
        };
        liste.append(bouton);
      }
    }
    this.scene.pause();
    menu.showModal();
  };
  menu.onclose = () => {
    // Relance le jeu à la fermeture du menu, même sans sélection.
    this.scene.resume();
  };
  this.input.keyboard.on("keydown-C", () => {
    // Utilise le même bouton pour ouvrir le menu au clavier.
    ouvrir.click();
  });

  this.ennemis = [];
  this.maxEnnemis = 20;

  // Fait apparaître 3 ennemis dès le départ, puis un nouveau toutes les 1,5 seconde.
  for (let i = 0; i < 3; i += 1) {
    this.ennemis.push(faireApparaitreEnnemiAutour(this, this.joueur, 220, 380));
  }

  this.time.addEvent({
    delay: 1500,
    loop: true,
    callback: function () {
      if (this.ennemis.length < this.maxEnnemis) {
        this.ennemis.push(faireApparaitreEnnemiAutour(this, this.joueur, 220, 380));
      }
    },
    callbackScope: this,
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
  if (Phaser.Input.Keyboard.JustDown(touches.SHIFT) && (x !== 0 || y !== 0) && temps >= this.prochainDash) {
    this.dashX = x;
    this.dashY = y;
    this.dashRestant = 120;
    if (this.competences.includes("Dash prolongé")) {
      this.dashRestant = 180;
    }
    if (this.competences.includes("Recharge rapide")) {
      this.rechargeDash = 3000;
    }
    this.prochainDash = temps + this.rechargeDash;
  }

  const progression = 1 - (this.prochainDash - temps) / this.rechargeDash;
  dessinerRecharge(this.bulleDash, progression);
  deplacerEnnemis(this.ennemis, this.joueur, delta);

  if (x === 0 && y === 0 && this.dashRestant <= 0) {
    return;
  }

  const joueur = this.joueur;
  let vitesse = 240;
  if (this.competences.includes("Sprint")) {
    vitesse *= 1.15;
  }
  if (x !== 0 && y !== 0 && this.competences.includes("Pas croisé")) {
    vitesse *= 1.25;
  }
  let distance = (vitesse * delta) / 1000;
  if (this.dashRestant > 0) {
    // On garde la direction de départ et on avance de 1 pixel par milliseconde.
    x = this.dashX;
    y = this.dashY;
    distance = Math.min(delta, this.dashRestant);
    this.dashRestant -= distance;
  }

  // La division évite de gagner de la vitesse en diagonale.
  const pas = distance / Math.hypot(x, y);
  joueur.x += x * pas;
  joueur.y += y * pas;

  // Le personnage est dessiné tourné vers la droite.
  if (x !== 0) {
    joueur.flipX = x < 0;
  }

  // Décaler la grille par cases entières conserve les repères sans créer de nouvelles cases.
  this.grille.x = Math.floor(joueur.x / 64) * 64;
  this.grille.y = Math.floor(joueur.y / 64) * 64;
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
