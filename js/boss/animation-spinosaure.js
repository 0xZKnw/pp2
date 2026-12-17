function preparerPoseSpinosaure(scene, boss) {
  // Phaser réutilise une seule petite surface de dessin pour toutes les poses.
  if (!scene.textures.exists("pose-spino")) scene.textures.createCanvas("pose-spino", 224, 160);
  boss.papier = scene.textures.get("pose-spino").getContext();
  boss.morceaux = scene.textures.get("spinosaure");
  boss.cap = boss.regard = boss.capQueue = Math.PI;
  boss.souffle = boss.foulee = boss.allure = 0;
  boss.pas = boss.croissance = 0;
}

function tournerSpino(cap, cible, vitesse, delta) {
  // Prend le chemin le plus court, y compris au passage de -π à π.
  const ecart = Math.atan2(Math.sin(cible - cap), Math.cos(cible - cap));
  return cap + ecart * (1 - Math.exp(-delta / vitesse));
}

function morceauSpino(boss, numero, x, y, angle = 0, largeur = 1, hauteur = 1) {
  // Place le centre de la pièce sur son articulation, à la résolution du pixel art.
  const g = boss.papier;
  const image = boss.morceaux.get(boss.base + numero);
  g.save();
  g.translate(112 + Math.round(x), 80 + Math.round(y));
  g.rotate(angle);
  g.scale(largeur, hauteur);
  g.drawImage(image.source.image, image.cutX, image.cutY, 96, 96, -48, -48, 96, 96);
  g.restore();
}

function picSpino(boss, x, y, angle, taille, debut) {
  // Les pointes poussent de la queue au crâne et restent fixées à leurs articulations.
  const pousse = Math.min(1, (boss.croissance - debut) * 5);
  if (pousse > 0) morceauSpino(boss, 66, x, y, angle, taille, taille * pousse);
}

function relierSpino(boss, numero, x, y, finX, finY, largeur) {
  // Oriente le segment entre deux articulations et garde un léger chevauchement aux extrémités.
  const dx = finX - x;
  const dy = finY - y;
  const echelle = (Math.hypot(dx, dy) + 6) / 26;
  morceauSpino(boss, numero, x + dx / 2, y + dy / 2, Math.atan2(-dx, dy), largeur, echelle);
}

function patteSpino(boss, cote, bassin) {
  // Le pied porteur recule par rapport au bassin tandis que l’autre se lève et passe devant.
  const phase = Phaser.Math.Wrap(boss.foulee + (cote < 0 ? Math.PI : 0), 0, 2 * Math.PI);
  const levee = Math.max(0, Math.sin(phase)) * boss.allure;
  // Pendant l’appui, la patte compense exactement la distance parcourue.
  const appui = 13 - 26 * (phase - Math.PI) / Math.PI;
  const pas = (phase < Math.PI ? -13 * Math.cos(phase) : appui) * boss.allure;
  const { dx, dy } = boss;
  const x = -6 * dx - cote * dy * 13;
  const y = cote * dx * 5 - 3 * dy;
  const piedX = x + dx * (pas + cote * 5);
  const piedY = 33 + y - 10 * levee + pas * dy * 0.48;
  const genouX = x + dx * (6 + pas / 2 + levee * 6);
  const genouY = bassin + y + 9 - levee * 5;
  relierSpino(boss, 3, genouX, genouY, piedX, piedY, 1);
  picSpino(boss, genouX - dx * 10, genouY - 5, -1.05 * dx, 0.62, 0.44);
  morceauSpino(boss, 2, genouX - dx * 4, genouY - 5, dx * levee * 0.35);
  morceauSpino(boss, 6, piedX, piedY, -dx * levee * 0.45, dx < 0 ? -1 : 1);
}

function queueSpino(boss, bassin) {
  // La pointe termine le virage après le bassin et contrebalance les appuis.
  const retard = Math.atan2(Math.sin(boss.capQueue - boss.cap), Math.cos(boss.capQueue - boss.cap));
  let x = -17 * boss.dx;
  let y = bassin - 8 * boss.dy;
  for (let i = 1; i <= 6; i++) {
    const angle = boss.cap + retard * i / 6 + 0.32 * Math.sin(boss.souffle - i * 0.44);
    x -= Math.cos(angle) * 9;
    y += (3 - i) * 1.7 - Math.sin(angle) * 4.3 + Math.sin(boss.foulee - i * 0.6) * boss.allure;
    const taille = 1.12 - i * 0.072;
    picSpino(boss, x, y - 4, -0.75 * Math.cos(angle), 0.46 + i * 0.027, (6 - i) * 0.04);
    morceauSpino(boss, i === 6 ? 9 : 8, x, y, 0, Math.cos(angle) < 0 ? -taille : taille, taille);
  }
}

function brasSpino(boss, cote, pose) {
  // Le coude se replie avant la frappe. La patte ouverte balaie ensuite la cible.
  const { dx, dy } = boss;
  const x = 14 * dx - cote * 11 * dy;
  const y = pose.bassin + 7 * dy + cote * 5 * dx;
  const frappe = cote === pose.bras ? pose.frappe : 0;
  const arme = cote === pose.bras ? pose.arme : 0;
  const portee = 19 - arme * 18 + frappe * 30 - cote * 4 * Math.sin(boss.foulee) * boss.allure;
  const largeur = cote * (6 + arme * 13 - frappe * 19);
  const mainX = x + portee * dx - largeur * dy;
  const mainY = y + 11 + (portee * dy + largeur * dx) * 0.48 - arme * 29 + frappe * 6;
  const coudeX = x + (mainX - x) * 0.42 - dy * cote * 6;
  const coudeY = (y + mainY) / 2 + 8;
  relierSpino(boss, 4, x, y, coudeX, coudeY, 1.25);
  relierSpino(boss, 4, coudeX, coudeY, mainX, mainY, 1);
  picSpino(boss, coudeX, coudeY, -1.7 * dx, 0.48, 0.62);
  morceauSpino(boss, 7, mainX, mainY, dx * (0.25 - arme * 1.12 + frappe * 0.64), dx < 0 ? -1 : 1);
}

function teteSpino(boss, pose) {
  // La nuque suit le regard. L’angle choisit le profil du museau et la pose des mâchoires.
  const dx = Math.cos(boss.regard);
  const dy = Math.sin(boss.regard);
  const x = 16 * boss.dx;
  const y = pose.bassin + 7 * boss.dy;
  const teteX = x + dx * pose.cou;
  const teteY = y - boss.retardCorps - 13 + dy * pose.cou * 0.48 + pose.hauteur;
  relierSpino(boss, 5, x, y, teteX, teteY, 1);
  const vue = Math.round(Math.asin(dy) * 6 / Math.PI);
  const image = 10 + (vue + 3) * 8 + Math.round(7 * pose.gueule);
  picSpino(boss, teteX - dx * 5, teteY - 7, -0.86 * dx, 0.88, 0.8);
  picSpino(boss, teteX - dx * 10, teteY, -1.34 * dx, 0.62, 0.74);
  const angle = pose.inclinaison * dx;
  morceauSpino(boss, image, teteX, teteY, angle, dx < 0 ? -1 : 1);
  if (boss.etat === "enrage" && boss.age > 900 && vue >= -1) {
    // Les yeux restent visibles dans la pénombre et suivent la rotation du crâne.
    const taille = boss.sprite.scaleY;
    const intensite = Math.min(1, (boss.age - 900) / 420, (3600 - boss.age) / 260);
    for (const oeil of vue === 3 ? [-8, 8] : [dx < 0 ? 1 : -1]) {
      const profondeur = vue === 3 ? 6 : 7;
      const ex = boss.sprite.x + (teteX + oeil * Math.cos(angle) + profondeur * Math.sin(angle)) * taille;
      const ey = boss.sprite.y + (teteY + oeil * Math.sin(angle) - profondeur * Math.cos(angle)) * taille;
      boss.dessin.fillStyle(0xd81021, 0.35 * intensite).fillEllipse(ex, ey, 14 * taille, 6 * taille);
      boss.dessin.fillStyle(0xff4029, intensite).fillRect(ex - 4 * taille, ey - taille, 8 * taille, 2 * taille);
      boss.dessin.fillStyle(0xffefb4, intensite).fillRect(ex - taille, ey - taille, 2 * taille, 2 * taille);
    }
  }
}

function gesteSpino(boss) {
  // Décompose le geste en préparation, contact et retour à la posture de repos.
  const souffle = Math.sin(boss.souffle);
  const pose = {
    bassin: souffle * 1.4 - 3 * Math.abs(Math.sin(boss.foulee)) * boss.allure,
    gueule: 0.13 + 0.08 * souffle, hauteur: 1.5 * Math.sin(boss.souffle - 0.8),
    cou: 22, inclinaison: 0.04 * souffle, bras: 0, arme: 0, frappe: 0,
  };
  if (boss.etat === "enrage") {
    const tension = preparationSpino(boss.age, 900, 3600 - boss.age, 550);
    pose.bassin += 12 * tension;
    pose.hauteur += 18 * tension + Math.sin(boss.age / 24) * tension;
    pose.inclinaison = 0.5 * tension;
    pose.cou -= 7 * tension;
  } else if (boss.etat === "rugissement" || boss.etat === "arrivee") {
    const entree = boss.etat === "arrivee";
    const temps = entree ? boss.age - 5050 : boss.age;
    const duree = entree ? 1650 : 2450;
    const cri = preparationSpino(temps, 480, duree - temps, 720);
    pose.gueule = Math.min(1, cri * 1.6);
    pose.hauteur -= cri * 13;
    pose.inclinaison = -0.46 * cri;
    pose.bassin -= 4 * cri;
    if (!entree) {
      pose.hauteur += 2.5 * cri * Math.sin(temps / 42);
      pose.gueule *= 0.92 + 0.08 * Math.cos(temps / 54);
      pose.cou += 6 * cri;
    }
  } else if (boss.etat === "vaincu") {
    const chute = Math.min(1, boss.age / 1050);
    pose.bassin += 16 * chute;
    pose.hauteur += 17 * chute;
    pose.inclinaison = chute * 0.5;
    pose.gueule = 1 - chute;
  } else if (boss.etat === "attaque" && boss.attaque.contact) {
    gesteAttaqueSpino(boss, pose);
  }
  if (boss.percee > 0) {
    pose.hauteur = -22 * boss.percee;
    pose.inclinaison = -0.85 * boss.percee;
    pose.gueule = 0.18 + 0.32 * boss.percee;
  }
  return pose;
}

function preparationSpino(age, duree, avantImpact, retour) {
  // L’intensité du geste monte de 0 à 1 puis redescend avant la fin du mouvement.
  return Math.max(0, Math.min(1, age / duree, avantImpact / retour));
}

function gesteAttaqueSpino(boss, pose) {
  // Avant le contact, t est négatif. À zéro, le coup porte puis le corps se redresse.
  const { attaque, age } = boss;
  const t = age - attaque.contact;
  if (attaque.type === "griffes") {
    pose.bras = attaque.numero % 2 ? -1 : 1;
    pose.arme = preparationSpino(age, attaque.contact - 135, -t, 135);
    pose.frappe = Math.max(0, 1 - Math.abs(t) / (t < 0 ? 125 : 230));
    pose.hauteur -= 6 * pose.arme + 3 * pose.frappe;
    pose.cou += 3 * pose.arme - 4 * pose.frappe;
    pose.bassin += 5 * pose.frappe;
    pose.gueule = 0.15 + 0.55 * pose.frappe;
  } else if (attaque.type === "morsure") {
    const tension = preparationSpino(age, attaque.contact - 225, -t, 185);
    const coup = Math.max(0, 1 - Math.abs(t) / 250);
    pose.cou += 11 * coup - 8 * tension;
    pose.gueule = preparationSpino(age, 320, -t, 95);
    pose.inclinaison = 0.18 * coup - 0.26 * tension;
    pose.bassin += 5 * tension;
    pose.hauteur += 8 * coup;
  } else if (attaque.type === "tourbillon" || attaque.type === "etau") {
    const charge = preparationSpino(age, attaque.contact, -t, 160);
    const choc = Math.max(0, 1 - Math.abs(t) / 280);
    pose.hauteur += 13 * charge - 15 * choc;
    pose.inclinaison = 0.38 * charge - 0.52 * choc;
    pose.bassin += 7 * charge - 5 * choc;
    pose.gueule = 0.2 + 0.8 * choc;
    pose.cou += 8 * choc;
  } else {
    const sortie = Math.max(0, 1 - Math.abs(t) / 440);
    const plongee = Math.min(1, boss.age / 220) * Math.max(0, Math.min(1, -t / 310));
    pose.hauteur += 22 * plongee - 14 * sortie;
    pose.gueule = sortie;
    pose.inclinaison = t < -280 ? 0.5 : -0.42 * sortie;
  }
}

function animerCorpsSpino(scene, boss, delta) {
  // Assemble les pièces de l’arrière vers l’avant suivant le sens de rotation.
  const cible = boss.etat === "attaque" ? boss.attaque : scene.joueur;
  let angle = Math.atan2(cible.y - boss.y, cible.x - boss.x);
  if (boss.etat === "arrivee" && boss.age < 3000) angle = boss.angleNage;
  boss.regard = tournerSpino(boss.regard, angle, 74, delta);
  boss.cap = tournerSpino(boss.cap, angle, 138, delta);
  boss.dx = Math.cos(boss.cap);
  boss.dy = Math.sin(boss.cap);
  boss.capQueue = tournerSpino(boss.capQueue, boss.cap, 245, delta);
  boss.souffle += delta / (boss.phase2 ? 275 : 380);
  // Chaque appui couvre 26 pixels du dessin, agrandis à la taille du boss.
  boss.foulee += boss.pas * Math.PI / (26 * boss.sprite.scaleY);
  const enMarche = boss.pas > 0 ? 1 : 0;
  boss.allure += (enMarche - boss.allure) * (1 - Math.exp(-delta / 85));
  const pose = gesteSpino(boss);

  // L’épaule prend de l’élan avant que les griffes ne passent devant le museau.
  const torsion = pose.bras * (0.36 * pose.arme - 0.28 * pose.frappe);
  const proche = boss.dx < 0 ? -1 : 1;
  const dos = boss.dy < -0.5;
  const g = boss.papier;
  g.clearRect(0, 0, 224, 160);
  g.imageSmoothingEnabled = false;
  // La nuque se déplie au-dessus du corps pendant la remontée.
  g.translate(0, Math.round(boss.retardCorps));
  if (!dos) queueSpino(boss, pose.bassin);
  patteSpino(boss, -proche, pose.bassin);
  if (dos) teteSpino(boss, pose);
  if (pose.bras !== -proche) brasSpino(boss, -proche, pose);
  const largeur = proche * (0.6 + Math.abs(Math.cos(boss.cap + torsion)) * 0.4);
  morceauSpino(boss, 1, -5 * largeur, pose.bassin - 6, torsion * 0.45, largeur);
  for (let i = -2; i <= 2; i++) {
    const hauteur = 1.17 - Math.abs(i) * 0.18;
    picSpino(boss, (i * 12 - 5) * largeur, pose.bassin - 23 + Math.abs(i) * 4,
      (i * 0.26 - 0.46) * largeur, hauteur, 0.27 + (i + 2) * 0.08);
  }
  morceauSpino(boss, 0, 0, pose.bassin, torsion * 0.45, largeur);
  patteSpino(boss, proche, pose.bassin);
  if (!dos) teteSpino(boss, pose);
  brasSpino(boss, proche, pose);
  if (pose.bras === -proche) brasSpino(boss, -proche, pose);
  if (dos) queueSpino(boss, pose.bassin);
  g.resetTransform();
}
