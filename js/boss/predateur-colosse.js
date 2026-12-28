// Phase 3 du Prédateur : ses réglages, ses blessures, les pierres et les zones dessinées au sol. Ses gestes sont dans predateur-bete.js.
// Pendant ses attaques, seules ses pattes sont à portée, et elles sentent à peine les coups. Chaque suite finit par une chute
// ou une morsure plantée dans le sol : c’est le seul moment où le joueur peut vraiment le blesser.
const COLOSSE_SOIN = 0.3; // Part de vie rendue au joueur quand il retrouve ses armes.
const COLOSSE_BLESSURES = [0.66, 0.33]; // Sous ces parts de vie, il perd des crocs et de nouvelles plaies s’ouvrent.
const COLOSSE_BLESSURE = 2.1; // Ses plaies ouvertes multiplient les dégâts pendant les ouvertures.
// Une attaque suit d’abord le joueur (suit), puis sa zone ne bouge plus (fige). La furie raccourcit seulement « suit » :
// après l’arrêt de la zone, un joueur qui marche a toujours le temps de réagir et d’en sortir, sans dash. En millisecondes.
const COLOSSE_MORSURE = { suit: 440, fige: 610, chute: 170, ferme: 260, retour: 420, rx: 200, ry: 115 };
const COLOSSE_CHARGE = { suit: 500, fige: 1000, demi: 118 };
const COLOSSE_QUEUE = { annonce: 1200, suite: 1500, duree: 270 }; // Annonce du premier coup, annonce du second, puis durée d’un coup.
const COLOSSE_SILLON = { annonce: 1300, suite: 1000, course: 420, demi: 125, ecart: 310 }; // Ses griffes labourent des bandes de haut en bas. Entre elles, le sol est sûr.

function annonceColosse(attaque, rythme) {
  // Donne la durée totale de l’annonce d’une attaque, avant que le coup parte.
  return attaque.suit * rythme + attaque.fige;
}

function agrandirZone(attaque, bord, dash) {
  // Quand un coup demande le dash, sa zone grandit jusqu’à ce que le bord le plus proche soit hors de portée d’un marcheur.
  const taille = dash ? COUP_DASH.rayon / bord : 1;
  return { rx: attaque.rx * taille, ry: attaque.ry * taille };
}

function installerColosse(scene, boss) {
  // Pendant le noir de la carte de titre, retire les raptors et installe la bête.
  preparerFilm(scene, boss, "mort");
  for (const raptor of boss.raptors) {
    raptor.image.setVisible(false);
    raptor.nomHud.destroy();
  }
  const { arene } = boss;
  boss.sansLimite = false;
  boss.marionnette = null;
  boss.pointAction = null;
  for (const membre of membresPredateur(scene)) {
    membre.x = arene.x + (membre.numero === 2 ? 80 : 0);
    membre.y = arene.y + 210;
    if (membre.pv > 0) membre.pv = Math.min(membre.pvMax, membre.pv + Math.round(membre.pvMax * COLOSSE_SOIN));
  }
  boss.hudCouple = false;
  boss.nom = "Le Prédateur";
  boss.hudNom.setText("LE PRÉDATEUR").setVisible(true);
  boss.pv = boss.pvMax = boss.pvAffiche = viePredateur(scene, "bete");
  boss.vueLarge = vueDuNid(scene, 1700);
  musiquePredateur2.son.playbackRate = musiquePredateur3.son.playbackRate = 1;
  installerBete(scene, boss);
}

function commencerColosse(scene, boss) {
  // La bête entre en trois pas, puis se redresse.
  retirerCineAnubis(boss);
  changerEtatPredateur(scene, boss, "colosse", true);
  boss.voileCouleur = 0x000000;
  boss.voileOpacite = 1;
  boss.colosse.suite = [{ type: "entree" }];
  boss.colosse.rang = 0;
}

function furieColosse(boss) {
  // Sous la moitié de sa vie, il enchaîne plus vite et plus longtemps.
  return boss.pv < boss.pvMax / 2;
}

function ouvrirColosse(scene, boss, x, y, largeur, hauteur) {
  // Place la zone sensible sur sa tête et la met à portée des armes.
  boss.setPosition(x, y).setSize(largeur, hauteur);
  exposer(scene, boss, true);
}

function repousserDeColosse(scene, x, y, rx, ry, pas = Infinity) {
  // Sa tête est solide : les personnages glissent autour au lieu de marcher dessus. pas limite la poussée d’une image, pour ne téléporter personne.
  for (const membre of membresPredateur(scene)) {
    const dx = (membre.x - x) / rx;
    const dy = (membre.y - y) / ry;
    const ecart = Math.hypot(dx, dy);
    if (ecart >= 1) continue;
    if (ecart < 0.01) {
      membre.y = y + ry;
      continue;
    }
    const poussee = { x: x + dx / ecart * rx - membre.x, y: y + dy / ecart * ry - membre.y };
    const longueur = Math.hypot(poussee.x, poussee.y);
    // Déjà exactement au bord : diviser par zéro ferait perdre sa position au personnage.
    if (longueur === 0) continue;
    const frein = Math.min(1, pas / longueur);
    membre.x += poussee.x * frein;
    membre.y += poussee.y * frein;
  }
}

function dansEllipse(joueur, x, y, rx, ry) {
  // Dit si le joueur est dans une zone ovale posée au sol.
  return Math.hypot((joueur.x - x) / rx, (joueur.y + 34 - y) / ry) < 1;
}

function annoncerEcrasement(boss, x, y, rx, ry, progression) {
  // Montre au sol la zone qui va être écrasée : un bord rouge, et une ombre qui grandit.
  const dessin = boss.dessin;
  dessin.fillStyle(0xc81e28, 0.12 + 0.2 * progression);
  remplirOvale(dessin, x, y, 2 * rx, 2 * ry);
  dessin.fillStyle(0x030506, 0.5 + 0.2 * progression);
  remplirOvale(dessin, x, y, 2 * rx * progression, 2 * ry * progression);
  dessin.lineStyle(5, 0xff5a4a, 0.55 + 0.45 * Math.abs(Math.sin(progression * 11)));
  tracerOvale(dessin, x, y, 2 * rx, 2 * ry);
}

function soulevement(boss, x, y, force) {
  // La terre se soulève autour d’un choc.
  boss.scene.cameras.main.shake(260 * force, 0.013 * force);
  ondeAnubis(boss, x, y, 330 * force, 420, 0xb98a5a);
  semerGrains(boss, x, y, Math.round(46 * force), { couleurs: PREDATEUR_TERRES, force: 420 * force, gravite: 500, etendue: 90, duree: 850, taille: 13 });
  for (let i = 0; i < 8; i++) agiterFeuillage(boss, i * Math.PI / 4, 0.5 * force, 0.5);
}

function orageColere(scene, boss) {
  // À mi-vie, l’orage répond à son cri.
  boss.eclair = 0.7;
  boss.eclairCouleur = 0xd8ecff;
  scene.sonCombat?.("predateurTonnerre");
  // La musique de la tempête remplace l’autre.
  boss.tempete = true;
  for (const plante of boss.arene.plantes) plante.agite = 1.5;
}

function tomberPierres(scene, boss, geste, t) {
  // Lance l’une après l’autre les pierres et les rochers que son cri décroche.
  if (geste.tombees === undefined) geste.tombees = 0;
  while (geste.tombees < geste.pierres && t > 420 + geste.tombees * 170) {
    // Une pierre sur trois vise le joueur.
    const vise = geste.tombees % 3 === 0;
    const rocher = geste.tombees % 3 === 1 && geste.tombees < 3 * (geste.rochers || 0);
    const libre = placeDeChute(boss);
    if (rocher) Object.assign(libre, placeDeRocher(boss, geste.tombees));
    const but = vise ? { x: scene.joueur.x, y: scene.joueur.y + 34 } : libre;
    const image = scene.add.image(but.x, but.y - 900, rocher ? "predateur-rocher" : "predateur-debris", rocher ? 0 : geste.tombees % 8).setScale(rocher ? ROCHER.echelle : 5).setDepth(4.4).setVisible(false);
    boss.colosse.chutes.push({ image, x: but.x, y: but.y, temps: 0, rocher });
    geste.tombees++;
  }
}

function creuserSillons(scene, boss, geste, delta, temps, places, dedans, descente, debut) {
  // Fait descendre les sillons : ils blessent le joueur, brisent les rochers et marquent la terre. Renvoie vrai une fois en bas.
  const { arene } = boss;
  const { joueur } = scene;
  const { course, demi } = COLOSSE_SILLON;
  const haut = arene.y - NID.y + 60;
  const y = haut + (2 * NID.y - 90) * descente;
  if (debut) {
    scene.sonCombat?.("predateurPasLourd");
    scene.sonCombat?.("predateurGriffe", 0.6);
    scene.cameras.main.shake(course + 120, 0.012);
  }
  if (descente > 0 && descente < 1) {
    for (const x of places) {
      semerGrains(boss, x, y, 5, { couleurs: PREDATEUR_TERRES, force: 380, gravite: 420, etendue: 90, duree: 700, taille: 13 });
      for (const rocher of [...boss.colosse.rochers]) if (Math.abs(rocher.x - x) < demi && y > rocher.y) {
        briserRocher(scene, boss, rocher);
      }
    }
    if (!geste.touche && dedans && Math.abs(y - joueur.y - 34) < 90) geste.touche = blesserParPredateur(scene, boss, PREDATEUR_DEGATS.sillon, joueur.x, y - 90, temps);
    if (!geste.passe && y > joueur.y + 34) {
      geste.passe = true;
      if (!dedans) jugerEsquive(scene, boss, geste);
    }
  }
  // Les sillons restent creusés dans la terre.
  if (descente > 0 && geste.creuse !== y) {
    const longueur = Math.round((y - (geste.creuse ?? haut)) / 2);
    for (const x of places) for (const cote of [-62, 0, 62]) if (ecartNid(arene, x + cote, y) < 1) marquerNid(boss, "sillon", x + cote, y - 2 * longueur, longueur);
    for (const x of places) casserNid(scene, boss, x, y, 120, 60);
    geste.creuse = y;
  }
  return descente === 1;
}

function annoncerCharge(scene, boss, geste, p, delta) {
  // La forêt tremble du côté d’où il vient. Trois griffures géantes marquent sa route.
  const { arene } = boss;
  const { sens, ligne } = geste;
  agiterFeuillage(boss, sens > 0 ? Math.PI : 0, 0.5 + p, 0.7);
  if (Math.random() < delta / 260) {
    scene.sonCombat?.("predateurPasLourd");
    scene.cameras.main.shake(120, 0.004 + 0.008 * p);
  }
  const demi = NID.x + 120;
  const dessin = boss.dessin;
  dessin.fillStyle(0xc81e28, 0.12 + 0.18 * p).fillRect(arene.x - demi, ligne - COLOSSE_CHARGE.demi, 2 * demi, 2 * COLOSSE_CHARGE.demi);
  const debut = arene.x - sens * demi;
  const bout = debut + sens * 2 * demi * Math.min(1, p * 1.6);
  for (const cote of [-74, 0, 74]) {
    for (const [taille, teinte, opacite] of [[13, 0x0d0807, 0.75], [6, 0xff5a4a, 0.5 + 0.5 * p]]) {
      dessin.fillStyle(teinte, opacite);
      grifferSol(dessin, { x: debut, y: ligne + cote }, { x: bout, y: ligne + cote }, taille);
    }
  }
}

function annoncerSillons(boss, places, p) {
  // Trois griffures descendent dans chaque bande qui va être labourée.
  const { arene, dessin } = boss;
  const haut = arene.y - NID.y + 30;
  const hauteur = 2 * NID.y - 60;
  for (const x of places) {
    dessin.fillStyle(0xc81e28, 0.12 + 0.2 * p).fillRect(x - COLOSSE_SILLON.demi, haut, 2 * COLOSSE_SILLON.demi, hauteur);
    const bas = haut + hauteur * Math.min(1, p * 1.5);
    for (const cote of [-68, 0, 68]) for (const [taille, teinte, opacite] of [[11, 0x0d0807, 0.75], [5, 0xff5a4a, 0.5 + 0.5 * p]]) {
      dessin.fillStyle(teinte, opacite);
      grifferSol(dessin, { x: x + cote, y: haut }, { x: x + cote, y: bas }, taille);
    }
  }
}

function placeDeChute(boss) {
  // Cherche au hasard un endroit loin du joueur et des autres pierres en l’air.
  const { joueur } = boss.scene;
  const loin = ({ x, y }) => Math.hypot(x - place.x, 1.5 * (y - place.y)) > CHUTE_ECART;
  let place;
  for (let essai = 0; essai < 8; essai++) {
    place = placerSurNid(boss.arene, Math.random() * 2 * Math.PI, Math.sqrt(Math.random()) * 0.9);
    if (loin({ x: joueur.x, y: joueur.y + 34 }) && boss.colosse.chutes.every(loin)) break;
  }
  return place;
}

function placeDeRocher(boss, rang) {
  // Fait le tour du nid et garde l’endroit le plus dégagé : loin du joueur, des autres rochers, des pierres en l’air et de la gueule du monstre.
  const { joueur } = boss.scene;
  const genes = [{ x: joueur.x, y: joueur.y + 34 }, { x: boss.arene.x, y: boss.arene.y - 300 }, ...boss.colosse.chutes, ...boss.colosse.rochers];
  const places = Array.from({ length: 9 }, (rien, essai) => placerRocher(boss, rang + essai));
  const vide = (place) => Math.min(...genes.map(({ x, y }) => Math.hypot(x - place.x, 1.5 * (y - place.y))));
  return places.reduce((mieux, place) => (vide(place) > vide(mieux) ? place : mieux));
}

function placerRocher(boss, rang) {
  // Répartit les rochers autour du centre, jamais contre les feuilles ni les uns sur les autres.
  const angle = 0.5 + rang * 0.72 + boss.colosse.rang;
  return placerSurNid(boss.arene, angle, 0.5);
}

function avancerChutes(scene, boss, delta, temps) {
  // Fait tomber les pierres sur les cercles qui les annoncent.
  const { chutes } = boss.colosse;
  for (let i = chutes.length - 1; i >= 0; i--) {
    const pierre = chutes[i];
    pierre.temps += delta;
    const p = pierre.temps / (pierre.rocher ? ROCHER.annonce : 1050);
    const [rx, ry] = pierre.rocher ? ROCHER.zone : [78, 50];
    if (p < 1) {
      annoncerEcrasement(boss, pierre.x, pierre.y, rx, ry, p);
      const chute = part(p, 0.62, 1);
      if (pierre.depart) {
        // Une pierre crachée vole en cloche depuis sa gueule.
        const { depart } = pierre;
        pierre.image.setPosition(depart.x + (pierre.x - depart.x) * p, depart.y + (pierre.y - depart.y) * p - 330 * Math.sin(Math.PI * p)).setRotation(Math.PI / 2 * Math.floor(6 * p));
        continue;
      }
      pierre.image.setVisible(chute > 0).setPosition(pierre.x, pierre.y - 900 * (1 - chute * chute) - 20).setRotation(pierre.rocher ? 0.5 * (1 - chute) : 4 * chute);
      continue;
    }
    scene.sonCombat?.("predateurPas", 0.6);
    semerGrains(boss, pierre.x, pierre.y, 14, { couleurs: PREDATEUR_TERRES, force: 260, gravite: 420, duree: 600, taille: 10 });
    if (dansEllipse(scene.joueur, pierre.x, pierre.y, rx, ry)) blesserParPredateur(scene, boss, PREDATEUR_DEGATS.chute, pierre.x, pierre.y - 50, temps);
    if (pierre.rocher) planterRocher(scene, boss, pierre.x, pierre.y);
    pierre.image.destroy();
    chutes.splice(i, 1);
  }
}

function brulerOeil(boss, x, y) {
  // Un halo rouge qui tremble, un cœur jaune et des braises qui montent.
  const force = 0.75 + 0.25 * Math.sin(boss.age / 70 + x);
  boss.bras.fillStyle(0xff2a14, 0.16 * force).fillEllipse(x, y, 104, 62);
  boss.bras.fillStyle(0xff5a20, 0.3 * force).fillEllipse(x, y, 56, 32);
  boss.bras.fillStyle(0xffe08a, 0.95).fillRect(4 * Math.round(x / 4) - 8, 4 * Math.round(y / 4) - 4, 16, 8);
  if (Math.random() < 0.3) semerGrains(boss, x, y, 1, { couleurs: [0xff4a1c, 0xffa040, 0xc01818], force: 60, gravite: -260, duree: 620, taille: 7, etendue: 8 });
}

function abimerColosse(scene, boss) {
  // Quand sa vie passe un seuil, des crocs sautent et de nouvelles plaies s’ouvrent.
  const { colosse } = boss;
  const blessure = COLOSSE_BLESSURES.filter((seuil) => boss.pv < boss.pvMax * seuil).length;
  if (blessure <= colosse.blessure) return;
  colosse.blessure = blessure;
  // Le sang part de sa tête, même si le dernier coup a touché ses pattes.
  const { x } = colosse.tete;
  const y = colosse.bete.y - 160;
  boss.gel = 90;
  abattreArbre(scene, boss, blessure - 1);
  scene.sonCombat?.("predateurTranche");
  // Avant sa colère, il ne crie pas encore : il gronde.
  scene.sonCombat?.(boss.finale ? "predateurRugitCourt" : "predateurGrogne", boss.finale ? 1.3 : 0.7);
  scene.cameras.main.shake(320, 0.014);
  semerGrains(boss, x, y, 60, { couleurs: PREDATEUR_SANG, force: 480, gravite: 760, etendue: 70, duree: 900, taille: 10 });
  for (let i = 0; i < 2 + blessure; i++) {
    const cote = i % 2 ? 1 : -1;
    // Le croc part de sa gueule et retombe toujours dans le nid. Une fois au sol, la bête passe par-dessus.
    const sol = garderDansNid(boss.arene, x + cote * 40 * i, y + 90, 90);
    const auSol = (eclat) => {
      eclat.objet.setDepth(-0.88);
      marquerNid(boss, "sang", eclat.x, eclat.y, 0.35);
    };
    lancerEclat(scene, boss, "predateur-croc", sol.x, sol.y, { echelle: 4, vx: cote * (120 + 90 * i), vy: 60 + 40 * i, vz: 420 + 60 * i, hauteur: sol.y - y, tour: cote * 9, duree: 8000, rebonds: 3, auSol });
  }
}
