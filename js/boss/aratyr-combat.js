// Première phase du combat contre Aratyr : un duel à l’épée dans une cathédrale dont il se sert comme d’une arme.
// Il enchaîne les attaques d’ARATYR_CYCLE, avec une courte garde entre deux. Chaque coup a trois temps :
// l’annonce montre le danger au sol, la frappe blesse, le retour laisse au joueur le temps de riposter.
// Quand sa vie tombe à zéro, il hurle et repousse le joueur, puis se déchaîne (aratyr-dechainement.js).
// Sa deuxième phase reprend ce duel sur le disque de l’abîme, avec les attaques d’aratyr-demon.js.
// Les distances sont mesurées sur les dalles, entre ses pieds et ceux du joueur, en pixels du jeu.
const ARATYR_DEGATS = { balaye: 16, abat: 20, faille: 14, pilier: 24, bloc: 14, assaut: 18 }; // Réglés pour un joueur de niveau 1.
const ARATYR_CYCLE = ["balaye", "abat", "pilier", "balaye", "voute", "abat", "brume", "pilier", "balaye", "voute", "abat", "brume"];
const ARATYR_ATTAQUES = {
  balaye: avancerBalayage, abat: avancerAbattage, pilier: avancerPilierTranche, voute: avancerVoute, brume: avancerAssautBrume,
};
const ARATYR_BALAYAGE = { rayon: 300, demiAngle: 1.2, approche: 230 };
// Le coup vertical plante la lame 208 pixels devant lui (image 4 de la ligne « abat » d’aratyr-coups.png).
// La faille part de là et court vers le joueur à 1,6 pixel par milliseconde.
const ARATYR_ABAT = { devant: 208, rayon: 95, longueur: 640, demiLargeur: 42, vitesse: 1.6, approche: 300 };
// Il se place à 150 pixels du pilier, côté mur. Le haut du pilier tombe en 750 millisecondes.
// Couché, il mesure 192 pixels de long et 86 d’épaisseur, et il a glissé de 10 pixels : sa zone de danger le couvre tout juste.
const ARATYR_PILIER = { ecart: 150, longueur: 210, demiLargeur: 48, chute: 750 };
const ARATYR_VOUTE = { blocs: 9, intervalle: 260, annonce: 1000, chute: 260, rayon: 70, gravats: 1500 };
const ARATYR_ASSAUT = { ecart: 230, regard: 650, surgit: 250, frappe: 120, disparait: 350 };
const ARATYR_RUPTURE = { cri: 700, recul: 520, fin: 3200 };
const ARATYR_VIOLET = 0xb46cff;
// Les animations des effets, dessinées par outils/aratyr-effets.py : planche, première et dernière image, durée totale,
// et la hauteur, dans la case, du point posé sur l’endroit visé.
const ARATYR_ANIMATIONS = [
  ["aratyr-poussiere", "aratyr-eclats", 8, 15, 640, 60 / 96],
  ["aratyr-eclat", "aratyr-eclats", 16, 22, 420, 56 / 96],
  ["aratyr-taillade", "aratyr-taillade", 0, 5, 300, 0.5],
];
const ARATYR_ECLATS = { gravats: 4, ombre: 32, oeil: 24 }; // Premières images des gravats, de l’ombre et de l’œil.
const ARATYR_DANGER = [0x7a2fe0, 0xd7b4ff]; // Remplissage, puis contour des zones dangereuses.

function creerAnimationsAratyr(scene) {
  // Prépare une seule fois les animations des effets du combat.
  for (const [nom, planche, debut, fin, duree] of ARATYR_ANIMATIONS) {
    if (!scene.anims.exists(nom)) {
      scene.anims.create({ key: nom, frames: scene.anims.generateFrameNumbers(planche, { start: debut, end: fin }), duration: duree });
    }
  }
}

function jouerEffetAratyr(scene, x, y, nom, profondeur) {
  // Joue un effet à cet endroit, puis le retire dès qu’il est fini.
  let reglage = ARATYR_ANIMATIONS[0];
  for (const animation of ARATYR_ANIMATIONS) {
    if (animation[0] === nom) reglage = animation;
  }
  const effet = scene.add.sprite(x, y, reglage[1], reglage[2]).setOrigin(0.5, reglage[5]).setScale(2).setDepth(profondeur);
  effet.once("animationcomplete", () => {
    // L’image n’a plus rien à montrer.
    effet.destroy();
  });
  effet.play(nom);
  return effet;
}

function montrerTaillade(scene, x, y, angle, remonte) {
  // Joue la traînée de lumière de la lame autour du point (x, y). Dans la planche, l’arc mesure 150 pixels de rayon
  // et la lame descend : une taillade qui remonte, ou qui part vers la gauche, est retournée.
  const taillade = jouerEffetAratyr(scene, x, y, "aratyr-taillade", 3.1);
  taillade.setOrigin(0, 0.5).setRotation(angle).setFlipY(remonte !== (Math.cos(angle) < 0));
}

function mesurerJoueur(scene, boss) {
  // Donne l’écart entre les pieds d’Aratyr et ceux du joueur.
  const dx = scene.joueur.x - boss.x;
  const dy = scene.joueur.y + CATHEDRALE_PIEDS - (boss.y + ARATYR_PIEDS);
  return { dx, dy, distance: Math.hypot(dx, dy) || 1 };
}

function piedsDansCercle(scene, x, y, rayon) {
  // Vrai si les pieds du joueur sont à moins de rayon pixels du point (x, y).
  return Math.hypot(scene.joueur.x - x, scene.joueur.y + CATHEDRALE_PIEDS - y) <= rayon;
}

function blesserParAratyr(scene, boss, degats, x, y, temps) {
  // Blesse le joueur s’il n’est pas protégé. Renvoie vrai quand le coup compte.
  const joueur = scene.joueur;
  if (boss.cinematique || temps < joueur.prochainDegat) return false;
  infligerDegatsJoueur(joueur, degatsBoss(scene, degats), x, y, temps, scene);
  // Un éclat du chaos jaillit là où le coup porte.
  jouerEffetAratyr(scene, joueur.x, joueur.y + CATHEDRALE_PIEDS - 10, "aratyr-eclat", 3.05);
  return true;
}

function blesserAratyr(scene, boss, degats) {
  // Retire les dégâts à sa vie. À zéro, il ne meurt pas : il hurle, et la suite de son combat commence.
  if (boss.etat !== "combat") return;
  boss.pv = Math.max(0, boss.pv - degats);
  if (scene.nombresDegats) afficherDegats(scene, boss, degats);
  encaisserCoupBoss(scene, boss, degats);
  semerGrains(boss, boss.x + (Math.random() - 0.5) * 60, boss.y + (Math.random() - 0.5) * 120, 3, { couleurs: ARATYR_ETINCELLES, force: 180, duree: 360, taille: 3 });
  if (boss.pv === 0 && boss.demon) commencerFureurAratyr(scene, boss);
  else if (boss.pv === 0) commencerRuptureAratyr(scene, boss);
}

function retenirAratyr(boss) {
  // Garde ses pieds dans la nef, loin des murs et sous l’autel : son corps est bien plus large que celui du joueur.
  // Sur le disque de l’abîme, il reste loin du bord.
  if (boss.abime) return retenirAratyrSurDisque(boss.abime, boss);
  const coin = versJeu(boss.arene, CATHEDRALE_BORDS.gauche + 30, CATHEDRALE_BORDS.haut + 60);
  const oppose = versJeu(boss.arene, CATHEDRALE_BORDS.droite - 30, CATHEDRALE_BORDS.bas - 10);
  boss.x = Math.max(coin.x, Math.min(oppose.x, boss.x));
  boss.y = Math.max(coin.y, Math.min(oppose.y, boss.y + ARATYR_PIEDS)) - ARATYR_PIEDS;
}

function avancerCombatAratyr(scene, boss, delta, temps) {
  // Alterne garde et attaques, fait vivre les pièges laissés dans la cathédrale, puis le retient dans la nef.
  const furie = boss.pv <= boss.pvMax / 2;
  if (boss.attaque) {
    boss.attaque.temps += delta;
    const attaques = boss.demon ? ARATYR_ATTAQUES_DEMON : ARATYR_ATTAQUES;
    attaques[boss.attaque.type](scene, boss, boss.attaque, delta, temps, furie);
  } else {
    garderAratyr(scene, boss, delta, furie);
  }
  avancerPiegesAratyr(scene, boss, delta, temps);
  retenirAratyr(boss);
  // Le joueur bute contre ses pieds, comme contre le socle d’un pilier. Il passe sous lui quand il vole.
  if (boss.presence > 0.5 && boss.hauteur === 0) repousserHorsEllipse(scene.joueur, boss.x, boss.y + ARATYR_PIEDS, 56, 22);
}

function garderAratyr(scene, boss, delta, furie) {
  // Entre deux attaques, il garde le joueur en face et marche vers lui s’il est loin.
  const { dx, dy, distance } = mesurerJoueur(scene, boss);
  boss.sens = dx < 0 ? -1 : 1;
  if (distance > 320) marcherVersJoueur(boss, dx, dy, distance, (furie ? 190 : 150) * delta / 1000);
  else poserAratyr(boss, "attente");
  boss.attente -= delta;
  if (boss.attente <= 0) lancerAttaqueAratyr(scene, boss);
}

function marcherVersJoueur(boss, dx, dy, distance, pas) {
  // Avance d’un pas vers les pieds du joueur, sans le dépasser.
  poserAratyr(boss, "avance");
  boss.x += dx / distance * Math.min(pas, distance);
  boss.y += dy / distance * Math.min(pas, distance);
}

function lancerAttaqueAratyr(scene, boss) {
  // Prend l’attaque suivante du cycle. Sans pilier debout près du joueur, le pilier tranché devient un coup vertical.
  const cycle = boss.demon ? ARATYR_CYCLE_DEMON : ARATYR_CYCLE;
  let type = cycle[boss.rang % cycle.length];
  boss.rang++;
  let pilier = null;
  if (type === "pilier") {
    pilier = choisirPilier(scene, boss);
    if (!pilier) type = "abat";
  }
  boss.attaque = { type, temps: 0, coup: 0, pilier };
}

function finirAttaqueAratyr(boss, furie, repos) {
  // Rend un court répit au joueur avant l’attaque suivante. Sous la moitié de sa vie, ce répit raccourcit.
  boss.attaque = null;
  boss.attente = furie ? repos * 0.6 : repos;
  poserAratyr(boss, "attente");
}

function imageDuCoup(temps, annonce, frappe, retour) {
  // Choisit l’image d’un coup : 0 à 3 pendant l’annonce, 4 et 5 pendant la frappe, 6 et 7 pendant le retour.
  if (temps < annonce) return Math.floor(4 * temps / annonce);
  if (temps < annonce + frappe) return temps < annonce + frappe / 2 ? 4 : 5;
  return 6 + Math.min(1, Math.floor(2 * (temps - annonce - frappe) / retour));
}

// ---------- Balayage ----------

function centreBalayage(boss) {
  // La lame tourne autour de ses hanches, un peu au-dessus de ses pieds.
  return { x: boss.x, y: boss.y + ARATYR_PIEDS - 20 };
}

function viserBalayage(scene, boss, attaque) {
  // Vise le joueur, mais garde la lame du côté où il regarde : il ne frappe ni dans son dos ni droit vers le haut.
  const centre = centreBalayage(boss);
  const dx = scene.joueur.x - centre.x;
  const dy = scene.joueur.y + CATHEDRALE_PIEDS - centre.y;
  boss.sens = dx < 0 ? -1 : 1;
  const angle = Math.max(-0.9, Math.min(0.9, Math.atan2(dy, Math.abs(dx))));
  attaque.angle = boss.sens > 0 ? angle : Math.PI - angle;
}

function avancerBalayage(scene, boss, attaque, delta, temps, furie) {
  // S’approche, puis balaie deux fois devant lui : un grand coup de haut en bas, longuement armé, puis un revers
  // qui remonte et part vite.
  if (attaque.coup === 0) {
    const { dx, dy, distance } = mesurerJoueur(scene, boss);
    boss.sens = dx < 0 ? -1 : 1;
    if (distance > ARATYR_BALAYAGE.approche && attaque.temps < 1800) {
      marcherVersJoueur(boss, dx, dy, distance, (furie ? 210 : 170) * delta / 1000);
      return;
    }
    attaque.coup = 1;
    attaque.temps = 0;
  }
  const rythme = furie ? 0.8 : 1;
  const annonce = (attaque.coup === 1 ? 720 : 420) * rythme;
  const frappe = 120;
  const retour = (attaque.coup === 1 ? 160 : 620) * rythme;
  if (attaque.angle === undefined) viserBalayage(scene, boss, attaque);
  poserAratyr(boss, attaque.coup === 1 ? "balaye" : "revers");
  boss.image = imageDuCoup(attaque.temps, annonce, frappe, retour);
  // Après le premier coup, il enchaîne le revers sans revenir en garde.
  if (attaque.coup === 1 && boss.image === 7) boss.image = 6;
  if (attaque.temps < annonce) {
    const centre = centreBalayage(boss);
    dessinerArcDanger(boss.dessin, centre.x, centre.y, attaque.angle, attaque.temps / annonce);
    // Le souffle de la lame culmine 140 millisecondes après le début du son.
    if (passeInstant(attaque.temps, delta, annonce - 140)) scene.sonCombat?.("aratyrTaille");
    return;
  }
  if (!attaque.porte) {
    attaque.porte = true;
    porterBalayage(scene, boss, attaque.angle, ARATYR_DEGATS.balaye, temps, attaque.coup === 2);
  }
  // Le corps suit la lame : il avance d’un grand pas pendant la frappe.
  if (attaque.temps < annonce + frappe) {
    boss.x += Math.cos(attaque.angle) * 330 * delta / 1000;
    boss.y += Math.sin(attaque.angle) * 200 * delta / 1000;
  }
  if (attaque.temps < annonce + frappe + retour) return;
  if (attaque.coup === 2) return finirAttaqueAratyr(boss, furie, 900);
  attaque.coup = 2;
  attaque.temps = 0;
  attaque.porte = false;
  attaque.angle = undefined;
}

function porterBalayage(scene, boss, angle, degats, temps, remonte) {
  // Laisse une traînée de lumière, puis blesse le joueur s’il est dans l’arc au moment exact de la frappe.
  const centre = centreBalayage(boss);
  montrerTaillade(scene, centre.x, centre.y, angle, remonte);
  scene.cameras.main.shake(140, 0.007);
  for (let i = -4; i <= 4; i++) {
    const direction = angle + i * 0.28;
    semerGrains(boss, centre.x + Math.cos(direction) * 280, centre.y + Math.sin(direction) * 280, 2,
      { couleurs: ARATYR_ETINCELLES, force: 200, duree: 380, taille: 4 });
  }
  const dx = scene.joueur.x - centre.x;
  const dy = scene.joueur.y + CATHEDRALE_PIEDS - centre.y;
  const distance = Math.hypot(dx, dy);
  const ecart = Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - angle));
  // Tout contre lui, le joueur est touché même un peu hors de l’arc.
  if (distance < ARATYR_BALAYAGE.rayon && (ecart < ARATYR_BALAYAGE.demiAngle || distance < 80)) {
    blesserParAratyr(scene, boss, degats, centre.x, centre.y, temps);
  }
}

// ---------- Coup vertical et faille ----------

function avancerAbattage(scene, boss, attaque, delta, temps, furie) {
  // Lève l’épée, l’abat devant lui et fend les dalles : une faille du chaos court vers le joueur.
  // L’épée reste ensuite plantée un long moment : c’est l’occasion de le frapper.
  if (attaque.coup === 0) {
    const { dx, dy, distance } = mesurerJoueur(scene, boss);
    boss.sens = dx < 0 ? -1 : 1;
    if (distance > ARATYR_ABAT.approche && attaque.temps < 1500) {
      marcherVersJoueur(boss, dx, dy, distance, (furie ? 210 : 170) * delta / 1000);
      return;
    }
    attaque.coup = 1;
    attaque.temps = 0;
  }
  const rythme = furie ? 0.8 : 1;
  const annonce = 950 * rythme;
  const frappe = 160;
  const retour = 1000 * rythme;
  poserAratyr(boss, "abat");
  if (attaque.temps < annonce) {
    // Il suit le joueur des yeux, puis fige sa visée juste avant de frapper.
    if (attaque.temps < annonce * 0.7) boss.sens = scene.joueur.x < boss.x ? -1 : 1;
    const impact = pointAbattage(boss);
    if (attaque.temps < annonce * 0.7) attaque.angle = Math.atan2(scene.joueur.y + CATHEDRALE_PIEDS - impact.y, scene.joueur.x - impact.x);
    const p = attaque.temps / annonce;
    boss.image = Math.min(3, Math.floor(5 * p));
    dessinerCercleAratyr(boss.dessin, impact.x, impact.y, ARATYR_ABAT.rayon, p);
    dessinerCouloirAratyr(boss.dessin, impact.x, impact.y, attaque.angle, ARATYR_ABAT.longueur, ARATYR_ABAT.demiLargeur, p);
    return;
  }
  if (!attaque.porte) {
    attaque.porte = true;
    fendreDallesAratyr(scene, boss, attaque.angle, temps);
  }
  // L’épée reste plantée (images 4 à 6), puis il l’arrache (image 7).
  const apres = attaque.temps - annonce;
  if (apres < frappe) boss.image = 4;
  else if (apres < frappe + retour - 220) boss.image = 5 + Math.floor(apres / 140) % 2;
  else boss.image = 7;
  if (attaque.temps < annonce + frappe + retour) return;
  finirAttaqueAratyr(boss, furie, 700);
}

function pointAbattage(boss) {
  // L’endroit où la lame entre dans les dalles, devant lui.
  return { x: boss.x + ARATYR_ABAT.devant * boss.sens, y: boss.y + ARATYR_PIEDS + 4 };
}

function fendreDallesAratyr(scene, boss, angle, temps) {
  // La lame fend les dalles : choc, éclats de pierre, puis une faille qui part vers le joueur.
  const impact = pointAbattage(boss);
  scene.sonCombat?.("aratyrFracas");
  scene.cameras.main.shake(280, 0.014);
  // La lame est partie de derrière sa tête : sa traînée passe au-dessus de lui et finit dans les dalles, à 300 pixels de son épaule.
  montrerTaillade(scene, boss.x + 28 * boss.sens, boss.y + ARATYR_PIEDS - 236, boss.sens > 0 ? -0.28 : Math.PI + 0.28, false);
  jouerEffetAratyr(scene, impact.x, impact.y, "aratyr-eclat", 3.05);
  jouerEffetAratyr(scene, impact.x, impact.y, "aratyr-poussiere", 1.6);
  semerGrains(boss, impact.x, impact.y, 26, { couleurs: ARATYR_POUSSIERE, force: 320, angle: -Math.PI / 2, ouverture: 2.4, gravite: 900, duree: 700, taille: 5 });
  semerGrains(boss, impact.x, impact.y, 16, { couleurs: ARATYR_ETINCELLES, force: 260, duree: 450, taille: 4 });
  const faille = creerFaille(impact.x, impact.y, angle);
  // Sur le disque de l’abîme, la faille s’arrête au bord.
  if (boss.abime) faille.points = garderSurDisque(boss.abime, faille.points);
  boss.failles.push(faille);
  if (piedsDansCercle(scene, impact.x, impact.y, ARATYR_ABAT.rayon)) blesserParAratyr(scene, boss, ARATYR_DEGATS.abat, impact.x, impact.y, temps);
}

function creerFaille(x, y, angle) {
  // Prépare le tracé en zigzag d’une faille : un point tous les 24 pixels, écarté au hasard de la ligne droite.
  const points = [];
  for (let avance = 0; avance <= ARATYR_ABAT.longueur; avance += 24) {
    const ecart = avance === 0 ? 0 : (Math.random() - 0.5) * 22;
    points.push({ x: x + Math.cos(angle) * avance - Math.sin(angle) * ecart, y: y + Math.sin(angle) * avance + Math.cos(angle) * ecart });
  }
  return { x, y, angle, points, age: 0, ouverts: 1, touche: false };
}

function avancerFailles(scene, boss, delta, temps) {
  // La faille s’ouvre jusqu’au bout de sa course, puis sa lueur s’éteint. Le chaos jaillit à chaque point qu’elle atteint.
  const fin = ARATYR_ABAT.longueur / ARATYR_ABAT.vitesse;
  for (let i = boss.failles.length - 1; i >= 0; i--) {
    const faille = boss.failles[i];
    faille.age += delta;
    const front = Math.min(ARATYR_ABAT.longueur, faille.age * ARATYR_ABAT.vitesse);
    const atteints = Math.min(faille.points.length, Math.floor(front / 24) + 1);
    while (faille.ouverts < atteints) {
      const point = faille.points[faille.ouverts];
      semerGrains(boss, point.x, point.y, 3, { couleurs: ARATYR_ETINCELLES, force: 220, angle: -Math.PI / 2, ouverture: 1, gravite: 500, duree: 500, taille: 4 });
      if (faille.ouverts % 4 === 0) ondeAnubis(boss, point.x, point.y, 70, 360, ARATYR_VIOLET, 0.42);
      faille.ouverts++;
    }
    const pieds = { x: scene.joueur.x, y: scene.joueur.y + CATHEDRALE_PIEDS };
    if (!faille.touche && faille.age < fin + 100 && joueurDansCouloir(pieds, faille.x, faille.y, faille.angle, front, ARATYR_ABAT.demiLargeur)) {
      faille.touche = blesserParAratyr(scene, boss, ARATYR_DEGATS.faille, pieds.x, pieds.y, temps);
    }
    const lueur = 1 - part(faille.age, fin, fin + 1200);
    if (lueur <= 0) {
      boss.failles.splice(i, 1);
      continue;
    }
    const traces = faille.points.slice(0, atteints);
    boss.ombre.lineStyle(14, 0x5a1fa8, 0.4 * lueur);
    boss.ombre.strokePoints(traces);
    boss.ombre.lineStyle(5, 0x0c0912, 1);
    boss.ombre.strokePoints(traces);
    boss.ombre.lineStyle(2, 0xe2b8ff, lueur);
    boss.ombre.strokePoints(traces);
  }
}

// ---------- Pilier tranché ----------

function choisirPilier(scene, boss) {
  // Cherche un pilier encore debout dont la chute couvrirait le joueur : même rangée de dalles, côté nef.
  const arene = boss.arene;
  const pieds = scene.joueur.y + CATHEDRALE_PIEDS;
  let choisi = null;
  let meilleur = Infinity;
  for (const pilier of arene.piliers) {
    if (pilier.etat !== 0) continue;
    // Un pilier tombe toujours vers le milieu de la nef.
    const sens = pilier.x < arene.x ? 1 : -1;
    const devant = (scene.joueur.x - pilier.x) * sens;
    const ecart = Math.abs(pieds - pilier.y);
    if (devant < 0 || devant > ARATYR_PILIER.longueur + 150 || ecart > 200) continue;
    if (ecart + devant * 0.3 < meilleur) {
      meilleur = ecart + devant * 0.3;
      choisi = pilier;
    }
  }
  return choisi;
}

function avancerPilierTranche(scene, boss, attaque, delta, temps, furie) {
  // File jusqu’à un pilier encore debout et le tranche : le pilier s’abat en travers de la nef.
  const pilier = attaque.pilier;
  const sens = pilier.x < boss.arene.x ? 1 : -1;
  if (attaque.coup === 0) {
    // Un pas du chaos : il glisse jusqu’au pilier, côté mur, en laissant des ombres derrière lui.
    if (!attaque.depart) attaque.depart = { x: boss.x, y: boss.y };
    const arrivee = { x: pilier.x - sens * ARATYR_PILIER.ecart, y: pilier.y + 6 - ARATYR_PIEDS };
    const p = adoucir(part(attaque.temps, 0, 420));
    boss.x = attaque.depart.x + (arrivee.x - attaque.depart.x) * p;
    boss.y = attaque.depart.y + (arrivee.y - attaque.depart.y) * p;
    boss.sens = arrivee.x < attaque.depart.x ? -1 : 1;
    poserAratyr(boss, "avance");
    if (Math.floor(attaque.temps / 60) !== attaque.ombres) {
      attaque.ombres = Math.floor(attaque.temps / 60);
      laisserFantome(scene, boss);
      semerGrains(boss, boss.x, boss.y + ARATYR_PIEDS, 3, { couleurs: ARATYR_BRUME, force: 60, duree: 700, taille: 10, etendue: 30 });
    }
    if (p < 1) return;
    attaque.coup = 1;
    attaque.temps = 0;
  }
  boss.sens = sens;
  const annonce = 820 * (furie ? 0.8 : 1);
  const frappe = 120;
  const retour = 700;
  poserAratyr(boss, "balaye");
  boss.image = imageDuCoup(attaque.temps, annonce, frappe, retour);
  if (attaque.temps < annonce) {
    dessinerZoneChute(boss.dessin, pilier, sens, attaque.temps / annonce);
    if (passeInstant(attaque.temps, delta, annonce - 140)) scene.sonCombat?.("aratyrTaille");
    return;
  }
  if (!attaque.porte) {
    attaque.porte = true;
    trancherPilier(scene, boss, pilier, sens);
  }
  if (attaque.temps < annonce + frappe + retour) return;
  finirAttaqueAratyr(boss, furie, 900);
}

function bandeChute(pilier, sens) {
  // La bande de dalles où le pilier couché retombe, du pied du pilier vers le milieu de la nef.
  const gauche = sens > 0 ? pilier.x : pilier.x - ARATYR_PILIER.longueur;
  return { gauche, droite: gauche + ARATYR_PILIER.longueur, milieu: pilier.y - 24 };
}

function dessinerZoneChute(dessin, pilier, sens, progression) {
  // Montre où le pilier va tomber. Une seconde bande avance depuis le pilier, dans le sens de sa chute.
  const bande = bandeChute(pilier, sens);
  const hauteur = 2 * ARATYR_PILIER.demiLargeur;
  const haut = bande.milieu - ARATYR_PILIER.demiLargeur;
  dessin.fillStyle(ARATYR_DANGER[0], 0.12 + 0.2 * progression);
  dessin.fillRect(bande.gauche, haut, ARATYR_PILIER.longueur, hauteur);
  const longueur = ARATYR_PILIER.longueur * progression;
  dessin.fillStyle(ARATYR_DANGER[0], 0.25);
  dessin.fillRect(sens > 0 ? bande.gauche : bande.droite - longueur, haut, longueur, hauteur);
  dessin.lineStyle(3, ARATYR_DANGER[1], 0.5 + 0.5 * progression);
  dessin.strokeRect(bande.gauche, haut, ARATYR_PILIER.longueur, hauteur);
}

function trancherPilier(scene, boss, pilier, sens) {
  // La lame fend le fût : il ne reste qu’une souche, et le haut du pilier bascule vers la nef.
  const souche = CATHEDRALE_HAUTEURS_PILIER[2];
  const coupe = { x: pilier.x, y: pilier.y - souche * CATHEDRALE_ECHELLE };
  scene.sonCombat?.("aratyrPilier");
  scene.cameras.main.shake(160, 0.006);
  semerGrains(boss, coupe.x, coupe.y, 24, { couleurs: ARATYR_ETINCELLES, force: 260, duree: 450, taille: 4 });
  semerGrains(boss, coupe.x, coupe.y, 18, { couleurs: ARATYR_POUSSIERE, force: 160, gravite: 700, duree: 800, taille: 5 });
  pilier.etat = 2;
  pilier.image.setFrame(2);
  dessinerOmbresPiliers(boss.arene);
  // Le haut du pilier reprend l’image du pilier debout, coupée juste au-dessus de la souche.
  // Il pivote autour de l’entaille : son origine est placée sur la ligne de coupe.
  const ligneCoupe = 128 - souche;
  const haut = scene.add.image(coupe.x, coupe.y, "cathedrale-pilier", 0).setCrop(0, 0, 64, ligneCoupe);
  haut.setOrigin(0.5, ligneCoupe / 140).setScale(CATHEDRALE_ECHELLE).setDepth(2.9);
  boss.chutes.push({ image: haut, pilier, sens, coupe, age: 0, tombe: false });
}

function avancerChutes(scene, boss, delta, temps) {
  // Le haut du pilier bascule de plus en plus vite, s’écrase sur les dalles, puis s’effrite.
  const duree = ARATYR_PILIER.chute;
  for (let i = boss.chutes.length - 1; i >= 0; i--) {
    const chute = boss.chutes[i];
    chute.age += delta;
    const p = Math.min(1, chute.age / duree);
    // En basculant, il glisse de la souche jusqu’au sol.
    const y = chute.coupe.y + (chute.pilier.y - 24 - chute.coupe.y) * p * p;
    chute.image.setRotation(chute.sens * Math.PI / 2 * p * p).setPosition(chute.coupe.x + chute.sens * 10 * p, y);
    if (p >= 1 && !chute.tombe) {
      chute.tombe = true;
      ajusterProfondeur(chute.image, -0.5);
      ecraserPilier(scene, boss, chute, temps);
    }
    if (chute.tombe) chute.image.setAlpha(1 - part(chute.age, duree + 500, duree + 1200));
    if (chute.age > duree + 1200) {
      chute.image.destroy();
      boss.chutes.splice(i, 1);
    }
  }
}

function ecraserPilier(scene, boss, chute, temps) {
  // Le pilier s’écrase de tout son long : la pierre éclate et la poussière roule sur les dalles.
  const bande = bandeChute(chute.pilier, chute.sens);
  scene.sonCombat?.("aratyrFracas");
  scene.cameras.main.shake(320, 0.016);
  for (let x = bande.gauche + 20; x <= bande.droite; x += 60) {
    jouerEffetAratyr(scene, x, bande.milieu + 24, "aratyr-poussiere", 1.6);
    semerGrains(boss, x, bande.milieu, 3, { couleurs: ARATYR_POUSSIERE, force: 240, angle: -Math.PI / 2, ouverture: 2.6, gravite: 800, duree: 800, taille: 4 });
  }
  const pieds = scene.joueur.y + CATHEDRALE_PIEDS;
  const dansBande = scene.joueur.x > bande.gauche - 20 && scene.joueur.x < bande.droite + 20 && Math.abs(pieds - bande.milieu) < ARATYR_PILIER.demiLargeur;
  if (dansBande) blesserParAratyr(scene, boss, ARATYR_DEGATS.pilier, scene.joueur.x, bande.milieu, temps);
}

// ---------- Voûte qui s’effondre ----------

function avancerVoute(scene, boss, attaque, delta, temps, furie) {
  // Il plante son épée : le chaos secoue la cathédrale et des blocs de la voûte tombent autour du joueur.
  const V = ARATYR_VOUTE;
  const nombre = furie ? 12 : V.blocs;
  poserAratyr(boss, attaque.temps < 400 ? "plante" : "ancre");
  if (passeInstant(attaque.temps, delta, 200)) {
    // L’épée entre dans les dalles à la deuxième image du geste, 76 pixels devant lui.
    const x = boss.x + 76 * boss.sens;
    scene.sonCombat?.("aratyrPas");
    scene.sonCombat?.("aratyrPilier");
    scene.cameras.main.shake(nombre * V.intervalle + V.annonce, 0.004);
    ondeAnubis(boss, x, boss.y + ARATYR_PIEDS + 4, 300, 800, ARATYR_VIOLET, 0.42);
  }
  // Un bloc sur deux vise l’endroit exact où se tient le joueur quand son ombre apparaît.
  for (let i = 0; i < nombre; i++) {
    if (passeInstant(attaque.temps, delta, 400 + i * V.intervalle)) lancerBloc(scene, boss, i % 2 === 0);
  }
  if (Math.random() < delta / 120) faireTomberPoussiere(scene, boss, 3);
  if (attaque.temps >= 400 + (nombre - 1) * V.intervalle + V.annonce + V.chute + 500) finirAttaqueAratyr(boss, furie, 700);
}

function lancerBloc(scene, boss, surJoueur) {
  // Choisit où tombera un bloc : sur le joueur, ou au hasard autour de lui. Le modèle de pierre est tiré au hasard.
  const joueur = scene.joueur;
  let x = joueur.x;
  let y = joueur.y + CATHEDRALE_PIEDS;
  if (surJoueur) {
    x += (Math.random() - 0.5) * 80;
    y += (Math.random() - 0.5) * 60;
  } else {
    const angle = Math.random() * 2 * Math.PI;
    const distance = 120 + Math.random() * 260;
    x += Math.cos(angle) * distance;
    y += Math.sin(angle) * distance * 0.7;
  }
  const coin = versJeu(boss.arene, CATHEDRALE_BORDS.gauche, CATHEDRALE_BORDS.haut);
  const oppose = versJeu(boss.arene, CATHEDRALE_BORDS.droite, CATHEDRALE_BORDS.bas);
  x = Math.max(coin.x, Math.min(oppose.x, x));
  y = Math.max(coin.y, Math.min(oppose.y, y));
  const modele = Math.floor(Math.random() * 4);
  // Dans sa case, la base du bloc est à 58 pixels du haut, et le milieu de son ombre à 60.
  const pierre = scene.add.image(x, y, "aratyr-eclats", modele).setOrigin(0.5, 58 / 96).setScale(2).setDepth(3.05).setVisible(false);
  const ombre = scene.add.image(x, y, "aratyr-eclats", ARATYR_ECLATS.ombre).setOrigin(0.5, 60 / 96).setScale(2).setDepth(-0.47);
  boss.blocs.push({ x, y, modele, pierre, ombre, gravats: null, age: 0 });
}

function avancerBlocs(scene, boss, delta, temps) {
  // Chaque bloc s’annonce par une zone au sol et une ombre qui se resserre, tombe, éclate, puis ses gravats s’effacent.
  const V = ARATYR_VOUTE;
  const fin = V.annonce + V.chute + V.gravats;
  for (let i = boss.blocs.length - 1; i >= 0; i--) {
    const bloc = boss.blocs[i];
    bloc.age += delta;
    if (bloc.age < V.annonce + V.chute) {
      // L’ombre passe par quatre images, de plus en plus nettes.
      bloc.ombre.setFrame(ARATYR_ECLATS.ombre + Math.min(3, Math.floor(bloc.age / (V.annonce + V.chute) * 4)));
    }
    if (bloc.age < V.annonce) {
      dessinerCercleAratyr(boss.dessin, bloc.x, bloc.y, V.rayon, bloc.age / V.annonce);
      continue;
    }
    const chute = Math.min(1, (bloc.age - V.annonce) / V.chute);
    if (chute < 1) {
      const hauteur = bloc.y - 700 * (1 - chute * chute);
      bloc.pierre.setVisible(true).setPosition(bloc.x, hauteur);
      // Il traîne derrière lui la poussière arrachée à la voûte.
      semerGrains(boss, bloc.x, hauteur - 40, 1, { couleurs: ARATYR_POUSSIERE, force: 40, angle: -Math.PI / 2, ouverture: 0.8, duree: 380, taille: 4, etendue: 20 });
      continue;
    }
    if (!bloc.gravats) briserBloc(scene, boss, bloc, temps);
    bloc.gravats.setAlpha(1 - part(bloc.age, fin - 500, fin));
    if (bloc.age >= fin) {
      bloc.gravats.destroy();
      boss.blocs.splice(i, 1);
    }
  }
}

function briserBloc(scene, boss, bloc, temps) {
  // Le bloc éclate sur les dalles : il laisse ses morceaux, soulève un nuage de poussière et fait trembler la nef.
  bloc.pierre.destroy();
  bloc.ombre.destroy();
  // Les gravats restent au sol, sous les personnages. Leur milieu est à 62 pixels du haut de la case.
  bloc.gravats = scene.add.image(bloc.x, bloc.y, "aratyr-eclats", ARATYR_ECLATS.gravats + bloc.modele);
  bloc.gravats.setOrigin(0.5, 62 / 96).setScale(2).setDepth(-0.46);
  jouerEffetAratyr(scene, bloc.x, bloc.y, "aratyr-poussiere", 1.6);
  scene.sonCombat?.("aratyrFracas");
  scene.cameras.main.shake(120, 0.006);
  semerGrains(boss, bloc.x, bloc.y - 10, 8, { couleurs: ARATYR_POUSSIERE, force: 260, angle: -Math.PI / 2, ouverture: 2.8, gravite: 900, duree: 650, taille: 4 });
  if (piedsDansCercle(scene, bloc.x, bloc.y, ARATYR_VOUTE.rayon)) blesserParAratyr(scene, boss, ARATYR_DEGATS.bloc, bloc.x, bloc.y, temps);
}

// ---------- Assaut dans la brume ----------

function avancerAssautBrume(scene, boss, attaque, delta, temps, furie) {
  // Il éteint les cierges et se fond dans la brume. Son œil s’allume dans le noir là où il va surgir, puis il frappe.
  // Après le dernier assaut, il reste visible, la brume se dissipe et les cierges se rallument d’un feu violet.
  // Sur le disque de l’abîme, il n’y a plus de cierges : seule la nuit tombe.
  const nombre = furie ? 4 : 3;
  const arene = boss.arene;
  if (attaque.coup === 0) {
    poserAratyr(boss, "attente");
    if (passeInstant(attaque.temps, delta, 100)) scene.sonCombat?.("aratyrBrume");
    const nuit = part(attaque.temps, 0, 900);
    boss.nuit = 0.55 * nuit;
    if (arene) {
      arene.lune = 1 - 0.7 * nuit;
      for (let i = 0; i < arene.cierges.length; i++) {
        const extinction = i * 60;
        arene.cierges[i].force = Math.min(arene.cierges[i].force, 1 - part(attaque.temps, extinction, extinction + 150));
      }
    }
    boss.noirceur = 0.92 * part(attaque.temps, 200, 700);
    boss.presence = 1 - part(attaque.temps, 500, 900);
    semerBrume(boss, delta);
    rendreAratyrAttaquable(scene, boss, boss.presence > 0.5);
    if (attaque.temps < 900) return;
    attaque.coup = 1;
    attaque.temps = 0;
    placerAssaut(scene, boss);
  }
  if (attaque.coup <= nombre) {
    semerBrume(boss, delta);
    surgirDeLaBrume(scene, boss, attaque, delta, temps, attaque.coup === nombre);
    rendreAratyrAttaquable(scene, boss, boss.presence > 0.5);
    return;
  }
  // La brume se retire : la nuit se lève et les cierges se rallument d’un feu violet.
  poserAratyr(boss, "attente");
  boss.regard = -1;
  boss.noirceur = 0.92 * (1 - part(attaque.temps, 0, 400));
  boss.nuit = 0.55 * (1 - part(attaque.temps, 0, 800));
  if (arene) {
    arene.lune = 0.3 + 0.7 * part(attaque.temps, 0, 800);
    for (let i = 0; i < arene.cierges.length; i++) {
      const cierge = arene.cierges[i];
      const rallumage = 200 + i * 90;
      cierge.chaos = true;
      cierge.force = part(attaque.temps, rallumage, rallumage + 120);
      if (passeInstant(attaque.temps, delta, rallumage)) {
        const meche = versJeu(arene, CATHEDRALE_FLAMMES[i].x, CATHEDRALE_FLAMMES[i].y);
        semerGrains(boss, meche.x, meche.y - 6, 5, { couleurs: ARATYR_ETINCELLES, force: 40, angle: -Math.PI / 2, ouverture: 0.8, duree: 900, taille: 3, etendue: 2 });
      }
    }
  }
  if (attaque.temps >= 1200) finirAttaqueAratyr(boss, furie, 800);
}

function placerAssaut(scene, boss) {
  // Cache Aratyr à 230 pixels du joueur, d’un côté ou de l’autre, tourné vers lui.
  const cote = Math.random() < 0.5 ? -1 : 1;
  boss.x = scene.joueur.x + cote * ARATYR_ASSAUT.ecart;
  boss.y = scene.joueur.y + CATHEDRALE_PIEDS + (Math.random() - 0.5) * 80 - ARATYR_PIEDS;
  retenirAratyr(boss);
  boss.sens = scene.joueur.x < boss.x ? -1 : 1;
}

function surgirDeLaBrume(scene, boss, attaque, delta, temps, dernier) {
  // Un assaut : l’œil s’allume dans la brume, il surgit en armant sa lame, frappe, puis se dissout de nouveau.
  const A = ARATYR_ASSAUT;
  const surgit = A.regard + A.surgit;
  const frappe = surgit + A.frappe;
  const t = attaque.temps;
  if (t < A.regard) {
    poserAratyr(boss, "attente");
    // L’œil s’embrase en cinq images, puis palpite jusqu’à ce qu’il surgisse.
    boss.regard = t < 300 ? Math.floor(t / 60) : 5 + Math.floor((t - 300) / 110) % 3;
    if (attaque.coup === 1 && passeInstant(t, delta, 80)) scene.sonCombat?.("aratyrOeil");
    return;
  }
  boss.regard = -1;
  if (t < surgit) {
    if (attaque.angle === undefined) viserBalayage(scene, boss, attaque);
    const p = part(t, A.regard, surgit);
    boss.presence = p;
    boss.noirceur = 0.92 - 0.5 * p;
    poserAratyr(boss, "balaye");
    boss.image = 2 + Math.floor(2 * p);
    const centre = centreBalayage(boss);
    dessinerArcDanger(boss.dessin, centre.x, centre.y, attaque.angle, p);
    if (passeInstant(t, delta, surgit - 140)) scene.sonCombat?.("aratyrTaille");
    return;
  }
  if (!attaque.porte) {
    attaque.porte = true;
    porterBalayage(scene, boss, attaque.angle, ARATYR_DEGATS.assaut, temps, false);
  }
  if (t < frappe) {
    boss.image = t < surgit + A.frappe / 2 ? 4 : 5;
    return;
  }
  boss.image = 6 + Math.min(1, Math.floor(2 * part(t, frappe, frappe + A.disparait)));
  // Le dernier assaut le laisse à découvert. Les autres le rendent à la brume.
  if (!dernier) boss.presence = 1 - part(t, frappe, frappe + A.disparait);
  if (t < frappe + A.disparait) return;
  attaque.coup++;
  attaque.temps = 0;
  attaque.porte = false;
  attaque.angle = undefined;
  if (dernier) chasserBrume(boss);
  else placerAssaut(scene, boss);
}

// ---------- Zones de danger et pièges ----------

function dessinerArcDanger(dessin, x, y, angle, progression) {
  // Montre l’arc que la lame va balayer. Son contour se déploie jusqu’au coup.
  const { rayon, demiAngle } = ARATYR_BALAYAGE;
  dessin.fillStyle(ARATYR_DANGER[0], 0.14 + 0.24 * progression);
  dessin.slice(x, y, rayon, angle - demiAngle, angle + demiAngle, false);
  dessin.fillPath();
  dessin.lineStyle(4, ARATYR_DANGER[1], 0.5 + 0.5 * progression);
  dessin.beginPath();
  dessin.arc(x, y, rayon, angle - demiAngle * progression, angle + demiAngle * progression, false);
  dessin.strokePath();
}

function dessinerCercleAratyr(dessin, x, y, rayon, progression) {
  // Montre un point d’impact. L’anneau intérieur se referme à l’approche du coup.
  dessin.fillStyle(ARATYR_DANGER[0], 0.14 + 0.24 * progression);
  dessin.fillCircle(x, y, rayon);
  dessin.lineStyle(3, ARATYR_DANGER[1], 0.9);
  dessin.strokeCircle(x, y, rayon);
  dessin.lineStyle(2, ARATYR_DANGER[1], 0.7);
  dessin.strokeCircle(x, y, rayon * (1 - 0.8 * progression) + 3);
}

function dessinerCouloirAratyr(dessin, x, y, angle, longueur, demiLargeur, progression) {
  // Montre le chemin que la faille va suivre, de plus en plus visible à l’approche du coup.
  const finX = x + Math.cos(angle) * longueur;
  const finY = y + Math.sin(angle) * longueur;
  dessin.lineStyle(2 * demiLargeur, ARATYR_DANGER[0], 0.12 + 0.2 * progression);
  dessin.lineBetween(x, y, finX, finY);
  dessin.lineStyle(2 + 3 * progression, ARATYR_DANGER[1], 0.8);
  dessin.lineBetween(x, y, finX, finY);
}

function avancerPiegesAratyr(scene, boss, delta, temps) {
  // Fait vivre ce que ses attaques laissent derrière elles, même après la fin de l’attaque.
  avancerFailles(scene, boss, delta, temps);
  avancerChutes(scene, boss, delta, temps);
  avancerBlocs(scene, boss, delta, temps);
}

// ---------- Fin de la première phase ----------

function commencerRuptureAratyr(scene, boss) {
  // Sa vie est à zéro : il arrête tout, sort de la brume s’il s’y cachait et chancelle.
  boss.attaque = null;
  boss.presence = 1;
  boss.noirceur = 0;
  boss.regard = -1;
  changerEtatAratyr(scene, boss, "rupture", true);
}

function avancerRuptureAratyr(scene, boss, delta, temps) {
  // Il chancelle, la main sur le heaume, puis hurle : l’onde du cri écarte le joueur. Ensuite, il se déchaîne.
  const R = ARATYR_RUPTURE;
  const t = boss.etatTemps;
  const pieds = boss.y + ARATYR_PIEDS;
  boss.sens = scene.joueur.x < boss.x ? -1 : 1;
  poserAratyr(boss, t < R.cri ? "plante" : t < R.fin ? "hurle" : "attente");
  boss.nuit = Math.max(0, boss.nuit - delta / 1500);
  boss.arene.lune = Math.min(1, boss.arene.lune + delta / 1500);
  if (t < R.fin) boss.cadre = { x: boss.x, y: boss.y - 20, zoom: t < R.cri ? 1.15 : 0.95, lenteur: 260 };
  // Il inspire avant de hurler : le son part avant le cri.
  if (passeInstant(t, delta, R.cri - ARATYR_CRI_INSPIRATION)) scene.sonCombat?.("aratyrCri");
  if (passeInstant(t, delta, R.cri)) {
    scene.cameras.main.shake(2000, 0.012);
    boss.eclair = 0.5;
    chasserBrume(boss);
    // S’il hurle au milieu de son assaut dans la brume, les cierges qu’il avait soufflés se rallument.
    for (const cierge of boss.arene.cierges) {
      cierge.chaos = true;
      cierge.force = 1;
    }
  }
  for (let i = 0; i < 4; i++) {
    if (passeInstant(t, delta, R.cri + i * 400)) ondeAnubis(boss, boss.x, pieds, 600, 900, ARATYR_VIOLET, 0.42);
  }
  if (t > R.cri && t < R.cri + 900) repousserJoueurAratyr(scene, boss, delta);
  avancerPiegesAratyr(scene, boss, delta, temps);
  if (passeInstant(t, delta, R.fin)) commencerDechainementAratyr(scene, boss);
}

function repousserJoueurAratyr(scene, boss, delta) {
  // Le souffle du cri chasse le joueur jusqu’à bonne distance d’Aratyr.
  const { dx, dy, distance } = mesurerJoueur(scene, boss);
  if (distance >= ARATYR_RUPTURE.recul) return;
  const pas = Math.min(900 * delta / 1000, ARATYR_RUPTURE.recul - distance);
  scene.joueur.x += dx / distance * pas;
  scene.joueur.y += dy / distance * pas;
}
