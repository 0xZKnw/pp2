// La batte et ses évolutions frappent en trois temps : la lame part en arrière, balaie 180 degrés, puis retombe.
// Les temps sont des fractions de la durée du coup, de 0 à 1.
const gesteBatte = { arme: .34, fin: .6, recul: .35 };
const gesteFinalBatte = { arme: .44, fin: .61, recul: .75 };
const dureeFinaleBatte = 1.25 * dureeCoup;
const forceFinaleBatte = 1.5; // Le troisième coup inflige 50 % de dégâts en plus.
const dureeFracas = 420; // En millisecondes, pour l’onde de choc du troisième coup.

function tempsBatte(scene) {
  // Le troisième coup s’arme plus longtemps et part plus vite.
  return scene.coupCombo === 2 ? gesteFinalBatte : gesteBatte;
}

function angleBatte(scene, temps) {
  // Donne l’angle autour de la cible. Le coup suivant repart de la position finale, sans saut.
  const geste = tempsBatte(scene);
  const u = temps / dureeCoupActuel(scene);
  const bord = scene.lameEquipee.arc ?? amplitude;
  // Un coup de poing presque droit n’a pas besoin d’un grand élan sur le côté.
  const recul = geste.recul * Math.min(1, bord);
  const suite = .35 * Math.min(1, bord);
  if (u < geste.arme) {
    // L’arme part en arrière puis reste un instant suspendue.
    return -bord - recul * Math.sin(Math.PI / 2 * Math.min(1, u / geste.arme * 1.4));
  }
  if (u < geste.fin) {
    const t = (u - geste.arme) / (geste.fin - geste.arme);
    const avance = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
    return -bord - recul + (2 * bord + recul + suite) * avance;
  }
  const retour = (u - geste.fin) / (1 - geste.fin);
  return bord + suite * (1 - retour * retour * (3 - 2 * retour));
}

function viserBatte(scene, direction, delta) {
  // Tourne vers la cible pendant la préparation, puis garde le même axe pour finir le demi-cercle.
  if (scene.tempsCoup >= tempsBatte(scene).arme * dureeCoupActuel(scene)) return;
  scene.visee = Phaser.Math.Angle.RotateTo(scene.visee, direction, .02 * delta);
}

function elanBatte(scene, temps) {
  // Le corps recule pendant la préparation puis se jette dans le coup. La valeur est en pixels du dessin.
  const geste = tempsBatte(scene);
  const u = temps / dureeCoupActuel(scene);
  const final = scene.coupCombo === 2;
  if (u < geste.arme) return (final ? -4 : -2) * Math.sin(Math.PI * u / geste.arme);
  return (final ? 10 : 6) * Math.sin(Math.PI * ((u - geste.arme) / (1 - geste.arme)) ** .6);
}

function allongePoings(scene, temps) {
  // Le gant recule, jaillit jusqu’au bout de la portée, puis revient dans la main.
  if (scene.competences?.Excalibur) return 1;
  const geste = tempsBatte(scene);
  const u = temps / dureeCoupActuel(scene);
  if (u < geste.arme) return -.12 * Math.sin(Math.PI * u / geste.arme);
  if (u < geste.fin) return Math.sin(Math.PI / 2 * (u - geste.arme) / (geste.fin - geste.arme));
  return (1 - (u - geste.fin) / (1 - geste.fin)) ** 2;
}

function lancerPoing(scene, posture) {
  // Détache le gant du bras mécanique et laisse une traînée jusqu’à la main.
  const epee = scene.epee;
  const allonge = allongePoings(scene, scene.tempsCoup);
  const taille = 1.7 + (coupFinalBatte(scene) ? 1.7 : .8) * Math.max(0, allonge);
  const distance = 8 + allonge * (longueurLame(scene) - 18);
  const dx = Math.cos(posture.angleLame);
  const dy = Math.sin(posture.angleLame);
  epee.setVisible(true).setScale(taille).setPosition(epee.x + distance * dx, epee.y + distance * dy);
  scene.lameJumelle?.setScale(taille);
  if (allonge < .1) return;
  for (const cote of [-1, 1]) {
    pointe(scene.trace, epee.x - cote * dy * 9, epee.y + cote * dx * 9, posture.angleLame + Math.PI,
      distance, 4.5 * taille, couleursCoups.poings[1], .75 * allonge);
  }
}

function frapperOnde(scene, avant, apres) {
  // Les grandes masses frappent aussi le sol. Le cercle montre leur vraie portée.
  const onde = scene.lameEquipee.onde;
  const geste = tempsBatte(scene);
  const milieu = (geste.arme + geste.fin) / 2 * dureeCoupActuel(scene);
  if (!onde || avant >= milieu || apres < milieu) return;
  animerCercle(scene, scene.joueur.x, scene.joueur.y, 20, onde, scene.lameEquipee.id === "mjolnir" ? 0x72efff : 0xffcb43);
}

function fracasserBatte(scene) {
  // Marque le choc du troisième coup une seule fois, même si toute une foule décolle.
  if (scene.coupFracas === scene.coupLame) return;
  scene.coupFracas = scene.coupLame;
  scene.fracas = { x: scene.joueur.x, y: scene.joueur.y, angle: scene.visee, age: 0, rage: scene.rage, sang: comboHaches(scene) };
  noteBoss(scene, 150, .3, .34, 0, "sine", 38);
  noteBoss(scene, 620, .07, .09, 0, "square", 170);
  if (scene.decors?.mouvementReduit.matches) return;
  scene.arretImpact = 85;
  const camera = scene.cameras?.main;
  camera?.shake?.(170, 10 / Math.max(camera.width, camera.height), true);
}

function ajouterPoussiere(scene, x, y, angle, force) {
  // Garde au plus cent grains. Les plus anciens laissent leur place.
  if (scene.poussieres.length >= 100) scene.poussieres.shift();
  scene.poussieres.push({
    x, y, vx: Math.cos(angle) * force, vy: Math.sin(angle) * force, age: 0,
    duree: 260 + 240 * Math.random(), taille: 4 + 2 * Math.floor(3 * Math.random()), claire: Math.random() < .5,
  });
}

function animerBatte(scene, delta) {
  // Dessine ce qui entoure le geste : reflet de la préparation, poussière et onde de choc.
  const reduit = scene.decors?.mouvementReduit.matches;
  if (batteEnMain(scene) && !comboHaches(scene) && !scene.garde && !scene.competences?.Excalibur && !reduit) {
    const geste = tempsBatte(scene);
    const u = scene.tempsCoup / dureeCoupActuel(scene);
    if (coupFinalBatte(scene) && u > .06 && u < geste.arme) dessinerCharge(scene, (u - .06) / (geste.arme - .06));
    if (u >= geste.arme && u < geste.fin) {
      // Le bout de l’arme racle le sol et pousse la poussière dans le sens du coup.
      const angle = scene.visee + scene.sensCoup * angleBatte(scene, scene.tempsCoup);
      const rayon = (.6 + .5 * Math.random()) * longueurLame(scene);
      ajouterPoussiere(scene, scene.joueur.x + rayon * Math.cos(angle), scene.joueur.y + 26 + rayon * Math.sin(angle),
        angle + scene.sensCoup * 1.1, coupFinalBatte(scene) ? 190 : 110);
    }
  }
  const g = scene.trace;
  for (let i = scene.poussieres.length - 1; i >= 0; i--) {
    const grain = scene.poussieres[i];
    grain.age += delta;
    const reste = 1 - grain.age / grain.duree;
    if (reste <= 0) {
      scene.poussieres.splice(i, 1);
      continue;
    }
    grain.x += grain.vx * reste * delta / 1000;
    grain.y += (grain.vy * reste - 18) * delta / 1000;
    const taille = Math.ceil(grain.taille * (.5 + .5 * reste) / 2) * 2;
    g.fillStyle(grain.claire ? 0xf6e3b4 : 0xc9a06c, .85 * reste);
    g.fillRect(2 * Math.round(grain.x / 2), 2 * Math.round(grain.y / 2), taille, taille);
  }
  if (!scene.fracas) return;
  scene.fracas.age += delta;
  if (scene.fracas.age >= dureeFracas) scene.fracas = null;
  else dessinerFracas(scene, scene.fracas, reduit);
}

function dessinerCharge(scene, t) {
  // Des éclats rejoignent le bout de l’arme, puis un reflet annonce le grand coup.
  const { epee, etincelles } = scene;
  const longueur = scene.lameEquipee.id === "poings" ? 14 : longueurLame(scene) * .86;
  const x = epee.x + longueur * Math.cos(epee.rotation);
  const y = epee.y + longueur * Math.sin(epee.rotation);
  const couleur = scene.rage ? 0xff9a3c : 0xffd973;
  for (let i = 0; i < 6; i++) {
    const phase = (t * 2.2 + i / 6) % 1;
    const angle = i * Math.PI / 3 + t * 2;
    const distance = 46 * (1 - phase);
    pointe(etincelles, x + distance * Math.cos(angle), y + distance * Math.sin(angle), angle, 15 * phase, 2.5, couleur, phase);
  }
  if (t > .55) etoileArme(etincelles, x, y, t * 1.5, 34 * Math.sin(Math.PI * (t - .55) / .45), couleur, 1);
}

function dessinerFracas(scene, fracas, reduit) {
  // L’onde part du joueur sur 180 degrés. Elle est faite de blocs pour rester dans le style du jeu.
  const t = fracas.age / dureeFracas;
  let couleurs = fracas.rage ? [0xfff2c8, 0xff9a3c, 0xee352a] : [0xfffbe5, 0xffd973, 0xef8f2c];
  // Le croisement de la Double hache projette une onde de sang.
  if (fracas.sang) couleurs = [0xff8a7a, 0xd01f33, 0x6e0a18];
  const g = scene.trace;
  const ouverture = 1 - (1 - t) ** 3;
  for (let anneau = 0; anneau < (reduit ? 1 : 3); anneau++) {
    const rayon = 70 + (150 - 34 * anneau) * ouverture;
    const taille = 2 * Math.ceil((11 - 3 * anneau) * (1 - t) / 2);
    if (taille <= 0) continue;
    g.fillStyle(couleurs[anneau], (1 - t) * .95);
    const nombre = Math.floor(rayon * Math.PI / 13);
    for (let i = 0; i <= nombre; i++) {
      // Des trous réguliers s’ouvrent pendant que l’onde s’éloigne.
      if (t > .35 && (i * 7 + anneau * 3) % 5 < 5 * (t - .35)) continue;
      const angle = fracas.angle - Math.PI / 2 + Math.PI * i / nombre;
      const bord = 1 - .35 * Math.abs(2 * i / nombre - 1) ** 3;
      const x = fracas.x + rayon * bord * Math.cos(angle);
      const y = fracas.y + rayon * bord * Math.sin(angle);
      g.fillRect(2 * Math.round((x - taille / 2) / 2), 2 * Math.round((y - taille / 2) / 2), taille, taille);
    }
  }
  if (reduit) return;
  // Sept traits prolongent le choc vers l’avant.
  for (let i = 0; i < 7; i++) {
    const angle = fracas.angle + (i - 3) * .42;
    const depart = 84 + (90 + i % 2 * 26) * ouverture;
    pointe(g, fracas.x + depart * Math.cos(angle), fracas.y + depart * Math.sin(angle), angle,
      (i % 2 ? 34 : 52) * (1 - t), 5 * (1 - t), couleurs[i % 2], 1 - t);
  }
}

function envolerVaincu(scene, sprite, angle) {
  // Même vaincu, l’ennemi décolle : son dessin s’envole pendant l’animation de mort.
  const reduit = scene.decors?.mouvementReduit.matches;
  scene.tweens.add({
    targets: sprite, x: sprite.x + 150 * Math.cos(angle), y: sprite.y + 150 * Math.sin(angle),
    angle: reduit ? 0 : 360 * (Math.cos(angle) < 0 ? -1 : 1), duration: 420, ease: "Cubic.easeOut",
  });
}
