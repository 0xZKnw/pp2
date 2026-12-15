const rpg = {
  id: "rpg",
  nom: "RPG",
  rang: 4,
  delai: 1200,
  degats: 85,
  balle: "roquette",
  rayon: 5,
  zone: 90,
};

function explosionRpg(scene, cible, puissance = 1) {
  // Parcourt la liste à rebours car les ennemis éliminés en sont retirés.
  const x = cible.x;
  const y = cible.y;
  for (let i = scene.ennemis.length - 1; i >= 0; i--) {
    const ennemi = scene.ennemis[i];
    if (Math.hypot(ennemi.x - x, ennemi.y - y) <= rpg.zone) {
      blesserEnnemi(ennemi, rpg.degats * puissance, scene);
    }
  }

  const onde = scene.add.circle(x, y, rpg.zone, 0xff9b32, 0.4);
  onde.setStrokeStyle(3, 0xffda71).setScale(0.2);
  scene.tweens.add({
    targets: onde, scale: 1, alpha: 0, duration: 230,
    onComplete: () => {
      // Retire le cercle quand l’effet est terminé.
      onde.destroy();
    },
  });
}
