// Phase 3 du Prédateur : les rochers.
// Un rocher tombé reste debout. Il n’arrête jamais la bête : le premier coup le fend, le deuxième le brise.
const ROCHER = { zone: [112, 68], annonce: 1350, maximum: 3, echelle: 3 };
const CHUTE_ECART = 250; // Distance minimale entre deux pierres qui tombent au hasard : il reste toujours un passage.

function planterRocher(scene, boss, x, y) {
  // Laisse un rocher debout dans le nid. Le plus ancien s’effrite quand il y en a trop.
  const { rochers } = boss.colosse;
  if (rochers.length >= ROCHER.maximum) briserRocher(scene, boss, rochers[0]);
  const image = scene.add.image(x, y + 14, "predateur-rocher", 0).setOrigin(0.5, 0.93).setScale(ROCHER.echelle);
  rochers.push({ image, x, y });
  marquerNid(boss, "cratere", x, y, 1);
  casserNid(scene, boss, x, y, 120, 80);
  soulevement(boss, x, y, 0.8);
  scene.sonCombat?.("predateurPasLourd", 1.2);
}

function briserRocher(scene, boss, rocher) {
  // Le rocher vole en éclats. Il ne reste que des débris au sol.
  const { rochers } = boss.colosse;
  const rang = rochers.indexOf(rocher);
  if (rang === -1) return;
  rochers.splice(rang, 1);
  rocher.image.setFrame(2).setDepth(-0.8);
  dissiperEffet(scene, rocher.image, 2600);
  for (let i = 0; i < 12; i++) {
    // Chaque morceau a sa force et sa hauteur. Il tourne par quarts de tour : ses pixels restent nets.
    const angle = (i + Math.random()) / 12 * 2 * Math.PI;
    const force = 0.35 + 0.95 * Math.random();
    const gros = i % 3 === 0;
    const vitesseTour = (Math.random() < 0.5 ? -1 : 1) * (gros ? 5 : 10);
    lancerEclat(scene, boss, "predateur-debris", rocher.x + Math.cos(angle) * 60, rocher.y - 20 + Math.sin(angle) * 20, {
      frame: i % 8, echelle: gros ? 4 : 2, vx: Math.cos(angle) * 360 * force, vy: Math.sin(angle) * 210 * force, vz: (gros ? 260 : 380) + 260 * Math.random(), hauteur: 30 + 70 * Math.random(), tour: 0, duree: 1300 + 700 * Math.random(),
      suivi: (eclat) => { if (eclat.vx) eclat.objet.rotation = Math.PI / 2 * Math.round(vitesseTour * eclat.age / 1000); },
    });
  }
  semerGrains(boss, rocher.x, rocher.y - 30, 34, { couleurs: [0x80807a, 0x5c5e60, 0x3f4248, 0x4a7040], force: 380, gravite: 520, duree: 800, taille: 11 });
  scene.sonCombat?.("predateurRoche");
}

function fissurerRocher(scene, boss, rocher) {
  // Le premier coup le fend, le deuxième le brise.
  if (rocher.fendu) return briserRocher(scene, boss, rocher);
  rocher.fendu = true;
  rocher.image.setFrame(1);
  semerGrains(boss, rocher.x, rocher.y - 40, 16, { couleurs: [0x80807a, 0x5c5e60, 0x3f4248], force: 300, gravite: 520, duree: 600, taille: 9 });
  scene.sonCombat?.("predateurRoche", 1.3);
}

function animerRochers(scene, boss) {
  // Le joueur peut passer derrière : le rocher devient transparent. Il ne bloque jamais une esquive.
  const { joueur } = scene;
  for (const { image, x, y } of boss.colosse.rochers) {
    const devant = y > joueur.y + 34;
    const cache = devant && y - joueur.y < 190 && Math.abs(joueur.x - x) < 115;
    image.setAlpha(cache ? 0.5 : 1);
    ajusterProfondeur(image, devant ? 3.1 : -0.64);
    boss.ombre.fillStyle(0x030506, 0.45);
    remplirOvale(boss.ombre, x + 10, y + 8, 220, 62);
  }
}

function mordreRocher(scene, boss, geste) {
  // Sa mâchoire s’est refermée sur des rochers : elle les entame.
  const { x, y } = geste.but;
  const pris = boss.colosse.rochers.filter((rocher) => Math.hypot((rocher.x - x) / COLOSSE_MORSURE.rx, (rocher.y - y) / COLOSSE_MORSURE.ry) < 0.95);
  for (const rocher of pris) fissurerRocher(scene, boss, rocher);
}

function percuterRochers(scene, boss, geste) {
  // Pendant sa charge, il passe au travers des rochers sans ralentir. Chaque charge ne touche un rocher qu’une fois.
  const { arene, colosse } = boss;
  for (const rocher of [...colosse.rochers]) {
    const place = (rocher.x - arene.x) * geste.sens;
    if (rocher.charge === geste || Math.abs(rocher.y - geste.ligne) > COLOSSE_CHARGE.demi || geste.museau < place) continue;
    rocher.charge = geste;
    fissurerRocher(scene, boss, rocher);
  }
}

function montrerOuverture(boss, x, y, rx, ry) {
  // Un cercle d’or bat au sol tant que ses plaies sont à portée.
  const battement = (boss.age / 620) % 1;
  boss.dessin.lineStyle(5, 0xffc83c, 0.75);
  tracerOvale(boss.dessin, x, y, 2 * rx, 2 * ry);
  boss.dessin.lineStyle(4, 0xffc83c, 0.6 * (1 - battement));
  tracerOvale(boss.dessin, x, y, 2 * rx * (1 + 0.3 * battement), 2 * ry * (1 + 0.3 * battement));
}
