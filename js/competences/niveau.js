// Montée de niveau : les cristaux rejoignent le joueur, le chiffre claque à l’écran, puis un cœur vient le soigner.
// Les instants sont en millisecondes depuis le début de l’annonce.
const chocNiveau = 300;
const chocCoeur = 1200;
const finNiveau = 1650;
// Taille à l’écran d’un pixel de l’annonce, comme pour le coffre des armes.
const pixelNiveau = 4;

function lancerAnnonceNiveau(scene, annonce, reduit) {
  // Affiche le niveau atteint autour du joueur et renvoie la fonction qui arrête l’animation.
  annonce.innerHTML = '<canvas aria-hidden="true"></canvas><strong>Niveau <b>' + scene.niveau + "</b></strong>";
  const toile = annonce.firstElementChild;
  toile.width = Math.ceil(innerWidth / pixelNiveau);
  toile.height = Math.ceil(innerHeight / pixelNiveau);
  // La caméra donne la place du joueur sur l’écran, même en duo où elle suit le milieu des deux personnages.
  const camera = scene.cameras.main;
  const x = (scene.joueur.x - camera.worldView.x) * camera.zoom;
  const y = (scene.joueur.y - camera.worldView.y) * camera.zoom;
  annonce.style.setProperty("--x", x + "px");
  annonce.style.setProperty("--y", y + "px");
  const barre = document.querySelector("#progression").getBoundingClientRect();
  const vue = {
    g: toile.getContext("2d"), largeur: toile.width, hauteur: toile.height,
    x: Math.round(x / pixelNiveau), y: Math.round(y / pixelNiveau),
    barreX: (barre.left + barre.width / 2) / pixelNiveau, barreY: barre.bottom / pixelNiveau,
  };
  if (reduit) {
    // Sans animation, une seule image montre les rayons et le cœur au-dessus du joueur.
    dessinerAnnonceNiveau(vue, chocCoeur - 150);
    return Object;
  }

  sonNiveau(scene.sound.context);
  const debut = performance.now();
  let image = requestAnimationFrame(avancer);

  function avancer(maintenant) {
    // Redessine l’annonce jusqu’à ce que les cartes prennent sa place.
    dessinerAnnonceNiveau(vue, Math.max(0, maintenant - debut));
    image = requestAnimationFrame(avancer);
  }
  return () => cancelAnimationFrame(image);
}

function dessinerAnnonceNiveau(vue, temps) {
  // Enchaîne les trois moments de l’annonce sur la petite toile.
  vue.g.clearRect(0, 0, vue.largeur, vue.hauteur);
  if (temps < chocNiveau) return dessinerCristauxNiveau(vue, temps / chocNiveau);
  dessinerRayonsNiveau(vue, temps - chocNiveau);
  dessinerEclatsNiveau(vue, temps - chocNiveau, 44, ["#fff1ba", "#ffcd56", "#e58337", "#4fe3c8"], 1);
  dessinerCoeurNiveau(vue, temps);
}

function dessinerCristauxNiveau(vue, progression) {
  // Vide la barre d’expérience vers le joueur, de plus en plus vite.
  const { g } = vue;
  for (let i = 0; i < 20; i++) {
    const trajet = Math.min(1, Math.max(0, progression * 1.5 - i / 40)) ** 2;
    if (trajet === 0 || trajet === 1) continue;
    const courbe = Math.sin(Math.PI * trajet) * (hasardFixe(i) - .5) * 60;
    const x = Math.round(vue.barreX + (hasardFixe(i + 50) - .5) * 30 * (1 - trajet) + (vue.x - vue.barreX) * trajet + courbe);
    const y = Math.round(vue.barreY + (vue.y - vue.barreY) * trajet + courbe / 2);
    g.fillStyle = "#1f8f86";
    g.fillRect(x - 1, y - 2, 3, 5);
    g.fillStyle = i % 3 ? "#4fe3c8" : "#eafff8";
    g.fillRect(x, y - 2, 1, 4);
  }
}

function dessinerRayonsNiveau(vue, age) {
  // Ouvre des rayons dorés derrière le joueur, avec un éclair et deux anneaux au moment du choc.
  const { g, x, y, largeur, hauteur } = vue;
  const portee = Math.hypot(largeur, hauteur) * .6 * Math.min(1, age / 160);
  // Les rayons partent à 14 pixels du centre pour laisser le personnage bien visible.
  const lueur = g.createRadialGradient(x, y, 14, x, y, 15 + portee);
  lueur.addColorStop(0, "#fff1ba00");
  lueur.addColorStop(.06, "#fff1badd");
  lueur.addColorStop(.35, "#ffcd5680");
  lueur.addColorStop(1, "#e5833700");
  g.fillStyle = lueur;
  // La rotation avance par petits crans pour garder l’aspect pixel.
  const rotation = Math.floor(age / 70) * .03;
  for (let i = 0; i < 14; i++) {
    const angle = rotation + i * Math.PI / 7;
    const ouverture = i % 2 ? .09 : .15;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(angle - ouverture) * portee, y + Math.sin(angle - ouverture) * portee);
    g.lineTo(x + Math.cos(angle + ouverture) * portee, y + Math.sin(angle + ouverture) * portee);
    g.fill();
  }
  for (const [depart, couleur] of [[0, "#fff6db"], [180, "#ffcd56"]]) {
    const anneau = (age - depart) / 420;
    if (anneau <= 0 || anneau >= 1) continue;
    g.globalAlpha = 1 - anneau;
    for (let bord = 0; bord < 3; bord++) cercle(g, x, y, Math.round(12 + 95 * (1 - (1 - anneau) ** 2)) - bord, couleur);
    g.globalAlpha = 1;
  }
  if (age < 150) {
    g.fillStyle = "#fffdf0";
    g.globalAlpha = .8 * (1 - age / 150);
    g.fillRect(0, 0, largeur, hauteur);
    g.globalAlpha = 1;
  }
}

function dessinerEclatsNiveau(vue, age, nombre, couleurs, force) {
  // Projette des carrés autour du joueur. Ils ralentissent, retombent un peu puis disparaissent.
  const { g } = vue;
  const vie = age / 1000;
  for (let i = 0; i < nombre; i++) {
    const duree = .5 + .5 * hasardFixe(i + 90);
    if (vie >= duree) continue;
    const angle = (i + hasardFixe(i + 7)) * 2 * Math.PI / nombre;
    const distance = force * (30 + 75 * hasardFixe(i + 21)) * (1 - (1 - vie / duree) ** 3);
    const taille = vie < duree * .6 ? 2 + i % 2 : 1;
    g.fillStyle = couleurs[i % couleurs.length];
    g.fillRect(Math.round(vue.x + Math.cos(angle) * distance), Math.round(vue.y + Math.sin(angle) * distance + 40 * force * vie * vie), taille, taille);
  }
}

function dessinerCoeurNiveau(vue, temps) {
  // Le cœur apparaît à côté du chiffre, monte un peu, puis plonge dans le joueur où il éclate.
  const { g } = vue;
  const depart = chocNiveau + 300;
  if (temps < depart) return;
  if (temps >= chocCoeur) {
    const age = temps - chocCoeur;
    dessinerEclatsNiveau(vue, age, 22, ["#ff384e", "#ff8f9c", "#fff5dc"], .55);
    const anneau = age / 320;
    if (anneau >= 1) return;
    g.globalAlpha = 1 - anneau;
    for (let bord = 0; bord < 2; bord++) cercle(g, vue.x, vue.y, Math.round(8 + 26 * anneau) - bord, "#ff5a6e");
    g.globalAlpha = 1;
    return;
  }
  const trajet = (temps - depart) / (chocCoeur - depart);
  // Une montée lente, puis une chute de plus en plus rapide.
  const chute = trajet ** 3;
  const x = vue.x + 38 * (1 - chute);
  const y = vue.y - 26 * (1 - chute) - 12 * Math.sin(Math.PI * trajet);
  const taille = trajet > .1 && trajet < .9 ? 2 : 1;
  for (let ligne = 0; ligne < pixelsCoeur.length; ligne++) {
    for (let colonne = 0; colonne < pixelsCoeur[ligne].length; colonne++) {
      const couleur = couleursCoeur[pixelsCoeur[ligne][colonne]];
      if (!couleur) continue;
      g.fillStyle = couleur;
      g.fillRect(Math.round(x) + (colonne - 5) * taille, Math.round(y) + (ligne - 5) * taille, taille, taille);
    }
  }
}
