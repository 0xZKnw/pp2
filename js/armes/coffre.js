// Coffre de boss : il tombe, tremble, change de couleur selon la meilleure arme, puis s’ouvre.
// Les temps sont en millisecondes. Tout est dessiné en gros pixels sur une toile derrière les cartes.
const COFFRE = { chute: 420, cran: 330, attente: 380, largeur: 96, hauteur: 80 };

function creerCoffre(scene, toile, rang) {
  // Adapte la toile à la fenêtre. Plus l’arme est rare, plus le coffre monte en couleur avant de s’ouvrir.
  const pas = Math.max(2, Math.round(Math.min(innerWidth, innerHeight) / 270));
  toile.width = Math.ceil(innerWidth / pas);
  toile.height = Math.ceil(innerHeight / pas);
  const crans = Math.max(2, rang + 1);
  let ouverture = COFFRE.chute + crans * COFFRE.cran;
  if (rang >= 4) ouverture += COFFRE.attente;
  return {
    toile, pas, rang, crans, ouverture, cran: -1, eclats: [], temps: 0,
    dessin: scene.textures.get("coffre-boss").getSourceImage(),
    teinte: document.createElement("canvas"),
  };
}

function couleurCoffre(coffre) {
  // Parcourt les couleurs des raretés et garde celle de la meilleure arme à la fin.
  return raretes[Math.max(0, Math.min(coffre.rang, coffre.cran))].couleur;
}

function projeterEclats(coffre, x, y, nombre, couleur, force) {
  // Lance des étincelles depuis un point de la toile, dans toutes les directions vers le haut.
  for (let i = 0; i < nombre; i++) {
    const angle = -Math.PI * (.08 + .84 * Math.random());
    const vitesse = force * (.35 + .65 * Math.random());
    coffre.eclats.push({
      x, y, vx: Math.cos(angle) * vitesse, vy: Math.sin(angle) * vitesse,
      couleur: [couleur, "#fff6db", "#ffcd56"][i % 3],
      cote: 1 + Math.floor(Math.random() * 3), reste: .8 + Math.random() * 1.3,
    });
  }
}

function avancerCoffre(coffre, temps, audio) {
  // Passe au cran suivant quand il est temps. Chaque cran joue un son plus aigu que le précédent.
  const delta = Math.min(50, temps - coffre.temps) / 1000;
  coffre.temps = temps;
  const { width, height } = coffre.toile;
  if (temps < coffre.ouverture) {
    const cran = Math.min(coffre.crans - 1, Math.floor((temps - COFFRE.chute) / COFFRE.cran));
    if (cran > coffre.cran) {
      coffre.cran = cran;
      if (cran === 0) projeterEclats(coffre, width / 2, height / 2 + 36, 26, "#c9a58a", 90);
      else projeterEclats(coffre, width / 2, height / 2, 8 + cran * 4, couleurCoffre(coffre), 110);
      sonCoffre(audio, cran);
    }
  }
  for (const eclat of coffre.eclats) {
    eclat.vy += 260 * delta;
    eclat.x += eclat.vx * delta;
    eclat.y += eclat.vy * delta;
    eclat.reste -= delta;
  }
  coffre.eclats = coffre.eclats.filter(eclat => eclat.reste > 0);
}

function ouvrirCoffre(coffre) {
  // Fait jaillir le contenu. La quantité d’étincelles suit la rareté.
  coffre.temps = coffre.ouverture;
  coffre.cran = coffre.crans;
  const { width, height } = coffre.toile;
  projeterEclats(coffre, width / 2, height / 2, 70 + coffre.rang * 34, couleurCoffre(coffre), 300);
}

function dessinerCoffre(coffre) {
  // Dessine la lumière, le coffre et les étincelles pour l’instant courant.
  const { toile, temps } = coffre;
  const g = toile.getContext("2d");
  const { width, height } = toile;
  const ouvert = temps >= coffre.ouverture;
  const couleur = couleurCoffre(coffre);
  const x = Math.round(width / 2);
  let y = height / 2;
  let secousse = 0;
  let ecrase = 0;
  let force = 0;
  if (ouvert) {
    // Le coffre ouvert descend sous les cartes et continue de les éclairer.
    const descente = Math.min(1, (temps - coffre.ouverture) / 420);
    y += (height / 2 + 6) * (1 - (1 - descente) ** 3);
    force = 1;
  } else if (temps < COFFRE.chute) {
    const chute = temps / COFFRE.chute;
    y -= (height / 2 + COFFRE.hauteur) * (1 - chute * chute);
  } else {
    const depuisCran = (temps - COFFRE.chute) % COFFRE.cran;
    ecrase = Math.max(0, 1 - depuisCran / 130) * (coffre.cran === 0 ? 1 : .45);
    secousse = Math.round(Math.sin(temps * .075) * (coffre.cran + 1) * .8);
    force = .25 + .6 * coffre.cran / coffre.crans;
  }
  y = Math.round(y);

  g.clearRect(0, 0, width, height);
  if (force) {
    dessinerRayons(g, x, y, Math.hypot(width, height), couleur, force, temps / 1000);
  }
  // Le coffre s’élargit et s’aplatit un instant à chaque choc, puis reprend sa forme.
  const largeur = Math.round(COFFRE.largeur * (1 + .16 * ecrase));
  const hauteur = Math.round(COFFRE.hauteur * (1 - .2 * ecrase));
  const gauche = x - Math.round(largeur / 2) + secousse;
  const haut = y + COFFRE.hauteur / 2 - hauteur;
  const colonne = ouvert ? 1 : 0;
  g.imageSmoothingEnabled = false;
  g.drawImage(coffre.dessin, colonne * 96, 0, 96, 80, gauche, haut, largeur, hauteur);
  if (force) g.drawImage(teinterLueur(coffre, colonne + 2, couleur), gauche, haut, largeur, hauteur);

  for (const eclat of coffre.eclats) {
    g.globalAlpha = Math.min(1, eclat.reste * 2);
    g.fillStyle = eclat.couleur;
    g.fillRect(Math.round(eclat.x), Math.round(eclat.y), eclat.cote, eclat.cote);
  }
  // Un éclair clair cache le passage du coffre fermé au coffre ouvert.
  const eclair = ouvert ? 1 - (temps - coffre.ouverture) / 260 : 0;
  if (eclair > 0) {
    g.globalAlpha = .75 * eclair;
    g.fillStyle = "#fff6db";
    g.fillRect(0, 0, width, height);
  }
  g.globalAlpha = 1;
}

function dessinerRayons(g, x, y, rayon, couleur, force, secondes) {
  // Fait tourner lentement des faisceaux de lumière qui s’effacent en s’éloignant.
  const lumiere = g.createRadialGradient(x, y, 6, x, y, rayon * .62);
  lumiere.addColorStop(0, couleur);
  lumiere.addColorStop(1, couleur + "00");
  g.fillStyle = lumiere;
  g.globalAlpha = .2 * force;
  g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  g.globalAlpha = .3 * force;
  for (let i = 0; i < 14; i++) {
    const angle = secondes * .16 + i * Math.PI / 7;
    const ouverture = i % 2 ? .07 : .13;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(angle - ouverture) * rayon, y + Math.sin(angle - ouverture) * rayon);
    g.lineTo(x + Math.cos(angle + ouverture) * rayon, y + Math.sin(angle + ouverture) * rayon);
    g.fill();
  }
  g.globalAlpha = 1;
}

function teinterLueur(coffre, colonne, couleur) {
  // Les deux dernières cases de l’image sont blanches : on remplace ce blanc par la couleur de rareté.
  const { teinte, dessin } = coffre;
  teinte.width = COFFRE.largeur;
  teinte.height = COFFRE.hauteur;
  const g = teinte.getContext("2d");
  g.drawImage(dessin, colonne * 96, 0, 96, 80, 0, 0, 96, 80);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = couleur;
  g.fillRect(0, 0, 96, 80);
  return teinte;
}
