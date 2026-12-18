// Le Colosse Nekhâros, momie géante de l’Antiquité. Ce fichier contient sa préparation, son combat et ses attaques.
// L’entrée par le tombeau, la mue et la mort sont dans nekharos-scenes.js.
// boss.x et boss.y sont le centre du corps. Les pieds sont NEKHAROS_PIEDS pixels plus bas. Les durées sont en millisecondes.
const NEKHAROS_PV = 3200;
const NEKHAROS_PIEDS = 120;
const NEKHAROS_ECHELLE = 2;
const NEKHAROS_DEGATS = { bloc: 16, poing: 24, pietine: 18, rayon: 10, tornade: 12 };
// Taille d’une case de la planche nekharos-corps, ligne de ses pieds et milieu du corps (en pixels du dessin).
const NEKHAROS_CASE = { largeur: 340, hauteur: 276, pieds: 266, milieu: 170 };
// Première image de chaque geste dans la planche.
const NEKHAROS_IMAGES = {
  garde: 0, course: 4, arrache: 8, souleve: 9, lance: 12, bande: 14, bande2: 17, tire: 20, poing: 22,
  pietine: 25, cri: 28, appui: 30, poings: 32, enjambe: 36,
  garde2: 40, course2: 44, rayon: 48, cri2: 50, pietine2: 52, genoux: 55, mue: 60,
};
// En phase 2, la saisie et le coup de poing ont leurs propres images, 56 cases plus loin, avec le corps nu.
const NEKHAROS_GESTES_NUS = ["bande", "bande2", "tire", "poing"];
const NEKHAROS_LIGNE_PIEDS = NEKHAROS_CASE.pieds / NEKHAROS_CASE.hauteur;
// Points de la case (en pixels du dessin) d’où partent les coups, pour une momie tournée vers la droite.
const NEKHAROS_MAINS = {
  bloc: { x: 162, y: 62 }, bande: { x: 261, y: 130 }, bande2: { x: 174, y: 165 },
  poing: { x: 268, y: 137 }, pied: { x: 237, y: 257 }, gemme: { x: 176, y: 152 },
};
const NEKHAROS_COURSE = { depart: 380, arret: 250, vitesse: [235, 265] };
const NEKHAROS_REPOS = [1100, 800];
const NEKHAROS_BLOC = { annonce: 750, lancer: 1000, vol: 650, rayon: 72, hauteur: 170, duree: 1150 };
// « proche » : distance sous laquelle il empoigne directement le joueur au lieu de lancer la bande.
const NEKHAROS_BANDE = { vitesse: 950, portee: 540, prise: 36, armer: 350, proche: 230 };
const NEKHAROS_PIETINE = { leve: 300, tenu: 650, fin: 1000, rayon: 175 };
const NEKHAROS_RAYON = { tirs: 5, charge: 430, tir: 170, largeur: 26, portee: 950 };
const NEKHAROS_TORNADES = { cri: 900, duree: 6500, rayon: 42, vitesse: 1.15 };

const NEKHAROS_ATTAQUES = {
  bloc: avancerBlocNekharos, bande: avancerBandeNekharos, pietine: avancerPietineNekharos,
  rayons: avancerRayonsNekharos, tornades: avancerCriTornades,
};

function demarrerNekharos(scene) {
  // Prépare le boss encore enterré à droite du joueur. Son tombeau sortira du sable pendant l’arrivée.
  const largeur = scene.scale.width;
  const x = scene.joueur.x + Math.max(220, Math.min(340, largeur * 0.3));
  const y = scene.joueur.y - 30;
  const boss = scene.add.rectangle(x, y, 150, 240).setVisible(false);
  initialiserBoss(scene, boss, "Colosse Nekhâros", vieBoss(scene, NEKHAROS_PV));
  boss.messageVictoire = "NEKHÂROS VAINCU !";
  boss.avancer = avancerNekharos;
  Object.assign(boss, {
    nekharos: true, age: 0, etatTemps: 0, cinematique: true, sens: -1,
    attente: 900, rang: 0, proches: 0, attaquesBloc: 0, gel: 0, jitterX: 0, jitterY: 0, hauteurSaut: 0,
    blocs: [], tornades: [], lambeaux: [], grains: [], marionnette: null, projection: null,
    tombeauX: x, tombeauY: y + NEKHAROS_PIEDS - 90,
  });
  boss.ombre = scene.add.graphics().setDepth(-0.2);
  boss.sol = scene.add.graphics().setDepth(-0.1);
  boss.tombeauFond = scene.add.image(x, y, "nekharos-tombeau", 0).setScale(NEKHAROS_ECHELLE).setDepth(1.2).setVisible(false);
  boss.tombeauFace = scene.add.image(x, y, "nekharos-tombeau", 0).setScale(NEKHAROS_ECHELLE).setDepth(1.6).setVisible(false);
  boss.dalle = scene.add.image(x, y, "nekharos-dalle").setScale(NEKHAROS_ECHELLE).setDepth(1.4).setVisible(false);
  boss.monticule = scene.add.image(x, y, "nekharos-monticule").setScale(NEKHAROS_ECHELLE).setDepth(1.45).setVisible(false);
  boss.jambe = scene.add.image(x, y, "nekharos-jambe").setScale(NEKHAROS_ECHELLE).setOrigin(0.5, 1).setDepth(1.3).setVisible(false);
  boss.sprite = scene.add.image(x, y, "nekharos-corps", 0).setScale(NEKHAROS_ECHELLE).setDepth(1.5).setVisible(false);
  boss.sprite.setOrigin(0.5, NEKHAROS_LIGNE_PIEDS);
  boss.dessin = scene.add.graphics().setDepth(1.7);
  boss.effets = scene.add.graphics().setDepth(2.6);
  creerHudBoss(scene, boss);
}

function brancherNekharos(scene, boss) {
  // Après le dessin du joueur : il change de pose quand la momie le saisit, et range l’épée qu’il a lancée.
  // Appelé à la première image du combat, pour passer après terminerImage, que la scène installe après le boss.
  boss.branche = true;
  const suivre = () => {
    tenirMarionnette.call(scene);
    if (scene.boss === boss && boss.epeeLancee && scene.epee) scene.epee.setVisible(false);
  };
  scene.events.on("postupdate", suivre);
  const retirer = () => scene.events.off("postupdate", suivre);
  boss.once("destroy", () => {
    // Le tombeau, la dalle et les effets disparaissent avec le boss.
    retirer();
    nettoyerNekharos(boss);
  });
  scene.events.once("shutdown", retirer);
}

function nettoyerNekharos(boss) {
  // Détruit tout ce que terminerBoss ne connaît pas.
  for (const nom of ["sol", "tombeauFond", "tombeauFace", "dalle", "monticule", "jambe", "effets", "epeeVolante"]) {
    if (boss[nom]) {
      boss[nom].destroy();
      boss[nom] = null;
    }
  }
  for (const bloc of boss.blocs) bloc.image.destroy();
  boss.blocs.length = 0;
  boss.tornades.length = 0;
}

function changerEtatNekharos(scene, boss, etat, cinematique) {
  // Ouvre une étape. Le boss ne peut être touché qu’en combat.
  boss.etat = etat;
  boss.etatTemps = 0;
  boss.cinematique = cinematique;
  const index = scene.ennemis.indexOf(boss);
  if (etat === "combat" && index === -1) scene.ennemis.push(boss);
  if (etat !== "combat" && etat !== "enrage" && index !== -1) {
    scene.grilleHorde?.oublier(boss);
    scene.ennemis.splice(index, 1);
  }
}

function poserNekharos(boss, geste, rang) {
  // Affiche l’image « rang » du geste demandé.
  let image = NEKHAROS_IMAGES[geste] + rang;
  if (boss.phase2 && NEKHAROS_GESTES_NUS.includes(geste)) image += 56;
  boss.sprite.setFrame(image);
}

function bouclerNekharos(boss, geste, nombre, duree) {
  // Joue un geste en boucle selon l’âge du boss.
  poserNekharos(boss, geste, Math.floor(boss.age / duree) % nombre);
}

function piedsNekharos(boss) {
  // Hauteur du sol sous les pieds du boss.
  return boss.y + NEKHAROS_PIEDS;
}

function pointNekharos(boss, point) {
  // Convertit un point de la case de dessin en position dans le monde, selon le côté où il regarde.
  return {
    x: boss.x + (point.x - NEKHAROS_CASE.milieu) * NEKHAROS_ECHELLE * boss.sens,
    y: piedsNekharos(boss) - boss.hauteurSaut + (point.y - NEKHAROS_CASE.pieds) * NEKHAROS_ECHELLE,
  };
}

function placerNekharos(boss) {
  // Pose le corps, son ombre et ses secousses.
  let x = boss.x + boss.jitterX;
  if (boss.impactTemps > 0) x += boss.impactX * 6 * Math.sin(boss.impactTemps / BOSS_REACTION_DUREE * Math.PI);
  boss.sprite.setPosition(Math.round(x), Math.round(piedsNekharos(boss) - boss.hauteurSaut + boss.jitterY));
  boss.sprite.setFlipX(boss.sens < 0);
  if (!boss.sprite.visible || boss.sansOmbre) return;
  const taille = Math.max(0.4, 1 - boss.hauteurSaut / 400);
  boss.ombre.fillStyle(0x1c0c16, 0.32 * taille);
  boss.ombre.fillEllipse(boss.x, piedsNekharos(boss), 230 * taille, 46 * taille);
}

function regarderJoueur(scene, boss) {
  // Tourne le boss vers le joueur, avec une petite marge pour ne pas trembler quand il est juste devant.
  const ecart = scene.joueur.x - boss.x;
  if (Math.abs(ecart) > 24) boss.sens = ecart < 0 ? -1 : 1;
}

function distanceNekharos(scene, boss) {
  // Distance entre le joueur et les pieds du boss, là où il frappe.
  return Math.hypot(scene.joueur.x - boss.x, scene.joueur.y - piedsNekharos(boss) + 40);
}

function nombreLancers(numero) {
  // Un bloc la première fois, deux la deuxième, puis trois au maximum.
  return Math.min(3, numero);
}

function choisirAttaqueNekharos(boss, distance) {
  // Contre un joueur collé à lui : piétine puis l’empoigne, à tour de rôle, pour qu’il ne puisse pas rester dessous.
  // À distance, la saisie à la bande revient souvent entre les autres attaques de sa phase.
  if (distance < 210) {
    boss.proches++;
    return boss.proches % 2 === 1 ? "pietine" : "bande";
  }
  if (distance > 600) return null;
  const cycle = boss.phase2 ? ["rayons", "bande", "tornades", "bande"] : ["bande", "bloc", "bande"];
  let type = cycle[boss.rang % cycle.length];
  if (type === "tornades" && boss.tornades.length > 0) type = "rayons";
  boss.rang++;
  return type;
}

function lancerAttaqueNekharos(boss, type) {
  // Prépare l’état d’une attaque. Chaque attaque garde son propre chronomètre.
  boss.attaque = { type, temps: 0, compte: 0, touche: false };
  if (type === "bloc") {
    boss.attaquesBloc++;
    boss.attaque.nombre = nombreLancers(boss.attaquesBloc);
  }
}

function blesserParNekharos(scene, boss, degats, x, y, temps) {
  // Blesse le joueur s’il n’est pas protégé par son délai d’invulnérabilité.
  if (temps < scene.joueur.prochainDegat) return false;
  infligerDegatsJoueur(scene.joueur, degatsBoss(scene, degats), x, y, temps, scene);
  return true;
}

function viserNekharos(scene, avance) {
  // Vise un peu devant un joueur qui court, pour qu’il doive changer de direction.
  const joueur = scene.joueur;
  const norme = Math.hypot(joueur.marcheX || 0, joueur.marcheY || 0) || 1;
  return {
    x: joueur.x + avance * (joueur.marcheX || 0) / norme,
    y: joueur.y + avance * (joueur.marcheY || 0) / norme,
  };
}

function avancerCombatNekharos(scene, boss, delta, temps) {
  // Court vers le joueur s’il s’éloigne, sinon reste en garde puis lance l’attaque suivante.
  if (boss.attaque) {
    boss.attaque.temps += delta;
    NEKHAROS_ATTAQUES[boss.attaque.type](scene, boss, boss.attaque, delta, temps);
    return;
  }
  regarderJoueur(scene, boss);
  const distance = distanceNekharos(scene, boss);
  const phase = boss.phase2 ? 1 : 0;
  if (distance > NEKHAROS_COURSE.depart || (boss.court && distance > NEKHAROS_COURSE.arret)) {
    boss.court = true;
    const dx = scene.joueur.x - boss.x;
    const dy = scene.joueur.y - 40 - boss.y;
    const norme = Math.hypot(dx, dy) || 1;
    const pas = NEKHAROS_COURSE.vitesse[phase] * delta / 1000;
    boss.x += dx / norme * pas;
    boss.y += dy / norme * pas;
    bouclerNekharos(boss, boss.phase2 ? "course2" : "course", 4, 110);
    if (Math.floor(boss.age / 220) !== Math.floor((boss.age - delta) / 220)) {
      scene.cameras.main.shake(70, 0.002);
      semerSable(boss, boss.x + (Math.random() - 0.5) * 80, piedsNekharos(boss), 3, 70);
    }
  } else {
    boss.court = false;
    bouclerNekharos(boss, boss.phase2 ? "garde2" : "garde", 4, 400);
  }
  boss.attente -= delta;
  if (boss.attente > 0) return;
  const type = choisirAttaqueNekharos(boss, distance);
  if (type) {
    boss.court = false;
    lancerAttaqueNekharos(boss, type);
  }
}

function finirAttaqueNekharos(boss) {
  // Rend la main à la course et à la garde pendant un court repos.
  boss.attaque = null;
  boss.attente = NEKHAROS_REPOS[boss.phase2 ? 1 : 0];
}

function avancerBlocNekharos(scene, boss, attaque, delta) {
  // Arrache un bloc du sol, le soulève puis le jette sur le joueur. Recommence selon le nombre de lancers.
  const t = attaque.temps - attaque.compte * NEKHAROS_BLOC.duree;
  if (t < 450) {
    poserNekharos(boss, "arrache", 0);
    if (t - delta < 200 && t >= 200) {
      scene.sonCombat?.("anubisSable");
      scene.cameras.main.shake(120, 0.005);
      semerSable(boss, boss.x, piedsNekharos(boss), 14, 150);
    }
  } else if (t < NEKHAROS_BLOC.lancer - 100) {
    poserNekharos(boss, "souleve", Math.min(2, Math.floor((t - 450) / 150)));
  } else {
    poserNekharos(boss, "lance", t < NEKHAROS_BLOC.lancer + 60 ? 0 : 1);
  }
  if (t >= 200 && t < NEKHAROS_BLOC.lancer) {
    // Le bloc suit ses mains, du sol jusqu’au-dessus de sa tête.
    const leve = Math.min(1, Math.max(0, (t - 300) / 600));
    const haut = pointNekharos(boss, NEKHAROS_MAINS.bloc);
    attaque.blocX = boss.x + (haut.x - boss.x) * leve;
    attaque.blocY = piedsNekharos(boss) - 20 + (haut.y - piedsNekharos(boss) + 20) * leve;
    dessinerBlocTenu(scene, boss, attaque);
  }
  if (t >= NEKHAROS_BLOC.annonce - delta && t < NEKHAROS_BLOC.annonce) {
    attaque.cible = viserNekharos(scene, 140);
  }
  if (attaque.cible && t < NEKHAROS_BLOC.lancer) {
    dessinerCercleDanger(boss.dessin, attaque.cible.x, attaque.cible.y, NEKHAROS_BLOC.rayon, (t - NEKHAROS_BLOC.annonce) / 250, false);
  }
  if (t >= NEKHAROS_BLOC.lancer && !attaque.lance) {
    attaque.lance = true;
    lancerBloc(scene, boss, attaque);
  }
  if (t < NEKHAROS_BLOC.duree) return;
  attaque.compte++;
  attaque.lance = false;
  attaque.cible = null;
  if (attaque.compte >= attaque.nombre) finirAttaqueNekharos(boss);
}

function dessinerBlocTenu(scene, boss, attaque) {
  // Le bloc porté reste une image : on l’affiche au-dessus des mains.
  if (!attaque.image) attaque.image = scene.add.image(0, 0, "nekharos-bloc").setScale(NEKHAROS_ECHELLE).setDepth(1.55);
  attaque.image.setVisible(true).setPosition(Math.round(attaque.blocX), Math.round(attaque.blocY)).setRotation(0);
}

function lancerBloc(scene, boss, attaque) {
  // Le bloc quitte les mains et vole en cloche vers la zone annoncée.
  const depart = { x: attaque.blocX, y: attaque.blocY };
  const cible = attaque.cible || { x: scene.joueur.x, y: scene.joueur.y };
  const image = attaque.image || scene.add.image(depart.x, depart.y, "nekharos-bloc").setScale(NEKHAROS_ECHELLE).setDepth(1.55);
  attaque.image = null;
  boss.blocs.push({ image, depart, cible, temps: 0, tourne: boss.sens });
  scene.sonCombat?.("anubisFend");
  noteBoss(scene, 90, 0.25, 0.12, 0, "sawtooth", 50);
}

function avancerBlocsLances(scene, boss, delta, temps) {
  // Fait voler chaque bloc. À l’arrivée, il blesse le joueur dans la zone puis éclate.
  for (let i = boss.blocs.length - 1; i >= 0; i--) {
    const bloc = boss.blocs[i];
    bloc.temps += delta;
    const p = Math.min(1, bloc.temps / NEKHAROS_BLOC.vol);
    const x = bloc.depart.x + (bloc.cible.x - bloc.depart.x) * p;
    const y = bloc.depart.y + (bloc.cible.y - bloc.depart.y) * p - NEKHAROS_BLOC.hauteur * Math.sin(Math.PI * p);
    bloc.image.setPosition(Math.round(x), Math.round(y)).setRotation(bloc.tourne * p * 5);
    boss.ombre.fillStyle(0x1c0c16, 0.18 + 0.2 * p);
    boss.ombre.fillEllipse(bloc.cible.x, bloc.cible.y + 10, 40 + 50 * p, 14 + 14 * p);
    dessinerCercleDanger(boss.dessin, bloc.cible.x, bloc.cible.y, NEKHAROS_BLOC.rayon, 0.6 + 0.4 * p, false);
    if (p < 1) continue;
    if (joueurDansCercle(scene.joueur, bloc.cible.x, bloc.cible.y, NEKHAROS_BLOC.rayon)) {
      blesserParNekharos(scene, boss, NEKHAROS_DEGATS.bloc, bloc.cible.x, bloc.cible.y, temps);
    }
    scene.cameras.main.shake(160, 0.01);
    scene.sonCombat?.("anubisImpact");
    semerSable(boss, bloc.cible.x, bloc.cible.y, 18, 190, true);
    boss.eclats = boss.eclats || [];
    boss.eclats.push({ x: bloc.cible.x, y: bloc.cible.y, temps: 0 });
    bloc.image.destroy();
    boss.blocs.splice(i, 1);
  }
}

function positionMainBande(boss, attaque) {
  // La première bande part de la main tournée vers le joueur, la seconde de l’autre main.
  return pointNekharos(boss, attaque.compte === 0 ? NEKHAROS_MAINS.bande : NEKHAROS_MAINS.bande2);
}

function avancerBandeNekharos(scene, boss, attaque, delta, temps) {
  // Lance une bande vers le joueur. S’il est pris, il est ramené et frappé. S’il esquive, l’autre main relance.
  if (attaque.prise) return avancerPriseNekharos(scene, boss, attaque, delta, temps);
  const geste = attaque.compte === 0 ? "bande" : "bande2";
  const t = attaque.temps;
  if (t < NEKHAROS_BANDE.armer) {
    regarderJoueur(scene, boss);
    poserNekharos(boss, geste, 0);
    attaque.cible = viserNekharos(scene, 90);
    return;
  }
  poserNekharos(boss, geste, t < NEKHAROS_BANDE.armer + 100 ? 1 : 2);
  const main = positionMainBande(boss, attaque);
  // Un joueur à portée de main est empoigné tout de suite : la bande ne servirait à rien.
  if (!attaque.depart && distanceNekharos(scene, boss) < NEKHAROS_BANDE.proche && !scene.joueur.aTerre) {
    saisirJoueur(scene, boss, attaque);
    return;
  }
  if (!attaque.depart) {
    attaque.depart = main;
    const dx = attaque.cible.x - main.x;
    const dy = attaque.cible.y - main.y;
    const norme = Math.hypot(dx, dy) || 1;
    attaque.dx = dx / norme;
    attaque.dy = dy / norme;
    attaque.longueur = 0;
    attaque.retour = false;
    scene.sonCombat?.("anubisFend");
  }
  if (!attaque.retour) {
    attaque.longueur = Math.min(NEKHAROS_BANDE.portee, attaque.longueur + NEKHAROS_BANDE.vitesse * delta / 1000);
    const bout = { x: main.x + attaque.dx * attaque.longueur, y: main.y + attaque.dy * attaque.longueur };
    if (Math.hypot(scene.joueur.x - bout.x, scene.joueur.y - bout.y) < NEKHAROS_BANDE.prise && !scene.joueur.aTerre) {
      saisirJoueur(scene, boss, attaque);
      return;
    }
    if (attaque.longueur >= NEKHAROS_BANDE.portee) attaque.retour = true;
  } else {
    attaque.longueur -= NEKHAROS_BANDE.vitesse * 1.4 * delta / 1000;
  }
  dessinerBande(boss.effets, main, attaque.dx, attaque.dy, Math.max(0, attaque.longueur), boss.age);
  if (attaque.longueur > 0 || !attaque.retour) return;
  // La bande est revenue : l’autre main tente sa chance, puis l’attaque s’arrête.
  if (attaque.compte === 0) {
    attaque.compte = 1;
    attaque.temps = 0;
    attaque.depart = null;
    return;
  }
  finirAttaqueNekharos(boss);
}

function dessinerBande(dessin, main, dx, dy, longueur, age) {
  // Une bande de lin qui ondule, en gros pixels, du poing jusqu’à son extrémité.
  const nx = -dy;
  const ny = dx;
  for (let d = 0; d < longueur; d += 6) {
    const onde = Math.sin(d * 0.06 - age * 0.02) * Math.min(10, d * 0.05);
    const x = Math.round((main.x + dx * d + nx * onde) / 2) * 2;
    const y = Math.round((main.y + dy * d + ny * onde) / 2) * 2;
    dessin.fillStyle(0x120c14, 1);
    dessin.fillRect(x - 6, y - 6, 12, 12);
    dessin.fillStyle(d % 24 < 12 ? 0xd6b98a : 0xa8875f, 1);
    dessin.fillRect(x - 4, y - 4, 8, 8);
  }
  // L’extrémité effilochée.
  const bx = main.x + dx * longueur;
  const by = main.y + dy * longueur;
  dessin.fillStyle(0xf2e0b4, 1);
  for (let k = 0; k < 3; k++) {
    dessin.fillRect(Math.round(bx + nx * (k - 1) * 8) - 3, Math.round(by + ny * (k - 1) * 8) - 3, 6, 10);
  }
}

function saisirJoueur(scene, boss, attaque) {
  // La bande s’enroule autour du joueur : il ne contrôle plus rien jusqu’à la fin du coup de poing.
  attaque.prise = { temps: 0, departX: scene.joueur.x, departY: scene.joueur.y };
  boss.cinematique = true;
  scene.sonCombat?.("anubisSaisie");
  scene.cameras.main.shake(120, 0.006);
}

function avancerPriseNekharos(scene, boss, attaque, delta, temps) {
  // Ramène le joueur d’un coup sec devant le boss, puis le projette loin d’un coup de poing.
  const prise = attaque.prise;
  prise.temps += delta;
  const joueur = scene.joueur;
  const arriveeX = boss.x + boss.sens * 150;
  const arriveeY = boss.y + 40;
  if (prise.temps < 420) {
    poserNekharos(boss, "tire", prise.temps < 200 ? 0 : 1);
    const p = Math.pow(Math.min(1, prise.temps / 380), 2.2);
    joueur.x = prise.departX + (arriveeX - prise.departX) * p;
    joueur.y = prise.departY + (arriveeY - prise.departY) * p;
    boss.marionnette = { image: MALMENE.plie + Math.floor(prise.temps / 45) % 4, rotation: -0.3 * boss.sens, profondeur: 1.65 };
    const main = pointNekharos(boss, NEKHAROS_MAINS.bande);
    const dx = joueur.x - main.x;
    const dy = joueur.y - 30 - main.y;
    const longueur = Math.hypot(dx, dy);
    dessinerBande(boss.effets, main, dx / (longueur || 1), dy / (longueur || 1), longueur, boss.age);
    if (prise.temps - delta < 200 && prise.temps >= 200) scene.sonCombat?.("anubisTraine");
    return;
  }
  if (prise.temps < 700) {
    poserNekharos(boss, "poing", 0);
    joueur.x = arriveeX;
    joueur.y = arriveeY;
    boss.marionnette = { image: MALMENE.genou, rotation: 0, profondeur: 1.65 };
    return;
  }
  poserNekharos(boss, "poing", prise.temps < 1000 ? 1 : 2);
  if (!prise.frappe) {
    prise.frappe = true;
    boss.gel = 110;
    const poing = pointNekharos(boss, NEKHAROS_MAINS.poing);
    infligerDegatsJoueur(joueur, degatsBoss(scene, NEKHAROS_DEGATS.poing), poing.x, poing.y, temps, scene);
    scene.sonCombat?.("anubisPoing");
    scene.cameras.main.shake(320, 0.022);
    scene.cameras.main.flash(120, 255, 240, 200);
    boss.eclats = boss.eclats || [];
    boss.eclats.push({ x: joueur.x, y: joueur.y, temps: 0 });
    boss.projection = { x: boss.sens, y: -0.25, reste: 560 };
  }
  boss.marionnette = { image: MALMENE.cambre + Math.floor(prise.temps / 90) % 2, rotation: boss.sens * (prise.temps - 700) / 90, profondeur: 1.65 };
  if (prise.temps < 1250) return;
  boss.marionnette = null;
  boss.cinematique = false;
  finirAttaqueNekharos(boss);
}

function projeterJoueur(scene, boss, delta) {
  // Le joueur frappé glisse loin du boss en ralentissant, sans traverser les obstacles.
  const projection = boss.projection;
  if (!projection) return;
  const avant = projection.reste;
  projection.reste = Math.max(0, avant - delta);
  const pas = 620 * (avant * avant - projection.reste * projection.reste) / (560 * 560);
  deplacerCarre(scene.joueur, projection.x * pas, projection.y * pas, scene.ennemis);
  if (projection.reste === 0) boss.projection = null;
}

function lacherJoueur(boss) {
  // Annule une saisie en cours, par exemple quand la mue commence.
  boss.marionnette = null;
  boss.projection = null;
}

function avancerPietineNekharos(scene, boss, attaque, delta, temps) {
  // Lève un pied puis l’abat : le cercle annoncé autour du pied blesse au moment du choc.
  const t = attaque.temps;
  const geste = boss.phase2 ? "pietine2" : "pietine";
  if (!attaque.pied) {
    regarderJoueur(scene, boss);
    // Le choc part sous le corps, un peu vers l’avant : se cacher sous ses jambes ne protège plus.
    const pied = pointNekharos(boss, NEKHAROS_MAINS.pied);
    attaque.pied = { x: (pied.x + boss.x) / 2, y: pied.y - 20 };
  }
  const p = NEKHAROS_PIETINE;
  if (t < p.leve) poserNekharos(boss, geste, 0);
  else if (t < p.tenu) poserNekharos(boss, geste, 1);
  else poserNekharos(boss, geste, 2);
  if (t < p.tenu) {
    dessinerCercleDanger(boss.dessin, attaque.pied.x, attaque.pied.y, p.rayon, t / p.tenu, false);
  } else if (!attaque.touche) {
    attaque.touche = true;
    if (joueurDansCercle(scene.joueur, attaque.pied.x, attaque.pied.y, p.rayon)) {
      blesserParNekharos(scene, boss, NEKHAROS_DEGATS.pietine, attaque.pied.x, attaque.pied.y, temps);
    }
    scene.cameras.main.shake(220, 0.016);
    scene.sonCombat?.("anubisImpact");
    semerSable(boss, attaque.pied.x, attaque.pied.y, 22, 230, true);
  } else if (t < p.tenu + 260) {
    dessinerEclatsBoss(boss.dessin, attaque.pied.x, attaque.pied.y, (t - p.tenu) / 260, p.rayon, 0xe8b978);
  }
  if (t >= p.fin) finirAttaqueNekharos(boss);
}

function distanceAuRayon(joueur, depart, angle, longueur) {
  // Distance entre le joueur et le segment du rayon. Sert à savoir s’il est touché.
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const px = joueur.x - depart.x;
  const py = joueur.y - depart.y;
  const avance = Math.max(0, Math.min(longueur, px * dx + py * dy));
  return Math.hypot(px - dx * avance, py - dy * avance);
}

function avancerRayonsNekharos(scene, boss, attaque, delta, temps) {
  // Cinq rayons verts partent un par un de la gemme. Chaque tir vise le joueur à la fin de sa charge.
  const r = NEKHAROS_RAYON;
  const cycle = r.charge + r.tir + 80;
  const numero = Math.floor(attaque.temps / cycle);
  if (numero >= r.tirs) return finirAttaqueNekharos(boss);
  const t = attaque.temps - numero * cycle;
  const gemme = pointNekharos(boss, NEKHAROS_MAINS.gemme);
  if (t < r.charge) {
    regarderJoueur(scene, boss);
    poserNekharos(boss, "rayon", 0);
    // La visée suit le joueur puis se fige un instant avant le tir pour laisser le temps d’esquiver.
    if (t < r.charge - 180) attaque.angle = Math.atan2(scene.joueur.y - 20 - gemme.y, scene.joueur.x - gemme.x);
    dessinerViseeNekharos(boss.effets, gemme, attaque.angle, t / r.charge);
    dessinerLueurGemme(boss.effets, gemme, t / r.charge);
    attaque.touche = false;
    return;
  }
  poserNekharos(boss, "rayon", 1);
  if (t - delta < r.charge) {
    scene.sonCombat?.("anubisRayon");
    scene.cameras.main.shake(90, 0.004);
  }
  const reste = 1 - (t - r.charge) / r.tir;
  dessinerRayon(boss.effets, gemme, attaque.angle, r.portee, Math.max(0, reste));
  dessinerLueurGemme(boss.effets, gemme, 1);
  if (!attaque.touche && t < r.charge + r.tir * 0.7 && distanceAuRayon(scene.joueur, gemme, attaque.angle, r.portee) < r.largeur) {
    attaque.touche = blesserParNekharos(scene, boss, NEKHAROS_DEGATS.rayon, gemme.x, gemme.y, temps);
  }
}

function dessinerViseeNekharos(dessin, depart, angle, progression) {
  // Une ligne pointillée qui s’épaissit montre où partira le rayon.
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  dessin.fillStyle(0x5cf07c, 0.25 + 0.5 * progression);
  for (let d = 30; d < NEKHAROS_RAYON.portee; d += 22) {
    const taille = 2 + Math.round(progression * 2) * 2;
    dessin.fillRect(Math.round(depart.x + dx * d) - taille / 2, Math.round(depart.y + dy * d) - taille / 2, taille, taille);
  }
}

function dessinerLueurGemme(dessin, gemme, force) {
  // La gemme grossit en lumière pendant la charge.
  const taille = 6 + Math.round(force * 6) * 2;
  dessin.fillStyle(0x17a04a, 0.5 * force);
  dessin.fillRect(gemme.x - taille, gemme.y - taille, taille * 2, taille * 2);
  dessin.fillStyle(0xd4ffd8, 0.6 + 0.4 * force);
  dessin.fillRect(gemme.x - 4, gemme.y - 6, 8, 12);
}

function dessinerRayon(dessin, depart, angle, longueur, force) {
  // Le rayon : un large halo vert, un cœur clair, puis il s’amincit en disparaissant.
  const fin = { x: depart.x + Math.cos(angle) * longueur, y: depart.y + Math.sin(angle) * longueur };
  const couches = [[34, 0x0b4a26], [24, 0x17a04a], [14, 0x5cf07c], [6, 0xd4ffd8]];
  for (const [largeur, couleur] of couches) {
    dessin.lineStyle(Math.max(2, largeur * force), couleur, 1);
    dessin.lineBetween(depart.x, depart.y, fin.x, fin.y);
  }
}

function avancerCriTornades(scene, boss, attaque) {
  // Il hurle, puis quatre tornades de sable naissent autour du joueur et tournent autour de lui.
  bouclerNekharos(boss, "cri2", 2, 120);
  if (!attaque.crie) {
    attaque.crie = true;
    scene.sonCombat?.("anubisCri");
    scene.cameras.main.shake(NEKHAROS_TORNADES.cri, 0.01);
  }
  const rayon = attaque.temps * 0.9;
  boss.effets.lineStyle(6, 0x5cf07c, Math.max(0, 1 - attaque.temps / NEKHAROS_TORNADES.cri));
  boss.effets.strokeEllipse(boss.x, piedsNekharos(boss), rayon * 2, rayon * 0.8);
  if (attaque.temps < NEKHAROS_TORNADES.cri) return;
  boss.tornades = creerTornades(scene.joueur.x, scene.joueur.y);
  finirAttaqueNekharos(boss);
}

function creerTornades(centreX, centreY) {
  // Quatre tornades en croix autour du point donné. Elles partent loin et se resserrent.
  const tornades = [];
  for (let i = 0; i < 4; i++) {
    tornades.push({ centreX, centreY, angle: i * Math.PI / 2 + Math.PI / 4, temps: 0, x: centreX, y: centreY });
  }
  return tornades;
}

function placerTornade(tornade) {
  // Le rayon de l’orbite se resserre puis s’élargit à nouveau, pour obliger le joueur à bouger.
  const p = tornade.temps / NEKHAROS_TORNADES.duree;
  const rayon = 330 - 210 * Math.sin(Math.PI * p);
  tornade.x = tornade.centreX + Math.cos(tornade.angle) * rayon;
  tornade.y = tornade.centreY + Math.sin(tornade.angle) * rayon * 0.7;
}

function avancerTornades(scene, boss, delta, temps) {
  // Fait tourner les tornades, blesse le joueur qui les touche, puis les dissipe.
  for (let i = boss.tornades.length - 1; i >= 0; i--) {
    const tornade = boss.tornades[i];
    tornade.temps += delta;
    tornade.angle += NEKHAROS_TORNADES.vitesse * delta / 1000;
    placerTornade(tornade);
    const vie = Math.min(1, tornade.temps / 400, (NEKHAROS_TORNADES.duree - tornade.temps) / 400);
    dessinerTornade(boss, tornade, Math.max(0, vie));
    if (vie > 0.6 && Math.hypot(scene.joueur.x - tornade.x, scene.joueur.y - tornade.y) < NEKHAROS_TORNADES.rayon) {
      blesserParNekharos(scene, boss, NEKHAROS_DEGATS.tornade, tornade.x, tornade.y, temps);
    }
    if (tornade.temps >= NEKHAROS_TORNADES.duree) boss.tornades.splice(i, 1);
  }
}

function dessinerTornade(boss, tornade, vie) {
  // Des anneaux de sable en gros pixels, de plus en plus larges vers le haut, qui tournent à des vitesses différentes.
  const dessin = boss.effets;
  boss.ombre.fillStyle(0x1c0c16, 0.25 * vie);
  boss.ombre.fillEllipse(tornade.x, tornade.y + 8, 80, 22);
  const couleurs = [0x7a5230, 0xb07a3e, 0xc98f4e, 0xe8b978, 0xf4d39a];
  for (let etage = 0; etage < 11; etage++) {
    const largeur = (16 + etage * 8) * vie;
    const hauteur = tornade.y - etage * 18 * vie;
    const decalage = Math.sin(tornade.temps / 160 + etage * 0.7) * etage * 2;
    // Le cœur sombre de la colonne, puis les grains qui tournent autour.
    dessin.fillStyle(0x7a5230, 0.55 * vie);
    dessin.fillRect(Math.round(tornade.x + decalage - largeur * 0.45), Math.round(hauteur - 6), Math.round(largeur * 0.9), 12);
    for (let k = 0; k < 16; k++) {
      const angle = tornade.temps / (80 + etage * 6) + k * Math.PI / 8;
      const x = Math.round((tornade.x + decalage + Math.cos(angle) * largeur) / 2) * 2;
      const y = Math.round((hauteur + Math.sin(angle) * largeur * 0.28) / 2) * 2;
      // Les grains de l’arrière sont plus sombres que ceux de devant.
      const devant = Math.sin(angle) > 0;
      dessin.fillStyle(couleurs[devant ? 2 + (k % 3) : k % 2], vie);
      dessin.fillRect(x - 5, y - 4, 10, 8);
    }
    if (etage % 3 === 1) {
      dessin.fillStyle(0x5cf07c, vie);
      const angle = -tornade.temps / 120 + etage;
      dessin.fillRect(Math.round(tornade.x + Math.cos(angle) * largeur * 0.8), Math.round(hauteur), 4, 4);
    }
  }
}

function semerSable(boss, x, y, nombre, force, gerbe) {
  // Lance des grains de sable qui retombent au sol.
  for (let i = 0; i < nombre; i++) {
    const angle = gerbe ? Math.random() * Math.PI * 2 : -Math.PI / 2 + (Math.random() - 0.5) * 2;
    const vitesse = force * (0.4 + Math.random() * 0.6);
    boss.grains.push({
      x: x + (Math.random() - 0.5) * 30, y, sol: y + (Math.random() - 0.5) * 24,
      vx: Math.cos(angle) * vitesse, vy: -Math.abs(Math.sin(angle)) * vitesse - force * 0.6,
      temps: 0, duree: 500 + Math.random() * 400, couleur: [0xc98f4e, 0xe8b978, 0xb07a3e][i % 3],
    });
  }
}

function avancerGrainsNekharos(boss, delta) {
  // Fait retomber les grains, puis les efface.
  for (let i = boss.grains.length - 1; i >= 0; i--) {
    const grain = boss.grains[i];
    grain.temps += delta;
    grain.vy += 900 * delta / 1000;
    grain.x += grain.vx * delta / 1000;
    grain.y = Math.min(grain.sol, grain.y + grain.vy * delta / 1000);
    const vie = 1 - grain.temps / grain.duree;
    if (vie <= 0) {
      boss.grains.splice(i, 1);
      continue;
    }
    boss.effets.fillStyle(grain.couleur, vie);
    boss.effets.fillRect(Math.round(grain.x / 2) * 2, Math.round(grain.y / 2) * 2, 4, 4);
  }
}

function avancerEclatsNekharos(boss, delta) {
  // Les éclats de pierre des impacts, avec la fonction commune aux boss.
  if (!boss.eclats) return;
  for (let i = boss.eclats.length - 1; i >= 0; i--) {
    const eclat = boss.eclats[i];
    eclat.temps += delta;
    const p = eclat.temps / 420;
    if (p >= 1) {
      boss.eclats.splice(i, 1);
      continue;
    }
    dessinerEclatsBoss(boss.dessin, eclat.x, eclat.y, p, 110, 0xe2b878);
  }
}

function avancerNekharos(scene, boss, delta, temps) {
  // Avance l’étape en cours puis les effets qui vivent seuls : blocs, tornades, sable.
  if (!boss.branche) brancherNekharos(scene, boss);
  delta = Math.min(delta, 50);
  if (boss.gel > 0) {
    boss.gel -= delta;
    delta = 0;
  }
  if (scene.tempsFige && !boss.cinematique && boss.etat === "combat") delta = 0;
  boss.age += delta;
  boss.etatTemps += delta;
  boss.effets.clear();
  boss.sol.clear();
  actualiserImpactBoss(boss, delta);
  boss.pvAffiche = Math.max(boss.pv, boss.pvAffiche - 520 * delta / 1000);
  const pvAvant = scene.joueur.pv;
  if (boss.etat === "combat" && !boss.phase2 && boss.pv <= boss.pvMax / 2) commencerMueNekharos(scene, boss);
  if (boss.etat === "arrivee") avancerArriveeNekharos(scene, boss, delta);
  else if (boss.etat === "enrage") avancerMueNekharos(scene, boss, delta);
  else if (boss.etat === "vaincu") avancerMortNekharos(scene, boss, delta);
  else avancerCombatNekharos(scene, boss, delta, temps);
  if (!boss.active) return false;
  if (boss.etat === "combat") {
    avancerBlocsLances(scene, boss, delta, temps);
    avancerTornades(scene, boss, delta, temps);
    if (!boss.cinematique) ecarterJoueurDuBoss(scene, boss);
  }
  projeterJoueur(scene, boss, delta);
  effacerDalle(boss);
  avancerLambeaux(boss, delta);
  avancerGrainsNekharos(boss, delta);
  avancerEclatsNekharos(boss, delta);
  placerNekharos(boss);
  if (boss.hud) dessinerBarreBoss(boss);
  return scene.joueur.pv !== pvAvant;
}
