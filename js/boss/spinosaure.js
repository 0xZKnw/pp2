// L’avance est la distance en pixels visée devant un joueur en mouvement.
const attaquesSpino = {
  morsure: { annonce: "spino-menace", son: "spino-morsure", jouer: morsureSpinosaure, avance: 165 },
  griffes: { annonce: "spino-arme", son: "spino-griffes", jouer: griffesSpinosaure, avance: 145 },
  plongee: { annonce: "spino-plongee", jouer: plongeeSpinosaure, avance: 205 },
  tourbillon: { annonce: "spino-tourbillon", son: "spino-morsure", jouer: tourbillonSpinosaure, avance: 0 },
  etau: { annonce: "spino-etau", son: "spino-epines", jouer: etauSpinosaure, avance: 0 },
};
// Distance entre le centre du joueur et une épine qui le pique.
const rayonEpineSpino = 22;
const cycleSpinoNormal = ["morsure", "griffes", "plongee"];
const cycleSpinoEnrage = ["tourbillon", "griffes", "etau", "plongee", "morsure"];

function demarrerSpinosaure(scene) {
  // La silhouette dépasse la zone solide pour laisser passer le joueur sous la queue.
  const taille = Phaser.Math.Clamp(scene.scale.height / 190, 2.4, 3.6);
  const x = scene.joueur.x + Phaser.Math.Clamp(scene.scale.width * 0.3, 175, 285);
  const y = scene.joueur.y + 12;
  const boss = scene.add.rectangle(x, y, 86 * taille, 68 * taille).setVisible(false);
  initialiserBoss(scene, boss, "Spinosaure des marais", vieBoss(scene, 4200));
  boss.messageVictoire = "SPINOSAURE VAINCU !";
  boss.avancer = avancerSpinosaure;
  preparerPoseSpinosaure(scene, boss);
  Object.assign(boss, {
    spinosaure: true,
    age: 0, base: 0, cycle: 0,
    hauteurSaut: 0,
    sprite: scene.add.image(x, y, "pose-spino").setScale(taille).setDepth(-0.5),
    dessin: scene.add.graphics().setDepth(-0.4),
    nuit: scene.add.rectangle(0, 0, 1, 1, 0x140b21).setOrigin(0).setScrollFactor(0).setDepth(-1.6).setAlpha(0),
    ombre: scene.add.graphics().setDepth(-1.5),
    effet: scene.add.image(x, y, "attaques-spinosaure").setDepth(-0.25).setVisible(false),
    eau: scene.add.image(x, y, "attaques-spinosaure").setOrigin(0.5, 0.61).setDepth(-1).setVisible(false),
    epines: scene.add.container(0, 0).setDepth(2).setVisible(false),
  });
  // Les mêmes épines servent à chaque remontée, y compris en deuxième phase.
  for (let i = 0; i < 16; i++) {
    boss.epines.add(scene.add.image(0, 0, "epine-spinosaure").setScale(2).setOrigin(0.68, 0.5));
  }
  boss.brume = scene.add.image(0, 0, "brume-spinosaure").setOrigin(0).setScrollFactor(0).setDepth(-2.5);
  boss.effets = [boss.effet, boss.eau, boss.epines];
  boss.fonds = [boss.nuit, boss.brume];
  boss.once("destroy", () => {
    // Rétablit la lumière normale dès que le boss quitte la scène.
    for (const effet of [...boss.fonds, ...boss.effets]) effet.destroy();
  });
  creerHudBoss(scene, boss);
}

function ecartSpino(depart, cible) {
  // Les deux écarts donnent la direction et la distance à parcourir.
  const dx = cible.x - depart.x;
  const dy = cible.y - depart.y;
  return { dx, dy, distance: Math.hypot(dx, dy) };
}

function repousserSpino(scene, boss, delta) {
  // Le recul ralentit sur 260 ms et respecte les obstacles.
  const recul = boss.poussee;
  if (!recul || recul.reste <= 0) return;
  const avant = recul.reste;
  recul.reste = Math.max(0, avant - delta);
  const pas = 135 * (avant ** 2 - recul.reste ** 2) / 260 ** 2;
  deplacerCarre(scene.joueur, recul.x * pas, recul.y * pas, scene.ennemis);
}

function goutteSpino(dessin, x, y, taille, couleur, intensite) {
  // Dessine un carré d’écume de la couleur et de l’opacité indiquées.
  dessin.fillStyle(couleur, intensite);
  dessin.fillRect(x, y, taille, taille);
}

function ecumeCriSpino(boss, rayon) {
  // Des crêtes d’écume se brisent en embruns qui retombent derrière le front.
  const g = boss.dessin;
  const fin = Math.min(1, (500 - rayon) / 70);
  for (let i = 0; i < 144; i++) {
    const angle = i * Math.PI / 72;
    const vague = Math.sin(angle * 9 + rayon / 75) + 0.6 * Math.cos(angle * 17);
    const r = rayon + vague * 8;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const x = boss.x + r * dx;
    const y = boss.y + r * dy;
    const force = fin * (0.68 + 0.2 * vague);
    goutteSpino(g, x - dx * 14 - 10, y - dy * 14 - 10, 20, 0x287a99, force * 0.55);
    if (vague < -0.8) continue;
    goutteSpino(g, x - 7, y - 7, 14, 0x8fe6ed, force);
    const jet = (rayon / 115 + i * 0.37) % 1;
    goutteSpino(g, x + dx * 26 * jet, y + dy * 26 * jet - 88 * jet * (1 - jet), 7, 0xf0fbff, force * (1 - jet));
  }
}

function rugirSpinosaure(scene, boss, delta) {
  // L’onde frappe une seule fois. Un dash au passage du front évite le recul.
  const age = boss.age;
  const { dx, dy, distance } = ecartSpino(boss, scene.joueur);
  const rayon = (age - 480) * 0.6;
  if (rayon < 0) return eauSpinosaure(boss, boss.x, boss.y + 90, 240 + age * 0.6);
  if (age - delta < 480) scene.cameras.main.shake(420, 0.012);
  if (rayon < 500) ecumeCriSpino(boss, rayon);
  const dansOnde = distance > 0 && distance <= rayon && distance <= 430;
  if (!boss.ondePassee && dansOnde && rayon - delta * 0.6 < 430) {
    boss.ondePassee = true;
    if (scene.dashRestant <= 0) boss.poussee = { x: dx / distance, y: dy / distance, reste: 260 };
  }
  repousserSpino(scene, boss, delta);
  if (age >= 2450) changerEtatSpino(boss, "marche");
}

function impactSpinosaure(scene, attaque) {
  // Un même coup ne déclenche le son et la secousse qu’une fois.
  if (attaque?.impact) return false;
  if (attaque) attaque.impact = true;
  scene.cameras.main.shake(150, 0.008);
  const son = attaque && attaquesSpino[attaque.type].son;
  if (son) scene.sonCombat?.(son, attaque.numero % 2 ? 1.12 : 1);
  noteBoss(scene, 108, 0.4, 0.20, 0, "triangle", 28);
  return true;
}

function eauSpinosaure(boss, x, y, largeur, sortie) {
  // Les remous bouclent sous la crête et la gerbe ne joue qu’une fois à la sortie.
  const pose = sortie === undefined ? 36 + Math.floor(boss.age / 55) % 12 : 24 + Math.floor(sortie / 50);
  if (sortie >= 600) return;
  boss.eau.setVisible(true).setFrame(pose).setPosition(x, y).setScale(largeur / 192);
  boss.eau.setAlpha(sortie === undefined ? 1 : Math.min(1, (600 - sortie) / 180));
}

function changerEtatSpino(boss, etat) {
  // Chaque animation mesure le temps depuis le début de son état.
  boss.etat = etat;
  boss.age = 0;
}

function viserSpinosaure(scene, boss, type, numero = 0) {
  // Anticipe la course du joueur puis verrouille la cible pour qu’il puisse esquiver.
  const joueur = scene.joueur;
  const avance = attaquesSpino[type].avance;
  const direction = Math.hypot(joueur.marcheX, joueur.marcheY) || 1;
  const x = joueur.x + avance * (joueur.marcheX || 0) / direction;
  const y = joueur.y + avance * (joueur.marcheY || 0) / direction;
  const angle = Math.atan2(y - boss.y, x - boss.x);
  boss.attaque = {
    type, numero, x, y, angle, departX: boss.x, departY: boss.y,
    dx: Math.cos(angle), dy: Math.sin(angle), distance: Math.hypot(x - boss.x, y - boss.y),
  };
  changerEtatSpino(boss, "attaque");
  scene.sonCombat?.(attaquesSpino[type].annonce, numero % 2 ? 1.12 : 1);
}

function effetCoupSpino(boss, image, taille, hauteur = taille, angle = 0) {
  // Les images 0 à 11 montrent les mâchoires, les 12 suivantes les griffes.
  boss.effet.setVisible(true).setFrame(image).setPosition(boss.attaque.x, boss.attaque.y);
  boss.effet.setScale(taille, hauteur).setRotation(angle).setAlpha(1);
}

function morsureSpinosaure(scene, boss, temps) {
  // La mâchoire se referme à la fin de la course, au bout du couloir rouge.
  const attaque = boss.attaque;
  const { dx, dy, distance, departX, departY } = attaque;
  const attente = boss.phase2 ? 640 : 700;
  const duree = 180 + distance * 0.24;
  attaque.demiLargeur = 82;
  attaque.contact = attente + duree;
  attaque.duree = attaque.contact + 280;
  const p = Phaser.Math.Clamp((boss.age - attente) / duree, 0, 1);
  const course = Math.max(0, distance - 176) * p * p;
  boss.x = departX + dx * course;
  boss.y = departY + dy * course;
  const preparation = Math.min(1, boss.age / attente);
  const recul = 32 * preparation * (1 - p);
  const ageImpact = boss.age - attaque.contact;
  boss.sprite.setPosition(boss.x - dx * recul, boss.y - dy * recul);
  if (ageImpact < 0) dessinerCouloir(boss.dessin, departX, departY, attaque.angle, distance + 90, attaque.demiLargeur, preparation);
  else effetCoupSpino(boss, Math.min(11, Math.floor(ageImpact / 24)), 1.7);
  if (p === 1) impactSpinosaure(scene, attaque);
  if (p === 0 || ageImpact >= 100) return false;
  if (!joueurDansRuee(scene.joueur, attaque, 0, (distance + 90) * p * p)) return false;
  return blesserParForeuse(scene, attaque, 34, boss.x, boss.y, temps);
}

function griffesSpinosaure(scene, boss, temps) {
  // Les griffes croisent la trajectoire prévue, en changeant d’angle à chaque frappe.
  const attaque = boss.attaque;
  const angle = attaque.angle + (attaque.numero % 2 ? -0.75 : 0.75);
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const attente = boss.phase2 ? 640 : 700;
  attaque.duree = attente + 300;
  const apres = boss.age - attente;
  attaque.contact = attente + 70;
  const elan = 64 * Math.sin(Math.PI * Phaser.Math.Clamp((apres + 100) / 400, 0, 1));
  boss.sprite.setPosition(boss.x + attaque.dx * elan, boss.y + attaque.dy * elan);
  if (apres < 0) {
    dessinerCouloir(boss.dessin, attaque.x - dx * 270, attaque.y - dy * 270, angle, 540, 64, boss.age / attente);
  } else if (apres < 300) {
    effetCoupSpino(boss, 12 + Math.floor(apres / 25), 2.94, 2.3, angle);
  }
  if (apres < 70 || !impactSpinosaure(scene, attaque)) return false;
  const x = scene.joueur.x - attaque.x;
  const y = scene.joueur.y - attaque.y;
  if (Math.abs(x * dx + y * dy) > 270 || Math.abs(x * dy - y * dx) > 64) return false;
  return blesserParForeuse(scene, attaque, 23, attaque.x, attaque.y, temps);
}

function sortirDeLeauSpino(scene, boss, temps) {
  // Le museau perce la surface, le cou se déplie puis les pattes quittent le sol.
  const taille = boss.sprite.scaleY;
  const sol = boss.y + 36 * taille;
  const sortie = Phaser.Math.Clamp(temps / 1050, 0, 1);
  const saut = Phaser.Math.Clamp((temps - 800) / 800, 0, 1);
  const hauteur = 4 * saut * (1 - saut) * Math.min(134, scene.scale.height * 0.18);
  const ligne = 116 * sortie;
  boss.retardCorps = 56 * (1 - Phaser.Math.Clamp((sortie - 0.53) / 0.47, 0, 1));
  boss.sprite.setPosition(boss.x, sol + (80 - ligne) * taille - hauteur).setCrop(0, 0, 224, ligne);
  boss.sprite.setVisible(sortie > 0);
  if (sortie === 1) boss.sprite.setCrop();
  boss.percee = Math.min(1, (1 - sortie) * 1050 / 380);
  return hauteur;
}

function plongeeSpinosaure(scene, boss, temps, delta) {
  // La crête rejoint la cible sous l’eau. La remontée projette des épines en éventail.
  const { attaque, age } = boss;
  const nage = boss.phase2 ? 820 : 690;
  const atterrissage = nage + 800;
  attaque.contact = boss.phase2 ? nage + 200 : atterrissage;
  attaque.duree = atterrissage + 890;
  const rayon = boss.phase2 ? 34 * boss.sprite.scaleY : 125;
  animerPlongeeSpino(scene, boss, nage, rayon);
  // La gerbe précède l’atterrissage et accompagne les crocs en deuxième phase.
  const sortie = nage + (boss.phase2 ? 200 : 380);
  if (age >= sortie && age - delta < sortie) scene.sonCombat?.("spino-percee");
  if (age < attaque.contact) return false;

  let touche = false;
  const { dx, dy, distance } = ecartSpino(attaque, scene.joueur);
  if (impactSpinosaure(scene, attaque) && distance <= rayon) {
    touche = blesserParForeuse(scene, attaque, 32, attaque.x, attaque.y, temps);
    if (boss.phase2 && touche && !scene.invincible && !scene.invincibleTerminal) {
      const angle = distance < 1 ? attaque.angle : Math.atan2(dy, dx);
      boss.poussee = { x: Math.cos(angle), y: Math.sin(angle), reste: 260 };
    }
  }
  repousserSpino(scene, boss, delta);
  if (age < atterrissage) return touche;
  if (age - delta < atterrissage) {
    scene.sonCombat?.("spino-retombe");
    scene.sonCombat?.("spino-epines");
  }
  const distanceEpines = rayon + (age - atterrissage) * 0.39;
  return projeterEpinesSpino(scene, boss, temps, distanceEpines) || touche;
}

function animerPlongeeSpino(scene, boss, nage, rayon) {
  // Place la tête sous la cible, puis affiche les remous de la phase en cours.
  const { attaque, age } = boss;
  const remontee = (age - nage) * 2;
  const p = Math.min(1, age / nage);
  const taille = boss.sprite.scaleY;
  const sens = attaque.x < attaque.departX ? -1 : 1;
  const trajet = p * p * (3 - 2 * p);
  // À la percée, le centre des crocs est à 52 pixels du bassin et 14 pixels plus haut.
  const portee = boss.phase2 ? 52 * taille : 175;
  const decalage = boss.phase2 ? 14 * taille : 0;
  boss.x = attaque.departX + (attaque.x - sens * portee - attaque.departX) * trajet;
  boss.y = attaque.departY + (attaque.y + decalage - attaque.departY) * trajet;
  boss.sousTerre = age > 210 && remontee < 1050;
  const sol = boss.y + 36 * taille;
  if (age < nage) {
    const ligne = Math.max(0, 116 - age * 0.32);
    boss.sprite.setPosition(boss.x, sol + (80 - ligne) * taille).setCrop(0, 0, 224, ligne);
  } else {
    // De profil, les crocs émergent au centre de la cible.
    if (boss.phase2 && remontee < 1050) boss.cap = boss.regard = sens < 0 ? Math.PI : 0;
    sortirDeLeauSpino(scene, boss, remontee);
  }
  const apres = age - attaque.contact;
  if (apres >= 0) {
    eauSpinosaure(boss, attaque.x, attaque.y, rayon * (boss.phase2 ? 4 : 2.6), apres);
  } else if (boss.phase2) {
    // Une seule cible au niveau de la gueule.
    const { dessin } = boss;
    dessin.fillStyle(0xff8a3c, 0.12 + 0.25 * age / attaque.contact);
    dessin.fillCircle(attaque.x, attaque.y, rayon);
    dessin.lineStyle(3, 0xffc568, 0.95);
    dessin.strokeCircle(attaque.x, attaque.y, rayon);
    eauSpinosaure(boss, attaque.x, attaque.y, rayon * 4);
  } else {
    dessinerCercleDanger(boss.dessin, attaque.x, attaque.y, rayon, age / attaque.contact, false);
    eauSpinosaure(boss, boss.x, sol, remontee < 0 ? 365 : 640, remontee < 760 ? undefined : remontee - 760);
  }
}

function projeterEpinesSpino(scene, boss, temps, distance) {
  // Les épines partent du point de sortie et s’écartent à vitesse constante.
  const attaque = boss.attaque;
  let touche = false;
  const nombre = boss.phase2 ? 12 : 10;
  boss.epines.setVisible(true);
  for (let i = nombre; i < 16; i++) boss.epines.list[i].setVisible(false);
  for (let i = 0; i < nombre; i++) {
    const angle = attaque.angle + i * 2 * Math.PI / nombre;
    const x = attaque.x + distance * Math.cos(angle);
    const y = attaque.y + distance * Math.sin(angle);
    boss.epines.list[i].setVisible(true).setPosition(x, y).setRotation(angle);
    if (Math.hypot(scene.joueur.x - x, scene.joueur.y - y) < rayonEpineSpino) {
      touche = blesserParForeuse(scene, attaque, 22, x, y, temps) || touche;
    }
  }
  return touche;
}

function tourbillonSpinosaure(scene, boss, temps, delta) {
  // Le courant attire le joueur vers un point fixe avant la remontée des mâchoires.
  const attaque = boss.attaque;
  attaque.contact = 1700;
  attaque.duree = attaque.contact + 580;
  const apres = boss.age - attaque.contact;
  const { dx, dy, distance } = ecartSpino(scene.joueur, attaque);
  const rayon = 165;
  if (apres < 0) {
    dessinerCercleDanger(boss.dessin, attaque.x, attaque.y, rayon, boss.age / attaque.contact, false);
    eauSpinosaure(boss, attaque.x, attaque.y, 430);
    for (let bras = 0; bras < 3; bras++) {
      for (let i = 0; i < 42; i++) {
        const p = (i + (boss.age / 25) % 1) / 42;
        const angle = bras * 2 * Math.PI / 3 + boss.age / 260 + p * 4;
        const r = 315 * (1 - p);
        const cote = 4 + Math.round(7 * p);
        goutteSpino(boss.dessin, attaque.x + r * Math.cos(angle), attaque.y + r * Math.sin(angle),
          cote, i % 4 ? 0xacf3ff : 0x48bfd6, 0.85 * Math.sin(p * Math.PI));
      }
    }
    if (distance > 0 && distance < 315 && scene.dashRestant <= 0) {
      const pas = Math.min(distance, delta * 0.09);
      deplacerCarre(scene.joueur, dx * pas / distance, dy * pas / distance, scene.ennemis);
    }
    return false;
  }
  eauSpinosaure(boss, attaque.x, attaque.y, 720, apres);
  if (apres < 300) effetCoupSpino(boss, Math.floor(apres / 25), 2.4);
  if (!impactSpinosaure(scene, attaque)) return false;
  return distance <= rayon && blesserParForeuse(scene, attaque, 46, attaque.x, attaque.y, temps);
}

function etauSpinosaure(scene, boss, temps) {
  // Deux mâchoires d’épines se croisent en laissant une ouverture large de deux rangs derrière la cible.
  const attaque = boss.attaque;
  attaque.contact = 950;
  attaque.duree = 2010;
  const { dx, dy } = attaque;
  const p = Math.max(0, (boss.age - attaque.contact) / 530);
  boss.epines.setVisible(true);
  if (p > 0) impactSpinosaure(scene, attaque);
  let index = 0;
  let touche = false;
  // Les rangs 1 et 2 restent libres pour l’esquive.
  for (const rang of [-4, -3, -2, -1, 0, 3, 4]) {
    const x = attaque.x + rang * 60 * dx;
    const y = attaque.y + rang * 60 * dy;
    if (p === 0) {
      dessinerCouloir(boss.dessin, x + dy * 300, y - dx * 300, attaque.angle + Math.PI / 2, 600, 27, boss.age / attaque.contact);
    }
    for (const sens of [-1, 1]) {
      const ecart = sens * 300 * (1 - p);
      const px = x - dy * ecart;
      const py = y + dx * ecart;
      boss.epines.list[index].setVisible(true).setPosition(px, py).setRotation(attaque.angle - sens * Math.PI / 2);
      index++;
      if (p > 0 && Math.hypot(scene.joueur.x - px, scene.joueur.y - py) <= rayonEpineSpino) {
        touche = blesserParForeuse(scene, attaque, 39, px, py, temps) || touche;
      }
    }
  }
  for (let i = index; i < 16; i++) boss.epines.list[i].setVisible(false);
  return touche;
}

function entreeSpinosaure(scene, boss, delta) {
  // La crête arrive de la gauche puis décrit une demi-boucle autour du joueur.
  const age = boss.age;
  const taille = boss.sprite.scaleY;
  boss.brume.setAlpha(Math.min(1, age / 600));
  if (age < 3000) {
    const p = age / 3000;
    const angle = Math.PI + Math.PI * p;
    const rayon = boss.x - scene.joueur.x;
    const horsChamp = scene.scale.width / 2 + 300 - rayon;
    const x = scene.joueur.x + rayon * Math.cos(angle) - horsChamp * (1 - p) ** 3;
    const y = boss.y + Math.min(140, scene.scale.height * 0.21) * Math.sin(angle)
      + 36 * taille * Math.max(0, (p - 0.76) / 0.24);
    boss.angleNage = Math.atan2(Math.cos(angle), -Math.sin(angle) + 2 * (1 - p));
    const sortie = Math.min(1, p * 5, (1 - p) * 7);
    const ligne = 28 + 22 * sortie;
    boss.sprite.setPosition(x, y + (80 - ligne) * taille).setCrop(0, 0, 224, ligne);
    eauSpinosaure(boss, x, y, 250 + 120 * sortie);
    // Le joueur suit la crête des yeux.
    boss.pointAction = { x, y };
    if (passeInstant(age, delta, 150)) scene.sonCombat?.("spino-sillage");
    if (passeInstant(age, delta, 1650)) scene.sonCombat?.("spino-sillage", 0.84);
    return;
  }
  boss.pointAction = null;
  const sol = boss.y + 36 * taille;
  const hauteur = sortirDeLeauSpino(scene, boss, age - 3450);
  boss.ombre.fillStyle(0x101010, 0.38).fillEllipse(boss.x, sol, 295 - hauteur, 53);
  if (age < 4210) eauSpinosaure(boss, boss.x, sol, 340);
  else if (age < 5050) eauSpinosaure(boss, boss.x, sol, 640, age - 4210);
  else eauSpinosaure(boss, boss.x, sol, 750, age - 5050);
  if (passeInstant(age, delta, 4210)) scene.sonCombat("spino-percee");
  if (passeInstant(age, delta, 5050)) {
    scene.sonCombat?.("spino-retombe", 0.84);
    impactSpinosaure(scene);
    scene.cameras.main.shake(310, 0.019, true);
  }
  if (passeInstant(age, delta, 5350)) scene.sonCombat("spinoCri");
  boss.hud.setVisible(true).setAlpha(Phaser.Math.Clamp((age - 5050) / 650, 0, 1));
  if (age < 6700) return;
  scene.ennemis.push(boss);
  changerEtatSpino(boss, "marche");
}

function metamorphoseSpinosaure(scene, boss, delta) {
  // Le corps se tasse dans la pénombre, les pics percent les écailles puis le cri libère l’onde.
  const age = boss.age;
  const tension = Math.min(1, age / 900, Math.max(0, (3600 - age) / 550));
  boss.sprite.x = boss.x + 3 * tension * Math.sin(age / 26);
  boss.nuit.setAlpha(0.66 * Math.min(1, age / 900));
  if (age >= 900) {
    boss.base = 66;
    boss.croissance = Math.min(1, (age - 900) / 2100);
    boss.hudNom.setColor("#ffd6d8");
  }
  for (const instant of [950, 1620, 2380]) {
    if (passeInstant(age, delta, instant)) scene.cameras.main.shake(175, 0.009);
  }
  // Les fragments partent de la queue puis des épaules et retombent autour du boss.
  for (let i = 0; i < 54; i++) {
    const p = (age - 900 - i * 36) / 580;
    if (p < 0 || p >= 1) continue;
    const x = boss.x + (i * 5 - 155) * Math.cos(boss.cap) + Math.cos(i * 2.4) * 185 * p;
    const y = boss.y - 60 - (100 + i % 5 * 24) * p * (1 - p) * 4 + 135 * p;
    boss.dessin.fillStyle(i % 3 ? 0xf6e3cb : 0xb72341, 1 - p);
    boss.dessin.fillTriangle(x - 5, y, x + 5, y + 3, x + 9 * Math.sin(i), y - 18);
  }
  if (age < 3600) return;
  boss.sprite.x = boss.x;
  changerEtatSpino(boss, "rugissement");
  scene.sonCombat("spinoRage");
}

function disparitionSpinosaure(scene, boss, delta) {
  // La carcasse sombre dans le marais avant l’apparition de la récompense.
  const progression = Math.min(1, boss.age / 1700);
  boss.brume.setAlpha(1 - progression);
  const eau = progression ** 3;
  const taille = boss.sprite.scaleY;
  boss.sprite.setPosition(boss.x, boss.y + 116 * taille * eau).setCrop(0, 0, 224, 116 * (1 - eau));
  boss.nuit.setAlpha(0.66 * (1 - eau));
  boss.hud.setAlpha(1 - eau);
  eauSpinosaure(boss, boss.x, boss.y + 36 * taille, 150 * taille);
  if (passeInstant(boss.age, delta, 450)) impactSpinosaure(scene);
  if (eau < 1) return;
  afficherBanniereVictoire(scene);
  terminerBoss(scene, boss);
}

function poursuivreSpino(scene, boss, delta) {
  // Avance jusqu’à portée de morsure puis choisit la prochaine attaque.
  const { dx, dy, distance } = ecartSpino(boss, scene.joueur);
  const vitesse = boss.phase2 ? 0.36 : 0.28;
  if (distance > 208) {
    boss.pas = Math.min(distance - 208, delta * vitesse);
    boss.x += dx * boss.pas / distance;
    boss.y += dy * boss.pas / distance;
  }
  boss.sprite.setPosition(boss.x, boss.y);
  if (boss.age < (boss.phase2 ? 340 : 570)) return;

  const cycle = boss.phase2 ? cycleSpinoEnrage : cycleSpinoNormal;
  let type = cycle[boss.cycle % cycle.length];
  if (!boss.phase2 && distance > 470 && type === "griffes") type = "plongee";
  if (type === "plongee" && boss.attaque?.type === "plongee") type = "morsure";
  boss.cycle++;
  viserSpinosaure(scene, boss, type);
}

function attaquerSpino(scene, boss, delta, temps) {
  // Seules les griffes enchaînent plusieurs frappes avant de reprendre la marche.
  const attaque = boss.attaque;
  const touche = attaquesSpino[attaque.type].jouer(scene, boss, temps, delta);
  if (boss.age < attaque.duree) return touche;

  const coups = boss.phase2 ? 3 : 2;
  if (attaque.type === "griffes" && attaque.numero + 1 < coups) viserSpinosaure(scene, boss, "griffes", attaque.numero + 1);
  else changerEtatSpino(boss, "marche");
  return touche;
}

function avancerSpinosaure(scene, boss, delta, temps) {
  // À chaque image, on avance le combat avant de dessiner la nouvelle pose.
  boss.age += delta;
  boss.pas = boss.retardCorps = boss.percee = 0;
  for (const effet of boss.effets) effet.setVisible(false);
  for (const fond of boss.fonds) fond.setDisplaySize(scene.scale.width, scene.scale.height);
  boss.frappeTemps -= delta;
  if (boss.frappeTemps <= 0) boss.sprite.clearTint();
  boss.pvAffiche = Math.max(boss.pv, boss.pvAffiche - delta);
  dessinerBarreBoss(boss);

  const enCombat = boss.etat !== "arrivee" && boss.etat !== "vaincu";
  if (enCombat && !boss.phase2 && boss.pv <= boss.pvMax / 2) {
    boss.phase2 = true;
    boss.cycle = 0;
    scene.arreterSonCombat?.("spino-plongee");
    scene.sonCombat("spinoMue");
    boss.attaque = null;
    boss.sprite.setVisible(true).setCrop().setPosition(boss.x, boss.y);
    boss.sousTerre = false;
    changerEtatSpino(boss, "enrage");
  }
  if (enCombat && !boss.sousTerre) boss.ombre.fillStyle(0x101010, 0.38).fillEllipse(boss.x, boss.y + 36 * boss.sprite.scaleY, 295, 53);

  let touche = false;
  if (boss.etat === "arrivee") entreeSpinosaure(scene, boss, delta);
  else if (boss.etat === "vaincu") disparitionSpinosaure(scene, boss, delta);
  else if (boss.etat === "enrage") metamorphoseSpinosaure(scene, boss, delta);
  else if (boss.etat === "rugissement") rugirSpinosaure(scene, boss, delta);
  else if (boss.etat === "marche") poursuivreSpino(scene, boss, delta);
  else if (boss.etat === "attaque") touche = attaquerSpino(scene, boss, delta, temps);
  if (boss.active && enCombat && boss.solide && !boss.sousTerre) {
    // La marche et les remontées peuvent placer le torse sur un joueur immobile.
    degagerJoueurForeuse(scene, boss, delta);
    if (scene.autre && !scene.autre.joueur.aTerre) degagerJoueurForeuse(scene.autre, boss, delta);
  }
  if (boss.active) {
    const appui = Math.floor(boss.foulee / Math.PI);
    animerCorpsSpino(scene, boss, delta);
    if (boss.pas > 0 && Math.floor(boss.foulee / Math.PI) !== appui) {
      scene.sonCombat?.("spino-pas", appui % 2 ? 0.9 : 1.06);
    }
  }
  return touche;
}
