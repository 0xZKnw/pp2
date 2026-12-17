// Cinématique d’entrée d’Anubis : la caméra passe derrière le joueur, qui lève les yeux vers le soleil.
// Le soleil descend, l’éblouit, puis révèle Anubis, son regard et ses trois ankhs. La carte de titre suit.
// Tout est peint en gros pixels sur une petite toile posée sur le jeu. Les fondus sont tramés, comme dans un sprite.
const ANUBIS_CINEMATIQUE = true; // false rend l’ancienne entrée, vue du dessus.
// Mêmes étapes que ANUBIS_AUBE, plus longues. La carte, la musique, la descente et la pose gardent leurs écarts.
// Entre le zénith et « eclot », Anubis dort recroquevillé, englouti dans la lumière. Puis il se déplie.
const ANUBIS_AUBE_CINE = {
  soleil: 2640, zenith: 6400, eclot: 7900, revele: 9400, ankhs: [10100, 10450, 10800], carte: 11800, musique: 12700,
  descente: 14600, pose: 16500, fin: 17300, cinematique: true,
};
// Moments propres à la scène, en millisecondes depuis le début de l’arrivée.
const CINE_ANUBIS = { barres: 600, noir: 900, ouverture: 1300, regard: 2700, bras: 5500, eblouit: 6150, baisse: 8500, retrait: 500 };
// Planche « anubis-eclot » : 4 images roulé en boule, puis 16 où il se déplie jusqu’à l’image 0 de « levite ».
const CINE_ECLOT = { boule: 4, souffle: 260, deplie: 16, pas: 65 };
const CINE_HAUTEUR = 360; // Hauteur de la toile en pixels : un pixel vaut deux pixels de l’écran en 720p, comme les sprites du jeu.
// Du ciel de nuit au blanc du soleil. Le désert s’y lit de haut en bas.
const CINE_CIEL = [
  [10, 7, 24], [18, 11, 38], [26, 16, 48], [36, 22, 64], [51, 32, 78], [74, 42, 90], [106, 51, 96],
  [142, 63, 94], [182, 82, 82], [217, 112, 74], [239, 154, 76], [249, 196, 99], [255, 230, 160], [255, 251, 230],
];
const CINE_BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// Dunes du fond au premier plan : teinte de nuit, teinte en contre-jour, crête éclairée.
// Dune lointaine, pâlie par la brume : les pyramides s’y enfoncent.
const CINE_DUNE_LOIN = { nuit: "#221838", jour: "#b06a68", crete: "#ffdc94", haut: 0.765, houle: 4, frequence: 0.027 };
// Sphinx lointain de profil, tourné vers le soleil. « # » est la pierre, « o » son œil.
const CINE_SPHINX = [
  "........####..........................",
  ".......######.........................",
  ".......#o#####........................",
  "......########........................",
  ".......#######........................",
  "........######........................",
  "........########......................",
  "........#########.....................",
  "........##########..################..",
  "........############################..",
  "........#############################.",
  "........##############################",
  "........##############################",
  "######################################",
];
const CINE_DUNES = [
  { nuit: "#2a1d44", jour: "#9c5256", crete: "#ffd27a", haut: 0.78, houle: 7, frequence: 0.019 },
  { nuit: "#1f1534", jour: "#6a3344", crete: "#f9c463", haut: 0.83, houle: 10, frequence: 0.013 },
  { nuit: "#150e26", jour: "#341a2c", crete: "#ffe6a0", haut: 0.9, houle: 6, frequence: 0.009 },
];

function creerCineAnubis(scene, boss) {
  // Pose la toile par-dessus le jeu et prépare les sprites découpés du joueur, d’Anubis et des ankhs.
  const largeurEcran = window.innerWidth;
  const hauteurEcran = window.innerHeight;
  const echelle = Math.min(largeurEcran, hauteurEcran) / CINE_HAUTEUR;
  const toile = document.createElement("canvas");
  toile.id = "cine-anubis";
  toile.width = Math.round(largeurEcran / echelle);
  toile.height = Math.round(hauteurEcran / echelle);
  toile.setAttribute("aria-hidden", "true");
  document.getElementById("partie").append(toile);
  document.getElementById("partie").classList.add("cinematique");
  const pinceau = toile.getContext("2d");
  pinceau.imageSmoothingEnabled = false;
  const brouillon = document.createElement("canvas");
  brouillon.width = 280;
  brouillon.height = 236;
  const source = (cle) => scene.textures.get(cle).getSourceImage();
  boss.cine = {
    toile, pinceau, ciel: pinceau.createImageData(toile.width, toile.height),
    brouillon, crayon: brouillon.getContext("2d"), motifs: new Map(),
    corps: source("anubis-corps"), eclot: source("anubis-eclot"), ankh: source("anubis-ankh"), soleil: source("anubis-soleil"), dos: source("joueur-dos"),
    grains: [], etoiles: semerEtoilesCine(toile.width, toile.height), secousse: 0,
  };
  boss.cine.crayon.imageSmoothingEnabled = false;
}

function semerEtoilesCine(largeur, hauteur) {
  // Place une fois pour toutes les étoiles du ciel de nuit. Certaines ont une petite croix.
  const etoiles = [];
  for (let i = 0; i < largeur * hauteur / 1400; i++) {
    etoiles.push({ x: Math.floor(Math.random() * largeur), y: Math.floor(Math.random() * hauteur * 0.7), phase: Math.random() * 6.3, croix: Math.random() < 0.12 });
  }
  return etoiles;
}

function retirerCineAnubis(boss) {
  // Enlève la toile. Sans effet si elle n’est plus affichée.
  if (!boss.cine) return;
  boss.cine.toile.remove();
  boss.cine = null;
  document.getElementById("partie").classList.remove("cinematique");
}

function motifCine(cine, couleur, niveau) {
  // Donne une trame de 4 × 4 pixels : niveau va de 0 (vide) à 16 (plein).
  const cle = couleur + niveau;
  if (!cine.motifs.has(cle)) {
    const case4 = document.createElement("canvas");
    case4.width = case4.height = 4;
    const crayon = case4.getContext("2d");
    crayon.fillStyle = couleur;
    for (let i = 0; i < 16; i++) if (CINE_BAYER[i] < niveau) crayon.fillRect(i % 4, Math.floor(i / 4), 1, 1);
    cine.motifs.set(cle, cine.pinceau.createPattern(case4, "repeat"));
  }
  return cine.motifs.get(cle);
}

function tramerCine(cine, couleur, part, x, y, largeur, hauteur, pinceau = cine.pinceau) {
  // Couvre une zone d’une couleur tramée. part va de 0 à 1.
  const niveau = Math.round(Math.max(0, Math.min(1, part)) * 16);
  if (niveau === 0) return;
  if (niveau === 16) pinceau.fillStyle = couleur;
  else pinceau.fillStyle = motifCine(cine, couleur, niveau);
  pinceau.fillRect(x, y, largeur, hauteur);
}

function disqueCine(pinceau, x, y, rayon) {
  // Remplit un disque en lignes de pixels entiers, sans bord adouci.
  for (let dy = -rayon; dy <= rayon; dy++) {
    const demi = Math.floor(Math.sqrt(rayon * rayon - dy * dy));
    pinceau.fillRect(x - demi, y + dy, 2 * demi + 1, 1);
  }
}

function avancerCineAnubis(scene, boss, t, delta) {
  // Peint une image de la scène. Après la carte de titre, seules les bandes noires restent jusqu’à la pose.
  const aube = boss.aube;
  if (t >= aube.pose + CINE_ANUBIS.retrait) return retirerCineAnubis(boss);
  if (!boss.cine) creerCineAnubis(scene, boss);
  const cine = boss.cine;
  const { pinceau, toile } = cine;
  const largeur = toile.width;
  const hauteur = toile.height;
  const barre = Math.round(hauteur * 0.075);
  pinceau.clearRect(0, 0, largeur, hauteur);
  if (passeInstant(t, delta, CINE_ANUBIS.noir)) scene.sonCombat?.("anubisSable");
  if (t >= CINE_ANUBIS.noir && t < aube.carte + 200) peindrePlanCine(scene, boss, cine, t, delta);
  // Avant la coupe, l’écran s’éteint en trame. Après, il se rallume de la même façon.
  if (t < CINE_ANUBIS.ouverture) {
    const noir = t < CINE_ANUBIS.noir ? part(t, CINE_ANUBIS.barres, CINE_ANUBIS.noir) : 1 - part(t, CINE_ANUBIS.noir, CINE_ANUBIS.ouverture);
    tramerCine(cine, "#000000", noir, 0, 0, largeur, hauteur);
  }
  // Bandes de cinéma : elles entrent au début et sortent quand Anubis se pose.
  const entree = adoucir(part(t, 0, CINE_ANUBIS.barres));
  const sortie = adoucir(part(t, aube.pose, aube.pose + CINE_ANUBIS.retrait));
  const bande = Math.round(barre * entree * (1 - sortie));
  pinceau.fillStyle = "#000000";
  pinceau.fillRect(0, 0, largeur, bande);
  pinceau.fillRect(0, hauteur - bande, largeur, bande);
}

function peindrePlanCine(scene, boss, cine, t, delta) {
  // Le plan derrière le joueur : ciel, soleil, Anubis, dunes et joueur, du plus loin au plus proche.
  const aube = boss.aube;
  const { pinceau, toile } = cine;
  const largeur = toile.width;
  const hauteur = toile.height;
  const paysage = largeur >= hauteur;
  const horizon = Math.round(hauteur * 0.8);
  // Le soleil glisse du haut de l’image jusqu’au-dessus du joueur.
  const chute = adoucir(part(t, aube.soleil, aube.zenith));
  const lueur = part(t, aube.soleil - 900, aube.zenith);
  const jour = adoucir(part(t, aube.soleil, aube.zenith + 400));
  const centre = { x: Math.round(largeur * (paysage ? 0.6 : 0.56)), y: Math.round(hauteur * 0.47) };
  const soleil = { x: centre.x, y: Math.round(centre.y - (1 - chute) * (hauteur * 0.5 + 170)), force: lueur };
  // L’éclat : il monte juste avant le zénith, tient un instant puis s’efface.
  const eclat = part(t, CINE_ANUBIS.eblouit, aube.zenith) * (1 - part(t, aube.zenith + 260, aube.zenith + 1300));
  cine.secousse = Math.max(cine.secousse - delta, 0);
  if (passeInstant(t, delta, aube.zenith)) cine.secousse = 520;
  if (passeInstant(t, delta, aube.revele - 450)) cine.secousse = Math.max(cine.secousse, 180);
  for (const instant of aube.ankhs) if (passeInstant(t, delta, instant)) cine.secousse = Math.max(cine.secousse, 140);
  const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ampleur = reduit ? 0 : Math.ceil(cine.secousse / 130) + (t > aube.zenith - 1200 && t < aube.zenith ? 1 : 0);
  const dx = ampleur ? Math.round((Math.random() - 0.5) * 2 * ampleur) : 0;
  const dy = ampleur ? Math.round((Math.random() - 0.5) * 2 * ampleur) : 0;
  peindreCielCine(cine, t, soleil, jour, Math.min(eclat * (reduit ? 0.6 : 1), 1), horizon, dx, dy);
  dessinerEtoilesCine(cine, t, jour, horizon);
  if (t > aube.soleil - 200) {
    const image = Math.floor(t / 110) % 4;
    pinceau.drawImage(cine.soleil, image * 240, 0, 240, 240, soleil.x - 120 + dx, soleil.y - 120 + dy, 240, 240);
  }
  if (t >= aube.zenith) dessinerAnubisCine(scene, boss, cine, t, centre.x + dx, centre.y + 86 + dy);
  peindreDunesCine(cine, t, jour, horizon, dx, dy, largeur, hauteur, paysage);
  avancerGrainsCine(cine, t, delta, jour, largeur, hauteur);
  // Le blanc de l’éclat recouvre tout, sauf le joueur qui reste en ombre chinoise.
  if (eclat > 0) tramerCine(cine, "#fffbe6", eclat * 1.25 - 0.25, 0, 0, largeur, hauteur);
  dessinerJoueurCine(cine, t, aube, jour, eclat, Math.round(largeur * (paysage ? 0.3 : 0.28)) + dx, Math.round(hauteur * 0.9) + 2 + dy);
}

function peindreCielCine(cine, t, soleil, jour, eclat, horizon, dx, dy) {
  // Calcule le ciel pixel par pixel : dégradé de nuit, lever du jour, halo et rayons du soleil, le tout tramé.
  // Le ciel bouge lentement : il n’est recalculé qu’une image sur deux.
  const { ciel, pinceau } = cine;
  cine.cielPair = !cine.cielPair;
  if (cine.cielPair && cine.cielPret && eclat === cine.dernierEclat) return pinceau.putImageData(ciel, 0, 0);
  cine.cielPret = true;
  cine.dernierEclat = eclat;
  const { width: largeur, height: hauteur, data } = ciel;
  const noyau = 70;
  const tour = t / 5200;
  const cosTour = Math.cos(tour);
  const sinTour = Math.sin(tour);
  const sx = soleil.x + dx;
  const sy = soleil.y + dy;
  const force = soleil.force;
  // Le halo et la force des rayons ne dépendent que de la distance au soleil : une table par image suffit.
  const portee = Math.ceil(Math.hypot(largeur, hauteur) + Math.abs(sy)) + 2;
  const halo = cine.halo && cine.halo.length >= portee ? cine.halo : (cine.halo = new Float32Array(portee));
  const rayons = cine.rayons && cine.rayons.length >= portee ? cine.rayons : (cine.rayons = new Float32Array(portee));
  for (let d = 0; d < portee; d++) {
    halo[d] = force * (5 * Math.exp(-(d * d) / (noyau * noyau * 2.2)) + 2.2 * Math.exp(-d / (noyau * 4)));
    rayons[d] = d > noyau && d < noyau * 8 ? force * Math.exp(-d / (noyau * 4.5)) : 0;
  }
  const couleurs = CINE_CIEL;
  for (let y = 0; y < hauteur; y++) {
    const v = Math.min(1, y / horizon);
    const base = (1 + 3 * v) * (1 - jour) + (6.2 + 4 * v) * jour + eclat * 14 - 0.5;
    const ecartY = y - sy;
    const ligne = (y & 3) * 4;
    let place = 4 * y * largeur;
    for (let x = 0; x < largeur; x++) {
      let valeur = base + CINE_BAYER[ligne + (x & 3)] / 16;
      if (force > 0) {
        const ecartX = x - sx;
        const distance = Math.sqrt(ecartX * ecartX + ecartY * ecartY);
        const d = distance | 0;
        valeur += halo[d];
        if (rayons[d] > 0) {
          // Seize rayons aux bords nets : cos(8θ) se calcule sans angle, par un polynôme du cosinus.
          const c = (ecartX * cosTour + ecartY * sinTour) / distance;
          const c2 = c * c;
          const rayon = (((128 * c2 - 256) * c2 + 160) * c2 - 32) * c2 + 1;
          if (rayon > 0.72) valeur += rayons[d] * (rayon > 0.9 ? 2.2 : 1.3);
        }
      }
      const indice = valeur < 0 ? 0 : valeur >= 13 ? 13 : valeur | 0;
      const couleur = couleurs[indice];
      data[place] = couleur[0];
      data[place + 1] = couleur[1];
      data[place + 2] = couleur[2];
      data[place + 3] = 255;
      place += 4;
    }
  }
  pinceau.putImageData(ciel, 0, 0);
}

function dessinerEtoilesCine(cine, t, jour, horizon) {
  // Les étoiles scintillent puis disparaissent une à une quand le jour se lève.
  const pinceau = cine.pinceau;
  for (const etoile of cine.etoiles) {
    if (etoile.y > horizon - 8 || etoile.phase / 6.3 < jour * 1.3) continue;
    const eclat = Math.sin(t / 300 + etoile.phase);
    pinceau.fillStyle = eclat > 0.6 ? "#fffbe6" : eclat > -0.3 ? "#b7a8d6" : "#5d4c86";
    pinceau.fillRect(etoile.x, etoile.y, 1, 1);
    if (etoile.croix && eclat > 0.6) {
      pinceau.fillStyle = "#8a7ab8";
      pinceau.fillRect(etoile.x - 1, etoile.y, 3, 1);
      pinceau.fillRect(etoile.x, etoile.y - 1, 1, 3);
      pinceau.fillStyle = "#fffbe6";
      pinceau.fillRect(etoile.x, etoile.y, 1, 1);
    }
  }
}

function peindreDunesCine(cine, t, jour, horizon, dx, dy, largeur, hauteur, paysage) {
  // Pose les dunes. Elles ne sont redessinées que lorsque la trame du jour change d’un cran.
  const niveau = Math.round(jour * 16);
  const marge = 8;
  if (!cine.dunes || cine.dunes.niveau !== niveau) {
    const toile = cine.dunes?.toile || document.createElement("canvas");
    toile.width = largeur + 2 * marge;
    toile.height = hauteur;
    const crayon = toile.getContext("2d");
    crayon.clearRect(0, 0, toile.width, toile.height);
    dessinerDunesCine(cine, crayon, niveau / 16, toile.width, hauteur, paysage, marge);
    cine.dunes = { toile, niveau };
  }
  cine.pinceau.drawImage(cine.dunes.toile, dx - marge, dy);
}

function dessinerDunesCine(cine, pinceau, jour, largeur, hauteur, paysage, marge) {
  // Trois rangées de dunes. Leur teinte passe de la nuit au contre-jour en trame, et leur crête s’allume.
  const loin = crestesCine(CINE_DUNE_LOIN, -1, largeur, hauteur, marge);
  dessinerPyramidesCine(pinceau, jour, loin, largeur - marge, hauteur, paysage);
  dessinerSphinxCine(pinceau, jour, loin, largeur - marge, hauteur, paysage);
  for (let rang = -1; rang < CINE_DUNES.length; rang++) {
    const dune = rang < 0 ? CINE_DUNE_LOIN : CINE_DUNES[rang];
    const sommets = rang < 0 ? loin : crestesCine(dune, rang, largeur, hauteur, marge);
    pinceau.fillStyle = dune.nuit;
    for (let x = 0; x < largeur; x++) pinceau.fillRect(x, sommets[x], 1, hauteur - sommets[x]);
    // Le contre-jour gagne la dune par la trame, du haut vers le bas.
    if (jour > 0) {
      pinceau.save();
      pinceau.beginPath();
      for (let x = 0; x < largeur; x++) pinceau.rect(x, sommets[x], 1, hauteur - sommets[x]);
      pinceau.clip();
      tramerCine(cine, dune.jour, jour, 0, 0, largeur, hauteur, pinceau);
      pinceau.restore();
    }
    // Crête : un pixel clair, deux quand le soleil est haut.
    const crete = jour > 0.35 ? dune.crete : "#4a3a6a";
    pinceau.fillStyle = crete;
    for (let x = 0; x < largeur; x++) {
      const pente = sommets[Math.min(largeur - 1, x + 1)] - sommets[x];
      pinceau.fillRect(x, sommets[x], 1, jour > 0.7 && pente >= 0 ? 2 : 1);
    }
  }
}

function crestesCine(dune, rang, largeur, hauteur, marge) {
  // Donne la hauteur de la crête d’une dune pour chaque colonne de pixels.
  const sommets = [];
  for (let x = 0; x < largeur; x++) {
    const u = x - marge;
    sommets.push(Math.round(hauteur * dune.haut + dune.houle * Math.sin(u * dune.frequence + rang * 1.7) + dune.houle * 0.4 * Math.sin(u * dune.frequence * 2.9 + rang)));
  }
  return sommets;
}

function dessinerPyramidesCine(pinceau, jour, sommets, largeur, hauteur, paysage) {
  // Deux pyramides lointaines à moitié enfouies : la dune lointaine, peinte après, recouvre leur base.
  // Le soleil est à leur gauche : seule la face gauche et son arête prennent la lumière.
  for (const [place, taille] of paysage ? [[0.82, 30], [0.9, 19]] : [[0.86, 24]]) {
    const x0 = Math.round(largeur * place);
    const sommet = sommets[Math.min(largeur - 1, x0)] - taille;
    for (let i = 0; sommet + i < hauteur; i++) {
      const y = sommet + i;
      pinceau.fillStyle = jour > 0.5 ? "#8a4650" : "#261b3e";
      pinceau.fillRect(x0 - i, y, i, 1);
      pinceau.fillStyle = jour > 0.5 ? "#5a2a3e" : "#1a1230";
      pinceau.fillRect(x0, y, i + 1, 1);
      pinceau.fillStyle = jour > 0.35 ? "#ffd27a" : "#4a3a6a";
      pinceau.fillRect(x0 - i, y, 1, 1);
    }
    // Pointe : un pixel clair au sommet.
    pinceau.fillStyle = jour > 0.35 ? "#fff0c0" : "#5a4a7a";
    pinceau.fillRect(x0, sommet, 1, 1);
  }
}

function dessinerSphinxCine(pinceau, jour, sommets, largeur, hauteur, paysage) {
  // Pose le sphinx pixel par pixel sur la dune lointaine, qui recouvre ensuite le bas de ses pattes.
  // Le soleil est à sa gauche : les bords du haut et de gauche prennent la lumière.
  const x0 = Math.round(largeur * (paysage ? 0.7 : 0.66));
  // Il repose sur le point le plus haut de la crête sous lui : ses pattes restent visibles.
  let crete = hauteur;
  for (let x = x0; x < x0 + CINE_SPHINX[0].length && x < sommets.length; x++) crete = Math.min(crete, sommets[x]);
  const y0 = crete + 1 - CINE_SPHINX.length;
  const clair = jour > 0.35 ? "#ffd27a" : "#4a3a6a";
  const face = jour > 0.5 ? "#8a4650" : "#261b3e";
  const ombre = jour > 0.5 ? "#5a2a3e" : "#1a1230";
  for (let y = 0; y < CINE_SPHINX.length; y++) {
    const ligne = CINE_SPHINX[y];
    for (let x = 0; x < ligne.length; x++) {
      if (ligne[x] === ".") continue;
      const bordHaut = y === 0 || CINE_SPHINX[y - 1][x] === ".";
      const bordGauche = x === 0 || ligne[x - 1] === ".";
      if (ligne[x] === "o") pinceau.fillStyle = jour > 0.5 ? "#2a1020" : "#100a1c";
      else if (bordHaut || bordGauche) pinceau.fillStyle = clair;
      else pinceau.fillStyle = x < 14 ? face : ombre;
      pinceau.fillRect(x0 + x, y0 + y, 1, 1);
    }
  }
  // Sous la dernière ligne, la pierre continue jusqu’en bas : aucun trou si la crête de la dune descend.
  pinceau.fillStyle = ombre;
  pinceau.fillRect(x0, y0 + CINE_SPHINX.length, CINE_SPHINX[0].length, hauteur);
}

function avancerGrainsCine(cine, t, delta, jour, largeur, hauteur) {
  // Le vent pousse des grains de sable vers la gauche. En contre-jour, ils brillent.
  const pinceau = cine.pinceau;
  const grains = cine.grains;
  if (Math.random() < delta / 22) grains.push({ x: largeur + 2, y: hauteur * (0.55 + 0.4 * Math.random()), vx: -(60 + 90 * Math.random()), vy: -6 + 12 * Math.random(), age: 0 });
  for (let i = grains.length - 1; i >= 0; i--) {
    const grain = grains[i];
    grain.age += delta;
    grain.x += grain.vx * delta / 1000;
    grain.y += (grain.vy + 8 * Math.sin(grain.age / 160)) * delta / 1000;
    if (grain.x < -2) {
      grains.splice(i, 1);
      continue;
    }
    pinceau.fillStyle = jour > 0.5 ? (grain.age % 600 < 300 ? "#ffe6a0" : "#f9c463") : "#6a5a8a";
    pinceau.fillRect(Math.round(grain.x), Math.round(grain.y), grain.vx < -120 ? 2 : 1, 1);
  }
  // Les braises lâchées par les ankhs.
  for (let i = (cine.braises || []).length - 1; i >= 0; i--) {
    const braise = cine.braises[i];
    braise.age += delta;
    braise.vy += 90 * delta / 1000;
    braise.x += braise.vx * delta / 1000;
    braise.y += braise.vy * delta / 1000;
    if (braise.age > braise.vie) {
      cine.braises.splice(i, 1);
      continue;
    }
    const reste = 1 - braise.age / braise.vie;
    pinceau.fillStyle = reste > 0.7 ? "#fffbe6" : reste > 0.4 ? "#ffe07a" : reste > 0.15 ? "#ffa733" : "#e2541c";
    pinceau.fillRect(Math.round(braise.x), Math.round(braise.y), 1, 1);
  }
}

function dessinerAnubisCine(scene, boss, cine, t, x, pieds) {
  // Anubis flotte devant le soleil. Une ombre noire cernée d’or, puis son regard, puis ses couleurs.
  const aube = boss.aube;
  const { pinceau, brouillon, crayon } = cine;
  pieds += Math.round(Math.sin(t / 380) * 3);
  const { planche, image } = imageAnubisCine(cine, t, aube);
  const sx = (image % 8) * 280;
  const sy = Math.floor(image / 8) * 236;
  const gauche = x - 140;
  const haut = pieds - 206;
  // Le brouillon garde l’ombre d’Anubis, retournée vers le joueur.
  const ombre = (couleur) => {
    crayon.globalCompositeOperation = "source-over";
    crayon.clearRect(0, 0, 280, 236);
    crayon.save();
    crayon.scale(-1, 1);
    crayon.drawImage(planche, sx, sy, 280, 236, -280, 0, 280, 236);
    crayon.restore();
    crayon.globalCompositeOperation = "source-in";
    crayon.fillStyle = couleur;
    crayon.fillRect(0, 0, 280, 236);
    crayon.globalCompositeOperation = "source-over";
  };
  // Un liseré d’or : l’ombre décalée d’un pixel dans les quatre directions.
  const revele = adoucir(part(t, aube.revele - 100, aube.revele + 700));
  if (revele < 1) {
    ombre("#ffce5c");
    for (const [ex, ey] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) pinceau.drawImage(brouillon, gauche + ex, haut + ey);
  }
  pinceau.save();
  pinceau.translate(gauche + 280, haut);
  pinceau.scale(-1, 1);
  pinceau.drawImage(planche, sx, sy, 280, 236, 0, 0, 280, 236);
  pinceau.restore();
  if (Math.round((1 - revele) * 16) > 0) {
    // L’ombre se retire en trame : les couleurs apparaissent pixel par pixel.
    ombre("#140a22");
    crayon.globalCompositeOperation = "destination-in";
    tramerCine(cine, "#000000", 1 - revele, 0, 0, 280, 236, crayon);
    crayon.globalCompositeOperation = "source-over";
    pinceau.drawImage(brouillon, gauche, haut);
  }
  // Englouti : la lumière du soleil le recouvre en trame, puis se retire jusqu’à ce qu’il se déplie.
  const englouti = 1 - adoucir(part(t, aube.zenith + 300, aube.eclot + 200));
  if (Math.round(englouti * 16) > 0) {
    ombre("#fff3cf");
    crayon.globalCompositeOperation = "destination-in";
    tramerCine(cine, "#000000", englouti, 0, 0, 280, 236, crayon);
    crayon.globalCompositeOperation = "source-over";
    pinceau.drawImage(brouillon, gauche, haut);
  }
  dessinerRegardCine(cine, t, aube, x - 16, pieds - 133);
  dessinerAnkhsCine(scene, cine, t, aube, x, pieds);
}

function imageAnubisCine(cine, t, aube) {
  // Choisit l’image d’Anubis : roulé en boule qui respire, puis qui se déplie, puis sa lévitation habituelle.
  if (t < aube.eclot) return { planche: cine.eclot, image: Math.floor((t - aube.zenith) / CINE_ECLOT.souffle) % CINE_ECLOT.boule };
  const deplie = Math.floor((t - aube.eclot) / CINE_ECLOT.pas);
  if (deplie < CINE_ECLOT.deplie) return { planche: cine.eclot, image: CINE_ECLOT.boule + deplie };
  const ecoule = t - aube.eclot - CINE_ECLOT.deplie * CINE_ECLOT.pas;
  return { planche: cine.corps, image: Math.floor(ecoule / 1500 * 16) % 16 };
}

function dessinerRegardCine(cine, t, aube, x, y) {
  // Ses yeux s’allument : un point rouge et or, puis un trait de lumière qui s’étire et s’éteint.
  const debut = aube.revele - 450;
  if (t < debut) return;
  const pinceau = cine.pinceau;
  const age = t - debut;
  const trait = Math.round(70 * Math.sin(Math.PI * Math.min(1, age / 650)));
  if (trait > 0) {
    pinceau.fillStyle = "#ffa733";
    pinceau.fillRect(x - trait, y, 2 * trait + 1, 1);
    pinceau.fillStyle = "#fffbe6";
    pinceau.fillRect(x - Math.round(trait * 0.45), y, Math.round(trait * 0.9) + 1, 1);
  }
  const battement = Math.floor(t / 140) % 2;
  pinceau.fillStyle = "#e2541c";
  pinceau.fillRect(x - 1, y - 1, 3, 3);
  pinceau.fillStyle = battement ? "#fffbe6" : "#ffe07a";
  pinceau.fillRect(x, y, 1 + battement, 1);
}

function dessinerAnkhsCine(scene, cine, t, aube, x, pieds) {
  // Les trois ankhs s’allument au-dessus de sa tête, chacun dans un éclair blanc et une croix de lumière.
  const pinceau = cine.pinceau;
  for (let rang = 0; rang < 3; rang++) {
    const debut = aube.ankhs[rang];
    if (t < debut) continue;
    const age = t - debut;
    const cote = rang - 1;
    const ax = x + cote * 33;
    const ay = Math.round(pieds - 170 - (cote ? 0 : 12) + Math.sin(t / 420 + rang * 2.1) * 3);
    if (age < 16) {
      cine.braises = cine.braises || [];
      for (let i = 0; i < 18; i++) {
        const angle = Math.random() * Math.PI * 2;
        const force = 40 + 80 * Math.random();
        cine.braises.push({ x: ax, y: ay, vx: Math.cos(angle) * force, vy: Math.sin(angle) * force - 30, age: 0, vie: 500 + 500 * Math.random() });
      }
    }
    // Halo tramé, deux anneaux qui respirent.
    const souffle = Math.round(2 * Math.sin(t / 210 + rang * 2));
    pinceau.fillStyle = motifCine(cine, "#ffb63d", 5);
    disqueCine(pinceau, ax, ay, 25 + souffle);
    pinceau.fillStyle = motifCine(cine, "#ffe9a8", 9);
    disqueCine(pinceau, ax, ay, 15 + souffle);
    // Croix de lumière à l’allumage.
    const croix = Math.round(120 * (1 - Math.min(1, age / 420)));
    if (croix > 0) {
      pinceau.fillStyle = "#fffbe6";
      pinceau.fillRect(ax - croix, ay, 2 * croix + 1, 1);
      pinceau.fillRect(ax, ay - croix, 1, 2 * croix + 1);
    }
    const image = age < 160 ? 8 : Math.floor(t / 95 + rang * 3) % 8;
    pinceau.drawImage(cine.ankh, (image % 8) * 30, Math.floor(image / 8) * 40, 30, 40, ax - 15, ay - 20, 30, 40);
  }
}

function dessinerJoueurCine(cine, t, aube, jour, eclat, x, pieds) {
  // Le joueur, de dos. Il lève la tête, se protège les yeux de l’éclat, puis baisse le bras pour regarder.
  const pinceau = cine.pinceau;
  const souffle = Math.floor(t / 800) % 2;
  let pose = souffle;
  if (t > CINE_ANUBIS.regard) pose = 2 + souffle;
  const bras = part(t, CINE_ANUBIS.bras, CINE_ANUBIS.bras + 420) - part(t, CINE_ANUBIS.baisse, CINE_ANUBIS.baisse + 420);
  if (bras > 0) pose = bras < 0.34 ? 4 : bras < 0.67 ? 5 : 6 + souffle;
  const gauche = x - 16;
  const haut = pieds - 48;
  pinceau.drawImage(cine.dos, pose * 32, 0, 32, 48, gauche, haut, 32, 48);
  if (jour > 0) {
    // Le contre-jour gagne le corps en trame.
    const { brouillon, crayon } = cine;
    crayon.clearRect(0, 0, 32, 48);
    crayon.drawImage(cine.dos, pose * 32, 48, 32, 48, 0, 0, 32, 48);
    crayon.globalCompositeOperation = "destination-in";
    tramerCine(cine, "#000000", jour, 0, 0, 32, 48, crayon);
    crayon.globalCompositeOperation = "source-over";
    pinceau.drawImage(brouillon, 0, 0, 32, 48, gauche, haut, 32, 48);
  }
  if (eclat > 0.2) {
    // Ébloui, il n’est plus qu’une ombre devant le blanc.
    const { brouillon, crayon } = cine;
    crayon.clearRect(0, 0, 32, 48);
    crayon.drawImage(cine.dos, pose * 32, 0, 32, 48, 0, 0, 32, 48);
    crayon.globalCompositeOperation = "source-in";
    crayon.fillStyle = "#140a22";
    crayon.fillRect(0, 0, 32, 48);
    crayon.globalCompositeOperation = "source-over";
    pinceau.drawImage(brouillon, 0, 0, 32, 48, gauche, haut, 32, 48);
  }
}
