// Prépare le joueur, les touches et l’indicateur de recharge du dash.
function create() {
  this.joueur = this.add.rectangle(480, 270, 24, 24, 0xffffff);
  this.touches = this.input.keyboard.addKeys("Z,Q,S,D,UP,LEFT,DOWN,RIGHT,SHIFT");
  this.rechargeDash = 4000; // En millisecondes.
  this.prochainDash = 0;
  this.dashRestant = 0;
  this.bulleDash = this.add.graphics();
  this.bulleDash.setPosition(this.scale.width - 36, this.scale.height - 36);
  this.bulleDash.setScrollFactor(0);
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

// Dessine l’anneau de recharge jusqu’à ce que le dash soit disponible.
function dessinerRecharge(bulle, progression) {
  bulle.clear();
  if (progression >= 1) return;

  const rayon = 18;
  bulle.lineStyle(3, 0x484848);
  bulle.strokeCircle(0, 0, rayon);

  const debut = -Math.PI / 2;
  bulle.lineStyle(3, 0xbcbcbc);
  bulle.beginPath();
  bulle.arc(0, 0, rayon, debut, debut + progression * 2 * Math.PI);
  bulle.strokePath();
}

// À chaque image, déplace le joueur et met à jour le dash et sa recharge.
function update(temps, delta) {
  const { Z, Q, S, D, UP, LEFT, DOWN, RIGHT, SHIFT } = this.touches;
  let x = (D.isDown || RIGHT.isDown) - (Q.isDown || LEFT.isDown);
  let y = (S.isDown || DOWN.isDown) - (Z.isDown || UP.isDown);

  if (Phaser.Input.Keyboard.JustDown(SHIFT) && (x || y) && temps >= this.prochainDash) {
    this.dashX = x;
    this.dashY = y;
    this.dashRestant = 120;
    this.prochainDash = temps + this.rechargeDash;
  }

  let distance = (240 * delta) / 1000;
  if (this.dashRestant > 0) {
    // On garde la direction de départ et on avance de 1 pixel par milliseconde.
    x = this.dashX;
    y = this.dashY;
    distance = Math.min(delta, this.dashRestant);
    this.dashRestant -= distance;
  }
  const joueur = this.joueur;
  if (x || y) {
    // Même distance en diagonale qu'en ligne droite.
    const pas = distance / Math.hypot(x, y);
    const bord = joueur.width / 2;
    joueur.x = Phaser.Math.Clamp(joueur.x + x * pas, bord, this.scale.width - bord);
    joueur.y = Phaser.Math.Clamp(joueur.y + y * pas, bord, this.scale.height - bord);
  }

  const progression = 1 - (this.prochainDash - temps) / this.rechargeDash;
  dessinerRecharge(this.bulleDash, progression);
  deplacerEnnemis(this.ennemis, this.joueur, delta);
}

if (window.Phaser) {
  new Phaser.Game({
    type: Phaser.CANVAS,
    parent: "jeu",
    width: 960,
    height: 540,
    backgroundColor: "#252525",
    scene: { create, update },
  });
} else {
  document.querySelector("p").textContent = "Phaser indisponible. Vérifiez votre connexion et rechargez la page.";
}
