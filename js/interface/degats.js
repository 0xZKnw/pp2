const cumulDegats = 400; // Regroupe uniquement les touches rapprochées sur une même cible.
const dureeDegats = 800;
let affichageDegats = true; // Réglé par le bouton des paramètres dans menu.js.

function afficherDegats(scene, ennemi, degats) {
  // Chaque cible conserve son propre compteur, même si plusieurs ennemis sont frappés en même temps.
  if (!affichageDegats) return;
  let nombre = ennemi.nombreDegats;
  if (!nombre || nombre.age >= cumulDegats) {
    nombre = scene.add.text(0, 0, "", {
      font: '26px "Jersey 10", monospace', color: "#ff6752", stroke: "#2b0a12", strokeThickness: 4,
    });
    nombre.setOrigin(0.5, 1).setDepth(5);
    nombre.age = 0;
    nombre.total = 0;
    nombre.cible = ennemi;
    ennemi.nombreDegats = nombre;
    scene.nombresDegats.push(nombre);
  }
  nombre.total += degats;
  nombre.setText(Math.round(nombre.total));
  placerDegats(scene, nombre);
}

function placerDegats(scene, nombre, lignes) {
  // Suit la cible et décale le chiffre vers le haut si un autre occupe déjà cette place.
  const ennemi = nombre.cible;
  const x = Math.round(ennemi.x);
  let y = ennemi.y - ennemi.displayHeight / 2 - (ennemi.hauteur || 0);
  const joueur = scene.joueur;
  if (Math.abs(x - joueur.x) < 40 && y > joueur.y - 50 && y < joueur.y + 100) y = joueur.y - 50;
  y = Math.round(y - 12 - 22 * nombre.age / dureeDegats);
  if (lignes) {
    // Ne compare que les colonnes couvertes par le texte, même au milieu d’une horde.
    const rayon = (nombre.width || 32) / 2 + 2;
    const gauche = Math.floor((x - rayon) / 16);
    const droite = Math.floor((x + rayon) / 16);
    const hauteur = nombre.height || 26;
    // Traite les obstacles du bas vers le haut pour ne pas retomber sur un chiffre déjà testé.
    const obstacles = new Set();
    for (let i = gauche; i <= droite; i++) {
      for (const voisin of lignes.get(i) || []) obstacles.add(voisin);
    }
    for (const voisin of [...obstacles].sort((a, b) => b - a)) {
      if (voisin <= y - hauteur) break;
      if (voisin < y + hauteur) y = voisin - hauteur;
    }
    for (let i = gauche; i <= droite; i++) {
      if (!lignes.has(i)) lignes.set(i, []);
      lignes.get(i).push(y);
    }
  }
  nombre.x = x;
  nombre.y = y;
}

function animerDegats(scene, delta) {
  // Donne la priorité aux derniers impacts et garde les chiffres visibles après la mort.
  if (!scene.nombresDegats.length) return;
  const lignes = new Map();
  for (let i = scene.nombresDegats.length - 1; i >= 0; i--) {
    const nombre = scene.nombresDegats[i];
    nombre.age += delta;
    if (nombre.age >= dureeDegats) {
      if (nombre.cible.nombreDegats === nombre) delete nombre.cible.nombreDegats;
      nombre.destroy();
      scene.nombresDegats.splice(i, 1);
      continue;
    }
    placerDegats(scene, nombre, lignes);
    nombre.setAlpha(Math.min(1, 2 * (1 - nombre.age / dureeDegats)));
  }
}
