// La cathédrale en ruine où l’on affronte Aratyr du Chaos. Ses images viennent d’outils/cathedrale.py.
// Les positions des objets sont données en pixels du dessin, comme dans le script Python.
// Le jeu agrandit le dessin deux fois : le point (480, 400) du dessin est le centre de l’arène.
const CATHEDRALE_ECHELLE = 2;
const CATHEDRALE_CENTRE = { x: 480, y: 400 };
const CATHEDRALE_PIEDS = 44; // Distance entre le centre du joueur et ses pieds, en pixels du jeu.
// Les pieds du joueur restent entre ces bords, en pixels du dessin : murs latéraux, mur du fond et muret d’entrée.
const CATHEDRALE_BORDS = { gauche: 96, droite: 864, haut: 124, bas: 688 };
// Huit piliers en deux rangées. L’état choisit la case de la planche : 0 debout, 1 brisé, 2 souche.
const CATHEDRALE_PILIERS = [
  { x: 220, y: 210, etat: 0 }, { x: 220, y: 345, etat: 1 }, { x: 220, y: 480, etat: 0 }, { x: 220, y: 615, etat: 2 },
  { x: 740, y: 210, etat: 0 }, { x: 740, y: 345, etat: 0 }, { x: 740, y: 480, etat: 1 }, { x: 740, y: 615, etat: 0 },
];
const CATHEDRALE_HAUTEURS_PILIER = [126, 74, 30]; // Hauteur du dessin de chaque état, en pixels du dessin.
// Le socle d’un pilier bloque les pieds dans une ellipse de 37 × 15 pixels du dessin, autour de son pied.
const CATHEDRALE_SOCLE = { rayonX: 37, rayonY: 15 };
// Le dessus de l’autel, puis le pied des deux chandeliers.
const CATHEDRALE_AUTEL = { gauche: 432, droite: 528, haut: 128, bas: 176 };
const CATHEDRALE_CHANDELIERS = [{ x: 408, y: 176 }, { x: 552, y: 176 }];
// Mèches des cierges : trois sur chaque chandelier et quatre sur l’autel.
const CATHEDRALE_FLAMMES = [
  { x: 400, y: 117 }, { x: 407, y: 117 }, { x: 414, y: 117 }, { x: 544, y: 117 }, { x: 551, y: 117 }, { x: 558, y: 117 },
  { x: 449, y: 131 }, { x: 459, y: 131 }, { x: 505, y: 131 }, { x: 515, y: 131 },
];
// Les fenêtres des murs latéraux. La lune vient de la gauche : ces rayons sont plus forts que ceux de droite.
const CATHEDRALE_FENETRES = [
  { x: 48, y: 278, sens: 1 }, { x: 48, y: 412, sens: 1 }, { x: 48, y: 547, sens: 1 },
  { x: 912, y: 278, sens: -1 }, { x: 912, y: 412, sens: -1 }, { x: 912, y: 547, sens: -1 },
];

function versJeu(arene, x, y) {
  // Convertit un point du dessin en position dans le monde du jeu.
  return {
    x: arene.x + (x - CATHEDRALE_CENTRE.x) * CATHEDRALE_ECHELLE,
    y: arene.y + (y - CATHEDRALE_CENTRE.y) * CATHEDRALE_ECHELLE,
  };
}

function construireCathedrale(scene, x, y) {
  // Pose le sol, les piliers et les calques de lumière autour du point (x, y), centre de l’arène.
  // Hors des murs, le sol devient la nuit. decors.js ne plante donc ni arbre ni herbe.
  scene.prairie.setTexture("sol-cathedrale");
  // lune règle la force des rayons. Chaque cierge peut s’éteindre (force 0) ou brûler d’un feu violet (chaos).
  const arene = { x, y, temps: 0, piliers: [], poussieres: [], lune: 1, cierges: [] };
  for (let i = 0; i < CATHEDRALE_FLAMMES.length; i++) arene.cierges.push({ force: 1, chaos: false });
  arene.sol = scene.add.image(x, y, "cathedrale").setScale(CATHEDRALE_ECHELLE).setDepth(-2.6);
  arene.sol.setOrigin(CATHEDRALE_CENTRE.x / arene.sol.width, CATHEDRALE_CENTRE.y / arene.sol.height);
  arene.ombres = scene.add.graphics().setDepth(-2.55);
  arene.flammes = scene.add.graphics().setDepth(-2.5);
  // Les lumières s’ajoutent aux couleurs du dessous : elles éclaircissent le sol et les personnages.
  arene.lumiere = scene.add.graphics().setDepth(2.8).setBlendMode(Phaser.BlendModes.ADD);
  for (const modele of CATHEDRALE_PILIERS) {
    const pied = versJeu(arene, modele.x, modele.y);
    const image = scene.add.image(pied.x, pied.y, "cathedrale-pilier", modele.etat);
    // Le pied du pilier est à la ligne 128 de sa case, qui en mesure 140.
    image.setOrigin(0.5, 128 / 140).setScale(CATHEDRALE_ECHELLE).setDepth(-0.5);
    arene.piliers.push({ x: pied.x, y: pied.y, etat: modele.etat, image });
  }
  for (let i = 0; i < 46; i++) arene.poussieres.push(creerPoussiere(arene, true));
  dessinerOmbresPiliers(arene);
  return arene;
}

function dessinerOmbresPiliers(arene) {
  // La lune entre par la gauche : chaque pilier projette une ombre allongée vers la droite.
  const ombres = arene.ombres;
  ombres.clear();
  for (const pilier of arene.piliers) {
    const longueur = CATHEDRALE_HAUTEURS_PILIER[pilier.etat] * 1.3;
    ombres.fillStyle(0x07060c, 0.42);
    ombres.fillEllipse(pilier.x + 6, pilier.y - 4, 120, 40);
    ombres.fillStyle(0x07060c, 0.3);
    ombres.fillPoints([
      { x: pilier.x - 10, y: pilier.y - 26 }, { x: pilier.x + 34, y: pilier.y - 22 },
      { x: pilier.x + 34 + longueur, y: pilier.y + 10 }, { x: pilier.x - 10 + longueur, y: pilier.y + 28 },
    ], true);
  }
}

function repousserHorsEllipse(acteur, x, y, rayonX, rayonY) {
  // Si les pieds entrent dans l’ellipse, les ramène sur son bord par le plus court chemin.
  // L’écart vertical est étiré pour que l’ellipse devienne un cercle de rayon rayonX.
  const dx = acteur.x - x;
  const dy = (acteur.y + CATHEDRALE_PIEDS - y) * rayonX / rayonY;
  const distance = Math.hypot(dx, dy);
  if (distance >= rayonX) return;
  if (distance < 0.01) {
    acteur.y = y + rayonY - CATHEDRALE_PIEDS;
    return;
  }
  acteur.x = x + dx / distance * rayonX;
  acteur.y = y + dy / distance * rayonY - CATHEDRALE_PIEDS;
}

function repousserHorsRectangle(acteur, gauche, droite, haut, bas) {
  // Si les pieds entrent dans le rectangle, les sort par le côté le plus proche.
  const pieds = acteur.y + CATHEDRALE_PIEDS;
  if (acteur.x <= gauche || acteur.x >= droite || pieds <= haut || pieds >= bas) return;
  const sorties = [acteur.x - gauche, droite - acteur.x, pieds - haut, bas - pieds];
  const plusCourte = Math.min(...sorties);
  if (plusCourte === sorties[0]) acteur.x = gauche;
  else if (plusCourte === sorties[1]) acteur.x = droite;
  else if (plusCourte === sorties[2]) acteur.y = haut - CATHEDRALE_PIEDS;
  else acteur.y = bas - CATHEDRALE_PIEDS;
}

function detruireCathedrale(arene) {
  // Retire le sol, les piliers et les lumières : la cathédrale est tombée dans l’abîme.
  for (const objet of [arene.sol, arene.ombres, arene.flammes, arene.lumiere]) objet.destroy();
  for (const pilier of arene.piliers) pilier.image.destroy();
}

function retenirDansCathedrale(arene, acteur) {
  // Après le déplacement, garde les pieds dans la nef et hors des socles, de l’autel et des chandeliers.
  const echelle = CATHEDRALE_ECHELLE;
  const coin = versJeu(arene, CATHEDRALE_BORDS.gauche, CATHEDRALE_BORDS.haut);
  const oppose = versJeu(arene, CATHEDRALE_BORDS.droite, CATHEDRALE_BORDS.bas);
  acteur.x = Math.max(coin.x, Math.min(oppose.x, acteur.x));
  acteur.y = Math.max(coin.y, Math.min(oppose.y, acteur.y + CATHEDRALE_PIEDS)) - CATHEDRALE_PIEDS;
  for (const pilier of arene.piliers) {
    repousserHorsEllipse(acteur, pilier.x, pilier.y - 8, CATHEDRALE_SOCLE.rayonX * echelle, CATHEDRALE_SOCLE.rayonY * echelle);
  }
  for (const chandelier of CATHEDRALE_CHANDELIERS) {
    const pied = versJeu(arene, chandelier.x, chandelier.y);
    repousserHorsEllipse(acteur, pied.x, pied.y, 14 * echelle, 6 * echelle);
  }
  const autelHaut = versJeu(arene, CATHEDRALE_AUTEL.gauche, CATHEDRALE_AUTEL.haut);
  const autelBas = versJeu(arene, CATHEDRALE_AUTEL.droite, CATHEDRALE_AUTEL.bas);
  repousserHorsRectangle(acteur, autelHaut.x, autelBas.x, autelHaut.y, autelBas.y);
}

function ordonnerPiliers(arene, acteurs) {
  // Un pilier passe devant un personnage qui se tient derrière lui, et devient translucide pour le laisser voir.
  for (const pilier of arene.piliers) {
    const hauteur = CATHEDRALE_HAUTEURS_PILIER[pilier.etat] * CATHEDRALE_ECHELLE;
    let cache = false;
    for (const acteur of acteurs) {
      const derriere = acteur.y + CATHEDRALE_PIEDS < pilier.y;
      const memeColonne = Math.abs(acteur.x - pilier.x) < 64 + acteur.displayWidth / 2;
      const sousLeHaut = acteur.y + acteur.displayHeight / 2 > pilier.y - hauteur;
      if (derriere && memeColonne && sousLeHaut) cache = true;
    }
    ajusterProfondeur(pilier.image, cache ? 2.9 : -0.5);
    pilier.image.setAlpha(cache ? 0.55 : 1);
  }
}

function creerPoussiere(arene, partout) {
  // Une poussière flotte dans un rayon de lune. Au départ, elles sont réparties sur toute leur course.
  const fenetre = CATHEDRALE_FENETRES[Math.floor(Math.random() * CATHEDRALE_FENETRES.length)];
  const avance = partout ? Math.random() : 0;
  return { fenetre, avance, ecart: Math.random() * 2 - 1, vitesse: 0.00004 + Math.random() * 0.00005, phase: Math.random() * 6 };
}

function pointRayon(arene, fenetre, avance, ecart) {
  // Donne un point dans le rayon d’une fenêtre : avance va de la fenêtre (0) au bout du rayon (1).
  // Le rayon descend en biais vers le bas et s’élargit en s’éloignant du mur.
  const depart = versJeu(arene, fenetre.x, fenetre.y);
  const longueur = fenetre.sens > 0 ? 660 : 420;
  const largeur = 34 + 90 * avance;
  return {
    x: depart.x + fenetre.sens * longueur * avance,
    y: depart.y + 150 * avance + ecart * largeur,
  };
}

function animerCathedrale(scene, arene, delta) {
  // Fait vaciller les cierges, respirer les rayons de lune et danser la poussière.
  arene.temps += delta;
  const temps = arene.temps;
  const lumiere = arene.lumiere;
  const flammes = arene.flammes;
  lumiere.clear();
  flammes.clear();
  for (let i = 0; i < CATHEDRALE_FENETRES.length; i++) {
    const fenetre = CATHEDRALE_FENETRES[i];
    // Des nuages passent devant la lune : chaque rayon pâlit puis revient à son propre rythme.
    const nuage = 0.75 + 0.25 * Math.sin(temps / 1900 + i * 1.7);
    const force = (fenetre.sens > 0 ? 0.075 : 0.045) * nuage * arene.lune;
    const coins = [pointRayon(arene, fenetre, 0, -1), pointRayon(arene, fenetre, 1, -1),
      pointRayon(arene, fenetre, 1, 1), pointRayon(arene, fenetre, 0, 1)];
    lumiere.fillStyle(0x8ea6ff, force);
    lumiere.fillPoints(coins, true);
    const coeur = [pointRayon(arene, fenetre, 0, -0.45), pointRayon(arene, fenetre, 0.85, -0.4),
      pointRayon(arene, fenetre, 0.85, 0.4), pointRayon(arene, fenetre, 0, 0.45)];
    lumiere.fillStyle(0xc4d2ff, force * 0.8);
    lumiere.fillPoints(coeur, true);
  }
  // La rosace colore les marches du chœur.
  const rosace = versJeu(arene, 480, 180);
  const couleurs = [0x8a4bd6, 0x3f6fd8, 0xc23a4a];
  for (let i = 0; i < couleurs.length; i++) {
    const angle = temps / 4000 + i * 2.1;
    lumiere.fillStyle(couleurs[i], 0.07 * arene.lune);
    lumiere.fillEllipse(rosace.x + Math.cos(angle) * 40, rosace.y + Math.sin(angle) * 14, 210, 80);
  }
  for (let i = 0; i < CATHEDRALE_FLAMMES.length; i++) {
    const cierge = arene.cierges[i];
    if (cierge.force <= 0.02) continue;
    const meche = versJeu(arene, CATHEDRALE_FLAMMES[i].x, CATHEDRALE_FLAMMES[i].y);
    const vacille = Math.sin(temps / 90 + i * 2.3) + Math.sin(temps / 37 + i);
    const hauteur = Math.max(2, Math.round((7 + vacille) * cierge.force));
    flammes.fillStyle(cierge.chaos ? 0x9a4dff : 0xe8953a, 1);
    flammes.fillRect(meche.x - 2, meche.y - hauteur, 4, hauteur);
    flammes.fillStyle(cierge.chaos ? 0xf1d8ff : 0xfff3c4, 1);
    flammes.fillRect(meche.x - 1, meche.y - hauteur + 2, 2, Math.max(1, hauteur - 3));
    // Trois cercles de plus en plus grands et pâles donnent un halo sans bord net.
    for (const rayon of [10, 20, 32]) {
      lumiere.fillStyle(cierge.chaos ? 0xb46cff : 0xffb44a, (0.035 + 0.008 * vacille) * cierge.force);
      lumiere.fillCircle(meche.x, meche.y - 4, rayon + 2 * vacille);
    }
  }
  for (let i = 0; i < arene.poussieres.length; i++) {
    const grain = arene.poussieres[i];
    grain.avance += grain.vitesse * delta;
    if (grain.avance > 1) arene.poussieres[i] = creerPoussiere(arene, false);
    const position = pointRayon(arene, grain.fenetre, grain.avance, grain.ecart);
    const scintille = 0.35 + 0.3 * Math.sin(temps / 300 + grain.phase);
    lumiere.fillStyle(0xdfe6ff, scintille * Math.sin(Math.PI * grain.avance) * arene.lune);
    lumiere.fillRect(Math.round(position.x + 6 * Math.sin(temps / 800 + grain.phase)), Math.round(position.y), 2, 2);
  }
}
