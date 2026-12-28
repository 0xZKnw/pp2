// Nekhâros, momie géante de l’Antiquité. Ce fichier contient sa préparation, son combat et ses attaques.
// L’entrée par le tombeau, la mue et la mort sont dans nekharos-scenes.js. Son corps est dessiné dans nekharos-dessin.js.
// boss.x et boss.y sont le centre du corps. Les pieds sont NEKHAROS_PIEDS pixels plus bas. Les durées sont en millisecondes.
const NEKHAROS_PV = 3200;
const NEKHAROS_PIEDS = 120;
const NEKHAROS_ECHELLE = 2;
const NEKHAROS_DEGATS = { bloc: 16, poing: 24, pietine: 18, rayon: 10, tornade: 12 };
// Taille du dessin du corps, ligne de ses pieds et milieu du corps (en pixels du dessin).
const NEKHAROS_CASE = { largeur: 340, hauteur: 276, pieds: 266, milieu: 170 };
const NEKHAROS_LIGNE_PIEDS = NEKHAROS_CASE.pieds / NEKHAROS_CASE.hauteur;
// Points de la case (en pixels du dessin) d’où partent les coups, pour une momie tournée vers la droite.
const NEKHAROS_MAINS = {
  bande: { x: 279, y: 162 }, bande2: { x: 219, y: 165 },
};
const NEKHAROS_COURSE = { depart: 380, arret: 250, vitesse: [176, 198], pas: 114, avance: 7, profondeur: 4.5 };
const NEKHAROS_RECUL = { contact: 210, seuil: 2400, distance: 430, impulsion: 220, sol: 780, fin: 980 };
const NEKHAROS_REPOS = [1100, 800];
const NEKHAROS_BLOC = { nombre: 4, annonce: 450, lancer: 1000, volMin: 140, volMax: 460, rayon: 72, hauteur: 170, duree: 1150 };
const NEKHAROS_BANDE = { vitesse: 1460, portee: 540, prise: 36, armer: 512 };
const NEKHAROS_PIETINE = { leve: 300, tenu: 650, fin: 1000, rayon: 118 };
// Rayon du centre du corps du joueur, sans les bras ni son arme.
const NEKHAROS_CONTACT_JOUEUR = 10;
const NEKHAROS_RAYON = { tirs: 5, charge: 530, tir: 170, largeur: 26, portee: 950 };
const NEKHAROS_TORNADES = { cri: 1250, duree: 6500, rayon: 42, vitesse: 246 };

const NEKHAROS_ATTAQUES = {
  recul: avancerReculNekharos, bloc: avancerBlocNekharos, bande: avancerBandeNekharos, pietine: avancerPietineNekharos,
  rayons: avancerRayonsNekharos, tornades: avancerCriTornades,
};

function demarrerNekharos(scene) {
  // Prépare le boss encore enterré à droite du joueur. Son tombeau sortira du sable pendant l’arrivée.
  const largeurEcran = scene.scale.width;
  const x = scene.joueur.x + Math.max(220, Math.min(340, largeurEcran * 0.3));
  const y = scene.joueur.y - 30;
  const boss = scene.add.rectangle(x, y, 150, 240).setVisible(false);
  initialiserBoss(scene, boss, "Nekhâros", vieBoss(scene, NEKHAROS_PV));
  boss.messageVictoire = "NEKHÂROS VAINCU !";
  boss.avancer = avancerNekharos;
  Object.assign(boss, {
    nekharos: true, age: 0, etatTemps: 0, cinematique: true, sens: -1,
    contact: 0, attente: 900, rang: 0, proches: 0, gel: 0, jitterX: 0, jitterY: 0, hauteurSaut: 0,
    blocs: [], tornades: [], lambeaux: [], grains: [], marionnette: null, projection: null,
    tombeauX: x, tombeauY: y + NEKHAROS_PIEDS - 90,
  });
  boss.ombre = scene.add.graphics().setDepth(-0.2);
  boss.sol = scene.add.graphics().setDepth(-0.1);
  boss.tombeauFond = scene.add.image(x, y, "nekharos-tombeau", 0).setScale(NEKHAROS_ECHELLE).setDepth(1.2).setVisible(false);
  boss.tombeauFace = scene.add.image(x, y, "nekharos-tombeau", 0).setScale(NEKHAROS_ECHELLE).setDepth(1.6).setVisible(false);
  // Le bas de la jambe disparaît dans la pénombre avant le bord du sarcophage.
  boss.ombreCuve = scene.add.graphics().setDepth(1.52).setVisible(false);
  for (let i = 0; i < 22; i++) {
    boss.ombreCuve.fillStyle(0x1b1014, Math.min(1, (i / 22) ** 2));
    boss.ombreCuve.fillRect(-180, -68 + 2 * i, 360, 2);
  }
  boss.ombreCuve.fillStyle(0x1b1014, 1).fillRect(-180, -24, 360, 24);
  boss.dalle = scene.add.image(x, y, "nekharos-dalle").setScale(NEKHAROS_ECHELLE).setDepth(1.4).setVisible(false);
  boss.monticule = scene.add.image(x, y, "nekharos-monticule").setScale(NEKHAROS_ECHELLE).setDepth(1.45).setVisible(false);
  // Les deux morceaux se chevauchent sous le bracelet de cheville.
  for (const nom of ["jambe", "pied"]) {
    boss[nom] = scene.add.image(x, y, "nekharos-jambe").setScale(NEKHAROS_ECHELLE)
      .setOrigin(JAMBE.axeX / JAMBE.largeur, JAMBE.axeY / JAMBE.hauteur).setDepth(1.5).setVisible(false);
  }
  boss.pied.setCrop(0, 0, JAMBE.largeur, JAMBE.axeY + 3);
  boss.imageBloc = scene.textures.get("nekharos-bloc").getSourceImage();
  const cle = "nekharos-anime";
  // Conserve un pixel par point du dessin puis applique le même zoom que pour le joueur et son épée.
  boss.toile = scene.textures.exists(cle) ? scene.textures.get(cle) :
    scene.textures.createCanvas(cle, NEKHAROS_CASE.largeur, NEKHAROS_CASE.hauteur);
  boss.sprite = scene.add.image(x, y, cle).setScale(NEKHAROS_ECHELLE).setDepth(1.5).setVisible(false);
  boss.sprite.setOrigin(0.5, NEKHAROS_LIGNE_PIEDS);
  boss.ventsArriere = scene.add.graphics().setDepth(1.4);
  boss.dessin = scene.add.graphics().setDepth(1.7);
  boss.effets = scene.add.graphics().setDepth(2.6);
  creerHudBoss(scene, boss);
}

function brancherNekharos(scene, boss) {
  // Après le dessin du joueur : il change de pose quand la momie le saisit, et range l’épée qu’il a lancée.
  // Appelé à la première image du combat, pour passer après terminerImage, que la scène installe après le boss.
  boss.branche = true;
  boss.interfacePartie = document.getElementById("partie");
  const suivre = () => {
    tenirMarionnette.call(scene);
    if (scene.boss === boss && boss.mort && boss.epeeVolante) animerHerosNekharos(scene, boss);
  };
  scene.events.on("postupdate", suivre);
  const retirer = () => {
    // Ne conserve aucun masque de cinématique au retour au menu.
    scene.events.off("postupdate", suivre);
    boss.interfacePartie.classList.remove("cinematique");
  };
  boss.once("destroy", () => {
    // Le tombeau, la dalle et les effets disparaissent avec le boss.
    retirer();
    nettoyerNekharos(boss);
  });
  scene.events.once("shutdown", retirer);
}

function nettoyerNekharos(boss) {
  // Détruit tout ce que terminerBoss ne connaît pas.
  effacerLinNekharos(boss);
  for (const nom of ["sol", "ventsArriere", "tombeauFond", "tombeauFace", "ombreCuve", "dalle", "monticule", "jambe", "pied", "effets", "epeeVolante"]) {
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
  boss.foulee = null;
  boss.etatTemps = 0;
  boss.cinematique = cinematique;
  const index = scene.ennemis.indexOf(boss);
  if (etat === "combat" && index === -1) scene.ennemis.push(boss);
  if (etat !== "combat" && etat !== "enrage" && index !== -1) {
    scene.grilleHorde?.oublier(boss);
    scene.ennemis.splice(index, 1);
  }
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
  // En combat, une nouvelle pose toutes les 30 ms suffit. Les scènes suivent chaque image, pour garder les mains sur la pierre.
  const nouvellePose = boss.etat !== "combat" || !(boss.age - boss.agePose < 30);
  if (boss.sprite.visible && nouvellePose) {
    dessinerCorpsNekharos(boss);
    boss.agePose = boss.age;
  }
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

function choisirAttaqueNekharos(boss, distance) {
  // Après la mue, il garde le piétinement mais n’a plus de bandes à lancer.
  if (boss.phase2 && boss.tornades.length) {
    return distance < NEKHAROS_RECUL.contact ? "pietine" : null;
  }
  if (distance < NEKHAROS_RECUL.contact) {
    boss.proches++;
    if (boss.proches % 2 === 1) return "pietine";
    if (!boss.phase2) return "bande";
  }
  if (distance > 600) return null;
  const cycle = boss.phase2 ? ["rayons", "tornades"] : ["bande", "bloc", "bande"];
  const type = cycle[boss.rang % cycle.length];
  boss.rang++;
  // Un bond peut déjà avoir déclenché une salve en dehors du cycle.
  return type === "bloc" && boss.derniereAttaque === "bloc" ? "bande" : type;
}

function lancerAttaqueNekharos(boss, type) {
  // Prépare l’état d’une attaque. Chaque attaque garde son propre chronomètre.
  boss.court = false;
  boss.foulee = null;
  boss.attaque = { type, temps: 0, compte: 0, touche: false };
  if (type !== "recul") boss.derniereAttaque = type;
  if (type === "bloc") boss.aPietine = false;
  if (type === "pietine") boss.aPietine = true;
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
  // Compte aussi le temps passé au contact pendant un piétinement, sans couper le geste.
  const distance = distanceNekharos(scene, boss);
  const pression = !boss.phase2 && distance < NEKHAROS_RECUL.contact &&
    !boss.cinematique && boss.attaque?.type !== "recul" && boss.attaque?.type !== "bloc";
  boss.contact = pression ? boss.contact + delta : 0;
  if (boss.attaque) {
    boss.attaque.temps += delta;
    NEKHAROS_ATTAQUES[boss.attaque.type](scene, boss, boss.attaque, delta, temps);
    return;
  }
  regarderJoueur(scene, boss);
  // Réserve un écrasement entre deux bonds, même si le joueur revient tout de suite.
  if (boss.contact >= NEKHAROS_RECUL.seuil && boss.aPietine) {
    boss.aPietine = false;
    boss.contact = 0;
    boss.geste = "recul";
    lancerAttaqueNekharos(boss, "recul");
    boss.attaque.departX = boss.x;
    boss.attaque.arriveeX = scene.joueur.x - boss.sens * NEKHAROS_RECUL.distance;
    return;
  }
  const phase = boss.phase2 ? 1 : 0;
  if (distance > NEKHAROS_COURSE.depart || (boss.court && distance > NEKHAROS_COURSE.arret)) {
    boss.court = true;
    const dx = scene.joueur.x - boss.x;
    const dy = scene.joueur.y - 40 - boss.y;
    const norme = Math.hypot(dx, dy) || 1;
    // Face au joueur à 240 px/s, le boss regagne 39 px en 6,5 s. Un dash de base en gagne 91.
    const vitesse = boss.tornades.length ? NEKHAROS_TORNADES.vitesse : NEKHAROS_COURSE.vitesse[phase];
    const pas = vitesse * delta / 1000;
    const avantX = boss.x;
    const avantY = boss.y;
    boss.x += dx / norme * pas;
    boss.y += dy / norme * pas;
    boss.geste = boss.phase2 ? "course2" : "course";
    const foulee = boss.foulee ??= { distance: 0, poids: 0 };
    const precedent = Math.floor(foulee.distance / NEKHAROS_COURSE.pas);
    const elan = (boss.tornades.length ? 1 : -1) * delta / 160;
    foulee.tempete = Math.max(0, Math.min(1, (foulee.tempete || 0) + elan));
    foulee.distance += pas;
    foulee.poids = Math.min(1, foulee.poids + delta / 130);
    foulee.x = dx * boss.sens / norme;
    foulee.y = dy / norme;
    const indice = Math.floor(foulee.distance / NEKHAROS_COURSE.pas);
    // Les chevilles restent ancrées dans le décor même si la poursuite change de direction.
    if (!foulee.appuis) {
      foulee.appuis = [
        { x: avantX - 48 * boss.sens * NEKHAROS_ECHELLE, y: avantY + 2 },
        { x: avantX + 46 * boss.sens * NEKHAROS_ECHELLE, y: avantY - 2 },
      ];
    }
    if (indice !== precedent) {
      const reste = NEKHAROS_COURSE.pas - foulee.distance % NEKHAROS_COURSE.pas;
      const cote = indice % 2 ? -1 : 1;
      // Les deux pieds ont la même portée. Seule la profondeur distingue leurs appuis.
      foulee.appuis[precedent % 2] = {
        x: boss.x + NEKHAROS_COURSE.avance * boss.sens * NEKHAROS_ECHELLE + dx / norme * (reste - NEKHAROS_COURSE.pas / 2),
        y: boss.y - cote * NEKHAROS_COURSE.profondeur * NEKHAROS_ECHELLE + dy / norme * (reste - NEKHAROS_COURSE.pas / 2),
      };
      const pose = squeletteNekharos(boss);
      const pied = pointNekharos(boss, indice % 2 ? pose.arriere : pose.avant);
      scene.sonCombat?.("nekhPas", indice % 2 ? 0.95 : 1.06);
      scene.cameras.main.shake(70, 0.002);
      semerSable(scene, boss, pied.x, pied.y + 17 * NEKHAROS_ECHELLE, boss.tornades.length ? 7 : 3, 70);
    }
  } else {
    boss.court = false;
    if (boss.foulee) {
      boss.foulee.poids -= delta / 160;
      if (boss.foulee.poids <= 0) boss.foulee = null;
    }
    boss.geste = boss.phase2 ? "garde2" : "garde";
  }
  boss.attente -= delta;
  if (boss.attente > 0) return;
  const type = boss.contact >= NEKHAROS_RECUL.seuil ? "pietine" : choisirAttaqueNekharos(boss, distance);
  if (type) lancerAttaqueNekharos(boss, type);
}

function finirAttaqueNekharos(boss) {
  // Rend la main à la course et à la garde pendant un court repos.
  boss.attaque = null;
  boss.geste = boss.phase2 ? "garde2" : "garde";
  boss.attente = NEKHAROS_REPOS[boss.phase2 ? 1 : 0];
}

function avancerReculNekharos(scene, boss, attaque, delta) {
  // Un seul bond de longueur fixée au départ, même si le joueur le poursuit.
  const r = NEKHAROS_RECUL;
  const t = attaque.temps;
  const vol = Math.max(0, Math.min(1, (t - r.impulsion) / (r.sol - r.impulsion)));
  boss.x = attaque.departX + (attaque.arriveeX - attaque.departX) * vol;
  boss.hauteurSaut = 4 * 72 * vol * (1 - vol);
  if (t - delta < r.impulsion && t >= r.impulsion) {
    semerSable(scene, boss, boss.x, piedsNekharos(boss), 10, 125);
  }
  if (t - delta < r.sol && t >= r.sol) {
    scene.sonCombat?.("nekhPas");
    scene.cameras.main.shake(120, 0.004);
    semerSable(scene, boss, boss.x, piedsNekharos(boss), 18, 165, true);
  }
  if (t < r.fin) return;
  regarderJoueur(scene, boss);
  boss.geste = "arrache";
  lancerAttaqueNekharos(boss, "bloc");
}

function avancerBlocNekharos(scene, boss, attaque, delta) {
  // Arrache un bloc du sol, le soulève puis le jette sur le joueur. Recommence selon le nombre de lancers.
  const t = attaque.temps - attaque.compte * NEKHAROS_BLOC.duree;
  if (t < 450) {
    boss.geste = "arrache";
    if (t - delta < 200 && t >= 200) {
      scene.sonCombat?.("nekhArrache");
      scene.cameras.main.shake(120, 0.005);
      semerSable(scene, boss, boss.x, piedsNekharos(boss), 14, 150);
    }
  } else if (t < NEKHAROS_BLOC.lancer - 100) {
    boss.geste = "souleve";
  } else {
    boss.geste = "lance";
  }
  if (!attaque.lance) {
    // Suit le joueur dès la prise de la pierre et garde le dernier point au lâcher.
    regarderJoueur(scene, boss);
    attaque.cible = { x: scene.joueur.x, y: scene.joueur.y };
  }
  if (t >= 200 && t < NEKHAROS_BLOC.lancer) {
    // Le bloc suit ses mains, du sol jusqu’au-dessus de sa tête.
    const bloc = pointNekharos(boss, squeletteNekharos(boss).blocTenu);
    attaque.blocX = bloc.x;
    attaque.blocY = bloc.y;
  }
  if (!attaque.lance && t >= NEKHAROS_BLOC.annonce) {
    const distance = distanceNekharos(scene, boss);
    const b = NEKHAROS_BLOC;
    attaque.vol = b.volMin + (b.volMax - b.volMin) * Math.min(1, distance / 600);
  }
  if (t >= NEKHAROS_BLOC.annonce && t < NEKHAROS_BLOC.lancer) {
    marquerImpactNekharos(boss.dessin, attaque.cible, NEKHAROS_BLOC.rayon, progressionBlocNekharos(t, attaque.vol));
  }
  if (t >= NEKHAROS_BLOC.lancer && !attaque.lance) {
    attaque.lance = true;
    lancerBloc(scene, boss, attaque, delta - (t - NEKHAROS_BLOC.lancer));
  }
  if (t < NEKHAROS_BLOC.duree) return;
  attaque.compte++;
  attaque.lance = false;
  attaque.cible = null;
  if (attaque.compte >= NEKHAROS_BLOC.nombre) finirAttaqueNekharos(boss);
}

function progressionBlocNekharos(temps, vol) {
  // Le décompte se poursuit sans saut de la préparation jusqu’à l’arrivée au sol.
  const b = NEKHAROS_BLOC;
  return (temps - b.annonce) / (b.lancer - b.annonce + vol);
}

function lancerBloc(scene, boss, attaque, avantLancer) {
  // Le bloc quitte les mains et vole en cloche vers la zone annoncée.
  const depart = { x: attaque.blocX, y: attaque.blocY };
  const cible = attaque.cible || { x: scene.joueur.x, y: scene.joueur.y };
  const image = scene.add.image(depart.x, depart.y, "nekharos-bloc").setScale(NEKHAROS_ECHELLE).setDepth(1.55);
  // Déduire la partie de l’image écoulée avant le lâcher, comptée dans la mise à jour suivante.
  boss.blocs.push({ image, depart, cible, temps: -avantLancer, vol: attaque.vol, tourne: boss.sens });
  scene.sonCombat?.("nekhJet");
  noteBoss(scene, 90, 0.25, 0.12, 0, "sawtooth", 50);
}

function avancerBlocsLances(scene, boss, delta, temps) {
  // Fait voler chaque bloc. À l’arrivée, il blesse le joueur dans la zone puis éclate.
  for (let i = boss.blocs.length - 1; i >= 0; i--) {
    const bloc = boss.blocs[i];
    bloc.temps += delta;
    const p = Math.min(1, bloc.temps / bloc.vol);
    const x = bloc.depart.x + (bloc.cible.x - bloc.depart.x) * p;
    // À gravité constante, les tirs courts décrivent une parabole plus basse.
    const hauteur = NEKHAROS_BLOC.hauteur * (bloc.vol / NEKHAROS_BLOC.volMax) ** 2;
    const y = bloc.depart.y + (bloc.cible.y - bloc.depart.y) * p - 4 * hauteur * p * (1 - p);
    bloc.image.setPosition(Math.round(x), Math.round(y)).setRotation(bloc.tourne * p * 5);
    boss.ombre.fillStyle(0x1c0c16, 0.18 + 0.2 * p);
    boss.ombre.fillEllipse(bloc.cible.x, bloc.cible.y + 10, 40 + 50 * p, 14 + 14 * p);
    marquerImpactNekharos(boss.dessin, bloc.cible, NEKHAROS_BLOC.rayon, progressionBlocNekharos(NEKHAROS_BLOC.lancer + bloc.temps, bloc.vol));
    if (p < 1) continue;
    if (joueurDansCercle(scene.joueur, bloc.cible.x, bloc.cible.y, NEKHAROS_BLOC.rayon)) {
      blesserParNekharos(scene, boss, NEKHAROS_DEGATS.bloc, bloc.cible.x, bloc.cible.y, temps);
    }
    scene.cameras.main.shake(160, 0.01);
    scene.sonCombat?.("nekhPierre");
    semerSable(scene, boss, bloc.cible.x, bloc.cible.y, 18, 190, true);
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
  const b = NEKHAROS_BANDE;
  // Chaque main annonce une seule trajectoire. Le bout du tissu suit ce même couloir.
  if (!attaque.cible) {
    regarderJoueur(scene, boss);
    attaque.cible = viserNekharos(scene, 90);
    attaque.origine = positionMainBande(boss, attaque);
    attaque.angle = Math.atan2(attaque.cible.y - attaque.origine.y, attaque.cible.x - attaque.origine.x);
  }
  const main = attaque.origine;
  if (t < b.armer) {
    boss.geste = geste;
    const pose = squeletteNekharos(boss);
    const poignet = pointNekharos(boss, attaque.compte ? pose.gauche : pose.droite);
    // Le pan libre décrit une boucle derrière le poignet avant de se déployer.
    const phase = t / b.armer;
    const elan = progressionNekharos(phase, 0, 0.62);
    const fouet = progressionNekharos(phase, 0.62, 1);
    const sens = attaque.compte ? -1 : 1;
    const angle = 1.4 + sens * (elan * 2.4 + fouet * 2);
    const longueur = (55 + 58 * elan) * (1 - fouet);
    dessinerBande(boss.effets, poignet, Math.cos(angle) * boss.sens, Math.sin(angle), longueur,
      boss.age, false, sens * boss.sens * 2.6 * Math.sin(Math.PI * phase));
    dessinerCouloir(boss.dessin, main.x, main.y, attaque.angle, b.portee, b.prise, t / b.armer);
    return;
  }
  boss.geste = geste;
  if (!attaque.depart) {
    attaque.depart = main;
    attaque.dx = Math.cos(attaque.angle);
    attaque.dy = Math.sin(attaque.angle);
    attaque.longueur = 0;
    attaque.retour = false;
    scene.sonCombat?.("nekhLin");
  }
  if (!attaque.retour) {
    const avant = attaque.longueur;
    const vol = Math.min(delta, t - b.armer);
    attaque.longueur = Math.min(b.portee, attaque.longueur + b.vitesse * vol / 1000);
    const origine = { x: main.x + attaque.dx * avant, y: main.y + attaque.dy * avant };
    const ecart = distanceAuRayon(scene.joueur, origine, attaque.angle, attaque.longueur - avant);
    if (ecart < b.prise && !scene.joueur.aTerre) {
      saisirJoueur(scene, boss, attaque);
      maintenirBandeNekharos(boss, attaque, scene.joueur);
      return;
    }
    if (attaque.longueur >= NEKHAROS_BANDE.portee) attaque.retour = true;
  } else {
    attaque.longueur -= NEKHAROS_BANDE.vitesse * 1.4 * delta / 1000;
  }
  if (attaque.retour) {
    // Le bout revient sur sa trajectoire, mais le tissu reste attaché au poignet qui recule.
    const pose = squeletteNekharos(boss);
    const poignet = pointNekharos(boss, attaque.compte ? pose.gauche : pose.droite);
    const p = Math.max(0, attaque.longueur / b.portee);
    const x = attaque.dx * attaque.longueur + (main.x - poignet.x) * p;
    const y = attaque.dy * attaque.longueur + (main.y - poignet.y) * p;
    const distance = Math.hypot(x, y);
    if (distance > 0) dessinerBande(boss.effets, poignet, x / distance, y / distance, distance, boss.age);
  } else {
    const longueur = attaque.longueur;
    dessinerBande(boss.effets, main, attaque.dx, attaque.dy, longueur, boss.age);
    // Deux filés courts suivent la pointe sans dépasser la zone de prise.
    for (const cote of [-1, 1]) {
      const x = main.x + attaque.dx * longueur - attaque.dy * cote * 13;
      const y = main.y + attaque.dy * longueur + attaque.dx * cote * 13;
      const trait = Math.min(longueur, cote > 0 ? 42 : 62);
      boss.effets.lineStyle(2, 0xffecb3, 0.75);
      boss.effets.lineBetween(x, y, x - attaque.dx * trait, y - attaque.dy * trait);
    }
  }
  if (attaque.longueur > 0 || !attaque.retour) return;
  // La bande est revenue : l’autre main tente sa chance, puis l’attaque s’arrête.
  if (attaque.compte === 0) {
    attaque.compte = 1;
    attaque.temps = 0;
    attaque.depart = null;
    attaque.cible = null;
    attaque.retour = false;
    attaque.longueur = 0;
    return;
  }
  finirAttaqueNekharos(boss);
}

function dessinerBande(dessin, main, dx, dy, longueur, age, tendue = false, courbure = 0) {
  // La torsion se déplace vers le bout libre et disparaît quand le tissu se tend.
  const ampleur = tendue ? 3 : Math.min(20, longueur * 0.12) * (1 - 0.7 * longueur / NEKHAROS_BANDE.portee);
  const nombre = Math.max(1, Math.ceil(longueur / 5));
  const points = [];
  for (let i = 0; i <= nombre; i++) {
    const p = i / nombre;
    const pli = Math.sin((longueur * p - longueur) / 30 - age / 120);
    const arc = courbure * p;
    const avance = courbure ? longueur * Math.sin(arc) / courbure : longueur * p;
    const courbe = courbure ? longueur * (1 - Math.cos(arc)) / courbure : 0;
    const onde = courbe + ampleur * pli * Math.sin(Math.PI * p);
    const x = Math.round(main.x + dx * avance - dy * onde);
    const y = Math.round(main.y + dy * avance + dx * onde);
    points.push({ x, y, pli });
  }
  for (const bord of [true, false]) {
    for (let i = 1; i <= nombre; i++) {
      const a = points[i - 1];
      const b = points[i];
      const largeur = tendue ? 11 : 9 + Math.round(7 * Math.abs(b.pli));
      const lin = b.pli > 0 ? 0xffdf9e : 0xb77a58;
      dessin.lineStyle(largeur + (bord ? 4 : 0), bord ? 0x291527 : lin, 1);
      dessin.lineBetween(a.x, a.y, b.x, b.y);
      if (!bord && b.pli > 0) {
        dessin.lineStyle(3, 0xfff4ce, 1);
        dessin.lineBetween(a.x + dy * 4, a.y - dx * 4, b.x + dy * 4, b.y - dx * 4);
      }
    }
  }
}

function saisirJoueur(scene, boss, attaque) {
  // La bande s’enroule autour du joueur : il ne contrôle plus rien jusqu’à la fin du coup de poing.
  attaque.prise = { temps: 0, departX: scene.joueur.x, departY: scene.joueur.y };
  boss.cinematique = true;
  scene.sonCombat?.("nekhLien");
  scene.cameras.main.shake(120, 0.006);
}

function maintenirBandeNekharos(boss, attaque, joueur) {
  // La seconde main retient le joueur pendant que le poing libre repart en arrière.
  const prise = attaque.prise;
  const pose = squeletteNekharos(boss);
  const transfert = attaque.compte ? 1 : progressionNekharos(prise.temps, 310, 505);
  const main = pointNekharos(boss, {
    x: pose.droite.x + (pose.gauche.x - pose.droite.x) * transfert,
    y: pose.droite.y + (pose.gauche.y - pose.droite.y) * transfert,
  });
  const dx = joueur.x - main.x;
  const dy = joueur.y - (boss.marionnette?.hauteur || 0) - main.y;
  const longueur = Math.hypot(dx, dy);
  dessinerBande(boss.effets, main, dx / (longueur || 1), dy / (longueur || 1), longueur, boss.age, true);
  for (let tour = 0; tour < 3; tour++) {
    const largeur = 46 * progressionNekharos(prise.temps, tour * 34, tour * 34 + 70);
    const y = joueur.y - (boss.marionnette?.hauteur || 0) + 9 * tour - 12;
    boss.effets.lineStyle(10, 0x291728, 1);
    boss.effets.lineBetween(joueur.x - largeur / 2, y + 3, joueur.x + largeur / 2, y - 3);
    boss.effets.lineStyle(6, 0xffda97, 1);
    boss.effets.lineBetween(joueur.x - largeur / 2, y + 3, joueur.x + largeur / 2, y - 3);
  }
}

function avancerPriseNekharos(scene, boss, attaque, delta, temps) {
  // Ramène le joueur d’un coup sec devant le boss, puis le projette loin d’un coup de poing.
  const prise = attaque.prise;
  prise.temps += delta;
  const joueur = scene.joueur;
  const arriveeX = boss.x + boss.sens * 244;
  const arriveeY = boss.y - 70;
  if (prise.temps < 420) {
    boss.geste = "tire";
    // Une brève mise en tension puis une traction vive, freinée au dernier moment.
    const p = progressionNekharos(prise.temps, 115, 370);
    const secousse = Math.sin(Math.PI * progressionNekharos(prise.temps, 290, 420));
    joueur.x = prise.departX + (arriveeX - prise.departX) * p;
    joueur.x -= 19 * boss.sens * secousse;
    joueur.y = prise.departY + (arriveeY - prise.departY) * p;
    const hauteur = 70 * Math.sin(Math.PI * p);
    if (p > 0 && p < 1) {
      for (let i = -1; i <= 1; i++) {
        const x = joueur.x + boss.sens * 20;
        const y = joueur.y - hauteur + i * 18;
        boss.effets.lineStyle(3, 0xffdc98, 0.75 * Math.sin(Math.PI * p));
        boss.effets.lineBetween(x, y, x + (prise.departX - arriveeX) * 0.21, y + (prise.departY - arriveeY) * 0.21);
      }
    }
    boss.marionnette = { image: MALMENE.plie + Math.floor(prise.temps / 45) % 4, rotation: -0.5 * boss.sens * p, profondeur: 1.65, hauteur };
    maintenirBandeNekharos(boss, attaque, joueur);
    if (prise.temps - delta < 200 && prise.temps >= 200) scene.sonCombat?.("nekhTire");
    return;
  }
  if (prise.temps < 820) {
    boss.geste = "poing";
    joueur.x = arriveeX;
    joueur.y = arriveeY + 12 * Math.sin(Math.PI * (prise.temps - 420) / 400);
    boss.marionnette = { image: MALMENE.plie + 3, rotation: -0.5 * boss.sens, profondeur: 1.65 };
    maintenirBandeNekharos(boss, attaque, joueur);
    return;
  }
  boss.geste = "poing";
  if (!prise.frappe) {
    prise.frappe = true;
    boss.gel = 125;
    const poing = pointNekharos(boss, squeletteNekharos(boss).droite);
    infligerDegatsJoueur(joueur, degatsBoss(scene, NEKHAROS_DEGATS.poing), poing.x, poing.y, temps, scene);
    // Fige le contact avant le départ de la projection, sans cumul du recul générique.
    joueur.x = poing.x;
    joueur.y = poing.y;
    prise.impact = poing;
    scene.sonCombat?.("nekhPoing");
    noteBoss(scene, 108, 0.24, 0.23, 0, "sine", 34);
    scene.cameras.main.shake(320, 0.022);
    semerSable(scene, boss, boss.x, piedsNekharos(boss), 16, 160, true);
    boss.eclats = boss.eclats || [];
    boss.eclats.push({ x: joueur.x, y: joueur.y, temps: 0 });
    boss.projection = { x: boss.sens, y: -0.06, reste: 560 };
  }
  const choc = (prise.temps - 820) / 220;
  if (choc < 1) {
    // Les éclats restent au contact même quand le joueur a déjà décollé.
    const impact = prise.impact;
    const rayon = 24 + 85 * (1 - (1 - choc) ** 3);
    boss.effets.lineStyle(8 * (1 - choc), 0xffb84b, 1 - choc);
    boss.effets.strokeCircle(impact.x, impact.y, rayon);
    boss.effets.lineStyle(5, 0xffefac, 1 - choc);
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      const r = 28 + choc * 70;
      const bout = r + (i % 2 ? 26 : 55) * (1 - choc);
      boss.effets.lineBetween(impact.x + dx * r, impact.y + dy * r, impact.x + dx * bout, impact.y + dy * bout);
    }
  }
  const vol = Math.min(1, (prise.temps - 820) / 560);
  if (prise.temps - delta < 1300 && prise.temps >= 1300) {
    scene.sonCombat?.("nekhSol");
    scene.cameras.main.shake(120, 0.007);
    semerSable(scene, boss, joueur.x, joueur.y + 32, 18, 185, true);
  }
  if (vol < 0.62) {
    for (let i = -2; i <= 2; i++) {
      const px = joueur.x - boss.sens * (32 + 28 * Math.abs(i));
      const py = joueur.y - 310 * vol * (1 - vol) + 14 * i;
      boss.effets.lineStyle(3, 0xffefb5, 1 - vol / 0.62);
      boss.effets.lineBetween(px, py, px - 97 * boss.sens, py + 16);
    }
  }
  boss.marionnette = {
    image: vol > 0.83 ? MALMENE.etale : MALMENE.cambre + Math.floor(prise.temps / 90) % 2,
    rotation: boss.sens * 1.35 * Math.sin(Math.PI * vol), hauteur: 310 * vol * (1 - vol), profondeur: 1.65,
  };
  if (prise.temps < 1380) return;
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
  const pas = 620 * ((avant / 560) ** 3 - (projection.reste / 560) ** 3);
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
    // Verrouille le centre de la semelle au sol avant de lever la jambe.
    const cheville = squeletteNekharos(boss).avant;
    attaque.pied = pointNekharos(boss, { x: cheville.x + 4, y: NEKHAROS_CASE.pieds });
  }
  const p = NEKHAROS_PIETINE;
  boss.geste = geste;
  if (t < p.tenu) {
    marquerImpactNekharos(boss.dessin, attaque.pied, p.rayon, t / p.tenu);
  } else if (!attaque.touche) {
    attaque.touche = true;
    if (joueurDansCercle(scene.joueur, attaque.pied.x, attaque.pied.y, p.rayon)) {
      blesserParNekharos(scene, boss, NEKHAROS_DEGATS.pietine, attaque.pied.x, attaque.pied.y, temps);
    }
    scene.cameras.main.shake(220, 0.016);
    scene.sonCombat?.("nekhSol");
    semerSable(scene, boss, attaque.pied.x, attaque.pied.y, 22, 230, true);
  } else if (t < p.tenu + 260) {
    dessinerEclatsBoss(boss.dessin, attaque.pied.x, attaque.pied.y, (t - p.tenu) / 260, p.rayon, scene.desertEclaire ? 0xe8b978 : 0x614f90);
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
  if (attaque.chargeSon !== numero) {
    attaque.chargeSon = numero;
    scene.sonCombat?.("nekhCharge");
  }
  const verrou = t >= r.charge - 260;
  if (!verrou) regarderJoueur(scene, boss);
  boss.geste = "rayon";
  const gemme = gemmeNekharos(boss);
  if (t < r.charge) {
    // La visée suit le joueur puis se fige un instant avant le tir pour laisser le temps d’esquiver.
    if (!verrou) attaque.angle = Math.atan2(scene.joueur.y - 20 - gemme.y, scene.joueur.x - gemme.x);
    dessinerCouloir(boss.dessin, gemme.x, gemme.y, attaque.angle, r.portee, r.largeur, t / r.charge);
    chargerGemmeNekharos(boss.effets, gemme, t / r.charge, numero);
    attaque.touche = false;
    return;
  }

  if (t - delta < r.charge) {
    scene.sonCombat?.("nekhRayon");
    scene.cameras.main.shake(90, 0.004);
  }
  const reste = 1 - (t - r.charge) / r.tir;
  if (reste <= 0) return;
  const taille = Math.min(1, reste / 0.3);
  dessinerRayon(boss.effets, gemme, attaque.angle, r.portee, reste, taille);
  dessinerLueurGemme(boss.effets, gemme, reste ** 2);
  // Même largeur que le faisceau jusqu’à son extinction. Le torse inclut le point visé.
  const joueur = scene.joueur;
  const ecart = Math.min(
    distanceAuRayon(joueur, gemme, attaque.angle, r.portee),
    distanceAuRayon({ x: joueur.x, y: joueur.y - 20 }, gemme, attaque.angle, r.portee)
  );
  if (!attaque.touche && ecart <= r.largeur * taille + NEKHAROS_CONTACT_JOUEUR) {
    attaque.touche = blesserParNekharos(scene, boss, NEKHAROS_DEGATS.rayon, gemme.x, gemme.y, temps);
  }
}

function marquerImpactNekharos(dessin, centre, rayon, progression) {
  // Partage la même annonce de zone que les autres boss.
  dessinerCercleDanger(dessin, centre.x, centre.y, rayon, progression, false);
}

function dessinerLueurGemme(dessin, gemme, force) {
  // Halo en losange et éclat à quatre branches, centrés sur la taille du cristal.
  if (force <= 0) return;
  const x = Math.round(gemme.x);
  const y = Math.round(gemme.y);
  const hauteur = 18 + Math.round(18 * force);
  dessin.fillStyle(0x33ff81, 0.23 * force);
  for (let i = -hauteur; i <= hauteur; i += 4) {
    const rayon = Math.round((hauteur - Math.abs(i)) * 0.74);
    dessin.fillRect(x - rayon, y + i - 2, rayon * 2, 4);
  }
  for (let i = 3; i >= 1; i--) {
    const r = Math.round((4 - i) * 11 * force);
    dessin.fillStyle(i === 1 ? 0xfaffdf : 0x86ff9a, Math.min(1, force * 1.3));
    dessin.fillRect(x - r, y - i, 2 * r, i * 2);
    dessin.fillRect(x - i, y - r, i * 2, 2 * r);
  }
}

function chargerGemmeNekharos(dessin, gemme, p, numero) {
  // Les éclats convergent par vagues vers le cristal sans masquer le couloir rouge.
  for (let i = 0; i < 16; i++) {
    const q = Math.min(1, Math.max(0, (p - i % 4 * 0.09) / 0.72));
    if (q === 0 || q === 1) continue;
    const a = i * 2.4 + numero + q * 1.35;
    const r = (1 - q) * (80 + i % 3 * 21);
    const x = Math.round(gemme.x + Math.cos(a) * r);
    const y = Math.round(gemme.y + Math.sin(a) * r);
    const taille = Math.ceil(3 * Math.sin(Math.PI * q));
    dessin.fillStyle(0x10b971, 0.85);
    dessin.fillRect(x - taille - 1, y - taille - 1, taille * 2 + 2, taille * 2 + 2);
    dessin.fillStyle(0xdfffac, 1);
    dessin.fillRect(x - taille, y - taille, taille * 2, taille * 2);
  }
  dessinerLueurGemme(dessin, gemme, p * p);
}

function dessinerRayon(dessin, depart, angle, longueur, force, taille) {
  // Le halo extérieur est décoratif, la bande centrale suit la collision.
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const finX = depart.x + dx * longueur;
  const finY = depart.y + dy * longueur;
  const largeur = NEKHAROS_RAYON.largeur * 2;
  for (const [part, couleur, alpha] of [[1.32, 0x54ff74, 0.16], [1, 0x064033, 0.92],
    [0.87, 0x00b671, 1], [0.64, 0x48ff75, 1], [0.42, 0xcbff81, 1], [0.24, 0xffffef, 1]]) {
    dessin.lineStyle(Math.round(part * largeur * taille) || 1, couleur, alpha);
    dessin.lineBetween(depart.x, depart.y, finX, finY);
  }
  // Deux filaments s’enroulent autour du cœur et glissent vers la cible.
  for (const sens of [-1, 1]) {
    for (let d = 0; d < longueur; d += 6) {
      const onde = Math.sin(d / 24 + 8 * force) * sens;
      const ecart = onde * 21 * taille;
      const x = Math.round(depart.x + dx * d - dy * ecart);
      const y = Math.round(depart.y + dy * d + dx * ecart);
      dessin.fillStyle(onde > 0 ? 0xf6ffdb : 0x93ffac, 0.84 * taille);
      dessin.fillRect(x - 3, y - 3, 6, 6);
      if (d % 48 === 0) {
        const distance = (d + (1 - force) * 180) % longueur;
        const cote = sens * (30 + d % 19);
        const px = depart.x + dx * distance - dy * cote;
        const py = depart.y + dy * distance + dx * cote;
        dessin.lineStyle(3, 0xb9ff87, taille * 0.85);
        dessin.lineBetween(px, py, px + dx * 15, py + dy * 15);
      }
    }
  }
}

function avancerCriTornades(scene, boss, attaque) {
  // Le cri fait naître quatre tornades autour des appuis du colosse.
  boss.geste = "cri2";
  const t = attaque.temps;
  const p = t / NEKHAROS_TORNADES.cri;
  if (!attaque.vents) attaque.vents = creerTornades(boss.x, piedsNekharos(boss) - 40);
  dessinerLueurGemme(boss.effets, gemmeNekharos(boss), Math.sin(Math.PI * Math.min(1, p)));
  if (t >= 340 && !attaque.crie) {
    attaque.crie = true;
    scene.sonCombat?.("nekhAppel");
    scene.cameras.main.shake(310, 0.006);
    semerSable(scene, boss, boss.x, piedsNekharos(boss), 22, 185, true);
  }
  if (p < 1) {
    for (const vent of attaque.vents) {
      placerTornade(vent);
      marquerImpactNekharos(boss.sol, vent, NEKHAROS_TORNADES.rayon, p);
      tracerVentNekharos(boss.sol, vent, p);
      dessinerTornade(scene, boss, vent, 0.56 * progressionNekharos(p, 0.25, 1), t - NEKHAROS_TORNADES.cri);
    }
    return;
  }
  scene.sonCombat?.("nekhVent");
  boss.tornades = attaque.vents;
  finirAttaqueNekharos(boss);
}

function creerTornades(centreX, centreY) {
  // Le départ varie à chaque cri, les quatre vents restent séparés d’un quart de tour.
  const tornades = [];
  const orientation = Math.random() * Math.PI / 2;
  for (let i = 0; i < 4; i++) {
    tornades.push({ centreX, centreY, angle: i * Math.PI / 2 + orientation, temps: 0, x: centreX, y: centreY });
  }
  return tornades;
}

function placerTornade(vent, avance = 0, point = vent) {
  // La même courbe sert aux prévisions et aux collisions. Les vents accélèrent au resserrement.
  const p = Math.min(1, (vent.temps + avance) / NEKHAROS_TORNADES.duree);
  const tour = Math.PI * 2 * p;
  const angle = vent.angle + 1.25 * tour - 0.44 * Math.sin(tour);
  const rayon = 330 - 110 * Math.sin(tour / 2);
  point.x = vent.centreX + Math.cos(angle) * rayon;
  point.y = vent.centreY + Math.sin(angle) * rayon * 0.7;
}

function tracerVentNekharos(sol, vent, force) {
  // Les grains au sol annoncent la demi-seconde à venir, sans ajouter de zone de dégâts.
  const point = {};
  for (let i = 1; i <= 8 && vent.temps + i * 70 < NEKHAROS_TORNADES.duree; i++) {
    placerTornade(vent, i * 70, point);
    const x = Math.round(point.x);
    const y = Math.round(point.y);
    const alpha = force * (1 - i / 10);
    sol.fillStyle(0x402034, alpha);
    sol.fillRect(x - 5, y - 4, 10, 8);
    sol.fillStyle(0xc4ff88, alpha);
    sol.fillRect(x - 3, y - 2, 6, 4);
  }
}

function avancerTornades(scene, boss, delta, temps) {
  // Après le cri, le cercle actif et la collision se dissipent ensemble.
  for (let i = boss.tornades.length - 1; i >= 0; i--) {
    const vent = boss.tornades[i];
    vent.centreX = boss.x;
    vent.centreY = piedsNekharos(boss) - 40;
    vent.temps += delta;
    const reste = NEKHAROS_TORNADES.duree - vent.temps;
    if (reste <= 0) {
      boss.tornades.splice(i, 1);
      continue;
    }
    placerTornade(vent);
    const vie = (0.56 + 0.44 * progressionNekharos(vent.temps, 0, 360)) * progressionNekharos(reste, 0, 440);
    tracerVentNekharos(boss.sol, vent, vie);
    dessinerTornade(scene, boss, vent, vie, vent.temps);
    const rayon = NEKHAROS_TORNADES.rayon * progressionNekharos(reste, 0, 440);
    dessinerCercleDanger(boss.sol, vent.x, vent.y, rayon, 1, true);
    if (Math.hypot(scene.joueur.x - vent.x, scene.joueur.y - vent.y) <= rayon + NEKHAROS_CONTACT_JOUEUR) {
      blesserParNekharos(scene, boss, NEKHAROS_DEGATS.tornade, vent.x, vent.y, temps);
    }
  }
}

// Le sable des tornades suit la lumière du désert. Le cœur vert de la gemme ne change pas.
const NEKHAROS_SABLE_TORNADE = {
  jour: { fond: 0x492036, pli: 0x814333, moyen: 0xcf7943, clair: 0xf3b65e, reflet: 0xffedac, bord: 0xffda88, creux: 0x703732, grain: 0xffe6a1 },
  nuit: { fond: 0x1c1040, pli: 0x46307c, moyen: 0x7a5cc0, clair: 0xa58ae0, reflet: 0xe6dcff, bord: 0xcdbcf6, creux: 0x35245f, grain: 0xd8caff },
};

function dessinerTornade(scene, boss, vent, vie, temps) {
  // Le sable s’enroule autour d’un cœur vert. La pointe reste sur la zone de contact.
  if (vie <= 0) return;
  const sable = NEKHAROS_SABLE_TORNADE[scene.desertEclaire ? "jour" : "nuit"];
  // La base du tourbillon détermine sa profondeur, même pendant le cri.
  const dessin = vent.y < vent.centreY ? boss.ventsArriere : boss.effets;
  const phase = temps / 125 + vent.angle;
  boss.ombre.fillStyle(0x301427, 0.4 * vie);
  boss.ombre.fillEllipse(vent.x, vent.y + 6, 84 * vie, 26 * vie);
  for (let i = 0; i <= 30; i++) {
    const h = i / 30;
    const onde = phase - 10 * h;
    const x = Math.round(vent.x + vie * h * (18 * Math.sin(phase * 0.4) + 10 * Math.sin(onde * 0.6)));
    const y = Math.round(vent.y - 156 * h * vie);
    const r = Math.round((9 + 56 * h ** 1.6 + 4 * Math.cos(onde * 2)) * vie);
    dessin.fillStyle(sable.fond, 0.78 * vie);
    dessin.fillRect(x - r, y - 4, 2 * r, 7);
    dessin.fillStyle(0x199965, 0.85 * vie);
    dessin.fillRect(x - r * 0.45, y - 3, r, 6);
    dessin.fillStyle(0xc6ff9a, vie);
    dessin.fillRect(x + Math.round(r * 0.26 * Math.sin(onde)) - 3, y - 3, 6, 6);
    // Deux spirales décalées laissent apparaître des éclats de la gemme entre leurs plis.
    for (let k = 0; k < 2; k++) {
      const a = onde + k * Math.PI;
      const relief = Math.sin(a);
      if (relief < -0.15) continue;
      const bord = Math.round(x + r * 0.78 * Math.cos(a));
      const largeur = Math.round(r * (0.15 + 0.68 * relief));
      dessin.fillStyle(sable.pli, vie);
      dessin.fillRect(bord - largeur, y - 4, 2 * largeur, 10);
      dessin.fillStyle(k ? sable.clair : sable.moyen, vie);
      dessin.fillRect(bord - largeur, y - 4, 2 * largeur, 6);
      dessin.fillStyle(sable.reflet, vie);
      dessin.fillRect(bord - largeur, y - 4, largeur, 3);
    }
  }
  const sommet = vent.x + vie * (18 * Math.sin(phase * 0.4) + 10 * Math.sin((phase - 10) * 0.6));
  const haut = vent.y - 156 * vie;
  dessin.fillStyle(sable.bord, vie);
  dessin.fillEllipse(sommet, haut, 134 * vie, 32 * vie);
  dessin.fillStyle(sable.creux, vie);
  dessin.fillEllipse(sommet, haut, 111 * vie, 21 * vie);
  dessin.fillStyle(0x73ec94, vie);
  dessin.fillEllipse(sommet, haut + 3, 74 * vie, 11 * vie);
  // Des éclats sont aspirés depuis le sol puis expulsés au sommet de l’entonnoir.
  for (let i = 0; i < 26; i++) {
    const h = (temps / 970 + i * 0.618 + 2) % 1;
    const a = phase * 1.4 + i * 2.4;
    const x = vent.x + Math.cos(a) * (37 + h * h * 62) * vie;
    const y = vent.y - (h * 175 + Math.sin(a) * 13) * vie;
    dessin.fillStyle(i % 4 ? sable.grain : 0x66ff9a, vie * (1 - h ** 5));
    dessin.fillRect(Math.round(x), Math.round(y), i % 3 ? 5 : 10, 4);
  }
}

function semerSable(scene, boss, x, y, nombre, force, gerbe) {
  // Lance des grains de sable qui retombent au sol.
  for (let i = 0; i < nombre; i++) {
    const angle = gerbe ? Math.random() * Math.PI * 2 : -Math.PI / 2 + (Math.random() - 0.5) * 2;
    const vitesse = force * (0.4 + Math.random() * 0.6);
    boss.grains.push({
      x: x + (Math.random() - 0.5) * 30, y, sol: y + (Math.random() - 0.5) * 24,
      vx: Math.cos(angle) * vitesse, vy: -Math.abs(Math.sin(angle)) * vitesse - force * 0.6,
      temps: 0, duree: 500 + Math.random() * 400, couleur: (scene.desertEclaire ? [0xc98f4e, 0xe8b978, 0xb07a3e] : [0x463474, 0x614f90, 0x392964])[i % 3],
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
  boss.ventsArriere.clear();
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
  if (boss.gel <= 0) projeterJoueur(scene, boss, delta);
  effacerDalle(scene, boss);
  avancerLambeaux(boss, delta);
  avancerGrainsNekharos(boss, delta);
  avancerEclatsNekharos(boss, delta);
  placerNekharos(boss);
  if (boss.hud) dessinerBarreBoss(boss);
  return scene.joueur.pv !== pvAvant;
}
