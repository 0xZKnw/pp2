const dureeMoulinet = 240; // En millisecondes, au début du troisième coup.
const dureeImageEntaille = 35; // En millisecondes. Une entaille compte 8 images.
const longueurBras = 28;
const pasBras = Math.PI / 12; // Les planches des bras contiennent 24 angles.
const ecartMains = 7.5; // Distance entre les deux mains, en pixels du dessin de l’épée.
const retardSecondeHache = 0.75; // En radians : la seconde hache suit la première dans le geste.

// Le départ est en millisecondes depuis le début du coup. Le dernier attend la fin du moulinet.
const petiteEntaille = { image: "entaille", depart: 140 };
const grandeEntaille = { image: "grande-entaille", depart: 200 };
const combo = [petiteEntaille, petiteEntaille, grandeEntaille];
// Les départs de la batte et de ses évolutions suivent le début de leur balayage.
const souffleBatte = { image: "souffle-batte", depart: 185 };
const souffleFinal = { image: "souffle-batte-final", depart: 290 };
const comboBatte = [souffleBatte, souffleBatte, souffleFinal];

function creerLame(scene) {
  // Prépare les images que terminerImage positionne après la marche et le calcul de la posture.
  creerCorps(scene);
  scene.bras = scene.add.image(0, 0, "joueur-bras", 0).setScale(2);
  scene.secondBras = scene.add.image(0, 0, "joueur-second-bras", 0).setScale(2);
  scene.entailles = [];
  for (let i = 0; i < 2; i++) {
    // La seconde accompagne la Lame jumelle, derrière le joueur.
    const entaille = scene.add.image(0, 0, "entaille", 0).setDepth(3).setVisible(false);
    // Le milieu du bord gauche est le centre de l’arc. Il se pose sur le joueur.
    scene.entailles.push(entaille.setOrigin(0, 0.5));
  }
}

function positionEpaule(scene, posture, epaule) {
  // Suit l’épaule quand le corps se penche, avance ou se retourne.
  const cote = posture.retourne ? -1 : 1;
  return {
    x: scene.joueur.x + posture.elanX + cote * epaule.x + 2 * decalageLigne(posture, 22),
    y: scene.joueur.y + posture.elanY + epaule.y + 2 * posture.teteY,
  };
}

function positionLame(scene, posture) {
  // Calcule la même épaule et la même poignée pour le dessin et la détection des coups.
  const { x: brasX, y: brasY } = positionEpaule(scene, posture, vuesCorps[posture.vue]);
  const numero = Math.round(posture.angleBras / pasBras);
  const angleBras = numero * pasBras;
  return {
    numero, brasX, brasY,
    x: brasX + longueurBras * Math.cos(angleBras),
    y: brasY + longueurBras * Math.sin(angleBras),
    angle: posture.angleLame,
  };
}

function tenirLame(scene, posture) {
  // Place la lame en main, puis la glisse dans le dos quand les attaques sont suspendues.
  // Avant le coffre de départ, ou avec le pistolet pour seule arme, aucune lame n’est tenue.
  const desarme = scene.armesPossedees?.length === 0 || pistoletSeul(scene);
  scene.epee.setVisible?.(!desarme);
  scene.secondeHache?.setVisible(!desarme);
  if (desarme) {
    // Les planches complètes contiennent déjà les deux bras.
    scene.bras.setVisible(false);
    scene.secondBras.setVisible(false);
    return;
  }
  poserLameEnMain(scene, posture);
  if (scene.garde > 0) rangerLame(scene, posture);
}

function poserLameEnMain(scene, posture) {
  // Pose le bras et la lame sur la trajectoire utilisée pour les collisions.
  const joueur = scene.joueur;
  const epee = scene.epee;
  if (scene.lameEquipee?.double && !comboLaser(scene)) {
    // Le centre commun est déjà positionné par placerEpees, comme pour les collisions.
    scene.bras.setVisible?.(false);
    scene.secondBras?.setVisible?.(false);
    return;
  }
  scene.bras.setVisible?.(true);
  const position = positionLame(scene, posture);
  scene.bras.setFrame(Phaser.Math.Wrap(position.numero, 0, 24));
  scene.bras.setPosition(position.brasX, position.brasY);

  // Le tranchant blanc passe toujours en premier, dans les deux sens de frappe.
  // La Double hache retourne chaque hache selon le sens de son propre coup.
  epee.setFlipY(posture.flip ? posture.flip[0] : scene.sensCoup < 0).setRotation(posture.angleLame);
  epee.setPosition(position.x, position.y);
  const hauteur = Math.sin(posture.angleLame);
  const saut = scene.ultime?.arme === "mjolnir" && scene.ultime.phase === "frappe";
  ajusterProfondeur(epee, hauteur < -0.5 && !saut ? -1 : 2);
  ajusterProfondeur(scene.bras, epee.depth + 0.1);
  // De dos, le personnage tient l’épée devant lui. Son corps cache donc la poignée et les mains.
  const deDos = posture.vue === "haut" || posture.vue === "haut-cote";
  ajusterProfondeur(scene.corpsJoueur, deDos && epee.depth === 2 ? 2.2 : 0);
  if (scene.secondeHache) placerSecondeHache(scene, posture);
  placerSecondBras(scene, posture);
  if (scene.lameEquipee?.id === "poings") lancerPoing(scene, posture);
  if (scene.lameJumelle) {
    scene.lameJumelle.setFlipY(epee.flipY).setRotation(posture.angleLame + Math.PI);
    scene.lameJumelle.setPosition(2 * joueur.x - epee.x, 2 * joueur.y - epee.y);
    ajusterProfondeur(scene.lameJumelle, hauteur > 0.5 ? -1 : 2);
  }
}

function placerSecondeHache(scene, posture) {
  // Met la seconde hache de la Double hache au bout de l’autre bras, un peu en retard sur la première.
  // Pendant son combo, elle suit son propre geste, ou vole quand elle est lancée.
  const hache = scene.secondeHache;
  const epee = scene.epee;
  const angle = posture.angleLame2 ?? posture.angleLame - scene.sensCoup * retardSecondeHache;
  const epaule = positionEpaule(scene, posture, vuesCorps[posture.vue].second);
  hache.setFlipY(posture.flip ? posture.flip[1] : epee.flipY).setRotation(angle).setScale(epee.scaleX, epee.scaleY);
  hache.setPosition(epaule.x + longueurBras * Math.cos(angle), epaule.y + longueurBras * Math.sin(angle));
  if (posture.vol) hache.setRotation(posture.vol.angle).setPosition(posture.vol.x, posture.vol.y);
}

function placerSecondBras(scene, posture) {
  // Relie la seconde épaule au bout de la poignée, derrière la main mécanique.
  // Avec la Double hache, la seconde main tient sa propre hache.
  const epee = scene.epee;
  const epaule = vuesCorps[posture.vue].second;
  const depart = positionEpaule(scene, posture, epaule);
  const deuxMains = !scene.lameEquipee || scene.lameEquipee.id === "epee" || scene.lameEquipee.modele === "epee";
  let recul = (deuxMains ? ecartMains : 3) * epee.scaleX;
  // Les longs manches de la famille de la batte se prennent aussi à deux mains.
  if (batteEnMain(scene)) recul = scene.lameEquipee.id === "poings" ? 4 : 13;
  let mainX = epee.x - recul * Math.cos(posture.angleLame);
  let mainY = epee.y - recul * Math.sin(posture.angleLame);
  if (scene.secondeHache) {
    // La main vide reste tendue vers la hache lancée.
    const angle = posture.angleLame2 ?? scene.secondeHache.rotation;
    mainX = posture.vol ? depart.x + longueurBras * Math.cos(angle) : scene.secondeHache.x;
    mainY = posture.vol ? depart.y + longueurBras * Math.sin(angle) : scene.secondeHache.y;
  }
  const dx = mainX - depart.x;
  const dy = mainY - depart.y;

  // Chaque ligne de la planche contient 24 angles. Le bras s’y allonge de 3 à 17 pixels, de 2 en 2.
  const numero = Math.round(Math.atan2(dy, dx) / pasBras);
  const ligne = Phaser.Math.Clamp(Math.round((Math.hypot(dx, dy) / 2 - 3) / 2), 0, 7);
  const longueur = 2 * (3 + 2 * ligne);
  scene.secondBras.setFrame(24 * ligne + Phaser.Math.Wrap(numero, 0, 24));
  // Part de la main pour que le gant reste sur la poignée. L’arrondi se perd dans la veste.
  scene.secondBras.setPosition(mainX - longueur * Math.cos(numero * pasBras), mainY - longueur * Math.sin(numero * pasBras));
  ajusterProfondeur(scene.secondBras, epaule.derriere ? scene.bras.depth : 2.3);
  // La seconde hache passe sous la main qui la tient.
  if (scene.secondeHache) ajusterProfondeur(scene.secondeHache, scene.secondBras.depth - 0.05);
  // La planche de dash contient déjà ce bras, tendu vers l’avant.
  scene.secondBras.setVisible(!scene.joueur.enDash);
}

function animerEntailles(scene) {
  // Choisit l’image de chaque entaille selon le temps écoulé depuis le début du coup.
  // Une hache garde l’entaille d’une lame, avec le rythme de la batte. Les poings n’ont qu’une traînée.
  const arme = scene.lameEquipee;
  const batte = batteEnMain(scene);
  const hache = arme?.id === "hache" || arme?.modele === "hache";
  // Le combo de la Double hache n’a pas d’entailles : ses haches laissent une traînée de sang.
  const coup = scene.coupCombo % 3;
  const reglage = (batte ? comboBatte : combo)[coup];
  const image = hache ? combo[coup].image : reglage.image;
  const numero = Math.floor((scene.tempsCoup - reglage.depart) / dureeImageEntaille);
  // La portée dépend de la lame, le bras garde sa longueur. L’arc reste ainsi près de la pointe.
  const grandeur = (longueurBras + longueurLame(scene)) / (longueurBras + portee);
  for (let i = 0; i < scene.entailles.length; i++) {
    const entaille = scene.entailles[i];
    const jumelle = i === 1;
    if (scene.ultime?.arme === "mjolnir" || arme?.double || arme?.id === "poings" || comboChoregraphie(scene) || numero < 0 || numero > 7 || scene.rembobinage || scene.competences?.Excalibur ||
        (jumelle && !scene.competences?.["Lame jumelle"])) {
      entaille.setVisible(false);
      continue;
    }
    if (!entaille.visible) {
      // Une entaille ouverte garde sa direction, même si l’ennemi le plus proche change.
      entaille.direction = scene.visee + (jumelle ? Math.PI : 0);
    }
    entaille.setPosition(scene.joueur.x, scene.joueur.y).setRotation(entaille.direction);
    // L’arc est dessiné de haut en bas. Il se retourne quand la lame frappe dans l’autre sens.
    entaille.setFlipY(scene.sensCoup < 0);
    entaille.setScale(2 * grandeur);
    // La deuxième ligne de la planche contient les entailles rouges de la rage.
    entaille.setTexture(image, numero + (scene.rage ? 8 : 0)).setVisible(true);
  }
}
