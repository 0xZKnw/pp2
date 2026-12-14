// Crée un ennemi (carré blanc) à la position donnée dans la scène.
function creerEnnemi(scene, x, y) {
  return scene.add.rectangle(x, y, 20, 20, 0xffffff);
}

// Fait apparaître un ennemi à une distance aléatoire autour de la cible.
function faireApparaitreEnnemiAutour(scene, cible, distanceMin, distanceMax) {
  const angle = Math.random() * 2 * Math.PI;
  const distance = distanceMin + Math.random() * (distanceMax - distanceMin);
  const x = cible.x + Math.cos(angle) * distance;
  const y = cible.y + Math.sin(angle) * distance;
  return creerEnnemi(scene, x, y);
}

// Déplace un ennemi vers la position actuelle de la cible.
function deplacerEnnemi(ennemi, cible, delta) {
  const dx = cible.x - ennemi.x;
  const dy = cible.y - ennemi.y;
  const distance = Math.hypot(dx, dy);

  if (distance === 0) {
    return;
  }

  // Vitesse de 100 pixels par seconde, inférieure à celle du joueur (240 px/s).
  const vitesse = 100;
  const pas = Math.min((vitesse * delta) / 1000, distance);

  ennemi.x += (dx / distance) * pas;
  ennemi.y += (dy / distance) * pas;
}

// Déplace tous les ennemis de la liste vers la cible.
function deplacerEnnemis(ennemis, cible, delta) {
  for (let i = 0; i < ennemis.length; i += 1) {
    deplacerEnnemi(ennemis[i], cible, delta);
  }
}
