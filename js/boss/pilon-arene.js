// L’arène du Pilon : vingt-six piliers électriques tombent en chaîne, se relient et enferment le joueur avec la presse.
// Ils se rétractent dans l’ordre inverse quand elle est détruite.
const PILON_CHAINE = { premier: 170, dernier: 48, chute: 150, lien: 90 };
const PILON_HAUTEUR_ARC = 116; // De la base d’un pilier jusqu’à sa boule.

function instantsPiliers(nombre) {
  // Donne l’instant d’impact de chaque pilier. L’écart diminue : la chaîne accélère jusqu’à se refermer.
  const instants = [];
  let temps = PILON_CHAINE.chute;
  for (let i = 0; i < nombre; i++) {
    instants.push(temps);
    const part = i / (nombre - 1);
    temps += PILON_CHAINE.premier + (PILON_CHAINE.dernier - PILON_CHAINE.premier) * Math.sqrt(part);
  }
  return instants;
}

function placerPiliers(x, y) {
  // Donne la place des piliers autour d’un centre. Le premier est en haut, les suivants tournent vers la droite.
  const places = [];
  for (let i = 0; i < PILON_ARENE.piliers; i++) {
    const angle = -Math.PI / 2 + i * 2 * Math.PI / PILON_ARENE.piliers;
    places.push({ x: Math.round(x + Math.cos(angle) * PILON_ARENE.x), y: Math.round(y + Math.sin(angle) * PILON_ARENE.y), devant: Math.sin(angle) > 0.05 });
  }
  return places;
}

function creerArenePilon(scene, x, y) {
  // Prépare les piliers autour de la presse, encore cachés.
  const arene = { x, y, piliers: [], temps: 0, fermee: false, ouverture: -1, onde: 0 };
  const instants = instantsPiliers(PILON_ARENE.piliers);
  const places = placerPiliers(x, y);
  for (let i = 0; i < places.length; i++) {
    const place = places[i];
    const image = scene.add.image(place.x, place.y, "pilon-pilier", 0).setOrigin(0.5, 85 / 92).setScale(2).setVisible(false);
    // Les piliers du bas passent devant le joueur, ceux du haut derrière lui.
    image.setDepth(place.devant ? 3.6 : -0.4);
    arene.piliers.push({ ...place, image, instant: instants[i] });
  }
  arene.fin = instants[instants.length - 1] + 2 * PILON_CHAINE.lien;
  return arene;
}

function dresserPiliers(scene, boss, delta) {
  // Fait tomber les piliers l’un après l’autre, puis ferme la clôture d’un éclair.
  const arene = boss.arene;
  arene.temps += delta;
  for (let i = 0; i < arene.piliers.length; i++) {
    const pilier = arene.piliers[i];
    const age = arene.temps - pilier.instant;
    if (age < -PILON_CHAINE.chute) continue;
    pilier.image.setVisible(true);
    if (age < 0) {
      const reste = -age / PILON_CHAINE.chute;
      pilier.image.setFrame(0).setPosition(pilier.x, pilier.y - 700 * reste);
      continue;
    }
    pilier.image.setPosition(pilier.x, pilier.y).setFrame(Math.min(5, 1 + Math.floor(age / 45)));
    if (passeInstant(arene.temps, delta, pilier.instant)) {
      // Chaque impact sonne un peu plus aigu que le précédent.
      scene.sonCombat?.("pilonPilier", 0.8 + 0.7 * i / arene.piliers.length);
      scene.cameras.main.shake(90, 0.004 + 0.004 * i / arene.piliers.length);
      projeterGravatsPilon(scene, boss, pilier.x, pilier.y, 4, 130);
      for (const cote of [-1, 1]) souffleBoss(scene, pilier.x + cote * 12, pilier.y, 13, 0xa9abc0, cote * 46, -14, 380);
    }
  }
  if (arene.fermee || arene.temps < arene.fin) return;
  arene.fermee = true;
  arene.onde = 900;
  scene.sonCombat?.("pilonCloture");
  scene.cameras.main.flash(200, 150, 230, 255);
  scene.cameras.main.shake(320, 0.012);
}

function animerCloturePilon(scene, boss, delta) {
  // Relie les piliers dressés par des arcs. Après un grand choc, une surtension court dans toute la clôture.
  const arene = boss.arene;
  if (!arene) return;
  arene.onde = Math.max(0, arene.onde - delta);
  const total = arene.piliers.length;
  for (let i = 0; i < total; i++) {
    const pilier = arene.piliers[i];
    pilier.allume = pilierAllume(arene, pilier);
    if (!pilier.allume) continue;
    if (pilier.devant) pilier.image.setAlpha(joueursPilon(scene).some((joueur) => cachePar(pilier, joueur)) ? 0.4 : 1);
    const charge = boss.decharges.some((ligne) => ligne.temps > 0 && (ligne.a === i || ligne.b === i));
    pilier.image.setFrame(charge || arene.onde > 0 ? 9 + Math.floor(boss.age / 50 + i) % 3 : 6 + Math.floor(boss.age / 110 + i) % 3);
  }
  tracerCloture(boss.arcs, boss.arcsDevant, arene.piliers, arene.fermee, arene.onde > 0, boss.age);
}

function tracerCloture(derriere, devant, piliers, fermee, fort, age) {
  // Tend deux arcs entre chaque paire de piliers allumés. Ceux du bas passent devant le joueur.
  const total = piliers.length;
  for (let i = 0; i < total; i++) {
    const pilier = piliers[i];
    const suivant = piliers[(i + 1) % total];
    if (!pilier.allume || !suivant.allume || (i === total - 1 && !fermee)) continue;
    const dessin = pilier.devant && suivant.devant ? devant : derriere;
    tracerArcPilon(dessin, pilier.x, pilier.y - PILON_HAUTEUR_ARC, suivant.x, suivant.y - PILON_HAUTEUR_ARC, fort ? 18 : 9, age, i, fort ? 7 : 4);
    tracerArcPilon(dessin, pilier.x, pilier.y - 52, suivant.x, suivant.y - 52, fort ? 16 : 8, age + 27, i + 40, fort ? 5 : 3);
  }
}

function cachePar(pilier, joueur) {
  // Vrai si ce pilier du premier plan masque le joueur. Il devient alors transparent.
  const dessous = pilier.y - joueur.y;
  return Math.abs(joueur.x - pilier.x) < 56 && dessous > -30 && dessous < 190;
}

function pilierAllume(arene, pilier) {
  // Un pilier s’allume juste après son impact et s’éteint quand la chaîne se défait.
  if (arene.ouverture >= 0) return arene.ouverture < pilier.extinction;
  return arene.temps >= pilier.instant + PILON_CHAINE.lien;
}

function rassemblerDansArene(scene, boss, delta) {
  // Pendant que la chaîne se ferme, glisse vers l’intérieur un joueur resté trop loin.
  if (boss.arene.fermee) return;
  for (const joueur of joueursPilon(scene)) {
    const dx = joueur.x - boss.arene.x;
    const dy = joueur.y + PILON_PIED_JOUEUR - boss.arene.y;
    const ecart = Math.hypot(dx / (PILON_ARENE.x - 2 * PILON_ARENE.marge), dy / (PILON_ARENE.y - 2 * PILON_ARENE.marge));
    if (ecart <= 1) continue;
    const reste = Math.hypot(dx, dy) * (1 - 1 / ecart);
    const part = Math.min(reste, 0.9 * delta) / Math.hypot(dx, dy);
    joueur.x -= dx * part;
    joueur.y -= dy * part;
  }
}

function retenirDansCloture(scene, boss, temps) {
  // Ramène chaque joueur à l’intérieur. Toucher la clôture donne une petite décharge.
  if (!boss.arene.fermee || boss.arene.ouverture >= 0) return;
  for (const joueur of joueursPilon(scene)) {
    const dx = joueur.x - boss.arene.x;
    const dy = joueur.y + PILON_PIED_JOUEUR - boss.arene.y;
    const ecart = Math.hypot(dx / (PILON_ARENE.x - PILON_ARENE.marge), dy / (PILON_ARENE.y - PILON_ARENE.marge));
    if (ecart <= 1) continue;
    joueur.x = boss.arene.x + dx / ecart;
    joueur.y = boss.arene.y + dy / ecart - PILON_PIED_JOUEUR;
    // La presse qui retombe peut le pousser contre la clôture : il n’y est pour rien.
    if (boss.degage) continue;
    if (!blesserParPilon(scene, joueur, PILON_DEGATS.cloture, boss.arene.x + 2 * dx, boss.arene.y + 2 * dy, temps)) continue;
    scene.sonCombat?.("pilonFoudre", 1.5);
    boss.arene.onde = Math.max(boss.arene.onde, 200);
  }
}

function ouvrirArene(boss) {
  // Prépare l’extinction : la chaîne se défait depuis le dernier pilier.
  const arene = boss.arene;
  arene.ouverture = 0;
  for (let i = 0; i < arene.piliers.length; i++) {
    arene.piliers[i].extinction = (arene.piliers.length - 1 - i) * 70;
  }
}

function retracterPiliers(scene, boss, delta) {
  // Éteint puis enfonce chaque pilier dans le sol, à toute vitesse.
  const arene = boss.arene;
  if (arene.ouverture < 0) return;
  arene.ouverture += delta;
  for (const pilier of arene.piliers) {
    const age = arene.ouverture - pilier.extinction;
    if (age < 0) continue;
    pilier.image.setFrame(12 + Math.min(3, Math.floor(age / 70)));
    pilier.image.setAlpha(Math.max(0, Math.min(1, (1500 - age) / 500)));
    if (passeInstant(arene.ouverture, delta, pilier.extinction + 1)) {
      scene.sonCombat?.("pilonPilier", 1.5 - 0.7 * pilier.extinction / arene.piliers[0].extinction);
      souffleBoss(scene, pilier.x, pilier.y, 14, 0xa9abc0, 0, -24, 380);
    }
  }
}

function marquerSolPilon(scene, x, y) {
  // Laisse un cratère sous la presse. Il s’efface tout seul.
  const image = scene.add.image(x, y, "pilon-fissures", Math.floor(Math.random() * 3)).setScale(2).setDepth(-1.6);
  dissiperEffet(scene, image, 1500, { delay: 5000 });
}

function projeterGravatsPilon(scene, boss, x, y, nombre, force) {
  // Fait voler des morceaux de dalle qui retombent en rebondissant.
  for (let i = 0; i < nombre; i++) {
    const angle = Math.random() * 2 * Math.PI;
    const vitesse = force * (0.4 + 0.6 * Math.random());
    const image = scene.add.image(x, y, "pilon-debris", Math.floor(Math.random() * 8)).setScale(2).setDepth(3.4);
    boss.eclats.push({ image, x, y, vx: Math.cos(angle) * vitesse, vy: Math.sin(angle) * vitesse * PILON_APLAT, hauteur: 0, elan: 200 + Math.random() * force, age: 0 });
  }
}

function avancerDebris(boss, delta) {
  // Applique la gravité aux morceaux en l’air. Ils tournent par quarts de tour, comme des images dessinées.
  for (let i = boss.eclats.length - 1; i >= 0; i--) {
    const eclat = boss.eclats[i];
    eclat.age += delta;
    eclat.x += eclat.vx * delta / 1000;
    eclat.y += eclat.vy * delta / 1000;
    eclat.hauteur += eclat.elan * delta / 1000;
    eclat.elan -= 900 * delta / 1000;
    if (eclat.hauteur < 0) {
      eclat.hauteur = 0;
      eclat.elan *= -0.35;
      eclat.vx *= 0.4;
      eclat.vy *= 0.4;
    }
    eclat.image.setPosition(Math.round(eclat.x), Math.round(eclat.y - eclat.hauteur)).setAngle(90 * Math.floor(eclat.age / 110));
    eclat.image.setAlpha(Math.min(1, (1100 - eclat.age) / 300));
    if (eclat.age < 1100) continue;
    eclat.image.destroy();
    boss.eclats.splice(i, 1);
  }
}
