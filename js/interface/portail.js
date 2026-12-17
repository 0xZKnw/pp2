function ouvrirPortail(scene) {
  // Superpose un dessin basse résolution au menu pendant le passage dans le temps.
  const toile = document.createElement("canvas");
  toile.id = "portail";
  toile.setAttribute("aria-hidden", "true");
  document.body.append(toile);
  const dessin = toile.getContext("2d");
  jouerSon(sonPortail);

  // Garde le portail devant le chargement, puis découvre la première image du jeu.
  scene.scene.get("infini").events.once("create", () => {
    // La scène est prête. Retirer la toile après le fondu évite une image vide.
    toile.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260 })
      .finished.then(() => toile.remove());
  });

  return new Promise(resolve => {
    // Phaser fournit une progression de 0 à 1 indépendante du nombre d’images par seconde.
    scene.tweens.addCounter({
      from: 0, to: 1, duration: 1750,
      onUpdate: animation => {
        // Le menu disparaît pendant le premier septième de la traversée.
        const progression = animation.getValue();
        accueil.style.opacity = Math.max(0, 1 - progression * 7);
        dessinerPortail(dessin, progression);
      },
      onComplete: resolve,
    });
  });
}

function dessinerPortail(ctx, t) {
  // Ouvre le cadran, puis accélère la traversée pendant le dernier tiers.
  // Le petit côté garde 240 cases en portrait comme en paysage. Chaque case grandit avec la fenêtre.
  const pixel = Math.min(innerWidth, innerHeight) / 240;
  const largeur = Math.round(innerWidth / pixel);
  const hauteur = Math.round(innerHeight / pixel);
  if (ctx.canvas.width !== largeur || ctx.canvas.height !== hauteur) {
    ctx.canvas.width = largeur;
    ctx.canvas.height = hauteur;
  }
  const ouverture = 1 - (1 - Math.min(1, t * 3)) ** 3;
  const plongee = Math.max(0, (t - .62) / .38) ** 3;
  const distance = Math.hypot(largeur, hauteur) / 2;
  const rayon = 77 * ouverture + 11 * t + distance * 3 * plongee;
  const tour = 2 * Math.PI;
  const rotation = -t * 3 - plongee * 2;

  ctx.clearRect(0, 0, largeur, hauteur);
  ctx.save();
  ctx.translate(Math.floor(largeur / 2), Math.floor(hauteur / 2));
  ctx.fillStyle = "rgba(14, 8, 53, " + .55 * ouverture + ")";
  ctx.fillRect(-largeur / 2 - 1, -hauteur / 2 - 1, largeur + 2, hauteur + 2);

  function arc(r, debut, longueur, epaisseur, couleur) {
    // Trace un fragment de cercle autour du centre du portail.
    ctx.beginPath();
    ctx.arc(0, 0, r, debut, debut + longueur);
    ctx.strokeStyle = couleur;
    ctx.lineWidth = epaisseur;
    ctx.stroke();
  }

  // Halo extérieur et profondeur du tunnel.
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, rayon * 1.4);
  halo.addColorStop(0, "#100d36");
  halo.addColorStop(.38, "#34218a");
  halo.addColorStop(.61, "#703ee5");
  halo.addColorStop(.7, "#48e4ed");
  halo.addColorStop(.74, "#4644ba");
  halo.addColorStop(1, "#4644ba00");
  ctx.fillStyle = halo;
  ctx.fillRect(-distance, -distance, distance * 2, distance * 2);

  // Les bras de la spirale se resserrent vers le point de fuite.
  const couleurs = ["#aa86ff", "#56c3ff", "#65ffe2", "#fcfaff"];
  for (let bras = 0; bras < 4; bras++) {
    for (let i = 0; i < 48; i++) {
      const angle = bras * tour / 4 + rotation * 2 + i * .09;
      const r = rayon * (.04 + i * .014);
      arc(r, angle, .11, 1 + r * .065, couleurs[Math.floor(i / 12)]);
    }
  }
  // Le cœur s’illumine au moment de traverser le portail.
  const coeur = ctx.createRadialGradient(0, 0, 0, 0, 0, rayon * .42);
  coeur.addColorStop(0, "#fffceb");
  coeur.addColorStop(.24, "#71ffe6");
  coeur.addColorStop(1, "#7044ff00");
  ctx.globalAlpha = Math.min(1, plongee * 6);
  ctx.fillStyle = coeur;
  ctx.fillRect(-distance, -distance, distance * 2, distance * 2);
  ctx.globalAlpha = 1;
  arc(rayon, 0, tour, 5, "#4bf9e6");
  arc(rayon, 0, tour, 2, "#fffce7");
  arc(rayon * .84, 0, tour, 1, "#ffe4a3");
  for (let i = 0; i < 8; i++) {
    arc(rayon * 1.09, i * tour / 8 - rotation, .51, 2, "#93faff");
  }

  // Les repères et les aiguilles tournent à rebours à des vitesses différentes.
  ctx.save();
  ctx.globalAlpha = ouverture * Math.max(0, 1 - plongee * 7);
  ctx.save();
  ctx.rotate(rotation * .35);
  for (let i = 0; i < 60; i++) {
    const heure = i % 5 === 0;
    ctx.fillStyle = heure ? "#fff2ac" : "#b5fff8";
    ctx.fillRect(-1, -rayon * .82, heure ? 3 : 1, heure ? 9 : 3);
    ctx.rotate(tour / 60);
  }
  ctx.restore();
  function aiguille(angle, longueur) {
    // Trace une aiguille dorée avec un contour sombre.
    ctx.save();
    ctx.rotate(angle);
    ctx.fillStyle = "#221544";
    ctx.fillRect(-3, -longueur, 6, longueur + 6);
    ctx.fillStyle = "#ffda71";
    ctx.fillRect(-1, -longueur, 3, longueur + 5);
    ctx.restore();
  }
  aiguille(rotation * 5, rayon * .68);
  aiguille(rotation * 1.6, rayon * .43);
  ctx.fillStyle = "#fff6db";
  ctx.fillRect(-4, -4, 8, 8);
  ctx.restore();

  // Des étincelles convergent vers le cercle, puis filent vers les bords.
  for (let i = 0; i < 110; i++) {
    const angle = i * 2.4 + rotation * .25;
    const r = rayon + ((i * 37 + (1 - t) * 145) % 161);
    ctx.fillStyle = couleurs[i % 4];
    ctx.fillRect(Math.round(Math.cos(angle) * r), Math.round(Math.sin(angle) * r), 2, 2);
  }
  ctx.restore();
}
