// L’Ouvrier de Fer : la machine que le joueur pilote en phase 2. Ce fichier règle ses commandes, sa chaleur et son tableau de bord.
// Il frappe automatiquement la cible la plus proche à portée. x et y sont la place de ses pieds.
const OUVRIER = { vitesse: 205, gauche: -950, droite: 950, haut: -262, bas: 486, demiX: 60 };

// Chaque geste : sa durée, l’instant où il porte (en millisecondes), sa chaleur et le premier dessin de sa ligne.
const OUVRIER_GESTES = {
  poing: { duree: 470, porte: 190, chaleur: 0, dessins: [24, 25, 26, 27, 28, 29, 30, 31] },
  prise: { duree: 330, porte: 130, chaleur: 3, dessins: [40, 41, 41, 42] },
  lancer: { duree: 340, porte: 130, chaleur: 5, dessins: [43, 44, 45, 45] },
  marteau: { duree: 980, porte: 610, chaleur: 22, dessins: [32, 33, 34, 35, 35, 36, 37, 38, 38, 39] },
  vapeur: { duree: 270, porte: 0, chaleur: 16, dessins: [46, 47] },
};
const OUVRIER_ZONE = { poingLoin: 128, poingX: 108, poingY: 82, priseX: 122, priseY: 104, marteau: 285, vapeur: 105 }; // Portée de chaque geste, en pixels du monde.
const OUVRIER_CHALEUR = { maximum: 100, bouclier: 12, pare: 5, repos: 450, perte: 17, surchauffe: 2600, faiblesse: 1.5 };
const OUVRIER_VAPEUR = 1150; // Vitesse de la propulsion, en pixels par seconde.
const OUVRIER_COMMANDES = ["poing", "prise", "vapeur", "marteau", "bouclier"];

function creerOuvrier(scene, boss) {
  // Pose la machine dans la halle et branche ses commandes.
  const image = scene.add.image(0, 0, "fonderie-mecha", 16).setOrigin(104 / 240, 200 / 210).setScale(2).setDepth(1.5);
  boss.ouvrier = {
    repere: scene.add.graphics().setDepth(4.05),
    image, x: 0, y: 250, sens: 1, vise: 0, geste: null, temps: 0, faitPorter: false, marche: 0, avance: 0, chaleur: 0, calme: 0, surchauffe: 0,
    bouclier: false, choc: 0, charge: null, elanX: 0, elanY: 0, clicGauche: false, clicDroit: false, tableau: null,
  };
  boss.aBord = true;
  // Ces touches ne servent qu’à la machine. Phaser les oublie quand on la quitte.
  boss.touchesOuvrier = scene.input.keyboard.addKeys("A,E,SPACE");
  boss.sansMenu = (evenement) => evenement.preventDefault(); // Le clic droit ne doit pas ouvrir le menu du navigateur.
  scene.game.canvas.addEventListener("contextmenu", boss.sansMenu);
  // Le corps du joueur est derrière le décor tant qu’il pilote : ses armes sont rangées par la même occasion.
  boss.marionnette = { image: 7, profondeur: -9 };
  document.getElementById("partie").classList.add("aux-commandes");
  creerTableauOuvrier(scene, boss);
}

function creerTableauOuvrier(scene, boss) {
  // Le tableau de bord : une plaque par commande et la jauge de chaleur, en bas de l’écran.
  const tableau = { plaques: [], cadre: scene.add.container(0, 0).setScrollFactor(0).setDepth(20) };
  const jauge = scene.add.image(0, -132, "fonderie-jauge").setScale(2);
  tableau.chaleur = scene.add.graphics();
  tableau.cadre.add([jauge, tableau.chaleur]);
  const lettres = ["", "", "Espace", "A", "E"];
  for (let i = 0; i < 5; i++) {
    const plaque = scene.add.image(-152 + 76 * i, -58, "fonderie-commandes", i).setScale(2);
    const lettre = scene.add.text(plaque.x, -26, lettres[i], { font: '22px "Jersey 10", monospace', color: "#181335", backgroundColor: lettres[i] ? "#fff1ba" : undefined, padding: { x: 5, y: 0 } }).setOrigin(0.5);
    tableau.cadre.add([plaque, lettre]);
    tableau.plaques.push(plaque);
  }
  boss.ouvrier.tableau = tableau;
}

function dessinerTableauOuvrier(scene, boss) {
  // Place le tableau et remplit la jauge. En surchauffe, elle clignote et les plaques s’éteignent.
  const { tableau, chaleur, surchauffe, geste, bouclier } = boss.ouvrier;
  const { width, height } = scene.scale;
  tableau.cadre.setPosition(width / 2, height - 6).setVisible(!boss.cinematique).setScale(Math.min(1, width / 460));
  const part = surchauffe > 0 ? surchauffe / OUVRIER_CHALEUR.surchauffe : chaleur / OUVRIER_CHALEUR.maximum;
  const clignote = Math.floor(boss.age / 90) % 2 === 0;
  let couleur = 0xffdb62;
  if (part > 0.5) couleur = 0xffa328;
  if (part > 0.78) couleur = clignote ? 0xee6a16 : 0xfff4b4;
  if (surchauffe > 0) couleur = clignote ? 0xc8261e : 0xff8a5c;
  tableau.chaleur.clear();
  tableau.chaleur.fillStyle(couleur, 1).fillRect(-146, -142, 2 * Math.round(162 * part), 20);
  tableau.chaleur.fillStyle(0xffffff, 0.35).fillRect(-146, -142, 2 * Math.round(162 * part), 4);
  for (let i = 0; i < 5; i++) {
    const nom = OUVRIER_COMMANDES[i];
    const active = geste === nom || (nom === "bouclier" && bouclier) || (nom === "prise" && geste === "lancer");
    tableau.plaques[i].setTint(surchauffe > 0 ? 0x5a6478 : active ? 0xffd27a : 0xffffff);
  }
}

function avancerOuvrier(scene, boss, delta, temps) {
  // Lit les commandes, déplace la machine et choisit son dessin.
  const { ouvrier } = boss;
  ouvrier.temps += delta;
  ouvrier.calme += delta;
  ouvrier.choc = Math.max(0, ouvrier.choc - delta);
  viserOuvrier(scene, boss);
  if (boss.cinematique) {
    ouvrier.bouclier = false;
    if (ouvrier.geste) finirGeste(ouvrier);
  } else commanderOuvrier(scene, boss, delta);
  if (ouvrier.geste) avancerGeste(scene, boss, delta, temps);
  deplacerOuvrier(scene, boss, delta);
  porterCharge(ouvrier);
  dessinerOuvrier(scene, boss, delta);
  dessinerTableauOuvrier(scene, boss);
}

function viserOuvrier(scene, boss, prise = false) {
  // Comme l’épée du joueur, le poing choisit la cible la plus proche à portée.
  const { ouvrier, halle } = boss;
  if (ouvrier.geste) return;
  const marche = lireDirection(scene.touches);
  const cibles = prise ? [...halle.ennemis, ...halle.objets, ...halle.tirs] : [...halle.ennemis, ...halle.verins, ...halle.mains];
  let distance = Infinity;
  ouvrier.cibleProche = false;
  if (marche.x || marche.y) ouvrier.vise = Math.atan2(marche.y, marche.x);
  for (const cible of cibles) {
    if (cible.pv <= 0 || cible.etat === "porte" || cible.etat === "tombe" || cible.etat === "vole") continue;
    if (prise && cible.sorte === "tourelle") continue;
    const main = halle.mains.includes(cible);
    if (main && cible.etat !== "sol") continue;
    const dx = cible.x - ouvrier.x;
    const dy = cible.y - ouvrier.y;
    const loin = Math.hypot(dx, dy);
    if (loin >= distance) continue;
    const vise = Math.atan2(dy / 0.7, dx);
    const verin = halle.verins.includes(cible);
    const largeur = prise ? OUVRIER_ZONE.priseX : OUVRIER_ZONE.poingX + (main ? 20 : verin ? -20 : 0);
    const hauteur = prise ? OUVRIER_ZONE.priseY : OUVRIER_ZONE.poingY + (main ? 20 : verin ? -10 : 0);
    if (!ouvrier.charge && !dansLaZone({ x: ouvrier.x, y: ouvrier.y, vise }, cible, largeur, hauteur)) continue;
    distance = loin;
    ouvrier.vise = vise;
    ouvrier.cibleProche = true;
  }
  if (Math.abs(Math.cos(ouvrier.vise)) > 0.38) ouvrier.sens = Math.sign(Math.cos(ouvrier.vise));
}

function commanderOuvrier(scene, boss, delta) {
  // Transforme la souris et les touches en gestes. Une machine en surchauffe n’obéit plus.
  const { ouvrier } = boss;
  const { activePointer } = scene.input;
  const gauche = activePointer.leftButtonDown();
  const droit = activePointer.rightButtonDown();
  const clicDroit = droit && !ouvrier.clicDroit;
  ouvrier.clicDroit = droit;
  if (ouvrier.surchauffe > 0) {
    refroidirSurchauffe(scene, boss, delta);
    return;
  }
  const { A, E, SPACE } = boss.touchesOuvrier;
  const marteau = Phaser.Input.Keyboard.JustDown(A);
  const vapeur = Phaser.Input.Keyboard.JustDown(SPACE);
  // Les commandes du pilote peuvent interrompre un coup automatique.
  if (ouvrier.geste === "poing" && ouvrier.autoPoing && (vapeur || marteau || clicDroit || E.isDown)) finirGeste(ouvrier);
  if (!ouvrier.geste) {
    if (clicDroit && !ouvrier.charge) viserOuvrier(scene, boss, true);
    if (vapeur) lancerVapeur(scene, boss);
    else if (marteau && !ouvrier.charge) lancerGeste(scene, boss, "marteau");
    else if (clicDroit) lancerGeste(scene, boss, ouvrier.charge ? "lancer" : "prise");
    else if (gauche && ouvrier.charge) lancerGeste(scene, boss, "lancer");
    else if (!ouvrier.charge && !E.isDown && (gauche || ouvrier.cibleProche)) {
      ouvrier.autoPoing = !gauche;
      lancerGeste(scene, boss, "poing");
    }
  }
  const voulait = ouvrier.bouclier;
  ouvrier.bouclier = E.isDown && !ouvrier.geste && !ouvrier.charge && ouvrier.surchauffe <= 0;
  if (ouvrier.bouclier && !voulait) scene.sonCombat?.("fonderieBouclier");
  if (ouvrier.bouclier) chaufferOuvrier(scene, boss, OUVRIER_CHALEUR.bouclier * delta / 1000);
  else if ((!ouvrier.geste || ouvrier.geste === "poing") && ouvrier.calme > OUVRIER_CHALEUR.repos) {
    ouvrier.chaleur = Math.max(0, ouvrier.chaleur - OUVRIER_CHALEUR.perte * delta / 1000);
  }
}

function chaufferOuvrier(scene, boss, chaleur) {
  // Ajoute de la chaleur. À fond, les joints rougissent et la machine s’arrête.
  const { ouvrier } = boss;
  ouvrier.calme = 0;
  ouvrier.chaleur += chaleur;
  if (ouvrier.chaleur < OUVRIER_CHALEUR.maximum || ouvrier.surchauffe > 0) return;
  ouvrier.surchauffe = OUVRIER_CHALEUR.surchauffe;
  ouvrier.bouclier = false;
  scene.sonCombat?.("fonderieSurchauffe");
}

function refroidirSurchauffe(scene, boss, delta) {
  // La vapeur s’échappe de partout. Ensuite, la machine repart à froid.
  const { ouvrier } = boss;
  ouvrier.surchauffe = Math.max(0, ouvrier.surchauffe - delta);
  ouvrier.bouclier = false;
  if (Math.floor(ouvrier.surchauffe / 170) !== Math.floor((ouvrier.surchauffe + delta) / 170)) {
    ajouterVapeur(scene, boss, ouvrier.x + 90 * (Math.random() - 0.5), ouvrier.y - 90 - 110 * Math.random(), 1.6);
  }
  if (ouvrier.surchauffe === 0) ouvrier.chaleur = 0;
}

function lancerGeste(scene, boss, nom) {
  // Commence un geste. Son effet arrive plus tard, à l’instant où il porte.
  const { ouvrier } = boss;
  ouvrier.geste = nom;
  ouvrier.temps = 0;
  ouvrier.faitPorter = false;
  const chaleur = OUVRIER_GESTES[nom].chaleur;
  if (chaleur > 0) chaufferOuvrier(scene, boss, chaleur);
  if (nom === "poing" || nom === "marteau") scene.sonCombat?.("fonderiePoingArme", nom === "marteau" ? 0.6 : 1);
}

function lancerVapeur(scene, boss) {
  // Un jet de vapeur la pousse dans la direction de marche, ou droit devant elle.
  const { ouvrier } = boss;
  const { x, y } = lireDirection(scene.touches);
  const longueur = Math.hypot(x, y);
  ouvrier.elanX = longueur ? x / longueur : Math.cos(ouvrier.vise);
  ouvrier.elanY = longueur ? y / longueur : Math.sin(ouvrier.vise);
  ouvrier.vise = Math.atan2(ouvrier.elanY, ouvrier.elanX);
  if (ouvrier.elanX) ouvrier.sens = Math.sign(ouvrier.elanX);
  lancerGeste(scene, boss, "vapeur");
  for (let i = 0; i < 3; i++) ajouterVapeur(scene, boss, ouvrier.x - ouvrier.elanX * (50 + 40 * i), ouvrier.y - 40 - 40 * i - ouvrier.elanY * 40, 1.8);
  scene.sonCombat?.("fonderiePropulsion");
}

function finirGeste(ouvrier) {
  // Rend la main au pilote.
  ouvrier.geste = null;
  ouvrier.temps = 0;
}

function avancerGeste(scene, boss, delta, temps) {
  // Fait porter le geste une seule fois, au bon moment. La propulsion bouscule pendant tout son trajet.
  const { ouvrier } = boss;
  const geste = OUVRIER_GESTES[ouvrier.geste];
  if (ouvrier.geste === "vapeur") bousculerEnnemis(scene, boss, temps);
  else if (!ouvrier.faitPorter && ouvrier.temps >= geste.porte) {
    ouvrier.faitPorter = true;
    if (ouvrier.geste === "poing") donnerPoing(scene, boss);
    else if (ouvrier.geste === "marteau") frapperMarteau(scene, boss);
    else if (ouvrier.geste === "prise") saisirDevant(scene, boss);
    else lancerCharge(scene, boss);
  }
  if (ouvrier.temps >= geste.duree) finirGeste(ouvrier);
}

function devantOuvrier(ouvrier, distance) {
  // Point au sol commun au dessin, à la frappe et au lancer.
  return {
    x: ouvrier.x + Math.cos(ouvrier.vise) * distance,
    y: ouvrier.y + Math.sin(ouvrier.vise) * distance * 0.7,
  };
}

function dansLaZone(ouvrier, cible, demiX, demiY) {
  // Une cible doit être du bon côté du pilote et à portée de son bras.
  const milieu = devantOuvrier(ouvrier, OUVRIER_ZONE.poingLoin);
  const avance = (cible.x - ouvrier.x) * Math.cos(ouvrier.vise) + (cible.y - ouvrier.y) * Math.sin(ouvrier.vise) / 0.7;
  if (avance < -8) return false;
  const large = demiX + (cible.demiX || 0);
  const haut = demiY + (cible.demiY || 0);
  return Math.abs(cible.x - milieu.x) < large && Math.abs(cible.y - milieu.y) < haut;
}

function donnerPoing(scene, boss) {
  // Tout ce qui est devant le poing part dans la direction visée. Un vérin encaisse.
  const { ouvrier, halle } = boss;
  const { poingX, poingY } = OUVRIER_ZONE;
  const impact = devantOuvrier(ouvrier, OUVRIER_ZONE.poingLoin);
  let touche = false;
  for (const ennemi of [...halle.ennemis]) {
    if (ennemi.etat === "vole" || !dansLaZone(ouvrier, ennemi, poingX, poingY)) continue;
    frapperEnnemi(scene, boss, ennemi, 1, ouvrier.vise, "poing");
    touche = true;
  }
  for (const objet of [...halle.objets]) {
    if (objet.etat !== "pose" || !dansLaZone(ouvrier, objet, poingX, poingY)) continue;
    projeter(objet, ouvrier.vise, 820, 130);
    touche = true;
  }
  for (const verin of halle.verins) {
    if (verin.pv <= 0 || !dansLaZone(ouvrier, verin, poingX - 20, poingY - 10)) continue;
    blesserVerin(scene, boss, verin, 1, impact.x, impact.y - 90);
    touche = true;
  }
  for (const main of halle.mains) {
    if (main.etat !== "sol" || !dansLaZone(ouvrier, main, poingX + 20, poingY + 20)) continue;
    repousserMain(scene, boss, main);
    touche = true;
  }
  scene.sonCombat?.(touche ? "fonderiePoing" : "fonderieLevier", 0.92 + 0.16 * Math.random());
  if (!touche) return;
  boss.gel = 55;
  scene.cameras.main.shake(130, 0.007);
  semerGrains(boss, impact.x, impact.y - 80, 18, { angle: ouvrier.vise, ouverture: 1.6, force: 520, gravite: 600, duree: 380, couleurs: FONDERIE_ACIER });
}

function frapperMarteau(scene, boss) {
  // Les deux bras s’abattent : une couronne de dalles se soulève et balaie tout autour.
  const { ouvrier, halle } = boss;
  const { x, y } = devantOuvrier(ouvrier, 90);
  const proche = (cible) => Math.hypot(cible.x - x, (cible.y - y) / 0.62) < OUVRIER_ZONE.marteau + (cible.demiX || 0) * 0.5;
  for (const ennemi of [...halle.ennemis]) {
    if (ennemi.etat !== "vole" && proche(ennemi)) frapperEnnemi(scene, boss, ennemi, 3, Math.atan2(ennemi.y - y, ennemi.x - x), "marteau");
  }
  for (const objet of [...halle.objets]) if (objet.etat === "pose" && proche(objet)) projeter(objet, Math.atan2(objet.y - y, objet.x - x), 560, 260);
  for (const verin of halle.verins) if (verin.pv > 0 && proche(verin)) blesserVerin(scene, boss, verin, 3, verin.x, verin.y - 90);
  for (const main of halle.mains) if (main.etat === "sol" && proche(main)) repousserMain(scene, boss, main);
  for (const tir of [...halle.tirs]) if (proche(tir)) retirerTir(boss, tir);
  ajouterOnde(scene, boss, x, y);
  boss.gel = 90;
  scene.cameras.main.shake(420, 0.018);
  scene.sonCombat?.("fonderieMarteau");
  semerGrains(boss, x, y - 10, 46, { angle: -Math.PI / 2, ouverture: 2.6, force: 560, gravite: 900, duree: 800, taille: 8, couleurs: [0x5d7f8a, 0x384048, 0x94b2b4, 0xffa328] });
}

function bousculerEnnemis(scene, boss, temps) {
  // La propulsion renverse les petits. Le garde et la tourelle, trop lourds, tiennent bon.
  const { ouvrier, halle } = boss;
  for (const ennemi of [...halle.ennemis]) {
    if (ennemi.etat === "vole" || temps < ennemi.bouscule || Math.hypot(ennemi.x - ouvrier.x, ennemi.y - ouvrier.y) > OUVRIER_ZONE.vapeur) continue;
    ennemi.bouscule = temps + 600;
    if (ennemi.sorte === "garde" || ennemi.sorte === "tourelle") continue;
    frapperEnnemi(scene, boss, ennemi, 1, Math.atan2(ouvrier.elanY, ouvrier.elanX), "vapeur");
  }
}

function saisirDevant(scene, boss) {
  // La pince attrape le plus proche : un robot, un objet du décor, ou même un boulet en vol.
  const { ouvrier, halle } = boss;
  const { priseX, priseY } = OUVRIER_ZONE;
  let choix = null;
  let loin = Infinity;
  for (const cible of [...halle.ennemis, ...halle.objets, ...halle.tirs]) {
    if (cible.sorte === "tourelle" || cible.etat === "tombe" || !dansLaZone(ouvrier, cible, priseX, priseY)) continue;
    const distance = Math.hypot(cible.x - ouvrier.x, cible.y - ouvrier.y);
    if (distance < loin) {
      loin = distance;
      choix = cible;
    }
  }
  scene.sonCombat?.("fonderieSaisie", choix ? 1 : 1.4);
  if (!choix) return;
  choix.etat = "porte";
  choix.temps = 0;
  ouvrier.charge = choix;
}

function porterCharge(ouvrier) {
  // Garde la charge entre les doigts de la pince, au-dessus de la tête.
  const { charge } = ouvrier;
  if (!charge) return;
  const main = devantOuvrier(ouvrier, 46);
  charge.x = main.x;
  charge.y = main.y;
  charge.hauteur = 262 + (ouvrier.geste === "prise" ? -180 * (1 - Math.min(1, ouvrier.temps / 300)) : 0);
}

function lancerCharge(scene, boss) {
  // Projette la charge vers la cible. Elle fait mal à tout ce qu’elle rencontre.
  const { ouvrier } = boss;
  const { charge } = ouvrier;
  ouvrier.charge = null;
  if (!charge) return;
  const depart = devantOuvrier(ouvrier, 70);
  charge.x = depart.x;
  charge.y = depart.y;
  charge.hauteur = 150;
  charge.lance = true;
  projeter(charge, ouvrier.vise, 1080, 60);
  scene.sonCombat?.("fonderiePropulsion", 1.5);
}

function deplacerOuvrier(scene, boss, delta) {
  // Marche lourde, ralentie par le bouclier, les gestes et la surchauffe. Les vérins lui barrent la route.
  const { ouvrier, halle } = boss;
  let dx = 0;
  let dy = 0;
  let vitesse = OUVRIER.vitesse;
  if (ouvrier.geste === "vapeur") {
    dx = ouvrier.elanX;
    dy = ouvrier.elanY;
    vitesse = OUVRIER_VAPEUR;
  } else if (!boss.cinematique) {
    const direction = lireDirection(scene.touches);
    const longueur = Math.hypot(direction.x, direction.y) || 1;
    dx = direction.x / longueur;
    dy = direction.y / longueur;
    if (ouvrier.surchauffe > 0 || ouvrier.bouclier) vitesse *= 0.42;
    else if (ouvrier.geste === "marteau") vitesse *= 0.12;
    else if (ouvrier.geste) vitesse *= 0.5;
  }
  const pas = vitesse * delta / 1000;
  ouvrier.avance = dx || dy ? pas : 0;
  // Reculer face à l’ennemi fait défiler la marche à l’envers.
  const recul = dx * Math.cos(ouvrier.vise) + dy * Math.sin(ouvrier.vise) < -0.1;
  ouvrier.marche += (recul ? -1 : 1) * ouvrier.avance;
  ouvrier.x = Math.max(OUVRIER.gauche, Math.min(OUVRIER.droite, ouvrier.x + dx * pas));
  ouvrier.y = Math.max(OUVRIER.haut, Math.min(OUVRIER.bas, ouvrier.y + 0.8 * dy * pas));
  for (const verin of halle.verins) {
    const large = verin.demiX + OUVRIER.demiX;
    const manqueX = large - Math.abs(ouvrier.x - verin.x);
    const manqueY = verin.demiY + 18 - Math.abs(ouvrier.y - verin.y);
    if (manqueX <= 0 || manqueY <= 0) continue;
    if (manqueX < manqueY) ouvrier.x += Math.sign(ouvrier.x - verin.x || 1) * manqueX;
    else ouvrier.y += Math.sign(ouvrier.y - verin.y || 1) * manqueY;
  }
  // Le joueur suit sa machine : la caméra, les dégâts et la mort restent ceux du jeu.
  scene.joueur.setPosition(ouvrier.x, ouvrier.y - FONDERIE_SALLE.pied);
  scene.joueur.marcheX = scene.joueur.marcheY = 0;
}

function dessinOuvrier(ouvrier) {
  // Choisit l’image de la machine selon ce qu’elle fait.
  const { geste, temps, charge, surchauffe, bouclier, choc, avance } = ouvrier;
  if (geste) {
    const { dessins, duree } = OUVRIER_GESTES[geste];
    return dessins[Math.min(dessins.length - 1, Math.floor(temps / duree * dessins.length))];
  }
  if (surchauffe > 0) return 20 + Math.floor(temps / 130) % 4;
  if (bouclier) return (choc > 0 ? 50 : 48) + Math.floor(temps / 200) % 2;
  const pas = ((Math.floor(ouvrier.marche / 21) % 8) + 8) % 8;
  if (charge) return 8 + (avance ? pas : 0);
  return avance ? pas : 16 + Math.floor(temps / 190) % 4;
}

function poseOuvrier(ouvrier) {
  // Huit directions autour des mêmes pieds. Chaque nouvelle planche contient 52 poses droites puis 52 de trois quarts.
  const secteur = Math.abs(Math.round(ouvrier.vise * 4 / Math.PI));
  const dessin = dessinOuvrier(ouvrier);
  if (secteur === 0 || secteur === 4) {
    return { cle: "fonderie-mecha", dessin, axe: (ouvrier.sens < 0 ? 136 : 104) / 240, pied: 200 / 210, miroir: ouvrier.sens < 0 };
  }
  const cle = ouvrier.vise > 0 ? "fonderie-mecha-face" : "fonderie-mecha-dos";
  const biais = secteur !== 2;
  return { cle, dessin: dessin + (biais ? 52 : 0), axe: 0.5, pied: 200 / 264, miroir: biais && ouvrier.sens < 0 };
}

function dessinerViseeOuvrier(boss) {
  // La flèche indique la direction du coup. Elle s’allume quand le poing peut toucher une cible.
  const { ouvrier, halle } = boss;
  const dessin = ouvrier.repere.clear();
  if (boss.cinematique || ouvrier.surchauffe || ouvrier.geste === "vapeur") return;
  const { poingX, poingY } = OUVRIER_ZONE;
  const pret = halle.verins.some((v) => v.pv > 0 && dansLaZone(ouvrier, v, poingX - 20, poingY - 10))
    || halle.ennemis.some((e) => e.etat !== "vole" && e.etat !== "porte" && dansLaZone(ouvrier, e, poingX, poingY))
    || halle.objets.some((o) => o.etat === "pose" && dansLaZone(ouvrier, o, poingX, poingY));
  const pointe = devantOuvrier(ouvrier, OUVRIER_ZONE.poingLoin);
  const base = devantOuvrier(ouvrier, OUVRIER_ZONE.poingLoin - 20);
  // À hauteur du poing, la flèche reste visible au-dessus de la jauge de chaleur.
  pointe.y -= 80;
  base.y -= 80;
  const dx = Math.sin(ouvrier.vise) * 16;
  const dy = Math.cos(ouvrier.vise) * 12;
  const points = [{ x: base.x + dx, y: base.y - dy }, pointe, { x: base.x - dx, y: base.y + dy }];
  dessin.lineStyle(10, 0x090c16, 0.85).strokePoints(points);
  dessin.lineStyle(5, pret ? 0xffdb62 : 0xb8ccd0, 1).strokePoints(points);
}

function dessinerOuvrier(scene, boss, delta) {
  // Place l’image, l’ombre et la vapeur de la chaudière. Ses pas font trembler le sol.
  const { ouvrier } = boss;
  const pose = poseOuvrier(ouvrier);
  ouvrier.image.setPosition(2 * Math.round(ouvrier.x / 2), 2 * Math.round(ouvrier.y / 2));
  ouvrier.image.setTexture(pose.cle, pose.dessin).setFlipX(pose.miroir).setOrigin(pose.axe, pose.pied);
  dessinerViseeOuvrier(boss);
  const rouge = ouvrier.surchauffe > 0 && Math.floor(boss.age / 110) % 2 === 0;
  ouvrier.image.setTint(rouge ? 0xff9a78 : 0xffffff);
  boss.ombre.fillStyle(0x05070c, 0.5);
  boss.ombre.fillEllipse(ouvrier.x, ouvrier.y + 2, 190, 52);
  const pied = Math.floor(ouvrier.marche / 84);
  if (ouvrier.avance && !ouvrier.geste && pied !== ouvrier.pied) {
    scene.sonCombat?.("fonderiePas", 0.9 + 0.2 * Math.random());
    semerGrains(boss, ouvrier.x, ouvrier.y, 4, { angle: -Math.PI / 2, ouverture: 2.4, force: 120, gravite: 300, duree: 260, taille: 5, couleurs: [0x5d7f8a, 0x384048] });
  }
  ouvrier.pied = pied;
  if (Math.random() < delta / 420) {
    const cheminee = devantOuvrier(ouvrier, -58);
    ajouterVapeur(scene, boss, cheminee.x, cheminee.y - 244, 1);
  }
}

function blesserOuvrier(scene, boss, degats, source, temps) {
  // Le bouclier arrête ce qui vient de face. En surchauffe, la machine encaisse moitié plus. Renvoie « pare », « touche » ou « rien ».
  const { ouvrier } = boss;
  if (boss.cinematique || ouvrier.geste === "vapeur") return "rien";
  const deFace = (source.x - ouvrier.x) * Math.cos(ouvrier.vise) + (source.y - ouvrier.y) * Math.sin(ouvrier.vise) / 0.7 >= -8;
  if (ouvrier.bouclier && deFace) {
    ouvrier.choc = 220;
    chaufferOuvrier(scene, boss, OUVRIER_CHALEUR.pare);
    scene.sonCombat?.("fonderiePare", 0.92 + 0.16 * Math.random());
    const parade = devantOuvrier(ouvrier, 120);
    semerGrains(boss, parade.x, parade.y - 130, 14, { angle: ouvrier.vise, ouverture: 2, force: 420, gravite: 500, duree: 340, couleurs: FONDERIE_ACIER });
    return "pare";
  }
  const total = degats * (ouvrier.surchauffe > 0 ? OUVRIER_CHALEUR.faiblesse : 1);
  return blesserParFonderie(scene, boss, total, source.x, source.y, temps) ? "touche" : "rien";
}

function mourirEnOuvrier(scene, boss) {
  // La machine tombe en panne et explose. Son pilote apparaît devant l’épave, pour la chute habituelle du jeu.
  const { ouvrier } = boss;
  ouvrier.repere.clear();
  ouvrier.image.setFrame(ouvrier.image.frame.name >= 52 ? 75 : 23).setTint(0x4a4f5c).setDepth(0.6);
  ouvrier.tableau.cadre.setVisible(false);
  boss.dessin.clear();
  for (const effet of boss.halle.effets) effet.image.setVisible(false);
  const boum = scene.add.image(ouvrier.x, ouvrier.y - 110, "fonderie-boum", 0).setOrigin(0.5, 118 / 190).setScale(2).setDepth(0.7);
  // Le combat est arrêté : cette explosion avance avec son propre chronomètre.
  scene.tweens.addCounter({ from: 0, to: 14, duration: 1200, onUpdate: (compteur) => boum.setFrame(Math.round(compteur.getValue())), onComplete: () => boum.destroy() });
  scene.sonCombat?.("fonderieGrandBoum");
}

function quitterOuvrier(scene, boss) {
  // Rend au joueur son corps, ses armes et ses touches.
  const { ouvrier } = boss;
  boss.aBord = false;
  boss.marionnette = null;
  ouvrier.image.destroy();
  ouvrier.repere.destroy();
  ouvrier.tableau.cadre.destroy();
  boss.ouvrier = null;
  scene.input.keyboard.removeKey("A");
  scene.input.keyboard.removeKey("E");
  scene.game.canvas.removeEventListener("contextmenu", boss.sansMenu);
  document.getElementById("partie").classList.remove("aux-commandes");
}
