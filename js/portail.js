// Le menu de Phaser pilote le dessin à la résolution des sprites du jeu.
const toilePortail = document.createElement("canvas");
toilePortail.width = 384;
toilePortail.height = 216;
toilePortail.setAttribute("aria-hidden", "true");
const paysageFixe = document.createElement("canvas");
paysageFixe.width = 384;
paysageFixe.height = 216;

function peindreVallee() {
  // Superpose le ciel du soir, les remparts et les gradins du portail.
  const c = paysageFixe.getContext("2d");
  const nuit = "#15152f";
  function bloc(x, y, l, h, teinte) {
    // Conserve un bord net même pour les marches les plus éloignées.
    c.fillStyle = teinte;
    c.fillRect(Math.floor(x), Math.floor(y), Math.ceil(l), Math.ceil(h));
  }

  const ciel = ["#191745", "#272260", "#433079", "#643584", "#923f85", "#c9587e", "#eb7170", "#ff995e", "#ffbf69", "#ffdb86"];
  for (let i = 0; i < ciel.length; i++) bloc(0, i * 12, 384, 12, ciel[i]);
  for (let i = 0; i < 145; i++) {
    const x = (i * 79) % 384;
    const y = 31 + (i * 47) % 76;
    bloc(x, y, 4 + i * 9 % 31, 1 + i % 2, ciel[Math.floor(y / 12) - 1]);
  }
  for (let i = 0; i < 19; i++) {
    const x = i * 89 % 384;
    const y = 51 + i * 29 % 53;
    for (let j = 0; j < 5; j++) {
      bloc(x + j * 7, y - (j * i % 6), 12, 6, "#be527c");
    }
    bloc(x + 4, y + 6, 39, 1, "#ffb06a");
    bloc(x - 9, y + 7, 18, 1, "#ffca70");
  }
  for (let i = 0; i < 3; i++) {
    for (let x = 0; x < 384; x += 2) {
      const relief = Math.abs(Math.sin(x * .044 + i)) * 14 + Math.cos(x * .097 + i * 2) * 6 + x * 13 % 5;
      const y = 117 + 13 * i - Math.abs(192 - x) * .11 - relief;
      bloc(x, y, 2, 60, ["#b75074", "#783d73", "#452f64"][i]);
    }
  }
  for (const [x, y, l] of [[24, 53, 12], [39, 84, 9], [63, 96, 7], [74, 91, 4], [273, 89, 8], [284, 78, 13], [302, 65, 8], [318, 83, 6], [352, 43, 16]]) {
    bloc(x, y, l, 64, "#40275c");
    bloc(x + 1, y + 1, 2, 56, "#734071");
    for (let i = 0; i < l; i++) bloc(x + i, y - Math.min(i, l - i) * 2, 1, l + 1, "#332456");
    for (let i = 0; i < 4; i++) bloc(x + l / 2, y + 3 + i * 8, 1, 3, "#ffbc61");
    bloc(x + l / 2, y - l - 5, 1, 10, "#332456");
    bloc(x + l / 2, y - l - 5, 6, 2, "#ce4667");
  }
  bloc(0, 131, 384, 85, "#573461");
  for (let i = 0; i < 144; i++) {
    const y = 131 + i * 13 % 39;
    const x = i * 43 % 384;
    bloc(x, y, i % 16 + 1, 1, Math.abs(x - 192) < 70 ? "#ec836d" : "#805080");
  }
  for (let i = 0; i < 32; i++) {
    const x = i * 59 % 384;
    if (Math.abs(x - 192) < 63) continue;
    const h = 18 + i * 17 % 45;
    bloc(x, 159 - h, 2, h, nuit);
    for (let j = 0; j < h; j += 3) {
      const r = Math.floor(j * .17 + j % 4);
      bloc(x - r, 159 - h + j, 2 * r + 2, 3, "#29214b");
    }
  }
  for (const sens of [-1, 1]) {
    const x = sens === -1 ? 0 : 384;
    for (let i = 0; i < 90; i++) {
      bloc(x - sens * 2 * i, 113 + i * .63 + (i * 7 % 4), 3, 104, nuit);
    }
    for (const distance of [62, 92, 154]) {
      const milieu = 192 + sens * distance;
      const y = distance === 92 ? 107 : distance === 62 ? 74 : 34;
      const l = distance === 154 ? 13 : 7;
      bloc(milieu - l, y, l * 2, 120, "#241b41");
      bloc(milieu - l, y, 3, 108, "#47305d");
      bloc(milieu - l * sens, y, 2, 94, "#ee8057");
      for (let j = 0; j < 4; j++) {
        const base = y + j * 24;
        bloc(milieu - l - 2, base, 2 * l + 4, 4, "#110f29");
        bloc(milieu - l - 2, base, 2 * l + 4, 1, "#b4606b");
      }
      bloc(milieu - l - 4, y - 4, 2 * l + 8, 5, "#38254e");
      bloc(milieu - l - 4, y - 4, 2 * l + 8, 1, "#ffca66");
      for (let j = 0; j < 4; j++) bloc(milieu - 3 + j, y + 11 - j, 7 - 2 * j, 1 + 2 * j, "#ffae58");
      bloc(milieu, y + 6, 1, 13, "#fff5ab");
    }
  }
  bloc(0, 174, 384, 42, nuit);
  for (let j = 0; j < 7; j++) {
    const largeur = 46 + j * 11;
    const y = 150 + j * 6;
    bloc(192 - largeur, y, largeur * 2, 8, nuit);
    bloc(192 - largeur, y, largeur * 2, 2, j === 0 ? "#ffd889" : "#65406a");
    for (let i = -largeur; i < largeur; i += 13) bloc(192 + i, y + 2, 11, 3, "#312249");
    bloc(192 - largeur, y, 4, 2, "#ff9c5e");
    bloc(188 + largeur, y, 4, 2, "#ff9c5e");
  }
}
peindreVallee();

// Un même paysage accompagne chaque rareté du portail jusqu’à la fiche de collection.
const horizons = [];

function peindreHorizon(rang) {
  // Compose un ciel, un astre et trois plans de relief à la résolution du jeu.
  const image = document.createElement("canvas");
  image.width = 384;
  image.height = 216;
  const c = image.getContext("2d");
  const palettes = [
    ["#25213e", "#494572", "#867aa8", "#ebc69e", "#ffedc5", "#5a527c", "#343158"],
    ["#0b2443", "#10525c", "#2e9383", "#9bd777", "#fbffb3", "#25666d", "#183c52"],
    ["#101c54", "#154997", "#239cdb", "#73e6ff", "#ecffff", "#2666ac", "#1a3769"],
    ["#241049", "#552385", "#ad51cc", "#ff91ab", "#fff4c4", "#742a86", "#361c62"],
    ["#6e173a", "#c23a2d", "#f67b1d", "#ffcc41", "#fff6ae", "#c45420", "#702436"],
    ["#100d34", "#390e4d", "#a71953", "#ff334d", "#ffdfa6", "#710f44", "#340e36"],
  ];
  const [haut, milieu, bas, horizon, soleil, loin, proche] = palettes[rang];
  const nuit = "#100d28";
  function bloc(x, y, l, h, teinte) {
    // Pose des aplats opaques sur la grille.
    c.fillStyle = teinte;
    c.fillRect(Math.floor(x), Math.floor(y), l, h);
  }
  function disque(rayon, teinte) {
    // Centre le disque derrière la récompense.
    for (let y = -rayon; y <= rayon; y++) {
      const r = Math.floor(Math.sqrt(rayon * rayon - y * y));
      bloc(192 - r, 94 + y, r * 2 + 1, 1, teinte);
    }
  }
  bloc(0, 0, 384, 216, haut);
  for (const [y, teinte] of [[35, milieu], [76, bas], [112, horizon], [148, proche]]) {
    bloc(0, y, 384, 216 - y, teinte);
    for (let i = 0; i < 53; i++) {
      const x = (73 * i + y) % 402 - 18;
      bloc(x, y - (i * 13 % 10), 5 + i * 7 % 33, i * 13 % 10 + 1, teinte);
      bloc(x + 8, y - (i * 7 % 17), 3 + i % 10, 1, teinte);
    }
  }
  for (let i = 0; i < 110; i++) {
    const x = i * 101 % 384;
    const y = i * 71 % 83;
    bloc(x, y, 1, 1, i % 3 ? soleil : horizon);
    if (i % 9 === 0) {
      bloc(x - 1, y, 3, 1, soleil);
      bloc(x, y - 2, 1, 5, soleil);
    }
  }
  if (rang === 5) {
    disque(83, milieu);
    disque(77, bas);
    disque(73, horizon);
    disque(69, soleil);
    disque(66, nuit);
    // L’anneau passe derrière l’éclipse, puis revient devant sur le bord inférieur.
    for (let x = -141; x <= 141; x++) {
      const y = Math.floor(22 * Math.sqrt(1 - (x / 141) ** 2));
      for (const sens of [-1, 1]) {
        const v = Math.floor(sens * y - x * .26);
        if (x * x + v * v < 64 * 64) continue;
        bloc(192 + x, 94 + v, 1, 4, bas);
        bloc(192 + x, 94 + v, 1, 1, soleil);
        bloc(192 + x, 99 + v, 1, 1, horizon);
      }
    }
  } else {
    disque(71, horizon);
    disque(64, soleil);
    if (rang === 3) {
      for (let y = -50; y <= 50; y++) {
        const r = Math.floor(Math.sqrt(2500 - y * y));
        bloc(179 - r, 87 + y, 2 * r, 1, milieu);
      }
    }
  }
  for (let plan = 0; plan < 3; plan++) {
    const teinte = [loin, proche, nuit][plan];
    for (let x = 0; x < 384; x += 2) {
      const pente = Math.abs(x - 192) * (.36 + .05 * plan);
      const pics = 9 * Math.sin(x / 8 + plan) + 10 * Math.cos(x / 17 - plan) + x * 7 % 5;
      const y = 158 + plan * 26 - pente - pics;
      bloc(x, y, 2, 216 - Math.floor(y), teinte);
      if (x % 6 === 0) bloc(x, y, 2, 1, plan === 0 ? soleil : loin);
    }
    for (const sens of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const x = 192 + sens * (78 + 19 * i + 9 * plan);
        const y = 131 + plan * 25 - i * 9 - (i * 17 + 3 * plan) % 22;
        if (rang === 4) {
          const hautPilier = y - 16 - i * 5;
          bloc(x - 6, hautPilier, 13, 94, teinte);
          bloc(x - 8, hautPilier, 17, 4, teinte);
          bloc(x - 7, hautPilier - 2, 15, 2, soleil);
          bloc(x - 4 * sens, hautPilier + 4, 2, 46, horizon);
          bloc(x, hautPilier + 10, 1, 6, soleil);
          if (i % 2) {
            for (let j = 0; j < 12; j++) bloc(x - 12 + j, hautPilier - j, 25 - 2 * j, 1, teinte);
            bloc(x, hautPilier - 21, 1, 18, teinte);
            bloc(x, hautPilier - 20, 7, 3, horizon);
          }
        } else if (rang === 5) {
          for (let j = 0; j < 22; j++) {
            bloc(x + sens * Math.floor(j / 2) - Math.floor(j / 3), y - 22 + j, 1 + Math.floor(j / 1.5), 56, teinte);
          }
          bloc(x, y - 17, 1, 6, horizon);
        } else {
          for (let j = 0; j < 14; j++) {
            const largeur = 1 + Math.floor(j / 2);
            bloc(x - largeur, y + j * 2, largeur * 2, 3, teinte);
          }
          bloc(x - 1, y + 26, 3, 36, teinte);
        }
      }
    }
  }
  // Le bas sombre réserve un espace lisible pour le nom.
  bloc(0, 186, 384, 30, nuit);
  return image;
}

function horizonArme(rang) {
  // Garde un seul dessin en mémoire par rareté.
  if (!horizons[rang]) horizons[rang] = peindreHorizon(rang);
  return horizons[rang];
}

function animerMenu() {
  // Phaser arrête automatiquement cette mise à jour en entrant en partie.
  if (atelier.hidden || (invocation.hidden && sequence.hidden)) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    if (tirageMenu) montrerLots();
  } else {
    dessinerPortail(this, performance.now());
  }
}

function dessinerPortail(scene, maintenant) {
  // Anime les signes du tirage et ne dévoile l’objet qu’à la fin du voyage.
  const c = toilePortail.getContext("2d");
  c.imageSmoothingEnabled = false;
  const tour = Math.PI * 2;
  const t = maintenant / 1000;
  const tirage = tirageMenu;
  const age = tirage ? (maintenant - tirage.debut) / 1000 : 0;
  const signe = tirage?.signe;
  if (tirage && age >= tirage.duree) {
    montrerLots();
    return;
  }
  let plan;
  if (tirage) {
    for (const sceneCourante of tirage.scenes) {
      if (age >= sceneCourante.debut) plan = sceneCourante;
    }
  }
  const phase = plan?.phase ?? -1;
  const p = plan ? (age - plan.debut) / plan.secondes : 0;
  const arme = plan?.arme;
  const rang = arme?.rang || 0;
  const retourTemps = signe === "Rewind";
  const double = signe === "Double impact" || signe === "Paradoxe";
  const secret = signe === "Time Travel";
  const teinte = ["#fffbdd", "#67ffc1", "#45cfff", "#cd7aff", "#ffbb26", "#ff3559"];
  const sombre = ["#787799", "#176d67", "#1645a1", "#5a2592", "#ac3917", "#920f45"];
  const couleur = retourTemps && phase < 2 ? 2 : rang;
  const or = "#ffb34e";
  const jour = "#fff4bf";
  const nuit = "#120f2c";
  const audio = scene.sound.context;
  const indice = document.getElementById("indice");

  function bloc(x, y, l, h, fond) {
    // Aligne les particules sur les pixels du paysage.
    c.fillStyle = fond;
    c.fillRect(Math.round(x), Math.round(y), l, h);
  }

  function trait(x, y, X, Y, epaisseur, fond) {
    // Trace les aiguilles et les rayons en petits carrés.
    const n = Math.ceil(Math.max(Math.abs(x - X), Math.abs(y - Y))) || 1;
    for (let i = 0; i <= n; i++) bloc(x + (X - x) * i / n, y + (Y - y) * i / n, epaisseur, epaisseur, fond);
  }

  function rond(x, y, r, fond) {
    // Remplit chaque rangée du disque sans lissage.
    r = Math.round(r);
    for (let i = -r; i <= r; i++) {
      const d = Math.floor(Math.sqrt(r * r - i * i));
      bloc(x - d, y + i, 2 * d + 1, 1, fond);
    }
  }

  function etoile(x, y, r, fond) {
    // Fait scintiller les points les plus proches.
    bloc(x - r, y, r * 2 + 1, 1, fond);
    bloc(x, y - r, 1, r * 2 + 1, fond);
    if (r >= 3) bloc(x - 1, y - 1, 3, 3, jour);
  }

  function personnage(x, y, ligne, taille, miroir = false) {
    // Anime les seize poses du joueur, de face ou en course.
    const nom = ligne < 0 ? "joueur-attente" : "joueur-course";
    const source = scene.textures.get(nom).getSourceImage();
    const frame = Math.floor(t * (ligne < 0 ? 12 : 32)) % 16;
    c.save();
    c.translate(Math.round(x), Math.round(y));
    if (miroir) c.scale(-1, 1);
    c.drawImage(source, frame * 32, Math.max(ligne, 0) * 48, 32, 48, -16 * taille, -48 * taille, 32 * taille, 48 * taille);
    c.restore();
  }

  function cadran(x, y, r, rotation, accent) {
    // Les douze repères restent fixes pendant l’accélération des aiguilles.
    rond(x, y, r + 3, nuit);
    rond(x, y, r + 1, or);
    rond(x, y, r, "#853749");
    rond(x, y, r - 2, jour);
    rond(x, y, r - 3, nuit);
    rond(x, y, r - 10, accent);
    rond(x, y, r - 11, "#272152");
    for (let i = 0; i < 60; i++) {
      const a = i * tour / 60;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      const long = i % 5 === 0;
      const l = long ? 9 : 6;
      trait(x + dx * (r - 5), y + dy * (r - 5), x + dx * (r - l), y + dy * (r - l), long ? 2 : 1, long ? jour : or);
      if (long) {
        const angle = a + rotation * .08;
        const rayon = r - 15;
        etoile(x + Math.cos(angle) * rayon, y + Math.sin(angle) * rayon, i % 15 ? 1 : 3, accent);
      }
    }
    for (const a of [rotation, rotation / 12 + 3]) {
      const l = (a === rotation ? .67 : .44) * r;
      trait(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, 3, or);
      trait(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, 1, jour);
    }
    rond(x, y, 5, or);
    rond(x, y, 3, nuit);
    rond(x, y, 2, accent);
  }

  function tunnel(temps, x, y, couleur) {
    // Projette les débris vers la caméra, ou en sens inverse pour Rewind.
    for (let j = 0; j < 8; j++) {
      const r = ((j / 8 + temps * .86) % 1 + 1) % 1;
      c.strokeStyle = j % 2 ? sombre[couleur] : teinte[couleur];
      c.lineWidth = 1 + r * 3;
      c.beginPath();
      c.arc(x, y, 9 + r * r * 235, temps + j, temps + j + 4.8);
      c.stroke();
    }
    for (let i = 0; i < 108; i++) {
      const a = i * 2.4 + temps * .32;
      const p = ((i * .397 + temps * (1 + i % 5 * .16)) % 1 + 1) % 1;
      const d = 13 + p * p * 207;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      const fin = d * (i % 3 ? 1.18 : 1.57);
      trait(x + d * dx, y + d * dy, x + fin * dx, y + fin * dy, i % 6 ? 1 : 2, i % 7 ? teinte[couleur] : jour);
    }
    rond(x, y, 25, sombre[couleur]);
    rond(x, y, 21, teinte[couleur]);
    rond(x, y, 17, jour);
  }

  function vestiges(p) {
    // Les silhouettes de trois époques défilent de part et d’autre du passage.
    for (let i = 0; i < 6; i++) {
      const profondeur = (p * 1.4 + i * .17) % 1;
      const sens = i % 2 ? 1 : -1;
      c.save();
      c.translate(192 + sens * (34 + 184 * profondeur ** 2), 104 + (i % 3 - 1) * profondeur * 73);
      c.scale(.2 + profondeur * 1.3, .2 + profondeur * 1.3);
      c.globalAlpha = Math.min(1, profondeur * 3);
      const bord = teinte[couleur];
      if (i % 3 === 0) {
        for (let j = 0; j < 20; j++) {
          bloc(-j, j - 12, j * 2 + 1, 1, sombre[couleur]);
          bloc(-j, j - 12, j + 1, 1, bord);
        }
      } else if (i % 3 === 1) {
        bloc(-14, -3, 28, 12, sombre[couleur]);
        for (const x of [-14, -3, 8]) {
          const y = x === -3 ? -18 : -10;
          bloc(x, y, 7, 9 - y, bord);
          for (let j = 0; j < 5; j++) bloc(x - 1 + j, y - 2 * j, 9 - j * 2, 2, bord);
          bloc(x + 3, y + 3, 2, 4, nuit);
        }
      } else {
        for (let j = 0; j < 7; j++) {
          const h = 8 + j * 13 % 22;
          bloc(-16 + j * 5, 9 - h, 5, h, sombre[couleur]);
          bloc(-16 + j * 5, 9 - h, 1, h, bord);
          bloc(-15 + j * 5, 11 - h, 3, 1, jour);
        }
      }
      bloc(-18, 9, 36, 1, jour);
      c.restore();
    }
  }

  function exposer(objet, taille, rotation = -.53, hauteurCentre = 94) {
    // Présente la texture réelle, agrandie et inclinée.
    const source = scene.textures.get(objet.id).getSourceImage();
    c.save();
    c.translate(192, hauteurCentre);
    c.rotate(rotation);
    const largeur = Math.min(taille, 201 * innerWidth / innerHeight);
    const hauteur = largeur * source.height / source.width;
    c.shadowColor = "#100c27";
    c.shadowOffsetY = 4;
    c.drawImage(source, -largeur / 2, -hauteur / 2, largeur, hauteur);
    c.restore();
  }

  if (tirage && tirage.plan !== plan) {
    tirage.plan = plan;
    tirage.phase = phase;
    indice.classList.toggle("revelation", phase === 3);
    indice.style.color = raretes[couleur].couleur;
    indice.textContent = "";
    if (phase === 0) {
      noteTirage(audio, 98, 1.7, .42, 0, "triangle");
      noteTirage(audio, 196, 1.2, .17, .14, "sine");
    }
    if (phase === 1) {
      noteTirage(audio, 65, .75, .48, 0, "sine");
      if (double) {
        indice.textContent = signe;
        noteTirage(audio, 155, .7, .31, .12, "triangle");
      }
    }
    if (phase === 2) {
      indice.textContent = rang < 4 || retourTemps ? "" : signe;
      noteTirage(audio, secret ? 1200 : 78, .43, .35, 0, "sine");
    }
    if (phase === 3) {
      sonRevelation(audio, rang);
      indice.style.color = raretes[rang].couleur;
      indice.textContent = raretes[rang].nom.toUpperCase() + "\n" + arme.nom;
    }
  }
  if (tirage && phase < 2) {
    const n = Math.floor(p * (phase ? 22 : 12));
    if (n !== tirage.note) {
      tirage.note = n;
      if (!phase) sonCran(audio, n);
      const note = [147, 196, 220, 294, 330, 392, 440][n % 7];
      noteTirage(audio, note * (1 + Math.floor(n / 7)), .25, .16, 0, "triangle");
    }
  }

  if (phase <= 0) {
    c.drawImage(paysageFixe, 0, 0);
    for (let i = 0; i < 96; i++) {
      const y = i * 37 % 155;
      const x = i * 97 % 384;
      etoile(x, y < 48 ? y : y - (t * 10 + i) % 19, Math.sin(t * 3 + i) > .86 ? 1 : 0, y < 48 ? jour : or);
    }
    const charge = chargeDepuis ? Math.min(1, (maintenant - chargeDepuis) / 1100) : Math.min(1, p * 1.5);
    const bond = Math.max(0, (p - .69) / .31);
    const angle = t * .45 + charge * charge * 11;
    for (let i = 0; i < 12; i++) {
      const a = i * tour / 12 + angle * .045;
      const x = 192 + Math.cos(a) * 51;
      const y = 83 + Math.sin(a) * 51;
      etoile(x, y, 4, nuit);
      etoile(x, y, 2, i < charge * 12 ? jour : or);
    }
    cadran(192, 83, 45, double ? -angle : angle, tirage ? teinte[couleur] : "#6affeb");
    if (tirage?.lots.length === 10 && bond === 0) {
      // Chaque éclat de la couronne correspond à une place de la multi.
      for (let i = 0; i < Math.min(10, Math.floor(p * 35)); i++) {
        const a = i * tour / 10 + p * 2;
        const x = 192 + Math.cos(a) * (37 - 8 * charge);
        const y = 83 + Math.sin(a) * (37 - 8 * charge);
        const couleurLot = raretes[retourTemps ? 2 : tirage.lots[i].arme.rang].couleur;
        for (let j = -4; j <= 4; j++) {
          const r = Math.floor((4 - Math.abs(j)) * .8);
          bloc(x - r, y + j, 1 + 2 * r, 1, couleurLot);
        }
        bloc(x - 1, y - 2, 1, 3, jour);
      }
    }
    if (signe === "Météore" || double) {
      const x = 335 - 315 * p;
      const y = 3 + 125 * p;
      for (let i = 0; i < 9; i++) trait(x, y + i, x + 70 - i * 3, y - 40 + i * 2, 1, i < 5 ? or : "#e24836");
      rond(x, y + 3, 5, jour);
    }
    if (tirage && rang >= 2 && !retourTemps) {
      c.globalAlpha = Math.min(.85, age * 3);
      personnage(158, 151, -1, 1);
      if (rang >= 3) personnage(226, 151, -1, 1, true);
      if (rang === 5) {
        c.filter = "hue-rotate(155deg) brightness(1.7)";
        personnage(192, 68, 0, 1, true);
        c.filter = "none";
      }
      c.globalAlpha = 1;
    }
    if (!bond) personnage(192, 153, -1, 1);
    if (charge > 0) {
      const taille = Math.round(charge * 21);
      const centre = 97 - charge * 16;
      for (let i = 0; i < 3; i++) {
        const a = i * tour / 3 + charge * 7;
        c.strokeStyle = jour;
        c.lineWidth = 1.4;
        c.beginPath();
        c.arc(192, centre, taille + 4, a, a + 1.3);
        c.stroke();
      }
      rond(192, centre, taille, teinte[couleur]);
      rond(192, centre, taille * .72, jour);
      for (let i = 0; i < 42; i++) {
        const d = 60 - (charge * 90 + i * 31) % 60;
        etoile(192 + Math.cos(i * 5) * d, centre + Math.sin(i * 5) * d, 1, jour);
      }
    }
    if (bond > 0) {
      const rayon = 24 + bond ** 3 * 214;
      rond(192, 83, rayon + 4, jour);
      rond(192, 83, rayon, teinte[couleur]);
      rond(192, 83, rayon * .9, nuit);
      c.save();
      c.beginPath();
      c.arc(192, 83, rayon * .87, 0, tour);
      c.clip();
      tunnel(bond, 192, 83, couleur);
      c.restore();
      personnage(192, 153 - 34 * Math.sin(bond * Math.PI) + 35 * bond, 4, 1 + bond * 1.35);
    }
    return;
  }
  bloc(0, 0, 384, 216, nuit);
  if (phase === 1) {
    const vitesse = p + p * p * 1.5;
    const distance = (1 - p ** 2) * Math.min(112, innerWidth / innerHeight * 68);
    if (double) {
      for (const sens of [-1, 1]) {
        c.save();
        c.beginPath();
        c.rect(sens < 0 ? 0 : 192, 0, 192, 216);
        c.clip();
        tunnel(vitesse, 192 + sens * distance, 99, sens < 0 ? 4 : rang);
        c.restore();
        for (let i = 3; i >= 0; i--) {
          c.globalAlpha = i ? .22 : 1;
          personnage(192 + sens * (distance + 11 * i), 140 + Math.sin(14 * p) * 3, 2, 1.72, sens > 0);
        }
      }
      if (signe === "Paradoxe") {
        const ecart = distance * .8;
        trait(192 - ecart, 97, 192 + ecart, 97, 2, jour);
        etoile(192, 97, Math.floor(p * 18), teinte[5]);
      }
    } else {
      // Le passage traverse trois fenêtres ouvertes sur la forêt, la glace puis le crépuscule.
      const epoque = Math.floor(p * 3);
      const traverser = (p * 3) % 1;
      const zoom = 1 + .68 * traverser ** 2;
      c.save();
      c.globalAlpha = .67 * Math.sin(traverser * Math.PI);
      c.translate(192, 99);
      c.scale(zoom, zoom);
      c.drawImage(horizonArme(epoque + 1), -192, -94);
      c.restore();
      tunnel(vitesse, 192, 100, couleur);
      vestiges(p);
      const x = 192 + Math.sin(p * tour) * 25 * (1 - p);
      const y = 188 - 68 * p;
      for (let i = 3; i >= 0; i--) {
        c.globalAlpha = i ? .14 : 1;
        personnage(x, y + 9 * i, 4, 2.4 - 1.7 * p);
      }
    }
    if (p > .83) {
      const r = (p - .83) / .17;
      rond(192, 99, 240 * r ** 3, jour);
    }
    return;
  }
  if (phase === 2) {
    if (retourTemps && p < .38) {
      c.drawImage(horizonArme(2), 0, 0);
      const illusion = catalogueArmes.find(objet => {
        // Le leurre disparaît au rembobinage sans entrer dans la collection.
        return objet.id === "givre";
      });
      exposer(illusion, 118);
      if (!indice.textContent) {
        indice.style.color = teinte[2];
        indice.textContent = "RARE";
      }
    } else if (retourTemps) {
      indice.style.color = raretes[5].couleur;
      indice.textContent = "◀◀ REWIND";
      tunnel(-age, 192, 99, 5);
      cadran(192, 98, 53, -age * 28, teinte[5]);
      const n = Math.floor(p * 18);
      if (tirage.note !== n) {
        noteTirage(audio, 1700 * 2 ** (-p * 3), .16, .21, 0, "triangle");
        tirage.note = n;
      }
    } else {
      c.save();
      if (secret) c.filter = "grayscale(1)";
      c.drawImage(paysageFixe, 0, 0);
      cadran(192, 91, 56, secret ? 4.7 : 4.7 - 12 * (1 - p) ** 3, jour);
      c.restore();
      if (secret) {
        for (let i = -2; i <= 2; i++) {
          const ecart = 33 * Math.min(1, p * 3);
          personnage(192 + i * ecart, 151 - Math.abs(i) * 9, -1, 1, i > 0);
        }
      } else if (double) {
        personnage(192 - p * 65, 151, 2, 1.4);
        personnage(192 + p * 65, 151, 2, 1.4, true);
      } else {
        personnage(192, 151, -1, 1);
      }
      // Les fissures avancent par étapes avant que le ciel ne s’ouvre.
      for (let i = 0; i < 13; i++) {
        const a = i * 2.4;
        let x = 192;
        let y = 91;
        for (let j = 0; j < Math.floor(p * 9); j++) {
          const direction = a + Math.sin(i + j * 2) * .64;
          const X = x + Math.cos(direction) * (8 + j * 2);
          const Y = y + Math.sin(direction) * (8 + j * 2);
          trait(x - 1, y - 1, X - 1, Y - 1, 3, nuit);
          trait(x, y, X, Y, 1, jour);
          x = X;
          y = Y;
        }
        etoile(x, y, 2, teinte[rang]);
      }
    }
    const ouverture = Math.max(0, (p - .73) / .27);
    if (ouverture > 0) {
      if (!tirage.ouvert) {
        tirage.ouvert = true;
        noteTirage(audio, 62, .5, .42, 0, "triangle");
        noteTirage(audio, 784, .35, .1, .06, "sine");
      }
      const largeur = 200 * ouverture ** 2;
      bloc(192 - largeur - 2, 0, Math.ceil(4 + 2 * largeur), 216, teinte[rang]);
      bloc(192 - largeur, 0, Math.ceil(2 * largeur), 216, jour);
    }
    return;
  }

  // La caméra ralentit sur le panorama, puis l’objet retombe au centre de l’image.
  const depuis = age - plan.debut;
  const entree = Math.min(1, depuis / .54);
  const zoom = 1 + .21 * (1 - entree) ** 2 + p * .045;
  c.save();
  c.translate(192, 94);
  c.scale(zoom, zoom);
  c.drawImage(horizonArme(rang), -192, -94);
  c.restore();

  if (rang >= 4) {
    for (let i = 0; i < 12; i++) {
      const a = i * tour / 12 + depuis * .19;
      const x = 192 + Math.cos(a) * 73;
      const y = 94 + Math.sin(a) * 73;
      etoile(x, y, i % 3 ? 2 : 5, jour);
    }
  }
  for (let i = 0; i < 58; i++) {
    const x = (i * 97 + Math.sin(depuis + i) * 10) % 384;
    const y = 182 - (i * 37 + depuis * (11 + i % 20)) % 181;
    const r = Math.sin(i + depuis * 4) > .84 ? 2 : 0;
    etoile(x, y, r, i % 2 ? jour : teinte[rang]);
  }
  // Les éclats sont projetés vers les bords, loin du nom et de l’illustration.
  if (depuis < 1.1) {
    for (let i = 0; i < 45; i++) {
      const a = i * 2.4;
      const d = 35 + (i % 7 + 4) * 27 * depuis;
      const x = 192 + Math.cos(a) * d;
      const y = 94 + Math.sin(a) * d + 45 * depuis ** 2;
      trait(x, y, x + Math.cos(a) * 7, y + Math.sin(a) * 7, 2, teinte[rang]);
      etoile(x, y, 1, jour);
    }
  }
  const taille = 146 * (1 - (1 - entree) ** 3) + 10 * Math.sin(entree * Math.PI);
  const rotation = -.51 + (1 - entree) ** 3 * 3.8 + .034 * Math.sin(depuis * 3);
  const hauteur = 91 - Math.sin(entree * Math.PI) * 14 + Math.cos(depuis * 4) * 3;
  exposer(arme, taille, rotation, hauteur);
  if (depuis > .52 && depuis < 1.25) {
    const position = ((depuis - .52) / .73 - .5) * Math.min(taille, 201 * innerWidth / innerHeight);
    const x = 192 + Math.cos(rotation) * position;
    const y = hauteur + Math.sin(rotation) * position - 5;
    etoile(x, y, Math.ceil(7 * Math.sin((depuis - .52) / .73 * Math.PI)), jour);
  }
  if (depuis < .23) {
    c.globalAlpha = 1 - depuis / .23;
    bloc(0, 0, 384, 216, jour);
    c.globalAlpha = 1;
  }
}
