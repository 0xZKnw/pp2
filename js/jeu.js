function create() {
  // Prépare une nouvelle partie et le retour au menu principal.
  quitter.onclick = () => {
    // Quitte la scène de jeu.
    this.scene.start("menu");
  };
  this.joueur = this.add.rectangle(480, 270, 24, 24, 0xffffff);
  this.touches = this.input.keyboard.addKeys("Z,Q,S,D,UP,LEFT,DOWN,RIGHT,SHIFT");
  this.rechargeDash = 4000; // En millisecondes.
  this.prochainDash = 0;
  this.dashRestant = 0;
  this.bulleDash = this.add.graphics();
  this.bulleDash.setPosition(this.scale.width - 36, this.scale.height - 36);
  this.bulleDash.setScrollFactor(0);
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
            this.joueur.setScale(0.75);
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
    this.prochainDash = temps + this.rechargeDash;
  }

  const progression = 1 - (this.prochainDash - temps) / this.rechargeDash;
  dessinerRecharge(this.bulleDash, progression);
  deplacerEnnemis(this.ennemis, this.joueur, delta);

  if (x === 0 && y === 0 && this.dashRestant <= 0) {
    return;
  }

  const joueur = this.joueur;
  const largeur = this.scale.width;
  const hauteur = this.scale.height;
  let vitesse = 240;
  if (this.competences.includes("Sprint")) {
    vitesse *= 1.15;
  }
  if (x !== 0 && y !== 0 && this.competences.includes("Pas croisé")) {
    vitesse *= 1.25;
  }
  const distanceAuBord = Math.min(joueur.x, joueur.y, largeur - joueur.x, hauteur - joueur.y);
  if (distanceAuBord < 80 && this.competences.includes("Échappée")) {
    vitesse *= 1.4;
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
  const prochainX = joueur.x + x * pas;
  const prochainY = joueur.y + y * pas;
  if (this.competences.includes("Passe-muraille")) {
    joueur.x = Phaser.Math.Wrap(prochainX, 0, largeur);
    joueur.y = Phaser.Math.Wrap(prochainY, 0, hauteur);
  } else {
    const bord = joueur.displayWidth / 2;
    joueur.x = Phaser.Math.Clamp(prochainX, bord, largeur - bord);
    joueur.y = Phaser.Math.Clamp(prochainY, bord, hauteur - bord);
  }
}

if (window.Phaser) {
  new Phaser.Game({
    type: Phaser.CANVAS,
    parent: "jeu",
    width: 960,
    height: 540,
    backgroundColor: "#252525",
    scene: [
      { key: "menu", create: creerMenu },
      { key: "infini", create, update },
    ],
  });
} else {
  document.querySelector("#aide").textContent =
    "Phaser indisponible. Vérifiez votre connexion et rechargez la page.";
}
