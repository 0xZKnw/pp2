// La surcharge, en phase 3 : le Cœur domine un lac de métal fondu. Le joueur ferme quatre vannes sur des passerelles suspendues.
// Le Cœur ne peut pas être blessé. Chaque vanne fermée le rend plus violent. Le centre du monde est au milieu de la salle.
const PUITS = { tuileX: 160, tuileY: 120, colonnes: 13, haut: -190, mur: -660, coeurY: -400, bas: 640, marge: 12 };
// # : passerelle solide. 1 à 4 : passerelle qui porte une vanne. Lettres : groupes qui peuvent s’effondrer.
const PUITS_PLAN = [
  ".1#aaa#AAA#2.",
  ".##...#...##.",
  ".##bb###BB##.",
  ".##bb###BB##.",
  ".##...#...##.",
  ".3#ddd#DDD#4.",
];
// Durée : temps à passer devant une vanne pour la fermer, en millisecondes.
// Le rayon reste plus petit que celui d’une éruption : une esquive ne ramène jamais le joueur dans le feu.
const VANNE = { duree: 3000, rayon: 70, devant: 34 };
const COEUR_BATTEMENTS = [1150, 980, 820, 660]; // Durée d’un battement selon le nombre de vannes fermées.
const COEUR_DESSINS = [0, 60, 120, 190, 280, 390, 520, 680]; // Début de chaque dessin du battement.

// Rythme de chaque attaque selon le nombre de vannes fermées. Zéro : elle n’existe pas encore.
const COEUR_RYTHMES = {
  eruption: [2500, 2300, 2100, 1900], artere: [6800, 5900, 5200, 4600], jet: [0, 3700, 3500, 3300], pulsation: [0, 0, 0, 5600],
};
const COEUR_ERUPTION = { alerte: 1050, active: 420, fin: 420, rayon: 78, nombre: [1, 2, 2, 3] };
const COEUR_ARTERE = { alerte: 1050, frappe: 110, sol: 430, retour: 430, longueur: 392, demiY: 36 };
const COEUR_JET = { alerte: 950, active: 750, demiX: 36, haut: 292, nombre: 4 };
const COEUR_JETS = [[-400, -78], [400, -78], [-400, 282], [400, 282], [-400, 522], [400, 522], [-720, 160], [720, 160], [0, 40], [0, 400]];
const COEUR_PULSATION = { alerte: 1100, vitesse: 430, demi: 24, fin: 1500 };
const COEUR_EFFONDREMENT = { alerte: 2600, chute: 700 };
const PUITS_ENTREE = { coeur: 1700, vanne: 3000, fin: 3900 };
const COEUR_SILENCE = { battement: 1000, alarme: 1900, noir: 3700, fin: 4400 };

function creerPuits(scene, boss) {
  // Construit la salle du Cœur : lac de métal fondu, puits, passerelles et vannes.
  const coeur = { images: [], tuiles: [], vannes: [], attaques: [], fermees: 0, temps: 0, battement: 0, prochaines: { eruption: 1600, artere: 4200, jet: 1200, pulsation: 1500 }, avant: null, niveau: 0, tourne: 0 };
  boss.coeur = coeur;
  const garder = (objet, profondeur) => {
    // Agrandit un dessin deux fois et le retient pour le ménage.
    coeur.images.push(objet.setScale(2).setDepth(profondeur));
    return objet;
  };
  coeur.lac = garder(scene.add.tileSprite(0, 200, 2560, 1000, "fonderie-fonte", 0), -2.9);
  garder(scene.add.rectangle(0, PUITS.mur + 524, 2560, 1000, 0x05060b).setOrigin(0.5, 1), -2.85);
  garder(scene.add.image(0, PUITS.mur, "fonderie-puits").setOrigin(0.5, 0), -2.8);
  coeur.image = garder(scene.add.image(0, PUITS.coeurY, "fonderie-coeur", 0).setOrigin(0.5, 118 / 260), -2.7);
  for (let rang = 0; rang < PUITS_PLAN.length; rang++) {
    for (let colonne = 0; colonne < PUITS.colonnes; colonne++) {
      const signe = PUITS_PLAN[rang][colonne];
      if (signe === ".") continue;
      const place = placeTuile(colonne, rang);
      const modele = (colonne * 5 + rang * 3) % 4;
      const image = garder(scene.add.image(place.x, place.y - PUITS.tuileY / 2, "fonderie-dalles", 3 * modele).setOrigin(0.5, 0), -2.5 + rang / 1000);
      coeur.tuiles.push({ ...place, colonne, rang, groupe: /[a-z]/i.test(signe) ? signe : "", modele, image, etat: "solide", temps: 0 });
      if (/[1-4]/.test(signe)) {
        const vanne = garder(scene.add.image(place.x, place.y - 26, "fonderie-vanne", 0).setOrigin(0.5, 98 / 104), 0);
        coeur.vannes.push({ x: place.x, y: place.y - 26, image: vanne, avance: 0, fermee: false, repere: scene.add.image(0, 0, "fonderie-repere").setScale(2).setScrollFactor(0).setDepth(18), fleche: scene.add.image(0, 0, "fonderie-fleche").setScale(2).setScrollFactor(0).setDepth(18) });
        dessinerRepereVanne(scene, coeur.vannes.at(-1));
      }
    }
  }
  coeur.marques = scene.add.graphics().setDepth(4.3);
  scene.prairie.setVisible(false);
  scene.cameras.main.setBackgroundColor(0x05060b);
}

function placeTuile(colonne, rang) {
  // Centre d’une passerelle du plan, en pixels du monde.
  return { x: (colonne - 6) * PUITS.tuileX, y: PUITS.haut + (rang + 0.5) * PUITS.tuileY };
}

function tuileSous(coeur, x, y) {
  // Donne la passerelle encore debout sous ce point, ou undefined.
  return coeur.tuiles.find((tuile) => tuile.etat !== "vide" && Math.abs(x - tuile.x) <= PUITS.tuileX / 2 && Math.abs(y - tuile.y) <= PUITS.tuileY / 2);
}

function surPasserelle(coeur, x, y) {
  // Vrai si les deux pieds portent sur quelque chose.
  return Boolean(tuileSous(coeur, x - PUITS.marge, y) && tuileSous(coeur, x + PUITS.marge, y));
}

function groupesEffondrables(tuiles, nombre, protege, hasard = Math.random) {
  // Choisit des groupes à faire tomber sans jamais isoler une vanne ni le joueur. protege est la passerelle du joueur.
  const debout = tuiles.filter((tuile) => tuile.etat === "solide");
  const groupes = [...new Set(debout.map((tuile) => tuile.groupe).filter(Boolean))];
  const choisis = [];
  while (groupes.length && choisis.length < nombre) {
    const groupe = groupes.splice(Math.floor(hasard() * groupes.length), 1)[0];
    if (protege?.groupe === groupe) continue;
    const reste = debout.filter((tuile) => tuile.groupe !== groupe && !choisis.includes(tuile.groupe));
    if (passerellesReliees(reste)) choisis.push(groupe);
  }
  return choisis;
}

function passerellesReliees(tuiles) {
  // Vrai si on peut marcher de n’importe quelle passerelle à n’importe quelle autre.
  if (!tuiles.length) return false;
  const vues = [tuiles[0]];
  for (const tuile of vues) {
    for (const autre of tuiles) {
      const voisine = Math.abs(autre.colonne - tuile.colonne) + Math.abs(autre.rang - tuile.rang) === 1;
      if (voisine && !vues.includes(autre)) vues.push(autre);
    }
  }
  return vues.length === tuiles.length;
}

function avancerPuits(scene, boss, delta, temps) {
  // Fait vivre la salle, puis les attaques, puis retient le joueur sur les passerelles.
  const { coeur } = boss;
  coeur.temps += delta;
  animerPuits(scene, boss, delta);
  avancerTuiles(scene, boss, delta);
  if (!boss.cinematique) {
    preparerAttaquesCoeur(scene, boss, delta);
    avancerVannes(scene, boss, delta, temps);
  }
  for (const attaque of [...coeur.attaques]) {
    attaque.temps += delta;
    if (ATTAQUES_COEUR[attaque.sorte](scene, boss, attaque, delta, temps)) retirerAttaqueCoeur(coeur, attaque);
  }
  avancerBoumsFonderie(boss, delta);
  retenirSurPasserelles(scene, boss, temps);
}

function animerPuits(scene, boss, delta) {
  // Le lac coule, le Cœur bat, les braises montent. Chaque battement s’entend.
  const { coeur } = boss;
  coeur.lac.setFrame(Math.floor(coeur.temps / 420) % 4);
  coeur.lac.tilePositionX = Math.round(coeur.temps / 260);
  battreCoeurFonderie(scene, coeur, delta, COEUR_BATTEMENTS[Math.min(3, coeur.fermees)]);
  // Après la troisième vanne, le métal fondu monte et mange le bas des passerelles.
  const voulu = coeur.fermees >= 3 ? 1 : 0;
  coeur.niveau += Math.max(-delta / 2600, Math.min(delta / 2600, voulu - coeur.niveau));
  const visible = 84 - Math.round(18 * coeur.niveau);
  for (const tuile of coeur.tuiles) if (tuile.etat === "solide") tuile.image.setCrop(0, 0, 80, visible);
  if (Math.random() < delta / (110 - 25 * coeur.fermees)) {
    semerGrains(boss, 1100 * (2 * Math.random() - 1), -120 + 760 * Math.random(), 1, { angle: -Math.PI / 2, ouverture: 0.8, force: 110, duree: 1900, taille: 5, couleurs: FONDERIE_BRAISES });
  }
  boss.voileCouleur = 0xc02018;
  if (!boss.cinematique) boss.voileOpacite = coeur.fermees >= 3 ? 0.08 + 0.06 * Math.sin(coeur.temps / 300) : 0;
}

function battreCoeurFonderie(scene, coeur, delta, periode) {
  // Joue les huit dessins du battement, serrés ou étirés selon la vitesse du Cœur.
  coeur.battement += delta;
  if (coeur.battement >= periode) {
    coeur.battement %= periode;
    scene.sonCombat?.("fonderieBattement", Math.min(1.5, 1150 / periode));
  }
  const avance = coeur.battement / periode * 1150;
  let dessin = 0;
  while (dessin < 7 && avance >= COEUR_DESSINS[dessin + 1]) dessin++;
  coeur.image.setFrame(dessin);
}

function avancerTuiles(scene, boss, delta) {
  // Une passerelle condamnée se fend et tremble, puis tombe dans le métal fondu.
  for (const tuile of boss.coeur.tuiles) {
    if (tuile.etat === "solide" || tuile.etat === "vide") continue;
    tuile.temps += delta;
    if (tuile.etat === "fendue") {
      const tremble = Math.floor(tuile.temps / 60) % 2 * 2;
      tuile.image.setFrame(3 * tuile.modele + (tuile.temps > COEUR_EFFONDREMENT.alerte / 2 ? 2 : 1)).setX(tuile.x + tremble);
      if (tuile.temps < COEUR_EFFONDREMENT.alerte) continue;
      tuile.etat = "vide";
      tuile.temps = 0;
      scene.sonCombat?.("fonderieDalleTombe", 0.9 + 0.2 * Math.random());
      scene.tweens.add({ targets: tuile.image, y: "+=70", alpha: 0, duration: COEUR_EFFONDREMENT.chute, ease: "Quad.easeIn" });
      semerGrains(boss, tuile.x, tuile.y + 60, 16, { angle: -Math.PI / 2, ouverture: 1.5, force: 300, gravite: 700, duree: 800, taille: 7, couleurs: FONDERIE_BRAISES });
    }
  }
}

function effondrerPasserelles(scene, boss, nombre) {
  // Condamne des groupes entiers. Un chemin reste toujours ouvert vers chaque vanne.
  const { coeur } = boss;
  const { joueur } = scene;
  const choisis = groupesEffondrables(coeur.tuiles, nombre, tuileSous(coeur, joueur.x, joueur.y + FONDERIE_SALLE.pied));
  for (const tuile of coeur.tuiles) if (choisis.includes(tuile.groupe) && tuile.etat === "solide") tuile.etat = "fendue";
  if (choisis.length) scene.sonCombat?.("fonderieDalleCraque");
}

function avancerVannes(scene, boss, delta, temps) {
  // Immobile près d’une vanne, le joueur tourne la roue. S’il s’éloigne, elle garde sa position.
  const { coeur } = boss;
  const { joueur } = scene;
  const direction = lireDirection(scene.touches);
  const immobile = !direction.x && !direction.y && !joueur.enDash;
  const pied = joueur.y + FONDERIE_SALLE.pied;
  let tenue = null;
  coeur.marques.clear();
  for (const vanne of coeur.vannes) {
    vanne.image.setDepth(profondeurFonderie(scene, vanne.y));
    const pres = Math.hypot(joueur.x - vanne.x, pied - vanne.y - VANNE.devant) < VANNE.rayon;
    if (!vanne.fermee && pres && immobile) tenue = vanne;
    dessinerRepereVanne(scene, vanne);
    if (!vanne.fermee && (vanne.avance > 0 || pres)) dessinerAvanceVanne(coeur, vanne);
  }
  if (!tenue) {
    boss.marionnette = null;
    coeur.tourne = 0;
    return;
  }
  // Il se place face à la roue, puis la tourne à deux mains.
  const suite = 1 - Math.exp(-delta / 70);
  joueur.x += (tenue.x - joueur.x) * suite;
  joueur.y += (tenue.y + VANNE.devant - pied) * suite;
  coeur.tourne += delta;
  boss.marionnette = { planche: "fonderie-tourne", image: Math.floor(coeur.tourne / 105) % 8, profondeur: 1.6 };
  const avant = Math.floor(tenue.avance / 400);
  tenue.avance += delta;
  tenue.image.setFrame(Math.floor(tenue.avance / 70) % 8);
  if (Math.floor(tenue.avance / 400) !== avant) scene.sonCombat?.("fonderieVanne", 0.9 + 0.2 * tenue.avance / VANNE.duree);
  if (tenue.avance >= VANNE.duree) fermerVanne(scene, boss, tenue);
}

function dessinerAvanceVanne(coeur, vanne) {
  // Seize crans autour de la roue s’allument à mesure qu’elle se ferme.
  const allumes = Math.floor(16 * vanne.avance / VANNE.duree);
  for (let i = 0; i < 16; i++) {
    const angle = -Math.PI / 2 + i * Math.PI / 8;
    const x = 2 * Math.round((vanne.x + Math.cos(angle) * 74) / 2);
    const y = 2 * Math.round((vanne.y - 128 + Math.sin(angle) * 70) / 2);
    coeur.marques.fillStyle(0x05060b, 1).fillRect(x - 7, y - 7, 14, 14);
    coeur.marques.fillStyle(i < allumes ? 0x8fe8ff : 0x3a4654, 1).fillRect(x - 5, y - 5, 10, 10);
  }
}

function dessinerRepereVanne(scene, vanne) {
  // Hors de l’écran, une vanne encore ouverte montre un médaillon au bord, avec une flèche vers elle.
  const { width, height } = scene.scale;
  const { worldView } = scene.cameras.main;
  const x = vanne.x - worldView.x;
  const y = vanne.y - 100 - worldView.y;
  const dehors = x < -20 || x > width + 20 || y < -20 || y > height + 20;
  const visible = dehors && !vanne.fermee && !scene.boss?.cinematique;
  const px = Math.max(80, Math.min(width - 80, x));
  // Le coin en bas à droite reste libre pour les compétences.
  const py = Math.max(170, Math.min(height - (px > width - 190 ? 190 : 80), y));
  // La flèche tourne par huitièmes de tour, pour rester nette.
  const angle = Math.round(Math.atan2(y - py, x - px) / (Math.PI / 4)) * Math.PI / 4;
  vanne.repere.setVisible(visible).setPosition(px, py);
  vanne.fleche.setVisible(visible).setPosition(px + Math.cos(angle) * 58, py + Math.sin(angle) * 58).setRotation(angle);
}

function fermerVanne(scene, boss, vanne) {
  // Une vanne de moins. Le Cœur réagit : vapeur, effondrements, puis pulsations.
  const { coeur } = boss;
  vanne.fermee = true;
  vanne.image.setFrame(8);
  coeur.fermees++;
  boss.pv--;
  boss.marionnette = null;
  coeur.marques.clear();
  scene.sonCombat?.("fonderieVanneFermee");
  scene.cameras.main.shake(420, 0.012);
  boss.eclair = 0.35;
  semerGrains(boss, vanne.x, vanne.y - 60, 40, { force: 380, gravite: 300, duree: 800, taille: 7, couleurs: [0xe6f0ee, 0xb8ccd0, 0x8fe8ff] });
  if (coeur.fermees === 2 || coeur.fermees === 3) effondrerPasserelles(scene, boss, 2);
  if (coeur.fermees === 3) coeur.prochaines.pulsation = 2200;
  if (coeur.fermees < 4) return;
  // La dernière vanne : tout s’arrête net.
  for (const attaque of [...coeur.attaques]) retirerAttaqueCoeur(coeur, attaque);
  changerEtatFonderie(scene, boss, "silence", true);
}

function preparerAttaquesCoeur(scene, boss, delta) {
  // Compte le temps de chaque attaque et lance celles dont l’heure est venue.
  const { coeur } = boss;
  for (const sorte of Object.keys(COEUR_RYTHMES)) {
    const rythme = COEUR_RYTHMES[sorte][Math.min(3, coeur.fermees)];
    if (!rythme) continue;
    coeur.prochaines[sorte] -= delta;
    if (coeur.prochaines[sorte] > 0) continue;
    coeur.prochaines[sorte] = rythme;
    if (sorte === "eruption") lancerEruptions(scene, coeur);
    else if (sorte === "artere") lancerArtere(scene, coeur);
    else if (sorte === "jet") lancerJets(scene, coeur);
    else {
      coeur.attaques.push({ sorte: "pulsation", temps: 0, rayon: 0, touche: false });
      scene.sonCombat?.("fonderieOeil", 0.7);
    }
  }
}

function lancerEruptions(scene, coeur) {
  // Une colonne sous le joueur, les autres sur des passerelles voisines.
  const { joueur } = scene;
  const pied = joueur.y + FONDERIE_SALLE.pied;
  const places = [{ x: joueur.x, y: pied }];
  const proches = coeur.tuiles.filter((tuile) => tuile.etat === "solide" && Math.hypot(tuile.x - joueur.x, tuile.y - pied) > 150 && Math.hypot(tuile.x - joueur.x, tuile.y - pied) < 460);
  while (places.length < COEUR_ERUPTION.nombre[Math.min(3, coeur.fermees)] && proches.length) {
    const tuile = proches.splice(Math.floor(Math.random() * proches.length), 1)[0];
    places.push({ x: tuile.x, y: tuile.y });
  }
  for (const place of places) {
    const image = scene.add.image(place.x, place.y, "fonderie-eruption", 0).setOrigin(0.5, 196 / 210).setScale(2);
    coeur.attaques.push({ sorte: "eruption", temps: 0, ...place, image, touche: false, sonne: false });
  }
}

function lancerArtere(scene, coeur) {
  // Un tuyau arraché sort du lac, à gauche ou à droite du joueur, et s’abat sur sa rangée.
  const { joueur } = scene;
  const y = joueur.y + FONDERIE_SALLE.pied;
  const premier = Math.random() < 0.5 ? -1 : 1;
  for (const cote of [premier, -premier]) {
    // Sa racine doit être dans le métal fondu, et le joueur à sa portée.
    for (let loin = 110; loin < COEUR_ARTERE.longueur - 40; loin += 20) {
      const x = joueur.x + cote * loin;
      if (tuileSous(coeur, x - 40, y) || tuileSous(coeur, x + 40, y)) continue;
      const image = scene.add.image(x, y, "fonderie-artere", 0).setOrigin(cote > 0 ? 210 / 250 : 40 / 250, 178 / 190).setScale(2).setFlipX(cote > 0);
      coeur.attaques.push({ sorte: "artere", temps: 0, x, y, sens: -cote, image, frappe: false });
      scene.sonCombat?.("fonderiePinceSuit", 0.6);
      return;
    }
  }
}

function lancerJets(scene, coeur) {
  // Quelques conduites rougissent, puis crachent leur vapeur toutes ensemble. Une conduite dont le sol est tombé se tait.
  const libres = COEUR_JETS.filter(([x, y]) => tuileSous(coeur, x, y - 20)?.etat === "solide");
  for (let i = 0; i < COEUR_JET.nombre && libres.length; i++) {
    const [x, y] = libres.splice(Math.floor(Math.random() * libres.length), 1)[0];
    const image = scene.add.image(x, y, "fonderie-jet", 0).setOrigin(0.5, 160 / 170).setScale(2);
    coeur.attaques.push({ sorte: "jet", temps: 0, x, y, image, sonne: false });
  }
}

const ATTAQUES_COEUR = { eruption: avancerEruption, artere: avancerArtere, jet: avancerJet, pulsation: avancerPulsation };

function avancerEruption(scene, boss, attaque, delta, temps) {
  // Le sol bouillonne dans le cercle, puis la colonne jaillit. Renvoie vrai quand c’est fini.
  const r = COEUR_ERUPTION;
  const { joueur } = scene;
  const age = attaque.temps;
  let dessin = Math.floor(age / 130) % 2;
  attaque.image.setVisible(age > 0.45 * r.alerte);
  if (age < r.alerte) dessinerCercleDanger(boss.dessin, attaque.x, attaque.y, r.rayon, age / r.alerte, false);
  else if (age < r.alerte + r.active) {
    if (!attaque.sonne) {
      attaque.sonne = true;
      scene.sonCombat?.("fonderieEruption", 0.92 + 0.16 * Math.random());
      scene.cameras.main.shake(150, 0.005);
    }
    dessin = 2 + Math.min(3, Math.floor((age - r.alerte) / 80));
    if (age < r.alerte + 160) dessinerCercleDanger(boss.dessin, attaque.x, attaque.y, r.rayon, 1, true);
    if (!attaque.touche && Math.hypot(joueur.x - attaque.x, joueur.y + FONDERIE_SALLE.pied - attaque.y) < r.rayon) {
      attaque.touche = blesserParFonderie(scene, boss, FONDERIE_DEGATS.eruption, attaque.x, attaque.y, temps);
    }
  } else dessin = age < r.alerte + r.active + r.fin / 2 ? 6 : 7;
  attaque.image.setFrame(dessin).setDepth(profondeurFonderie(scene, attaque.y));
  return age >= r.alerte + r.active + r.fin;
}

function avancerArtere(scene, boss, attaque, delta, temps) {
  // Elle se dresse, vise, puis fouette toute la rangée.
  const r = COEUR_ARTERE;
  const { joueur } = scene;
  const age = attaque.temps;
  const milieu = attaque.x + attaque.sens * r.longueur / 2;
  let dessin = Math.min(3, Math.floor(age / r.alerte * 4.4));
  if (age < r.alerte) dessinerZoneFonderie(boss.dessin, milieu, attaque.y, r.longueur / 2, r.demiY, age / r.alerte, false);
  else if (age < r.alerte + r.frappe) {
    dessinerZoneFonderie(boss.dessin, milieu, attaque.y, r.longueur / 2, r.demiY, 1, false);
    dessin = 4;
  } else if (age < r.alerte + r.frappe + r.sol) {
    if (!attaque.frappe) {
      attaque.frappe = true;
      scene.sonCombat?.("fonderieArtere", 0.92 + 0.16 * Math.random());
      scene.cameras.main.shake(220, 0.01);
      semerGrains(boss, attaque.x + attaque.sens * 340, attaque.y, 22, { force: 360, gravite: 600, duree: 520, taille: 7, couleurs: FONDERIE_BRAISES });
      const dedans = Math.abs(joueur.x - milieu) < r.longueur / 2 && Math.abs(joueur.y + FONDERIE_SALLE.pied - attaque.y) < r.demiY;
      if (dedans) blesserParFonderie(scene, boss, FONDERIE_DEGATS.artere, joueur.x - attaque.sens * 40, joueur.y, temps);
    }
    if (age < r.alerte + r.frappe + 120) dessinerZoneFonderie(boss.dessin, milieu, attaque.y, r.longueur / 2, r.demiY, 1, true);
    dessin = 5 + Math.floor(age / 90) % 2;
  } else {
    const retour = part(age, r.alerte + r.frappe + r.sol, r.alerte + r.frappe + r.sol + r.retour);
    dessin = retour < 0.35 ? 7 : retour < 0.7 ? 1 : 0;
  }
  attaque.image.setFrame(dessin).setDepth(profondeurFonderie(scene, attaque.y + 4));
  return age >= r.alerte + r.frappe + r.sol + r.retour;
}

function avancerJet(scene, boss, attaque, delta, temps) {
  // La buse rougit et sa colonne se dessine au sol, puis la vapeur brûle tout ce qui la traverse.
  const r = COEUR_JET;
  const { joueur } = scene;
  const age = attaque.temps;
  const milieu = attaque.y - r.haut / 2;
  const actif = age >= r.alerte && age < r.alerte + r.active;
  let dessin = age < 150 || age >= r.alerte + r.active ? 0 : 1;
  if (age < r.alerte) dessinerZoneFonderie(boss.dessin, attaque.x, milieu, r.demiX, r.haut / 2, age / r.alerte, false);
  if (actif) {
    if (!attaque.sonne) scene.sonCombat?.("fonderieJet", 0.92 + 0.16 * Math.random());
    attaque.sonne = true;
    dessin = 2 + Math.floor(age / 60) % 4;
    const pied = joueur.y + FONDERIE_SALLE.pied;
    if (!joueur.enDash && Math.abs(joueur.x - attaque.x) < r.demiX && pied > attaque.y - r.haut && pied < attaque.y + 8) blesserParFonderie(scene, boss, FONDERIE_DEGATS.jet, attaque.x, joueur.y, temps);
  }
  attaque.image.setFrame(dessin).setDepth(profondeurFonderie(scene, attaque.y));
  return age >= r.alerte + r.active + 260;
}

function avancerPulsation(scene, boss, attaque, delta, temps) {
  // Le Cœur se gonfle, puis une onde traverse toute la salle. Seul un dash au bon moment la franchit.
  const r = COEUR_PULSATION;
  const { joueur } = scene;
  if (attaque.temps < r.alerte) {
    const p = attaque.temps / r.alerte;
    for (let i = 0; i < 3; i++) {
      boss.dessin.lineStyle(6, i ? 0xffa328 : 0xfff4b4, 0.3 + 0.6 * p);
      boss.dessin.strokeCircle(0, PUITS.coeurY, 300 * (1 - p) + 60 + 34 * i);
    }
    return false;
  }
  if (attaque.rayon === 0) {
    scene.sonCombat?.("fonderieGrandBoum", 1.4);
    scene.cameras.main.shake(300, 0.012);
  }
  attaque.rayon += r.vitesse * delta / 1000;
  const bandes = [[0, 0xfff4b4, 10], [-14, 0xffa328, 14], [-30, 0xc23a0e, 14]];
  for (const [ecart, couleur, large] of bandes) {
    boss.dessin.lineStyle(large, couleur, 0.9);
    boss.dessin.strokeCircle(0, PUITS.coeurY, Math.max(4, attaque.rayon + ecart));
  }
  const distance = Math.hypot(joueur.x, joueur.y + FONDERIE_SALLE.pied - PUITS.coeurY);
  if (!attaque.touche && !joueur.enDash && Math.abs(distance - attaque.rayon) < r.demi) {
    attaque.touche = blesserParFonderie(scene, boss, FONDERIE_DEGATS.pulsation, 0, PUITS.coeurY, temps);
  }
  return attaque.rayon > r.fin;
}

function retirerAttaqueCoeur(coeur, attaque) {
  // Oublie une attaque et son dessin.
  coeur.attaques.splice(coeur.attaques.indexOf(attaque), 1);
  attaque.image?.destroy();
}

function retenirSurPasserelles(scene, boss, temps) {
  // On ne tombe pas en marchant : le bord arrête le pas. Un dash dans le vide, ou un sol qui s’effondre, brûle.
  const { joueur } = scene;
  const { coeur } = boss;
  const pied = joueur.y + FONDERIE_SALLE.pied;
  const avant = coeur.avant || { x: joueur.x, y: pied };
  if (!joueur.enDash && !surPasserelle(coeur, joueur.x, pied)) {
    if (surPasserelle(coeur, joueur.x, avant.y)) joueur.y = avant.y - FONDERIE_SALLE.pied;
    else if (surPasserelle(coeur, avant.x, pied)) joueur.x = avant.x;
    else if (surPasserelle(coeur, avant.x, avant.y)) joueur.setPosition(avant.x, avant.y - FONDERIE_SALLE.pied);
    else tomberDuPuits(scene, boss, temps);
  }
  coeur.avant = { x: joueur.x, y: joueur.y + FONDERIE_SALLE.pied };
}

function tomberDuPuits(scene, boss, temps) {
  // Le métal fondu brûle le joueur et le rejette sur la passerelle solide la plus proche.
  const { joueur } = scene;
  const pied = joueur.y + FONDERIE_SALLE.pied;
  semerGrains(boss, joueur.x, pied, 26, { angle: -Math.PI / 2, ouverture: 1.4, force: 340, gravite: 700, duree: 700, taille: 7, couleurs: FONDERIE_BRAISES });
  scene.sonCombat?.("fonderiePlouf", 1.2);
  let proche = null;
  let loin = Infinity;
  for (const tuile of boss.coeur.tuiles) {
    const distance = Math.hypot(tuile.x - joueur.x, tuile.y - pied);
    if (tuile.etat === "solide" && distance < loin) {
      loin = distance;
      proche = tuile;
    }
  }
  const { x, y } = joueur;
  joueur.setPosition(proche.x, proche.y - FONDERIE_SALLE.pied);
  blesserParFonderie(scene, boss, FONDERIE_DEGATS.brulure, x, y, temps);
}

function cadrePuits(scene) {
  // La caméra garde le Cœur en haut de l’image tant que le joueur n’est pas tout en bas.
  const { width, height } = scene.scale;
  const { joueur } = scene;
  const bord = Math.max(0, (FONDERIE_SALLE.largeur - width) / 2);
  const y = Math.max(0.55 * joueur.y - 190, joueur.y - height / 2 + 190);
  const haut = PUITS.mur + height / 2;
  const bas = PUITS.bas - height / 2;
  return { x: Math.max(-bord, Math.min(bord, joueur.x)), y: haut > bas ? 0 : Math.max(haut, Math.min(bas, y)), lenteur: 190 };
}

function avancerEntreePuits(scene, boss) {
  // La caméra découvre le Cœur, puis une vanne, et revient sur le joueur.
  const t = boss.etatTemps;
  boss.voileCouleur = 0x000000;
  boss.voileOpacite = 1 - part(t, 0, 600);
  const vanne = boss.coeur.vannes[0];
  if (t < PUITS_ENTREE.coeur) boss.cadre = { x: 0, y: PUITS.coeurY + 90, lenteur: t < 100 ? 0 : 260 };
  else if (t < PUITS_ENTREE.vanne) boss.cadre = { x: Math.max(vanne.x, (scene.scale.width - FONDERIE_SALLE.largeur) / 2), y: vanne.y, lenteur: 300 };
  else boss.cadre = { ...cadrePuits(scene), lenteur: 240 };
  if (t < PUITS_ENTREE.fin) return;
  boss.hud.setVisible(true).setAlpha(1);
  changerEtatFonderie(scene, boss, "vannes", false);
}

function avancerCombatVannes(scene, boss) {
  // Le combat : les vannes et les attaques font tout le travail, la caméra suit.
  boss.cadre = cadrePuits(scene);
}

function avancerSilence(scene, boss, delta) {
  // La salle se fige une seconde. Un dernier battement, énorme, puis les alarmes.
  const t = boss.etatTemps;
  const { coeur } = boss;
  boss.marionnette = null;
  for (const vanne of coeur.vannes) dessinerRepereVanne(scene, vanne);
  boss.cadre = t < COEUR_SILENCE.battement ? boss.cadre : { x: 0, y: PUITS.coeurY + 120, lenteur: 160 };
  boss.voileCouleur = 0xc02018;
  boss.voileOpacite = 0;
  if (!boss.film) preparerFilm(scene, boss, "alarme");
  if (passeInstant(t, delta, COEUR_SILENCE.battement)) {
    boss.eclair = 1;
    scene.cameras.main.shake(1100, 0.026);
    scene.sonCombat?.("fonderieBattement", 0.55);
    scene.sonCombat?.("fonderieSilence");
    for (let i = 0; i < 5; i++) ajouterBoumFonderie(scene, boss, -320 + 160 * i, PUITS.coeurY + 120 * Math.sin(i * 2), i === 2);
    semerGrains(boss, 0, PUITS.coeurY, 120, { force: 900, gravite: 200, duree: 1500, taille: 10, couleurs: FONDERIE_BRAISES });
  }
  if (t < COEUR_SILENCE.battement) return;
  // Le Cœur s’est fendu. Il bat trop vite.
  coeur.image.setFrame(8 + Math.floor(t / 110) % 4);
  if (t > COEUR_SILENCE.alarme) boss.voileOpacite = 0.1 + 0.2 * Math.abs(Math.sin(t / 240));
  if (t > COEUR_SILENCE.alarme && Math.floor(t / 960) !== Math.floor((t - delta) / 960)) scene.sonCombat?.("fonderieAlarme");
  if (t > COEUR_SILENCE.noir) {
    boss.voileCouleur = 0x000000;
    boss.voileOpacite = part(t, COEUR_SILENCE.noir, COEUR_SILENCE.fin - 80);
  }
  if (t < COEUR_SILENCE.fin) return;
  changerEtatFonderie(scene, boss, "alarme", true);
}

function viderPuits(scene, boss) {
  // Retire la salle du Cœur et tout ce qu’elle contient.
  const { coeur } = boss;
  for (const attaque of [...coeur.attaques]) retirerAttaqueCoeur(coeur, attaque);
  for (const image of coeur.images) {
    scene.tweens.killTweensOf(image);
    image.destroy();
  }
  for (const vanne of coeur.vannes) {
    vanne.repere.destroy();
    vanne.fleche.destroy();
  }
  coeur.marques.destroy();
  for (const boum of boss.boums) boum.image.destroy();
  boss.boums.length = 0;
  boss.grains.length = 0;
  boss.coeur = null;
  scene.prairie.setVisible(true);
  scene.cameras.main.setBackgroundColor("rgba(0, 0, 0, 0)");
}
