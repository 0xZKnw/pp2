function create() {
  this.joueur = this.add.rectangle(480, 270, 24, 24, 0xffffff);
  this.touches = this.input.keyboard.addKeys("Z,Q,S,D,UP,LEFT,DOWN,RIGHT");
}

function update(temps, delta) {
  const { Z, Q, S, D, UP, LEFT, DOWN, RIGHT } = this.touches;
  const x = (D.isDown || RIGHT.isDown) - (Q.isDown || LEFT.isDown);
  const y = (S.isDown || DOWN.isDown) - (Z.isDown || UP.isDown);
  if (!x && !y) return;

  // 240 pixels par seconde, même en diagonale. Phaser donne delta en ms.
  const pas = (240 * delta) / 1000 / Math.hypot(x, y);
  const joueur = this.joueur;
  const bord = joueur.width / 2;
  joueur.x = Phaser.Math.Clamp(joueur.x + x * pas, bord, this.scale.width - bord);
  joueur.y = Phaser.Math.Clamp(joueur.y + y * pas, bord, this.scale.height - bord);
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
