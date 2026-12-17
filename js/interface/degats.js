const cumulDegats = 400; // En millisecondes. Un coup d’épée peut toucher pendant 360 ms.
const dureeDegats = 800; // En millisecondes, avant la disparition du nombre.
let affichageDegats = true; // Réglé par le bouton des paramètres dans menu.js.

function afficherDegats(scene, ennemi, degats) {
  // Ajoute les dégâts à la somme du coup en cours, ou ouvre un nouveau nombre si la précédente est finie.
  if (!affichageDegats) return;
  let nombre = scene.nombresDegats.at(-1);
  if (!nombre || nombre.age >= cumulDegats) {
    nombre = scene.add.text(0, 0, "", {
      font: '26px "Jersey 10", monospace', color: "#ff5046", stroke: "#2b0a12", strokeThickness: 4,
    });
    nombre.setOrigin(0.5, 1).setDepth(4);
    nombre.age = 0;
    nombre.total = 0;
    nombre.ennemis = new Set();
    scene.nombresDegats.push(nombre);
  }
  nombre.total += degats;
  nombre.setText(Math.round(nombre.total));
  nombre.ennemis.add(ennemi);
  placerDegats(scene, nombre);
}

function placerDegats(scene, nombre) {
  // Place le nombre au milieu des ennemis touchés, un peu au-dessus d’eux, et le fait monter de 22 pixels.
  let x = 0;
  let y = 0;
  for (const ennemi of nombre.ennemis) {
    x += ennemi.x;
    y += ennemi.y - ennemi.displayHeight / 2;
  }
  x /= nombre.ennemis.size;
  y /= nombre.ennemis.size;
  // Le milieu peut tomber sur le joueur, surtout pendant une explosion. Le nombre passe alors au-dessus de sa tête.
  const joueur = scene.joueur;
  if (Math.abs(x - joueur.x) < 40 && y > joueur.y - 50 && y < joueur.y + 100) y = joueur.y - 50;
  nombre.x = Math.round(x);
  nombre.y = Math.round(y - 12 - 22 * nombre.age / dureeDegats);
}

function animerDegats(scene, delta) {
  // Déplace chaque nombre et l’efface pendant la seconde moitié de sa durée.
  for (let i = scene.nombresDegats.length - 1; i >= 0; i--) {
    const nombre = scene.nombresDegats[i];
    nombre.age += delta;
    if (nombre.age >= dureeDegats) {
      nombre.destroy();
      scene.nombresDegats.splice(i, 1);
      continue;
    }
    placerDegats(scene, nombre);
    nombre.setAlpha(Math.min(1, 2 * (1 - nombre.age / dureeDegats)));
  }
}
