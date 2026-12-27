// Les machines de la chaîne de production : leviers, presses, scies, pinces, aimant et tapis qui s’emballent.
// Chaque danger s’annonce au sol avec les couleurs des autres boss : orange quand il se prépare, crème quand il frappe.
const FONDERIE_LEVIER = { portee: 125, loin: 150, tenue: 18000, alerte: 3500 };
const FONDERIE_LEVIERS = [
  { tapis: "haut", x: -300, y: -270 },
  { tapis: "ouest", x: -470, y: 290, retour: true },
  { tapis: "est", x: 470, y: 250, retour: true },
];

// phase : moment du combat où la machine s’éveille (0 dès le début, 1 après le premier générateur, 2 après le deuxième).
const FONDERIE_PRESSE = { repos: 1750, alerte: 950, chute: 120, sol: 380, montee: 650, demiX: 104, demiY: 56, hauteur: 118 };
const FONDERIE_PRESSES = [
  { tapis: "haut", x: 320, phase: 0, portique: "fonderie-portique" },
  { tapis: "ouest", x: -395, phase: 1, fin: 2, portique: "fonderie-portique-bas" },
];

const FONDERIE_SCIES = [
  { axe: "x", fixe: 440, milieu: 0, amplitude: 400, duree: 6400, phase: 1 },
  { axe: "y", fixe: 420, milieu: 162, amplitude: 265, duree: 5600, phase: 2 },
];
const FONDERIE_SCIE = { rayonX: 62, rayonY: 46, alerte: 1500 };

// Temps de repos entre deux attaques, pour chaque moment du combat.
const FONDERIE_PINCE = { repos: [7200, 5600, 5200], suivi: 1450, verrou: 620, chute: 130, prise: 700, manque: 420, montee: 500, rayon: 70, retard: 230, hauteur: 250 };
const FONDERIE_AIMANT = { repos: 9500, descente: 1500, actif: 3300, montee: 700, x: 0, y: 190, joueur: 115, baril: 300, portee: 470 };
const FONDERIE_EMBALLEMENT = { repos: 8500, alerte: 1100, duree: 3200, course: 3.2 };

function creerMachinesFonderie(scene, boss) {
  // Installe toutes les machines. Celles des phases suivantes attendent, à l’arrêt, bien visibles.
  const machines = { leviers: [], presses: [], scies: [], pince: null, aimant: null, emballement: { temps: 0, etat: "repos" } };
  boss.machines = machines;
  machines.repere = scene.add.graphics().setDepth(4.05);
  for (const reglage of FONDERIE_LEVIERS) {
    const levier = creerCibleFonderie(scene, reglage.x, reglage.y - 46, 70, 100, frapperLevier);
    const image = scene.add.image(reglage.x, reglage.y, "fonderie-levier", 2).setOrigin(0.5, 66 / 72).setScale(2);
    machines.leviers.push(Object.assign(levier, { ...reglage, solX: reglage.x, solY: reglage.y, image, arme: true, angle: 0, reste: 0 }));
  }
  for (const reglage of FONDERIE_PRESSES) {
    const { y } = FONDERIE_TAPIS[reglage.tapis];
    const portique = scene.add.image(reglage.x, y - 46, reglage.portique).setScale(2);
    portique.setOrigin(0.5, 1 - 10 / portique.height);
    const image = scene.add.image(reglage.x, y, "fonderie-presse", 0).setOrigin(0.5, 244 / 250).setScale(2);
    machines.presses.push({ ...reglage, y, image, sommet: portique.height - 14, cadre: portique, etat: "repos", temps: 0 });
  }
  for (const reglage of FONDERIE_SCIES) {
    machines.scies.push({ ...reglage, image: scene.add.image(0, 0, "fonderie-scie", 0).setOrigin(0.5, 0.52).setScale(2), temps: 0, x: 0, y: 0 });
  }
  machines.pince = { ...creerLivreurFonderie(scene), phase: "repos", x: 0, y: 0 };
  machines.aimant = {
    image: scene.add.image(FONDERIE_AIMANT.x, -900, "fonderie-aimant", 0).setOrigin(0.5, 0).setScale(2).setVisible(false),
    chaine: scene.add.tileSprite(FONDERIE_AIMANT.x, -900, 16, 400, "fonderie-chaine").setOrigin(0.5, 1).setScale(2).setVisible(false),
    phase: "repos", temps: 0,
  };
}

function avancerMachinesFonderie(scene, boss, delta, temps) {
  // Fait travailler toutes les machines. Pendant une scène, elles finissent leur geste sans blesser.
  avancerLeviers(scene, boss, delta);
  indiquerLevier(scene, boss);
  for (const presse of boss.machines.presses) avancerPresse(scene, boss, presse, delta, temps);
  for (const scie of boss.machines.scies) avancerScie(scene, boss, scie, delta, temps);
  avancerPinceFonderie(scene, boss, boss.machines.pince, delta, temps);
  avancerAimant(scene, boss, boss.machines.aimant, delta);
  avancerEmballement(scene, boss, delta);
}

function dessinerZoneFonderie(dessin, x, y, demiX, demiY, progression, actif) {
  // Le rectangle de danger d’une presse. Sa taille est exactement celle qui blesse.
  const p = Math.max(0, Math.min(1, progression));
  dessin.fillStyle(actif ? 0xfff0c0 : 0xff8a3c, actif ? 0.42 : 0.12 + 0.22 * p);
  dessin.fillRect(x - demiX, y - demiY, 2 * demiX, 2 * demiY);
  dessin.lineStyle(3, actif ? 0xfff0c0 : 0xffc568, 0.95);
  dessin.strokeRect(x - demiX, y - demiY, 2 * demiX, 2 * demiY);
  if (actif) return;
  // Un second cadre se referme à l’approche du choc.
  const reste = 1 - 0.85 * p;
  dessin.lineStyle(2, 0xffe6a8, 0.85);
  dessin.strokeRect(x - demiX * reste, y - demiY * reste, 2 * demiX * reste, 2 * demiY * reste);
}

function frapperLevier(scene, boss, levier) {
  // Bascule le levier et inverse son tapis. Il faut s’éloigner avant de pouvoir le basculer de nouveau.
  const tapis = boss.salle.tapis[levier.tapis];
  if (!levier.arme || !tapis.enMarche || levier.reste > 0) return;
  levier.arme = false;
  exposer(scene, levier, false);
  tapis.sens *= -1;
  tapis.elan = 0;
  // Les tapis du gouffre reviennent d’eux-mêmes à leur sens de départ.
  levier.reste = levier.retour && tapis.sens !== FONDERIE_TAPIS[levier.tapis].sens ? FONDERIE_LEVIER.tenue : 0;
  scene.sonCombat?.("fonderieLevier");
  semerGrains(boss, levier.solX, levier.solY - 40, 12, { force: 260, gravite: 500, duree: 350, couleurs: FONDERIE_ACIER });
}

function avancerLeviers(scene, boss, delta) {
  // Suit la position de chaque manche et rend les leviers proches visibles pour les armes.
  const pied = scene.joueur.y + FONDERIE_SALLE.pied;
  for (const levier of boss.machines.leviers) {
    const tapis = boss.salle.tapis[levier.tapis];
    const distance = Math.hypot(scene.joueur.x - levier.solX, pied - levier.solY);
    if (distance > FONDERIE_LEVIER.loin) levier.arme = true;
    exposer(scene, levier, levier.arme && levier.reste <= 0 && tapis.enMarche && distance < FONDERIE_LEVIER.portee && !boss.cinematique);
    if (levier.reste > 0 && tapis.enMarche) {
      // Laisse finir le trajet des barils déjà bien lancés.
      if (!boss.barils.some((baril) => livraisonEnCours(boss, baril))) levier.reste -= delta;
      if (levier.reste <= 0) {
        // La Fonderie reprend la main sur son tapis.
        tapis.sens *= -1;
        tapis.elan = 0;
        scene.sonCombat?.("fonderieLevier", 0.8);
      }
    }
    const voulu = tapis.enMarche ? tapis.sens : 0;
    levier.angle += Math.max(-delta / 90, Math.min(delta / 90, voulu - levier.angle));
    // Dans ses dernières secondes, le manche tremble : le tapis va repartir dans l’autre sens.
    const tremble = levier.reste > 0 && levier.reste < FONDERIE_LEVIER.alerte && Math.floor(levier.reste / 130) % 2 === 0;
    levier.image.setFrame(2 + Math.round(levier.angle * (tremble ? 1 : 2)));
    levier.image.setDepth(profondeurFonderie(scene, levier.solY));
  }
}

function indiquerLevier(scene, boss) {
  // La flèche mène au levier utile. Une jauge sur le tapis indique le temps de passage restant.
  const dessin = boss.machines.repere.clear();
  if (boss.cinematique || !boss.detruits) return;
  const generateur = boss.salle.generateurs[boss.detruits];
  const levier = boss.machines.leviers.find((l) => l.tapis === generateur.tapis);
  if (levier.reste > 0) {
    const x = generateur.but.x - 48;
    const y = generateur.but.y + 52;
    dessin.fillStyle(0x090c16, 1).fillRect(x - 3, y - 3, 102, 14);
    const couleur = levier.reste < FONDERIE_LEVIER.alerte ? 0xffa328 : 0x8fe8ff;
    dessin.fillStyle(couleur, 1).fillRect(x, y, Math.ceil(96 * levier.reste / FONDERIE_LEVIER.tenue), 8);
    return;
  }
  const vue = scene.cameras.main.worldView;
  const x = Math.max(vue.left + 32, Math.min(vue.right - 32, levier.solX));
  const y = Math.min(vue.bottom - 90, levier.solY - 146);
  const angle = Math.atan2(levier.solY - y, levier.solX - x);
  const dx = 18 * Math.cos(angle);
  const dy = 18 * Math.sin(angle);
  const points = [{ x: x - dx - dy, y: y - dy + dx }, { x, y }, { x: x - dx + dy, y: y - dy - dx }];
  dessin.lineStyle(11, 0x090c16, 1).strokePoints(points);
  dessin.lineStyle(6, 0xffdb62, 1).strokePoints(points);
}

function machineEveillee(boss, machine) {
  // Une machine travaille à partir de sa phase, et jusqu’à la fin prévue pour elle.
  return boss.detruits >= machine.phase && boss.detruits < (machine.fin ?? 3);
}

function avancerPresse(scene, boss, presse, delta, temps) {
  // Monte, menace, tombe. Le choc écrase le joueur et fait exploser les barils.
  const r = FONDERIE_PRESSE;
  presse.temps += delta;
  let haut = r.hauteur;
  if (presse.etat === "repos") {
    // Le levier inverse le tapis. Seul un baril déjà en route retarde le prochain coup.
    const passageOuvert = boss.salle.generateurs[boss.detruits]?.tapis === presse.tapis
      && boss.barils.some((baril) => livraisonEnCours(boss, baril));
    if (!passageOuvert && machineEveillee(boss, presse) && presse.temps >= r.repos && !boss.cinematique) {
      changerEtatMachine(presse, "alerte");
      scene.sonCombat?.("fonderiePresseMonte");
    }
  } else if (presse.etat === "alerte") {
    dessinerZoneFonderie(boss.dessin, presse.x, presse.y, r.demiX, r.demiY, presse.temps / r.alerte, false);
    haut += Math.floor(presse.temps / 60) % 2 * 4 + 14 * Math.min(1, presse.temps / r.alerte);
    if (presse.temps >= r.alerte) changerEtatMachine(presse, "chute");
  } else if (presse.etat === "chute") {
    dessinerZoneFonderie(boss.dessin, presse.x, presse.y, r.demiX, r.demiY, 1, false);
    haut = r.hauteur * (1 - Math.min(1, presse.temps / r.chute) ** 2);
    if (presse.temps >= r.chute) {
      changerEtatMachine(presse, "sol");
      ecraserSousPresse(scene, boss, presse, temps);
    }
  } else if (presse.etat === "sol") {
    haut = 0;
    if (presse.temps < 110) dessinerZoneFonderie(boss.dessin, presse.x, presse.y, r.demiX, r.demiY, 1, true);
    if (presse.temps >= r.sol) changerEtatMachine(presse, "montee");
  } else {
    haut = r.hauteur * adoucir(presse.temps / r.montee);
    if (presse.temps >= r.montee) changerEtatMachine(presse, "repos");
  }
  placerPresse(scene, boss, presse, haut);
}

function changerEtatMachine(machine, etat) {
  // Passe à l’étape suivante d’une machine.
  machine.etat = etat;
  machine.temps = 0;
}

function placerPresse(scene, boss, presse, haut) {
  // Place la masse et cache la partie de sa tige qui dépasse au-dessus de la poutre.
  const y = presse.y + 40 - 2 * Math.round(haut / 2);
  const chaude = presse.etat === "alerte" || presse.etat === "chute" || presse.etat === "sol";
  presse.image.setPosition(presse.x, y).setFrame(chaude ? 1 : 0);
  const visible = (y - (presse.y - 46 - 2 * presse.sommet)) / 2;
  presse.image.setCrop(0, Math.max(0, 244 - visible), 120, 250);
  presse.cadre.setDepth(profondeurFonderie(scene, presse.y - 50));
  presse.image.setDepth(profondeurFonderie(scene, presse.y + 38) + 0.005);
  // Levée, la masse laisse voir ce qui passe dessous.
  boss.ombre.fillStyle(0x05070c, 0.28 + 0.2 * (1 - haut / FONDERIE_PRESSE.hauteur));
  boss.ombre.fillRect(presse.x - 100, presse.y - 44, 200, 88);
}

function ecraserSousPresse(scene, boss, presse, temps) {
  // Le choc : tout ce qui se trouve dans le rectangle est écrasé.
  const { joueur } = scene;
  const dedans = (x, y) => Math.abs(x - presse.x) <= FONDERIE_PRESSE.demiX && Math.abs(y - presse.y) <= FONDERIE_PRESSE.demiY;
  scene.sonCombat?.("fonderiePresse", 0.95 + 0.1 * Math.random());
  if (Math.hypot(joueur.x - presse.x, joueur.y - presse.y) < 700) scene.cameras.main.shake(160, 0.006);
  for (const cote of [-1, 1]) semerGrains(boss, presse.x + cote * 90, presse.y + 30, 10, { angle: cote > 0 ? 0 : Math.PI, ouverture: 1, force: 300, duree: 420, couleurs: [0x87918f, 0x606b73, 0x444f5a] });
  if (dedans(joueur.x, joueur.y + FONDERIE_SALLE.pied)) blesserParFonderie(scene, boss, FONDERIE_DEGATS.presse, presse.x, presse.y, temps);
  for (const baril of [...boss.barils]) {
    if (boss.barils.includes(baril) && baril.etat !== "chute" && baril.hauteur === 0 && dedans(baril.solX, baril.solY)) exploserBaril(scene, boss, baril, temps);
  }
}

function placeScie(scie, temps) {
  // Position d’une scie sur son rail. Elle part d’un bout et ralentit avant chaque demi-tour.
  const ecart = -Math.cos(2 * Math.PI * temps / scie.duree) * scie.amplitude;
  if (scie.axe === "x") return { x: scie.milieu + ecart, y: scie.fixe };
  return { x: scie.fixe, y: scie.milieu + ecart };
}

function avancerScie(scene, boss, scie, delta, temps) {
  // Une scie tourne sur place quand elle s’éveille, le temps qu’on la voie, puis file sur son rail.
  const eveillee = machineEveillee(boss, scie);
  if (eveillee) scie.temps += delta;
  const route = Math.max(0, scie.temps - FONDERIE_SCIE.alerte);
  Object.assign(scie, placeScie(scie, route));
  const tremble = eveillee && route === 0 ? Math.floor(scie.temps / 50) % 2 * 2 : 0;
  scie.image.setPosition(2 * Math.round(scie.x / 2) + tremble, 2 * Math.round(scie.y / 2));
  if (eveillee) scie.image.setFrame(Math.floor(scie.temps / 28) % 4);
  scie.image.setDepth(profondeurFonderie(scene, scie.y - 20));
  if (!eveillee) return;
  if (route === 0 || boss.cinematique) return;
  // Son bruit revient à chaque passage au milieu de la salle.
  const moitie = Math.floor(route / (scie.duree / 2));
  if (route % (scie.duree / 2) > scie.duree / 8 && scie.moitie !== moitie) {
    scie.moitie = moitie;
    scene.sonCombat?.("fonderieScie");
  }
  if (Math.random() < delta / 45) semerGrains(boss, scie.x, scie.y + 14, 1, { force: 260, gravite: 300, duree: 300, taille: 5, couleurs: FONDERIE_ACIER });
  const touche = (x, y) => Math.hypot((x - scie.x) / FONDERIE_SCIE.rayonX, (y - scie.y) / FONDERIE_SCIE.rayonY) < 1;
  const { joueur } = scene;
  if (touche(joueur.x, joueur.y + FONDERIE_SALLE.pied) && !joueur.enDash) blesserParFonderie(scene, boss, FONDERIE_DEGATS.scie, scie.x, scie.y, temps);
  for (const baril of [...boss.barils]) {
    if (boss.barils.includes(baril) && baril.etat !== "chute" && baril.hauteur === 0 && touche(baril.solX, baril.solY)) exploserBaril(scene, boss, baril, temps);
  }
}

function avancerPinceFonderie(scene, boss, pince, delta, temps) {
  // La pince suit le joueur avec retard, verrouille sa place, puis tombe. Elle garde un instant celui qu’elle attrape.
  const r = FONDERIE_PINCE;
  const { joueur } = scene;
  const pied = joueur.y + FONDERIE_SALLE.pied;
  pince.temps += delta;
  let hauteur = 700;
  let dessin = 3;
  if (boss.cinematique && ["repos", "suivi", "verrou"].includes(pince.phase)) changerPhaseLivreur(pince, "repos");
  if (pince.phase === "repos") {
    // Au tout début, la salle reste calme : les pinces attendent que le premier générateur soit touché.
    const calme = boss.detruits === 0 && boss.salle.generateurs[0].coups === 0;
    if (calme || boss.cinematique) pince.temps = 0;
    if (pince.temps >= r.repos[boss.detruits]) {
      pince.x = joueur.x;
      pince.y = pied;
      changerPhaseLivreur(pince, "suivi");
      scene.sonCombat?.("fonderiePinceSuit");
    }
  } else if (pince.phase === "suivi") {
    const suite = 1 - Math.exp(-delta / r.retard);
    pince.x += (joueur.x - pince.x) * suite;
    pince.y += (pied - pince.y) * suite;
    hauteur = r.hauteur + 450 * (1 - adoucir(pince.temps / 600));
    dessinerCercleDanger(boss.dessin, pince.x, pince.y, r.rayon, 0.4 * pince.temps / r.suivi, false);
    if (pince.temps >= r.suivi) {
      changerPhaseLivreur(pince, "verrou");
      scene.sonCombat?.("fonderieLevier", 1.3);
    }
  } else if (pince.phase === "verrou") {
    hauteur = r.hauteur + Math.floor(pince.temps / 50) % 2 * 4;
    dessinerCercleDanger(boss.dessin, pince.x, pince.y, r.rayon, 0.4 + 0.6 * pince.temps / r.verrou, false);
    if (pince.temps >= r.verrou) changerPhaseLivreur(pince, "chute");
  } else if (pince.phase === "chute") {
    hauteur = r.hauteur * (1 - Math.min(1, pince.temps / r.chute) ** 2);
    dessinerCercleDanger(boss.dessin, pince.x, pince.y, r.rayon, 1, true);
    if (pince.temps >= r.chute) fermerPince(scene, boss, pince, temps);
  } else if (pince.phase === "prise") {
    // Le joueur est soulevé, puis lâché.
    const leve = Math.sin(Math.PI * Math.min(1, pince.temps / r.prise));
    hauteur = 40 * leve;
    dessin = 5;
    joueur.x = pince.x;
    joueur.y = pince.y - FONDERIE_SALLE.pied - hauteur;
    if (pince.temps >= r.prise || boss.cinematique) {
      joueur.y = pince.y - FONDERIE_SALLE.pied;
      changerPhaseLivreur(pince, "montee");
    }
  } else if (pince.phase === "manque") {
    hauteur = 0;
    dessin = 5;
    if (pince.temps >= r.manque) changerPhaseLivreur(pince, "montee");
  } else {
    hauteur = 700 * adoucir(pince.temps / r.montee);
    if (pince.temps >= r.montee) changerPhaseLivreur(pince, "repos");
  }
  placerPince(pince, pince.x, pince.y - 116 - hauteur, dessin, pince.phase !== "repos", pince.phase === "repos" ? 4 : 4.1);
}

function fermerPince(scene, boss, pince, temps) {
  // Ses doigts se referment : elle tient le joueur, casse un baril, ou mord le sol.
  const { joueur } = scene;
  const { rayon } = FONDERIE_PINCE;
  scene.sonCombat?.("fonderiePinceSerre");
  scene.cameras.main.shake(140, 0.007);
  semerGrains(boss, pince.x, pince.y, 16, { force: 260, duree: 380, couleurs: [0x87918f, 0x606b73, 0xffdb62] });
  const pris = joueurDansCercle({ x: joueur.x, y: joueur.y + FONDERIE_SALLE.pied }, pince.x, pince.y, rayon) && blesserParFonderie(scene, boss, FONDERIE_DEGATS.pince, pince.x, pince.y, temps);
  changerPhaseLivreur(pince, pris ? "prise" : "manque");
  for (const baril of [...boss.barils]) {
    if (boss.barils.includes(baril) && baril.etat !== "chute" && baril.hauteur === 0 && Math.hypot(baril.solX - pince.x, baril.solY - pince.y) < rayon) exploserBaril(scene, boss, baril, temps);
  }
}

function avancerAimant(scene, boss, aimant, delta) {
  // L’aimant descend au-dessus du trou, puis attire le joueur et les barils. On lui résiste en marchant.
  const r = FONDERIE_AIMANT;
  aimant.temps += delta;
  let haut = 700;
  if (aimant.phase === "repos") {
    if (boss.detruits < 2 || boss.cinematique) aimant.temps = 0;
    if (aimant.temps >= r.repos) {
      changerPhaseLivreur(aimant, "descente");
      scene.sonCombat?.("fonderiePinceSuit", 0.7);
    }
  } else if (aimant.phase === "descente") {
    haut = 700 * (1 - adoucir(aimant.temps / 900));
    dessinerAttraction(boss, 0.35 * aimant.temps / r.descente);
    if (aimant.temps >= r.descente) {
      changerPhaseLivreur(aimant, "actif");
      scene.sonCombat?.("pilonAimant");
    }
  } else if (aimant.phase === "actif") {
    haut = 0;
    dessinerAttraction(boss, 1);
    attirerVersAimant(scene, boss, delta);
    if (aimant.temps >= r.actif || boss.cinematique) changerPhaseLivreur(aimant, "montee");
  } else {
    haut = 700 * adoucir(aimant.temps / r.montee);
    if (aimant.temps >= r.montee) changerPhaseLivreur(aimant, "repos");
  }
  const visible = aimant.phase !== "repos";
  const y = r.y - 2 * Math.round(haut / 2);
  aimant.image.setPosition(r.x, y - 90).setFrame(aimant.phase === "actif" ? 1 + Math.floor(aimant.temps / 70) % 3 : 0).setVisible(visible).setDepth(4);
  aimant.chaine.setPosition(r.x, y - 86).setVisible(visible).setDepth(3.99);
}

function dessinerAttraction(boss, force) {
  // Des anneaux se resserrent vers le trou : ils montrent d’où vient l’attraction.
  const { portee } = FONDERIE_AIMANT;
  for (let i = 0; i < 4; i++) {
    const part = 1 - (boss.age / 900 + i / 4) % 1;
    boss.dessin.lineStyle(4, 0x8fd8ff, 0.65 * force * (1 - part * 0.7));
    boss.dessin.strokeEllipse(FONDERIE_TROU.x, FONDERIE_TROU.y, 2 * portee * part, 1.24 * portee * part);
  }
}

function attirerVersAimant(scene, boss, delta) {
  // Tire le joueur moins vite qu’il ne marche, et les barils libres beaucoup plus fort.
  const r = FONDERIE_AIMANT;
  const { joueur } = scene;
  const tirer = (x, y, vitesse) => {
    // Calcule le petit pas vers le trou. Trop loin, l’aimant ne sent rien.
    const dx = FONDERIE_TROU.x - x;
    const dy = FONDERIE_TROU.y - y;
    const distance = Math.hypot(dx, dy) || 1;
    const pas = distance < r.portee ? Math.min(distance, vitesse * delta / 1000) : 0;
    return { x: dx / distance * pas, y: dy / distance * pas };
  };
  if (!joueur.enDash) {
    const pas = tirer(joueur.x, joueur.y + FONDERIE_SALLE.pied, r.joueur);
    joueur.x += pas.x;
    joueur.y += pas.y;
  }
  for (const baril of boss.barils) {
    // Un baril posé sur un tapis du gouffre est accroché par ses lattes : il est à l’abri.
    const tapis = tapisSous(boss.salle, baril.solX, baril.solY);
    if (baril.etat === "chute" || baril.hauteur > 0 || livraisonEnCours(boss, baril) || (tapis && tapis.nom !== "haut")) continue;
    const pas = tirer(baril.solX, baril.solY, r.baril);
    baril.solX += pas.x;
    baril.solY += pas.y;
  }
}

function avancerEmballement(scene, boss, delta) {
  // En dernière partie, le tapis du haut s’emballe : il siffle, clignote, puis file à l’envers.
  const r = FONDERIE_EMBALLEMENT;
  const { emballement } = boss.machines;
  const tapis = boss.salle.tapis.haut;
  if (boss.detruits < 2) return;
  emballement.temps += delta;
  if (emballement.etat === "repos" && emballement.temps >= r.repos && !boss.cinematique) {
    changerEtatMachine(emballement, "alerte");
    scene.sonCombat?.("fonderieTapis");
  } else if (emballement.etat === "alerte") {
    if (Math.floor(emballement.temps / 140) % 2 === 0) dessinerZoneFonderie(boss.dessin, 0, tapis.y, 400, FONDERIE_TAPIS_DEMI, 0, false);
    if (emballement.temps >= r.alerte) {
      changerEtatMachine(emballement, "course");
      tapis.sens *= -1;
      tapis.course = r.course;
      tapis.elan = 0.2;
    }
  } else if (emballement.etat === "course" && emballement.temps >= r.duree) {
    changerEtatMachine(emballement, "repos");
    tapis.course = 1;
  }
}

function nettoyerMachinesFonderie(scene, boss) {
  // Retire toutes les machines.
  const { leviers, presses, scies, pince, aimant } = boss.machines;
  boss.machines.repere.destroy();
  for (const levier of leviers) {
    exposer(scene, levier, false);
    levier.image.destroy();
    levier.destroy();
  }
  for (const presse of presses) {
    presse.image.destroy();
    presse.cadre.destroy();
  }
  for (const scie of scies) scie.image.destroy();
  for (const objet of [pince, aimant]) {
    objet.image.destroy();
    objet.chaine.destroy();
  }
  boss.machines = null;
}
