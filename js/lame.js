const dureeMoulinet = 240; // En millisecondes, au début du troisième coup.
const dureeImageEntaille = 30; // En millisecondes. Une entaille compte 8 images.
const longueurBras = 28;
const pasBras = Math.PI / 12; // La planche du bras contient 24 angles.

// Départ en millisecondes, distances en pixels et angle en degrés par rapport à la visée.
const entaillesSimples = [
  { depart: 120, distance: 56, decalage: -8, angle: 72, taille: 1.8 },
  { depart: 175, distance: 86, decalage: 0, angle: 78, taille: 2.3 },
  { depart: 230, distance: 114, decalage: 8, angle: 84, taille: 1.8 },
];
const entaillesFinales = [
  { depart: 190, distance: 52, decalage: -10, angle: 72, taille: 2.3 },
  { depart: 220, distance: 84, decalage: 0, angle: 78, taille: 3 },
  { depart: 250, distance: 114, decalage: 10, angle: 84, taille: 2.3 },
];
const combo = [entaillesSimples, entaillesSimples, entaillesFinales];

function creerLame(scene) {
  // Crée le corps, le bras mécanique et les entailles, puis les anime après les déplacements.
  creerCorps(scene);
  scene.bras = scene.add.image(0, 0, "joueur-bras", 0).setScale(2);
  scene.entailles = [];
  for (let i = 0; i < 6; i++) {
    // Les trois dernières accompagnent la Lame jumelle, derrière le joueur.
    scene.entailles.push(scene.add.image(0, 0, "entaille", 0).setDepth(3).setVisible(false));
  }

  function apresAnimation(temps, delta) {
    // Attend que marche.js ait choisi l’animation des pas.
    if (!scene.estMort) {
      const posture = choisirPosture(scene, delta);
      dessinerCorps(scene, posture);
      tenirLame(scene, posture);
      animerEntailles(scene);
    }
  }
  scene.events.on("postupdate", apresAnimation);
  scene.events.once("shutdown", () => {
    // Évite d’animer la lame de la partie quittée.
    scene.events.off("postupdate", apresAnimation);
  });
}

function tenirLame(scene, posture) {
  // Oriente le bras depuis l’épaule du corps penché et place la poignée de la lame dans la main.
  const joueur = scene.joueur;
  const epee = scene.epee;
  const bras = scene.bras;
  const epaule = vuesCorps[posture.vue];
  const cote = posture.retourne ? -1 : 1;
  // Une image tous les 15°. Wrap ramène par exemple le numéro −1 à la dernière image, la 23.
  const numero = Math.round(posture.angleBras / pasBras);
  const angleBras = numero * pasBras;
  bras.setFrame(Phaser.Math.Wrap(numero, 0, 24));
  // L’épaule se trouve sur la ligne 22 du personnage.
  bras.x = scene.corpsJoueur.x + cote * epaule.x + 2 * decalageLigne(posture, 22);
  bras.y = scene.corpsJoueur.y + epaule.y + 2 * posture.teteY;

  // Le tranchant blanc passe toujours en premier, dans les deux sens de frappe.
  epee.setFlipY(scene.sensCoup < 0).setRotation(posture.angleLame);
  epee.setPosition(bras.x + longueurBras * Math.cos(angleBras), bras.y + longueurBras * Math.sin(angleBras));
  const hauteur = Math.sin(posture.angleLame);
  epee.setDepth(hauteur < -0.5 ? -1 : 2);
  // De profil et de dos, le corps cache le haut du bras, mais la lame reste devant les ennemis.
  bras.setDepth(epaule.derriere || hauteur < -0.5 ? -1 : 2);
  if (scene.lameJumelle) {
    scene.lameJumelle.setFlipY(epee.flipY).setRotation(posture.angleLame + Math.PI);
    scene.lameJumelle.setPosition(2 * joueur.x - epee.x, 2 * joueur.y - epee.y).setDepth(hauteur > 0.5 ? -1 : 2);
  }
}

function animerEntailles(scene) {
  // Choisit l’image de chaque entaille selon le temps écoulé depuis le début du coup.
  const joueur = scene.joueur;
  const grandeur = longueurLame(scene) / portee;
  const sens = scene.sensCoup;
  for (let i = 0; i < scene.entailles.length; i++) {
    const entaille = scene.entailles[i];
    const reglage = combo[scene.coupCombo][i % 3];
    const jumelle = i >= 3;
    const numero = Math.floor((scene.tempsCoup - reglage.depart) / dureeImageEntaille);
    if (numero < 0 || numero > 7 || scene.rembobinage || scene.competences?.Excalibur ||
        (jumelle && !scene.competences?.["Lame jumelle"])) {
      entaille.setVisible(false);
      continue;
    }
    if (!entaille.visible) {
      // Une entaille ouverte garde sa direction, même si l’ennemi le plus proche change.
      entaille.direction = scene.visee + (jumelle ? Math.PI : 0);
    }
    const dx = Math.cos(entaille.direction);
    const dy = Math.sin(entaille.direction);
    const distance = reglage.distance * grandeur;
    const decalage = sens * reglage.decalage * grandeur;
    entaille.setPosition(joueur.x + distance * dx - decalage * dy, joueur.y + distance * dy + decalage * dx);
    entaille.setRotation(entaille.direction + sens * reglage.angle * Math.PI / 180);
    entaille.setScale(reglage.taille * grandeur);
    // La deuxième ligne de la planche contient les entailles rouges de la rage.
    entaille.setFrame(numero + (scene.rage ? 8 : 0)).setVisible(true);
  }
}
