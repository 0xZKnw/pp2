// Peint les éboulis au-dessus de la queue enfouie. Les blocs de sable sont déjà dessinés dans une planche.
// Le calque est une toile à gros pixels qui suit la caméra. Un pixel de toile vaut deux pixels du jeu, comme pour les personnages.
const TRACES_REPOS = 48; // Durée entre deux dessins : les éboulis sont nombreux mais bougent peu.
const TRACES_CASE = { largeur: 128, hauteur: 96, blocs: 12, formes: 6 };

function creerCalqueTraces(scene, boss) {
  // La toile est créée ici et non par Phaser, qui la garderait en mémoire centrale : la recopier à chaque image coûterait cher.
  const cle = "scorpion-calque-traces";
  const support = document.createElement("canvas");
  support.width = support.height = 16;
  support.getContext("2d");
  if (scene.textures.exists(cle)) scene.textures.remove(cle);
  const toile = scene.textures.addCanvas(cle, support);
  const image = scene.add.image(0, 0, cle).setOrigin(0).setScale(SCORPION_ECHELLE).setDepth(-1).setVisible(false);
  boss.traces = { toile, image, pinceau: toile.getContext(), x: 0, y: 0, largeur: 0, hauteur: 0, eboulis: scene.textures.get("scorpion-eboulis").getSourceImage() };
}

function ouvrirCalqueTraces(scene, boss) {
  // Cale la toile sur la vue et l’efface. Renvoie faux tant que le dernier dessin est encore bon.
  const camera = scene.cameras.main;
  const { traces } = boss;
  const largeur = Math.ceil(camera.width / camera.zoom / 2) + 80;
  const hauteur = Math.ceil(camera.height / camera.zoom / 2) + 80;
  const x = 2 * Math.round((camera.scrollX + camera.width / 2) / 2) - largeur;
  const y = 2 * Math.round((camera.scrollY + camera.height / 2) / 2) - hauteur;
  const bougee = traces.largeur < largeur || traces.hauteur < hauteur || Math.abs(x - traces.x) > 60 || Math.abs(y - traces.y) > 60;
  if (traces.age !== undefined && boss.age - traces.age < TRACES_REPOS && !bougee) return false;
  traces.age = boss.age;
  if (traces.toile.width < largeur || traces.toile.height < hauteur) {
    // Un peu de marge évite de refaire la toile à chaque cran de zoom.
    traces.toile.setSize(largeur + 60, hauteur + 40);
    traces.image.setTexture(traces.toile.key).setOrigin(0);
  }
  traces.pinceau.clearRect(0, 0, traces.toile.width, traces.toile.height);
  Object.assign(traces, { x, y, largeur: traces.toile.width, hauteur: traces.toile.height });
  traces.image.setPosition(x, y).setVisible(true);
  return true;
}

function peindreTrace(boss, points) {
  // La croûte crevée au-dessus de la queue : un lit de sable sombre, puis des blocs cassés posés du fond vers l’avant.
  // Chaque point { x, y, taille, braise, numero, saut } vient d’une bosse du trajet. taille va de 0 (gros blocs) à 3 (miettes).
  const calque = boss.traces;
  const { pinceau, eboulis } = calque;
  const { largeur, hauteur, blocs, formes } = TRACES_CASE;
  const vus = [];
  for (const p of points) {
    const x = Math.round((p.x - calque.x) / 2);
    const y = Math.round((p.y - calque.y) / 2);
    if (p.taille > 3 || x < -70 || y < -70 || x > calque.largeur + 70 || y > calque.hauteur + 70) continue;
    vus.push({ x, y, taille: p.taille, braise: p.braise, numero: p.numero, saut: p.saut || 0 });
  }
  if (!vus.length) return;
  const lit = (v, teinte) => {
    const place = teinte * formes + v.numero % formes;
    pinceau.drawImage(eboulis, place % blocs * largeur, (4 + 3 * v.taille + Math.floor(place / blocs)) * hauteur, largeur, hauteur, v.x - 64, v.y - 56, largeur, hauteur);
  };
  // Les bandes se peignent l’une après l’autre : le lit reste d’un seul tenant d’un bout à l’autre.
  for (const v of vus) lit(v, 0);
  for (const v of vus) lit(v, 1);
  for (const v of vus) lit(v, v.braise ? 3 : 2);
  for (const v of vus) if (v.braise) lit(v, 4);
  vus.sort((a, b) => a.y - b.y);
  for (const v of vus) {
    pinceau.drawImage(eboulis, v.numero * 7 % blocs * largeur, v.taille * hauteur, largeur, hauteur, v.x - 64, v.y - 56 - v.saut, largeur, hauteur);
  }
}

function nettoyerCalqueTraces(scene, boss) {
  // Rend la toile, qui est aussi grande que l’écran.
  boss.traces.image.destroy();
  scene.textures.remove(boss.traces.toile.key);
  boss.traces = null;
}
