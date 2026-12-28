// Les identifiants sont ceux du bestiaire. L’ordre suit les six boutons du mode histoire.
const epoquesCartes = ["moderne", "industrie", "moyen-age", "antiquite", "prehistoire", "jurassique"];
const epoquesDemos = {
  "ouvrir-spinosaure-demo": "jurassique",
  "ouvrir-stanley-demo": "moderne",
  "ouvrir-pilon-demo": "moderne",
  "ouvrir-chevalier-demo": "moyen-age",
  "ouvrir-boss-demo": "industrie",
  "ouvrir-colosse-demo": "industrie",
  "ouvrir-fonderie-demo": "industrie",
  "ouvrir-mammouth-demo": "prehistoire",
  "ouvrir-anubis-demo": "antiquite",
  "ouvrir-nekharos-demo": "antiquite",
  "ouvrir-scorpion-demo": "antiquite",
  "ouvrir-predateur-demo": "jurassique",
};
const dureePassage = 1350;

function solInitial(bossDemo) {
  // Les démos gardent le décor du boss. Le mode normal applique ensuite l’époque de la vague.
  return "sol-" + (epoquesDemos[bossDemo] || "moderne");
}

function carteDeVague(vague) {
  // La vague peut imposer son époque. Sinon, le voyage recommence après le Jurassique.
  if (epoquesCartes.includes(vague.epoque)) return vague.epoque;
  return epoquesCartes[(vague.numero - 1) % epoquesCartes.length];
}

function preparerCartes(scene) {
  // Affiche immédiatement le sol de la première vague ou du boss de démonstration.
  scene.cartes = null;
  // Chaque partie recommence de nuit, même après une victoire contre Anubis.
  eclairerDesert(scene, false);
  if (scene.enfer || scene.bossDemo) return;
  const epoque = carteDeVague(scene.vague);
  scene.prairie.setTexture("sol-" + epoque);
  const toile = scene.textures.createCanvas("passage-epoque", 1, 1);
  const image = scene.add.image(0, 0, "passage-epoque");
  image.setOrigin(0).setScrollFactor(0).setDepth(-2.5).setVisible(false);
  scene.cartes = { epoque, destination: null, toile, image };
  scene.events.once("shutdown", () => {
    // Une nouvelle partie recrée la toile après le nettoyage des images locales.
    sonPassageEpoque.pause();
    scene.textures.remove("passage-epoque");
    scene.cartes = null;
  });
}

function avancerCartes(scene, delta) {
  // Termine le cercle en cours avant de lire la dernière vague demandée par la console.
  const cartes = scene.cartes;
  if (!cartes.destination) {
    const destination = carteDeVague(scene.vague);
    if (destination === cartes.epoque) return;
    cartes.destination = destination;
    cartes.temps = 0;
    cartes.fondu = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const source = scene.textures.get("sol-" + destination).getSourceImage();
    cartes.motif = cartes.toile.getContext().createPattern(source, "repeat");
    cartes.image.setVisible(true);
    jouerSon(sonPassageEpoque);
  }
  cartes.temps += delta;
  const duree = cartes.fondu ? 200 : dureePassage;
  if (cartes.temps >= duree) {
    cartes.epoque = cartes.destination;
    scene.prairie.setTexture("sol-" + cartes.epoque);
    cartes.destination = null;
    cartes.motif = null;
    cartes.image.setVisible(false);
    return;
  }
  dessinerPassage(scene, cartes.temps / duree);
}

function dessinerPassage(scene, progression) {
  // Le nouveau terrain utilise les mêmes coordonnées que l’ancien, même pendant un dash.
  const { toile, image, motif } = scene.cartes;
  const sol = scene.prairie;
  const largeur = sol.width;
  const hauteur = sol.height;
  if (toile.width !== largeur || toile.height !== hauteur) {
    toile.setSize(largeur, hauteur);
    image.setDisplaySize(largeur, hauteur);
  }
  const x = largeur / 2 + scene.cameras.main.followOffset.x;
  const y = hauteur / 2;
  const distance = Math.hypot(Math.max(x, largeur - x), hauteur / 2);
  const rayon = (distance + 26) * progression * (1.3 - 0.3 * progression);
  const crayon = toile.getContext();
  crayon.clearRect(0, 0, largeur, hauteur);
  crayon.save();
  if (scene.cartes.fondu) crayon.globalAlpha = progression;
  crayon.imageSmoothingEnabled = false;
  crayon.translate(-sol.tilePositionX, -sol.tilePositionY);
  crayon.fillStyle = motif;
  crayon.fillRect(sol.tilePositionX, sol.tilePositionY, largeur, hauteur);
  crayon.restore();

  if (scene.cartes.fondu) {
    toile.refresh();
    return;
  }

  // Le dégradé efface l’extérieur du disque et adoucit les 48 pixels de la frontière.
  const bord = crayon.createRadialGradient(x, y, Math.max(0, rayon - 24), x, y, rayon + 24);
  bord.addColorStop(0, "#fff");
  bord.addColorStop(1, "#ffffff00");
  crayon.save();
  crayon.globalCompositeOperation = "destination-in";
  crayon.fillStyle = bord;
  crayon.fillRect(0, 0, largeur, hauteur);
  crayon.restore();
  dessinerCadran(crayon, x, y, rayon, progression);
  toile.refresh();
}

function dessinerCadran(crayon, x, y, rayon, progression) {
  // Les graduations d’une horloge tournent avec le front du passage temporel.
  crayon.save();
  crayon.translate(x, y);
  crayon.globalAlpha = Math.min(1, rayon / 80, (1 - progression) * 5);
  crayon.rotate(progression * Math.PI / 3);
  for (const [largeur, couleur] of [[22, "#63ddff26"], [9, "#91edff55"], [3, "#eefffb"]]) {
    crayon.strokeStyle = couleur;
    crayon.lineWidth = largeur;
    crayon.beginPath();
    crayon.arc(0, 0, rayon, 0, 2 * Math.PI);
    crayon.stroke();
  }
  if (rayon > 40) {
    for (let i = 0; i < 60; i++) {
      const heure = i % 5 === 0;
      crayon.fillStyle = heure ? "#ffe69f" : "#c7faffbc";
      crayon.fillRect(rayon - (heure ? 21 : 12), -1, heure ? 15 : 6, heure ? 4 : 2);
      crayon.rotate(Math.PI / 30);
    }
  }
  crayon.restore();
}
