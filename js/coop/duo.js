const dureeReanimation = 3000;
const rayonReanimation = 90;

function cibleDuo(scene, origine) {
  // Choisit le combattant debout le plus proche de l’ennemi ou du cristal.
  const [un, deux] = scene.membres;
  if (un.pv <= 0) return deux;
  if (deux.pv <= 0) return un;
  const distanceUn = Math.hypot(un.x - origine.x, un.y - origine.y);
  const distanceDeux = Math.hypot(deux.x - origine.x, deux.y - origine.y);
  return distanceUn <= distanceDeux ? un : deux;
}

function preparerDuo(scene) {
  // J2 possède ses animations et ses armes. Il lit le temps, les ennemis et les compétences de la scène.
  scene.chuteTemporelle = false;
  const autre = Object.create(scene);
  creerCombattant(autre);
  autre.joueur.numero = 2;
  autre.joueur.x = 78;
  autre.inventaireArmes.setVisible(false);
  autre.indicateurDash.setVisible(false);
  autre.barreVie.setVisible(false);
  autre.lamesLaser = autre.effetsLaser = null;
  creerMarche(autre);
  creerLame(autre);
  scene.autre = autre;
  scene.effetsLaser = scene.lamesLaser = null;
  scene.joueur.numero = 1;
  scene.barreVie.setVisible(false);
  scene.membres = [scene.joueur, autre.joueur];
  scene.centreDuo = new Phaser.Math.Vector2(39, 0);
  scene.cameras.main.startFollow(scene.centreDuo);
  scene.secours = 0;
  // Les éliminations des deux joueurs font avancer une seule vague.
  for (const nom of ["totalEliminations", "prochainSpawnEnnemi", "arretImpact", "prochainChoc", "flashs"]) {
    Object.defineProperty(autre, nom, {
      get() {
        // Lit la valeur commune.
        return scene[nom];
      },
      set(valeur) {
        // Répercute aussi les coups de J2 sur la partie de l’hôte.
        scene[nom] = valeur;
      },
    });
  }
  const equiper = scene.obtenirArme;
  scene.obtenirArme = arme => {
    // Le choix de l’hôte équipe les deux combattants.
    equiper(arme);
    autre.obtenirArme(arme);
  };
  for (const joueur of scene.membres) {
    joueur.genou = scene.add.image(0, 0, "joueur-genou").setScale(2).setVisible(false);
  }
  demarrerHote(scene);
}

function preparerMouvementDuo(scene, temps, bloque) {
  // Une perte de commandes arrête le mouvement et annule une réanimation.
  const autre = scene.autre;
  autre.joueur.avant = { x: autre.joueur.x, y: autre.joueur.y };
  const touches = scene.coop.commandes;
  if (performance.now() - touches.date > 500) {
    touches.x = touches.y = 0;
    touches.soin = touches.dash = false;
  }
  actualiserDash(autre, temps, touches.x, touches.y, bloque || autre.joueur.aTerre, touches.dash);
  touches.dash = false;
  if (bloque || (autre.dashRestant > 0 && scene.competences.Esquive)) {
    autre.joueur.prochainDegat = Math.max(autre.joueur.prochainDegat, temps + 1);
  }
}

function deplacerPartenaire(scene, delta, personnages, proches, bloque) {
  // Utilise les mêmes collisions et la même vitesse que pour l’hôte.
  const autre = scene.autre;
  const joueur = autre.joueur;
  if (joueur.aTerre) return;
  const { x, y } = scene.coop.commandes;
  if (!bloque && (x || y || autre.dashRestant > 0)) {
    avancerJoueur(autre, x, y, delta, personnages);
  } else {
    joueur.marcheX = joueur.marcheY = 0;
    if (!scene.tempsFige) repousserJoueur(joueur, proches, delta, personnages);
  }
}

function animerPartenaire(autre, delta) {
  // Le deuxième combo a sa propre cadence, y compris si les deux lames frappent la même cible.
  if (autre.joueur.aTerre) return;
  autre.trace.clear();
  autre.etincelles.clear();
  animerEpee(autre, delta);
  animerArmes(autre, delta);
  dessinerTirs(autre);
  animerImpacts(autre, delta);
  dessinerCombattant(autre, delta);
}

function mettreATerre(combattant) {
  // Un joueur à terre ne tire plus, ne bloque plus les ennemis et attend à genou.
  const joueur = combattant.joueur;
  joueur.aTerre = true;
  joueur.genou.setPosition(joueur.x, joueur.y).setVisible(true);
  combattant.dashRestant = 0;
  combattant.trace.clear();
  combattant.etincelles.clear();
  for (const image of [combattant.corpsJoueur, combattant.bras, combattant.secondBras, combattant.epee,
    combattant.lameJumelle, ...combattant.entailles, ...combattant.fantomes, ...(combattant.lamesLaser || []),
    combattant.effetsLaser?.image]) image?.setVisible(false);
  for (const arme of combattant.armesActives) {
    arme.image.setVisible(false);
    arme.garde?.setVisible(false);
  }
  viderCombat(combattant.tirsAllies);
}

function avancerSecours(sauveteur, blesse, maintenir, progression, delta, temps) {
  // Le compteur repart de zéro si le sauveteur bouge, prend un coup ou relâche F.
  if (!maintenir || !blesse.aTerre || blesse.releve || sauveteur.pv <= 0 || sauveteur.touche ||
      sauveteur.enDash || sauveteur.marcheX || sauveteur.marcheY) return 0;
  if (Math.hypot(sauveteur.x - blesse.x, sauveteur.y - blesse.y) > rayonReanimation) return 0;
  progression += delta;
  if (progression < dureeReanimation) return progression;
  blesse.aTerre = false;
  blesse.releve = true;
  blesse.pv = Math.ceil(blesse.pvMax * 0.3);
  blesse.prochainDegat = temps + 1200;
  return 0;
}

function actualiserDuo(scene, delta, temps, bloque) {
  // Résout les deux chutes avant les secours pour éviter de relever quelqu’un après la défaite.
  const [un, deux] = scene.membres;
  for (const combattant of [scene, scene.autre]) {
    const joueur = combattant.joueur;
    if (joueur.pv <= 0 && !joueur.aTerre) mettreATerre(combattant);
    if (joueur.aTerre) joueur.pv = 0;
  }
  if (un.aTerre && deux.aTerre) return declencherMort(scene);
  if (un.aTerre || deux.aTerre) {
    const victime = un.aTerre ? scene : scene.autre;
    const aide = un.aTerre ? deux : un;
    const maintenir = un.aTerre ? scene.coop.commandes.soin : scene.touches.F.isDown;
    scene.secours = avancerSecours(aide, victime.joueur, maintenir && !bloque, scene.secours, delta, temps);
    if (!victime.joueur.aTerre) {
      victime.joueur.genou.setVisible(false);
      victime.corpsJoueur.setVisible(true);
      victime.epee.setVisible(true);
      victime.lameJumelle?.setVisible(true);
    }
  }
  un.touche = deux.touche = false;
  // Le cadre commun suit le survivant après une deuxième chute définitive.
  const centre = scene.centreDuo;
  if (un.aTerre && un.releve) centre.set(deux.x, deux.y);
  else if (deux.aTerre && deux.releve) centre.set(un.x, un.y);
  else {
    for (const axe of ["x", "y"]) {
      const taille = axe === "x" ? scene.scale.width : scene.scale.height;
      const limite = Math.max(115, taille - 190);
      const ecart = deux[axe] - un[axe];
      if (Math.abs(ecart) > limite) {
        const exces = ecart - Math.sign(ecart) * limite;
        if (un.aTerre || (!deux.aTerre && deux[axe] !== deux.avant[axe])) deux[axe] -= exces;
        else un[axe] += exces;
      }
    }
    centre.set((un.x + deux.x) / 2, (un.y + deux.y) / 2);
  }
}
