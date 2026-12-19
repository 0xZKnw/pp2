// Quand ses attaques sont suspendues, le joueur range sa lame dans son dos, court en balançant les bras et respire à l’arrêt.
// scene.garde va de 0, la lame en main, à 1, la lame rangée.
const dureeRangement = 260; // En millisecondes, pour ranger la lame.
const dureeDegainage = 130; // Plus court : le combat reprend déjà.
const lameRangeeMax = 96; // Longueur en pixels. Les plus grandes lames raccourcissent dans le dos.

// Place de la poignée depuis le centre du joueur, quand il regarde à droite, et angle vers la pointe en radians.
// De dos, la lame passe devant le corps. Sinon, le corps la cache en partie.
const placesDuDos = {
  "bas": { x: 27, y: -38, angle: 2.28, devant: false },
  "bas-cote": { x: 2, y: -42, angle: 2.42, devant: false },
  "cote": { x: -4, y: -40, angle: 2.5, devant: false },
  "haut-cote": { x: 12, y: -34, angle: 2.3, devant: true },
  "haut": { x: 25, y: -36, angle: 2.25, devant: true },
};
// Hauteur du dos à chaque image, en pixels du dessin. Les valeurs suivent la tête des planches.
const rebondCourse = [1, 1, 2, 2, 0, 0, 0, 2];

function veutRanger(scene) {
  // Pendant l’exécution d’Anubis, la lame reste en main entre les coups.
  const boss = scene.boss;
  if (scene.tempsCoup !== 0 || !attaquesSuspendues(scene)) return false;
  return boss.etat !== "execution" || Boolean(boss.recompense);
}

function pointRegarde(boss) {
  // Donne l’endroit où se passe l’action : le ciel, la terre qui bouge, ou le corps du boss.
  if (boss.pointAction) return boss.pointAction;
  if (!boss.sprite?.visible) {
    if (boss.sphinx) return boss.sphinx.tete;
    if (boss.soleil?.visible) return boss.soleil;
    return boss;
  }
  // Anubis est posé sur ses pieds, les autres sur leur centre. Le Spinosaure n’a pas de point d’appui à corriger.
  const { x, y, displayHeight, originY } = boss.sprite;
  return { x, y: y - (displayHeight * (originY - 0.5) || 0) };
}

function avancerRepos(scene, delta) {
  // Range ou dégaine la lame, et tourne le joueur vers sa course ou vers le boss qu’il observe.
  const joueur = scene.joueur;
  const range = veutRanger(scene);
  const pas = range ? delta / dureeRangement : -delta / dureeDegainage;
  scene.garde = Math.min(1, Math.max(0, (scene.garde || 0) + pas));
  if (!range) return;
  const boss = scene.boss;
  const regard = pointRegarde(boss);
  let cible;
  if (joueur.marcheX || joueur.marcheY) cible = Math.atan2(joueur.marcheY, joueur.marcheX);
  else if (boss.etat !== "poursuite" && !boss.recompense) cible = Math.atan2(regard.y - joueur.y, regard.x - joueur.x);
  if (cible !== undefined) scene.visee = Phaser.Math.Angle.RotateTo(scene.visee, cible, vitessePivot * delta);
  // Une fois la lame rangée, il court même sans la compétence Sprint.
  if (scene.garde === 1) joueur.court = true;
}

function postureLibre(scene) {
  // Choisit les planches complètes, où les deux bras sont déjà dessinés.
  const joueur = scene.joueur;
  const enMarche = joueur.marcheX !== 0 || joueur.marcheY !== 0;
  const direction = enMarche ? Math.atan2(joueur.marcheY, joueur.marcheX) : scene.faceCorps;
  const posture = { ...vueVers(direction), planche: "joueur-course", image: 0, angleBras: 0, angleLame: 0, teteX: 0, teteY: 0, elanX: 0, elanY: 0 };
  if (enMarche) {
    posture.image = joueur.anims.currentFrame.index - 1;
    posture.rebond = rebondCourse[posture.image % 8];
    posture.balance = Math.sin(posture.image / 8 * 2 * Math.PI);
    return posture;
  }
  const souffle = scene.tempsSurvie % 1280 / 80;
  posture.balance = 0.4 * Math.sin(souffle / 16 * 2 * Math.PI);
  posture.rebond = souffle >= 2 && souffle < 14 ? 1 : 0;
  if (posture.vue.startsWith("haut") || posture.vue === "bas") {
    // L’animation d’attente n’existe que de trois quarts. Ailleurs, seule la tête monte et descend.
    posture.planche = "joueur-marche";
    posture.image = 6;
    posture.teteY = posture.rebond;
  } else {
    posture.vue = "bas-cote";
    posture.planche = "joueur-attente";
    posture.image = Math.floor(souffle);
  }
  return posture;
}

function placeDansLeDos(scene, posture, jumelle) {
  // Donne la position, l’angle et la taille d’une lame rangée. Elle rebondit et se balance avec les pas.
  const place = placesDuDos[posture.vue];
  const deFace = posture.vue === "bas" || posture.vue === "haut";
  let cote = posture.retourne ? -1 : 1;
  let { x, y, angle } = place;
  if (jumelle && deFace) {
    // Les deux lames se croisent en X.
    cote = -cote;
  } else if (jumelle) {
    x -= 10;
    y += 4;
    angle += 0.32;
  }
  angle += 0.07 * (posture.balance || 0) * (jumelle ? -1 : 1);
  const longueur = longueurLame(scene);
  let taille = Math.min(1, lameRangeeMax / longueur);
  if (scene.lameEquipee?.double) {
    // Une arme à deux lames se tient par le milieu : son centre se pose entre les épaules.
    // La poignée laser, seule et courte, reste plus près du sac.
    const milieu = scene.lameEquipee.id === "laser" ? 30 : 48;
    taille = 62 / longueur;
    x += milieu * Math.cos(angle);
    y += milieu * Math.sin(angle);
  }
  return {
    x: scene.joueur.x + cote * x, y: scene.joueur.y + y + 2 * (posture.rebond || 0),
    angle: cote > 0 ? angle : Math.PI - angle, taille, profondeur: place.devant ? 0.1 : -0.1,
  };
}

function rangerLame(scene, posture) {
  // Fait passer la lame de la main au dos par-dessus l’épaule. Le bras la suit, puis disparaît avec elle.
  const t = scene.garde * scene.garde * (3 - 2 * scene.garde);
  const rangee = scene.garde === 1;
  // La seconde hache de la Double hache se range de l’autre côté, comme la Lame jumelle.
  [scene.epee, scene.lameJumelle, scene.secondeHache].forEach((lame, rang) => {
    if (!lame) return;
    const dos = placeDansLeDos(scene, posture, rang > 0);
    const x = lame.x + (dos.x - lame.x) * t;
    const y = lame.y + (dos.y - lame.y) * t - 30 * Math.sin(Math.PI * t);
    lame.setPosition(x, y).setRotation(lame.rotation + Phaser.Math.Angle.Wrap(dos.angle - lame.rotation) * t);
    lame.scaleX *= 1 + (dos.taille - 1) * t;
    ajusterProfondeur(lame, t < 0.6 ? 2 : dos.profondeur);
  });
  // Les gants ne se rangent pas dans le dos : ils disparaissent avec les bras de combat.
  scene.epee.setVisible(!rangee || scene.lameEquipee?.id !== "poings");
  if (scene.lameEquipee?.id === "laser") {
    // Ses lames d’énergie s’éteignent : il ne reste que la poignée.
    scene.epee.setFrame(rangee ? "poignee" : "__BASE");
    if (rangee) scene.epee.setScale(2);
  }
  if (rangee) {
    ajusterProfondeur(scene.corpsJoueur, 0);
    scene.bras.setVisible(false);
    scene.secondBras.setVisible(false);
    return;
  }
  if (!scene.bras.visible) return;
  const { bras, epee } = scene;
  bras.setFrame(Phaser.Math.Wrap(Math.round(Math.atan2(epee.y - bras.y, epee.x - bras.x) / pasBras), 0, 24));
  ajusterProfondeur(bras, epee.depth + 0.1);
  placerSecondBras(scene, { ...posture, angleLame: epee.rotation });
}
