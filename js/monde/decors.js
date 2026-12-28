// Chaque ligne de la planche contient 16 images. Les points sont en pixels sur le sol de 2048 × 2048.
const lignesDecors = [
  "pommier", "acacia", "flaque", "palmier", "cycas", "sapin",
  "herbe", "bles", "fougere", "fleurs", "touffe", "journal", "vapeur", "roue",
];

const decorsParSol = {
  moderne: {
    flaque: [[336, 184], [1868, 528], [725, 786], [1194, 368], [382, 1146], [1568, 912],
      [1134, 1288], [146, 1562], [1750, 1892], [744, 1734], [1974, 1796]],
    journal: [[288, 312], [1632, 746], [864, 1150], [418, 1658], [1586, 1982], [1960, 202]],
    vapeur: [[163, 187], [790, 88], [1226, 630], [302, 1696], [1404, 1854], [175, 381], [1815, 381], [175, 1419], [1815, 1419]],
  },
  industrie: {
    roue: [[709, 84], [623, 308], [1639, 308], [977, 606], [161, 1082], [1019, 1196],
      [1907, 974], [623, 1346], [1639, 1346], [1473, 1492], [1047, 1744], [1849, 1886]],
    vapeur: [[56, 150], [1834, 178], [1060, 406], [132, 720], [782, 940], [78, 1282],
      [998, 1446], [1740, 1758], [762, 1906], [624, 518], [1640, 848], [624, 1802]],
  },
  "moyen-age": {
    brins: touffesParSol["moyen-age"],
    pommier: [[393, 268], [1398, 714], [240, 1330], [1494, 1570]],
    sapin: [[616, 730], [1682, 132], [696, 1770], [1740, 1874]],
    herbe: [[306, 202], [742, 108], [496, 484], [182, 604], [708, 790], [1218, 276],
      [1702, 394], [1460, 612], [1908, 765], [122, 1212], [520, 1348], [733, 1546],
      [390, 1696], [850, 1960], [1164, 1164], [1690, 1330], [1375, 1510], [1570, 1800],
      [1080, 1844], [1982, 1624], [128, 1804], [413, 756], [1476, 76], [1018, 680]],
    fleurs: [[586, 272], [260, 468], [699, 640], [1368, 435], [1822, 636], [453, 1472],
      [314, 1950], [900, 1770], [1386, 1272], [1772, 1640], [1220, 1878], [1974, 122]],
  },
  antiquite: {
    palmier: [[400, 359], [917, 160], [1670, 235], [414, 1018], [1492, 1146],
      [1770, 1760], [826, 1670], [131, 1880]],
    touffe: [[272, 228], [628, 500], [1002, 236], [1294, 332], [1812, 152], [244, 684],
      [492, 1050], [1902, 800], [1246, 1050], [798, 1172], [1065, 1436], [1628, 1368],
      [314, 1404], [612, 1758], [1183, 1910], [1524, 1710], [1934, 1664], [264, 2016]],
    bles: [[506, 286], [766, 646], [1690, 1040], [162, 1076], [888, 1532], [1348, 1624], [1940, 186], [1996, 1812]],
  },
  prehistoire: {
    brins: touffesParSol.prehistoire,
    acacia: [[190, 372], [959, 457], [1640, 118], [1460, 908], [694, 1104],
      [509, 1550], [1266, 1670], [1800, 1948]],
    bles: [[80, 146], [496, 272], [835, 174], [1298, 384], [1732, 420], [356, 633],
      [736, 548], [1088, 713], [1486, 585], [1906, 864], [138, 968], [828, 1112],
      [1312, 1032], [1664, 1236], [286, 1306], [686, 1466], [1140, 1508], [1540, 1460],
      [1845, 1542], [122, 1856], [479, 1920], [954, 1738], [1510, 1902], [1945, 252]],
    touffe: [[390, 432], [912, 568], [1384, 112], [1784, 746], [864, 877], [384, 1112],
      [1202, 1256], [112, 1506], [636, 1720], [1332, 1850], [1758, 1844], [1990, 1206]],
  },
  jurassique: {
    brins: touffesParSol.jurassique,
    cycas: [[284, 252], [1086, 368], [1596, 132], [1806, 774], [524, 718],
      [124, 1204], [1180, 1050], [702, 1460], [1546, 1632], [250, 1886], [1078, 1946]],
    fougere: [[180, 90], [610, 182], [941, 478], [1420, 330], [1782, 224], [354, 550],
      [860, 762], [1430, 808], [1938, 644], [478, 980], [1206, 842], [1568, 1066],
      [370, 1334], [828, 1268], [1296, 1406], [1836, 1392], [210, 1604], [844, 1760],
      [1362, 1806], [1764, 1960], [1960, 1710], [624, 1998], [1606, 570], [1154, 152]],
    herbe: [[426, 370], [94, 732], [750, 440], [1272, 590], [2012, 184], [656, 1100],
      [1010, 948], [1840, 1106], [502, 1594], [1124, 1658], [1610, 1474], [304, 2034], [1920, 1910]],
  },
};

function preparerDecors(scene) {
  // Phaser réutilise les images visibles, sans corps physique ni interaction avec les tirs.
  scene.decors = { images: [], temps: 0, mouvementReduit: matchMedia("(prefers-reduced-motion: reduce)") };
}

function premierMotif(position, decalage) {
  // Inclut les dessins qui dépassent de 64 pixels à gauche ou en haut de l’écran.
  let debut = (position - decalage + 64) % 2048;
  if (debut < 0) debut += 2048;
  return debut - 64;
}

function afficherDecor(scene, numero, type, pose, x, y) {
  // Les roues restent sur leur axe. Les plantes et la vapeur s’effacent près du joueur.
  const decors = scene.decors;
  if (numero === decors.images.length) {
    const image = scene.add.image(0, 0, "decors");
    image.setScrollFactor(0).setDepth(-2.75).setScale(2);
    decors.images.push(image);
  }
  const image = decors.images[numero];
  // Le sol déborde de l’écran quand la caméra recule devant le Sphinx. Les décors suivent son bord.
  const { x: solX, y: solY } = scene.prairie;
  if (type === "brins") {
    // Le dessin recouvre exactement la touffe fixe, même sous les pieds du joueur.
    image.setTexture("herbes", pose).setPosition(solX + x, solY + y).setAlpha(1).setVisible(true);
    return;
  }
  // Les plantes du désert ont leur propre planche tant qu’il fait nuit.
  const planche = scene.decors.epoque === "antiquite" && !scene.desertEclaire ? "decors-nuit" : "decors";
  let opacite = 1;
  if (type !== "roue") {
    const dx = x + scene.prairie.tilePositionX - scene.joueur.x;
    const dy = y + scene.prairie.tilePositionY - 38 - scene.joueur.y;
    opacite = Math.min(0.85, Math.max(0, (Math.hypot(dx, dy) - 80) / 110));
    y -= 48; // Les racines se trouvent 48 pixels sous le centre du dessin agrandi.
  }
  image.setTexture(planche, pose).setPosition(solX + x, solY + y).setAlpha(opacite * decors.apparition).setVisible(true);
}

function animerDecors(scene, delta) {
  // Le décalage du sol tient déjà compte du joueur, du dash et du cadrage des boss.
  const sol = scene.prairie;
  const decors = scene.decors;
  if (sol.visible === false) {
    // L’arène d’un boss cache tout le sol : ses herbes et ses décors ne sont pas dessinés.
    for (const image of decors.images) image.setVisible(false);
    return;
  }
  const epoque = sol.texture.key.replace("sol-", "");
  if (decors.epoque !== epoque) {
    decors.epoque = epoque;
    decors.apparition = 0;
  }
  decors.apparition = Math.min(1, decors.apparition + delta / 350);
  if (!scene.tempsFige) decors.temps += delta;
  const reduit = decors.mouvementReduit.matches;
  let nombre = 0;
  for (const [type, points] of Object.entries(decorsParSol[epoque])) {
    if (reduit && (type === "roue" || type === "vapeur")) continue;
    const brins = type === "brins";
    if (brins && reduit) continue;
    const ligne = brins ? Object.keys(touffesParSol).indexOf(epoque) : lignesDecors.indexOf(type);
    const pas = type === "roue" ? 160 : 125;
    for (let i = 0; i < points.length; i++) {
      const [baseX, baseY] = points[i];
      const gauche = premierMotif(baseX, sol.tilePositionX);
      const haut = premierMotif(baseY, sol.tilePositionY);
      if (gauche >= sol.width + 64 || haut >= sol.height + 112) continue;
      // Décale les poses selon la position pour que le vent traverse le terrain.
      const phase = Math.floor(decors.temps / pas + baseX / 64 + baseY / 128);
      let pose = ligne * 16;
      if (brins) pose = (ligne * 128 + i) * 8 + phase % 8;
      else if (!reduit) pose += phase % 16;
      for (let x = gauche; x < sol.width + 64; x += 2048) {
        for (let y = haut; y < sol.height + 112; y += 2048) {
          afficherDecor(scene, nombre, type, pose, x, y);
          nombre++;
        }
      }
    }
  }
  for (let i = nombre; i < decors.images.length; i++) decors.images[i].setVisible(false);
}
