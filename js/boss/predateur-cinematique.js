// Les films du Prédateur.
// 1. L’entrée, peinte en gros pixels sur une toile : le couple dort, un œil s’ouvre, puis Ronce crie.
// 2. La dévoration, une vidéo : le raptor charge, et une mâchoire énorme tombe du haut de l’image.
const NID_ENTREE = { barres: 600, noir: 900, nid: 3700, oeil: 6500, cri: 9000, voix: 9560, reponse: 10700, carte: 11900 }; // En millisecondes.
const DEVORATION = { carte: 21230 }; // Durée de la vidéo, en millisecondes. La carte de titre la suit.
const CINE_FOND = "#050d0c";
// Durée d’une image de chaque plan de l’entrée, en millisecondes. Seuls les dormeurs tournent en boucle.
const CINE_PLANS = { dodo: 100, regard: 90, reveil: 60 };

function creerCinePredateur(scene, boss) {
  // Pose la toile par-dessus le jeu. Sa hauteur, ou sa largeur sur un écran vertical, vaut toujours 360 pixels.
  const echelle = Math.min(window.innerWidth, window.innerHeight) / CINE_HAUTEUR;
  const toile = document.createElement("canvas");
  toile.id = "cine-predateur";
  toile.width = Math.round(window.innerWidth / echelle);
  toile.height = Math.round(window.innerHeight / echelle);
  toile.setAttribute("aria-hidden", "true");
  document.getElementById("partie").append(toile);
  document.getElementById("partie").classList.add("cinematique");
  const pinceau = toile.getContext("2d");
  pinceau.imageSmoothingEnabled = false;
  const source = (cle) => scene.textures.get(cle).getSourceImage();
  boss.cine = {
    toile, pinceau, motifs: new Map(), jungle: source("cine-jungle"), dos: source("joueur-dos"),
    sombre: assombrirFeuillage(source("nid-feuillage")), grains: [], secousse: 0, eclair: 0,
  };
}

function assombrirFeuillage(source) {
  // Fait une copie presque noire des plantes, pour le premier plan.
  const { toile, pinceau } = toileVide(source.width, source.height);
  pinceau.drawImage(source, 0, 0);
  pinceau.globalCompositeOperation = "source-atop";
  pinceau.fillStyle = "rgba(4, 12, 11, 0.82)";
  pinceau.fillRect(0, 0, source.width, source.height);
  return toile;
}

function preparerImageCine(cine) {
  // Efface la toile et la secoue si besoin. L’échelle remplit l’écran avec des plans de 640 × 360.
  const { pinceau, toile } = cine;
  const portrait = toile.height > toile.width;
  cine.echelle = portrait ? 1.25 : Math.max(toile.width / 640, 1);
  pinceau.setTransform(1, 0, 0, 1, 0, 0);
  pinceau.fillStyle = CINE_FOND;
  pinceau.fillRect(0, 0, toile.width, toile.height);
  const force = cine.secousse;
  pinceau.translate(Math.round(toile.width / 2 + (Math.random() - 0.5) * force), Math.round(toile.height / 2 + (Math.random() - 0.5) * force));
  pinceau.scale(cine.echelle, cine.echelle);
  // Ensuite, (0, 0) est le coin du plan de 640 × 360 et son centre est au milieu de l’écran.
  pinceau.translate(-320, -180);
}

function peindreJungleCine(cine, dx = 0, nuit = 0) {
  // Dessine la forêt, répétée en miroir sur les côtés. dx la fait glisser.
  const { pinceau, jungle } = cine;
  for (const rang of [-1, 0, 1]) {
    pinceau.save();
    pinceau.translate(Math.round(320 + dx) + rang * jungle.width, 0);
    if (rang) pinceau.scale(-1, 1);
    pinceau.drawImage(jungle, -jungle.width / 2, 0);
    pinceau.restore();
  }
  if (nuit > 0) tramerCine(cine, CINE_FOND, nuit, -800, -200, 2300, 800);
}

function peindrePlanNid(scene, cine, plan, age, dx = 0, dy = 0) {
  // Dessine l’image d’un plan de l’entrée à cet instant. Chaque case fait 640 × 360, rangée sans son vide.
  const nom = "cine-" + plan + "-pixel";
  const { places } = PREDATEUR_PLANCHES[nom];
  const rang = Math.floor(age / CINE_PLANS[plan]);
  const [planche, x, y, largeur, hauteur, gauche, haut] = places[plan === "dodo" ? rang % places.length : Math.min(rang, places.length - 1)];
  cine.pinceau.drawImage(scene.textures.get(nom + "-" + planche).source[0].image, x, y, largeur, hauteur, Math.round(dx) + gauche, Math.round(dy) + haut, largeur, hauteur);
}

function peindreFeuillesCine(cine, numero, x, bas, taille, rotation = 0) {
  // Pose une plante sombre au premier plan, accrochée par le bas.
  const { pinceau, sombre } = cine;
  pinceau.save();
  pinceau.translate(Math.round(x), Math.round(bas));
  pinceau.rotate(rotation);
  pinceau.drawImage(sombre, numero * 128, 0, 128, 112, -64 * taille, -112 * taille, 128 * taille, 112 * taille);
  pinceau.restore();
}

function semerCine(cine, x, y, nombre, reglage) {
  // Ajoute des grains carrés au plan : feuilles arrachées, sang ou poussière.
  for (let i = 0; i < nombre; i++) {
    const angle = Math.random() * 2 * Math.PI;
    const force = reglage.force * (0.3 + Math.random());
    cine.grains.push({
      x: x + (Math.random() - 0.5) * reglage.etendue, y: y + (Math.random() - 0.5) * reglage.etendue, vx: Math.cos(angle) * force + (reglage.vent || 0), vy: Math.sin(angle) * force - (reglage.elan || 0),
      gravite: reglage.gravite || 0, age: 0, duree: reglage.duree * (0.6 + 0.8 * Math.random()), taille: 2 + Math.floor(Math.random() * reglage.taille), couleur: reglage.couleurs[Math.floor(Math.random() * reglage.couleurs.length)],
    });
  }
}

function avancerGrainsNid(cine, delta) {
  // Déplace et dessine les grains du plan.
  let place = 0;
  for (const grain of cine.grains) {
    grain.age += delta;
    if (grain.age >= grain.duree) continue;
    grain.vy += grain.gravite * delta / 1000;
    grain.x += grain.vx * delta / 1000;
    grain.y += grain.vy * delta / 1000;
    cine.pinceau.fillStyle = grain.couleur;
    cine.pinceau.fillRect(Math.round(grain.x), Math.round(grain.y), grain.taille, grain.taille);
    cine.grains[place++] = grain;
  }
  cine.grains.length = place;
}

function finirImageCine(cine, delta, noir, bande) {
  // Ajoute l’éclair, le fondu tramé vers le noir et les bandes de cinéma.
  const { pinceau, toile } = cine;
  cine.secousse *= Math.exp(-delta / 190);
  pinceau.setTransform(1, 0, 0, 1, 0, 0);
  if (cine.eclair > 0) tramerCine(cine, cine.eclairCouleur || "#fff4e0", cine.eclair, 0, 0, toile.width, toile.height);
  cine.eclair = Math.max(0, cine.eclair - delta / 240);
  if (noir > 0) tramerCine(cine, "#000000", noir, 0, 0, toile.width, toile.height);
  const hauteur = Math.round(toile.height * 0.075 * bande);
  pinceau.fillStyle = "#000000";
  pinceau.fillRect(0, 0, toile.width, hauteur);
  pinceau.fillRect(0, toile.height - hauteur, toile.width, hauteur);
}

function avancerArriveePredateur(scene, boss, delta) {
  // Joue l’entrée dans le nid, puis la carte de titre, et lance le combat.
  if (scene.chuteTemporelle) {
    // La scène attend que le joueur ait atterri.
    boss.etatTemps = 0;
    return;
  }
  const t = boss.etatTemps;
  const instant = (moment) => passeInstant(t, delta, moment);
  if (!boss.cine && t < NID_ENTREE.carte) {
    creerCinePredateur(scene, boss);
  }
  if (instant(NID_ENTREE.noir)) installerNid(scene, boss);
  if (boss.arene) cadrerNid(scene, boss, 0.55, 0);
  if (boss.cine) {
    if (t < NID_ENTREE.noir) {
      // La toile est encore transparente : le jeu s’éteint derrière elle.
      boss.cine.pinceau.setTransform(1, 0, 0, 1, 0, 0);
      boss.cine.pinceau.clearRect(0, 0, boss.cine.toile.width, boss.cine.toile.height);
      finirImageCine(boss.cine, delta, part(t, NID_ENTREE.barres, NID_ENTREE.noir), adoucir(t / NID_ENTREE.barres));
    } else peindreEntreeNid(scene, boss.cine, t, delta, instant);
  }
  if (instant(NID_ENTREE.carte)) scene.sonCombat?.("predateurCoeur");
  avancerCartePredateur(scene, boss, 1, t - NID_ENTREE.carte, delta);
  for (const raptor of boss.raptors) {
    jouerGeste(raptor, "menace", delta);
    dessinerRaptor(scene, boss, raptor, delta);
  }
  const fin = NID_ENTREE.carte + CARTE_COUPLE.fin;
  if (boss.cine && t > fin - 700) retirerCineAnubis(boss);
  // Le nid sort du noir pendant que la carte s’efface.
  boss.voileOpacite = t > fin - 700 ? 1 - 0.5 * part(t, fin - 500, fin) : 0;
  if (t < fin) return;
  preparerHudCouple(scene, boss);
  commencerCouple(scene, boss);
}

function installerNid(scene, boss) {
  // Pendant le noir, remplace la jungle par la clairière et y place le couple.
  creerNid(scene, boss);
  const { x, y } = boss.arene;
  boss.raptors = [creerRaptor(scene, false, x - 230, y - 90), creerRaptor(scene, true, x + 230, y - 90)];
  for (const raptor of boss.raptors) raptor.angle_ = Math.atan2(scene.joueur.y - raptor.y, scene.joueur.x - raptor.x);
  boss.vueLarge = vueDuNid(scene, 1500);
  // Sous la toile, la caméra est déjà à sa place : rien ne bouge quand le film s’arrête.
  boss.centre.x = scene.joueur.x;
  boss.centre.y = scene.joueur.y;
}

function peindreEntreeNid(scene, cine, t, delta, instant) {
  // Enchaîne les quatre plans de l’entrée.
  const { pinceau } = cine;
  preparerImageCine(cine);
  let noir = 1 - part(t, NID_ENTREE.noir, NID_ENTREE.noir + 450);
  if (t < NID_ENTREE.nid) {
    // Plan 1 : de dos, il repousse les feuilles en deux gestes.
    const p = part(t, NID_ENTREE.noir, NID_ENTREE.nid);
    const ouverture = adoucir(part(t, 1500, 2150)) * 0.55 + adoucir(part(t, 2500, 3250)) * 0.45;
    if (instant(1500)) scene.sonCombat?.("predateurFeuillesGauche");
    if (instant(2500)) scene.sonCombat?.("predateurFeuillesDroite");
    if (instant(1650) || instant(2650)) semerCine(cine, 320, 170, 16, { force: 70, etendue: 180, gravite: 90, duree: 1300, taille: 4, couleurs: ["#1d4527", "#2f6130", "#10291c"] });
    peindreJungleCine(cine, 10 - 20 * p, 0.35 * (1 - ouverture));
    const pas = Math.abs(Math.sin(t / 260)) * 5 * (ouverture < 1 ? 1 : 0);
    const pousse = part(t, 1300, 1550) * (1 - part(t, 3300, 3500));
    const pose = pousse < 0.34 ? Math.floor(t / 800) % 2 : pousse < 0.7 ? 4 : 5 + Math.floor(t / 300) % 2;
    pinceau.drawImage(cine.dos, pose * 32, 0, 32, 48, 256, Math.round(178 - pas + 24 * (1 - p)), 128, 192);
    for (const [numero, x, bas, taille, course] of [[0, 210, 372, 3, 190], [1, 440, 378, 3, 190], [2, 130, 384, 3, 120], [3, 520, 390, 3, 120], [4, 30, 392, 3, 60], [5, 610, 392, 3, 60]]) {
      const cote = x < 320 ? -1 : 1;
      peindreFeuillesCine(cine, numero, x + cote * course * ouverture, bas, taille, cote * (0.34 * ouverture + 0.03 * Math.sin(t / 240 + numero)));
    }
    noir = Math.max(noir, part(t, NID_ENTREE.nid - 260, NID_ENTREE.nid));
  } else if (t < NID_ENTREE.oeil) {
    // Plan 2 : le nid. Ils dorment, et leurs flancs se soulèvent.
    const p = part(t, NID_ENTREE.nid, NID_ENTREE.oeil);
    if (instant(NID_ENTREE.nid + 150) || instant(NID_ENTREE.nid + 1900)) scene.sonCombat?.("predateurSouffle");
    peindreJungleCine(cine, 16 - 32 * p);
    peindrePlanNid(scene, cine, "dodo", t, 10 - 20 * p);
    pinceau.drawImage(cine.dos, Math.floor(t / 700) % 2 * 32, 0, 32, 48, Math.round(62 - 30 * p), 238, 64, 96);
    peindreFeuillesCine(cine, 2, -90 - 70 * p, 396, 3, 0.05 * Math.sin(t / 600));
    peindreFeuillesCine(cine, 5, 760 - 70 * p, 400, 3, 0.05 * Math.sin(t / 500));
    // Des lucioles flottent au-dessus d’eux.
    for (let i = 0; i < 12; i++) {
      if (Math.sin(t / 260 + i * 2.1) < 0) continue;
      pinceau.fillStyle = i % 3 ? "#c8e08a" : "#f4ffc0";
      pinceau.fillRect(Math.round(120 + i * 37 + 12 * Math.sin(t / 900 + i)), Math.round(120 + i * 43 % 130 + 9 * Math.cos(t / 700 + i * 3)), 2, 2);
    }
    noir = 1 - part(t, NID_ENTREE.nid, NID_ENTREE.nid + 260);
  } else if (t < NID_ENTREE.cri) {
    // Plan 3 : l’œil s’ouvre lentement, cherche, puis se fixe sur nous.
    const age = t - NID_ENTREE.oeil;
    if (instant(NID_ENTREE.oeil + 200) || instant(NID_ENTREE.oeil + 1150)) scene.sonCombat?.("predateurCoeur");
    if (instant(NID_ENTREE.oeil + 2000)) scene.sonCombat?.("predateurGrogne", 0.8);
    peindreJungleCine(cine, 40, 0.65);
    peindrePlanNid(scene, cine, "regard", age, -14 * part(age, 0, 2500));
    noir = 0;
  } else {
    // Plan 4 : il se dresse et crie. Elle se réveille en sursaut, se lève, puis lui répond.
    const age = t - NID_ENTREE.cri;
    const avant = NID_ENTREE.voix - NID_ENTREE.cri;
    if (instant(NID_ENTREE.voix)) {
      scene.sonCombat?.("predateurCri");
      cine.eclair = 0.5;
      cine.secousse = 26;
    }
    if (instant(NID_ENTREE.reponse)) {
      scene.sonCombat?.("predateurCriCendre");
      cine.secousse = 22;
    }
    if (age > avant) {
      cine.secousse = Math.max(cine.secousse, 6);
      if (Math.random() < delta / 30) semerCine(cine, 80 + Math.random() * 480, 40, 1, { force: 40, etendue: 60, gravite: 120, duree: 1600, taille: 4, couleurs: ["#2f6130", "#1d4527", "#838b3c"] });
    }
    peindreJungleCine(cine, 0);
    if (age > avant) dessinerCriCine(cine, 494, 112, t);
    if (t > NID_ENTREE.reponse) dessinerCriCine(cine, 90, 98, t + 90);
    peindrePlanNid(scene, cine, "reveil", age, 0, -10 * part(age, avant, 2900));
    peindreFeuillesCine(cine, 4, -90, 396, 3, 0.1 * Math.sin(t / 60) * (age > avant ? 1 : 0));
    peindreFeuillesCine(cine, 3, 735, 396, 3, 0.1 * Math.cos(t / 55) * (age > avant ? 1 : 0));
    noir = part(t, NID_ENTREE.carte - 200, NID_ENTREE.carte);
  }
  avancerGrainsNid(cine, delta);
  finirImageCine(cine, delta, noir, 1);
}

function dessinerCriCine(cine, x, y, t) {
  // Fait partir des anneaux de la gueule : on voit le cri.
  for (let i = 0; i < 4; i++) {
    const p = (t / 620 + i / 4) % 1;
    cine.pinceau.strokeStyle = i % 2 ? "#e8f0c8" : "#9fc48a";
    cine.pinceau.globalAlpha = 0.5 * (1 - p);
    cine.pinceau.lineWidth = 2;
    cine.pinceau.beginPath();
    const rayon = 20 + 300 * p;
    for (const point of enMarches(arcAuSol(x, y, rayon, rayon), 2)) cine.pinceau.lineTo(point.x, point.y);
    cine.pinceau.closePath();
    cine.pinceau.stroke();
  }
  cine.pinceau.globalAlpha = 1;
}

function preparerFilm(scene, boss, nom) {
  // Charge une vidéo à l’avance, pour qu’elle parte sans attendre.
  const video = document.createElement("video");
  video.id = "film-predateur";
  video.src = "assets/videos/" + (boss.fonderie ? "fonderie-" : "predateur-") + nom + "-pixel.mp4";
  video.preload = "auto";
  video.playsInline = true;
  video.setAttribute("aria-hidden", "true");
  boss.nomFilm = nom;
  boss.film = video;
}

function lancerFilm(scene, boss) {
  // Pose la vidéo sur tout l’écran et la suspend avec la partie.
  boss.cine = { toile: boss.film, nom: boss.nomFilm };
  boss.film = null;
  const { cine } = boss;
  document.getElementById("partie").append(cine.toile);
  document.getElementById("partie").classList.add("cinematique");
  cine.toile.volume = volumeSons.valueAsNumber / 100;
  const suspendre = () => cine.toile.pause();
  const continuer = () => {
    // Reprend au même endroit, sauf si le menu de pause est resté ouvert.
    if (cine.toile.isConnected && !scene.scene.isPaused()) jouerSon(cine.toile, true);
  };
  scene.events.on("pause", suspendre);
  scene.events.on("resume", continuer);
  scene.game.events.on("hidden", suspendre);
  scene.game.events.on("visible", continuer);
  scene.events.once("shutdown", () => {
    // Oublie la vidéo avec la partie.
    scene.events.off("pause", suspendre);
    scene.events.off("resume", continuer);
    scene.game.events.off("hidden", suspendre);
    scene.game.events.off("visible", continuer);
  });
  jouerSon(cine.toile);
}

function relancerFilm(boss) {
  // La vidéo refuse de partir : en charge une copie neuve, sans le son au deuxième essai, car le navigateur peut le bloquer.
  const { cine } = boss;
  cine.essais = (cine.essais || 0) + 1;
  cine.attente = 0;
  const { volume, currentTime } = cine.toile;
  console.warn("Vidéo du boss relancée", cine.nom, cine.toile.error?.message || "bloquée");
  preparerFilm(null, boss, cine.nom);
  const video = boss.film;
  boss.film = null;
  // Une adresse différente oblige le navigateur à relire le fichier.
  video.src += "?essai=" + cine.essais;
  video.volume = volume;
  video.muted = cine.essais > 1;
  video.currentTime = currentTime;
  cine.toile.replaceWith(video);
  cine.toile = video;
  jouerSon(video, true);
}

function suivreFilm(boss, debut, fin, delta) {
  // Cale l’heure de la scène sur la vidéo. Bloquée, elle est relancée deux fois avant que la scène passe à la suite.
  const { cine } = boss;
  const video = cine.toile;
  cine.attente = video.currentTime === cine.vu ? (cine.attente || 0) + delta : 0;
  cine.vu = video.currentTime;
  const bloque = !video.ended && (video.error || cine.attente > 2500);
  if (bloque && (cine.essais || 0) < 2) return relancerFilm(boss);
  boss.etatTemps = bloque || video.ended ? fin : Math.min(fin, debut + video.currentTime * 1000);
}

function avancerDevoration(scene, boss, delta) {
  // Joue la vidéo de la dévoration, puis la seconde carte de titre.
  if (!boss.cine && !boss.colosse) {
    lancerFilm(scene, boss);
    rearmerJoueur(boss);
  }
  boss.voileOpacite = 1;
  const { carte } = DEVORATION;
  if (boss.etatTemps < carte) return suivreFilm(boss, 0, carte, delta);
  if (!boss.colosse) {
    // Sous le noir, l’arène change d’habitant.
    installerColosse(scene, boss);
  }
  const t = boss.etatTemps;
  if (passeInstant(t, delta, carte + CARTE_COLOSSE.griffe)) scene.sonCombat?.("predateurTranche");
  if (passeInstant(t, delta, carte + CARTE_COLOSSE.nom)) scene.sonCombat?.("predateurPasLourd", 0.6);
  avancerCartePredateur(scene, boss, 2, t - carte, delta);
  if (t > carte + CARTE_COLOSSE.griffe) retirerCineAnubis(boss);
  // La forêt apparaît derrière le nom, qui reste encore un peu à l’écran.
  if (t >= carte + CARTE_COLOSSE.noir) commencerColosse(scene, boss);
}
