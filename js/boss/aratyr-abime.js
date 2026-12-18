// L’abîme où se poursuit le combat contre Aratyr du Chaos, après son déchaînement : un disque de dalles arraché à la nef,
// qui tombe sans fin dans le vide. Ses images viennent d’outils/aratyr-abime.py.
// Le disque reste en place dans le monde : ce sont les débris et les traînées de lumière qui montent autour de lui.
// Le centre de l’ovale du disque est le point (302, 192) de son image.
const ABIME_CENTRE_IMAGE = { x: 302, y: 192 };
// Les pieds restent dans cet ovale autour du centre, en pixels du jeu, un peu en deçà du bord cassé.
const ABIME_BORD = { rayonX: 490, rayonY: 300 };
// Les débris qui montent : planche, image et taille. Les piliers brisés sont tombés avec eux.
const ABIME_DEBRIS = [
  ["aratyr-eclats", 0, 2], ["aratyr-eclats", 1, 2], ["aratyr-eclats", 2, 2], ["aratyr-eclats", 3, 2],
  ["cathedrale-pilier", 1, 1.4], ["cathedrale-pilier", 2, 1.6],
];

function construireAbime(scene, x, y) {
  // Pose le disque autour du point (x, y), son centre, et remplace le sol par le vide.
  scene.prairie.setTexture("sol-abime");
  const abime = { x, y, debris: [], traits: [], reserveDebris: 0, reserveTraits: 0 };
  abime.disque = scene.add.image(x, y, "aratyr-disque").setScale(2).setDepth(-2.6);
  abime.disque.setOrigin(ABIME_CENTRE_IMAGE.x / abime.disque.width, ABIME_CENTRE_IMAGE.y / abime.disque.height);
  // Les traînées de lumière passent derrière le disque. Elles éclaircissent le vide.
  abime.lumiere = scene.add.graphics().setDepth(-2.7).setBlendMode(Phaser.BlendModes.ADD);
  // Le disque tombe déjà depuis longtemps : des débris sont répartis partout autour de lui.
  for (let i = 0; i < 14; i++) lancerDebris(scene, abime, y - 900 + Math.random() * 1700);
  return abime;
}

function retenirSurDisque(abime, acteur) {
  // Garde les pieds sur le disque : son bord cassé arrête le joueur comme un mur.
  const dx = acteur.x - abime.x;
  const dy = acteur.y + CATHEDRALE_PIEDS - abime.y;
  const distance = Math.hypot(dx / ABIME_BORD.rayonX, dy / ABIME_BORD.rayonY);
  if (distance <= 1) return;
  acteur.x = abime.x + dx / distance;
  acteur.y = abime.y + dy / distance - CATHEDRALE_PIEDS;
}

// Les pieds d’Aratyr restent plus loin du bord que ceux du joueur : son corps est bien plus large. Écart en pixels du jeu.
const ABIME_MARGE_ARATYR = { x: 90, y: 60 };

function retenirAratyrSurDisque(abime, boss) {
  // Garde les pieds d’Aratyr sur le disque, un peu en deçà du bord.
  const rayonX = ABIME_BORD.rayonX - ABIME_MARGE_ARATYR.x;
  const rayonY = ABIME_BORD.rayonY - ABIME_MARGE_ARATYR.y;
  const dx = boss.x - abime.x;
  const dy = boss.y + ARATYR_PIEDS - abime.y;
  const distance = Math.hypot(dx / rayonX, dy / rayonY);
  if (distance <= 1) return;
  boss.x = abime.x + dx / distance;
  boss.y = abime.y + dy / distance - ARATYR_PIEDS;
}

function surDisque(abime, x, y) {
  // Vrai si le point (x, y) des dalles est sur le disque.
  return Math.hypot((x - abime.x) / ABIME_BORD.rayonX, (y - abime.y) / ABIME_BORD.rayonY) <= 1;
}

function pointSurDisque(abime) {
  // Tire au hasard un point des dalles du disque.
  const angle = Math.random() * 2 * Math.PI;
  const distance = Math.sqrt(Math.random());
  return { x: abime.x + Math.cos(angle) * distance * ABIME_BORD.rayonX, y: abime.y + Math.sin(angle) * distance * ABIME_BORD.rayonY };
}

function garderSurDisque(abime, points) {
  // Garde le début d’un tracé jusqu’à ce qu’il quitte le disque. Le premier point reste toujours.
  const gardes = [points[0]];
  for (let i = 1; i < points.length; i++) {
    if (!surDisque(abime, points[i].x, points[i].y)) break;
    gardes.push(points[i]);
  }
  return gardes;
}

function lancerDebris(scene, abime, depart) {
  // Ajoute un débris sous le disque, à la hauteur depart. Un sur quatre passe devant, sur les côtés de l’image.
  const [planche, image, taille] = ABIME_DEBRIS[Math.floor(Math.random() * ABIME_DEBRIS.length)];
  const devant = Math.random() < 0.25;
  let x = abime.x + (Math.random() - 0.5) * 2400;
  if (devant) x = abime.x + (Math.random() < 0.5 ? -1 : 1) * (700 + Math.random() * 500);
  const sprite = scene.add.image(x, depart, planche, image).setScale(devant ? taille * 1.6 : taille);
  sprite.setDepth(devant ? 4.6 : -2.65).setRotation(Math.random() * 2 * Math.PI);
  // Plus un débris est proche, plus il passe vite.
  const vitesse = (devant ? 0.7 : 0.15) + Math.random() * 0.3;
  abime.debris.push({ sprite, vitesse, tourne: (Math.random() - 0.5) * 0.002 });
}

function animerAbime(scene, abime, delta) {
  // Fait monter les débris et les traînées de lumière autour du disque, qui semble ainsi tomber sans fin.
  abime.reserveDebris += delta / 260;
  while (abime.reserveDebris >= 1) {
    abime.reserveDebris--;
    if (abime.debris.length < 26) lancerDebris(scene, abime, abime.y + 900);
  }
  for (let i = abime.debris.length - 1; i >= 0; i--) {
    const debris = abime.debris[i];
    debris.sprite.y -= debris.vitesse * delta;
    debris.sprite.rotation += debris.tourne * delta;
    if (debris.sprite.y < abime.y - 1100) {
      debris.sprite.destroy();
      abime.debris.splice(i, 1);
    }
  }
  abime.reserveTraits += delta / 30;
  while (abime.reserveTraits >= 1) {
    abime.reserveTraits--;
    abime.traits.push({
      x: Math.round(abime.x + (Math.random() - 0.5) * 2600), y: abime.y + 900,
      longueur: 40 + Math.random() * 140, vitesse: 1.2 + Math.random() * 1.4, force: 0.15 + Math.random() * 0.3,
    });
  }
  const lumiere = abime.lumiere;
  lumiere.clear();
  for (let i = abime.traits.length - 1; i >= 0; i--) {
    const trait = abime.traits[i];
    trait.y -= trait.vitesse * delta;
    if (trait.y < abime.y - 1100) {
      abime.traits.splice(i, 1);
      continue;
    }
    lumiere.fillStyle(0x7a3ad0, trait.force);
    lumiere.fillRect(trait.x, Math.round(trait.y), 2, trait.longueur);
  }
}
