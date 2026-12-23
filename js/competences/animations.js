// Les coordonnées du combat restent en pixels du monde. Le dessin utilise des blocs de 3 px.
const feu = ["#ab204c", "#ff5425", "#ffaf25", "#fff297", "#fffef3"];
const glace = ["#283578", "#346ef6", "#25d5ff", "#9fffff", "#fff"];
const cosmos = ["#200e49", "#6933db", "#ec55ff", "#ffc9fa", "#fff"];
const or = ["#8b451c", "#ee862c", "#ffcc38", "#fff7ba", "#fff"];
const tempsNeon = ["#2f165c", "#ed408d", "#43edea", "#baffff", "#fff"];

const posesFlamme = [
  [
    ".................rrroo",
    ".......rrr.....rroooyyyo",
    ".........orr..rooyyyhhyyor",
    "..........oorrroyhhyyoyyyor",
    ".....rr....oyyoyyyyoorroyyor",
    "..r....ro...oyyyyoo....royyo",
    "...orr..ryorryyoo..rooooroyo",
    "....oyo..oyyyyyoroyyyhhhyoyo",
    ".....oyoooyhhyyyhhwwwwwhhyyo",
    "......oyyyhhwwwwwwwwwhhhhyo",
    "..r...royhhhhhwwwwooooyyyo",
    "...orrrroyyyyhhhyoo..royo",
    "....oyyyyooroyyyyo..royyo",
    "......ooo...royyyyyyyyo",
    "..............roooooo",
  ], [
    "...........rrr.....rooo",
    "............roo..royyyyyo",
    ".......rr....ryooyyhooyyyo",
    "..rr....rooo..oyyyoo..royyo",
    "...ror...ryyoooyyo..rr..oyyo",
    "....ryorrroyhyyyo..oyyyoroyo",
    ".....oyyyyooyhhhyoyyhhhhyoyo",
    "......oyhhhyhhwwwwwwwwwhhyyo",
    ".......royyhwwwwwwwwwhhhyyyo",
    ".....rooyyyhhhhhhyyyyyyyyoo",
    "...royyyyooyyhyyooorrrooyo",
    "....roo....oyyyoor...royyo",
    "..........royyoooyoooyyyo",
    "........rooyo..royyyyyo",
    ".......roo.......rooo",
  ], [
    ".................rooooo",
    "........rrr....royyyyyyoo",
    ".........ryyoooyyyoooyyyyo",
    "..........oyhhhyyyorr.royyo",
    ".....roo...oyyyyooyyyo..oyyo",
    "......ryo..royyoyyhhhyoooyyo",
    "..rr..royoooyhhhhhwwwhhhyoyo",
    "...oyoooyyyhhwwwwwwwwwwhhyo",
    "....oyyhhhhhwwwwwyyyyhhhhyyo",
    ".....royyyyyyyyyoorrrooyyyo",
    ".........roooyhyo....rooyyo",
    ".......ro...royyyo...royyo",
    "..rooooyo....royyyooyyyo",
    "...rooo........royyyyyo",
    ".................rooo",
  ], [
    "..............rr...roo",
    "....roo.......royoyyyyyoo",
    ".....ryyyoo....oyyhhooyyyo",
    "......rooyyoo..oyyoorrooyyo",
    "........royyyyoyyyoyyyoroyyo",
    ".........royhhyyhyhhhhyoooyo",
    ".....roo..oyhhwwwwwwhhhhhyo",
    "..rooooyyyyhhwwwwwwwwwwhhyyyo",
    "...ryyyyyhhwwwwhhyyyyhhhhyyo",
    "....roooooyyyyyyoorrrooyyyo",
    ".......rooyyooryyo....royyo",
    "......royyyo..royyo..royyo",
    "....rooyyo.....oyyyyoyyyo",
    "...roo..........royyyyo",
    "..................roo",
  ],
];
const couleursFlamme = { r: "#b32049", o: "#ff451d", y: "#ffa61d", h: "#fff268", w: "#fffef3" };

function tracerCristalMagnetique(scene, g, cristal, cible) {
  // La pointe reste derrière le cristal et pivote si le joueur change de direction.
  if (scene.decors?.mouvementReduit.matches) return;
  const angle = Math.atan2(cristal.y - cible.y, cristal.x - cible.x);
  pointe(g, cristal.x, cristal.y, angle, 62, 6, 0x984dff, .54);
  pointe(g, cristal.x, cristal.y, angle, 44, 3, 0x88ffff, .95);
  pointe(g, cristal.x, cristal.y, angle, 23, 1.5, 0xfffbc8, 1);
}

function dessinerMagnetisme(scene, g, joueur, age) {
  // Deux anneaux et leurs étincelles convergent sur le joueur, même sans cristal à proximité.
  const { x, y } = joueur;
  const reduit = scene.decors?.mouvementReduit.matches;
  const alpha = Math.min(1, (1150 - age) / 300);
  if (!reduit) {
    const rayon = Math.min(580, Math.hypot(scene.scale.width, scene.scale.height) / 2);
    for (let vague = 0; vague < 2; vague++) {
      const t = (age - vague * 220) / 750;
      if (t < 0 || t >= 1) continue;
      const r = 30 + rayon * (1 - t) ** 2;
      const intensite = Math.min(1, t * 7, (1 - t) * 5);
      const couleur = vague ? 0xffcb50 : 0x6ffaff;
      g.lineStyle(10, 0x8c45ff, .24 * intensite).strokeCircle(x, y, r);
      g.lineStyle(2, couleur, .85 * intensite).strokeCircle(x, y, r);
      for (let i = 0; i < 16; i++) {
        const a = i * Math.PI / 8 + vague * .2 + t * .45;
        const px = x + r * Math.cos(a);
        const py = y + r * Math.sin(a);
        pointe(g, px, py, a, 15 + 45 * (1 - t), 3, couleur, intensite);
        if (i % 4 === 0) etoileArme(g, px, py, a, 13, couleur, intensite);
      }
    }
  }
  // Un aimant bicolore au-dessus de la tête identifie le passif sans masquer le combat.
  const haut = y - 93 + (reduit ? 0 : 6 * Math.cos(age / 110));
  g.fillStyle(0x26184a, .9 * alpha).fillCircle(x, haut, 23);
  g.lineStyle(2, 0xffd26e, alpha).strokeCircle(x, haut, 23);
  for (const sens of [-1, 1]) {
    const bord = x + sens * 9 - 4;
    g.fillStyle(sens < 0 ? 0xff4664 : 0x49dcff, alpha);
    g.fillRect(bord, haut - 6, 8, 14);
    g.fillRect(x + (sens < 0 ? -9 : 0), haut + 5, 9, 8);
    g.fillStyle(0xfffbe0, alpha).fillRect(bord, haut - 12, 8, 5);
  }
  etoileArme(g, x, haut - 5, 0, 6, 0xffce52, alpha);
}

function dessinerActives(scene) {
  // Superpose le dessin basse résolution à la caméra de Phaser.
  const toile = scene.calque;
  const largeur = Math.ceil(scene.scale.width / 3);
  const hauteur = Math.ceil(scene.scale.height / 3);
  if (toile.width !== largeur || toile.height !== hauteur) {
    toile.setSize(largeur, hauteur);
    scene.effetsActifs.setDisplaySize(scene.scale.width, scene.scale.height);
  }
  const crayon = toile.getContext();
  crayon.clearRect(0, 0, largeur, hauteur);
  crayon.imageSmoothingEnabled = false;
  const joueur = scene.joueur;
  const centre = scene.centreDuo || joueur;
  const cx = largeur / 2 + (joueur.x - centre.x + scene.cameras.main.followOffset.x) / 3;
  const cy = hauteur / 2 + (joueur.y - centre.y) / 3;
  const tour = 2 * Math.PI;
  const { cos, sin, round, floor, min, max } = Math;

  function ecran(point) {
    // Centre les effets sur la même position que la prairie.
    return { x: cx + (point.x - joueur.x) / 3, y: cy + (point.y - joueur.y) / 3 };
  }

  function bloc(x, y, couleur, w = 1, h = w) {
    // Aligne les bords sur la grille sans lisser les pixels.
    crayon.fillStyle = couleur;
    crayon.fillRect(round(x), round(y), round(w), round(h));
  }

  function ligne(x, y, X, Y, couleur, taille = 1) {
    // Trace une ligne en escalier, y compris les petites diagonales.
    const n = Math.ceil(max(Math.abs(X - x), Math.abs(Y - y), 1));
    for (let i = 0; i <= n; i++) bloc(x + (X - x) * i / n, y + (Y - y) * i / n, couleur, taille);
  }

  function disque(x, y, r, couleur, aplati = 1) {
    // Remplit chaque rangée du disque ou de son ombre au sol.
    r = round(r);
    for (let j = -floor(r * aplati); j <= floor(r * aplati); j++) {
      // Pythagore donne la demi-largeur de cette rangée. Au centre elle vaut le rayon.
      const d = round(Math.sqrt(max(0, r * r - (j / aplati) ** 2)));
      bloc(x - d, y + j, couleur, d * 2 + 1, 1);
    }
  }

  function arc(x, y, r, couleur, debut = 0, longueur = tour, aplati = 1) {
    // Dessine un cercle complet ou une traînée le long d’une orbite.
    for (let a = debut; a < debut + longueur; a += 0.85 / max(1, r)) {
      bloc(x + r * cos(a), y + r * sin(a) * aplati, couleur);
    }
  }

  function etoile(x, y, r, couleur) {
    // Ajoute un éclat à quatre branches avec un noyau blanc.
    bloc(x - r, y, couleur, r * 2 + 1, 1);
    bloc(x, y - r, couleur, 1, r * 2 + 1);
    if (r > 2) disque(x, y, 1, "#fff");
  }

  function eclat(x, y, angle, longueur, epaisseur, couleur) {
    // Effile les deux extrémités d’une lame de lumière sur la grille.
    const dx = cos(angle);
    const dy = sin(angle);
    for (let i = -epaisseur; i <= epaisseur; i++) {
      const l = longueur * (1 - Math.abs(i) / (epaisseur + 1));
      ligne(x - dx * l - dy * i, y - dy * l + dx * i, x + dx * l - dy * i, y + dy * l + dx * i, couleur);
    }
  }

  function progression(valeur) {
    // Amortit le début et la fin d’un mouvement sans dépendre de la fréquence des images.
    const p = min(1, max(0, valeur));
    return p * p * (3 - 2 * p);
  }

  function lumiere(x, y, rayon, couleur) {
    // Éclaire le décor sous les pixels opaques avec un dégradé local.
    if (rayon < 1) return;
    const halo = crayon.createRadialGradient(x, y, 0, x, y, rayon);
    halo.addColorStop(0, couleur + "ab");
    halo.addColorStop(0.45, couleur + "54");
    halo.addColorStop(1, couleur + "00");
    bloc(x - rayon, y - rayon, halo, rayon * 2);
  }

  function onde(x, y, temps, duree, rayon, palette) {
    // Un front brisé se dilate vite puis disparaît en fines traînées.
    if (temps < 0 || temps >= duree) return;
    const p = temps / duree;
    const r = rayon * (1 - (1 - p) ** 3);
    crayon.save();
    crayon.globalAlpha *= 1 - progression(p);
    for (let i = 0; i < 9; i++) {
      const a = i * tour / 9 + p / 3;
      arc(x, y, r, palette[3], a, 0.6 - p * 0.28, 0.62);
      arc(x, y, r - 2, palette[2], a, 0.43, 0.62);
      arc(x, y, r * 0.8, palette[4], a - 0.4, 0.28, 0.62);
    }
    crayon.restore();
  }

  function sillage(x, y, angle, t, longueur, rayon, palette) {
    // Dessine deux volutes qui se croisent puis se détachent du projectile.
    crayon.save();
    crayon.translate(round(x), round(y));
    crayon.rotate(angle);
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < longueur; i++) {
        const k = i / longueur;
        const phase = t / 72 - k * 7 + j * Math.PI;
        const Y = sin(phase) * rayon * (0.6 + k);
        const h = max(1, round(5 * (1 - k)));
        bloc(-i, Y, palette[1], 1, h + 1);
        bloc(-i, Y, palette[2], 1, h);
        if (k < 0.68) bloc(-i, Y + 1, palette[3]);
      }
    }
    crayon.restore();
  }

  function braises(x, y, t, rayon, hauteurJet, palette, nombre) {
    // Décale les départs pour que chaque étincelle monte et s’éteigne à son rythme.
    for (let i = 0; i < nombre; i++) {
      const p = (t / (480 + i % 5 * 80) + i * 0.618) % 1;
      const X = x + sin(i * 42) * rayon + 4 * sin(p * 7 + i);
      const Y = y - hauteurJet * p;
      ligne(X, Y, X + sin(i), Y + 4 * (1 - p), palette[3 - floor(3 * p)], p < 0.4 ? 2 : 1);
    }
  }

  function souffle(x, y, p, r, palette) {
    // Déploie des lobes de feu puis perce le centre en laissant des volutes de fumée.
    if (p < 0 || p >= 1) return;
    lumiere(x, y, r * 1.65 * (1 - p), palette[2]);
    onde(x, y + 3, p, 0.9, r * 1.42, palette);
    const distance = r * (1 - (1 - p) ** 4);
    crayon.save();
    crayon.globalAlpha *= min(1, (1 - p) * 3);
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4;
      const d = distance * (0.44 + i % 4 * 0.1);
      const X = x + d * cos(a);
      const Y = y + d * sin(a) - r * p * p * 0.45;
      const taille = r * (0.26 + 0.08 * sin(i)) * (1 - p);
      const refroidissement = p + 0.12 * sin(i * 19);
      disque(X, Y, taille + 1, refroidissement > 0.45 ? "#322641" : palette[0]);
      disque(X, Y - 1, taille, refroidissement > 0.55 ? "#67455d" : palette[1]);
      disque(X - taille / 4, Y - taille / 3, taille * 0.7, refroidissement > 0.55 ? "#aa7270" : palette[2]);
      if (p < 0.45) disque(X, Y, taille * 0.55, palette[3]);
    }
    for (let i = 0; i < 30; i++) {
      const a = i * 2.4;
      const d = distance * (0.75 + i % 6 / 10);
      eclat(x + cos(a) * d, y + sin(a) * d, a, r * 0.32 * (1 - p), p < 0.32 ? 1 : 0, palette[1 + i % 4]);
    }
    if (p < 0.32) {
      disque(x, y, r * (0.65 - p * 2), "#fffdd6");
      eclat(x, y, -0.2, r * 1.6, 3, "#fff");
    }
    crayon.restore();
  }

  function flamme(x, y, angle, t, taille) {
    // Alterne quatre silhouettes de flammes et fait tourner les filaments du cœur.
    const forme = posesFlamme[Math.abs(floor(t / 48)) % posesFlamme.length];
    crayon.save();
    crayon.translate(round(x), round(y));
    crayon.rotate(angle);
    crayon.scale(taille, taille);
    for (let j = 0; j < forme.length; j++) {
      for (let i = 0; i < forme[j].length; i++) {
        const c = forme[j][i];
        if (c !== ".") bloc(i - 20, j - 7, couleursFlamme[c]);
      }
    }
    disque(0, 0, 4, "#fffaa0");
    disque(1, 0, 3, "#fff");
    arc(0, 0, 6, "#fff", -t / 56, 1.8);
    arc(0, 0, 8, "#ffbd1e", -t / 56 + 2, 1.6);
    crayon.restore();
  }

  function meteore(x, y, a, r, t) {
    // Courbe les flammes autour du noyau et anime la roche en fusion des météores.
    crayon.save();
    crayon.translate(round(x), round(y));
    crayon.rotate(a);
    for (let i = 0; i < 19; i++) {
      const k = (i / 19 + t / 340) % 1;
      bloc(-k * 7 * r, sin(i * 7) * (r + 10 * k), feu[i % 3 + 1], 5 * (1 - k), 2);
    }
    for (let couche = 0; couche < 4; couche++) {
      const taille = r - 2 * couche;
      for (let j = -taille; j <= taille; j++) {
        const vague = sin(j * 1.7 + floor(t / 48)) * 0.55 + cos(j * 0.73 + t / 64);
        const l = (taille - Math.abs(j)) * (4 + vague) + 2;
        bloc(-l, j, feu[couche], l + 1, 1);
      }
      disque(0, 0, taille, feu[couche]);
    }
    disque(1, 0, r - 3, "#331c37");
    for (let i = 0; i < 9; i++) {
      const b = t / 210 + i * 2.4;
      const X = (r - 5) * cos(b);
      const Y = (r - 5) * sin(b);
      disque(X, Y, 3, "#7b3742");
      ligne(X, Y, X * 0.48, Y * 0.48, feu[1 + i % 2]);
    }
    crayon.restore();
  }

  function eclair(debut, fin, t, palette) {
    // Garde le même trajet entre deux pulsations et laisse une branche secondaire.
    const dx = fin.x - debut.x;
    const dy = fin.y - debut.y;
    const a = Math.atan2(dy, dx);
    const longueur = Math.hypot(dx, dy);
    const n = max(3, Math.ceil(longueur / 8));
    let x = debut.x;
    let y = debut.y;
    const phase = t / 52;
    for (let i = 1; i <= n; i++) {
      const d = i === n ? 0 : (sin(i * 17 + phase) + sin(i * 31 - phase * 0.7)) * min(5, longueur / 10);
      const X = debut.x + dx * i / n - d * sin(a);
      const Y = debut.y + dy * i / n + d * cos(a);
      if (i % 4 === 2) {
        const b = a + (i % 8 === 2 ? 1 : -1) * (0.84 + sin(phase) * 0.19);
        const u = X + 11 * cos(b);
        const v = Y + 11 * sin(b);
        ligne(X, Y, u, v, palette[2], 2);
        ligne(u, v, u + 8 * cos(a), v + 8 * sin(a), palette[3]);
      }
      ligne(x - 2, y - 2, X - 2, Y - 2, palette[1] + "99", 5);
      ligne(x - 1, y - 1, X - 1, Y - 1, palette[2], 3);
      ligne(x, y, X, Y, "#fff");
      x = X;
      y = Y;
    }
    lumiere(x, y, 15, palette[2]);
    etoile(x, y, 5, "#fff");
  }

  function cristal(x, y, a, h, r) {
    // Taille un cristal de glace avec une face ombrée et une arête brillante.
    crayon.save();
    crayon.translate(round(x), round(y));
    crayon.rotate(a);
    for (let i = 0; i < h; i++) {
      const w = max(1, round(r * min(1, 2 * (1 - i / h), 0.5 + i / h)));
      const pli = round(w * (0.45 - i / h));
      bloc(-w - 1, -i, "#193678", w * 2 + 3, 1);
      bloc(-w, -i, glace[1], w * 2, 1);
      bloc(-w, -i, glace[2], w + pli, 1);
      bloc(-w, -i, glace[3], max(1, w / 2), 1);
      bloc(pli, -i, "#fff");
    }
    crayon.restore();
  }

  function mammouth(x, y, t, sens) {
    // Anime les quatre appuis, la crinière et la trompe sur des cycles décalés.
    const pas = sin(t / 56);
    const appui = (t + 1000) % 176;
    onde(x - sens * 10, y + 14, appui, 176, 21, or);
    disque(x, y + 14, 23, "#28153166", 0.26);
    crayon.save();
    crayon.translate(round(x), round(y));
    crayon.scale(sens, 1);
    for (let i = 0; i < 18; i++) {
      const p = (1 + t / 460 + i / 18) % 1;
      const X = -11 - p * 46;
      const Y = 13 - p * (i % 5) * 5;
      disque(X, Y, 6 - 6 * p, "#9d5a39");
      disque(X, Y - 2, 5 - 5 * p, "#ffc37a");
      bloc(X - 12, Y - 3, "#ffebae", 10 * (1 - p), 1);
    }
    crayon.translate(0, round(-pas * pas * 4));
    const nuit = "#25172c";
    for (let i = 0; i < 4; i++) {
      const a = t / 56 + i * 2.3;
      const pied = (i < 2 ? -13 : 4) + sin(a) * 6;
      const h = min(15, 14 + cos(a) * 5);
      bloc(pied - 1, 0, nuit, 8, h + 2);
      bloc(pied, 0, i % 2 ? "#733242" : "#b25230", 6, h);
      for (let j = 0; j < 3; j++) bloc(pied + j * 2, h - 2, "#f7c799", 1, 2);
    }
    const fourrure = [
      ".................kkkkkkkkk",
      "........kkkkkkkkkgggfffffggkk",
      ".....kkkffggggggfffooooofgggk",
      "...kkggooffffoofgfoooobooooggk",
      "..kgoofoooobooobkggggggggggggk",
      ".kgoooobobboobbkgfffffffffffgk",
      ".kfoobbbbbbrrrkgffbbbrbbrrbbbk",
      "kfoobbbrbrrrkkkfbbbbrrbrrrbbbk",
      "kobbbrbrbrkkgoookkbrrrkkkkkkbk",
      "kbbrrrrrrkgfoobbrbkkrrkwyykrrk",
      "kbrbrbrbrkforrrbrbrkrrkkwkkrrk",
      "krrrrrrbrkfbrrsrrbrkrbrrrrrrrk",
      "krrrrrsrrkgbrrrssrrkrrrbbrrrrk",
      "ksrrsrrsrkgbrrrsrrkssrbbbrssrk",
      "ksrssrssrskgrrrsrksssrbbrrsssk",
      ".kssrsssssskkggkkssssrbbrrssk",
      ".kssskssskssskkssskssrrrrrsk",
      "..kskksskkssksskskkskkrrrkk",
      "...k..kk..kk.kk.k..k..kkk",
    ];
    const poils = { k: nuit, s: "#482139", r: "#783039", b: "#ac4729", o: "#de7134", f: "#ffe38c", g: "#d68b36", w: "#fff", y: "#ffa91d" };
    for (let j = 0; j < fourrure.length; j++) {
      const rang = fourrure[j];
      for (let i = 0; i < rang.length; i++) {
        if (rang[i] !== ".") bloc(i - 17, j - 12, poils[rang[i]], 1, 2);
      }
    }
    for (let i = 0; i <= 16; i++) {
      const X = 10 + i * 0.85;
      const Y = 1 + sin(i / 4.3) * 8 + pas * i / 4;
      disque(X, Y, 3, nuit);
      disque(X, Y - 1, 2, i % 3 ? "#b95836" : "#823137");
    }
    for (const depart of [9, 3]) {
      for (let i = 0; i <= 19; i++) {
        const Y = 3 + sin(i / 6) * 5 - i * i / 48;
        bloc(depart + i, Y - 1, nuit, 1, 8 - i / 3);
        bloc(depart + i, Y, "#c1835d", 1, 6 - i / 3);
        bloc(depart + i, Y, depart === 3 ? "#fff6c4" : "#e4ae75", 1, 5 - i / 4);
      }
    }
    // Reflet mobile sur la couronne et pans de tissu au-dessus des pattes.
    etoile(3 + 5 * pas, -7, 2, "#fff39b");
    for (let i = 0; i < 8; i++) {
      const Y = -7 - sin(t / 85 + i / 3) * i * 0.43;
      bloc(-14 - i, Y, "#59243d", 1, 4);
      bloc(-14 - i, Y, "#e73743", 1, 2);
      bloc(-14 - i, Y, "#ffcb59");
    }
    crayon.restore();
  }

  function double(x, y, palette, t, sens) {
    // Teinte une copie du véritable personnage sans modifier la planche du joueur.
    const image = scene.reflet;
    const pinceau = image.getContext("2d");
    const cadre = joueur.frame;
    pinceau.clearRect(0, 0, 32, 48);
    pinceau.drawImage(cadre.source.image, cadre.cutX, cadre.cutY, 32, 48, 0, 0, 32, 48);
    pinceau.globalCompositeOperation = "source-atop";
    pinceau.fillStyle = palette[0] + "75";
    pinceau.fillRect(0, 0, 32, 48);
    pinceau.fillStyle = palette[2] + "73";
    for (let i = 0; i < 48; i += 12) pinceau.fillRect(0, (i + floor(t / 60)) % 48, 32, 1);
    crayon.save();
    crayon.translate(round(x), round(y));
    crayon.scale(sens, 1);
    disque(0, 14, 11, palette[0] + "90", 0.26);
    pinceau.fillStyle = palette[3];
    pinceau.fillRect(14, 12, 18, 2);
    crayon.drawImage(image, -11, -16, 22, 32);
    pinceau.fillStyle = palette[2];
    pinceau.fillRect(0, 0, 32, 48);
    pinceau.globalCompositeOperation = "source-over";
    crayon.globalCompositeOperation = "destination-over";
    crayon.drawImage(image, -12, -16, 22, 32);
    crayon.drawImage(image, -10, -16, 22, 32);
    crayon.restore();
  }

  function pause(x, y) {
    // Encadre le symbole pour le distinguer des tirs, même sur l’herbe claire.
    bloc(x - 3, y - 3, "#191838", 7, 7);
    bloc(x - 2, y - 2, "#ffda64", 2, 5);
    bloc(x + 1, y - 2, "#ffda64", 2, 5);
  }

  function portail(x, y, r, t, palette) {
    // Les deux rubans s’enroulent autour d’une ouverture elliptique.
    for (let branche = 0; branche < 2; branche++) {
      for (let i = 0; i < 68; i++) {
        const b = branche * Math.PI + t / 150 + i / 23;
        const X = x + sin(b) * r * 0.63;
        const Y = y + cos(b) * r;
        disque(X, Y, floor(i / 28), palette[branche + 1]);
        if (i > 30) bloc(X, Y, palette[3]);
      }
    }
  }

  function vortex(x, y, t, r) {
    // Le côté lointain du disque se courbe au-dessus du cœur noir.
    if (r < 1) return;
    crayon.save();
    crayon.translate(round(x), round(y));
    lumiere(0, 0, r * 3.8, "#190b2d");
    lumiere(0, 0, r * 2.6, "#250e2b");
    for (let i = 0; i < 80; i++) {
      const p = (t / 1400 + i * 0.618) % 1;
      const d = r * (1.3 + 3.4 * (1 - p * p));
      const b = i * 33.73 + p * p * 3;
      const X = d * cos(b);
      const Y = d * sin(b) * 0.69;
      const fin = b + 0.05 + p * 0.16;
      ligne(X, Y, (d - 4) * cos(fin), (d - 4) * sin(fin) * 0.69, p < 0.6 ? "#2e163eae" : "#ff9c52");
    }
    const gaz = ["#321333", "#772437", "#ce4023", "#f97923", "#ffba43", "#fff1a0", "#fffde6"];
    for (let i = 0; i < 18; i++) {
      const d = r * (1.05 + i * 0.034);
      const b = Math.PI - 0.46;
      arc(0, 0, d, gaz[max(0, 5 - floor(i / 3))], b, 3.48, 1.03);
      arc(0, 0, d, gaz[max(1, 6 - floor(i / 4))], b + (i * 13 + t / 370) % 2, 0.64, 1.03);
    }
    disque(0, 0, r + 1, "#ffde77");
    disque(0, 0, r, "#070516");
    disque(0, 0, r * 0.93, "#02010a");
    arc(0, 0, r - 1, "#d94c27", 0.12, 2.9);
    arc(0, 0, r + 2, "#fffce7", 3.4, 2.01);
    // Chaque filet tourne à sa propre vitesse, les plus lumineux frôlent le bord.
    for (let i = 0; i < 23; i++) {
      const d = r * (3.45 - i * 0.103);
      const phase = i * 1.3 + t / (390 - i * 11);
      for (let j = -round(d); j <= d; j++) {
        const u = j / d;
        const h = Math.sqrt(max(0, 1 - u * u));
        const Y = h * d * 0.12 + (i - 12) * r * 0.024 - j * 0.19;
        const reflet = sin(phase + u * 9) + 0.5 * sin(u * 18 - phase);
        const chaud = 5 - Math.abs(i - 15) / 3 - u + reflet;
        const indice = min(6, max(0, round(chaud)));
        if (Math.abs(j) > r * 1.42) bloc(j, Y - h * d * 0.24, gaz[max(0, indice - 2)], 1, 2);
        bloc(j, Y, gaz[indice], 1, 2);
      }
    }
    etoile(-r * 1.38, r * 0.47, 3 + round(2 * sin(t / 145)), "#fffbd5");
    crayon.restore();
  }

  function soleil(x, y, r, t) {
    // Soulève des boucles de plasma au-dessus de la photosphère en rotation.
    lumiere(x, y, r * 2.45, "#ff9b27");
    for (let i = 0; i < 8; i++) {
      const b = i * tour / 8 + t / 1400;
      const l = r * (0.65 + 0.32 * sin(t / 180 + i));
      eclat(x + cos(b) * r, y + sin(b) * r, b, l, 2, "#ffcc455c");
    }
    for (let i = 0; i < 18; i++) {
      const a = i * tour / 18 + t / 1800;
      const taille = r * (0.25 + 0.13 * sin(i * 35 + t / 180));
      const X = x + cos(a) * r;
      const Y = y + sin(a) * r;
      for (let k = 0; k < 4; k++) arc(X, Y, taille - k, feu[k], a - 1.7, 3.5);
    }
    disque(x, y, r + 2, "#fff9b4");
    disque(x, y, r, "#ef4429");
    for (let i = 0; i < 80; i++) {
      const k = (i * 0.618 + t / 2700) % 1;
      const b = i * 31 + t / 580;
      const d = (1 - k) * r * 0.9;
      disque(x + cos(b) * d, y + sin(b) * d, r * 0.16, feu[1 + floor(k * 3)]);
    }
    disque(x, y, r * 0.44, "#fff178");
    disque(x, y, r * 0.3, "#fffce7");
    eclat(x, y, -0.22, r * 1.65, 1, "#fff");
  }

  // actives.js calcule les effets. Ici x et y sont les coordonnées sur la grille, t l’âge en ms et a l’angle en radians.
  const etats = [];
  let vortexActif = false;
  // Le nom de la carte choisit son dessin. Tous les effets partagent la même grille et les mêmes outils.
  const dessins = {
    "Boule de feu"(sort, x, y, t, a) {
      // Avant l’impact, la flamme suit le projectile. Ensuite, les braises suivent les cibles encore vivantes.
      if (!sort.impact) {
        const taille = progression(t / 110);
        lumiere(x, y, 43 + 4 * sin(t / 45), "#ff7b13");
        sillage(x, y, a, t, min(64, t * 0.22), 11, feu);
        disque(x, y + 13, 14, "#73234066", 0.27);
        for (let i = 0; i < 24; i++) {
          const k = (t / 400 + i * 0.618) % 1;
          const d = min(58, t * 0.24) * k;
          const l = sin(i * 31) * 12 * k;
          bloc(x - d * cos(a) - l * sin(a), y - d * sin(a) + l * cos(a), feu[1 + i % 3], k < 0.63 ? 2 : 1);
        }
        flamme(x, y, a, t, 1.15 + taille * 0.55 + 0.06 * sin(t / 41));
        arc(x, y, 15, "#fff7b2", a - 1.1 + 0.14 * sin(t / 54), 2.1);
      } else {
        const age = t - sort.impact;
        souffle(x, y, age / 680, 46, feu);
        crayon.globalAlpha = progression((3000 - age) / 300);
        for (const cible of sort.touches) {
          if (!cible.active) continue;
          const p = ecran(cible.estBoss ? cible : cible.sprite || cible);
          lumiere(p.x, p.y, 13 + 7 * (1 - age % 500 / 500), "#ff5a0b");
          braises(p.x, p.y, age, 7, 23, feu, 10);
          flamme(p.x, p.y - 5, -Math.PI / 2, age + p.x, 0.62);
        }
      }
    },

    "Nova de glace"(sort, x, y, t, a) {
      // Le cercle grandit autour du point de départ. Seuls les ennemis encore gelés portent des cristaux.
      const d = 88 * progression(t / 320);
      crayon.globalAlpha = min(1, (sort.carte.duree + 100 - t) / 400);
      onde(x, y, t, 600, 97, glace);
      disque(x, y, d, "#345fed36");
      for (let i = 0; i < 45; i++) {
        const b = i * 2.4 + t / 3400;
        const l = d * (0.3 + i % 12 * 0.06);
        const phase = (i / 45 + t / 990) % 1;
        const X = x + cos(b) * l;
        const Y = y + sin(b) * l - 15 + phase * 25;
        if (phase < 0.8) etoile(X, Y, round(2 * sin(phase * 3.9)), "#ccffff");
      }
      for (let i = 0; i < 12; i++) {
        const b = i * tour / 12;
        const l = d * (0.72 + 0.08 * (i % 4));
        const X = x + l * cos(b);
        const Y = y + l * sin(b);
        ligne(x + cos(b) * 14, y + sin(b) * 14, X, Y, "#c0ffff80");
        for (const sens of [-1, 1]) {
          ligne(x + cos(b) * l * 0.58, y + sin(b) * l * 0.58, X - sens * sin(b) * 14, Y + sens * cos(b) * 14, "#acfaff99");
        }
        const h = progression((t - 95 - i % 3 * 61) / 180) * progression((1190 - t) / 420);
        if (h > 0) {
          lumiere(X, Y, 18 * h, "#58dbff");
          cristal(X, Y, b + 1.15, h * 16, 5);
          cristal(X, Y, b + 1.94, h * 18, 5);
          cristal(X, Y, b + 1.57, h * (23 + i % 3 * 6), 7);
          etoile(X, Y, 4, "#fff");
        }
      }
      for (const ennemi of scene.ennemis) {
        if (ennemi.gelFin <= scene.tempsSurvie || !ennemi.gelFin) continue;
        const p = ecran(ennemi);
        cristal(p.x - 3, p.y + 6, -0.45, 13, 4);
        cristal(p.x + 2, p.y + 6, 0.23, 18, 6);
        etoile(p.x + 5, p.y - 6, 3, "#fff");
      }
    },

    "Éclair en chaîne"(sort, x, y, t, a) {
      // Chaque segment relie deux impacts successifs et commence à pâlir à sa propre date.
      for (let i = 0; i < sort.points.length; i++) {
        const fin = ecran(sort.points[i]);
        const age = t - sort.points[i].date;
        if (age >= 580) continue;
        const debut = ecran(sort.points[i - 1] || sort);
        crayon.globalAlpha = min(1, (580 - age) / 320);
        const k = progression(age / 68);
        const tete = { x: debut.x + (fin.x - debut.x) * k, y: debut.y + (fin.y - debut.y) * k };
        eclair(debut, tete, t, glace);
        onde(fin.x, fin.y, age, 420, 22, glace);
        if (age < 160) eclair({ x: fin.x - 26, y: -8 }, fin, t, glace);
        for (let j = 0; j < 8; j++) {
          const b = j * 2.4;
          const r = min(21, age / 10);
          eclat(fin.x + r * cos(b), fin.y + r * sin(b), b, r * 0.55, 1, j % 2 ? "#fff" : "#ffd23b");
        }
      }
    },

    "Tornade"(sort, x, y, t, a) {
      // La hauteur et le rayon changent ensemble pour donner au tourbillon sa forme de cône.
      crayon.globalAlpha = progression(t / 120) * progression((2600 - t) / 380);
      lumiere(x, y - 10, 52, "#81ffdc");
      for (let i = 0; i < 34; i++) {
        const k = (t / 920 + i * 0.618) % 1;
        const b = i * 5 + t / 144;
        const r = 49 - 37 * k;
        const X = x + r * cos(b);
        const Y = y + 9 + r * sin(b) * 0.32 - k * k * 43;
        eclat(X, Y, b + 1.6, 3, 1, i % 3 ? "#cdf557" : "#7f523e");
      }
      disque(x, y + 10, 30, "#21344766", 0.36);
      for (let i = 0; i < 52; i++) {
        const k = i / 52;
        const X = x + 7 * sin(i / 10 + t / 160);
        const Y = y + 12 - i;
        const r = 5 + k * k * 36;
        bloc(X - r, Y, "#175269ad", r * 2, 1);
        for (let j = 0; j < 3; j++) {
          const b = t / 71 - i * 0.31 + j * 2.09;
          const couleur = ["#388da1", "#66e4cd", "#ddfff2"][j];
          arc(X, Y, r, couleur, b, 1.74, 0.24);
        }
        if (i % 3 === 0) {
          const b = t / 61 + i * 2.4;
          const d = r + 8;
          bloc(X + d * cos(b), Y + d * sin(b) * 0.25, i % 2 ? "#573246" : "#b5ed57", 3, 2);
        }
      }
    },

    "Vague de mammouths"(sort, x, y, t, a) {
      // Décale les mammouths de part et d’autre du centre et oriente le troupeau dans le sens du déplacement.
      crayon.globalAlpha = progression(t / 105) * progression((2100 - t) / 200);
      for (let i = -1; i <= 1; i++) {
        const avance = i === 0 ? 8 : -5;
        mammouth(x - sin(a) * i * 36 + cos(a) * avance, y + cos(a) * i * 36 + sin(a) * avance, t + i * 86, cos(a) < 0 ? -1 : 1);
      }
    },

    "Pluie de météorites"(sort, x, y, t, a) {
      // La date de chaque impact permet de distinguer la chute de la météorite et son explosion.
      for (const cible of sort.points) {
        const p = ecran(cible);
        const reste = cible.impact - t;
        if (reste > 0) {
          const chute = 1 - reste / 620;
          const d = 230 * (1 - chute * chute);
          lumiere(p.x, p.y, chute * 43, "#ff7830");
          sillage(p.x + d / 2, p.y - d, 2.03, t, 70, 10, feu);
          disque(p.x, p.y, 30, "#77203a55", 0.48);
          for (let i = 0; i < 4; i++) arc(p.x, p.y, 32, "#ffe076", i * 1.57 + t / 230, 1.12, 0.48);
          disque(p.x, p.y, 15 - reste / 48, "#30163999", 0.4);
          meteore(p.x + d / 2, p.y - d, 2.03, 12, t);
        } else souffle(p.x, p.y, -reste / 680, 39, feu);
      }
    },

    "Berserker"(sort, x, y, t, a) {
      // Les deux côtés de l’aura utilisent le même dessin retourné autour du joueur.
      etats.push("Dégâts ×2   Cadence ×2   " + Math.ceil((sort.carte.duree - t) / 1000) + " s");
      crayon.globalAlpha = progression(t / 90) * progression((sort.carte.duree - t) / 260);
      onde(cx, cy + 10, t, 460, 54, feu);
      // Les flammes montent de chaque côté des épaules et laissent le visage dégagé.
      for (const sens of [-1, 1]) {
        crayon.save();
        crayon.translate(round(cx), round(cy));
        crayon.scale(sens, 1);
        lumiere(14, 4, 21, "#e92c12");
        for (let i = 0; i < 11; i++) {
          const p = (t / 370 + i * 0.38) % 1;
          const X = 9 + i * 0.77 + p * p * 7;
          const Y = 11 - p * (21 + i * 1.35);
          const l = 4 * (1 - p) + 1;
          ligne(X, Y + 5, X + p * 4, Y - l, "#b81d27", l);
          ligne(X + 1, Y + 4, X + p * 4, Y, "#ff6220", l * 0.7);
          if (p < 0.6) bloc(X + 1, Y + 3, "#ffeb67", 2, 5);
        }
        braises(17, 7, t, 6, 39, feu, 7);
        crayon.restore();
      }
    },

    "Égide"(sort, x, y, t, a) {
      // Les deux moitiés de l’orbite ont des transparences différentes pour suggérer la profondeur.
      crayon.globalAlpha = progression(t / 150) * progression((sort.carte.duree - t) / 300);
      onde(cx, cy + 14, t, 600, 55, or);
      braises(cx, cy + 15, t, 26, 51, or, 14);
      const r = 19 + 11 * progression(t / 270) + 2 * sin(t / 220);
      disque(cx, cy, r, "#ffda5935");
      arc(cx, cy, r, "#fff2ad");
      for (let i = 0; i < 6; i++) {
        const b = t / 550 + i * tour / 6;
        const X = cx + cos(b) * r;
        const Y = cy + sin(b) * r * 0.57;
        const w = 3 + round(Math.abs(sin(b)) * 5);
        crayon.save();
        crayon.globalAlpha *= sin(b) < 0 ? 0.42 : 1;
        lumiere(X, Y, 14, "#ffda45");
        for (let j = -w; j <= w; j++) {
          const h = 16 - 6 * Math.abs(j) / w;
          bloc(X + j, Y - 8, "#733325", 1, h + 2);
          bloc(X + j, Y - 7, "#ffbd27", 1, h);
          if (Math.abs(j) < w - 1) bloc(X + j, Y - 5, j < 0 ? "#2866a7" : "#193878", 1, h - 4);
        }
        etoile(X, Y - 1, 3, "#fff4a8");
        crayon.restore();
      }
      for (let i = 0; i < 4; i++) arc(cx, cy, r + 2, "#fff", i * 1.57 - t / 420, 0.9);
    },

    "Trou noir"(sort, x, y, t, a) {
      // Le vortex attire les particules avant l’impact et laisse place à une onde après celui-ci.
      vortexActif = true;
      if (!sort.impact) {
        const r = 23 * progression(t / 390) * progression((3000 - t) / 380);
        vortex(x, y, t, r);
        if (t > 2750) etoile(x, y, round((t - 2750) / 18), "#fff5ab");
      } else {
        const p = (t - sort.impact) / 800;
        const d = 93 * (1 - (1 - p) ** 4);
        crayon.globalAlpha = 1 - progression(p);
        lumiere(x, y, 85 * (1 - p), "#ff7d24");
        eclat(x, y, -0.19, 94 * (1 - p), 2, "#fff8cb");
        for (let i = 0; i < 27; i++) {
          const b = i * tour / 27;
          arc(x, y, d, "#fff5a8", b + p, 0.21 - 0.13 * p);
          arc(x, y, d - 2, "#ff6823", b + p, 0.14);
          const r = d * (0.45 + i % 8 / 12);
          eclat(x + cos(b) * r, y + sin(b) * r, b, 9 * (1 - p), 1, feu[i % 4]);
        }
      }
    },

    "Armée d’ombres"(sort, x, y, t, a) {
      // Chaque double reprend la pose du joueur et oriente son équipement vers sa propre cible.
      for (const ombre of sort.points) {
        const p = ecran(ombre);
        const angle = ombre.angle ?? 0;
        const sens = cos(angle) < 0 ? -1 : 1;
        crayon.globalAlpha = min(1, t / 220, (8000 - t) / 400);
        const frappe = t - ombre.frappe;
        const hauteur = 21 * (1 - progression((t - 360) / 540));
        if (hauteur > 0) portail(p.x, p.y, hauteur, t, cosmos);
        lumiere(p.x, p.y, 24, "#813acc");
        braises(p.x, p.y + 14, t, 10, 32, cosmos, 12);
        double(p.x, p.y, cosmos, t, sens);
        const lame = !sort.arme.balle;
        const arme = scene.armesActives.at(-1)?.image || scene.epee;
        const cadre = arme.frame;
        const direction = lame ? angle + 0.8 - ombre.attente / (sort.arme.delai || dureeCoup) * 1.6 : angle;
        if (lame) {
          for (let j = 0; j < 4; j++) arc(p.x, p.y, 32 - j, cosmos[4 - j], direction - 0.78, 0.78);
        }
        crayon.save();
        crayon.translate(round(p.x), round(p.y));
        crayon.rotate(direction);
        crayon.scale(1, sens);
        if (!lame && frappe < 105) {
          lumiere(17, 0, 15, "#df56ff");
          eclat(19, 0, 0, 9 * (1 - frappe / 105), 2, "#ffefff");
        }
        crayon.drawImage(cadre.source.image, cadre.cutX, cadre.cutY, cadre.cutWidth, cadre.cutHeight, 0, -4, lame ? 32 : 16, 8);
        crayon.restore();
      }
    },

    "Arrêt du temps"(sort, x, y, t, a) {
      // Marque les ennemis visibles et entoure les projectiles figés pendant le décompte.
      etats.push("Temps figé   " + Math.ceil((sort.carte.duree - t) / 1000) + " s");
      // L’onde reste à l’endroit du lancement pendant que le joueur s’éloigne.
      onde(x, y, t, 550, Math.hypot(cx, cy), or);
      crayon.globalAlpha = progression(t / 160) * progression((sort.carte.duree - t) / 250);
      bloc(0, 0, "#10274b66", largeur, hauteur);
      for (const ennemi of scene.ennemis) {
        const q = ecran(ennemi);
        if (q.x < 0 || q.x > largeur || q.y < 0 || q.y > hauteur) continue;
        if (ennemi.sprite) pause(q.x, q.y - 6 - ennemi.sprite.displayHeight / 6);
      }
      for (const tir of scene.projectiles) {
        const q = ecran(tir);
        arc(q.x, q.y, 4, "#ffdf74");
      }
    },

    "Apocalypse"(sort, x, y, t, a) {
      // Le soleil grossit au-dessus du joueur avant que l’onde ne recouvre l’écran.
      const r = min(43, cy / 2.98) * progression(t / 1850);
      const Y = cy - 19 - r + 4 * sin(t / 290);
      if (!sort.impact) {
        crayon.globalAlpha = min(1, t / 600);
        bloc(0, 0, "#500f35a1", largeur, hauteur);
        for (let i = 0; i < 64; i++) {
          const b = i * 2.4;
          const d = r + 152 * ((i / 64 + 1 - t / 1150 % 1) % 1);
          eclat(cx + cos(b) * d, Y + sin(b) * d, b, 5 + i % 6, 0, feu[1 + i % 4]);
        }
        soleil(cx, Y, r, t);
        if (t > 1870) {
          const k = (t - 1870) / 430;
          eclat(cx, Y, 0, largeur * k, floor(k * 5), "#fff");
          eclat(cx, Y, 1.57, hauteur * k, floor(k * 3), "#ffffaa");
        }
      } else {
        const p = (t - sort.impact) / 1100;
        onde(x, y, p, 1, largeur * 0.75, feu);
        const d = Math.hypot(cx, cy) * (1 - (1 - p) ** 3);
        crayon.globalAlpha = 1 - p;
        disque(x, y - 45, d, "#ffc34388");
        for (let i = 0; i < 60; i++) {
          const b = i * 2.4;
          const l = d * (0.72 + i % 7 * 0.06);
          eclat(x + l * cos(b), y - 45 + l * sin(b), b, 42, 3, feu[1 + i % 4]);
        }
        souffle(x, y - 45, p, 115, feu);
        braises(x, hauteur, t, cx, hauteur, feu, 120);
      }
    },

    "Time Travel"(sort, x, y, t, a) {
      // Le temps écoulé sépare le rembobinage, le déplacement des doubles, leur fusion et l’explosion.
      const fin = (t - 6650) / 1050;
      if (t < 1500) {
        const duree = sort.passe.at(-1).date - sort.passe[0].date;
        const retour = Math.round(duree * t / 1500 / 100) / 10;
        etats.push(retour ? "Retour en arrière   −" + retour.toFixed(1).replace(".", ",") + " s" : "Retour en arrière");
        crayon.globalAlpha = progression(t / 120) * progression((1500 - t) / 240);
        bloc(0, 0, "#1c15427a", largeur, hauteur);
        // La ligne s’efface à mesure que le joueur rejoint sa position passée.
        let dernier = { x: cx, y: cy };
        for (let i = sort.passe.length - 1; i >= 0; i--) {
          const instant = sort.passe[i];
          if (instant.date > sort.passe.at(-1).date - duree * t / 1500) continue;
          const q = ecran(instant);
          ligne(dernier.x, dernier.y + 12, q.x, q.y + 12, "#64eced");
          if (i % 5 === 0) bloc(q.x - 1, q.y + 11, "#ceffff", 2);
          dernier = q;
        }
        arc(dernier.x, dernier.y + 13, 13, "#80fff9", 0, tour, 0.39);
        // Trois silhouettes suivent le chemin déjà remonté.
        for (let i = 3; i > 0; i--) {
          const q = ecran(trajetPasse(sort.passe, min(1, 1 - (t - i * 58) / 1500)));
          crayon.save();
          crayon.globalAlpha *= 0.68 - i * 0.15;
          double(q.x, q.y, tempsNeon, t, joueur.flipX ? -1 : 1);
          crayon.restore();
        }
        for (const decalage of [-8, 1]) {
          const X = cx + decalage - 2 * sin(t / 84);
          ligne(X + 6, cy - 30, X, cy - 25, "#8cffff", 2);
          ligne(X, cy - 25, X + 6, cy - 20, "#8cffff", 2);
        }
        return;
      }
      if (fin >= 0) {
        etats.push("Explosion temporelle");
        const r = Math.sqrt(fin) * Math.hypot(cx, cy);
        crayon.globalAlpha = 1 - progression(fin);
        lumiere(x, y, 92 * (1 - fin), "#67ffff");
        for (let i = 0; i < 12; i++) {
          const b = i * tour / 12;
          arc(x, y, r, "#bdffff", b, 0.5);
          arc(x, y, r * 0.95, "#36ece9", b - 0.08, 0.37);
          const d = r * (0.66 + (i % 3) * 0.16);
          eclat(x + cos(b) * d, y + sin(b) * d, b, d * 0.23, 2, tempsNeon[1 + i % 2]);
          eclat(x + cos(b) * d, y + sin(b) * d, b, d * 0.2, 0, "#ffffff");
        }
        return;
      }
      const fusion = t >= 6000;
      if (fusion) {
        etats.push("Fusion des doubles");
        const r = 65 * progression((6650 - t) / 650);
        lumiere(cx, cy, 72 - r, "#2fecec");
        for (let i = 0; i < 6; i++) arc(cx, cy, r, "#acffff", i * tour / 6 + t / 120, 0.74);
      } else if (t < 2700 && sort.soin) etats.push("+" + sort.soin + " PV    6 doubles");
      else etats.push("6 doubles    Invincible");
      onde(cx, cy + 10, t - 1500, 480, 68, tempsNeon);
      arc(cx, cy + 13, 14, "#9bffff", 0, tour, 0.36);
      for (const ombre of sort.points) {
        const q = ecran(ombre);
        const cible = ombre.cible;
        if (!fusion && cible && t - ombre.flash < 145) {
          const impact = ecran(cible);
          ligne(q.x, q.y, impact.x, impact.y, "#2876ac", 2);
          ligne(q.x, q.y, impact.x, impact.y, "#96ffff");
          etoile(impact.x, impact.y, 4, "#fff");
        }
        crayon.save();
        crayon.globalAlpha = progression((t - 1500) / 150) * progression((6530 - t) / 290);
        if (fusion) ligne(q.x, q.y, cx, cy, "#97fffa");
        const ouverture = 1 - progression((t - 1550) / 450);
        if (ouverture > 0) portail(q.x, q.y, 19 * ouverture, t, tempsNeon);
        double(q.x, q.y, tempsNeon, t, (cible?.x ?? joueur.x) < ombre.x ? -1 : 1);
        arc(q.x, q.y + 14, 11, "#58f8ef", 0, tour, 0.35);
        crayon.restore();
      }
    },
  };

  for (const sort of scene.sorts) {
    const { x, y } = ecran(sort);
    // Chaque sort retrouve une toile sans la rotation ni la transparence du précédent.
    crayon.save();
    dessins[sort.nom](sort, x, y, sort.age, sort.angle);
    crayon.restore();
  }

  // Garde le vrai personnage en couleurs au premier plan, même au milieu du vortex.
  if (etats.length || vortexActif) {
    const corps = scene.corpsJoueur;
    crayon.save();
    crayon.globalCompositeOperation = "destination-out";
    crayon.translate(round(cx + (corps.x - joueur.x) / 3), round(cy + (corps.y - joueur.y) / 3));
    crayon.drawImage(corps.frame.source.image, -21, -21, 43, 43);
    crayon.restore();
  }
  scene.etatActives.setPosition(floor(scene.scale.width / 2), max(60, min(88, round(scene.scale.height / 11))));
  scene.etatActives.setText(etats.join("\n"));
  toile.refresh();
}
