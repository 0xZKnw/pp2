// La Fonderie : l’usine entière est le boss. Ce fichier règle ses étapes, ses films, la caméra et le ménage.
// Phase 1, « La chaîne de production » : le joueur ne peut pas la blesser, il doit faire exploser ses trois générateurs avec ses propres barils.
// Phase 2, « L’Ouvrier de Fer » : il pilote une machine et détruit quatre vérins. Phase 3, « La surcharge » : il ferme quatre vannes, puis court vers le Cœur.
const FONDERIE_COUPS = 2; // Barils à faire exploser contre chaque générateur.
const FONDERIE_DEGATS = {
  baril: 16, presse: 28, scie: 18, pince: 18, brulure: 12, // Phase 1.
  scieMain: 10, charge: 14, boulet: 7, main: 20, purge: 12, // Phase 2.
  eruption: 16, artere: 18, jet: 12, // Phase 3.
  marteau: 20, tuyau: 14, effondrement: 16, // Course.
};
const FONDERIE_FILMS = { noir: 700, intro: 50500, broyeur: 31600, coeur: 22000, alarme: 3900, fin: 52000 }; // En millisecondes. noir : le temps de fermer l’écran avant un film.
const FONDERIE_REPOS = 0.5; // Part de sa vie que le joueur retrouve au début des phases 2 et 3.
const FONDERIE_EVEIL = { oeil: 700, joueur: 1700, fin: 2700 };
const FONDERIE_BASCULE = { regard: 1100, reveil: 1900, retour: 3000, fin: 3700 };
const FONDERIE_RUPTURE = { regard: 500, noir: 2300, fin: 3200 };
const FONDERIE_CABINE = { regard: 1500, fin: 2300 };
const FONDERIE_PERCEE = { portes: 700, noir: 2600, fin: 3400 };
const FONDERIE_FIN = { victoire: 700, fin: 2600 };

const FONDERIE_ETAPES = {
  arrivee: avancerEntreeFonderie,
  eveil: avancerEveilFonderie,
  chaine: avancerChaineFonderie,
  bascule: avancerBasculeFonderie,
  rupture: avancerRuptureFonderie,
  broyeur: avancerBroyeurFonderie,
  cabine: avancerCabineFonderie,
  ouvrier: avancerCombatOuvrier,
  percee: avancerPerceeFonderie,
  coeur: avancerFilmDuCoeur,
  puits: avancerEntreePuits,
  vannes: avancerCombatVannes,
  silence: avancerSilence,
  alarme: avancerFilmAlarme,
  course: avancerCourse,
  atteint: avancerArriveeCoeur,
  final: avancerFilmFinal,
  fin: avancerFinFonderie,
};

// Les démos par phase sautent le film d’entrée et commencent directement au bon endroit.
const FONDERIE_DEPARTS = {
  "ouvrir-fonderie-ouvrier-demo": entrerDansLaHalle,
  "ouvrir-fonderie-coeur-demo": entrerDansLePuits,
  "ouvrir-fonderie-course-demo": entrerDansLaCourse,
};

function demarrerFonderie(scene) {
  // Prépare le combat et charge le film d’entrée. La salle est construite quand l’écran est noir.
  const boss = scene.add.rectangle(0, -400, 40, 40).setVisible(false);
  initialiserBoss(scene, boss, "La Fonderie", FONDERIE_GENERATEURS.length * FONDERIE_COUPS);
  boss.messageVictoire = "LA FONDERIE VAINCUE";
  boss.avancer = avancerFonderie;
  Object.assign(boss, {
    fonderie: true, solide: false, age: 0, etatTemps: 0, cinematique: true, gel: 0, detruits: 0, hudParts: FONDERIE_GENERATEURS.length,
    salle: null, halle: null, ouvrier: null, coeur: null, course: null, aBord: false, machines: null, livreur: null, barils: [], boums: [], grains: [], film: null,
    voileCouleur: 0x000000, voileOpacite: 0, eclair: 0, eclairCouleur: 0xfff0dc, bandes: 0, traits: 0, vitre: null,
    centre: { x: scene.joueur.x, y: scene.joueur.y }, cadre: null, marionnette: null,
  });
  boss.ombre = scene.add.graphics().setDepth(-0.95);
  boss.dessin = scene.add.graphics().setDepth(-0.9);
  boss.calqueGrains = scene.add.graphics().setDepth(4.5);
  boss.voile = scene.add.graphics().setScrollFactor(0).setDepth(4.7);
  boss.ecran = scene.add.graphics().setScrollFactor(0).setDepth(19);
  // Espace ou Entrée passent un film.
  // Laisser au navigateur la validation des boutons après le combat.
  boss.touchesFilm = scene.input.keyboard.addKeys("SPACE,ENTER", false);
  creerHudBoss(scene, boss);
  if (!FONDERIE_DEPARTS[scene.bossDemo]) preparerFilm(scene, boss, "intro");
}

function avancerFonderie(scene, boss, delta, temps) {
  // Fait avancer l’étape en cours, puis le décor et les effets.
  if (!boss.branche) brancherMarionnette(scene, boss);
  // L’arrivée attend que le joueur soit tombé dans la partie.
  if (scene.chuteTemporelle) return false;
  delta = Math.min(delta, 50);
  if (boss.gel > 0) {
    // Arrêt sur image : à l’impact, la salle se fige un instant.
    boss.gel -= delta;
    delta = 0;
  }
  if (scene.tempsFige && !boss.cinematique) delta = 0;
  boss.age += delta;
  boss.etatTemps += delta;
  boss.pvAffiche = Math.max(boss.pv, boss.pvAffiche - 0.27 * boss.pvMax * delta / 1000);
  const pvAvant = scene.joueur.pv;
  FONDERIE_ETAPES[boss.etat](scene, boss, delta, temps);
  if (!boss.active) return false;
  // Un film couvre tout l’écran : dessiner la salle derrière ralentirait pour rien.
  scene.cameras.main.setVisible(!boss.cine);
  if (!boss.cine) {
    if (boss.salle) avancerSalle(scene, boss, delta, temps);
    if (boss.halle) avancerHalle(scene, boss, delta, temps);
    if (boss.coeur) avancerPuits(scene, boss, delta, temps);
  }
  avancerGrains(boss, delta);
  dessinerEcranAnubis(scene, boss, delta);
  if (boss.hud) dessinerBarreBoss(boss);
  if (scene.joueur.pv <= 0 && boss.ouvrier) mourirEnOuvrier(scene, boss);
  return scene.joueur.pv !== pvAvant;
}

function avancerSalle(scene, boss, delta, temps) {
  // Fait vivre la salle, dans l’ordre : décor, machines, barils, puis le joueur, retenu en dernier.
  animerSalleFonderie(scene, boss, delta);
  avancerMachinesFonderie(scene, boss, delta, temps);
  avancerLivreurFonderie(scene, boss, delta);
  avancerBarils(scene, boss, delta, temps);
  avancerBoumsFonderie(boss, delta);
  retenirJoueurFonderie(scene, boss, delta, temps);
  // Le blindage n’attire l’arme que s’il n’y a rien de plus utile à frapper.
  exposer(scene, boss.salle.blindage, !boss.salle.trou && !boss.barilProche && !boss.cinematique && Math.abs(scene.joueur.x) < 330 && scene.joueur.y > 60);
}

function changerEtatFonderie(scene, boss, etat, cinematique) {
  // Ouvre une nouvelle étape. Pendant une scène, le joueur ne peut ni bouger ni être blessé.
  boss.etat = etat;
  boss.etatTemps = 0;
  // Le retour dans le temps du joueur ne doit pas annuler une scène déjà jouée.
  if (scene.historique) scene.historique.length = 0;
  boss.cinematique = cinematique;
  document.getElementById("partie").classList.toggle("cinematique", cinematique);
}

function blesserParFonderie(scene, boss, degats, x, y, temps) {
  // Blesse le joueur s’il n’est pas protégé. Renvoie vrai quand le coup compte.
  const { joueur } = scene;
  if (boss.cinematique || temps < joueur.prochainDegat) return false;
  infligerDegatsJoueur(joueur, degatsBoss(scene, degats), x, y, temps, scene);
  return true;
}

function avancerFilmFonderie(boss, debut, duree, delta) {
  // Suit la vidéo en cours. Renvoie vrai quand elle est finie ou passée par le joueur.
  suivreFilm(boss, debut, debut + duree, delta);
  const { SPACE, ENTER } = boss.touchesFilm;
  const passe = Phaser.Input.Keyboard.JustDown(SPACE) || Phaser.Input.Keyboard.JustDown(ENTER);
  return passe || boss.etatTemps >= debut + duree;
}

function avancerEntreeFonderie(scene, boss, delta) {
  // L’écran devient noir, le film raconte l’arrivée devant l’usine, puis la salle s’ouvre.
  if (boss.etatTemps < FONDERIE_FILMS.noir) {
    boss.voileOpacite = part(boss.etatTemps, 0, FONDERIE_FILMS.noir - 100);
    return;
  }
  const depart = FONDERIE_DEPARTS[scene.bossDemo];
  if (depart) {
    boss.voileOpacite = 0;
    depart(scene, boss);
    return;
  }
  if (!boss.cine) {
    boss.voileOpacite = 1;
    boss.touchesFilm.SPACE.reset();
    boss.touchesFilm.ENTER.reset();
    lancerFilm(scene, boss);
  }
  if (!avancerFilmFonderie(boss, FONDERIE_FILMS.noir, FONDERIE_FILMS.intro, delta)) return;
  retirerCineAnubis(boss);
  entrerDansLaSalle(scene, boss);
  changerEtatFonderie(scene, boss, "eveil", true);
}

function entrerDansLaSalle(scene, boss) {
  // Construit la salle autour de l’origine du monde et y place le joueur.
  creerSalleFonderie(scene, boss);
  creerMachinesFonderie(scene, boss);
  boss.livreur = creerLivreurFonderie(scene);
  scene.joueur.setPosition(0, FONDERIE_SALLE.depart);
  boss.cadre = { x: 0, y: -330, lenteur: 0 };
}

function avancerEveilFonderie(scene, boss) {
  // L’œil du mur s’ouvre, le premier tapis démarre, puis la caméra revient au joueur.
  const t = boss.etatTemps;
  boss.voileOpacite = 1 - part(t, 0, 600);
  if (t < FONDERIE_EVEIL.joueur) boss.cadre = { x: 0, y: -330, lenteur: t < 100 ? 0 : 220 };
  else boss.cadre = { ...cadreJoueurFonderie(scene, boss), lenteur: 260 };
  if (t < FONDERIE_EVEIL.oeil) boss.salle.fermeture = 1100;
  else if (!boss.salle.generateurs[0].eveille) {
    boss.salle.fermeture = 650;
    reveillerGenerateur(scene, boss, 0);
    boss.hud.setVisible(true);
    scene.tweens.add({ targets: boss.hud, alpha: 1, duration: 500 });
  }
  if (t >= FONDERIE_EVEIL.fin) changerEtatFonderie(scene, boss, "chaine", false);
}

function cadreJoueurFonderie(scene, boss) {
  // La caméra suit le joueur, penche vers le générateur du moment et ne montre jamais l’extérieur de la salle.
  const { width, height } = scene.scale;
  const { joueur } = scene;
  const but = boss.salle.generateurs[Math.min(boss.detruits, 2)];
  const limite = (valeur, maximum) => Math.max(-maximum, Math.min(maximum, valeur));
  const x = joueur.x + limite(0.3 * (but.x - joueur.x), 0.14 * width);
  // Au départ, dégager la vue sur les barils sous la barre du boss, même sur un petit écran.
  const decalage = Math.max(0, 430 - height / 2) * Math.max(0, 1 - Math.abs(joueur.y) / 280);
  const y = Math.max(joueur.y + 110 - height / 2, 0.8 * joueur.y - decalage);
  return {
    x: limite(x, Math.max(0, (FONDERIE_SALLE.largeur - width) / 2)),
    y: limite(y, Math.max(0, (FONDERIE_SALLE.hauteur - height) / 2)), lenteur: 140,
  };
}

function avancerChaineFonderie(scene, boss) {
  // Le combat : les machines font tout le travail, la caméra suit le joueur.
  boss.cadre = cadreJoueurFonderie(scene, boss);
}

function avancerBasculeFonderie(scene, boss, delta) {
  // Un générateur vient de sauter. La caméra montre le suivant, qui s’éveille avec son tapis.
  const t = boss.etatTemps;
  const suivant = boss.salle.generateurs[boss.detruits];
  const precedent = boss.salle.generateurs[boss.detruits - 1];
  const { width } = scene.scale;
  const bord = Math.max(0, (FONDERIE_SALLE.largeur - width) / 2);
  const viser = (place) => ({ x: Math.max(-bord, Math.min(bord, place.x)), y: 60, lenteur: 260 });
  if (t < FONDERIE_BASCULE.regard) boss.cadre = viser(precedent);
  else if (t < FONDERIE_BASCULE.retour) boss.cadre = viser(suivant);
  else boss.cadre = { ...cadreJoueurFonderie(scene, boss), lenteur: 200 };
  if (passeInstant(t, delta, FONDERIE_BASCULE.reveil)) {
    reveillerGenerateur(scene, boss, boss.detruits);
    scene.cameras.main.shake(300, 0.005);
  }
  if (t >= FONDERIE_BASCULE.fin) changerEtatFonderie(scene, boss, "chaine", false);
}

function avancerRuptureFonderie(scene, boss, delta) {
  // Le dernier générateur explose : lumière rouge, tapis fous, tout tremble. Puis le noir.
  const t = boss.etatTemps;
  if (!boss.film) preparerFilm(scene, boss, "broyeur");
  const { salle } = boss;
  for (const tapis of Object.values(salle.tapis)) {
    tapis.course = 4;
    tapis.enMarche = !tapis.coupe;
  }
  boss.cadre = t < FONDERIE_RUPTURE.regard ? boss.cadre : { x: 0, y: 0, lenteur: 420 };
  boss.voileCouleur = t < FONDERIE_RUPTURE.noir ? 0xc02018 : 0x000000;
  boss.voileOpacite = t < FONDERIE_RUPTURE.noir ? 0.12 + 0.16 * Math.abs(Math.sin(t / 260)) : part(t, FONDERIE_RUPTURE.noir, FONDERIE_RUPTURE.fin - 100);
  // Une explosion secoue la salle toutes les 380 millisecondes.
  if (Math.floor(t / 380) !== Math.floor((t - delta) / 380)) {
    ajouterBoumFonderie(scene, boss, 420 * (2 * Math.random() - 1), -120 + 480 * Math.random(), false);
    scene.cameras.main.shake(380, 0.012);
    scene.sonCombat?.("fonderieBoum", 0.8 + 0.3 * Math.random());
  }
  if (t >= FONDERIE_RUPTURE.fin) changerEtatFonderie(scene, boss, "broyeur", true);
}

function avancerBroyeurFonderie(scene, boss, delta) {
  // Le film du broyeur emmène le joueur jusqu’à l’Ouvrier de Fer.
  if (!passerFilmFonderie(scene, boss, FONDERIE_FILMS.broyeur, delta)) return;
  viderSalleFonderie(scene, boss);
  entrerDansLaHalle(scene, boss);
}

function passerFilmFonderie(scene, boss, duree, delta) {
  // Lance le film préparé, puis le suit. Renvoie vrai quand il est fini et retiré.
  if (!boss.cine) {
    lancerFilm(scene, boss);
    boss.etatTemps = 0;
    boss.hud.setVisible(false);
  }
  if (!avancerFilmFonderie(boss, 0, duree, delta)) return false;
  retirerCineAnubis(boss);
  boss.voileCouleur = 0x000000;
  boss.voileOpacite = 1;
  return true;
}

function ouvrirPhaseFonderie(scene, boss, nom, points, parts) {
  // Chaque phase a sa propre barre : ce qu’il faut détruire ou fermer. Le joueur reprend son souffle entre deux phases.
  const { joueur } = scene;
  joueur.pv = Math.min(joueur.pvMax, joueur.pv + Math.ceil(joueur.pvMax * FONDERIE_REPOS));
  dessinerBarreVie(joueur);
  boss.pvMax = boss.pv = boss.pvAffiche = points;
  boss.hudParts = parts;
  boss.hudNom.setText(nom);
}

function entrerDansLaHalle(scene, boss) {
  // Phase 2 : le joueur est aux commandes de l’Ouvrier de Fer.
  creerHalleFonderie(scene, boss);
  creerOuvrier(scene, boss);
  ouvrirPhaseFonderie(scene, boss, "PORTES DU FOUR", HALLE_VERINS.length * VERIN_PV, HALLE_VERINS.length);
  boss.cadre = { x: 0, y: -240, lenteur: 0 };
  changerEtatFonderie(scene, boss, "cabine", true);
}

function avancerCabineFonderie(scene, boss) {
  // La caméra montre les portes et leurs vérins, puis descend sur la machine.
  const t = boss.etatTemps;
  boss.voileOpacite = 1 - part(t, 0, 600);
  boss.cadre = t < FONDERIE_CABINE.regard ? { x: 0, y: -240, lenteur: t < 100 ? 0 : 260 } : { ...cadreHalle(scene, boss), lenteur: 260 };
  if (t < FONDERIE_CABINE.fin) return;
  boss.hud.setVisible(true).setAlpha(1);
  changerEtatFonderie(scene, boss, "ouvrier", false);
}

function avancerCombatOuvrier(scene, boss) {
  // Le combat : la halle fait tout le travail, la caméra suit la machine.
  boss.cadre = cadreHalle(scene, boss);
}

function avancerPerceeFonderie(scene, boss, delta) {
  // Le dernier vérin a cédé. Les portes grondent, la lumière du four déborde, puis le noir.
  const t = boss.etatTemps;
  const { portes, noir, fin } = FONDERIE_PERCEE;
  if (!boss.film) preparerFilm(scene, boss, "coeur");
  boss.cadre = { x: 0, y: -260, lenteur: 300 };
  boss.voileCouleur = t < noir ? 0xff9a3c : 0x000000;
  boss.voileOpacite = t < noir ? 0.3 * part(t, portes, noir) : part(t, noir, fin - 100);
  if (t > portes && Math.floor(t / 330) !== Math.floor((t - delta) / 330)) {
    ajouterBoumFonderie(scene, boss, 260 * (2 * Math.random() - 1), -340 + 120 * Math.random(), false);
    scene.cameras.main.shake(330, 0.012);
    scene.sonCombat?.("fonderieBoum", 0.75 + 0.3 * Math.random());
  }
  if (t >= fin) changerEtatFonderie(scene, boss, "coeur", true);
}

function avancerFilmDuCoeur(scene, boss, delta) {
  // Les portes s’ouvrent, une main broie la machine, le joueur roule sur une passerelle. La phase 3 commence.
  if (!passerFilmFonderie(scene, boss, FONDERIE_FILMS.coeur, delta)) return;
  quitterOuvrier(scene, boss);
  viderHalle(scene, boss);
  entrerDansLePuits(scene, boss);
}

function entrerDansLePuits(scene, boss) {
  // Phase 3 : le joueur est de nouveau à pied, face au Cœur.
  creerPuits(scene, boss);
  ouvrirPhaseFonderie(scene, boss, "LE CŒUR", boss.coeur.vannes.length, boss.coeur.vannes.length);
  scene.joueur.setPosition(0, 80);
  boss.cadre = { x: 0, y: PUITS.coeurY + 90, lenteur: 0 };
  changerEtatFonderie(scene, boss, "puits", true);
}

function avancerFilmAlarme(scene, boss, delta) {
  // Les alarmes annoncent la fusion, puis la course commence.
  if (!passerFilmFonderie(scene, boss, FONDERIE_FILMS.alarme, delta)) return;
  viderPuits(scene, boss);
  entrerDansLaCourse(scene, boss);
}

function entrerDansLaCourse(scene, boss) {
  // Trente secondes pour atteindre le Cœur.
  creerCourse(scene, boss);
  boss.hud.setVisible(false);
  boss.cadre = { ...cadreCourse(scene), lenteur: 0 };
  changerEtatFonderie(scene, boss, "course", false);
}

function planterEpeeFonderie(boss) {
  // Sur le gros plan du film, la coque passe devant la lame au fur et à mesure de la poussée.
  const video = boss.cine?.toile;
  const t = (video?.currentTime || 0) - 4.875;
  if (t < 0 || t >= 1.8 || video.readyState < 2) {
    boss.impactEpee?.remove();
    boss.impactEpee = null;
    return;
  }
  if (!boss.impactEpee) {
    const toile = document.createElement("canvas");
    toile.width = 640;
    toile.height = 360;
    toile.setAttribute("aria-hidden", "true");
    toile.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:5;pointer-events:none;image-rendering:pixelated";
    video.after(toile);
    boss.impactEpee = toile;
  }
  const toile = boss.impactEpee;
  toile.style.objectFit = getComputedStyle(video).objectFit;
  const g = toile.getContext("2d");
  g.clearRect(0, 0, 640, 360);
  g.imageSmoothingEnabled = false;
  const entree = 420 - 32 * adoucir(t / 0.42);
  const x = Math.round(entree);
  const y = 186;
  const chaleur = part(t, 0, 0.09) * (1 - part(t, 0.94, 1.48));
  g.globalAlpha = chaleur;
  // Prolonger la texture incandescente autour de la pointe, sans masquer la garde.
  for (let i = -6; i <= 6; i++) {
    const bord = x + Math.abs(i) * 2 + i % 3;
    const largeur = 482 - bord - Math.abs(i);
    const ligne = y + i * 2;
    const source = i < 0 ? 173 + i : 199 + i;
    g.drawImage(video, bord * 2, source * 2, largeur * 2, 2, bord, ligne, largeur, 2);
    g.fillStyle = "#852513";
    g.fillRect(bord - 2, ligne, 8, 2);
    g.fillStyle = "#ff9517";
    g.fillRect(bord, ligne, 6, 2);
    g.fillStyle = "#fff8a6";
    g.fillRect(bord, ligne, 3, 2);
  }
  // Deux gerbes suivent le premier contact puis l’enfoncement de la garde.
  for (let i = 0; i < 56; i++) {
    const age = t - (i % 2 ? 0.36 : 0) - (i % 7) * 0.016;
    if (age < 0 || age > 0.7) continue;
    const angle = i * 2.4;
    const vitesse = 95 + (i * 37) % 205;
    const dx = Math.cos(angle) * vitesse;
    const dy = Math.sin(angle) * vitesse - 85;
    g.globalAlpha = 1 - age / 0.7;
    for (let j = 0; j < 5; j++) {
      const a = Math.max(0, age - j * 0.009);
      g.fillStyle = ["#ffffdc", "#fff698", "#ffba32", "#ff7d16", "#b74713"][j];
      g.fillRect(2 * Math.round((x + dx * a) / 2), 2 * Math.round((y + dy * a + 340 * a * a) / 2), 3, 3);
    }
  }
  g.globalAlpha = 1;
}

function avancerFilmFinal(scene, boss, delta) {
  // L’épée plantée dans le Cœur, l’explosion de l’usine, le titre. Puis le jeu revient sur le terrain ordinaire.
  const fini = passerFilmFonderie(scene, boss, FONDERIE_FILMS.fin, delta);
  planterEpeeFonderie(boss);
  if (!fini) return;
  viderCourse(scene, boss);
  scene.joueur.setPosition(0, 0);
  boss.cadre = { x: 0, y: 0, lenteur: 0 };
  changerEtatFonderie(scene, boss, "fin", true);
}

function avancerFinFonderie(scene, boss, delta) {
  // Le jeu revient sur le terrain ordinaire et annonce la victoire.
  const t = boss.etatTemps;
  boss.voileOpacite = 1 - part(t, 0, 600);
  if (passeInstant(t, delta, FONDERIE_FIN.victoire)) afficherBanniereVictoire(scene);
  if (t < FONDERIE_FIN.fin) return;
  boss.setPosition(scene.joueur.x, scene.joueur.y - 160);
  creerRecompenseBoss(scene, boss);
  nettoyerFonderie(scene, boss);
  terminerBoss(scene, boss);
}

function viderSalleFonderie(scene, boss) {
  // Retire tout ce que contient la salle, puis la salle elle-même.
  for (const baril of [...boss.barils]) retirerBaril(scene, boss, baril);
  for (const boum of boss.boums) boum.image.destroy();
  boss.boums.length = 0;
  boss.grains.length = 0;
  boss.livreur.image.destroy();
  boss.livreur.chaine.destroy();
  nettoyerMachinesFonderie(scene, boss);
  nettoyerSalleFonderie(scene, boss);
}

function nettoyerFonderie(scene, boss) {
  // Libère ce que terminerBoss ne connaît pas et rend la caméra au joueur.
  boss.impactEpee?.remove();
  for (const nom of ["voile", "ecran", "calqueGrains"]) boss[nom].destroy();
  scene.input.keyboard.removeKey("SPACE");
  scene.input.keyboard.removeKey("ENTER");
  boss.cinematique = false;
  document.getElementById("partie").classList.remove("cinematique");
  scene.cameras.main.setVisible(true);
}
