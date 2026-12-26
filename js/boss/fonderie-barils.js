// Les barils de la Fonderie : une pince les dépose, le joueur les frappe, les tapis les emportent, tout ce qui les écrase les fait exploser.
const FONDERIE_BARIL = {
  portee: 185, // Distance à laquelle l’arme du joueur s’intéresse à un baril.
  elan: 250, // Distance parcourue après un coup, sans rien viser.
  frein: 2.2, // Plus il est grand, plus le baril s’arrête vite.
  visee: 0.28, // Seul un tir déjà dans l’axe reçoit un peu plus d’élan.
  viseeLoin: 570,
  correction: 0.09, // Cinq degrés au maximum.
  maximum: 515,
  recharge: 420, // Temps avant de pouvoir frapper de nouveau le même baril.
  rayon: 118, // Rayon de l’explosion qui blesse le joueur et allume les barils voisins.
  meche: 11000, // Un baril oublié par terre finit par s’allumer : il ne bloque pas les livraisons.
  allume: 2200, // Durée de l’avertissement avant qu’il explose.
};
const FONDERIE_LIVRAISON = { maximum: 4, presse: 450, calme: 2400, descente: 700, lache: 220, montee: 500, hauteur: 560 };
const FONDERIE_DEPOTS = [[-110, 40], [-190, 90], [-170, 60]]; // Places des livraisons sur le tapis du haut, pour chaque générateur.
const FONDERIE_BOUM = [0, 40, 80, 130, 190, 260, 335, 420, 520, 635, 765, 910, 1070, 1245, 1430]; // Début de chaque dessin de l’explosion.

function creerBaril(scene, boss, x, y) {
  // Pose un baril au sol. solX et solY sont sa place au sol ; le rectangle sert seulement aux armes.
  const baril = creerCibleFonderie(scene, x, y - 32, 58, 76, frapperBaril);
  Object.assign(baril, {
    baril: true, solX: x, solY: y, vx: 0, vy: 0, etat: "pose", temps: 0, hauteur: 0, prochainCoup: 0, oubli: 0, depart: null, but: null, penche: 1,
    image: scene.add.image(x, y, "fonderie-baril", 0).setOrigin(0.5, 55 / 60).setScale(2),
  });
  boss.barils.push(baril);
  return baril;
}

function viserBut(boss, baril, angle) {
  // Repère un tir dans l’axe du générateur ou de sa passerelle.
  const generateur = boss.salle.generateurs[boss.detruits];
  if (!generateur) return null;
  const dx = generateur.but.x - baril.solX;
  const dy = generateur.but.y - baril.solY;
  const ecart = Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - angle));
  return ecart < FONDERIE_BARIL.visee && Math.hypot(dx, dy) < FONDERIE_BARIL.viseeLoin ? generateur.but : null;
}

function angleDuBaril(scene, baril) {
  // Le baril part toujours à l’opposé du joueur.
  return Math.atan2(baril.solY - scene.joueur.y - FONDERIE_SALLE.pied, baril.solX - scene.joueur.x);
}

function angleCorrigeBaril(baril, angle, but) {
  // Garde la direction donnée par le joueur, avec une petite correction près de l’axe.
  if (!but) return angle;
  const ecart = Phaser.Math.Angle.Wrap(Math.atan2(but.y - baril.solY, but.x - baril.solX) - angle);
  return angle + Math.max(-FONDERIE_BARIL.correction, Math.min(FONDERIE_BARIL.correction, ecart * 0.5));
}

function frapperBaril(scene, boss, baril) {
  // Propulse le baril. L’élan est calculé pour qu’il s’arrête au bon endroit.
  if (baril.etat === "chute" || baril.hauteur > 0 || livraisonEnCours(boss, baril) || boss.age < baril.prochainCoup) return;
  let angle = angleDuBaril(scene, baril);
  let distance = FONDERIE_BARIL.elan;
  baril.but = viserBut(boss, baril, angle);
  if (baril.but) {
    angle = angleCorrigeBaril(baril, angle, baril.but);
    distance = Math.min(FONDERIE_BARIL.maximum, Math.hypot(baril.but.x - baril.solX, baril.but.y - baril.solY));
  }
  baril.vx = Math.cos(angle) * distance * FONDERIE_BARIL.frein;
  baril.vy = Math.sin(angle) * distance * FONDERIE_BARIL.frein;
  baril.etat = "lance";
  baril.temps = 0;
  baril.oubli = 0;
  baril.depart = tapisSous(boss.salle, baril.solX, baril.solY);
  baril.prochainCoup = boss.age + FONDERIE_BARIL.recharge;
  boss.gel = 45;
  scene.cameras.main.shake(90, 0.004);
  semerGrains(boss, baril.solX, baril.solY - 30, 12, { angle, ouverture: 1.4, force: 360, duree: 300, couleurs: FONDERIE_ACIER });
  scene.sonCombat?.("fonderieFrappe", 0.92 + 0.16 * Math.random());
}

function livraisonEnCours(boss, baril) {
  // Une frappe réussie reste acquise jusqu’au générateur ou jusqu’au retour du tapis.
  const cible = boss.salle.generateurs[boss.detruits];
  if (!cible || baril.but !== cible.but) return false;
  if (baril.etat === "lance") return true;
  const tapis = tapisSous(boss.salle, baril.solX, baril.solY);
  return tapis?.nom === cible.tapis && tapis.sens === Math.sign(cible.x);
}

function avancerBarils(scene, boss, delta, temps) {
  // Déplace chaque baril, puis le montre aux armes s’il est à portée du joueur.
  const pied = scene.joueur.y + FONDERIE_SALLE.pied;
  boss.barilProche = false;
  for (const baril of [...boss.barils]) {
    if (!boss.barils.includes(baril)) continue;
    baril.temps += delta;
    if (baril.etat === "chute") {
      avancerChuteBaril(scene, boss, baril, delta);
      continue;
    }
    deplacerBaril(scene, boss, baril, delta, temps);
    if (!boss.barils.includes(baril) || baril.etat === "chute") continue;
    if (brulerMeche(boss, baril, delta)) {
      exploserBaril(scene, boss, baril, temps);
      continue;
    }
    const distance = Math.hypot(baril.solX - scene.joueur.x, baril.solY - pied);
    const proche = distance < FONDERIE_BARIL.portee && baril.hauteur === 0 && !livraisonEnCours(boss, baril);
    if (proche) boss.barilProche = true;
    // L’arme automatique laisse le temps de contourner un baril sur le tapis de livraison.
    const surDepart = tapisSous(boss.salle, baril.solX, baril.solY) === boss.salle.tapis.haut;
    const pret = !surDepart || pied < baril.solY - 18;
    exposer(scene, baril, proche && pret && !boss.cinematique);
    if (proche && baril.etat === "pose" && !boss.cinematique) dessinerDirection(scene, boss, baril);
    dessinerBaril(scene, boss, baril);
  }
}

function brulerMeche(boss, baril, delta) {
  // Compte le temps passé par terre, loin d’un tapis en marche. Renvoie vrai quand la mèche est finie.
  const tapis = tapisSous(boss.salle, baril.solX, baril.solY);
  if (tapis?.enMarche || baril.hauteur > 0 || boss.cinematique) return false;
  baril.oubli += delta;
  const allume = baril.oubli - FONDERIE_BARIL.meche;
  if (allume <= 0) return false;
  dessinerCercleDanger(boss.dessin, baril.solX, baril.solY, FONDERIE_BARIL.rayon, allume / FONDERIE_BARIL.allume, false);
  if (Math.random() < delta / 30) semerGrains(boss, baril.solX, baril.solY - 84, 1, { angle: -Math.PI / 2, ouverture: 1.6, force: 160, gravite: 300, duree: 300, taille: 4, couleurs: FONDERIE_ACIER });
  return allume >= FONDERIE_BARIL.allume;
}

function tapisDuBaril(salle, baril) {
  // Tant qu’une partie du fond du baril repose sur les lattes, elles l’entraînent.
  for (const tapis of Object.values(salle.tapis)) {
    if (!tapis.enMarche) continue;
    if (baril.solX < tapis.x0 - 26 || baril.solX > tapis.x1 + 26) continue;
    if (Math.abs(baril.solY - tapis.y) <= FONDERIE_TAPIS_DEMI + 10) return tapis;
  }
}

function deplacerBaril(scene, boss, baril, delta, temps) {
  // Le fait glisser après un coup, avancer avec le tapis, rebondir sur les bords ou tomber.
  const { salle } = boss;
  const secondes = delta / 1000;
  const tapis = tapisDuBaril(salle, baril);
  if (baril.etat === "lance") {
    // Un tapis attrape les barils qui arrivent d’ailleurs, mais laisse partir ceux qu’il portait.
    const frein = tapis && tapis !== baril.depart ? 3 * FONDERIE_BARIL.frein : FONDERIE_BARIL.frein;
    const reste = Math.exp(-frein * secondes);
    const parcouru = (1 - reste) / frein;
    baril.solX += baril.vx * parcouru;
    baril.solY += baril.vy * parcouru;
    baril.vx *= reste;
    baril.vy *= reste;
    if (Math.abs(baril.vx) > 20) baril.penche = Math.sign(baril.vx);
    if (Math.hypot(baril.vx, baril.vy) < 40) baril.etat = "pose";
    if (!boss.cinematique && Math.random() < delta / 26) semerGrains(boss, baril.solX, baril.solY, 1, { force: 90, gravite: 200, duree: 360, taille: 5, couleurs: FONDERIE_BRAISES });
  }
  if (tapis) {
    baril.solX += vitesseTapis(tapis) * secondes;
    if (baril.etat === "pose") baril.solY += (tapis.y - baril.solY) * Math.min(1, 5 * secondes);
  }
  if (toucheGenerateur(boss, baril)) return exploserBaril(scene, boss, baril, temps, boss.detruits);
  if (auDessusDuVide(salle, baril.solX, baril.solY)) {
    const barriere = !dansLeTrou(salle, baril.solX, baril.solY) && Math.abs(baril.solX) > FONDERIE_GOUFFRE && Math.abs(baril.solX) < FONDERIE_GOUFFRE + 60 && !surUnePasserelle(salle, baril);
    if (!barriere) return tomberDansLaFonte(scene, baril);
  }
  if (!surUnePasserelle(salle, baril)) rebondirBaril(scene, baril);
  bousculerBaril(scene, boss, baril);
}

function surUnePasserelle(salle, baril) {
  // Les barrières s’ouvrent à la hauteur des deux tapis qui traversent le gouffre.
  return Math.abs(baril.solY - salle.tapis.est.y) < FONDERIE_TAPIS_DEMI && Math.abs(baril.solX) > 440;
}

function rebondirBaril(scene, baril) {
  // Les barrières et le mur du fond renvoient les barils vers la salle.
  const bord = FONDERIE_GOUFFRE - 28;
  if (Math.abs(baril.solX) > bord) {
    baril.solX = Math.sign(baril.solX) * bord;
    if (Math.abs(baril.vx) > 60) scene.sonCombat?.("fonderieMetal", 0.8);
    baril.vx *= -0.9;
  }
  if (baril.solY < -300) {
    baril.solY = -300;
    baril.vy *= -0.9;
  }
  if (baril.solY > 470 && baril.vy > 0) {
    baril.solY = 470;
    baril.vy *= -0.9;
  }
}

function bousculerBaril(scene, boss, baril) {
  // En marchant contre un baril, le joueur le pousse doucement devant lui.
  if (boss.cinematique || baril.etat !== "pose" || scene.joueur.enDash || livraisonEnCours(boss, baril)) return;
  const dx = baril.solX - scene.joueur.x;
  const dy = baril.solY - scene.joueur.y - FONDERIE_SALLE.pied;
  const distance = Math.hypot(dx, dy) || 1;
  if (distance > 42) return;
  baril.solX += dx / distance * (42 - distance);
  baril.solY += dy / distance * (42 - distance);
}

function toucheGenerateur(boss, baril) {
  // Vrai quand le baril arrive contre le générateur du moment.
  const generateur = boss.salle.generateurs[boss.detruits];
  if (!generateur?.eveille) return false;
  if (boss.detruits === 0) return Math.abs(baril.solX) < 150 && baril.solY > 268 && baril.solY < 380;
  return Math.abs(baril.solX - generateur.x) < 150 && Math.abs(baril.solY - 100) < 80;
}

function tomberDansLaFonte(scene, baril) {
  // Le baril bascule dans le vide : il n’est plus frappable.
  baril.etat = "chute";
  baril.temps = 0;
  exposer(scene, baril, false);
}

function avancerChuteBaril(scene, boss, baril, delta) {
  // Il s’enfonce, puis disparaît dans une gerbe de métal fondu.
  baril.solX += baril.vx * delta / 2600;
  baril.solY += 0.2 * delta;
  const part = baril.temps / 420;
  baril.image.setPosition(baril.solX, baril.solY).setScale(2 * Math.max(0.4, 1 - 0.6 * part)).setDepth(-2.45);
  if (baril.temps < 420) return;
  semerGrains(boss, baril.solX, baril.solY, 26, { angle: -Math.PI / 2, ouverture: 1.5, force: 330, gravite: 700, duree: 700, taille: 7, couleurs: FONDERIE_BRAISES });
  scene.sonCombat?.("fonderiePlouf");
  retirerBaril(scene, boss, baril);
}

function dessinerBaril(scene, boss, baril) {
  // Choisit le dessin : debout et lent, ou penché et rapide quand il file.
  const lance = baril.etat === "lance";
  const image = Math.floor(baril.temps / (lance ? 45 : 170)) % 6;
  // Il sautille en roulant, au pixel de dessin près.
  const saut = lance ? 2 * Math.round(3 * Math.abs(Math.sin(baril.temps / 70))) : 0;
  baril.setPosition(baril.solX, baril.solY - 32);
  baril.image.setFrame(image + (lance ? 6 : 0)).setFlipX(lance && baril.penche < 0);
  baril.image.setPosition(2 * Math.round(baril.solX / 2), 2 * Math.round((baril.solY - saut - baril.hauteur) / 2)).setDepth(profondeurFonderie(scene, baril.solY));
  boss.ombre.fillStyle(0x05070c, 0.45);
  boss.ombre.fillEllipse(baril.solX, baril.solY, 56 - baril.hauteur / 20, 20 - baril.hauteur / 50);
}

function dessinerDirection(scene, boss, baril) {
  // Trois chevrons au sol montrent où partira le baril. Ils deviennent dorés quand le coup est bien orienté.
  let angle = angleDuBaril(scene, baril);
  const but = viserBut(boss, baril, angle);
  if (scene.joueur.y + FONDERIE_SALLE.pied >= baril.solY - 18 && tapisSous(boss.salle, baril.solX, baril.solY) === boss.salle.tapis.haut) {
    // Du mauvais côté, indiquer où poser ses pieds pour armer le tir automatique.
    const cible = boss.salle.generateurs[boss.detruits].but;
    const axe = Math.atan2(cible.y - baril.solY, cible.x - baril.solX);
    const x = baril.solX - Math.cos(axe) * 86;
    const y = baril.solY - Math.sin(axe) * 86;
    boss.dessin.lineStyle(4, 0x8fe8ff, 0.9).strokeEllipse(x, y, 56, 32);
    return;
  }
  angle = angleCorrigeBaril(baril, angle, but);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  for (let i = 0; i < 3; i++) {
    const allume = Math.floor(boss.age / 110) % 3 === i;
    const loin = 50 + 26 * i;
    boss.dessin.lineStyle(5, but ? 0xffd866 : 0x9fc4c8, allume ? 0.95 : 0.4);
    const pointe = (avant, cote) => ({ x: baril.solX + cos * (loin + avant) - sin * cote, y: baril.solY - 10 + sin * (loin + avant) + cos * cote });
    boss.dessin.strokePoints([pointe(-8, -11), pointe(4, 0), pointe(-8, 11)]);
  }
}

function exploserBaril(scene, boss, baril, temps, generateur = null, protegerLivraisons = generateur !== null) {
  // Fait exploser le baril, blesse le joueur trop proche et allume les barils voisins.
  const x = baril.solX;
  const y = baril.solY;
  retirerBaril(scene, boss, baril);
  ajouterBoumFonderie(scene, boss, x, y - 26, false);
  semerGrains(boss, x, y - 20, 34, { force: 460, gravite: 500, duree: 700, taille: 7, couleurs: FONDERIE_BRAISES });
  scene.sonCombat?.("fonderieBoum", 0.92 + 0.16 * Math.random());
  scene.cameras.main.shake(220, 0.009);
  const { joueur } = scene;
  if (Math.hypot(joueur.x - x, joueur.y + FONDERIE_SALLE.pied - y) < FONDERIE_BARIL.rayon) blesserParFonderie(scene, boss, FONDERIE_DEGATS.baril, x, y, temps);
  for (const voisin of [...boss.barils]) {
    if (!boss.barils.includes(voisin) || voisin.etat === "chute" || voisin.hauteur > 0) continue;
    if (Math.hypot(voisin.solX - x, voisin.solY - y) >= FONDERIE_BARIL.rayon) continue;
    // Un baril derrière le premier doit pouvoir finir sa livraison et compter son propre impact.
    if (protegerLivraisons && (livraisonEnCours(boss, voisin) || toucheGenerateur(boss, voisin))) continue;
    exploserBaril(scene, boss, voisin, temps, null, protegerLivraisons);
  }
  if (generateur !== null) toucherGenerateur(scene, boss, generateur);
}

function retirerBaril(scene, boss, baril) {
  // Oublie un baril et son dessin.
  exposer(scene, baril, false);
  boss.barils.splice(boss.barils.indexOf(baril), 1);
  baril.image.destroy();
  baril.destroy();
}

function ajouterBoumFonderie(scene, boss, x, y, grand) {
  // Lance une explosion dessinée. La grande est réservée aux générateurs.
  const image = scene.add.image(x, y, grand ? "fonderie-grand-boum" : "fonderie-boum", 0).setOrigin(0.5, grand ? 196 / 320 : 118 / 190).setScale(2).setDepth(4.2);
  boss.boums.push({ image, temps: 0, duree: grand ? 1.35 : 0.8 });
}

function avancerBoumsFonderie(boss, delta) {
  // Fait défiler les dessins de chaque explosion, puis l’efface.
  for (const boum of [...boss.boums]) {
    boum.temps += delta;
    let dessin = 0;
    while (dessin < FONDERIE_BOUM.length && boum.temps / boum.duree >= FONDERIE_BOUM[dessin]) dessin++;
    if (boum.temps / boum.duree > 1620) {
      boum.image.destroy();
      boss.boums.splice(boss.boums.indexOf(boum), 1);
    } else boum.image.setFrame(Math.max(0, dessin - 1));
  }
}

function creerLivreurFonderie(scene) {
  // La pince du plafond qui apporte les barils.
  const image = scene.add.image(0, -900, "fonderie-pince", 0).setOrigin(0.5, 0).setScale(2).setVisible(false);
  const chaine = scene.add.tileSprite(0, -900, 16, 400, "fonderie-chaine").setOrigin(0.5, 1).setScale(2).setVisible(false);
  return { image, chaine, phase: "attente", temps: 0, attente: 300, rang: 0, baril: null };
}

function avancerLivreurFonderie(scene, boss, delta) {
  // Apporte un baril dès qu’il en manque : le joueur ne doit jamais attendre sans rien faire.
  const livreur = boss.livreur;
  const reglage = FONDERIE_LIVRAISON;
  livreur.temps += delta;
  if (livreur.phase === "attente") {
    const libres = boss.barils.filter((baril) => baril.etat !== "chute").length;
    const attente = libres === 0 ? livreur.attente : reglage.calme;
    if (libres >= reglage.maximum || livreur.temps < attente || boss.cinematique) return;
    const places = FONDERIE_DEPOTS[boss.detruits];
    livreur.x = places[livreur.rang++ % places.length];
    livreur.y = FONDERIE_TAPIS.haut.y;
    livreur.baril = creerBaril(scene, boss, livreur.x, livreur.y);
    livreur.baril.hauteur = reglage.hauteur;
    changerPhaseLivreur(livreur, "descente");
  }
  let hauteur = reglage.hauteur;
  if (livreur.phase === "descente") {
    const part = Math.min(1, livreur.temps / reglage.descente);
    hauteur = reglage.hauteur * (1 - adoucir(part));
    livreur.baril.solX = livreur.x;
    livreur.baril.hauteur = Math.max(1, hauteur);
    if (part === 1) {
      livreur.baril.hauteur = 0;
      livreur.baril = null;
      scene.sonCombat?.("fonderieBarilPose");
      changerPhaseLivreur(livreur, "lache");
    }
  } else if (livreur.phase === "lache") {
    hauteur = 0;
    if (livreur.temps >= reglage.lache) changerPhaseLivreur(livreur, "montee");
  } else {
    hauteur = reglage.hauteur * adoucir(livreur.temps / reglage.montee);
    if (livreur.temps >= reglage.montee) {
      livreur.attente = reglage.presse;
      changerPhaseLivreur(livreur, "attente");
    }
  }
  placerPince(livreur, livreur.x, livreur.y - 74 - hauteur, livreur.phase === "descente" ? 1 : 0, livreur.phase !== "attente", 4);
}

function changerPhaseLivreur(livreur, phase) {
  // Passe à l’étape suivante de la livraison.
  livreur.phase = phase;
  livreur.temps = 0;
}

function placerPince(pince, x, y, dessin, visible, profondeur) {
  // Pose une pince et sa chaîne, au pixel de dessin près.
  const px = 2 * Math.round(x / 2);
  const py = 2 * Math.round(y / 2);
  pince.image.setPosition(px, py - 60).setFrame(dessin).setVisible(visible).setDepth(profondeur);
  pince.chaine.setPosition(px, py - 48).setVisible(visible).setDepth(profondeur - 0.01);
}
