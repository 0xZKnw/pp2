function preparerArmes(scene) {
  // Prépare une barre fixe dont chaque case correspond toujours à la même famille.
  const poings = scene.textures.get("poings");
  if (!poings.has("gant")) poings.add("gant", 0, 31, 0, 20, 19);
  // La Double hache empile ses deux haches : la main n’affiche que celle du haut.
  const haches = scene.textures.get("doublehache");
  const paire = haches.getSourceImage?.();
  if (paire && !haches.has("hache")) haches.add("hache", 0, 0, 0, paire.width, paire.height / 2);
  scene.inventaireArmes = scene.add.container(0, 0).setScrollFactor(0).setDepth(10);
  document.querySelector("#actives").style.setProperty("--demi-armes", "36px");
  scene.obtenirArme = (arme) => {
    // Réserve le remplacement direct au démarrage, à la confirmation et aux tests.
    if (armesParId.get(arme.id) !== arme || scene.emplacements[arme.famille] === arme) return;
    const melee = famillesMelee.includes(arme.famille);
    // L’épée et la batte se tiennent dans la même main : la nouvelle arme chasse l’ancienne.
    if (melee) for (const famille of famillesMelee) delete scene.emplacements[famille];
    scene.emplacements[arme.famille] = arme;
    scene.armesPossedees = [];
    for (const famille of famillesArmes) {
      if (scene.emplacements[famille]) scene.armesPossedees.push(scene.emplacements[famille]);
    }
    if (melee) {
      prendreEnMain(scene, arme);
    } else {
      retirerFamille(scene, arme.famille);
      const image = scene.add.image(0, 0, arme.id).setDepth(2).setVisible(false);
      image.setOrigin(.13, .5);
      scene.armesActives.push({ arme, image, attente: 0 });
    }
    actualiserCasesArmes(scene);
  };
  scene.armesActives = [];
  reinitialiserArmes(scene);
}

function tirerArmeDepart(hasard = Math.random) {
  // Les démos de boss commencent sans coffre, avec une des deux armes de corps à corps.
  return armesParId.get(hasard() < .5 ? "epee" : "batte");
}

function prendreEnMain(scene, arme) {
  // Change le dessin tenu par le joueur et recommence le coup en cours.
  scene.lameEquipee = arme;
  scene.joueur.arme = arme.id;
  const milieu = arme.double || arme.id === "poings";
  scene.epee.setTexture(arme.id, cadreEnMain(arme));
  scene.epee.setOrigin(milieu ? .5 : poigneeArme(arme) / scene.epee.width, .5);
  scene.lameJumelle?.destroy();
  scene.lameJumelle = null;
  scene.secondeHache?.destroy();
  scene.secondeHache = null;
  if (arme.paire) scene.secondeHache = scene.add.image(0, 0, arme.id, "hache").setOrigin(scene.epee.originX, .5);
  for (const lame of scene.fantomes) lame.destroy();
  scene.fantomes.length = 0;
  scene.tempsCoup = scene.coupCombo = 0;
  scene.coupLame++;
  // Le réservoir de l’ultime apparaît ou disparaît avec l’arme. Il est plein la première fois qu’on l’obtient.
  if (scene.caseUnique) offrirUnique(scene);
}

function retirerFamille(scene, famille) {
  // Détruit aussi les projectiles encore en vol de l’ancienne version.
  for (const liste of [scene.armesActives, scene.tirsAllies]) {
    for (let i = liste.length - 1; i >= 0; i--) {
      const objet = liste[i];
      // Les vagues et les tirs renvoyés n’ont pas de champ arme.
      const familleObjet = objet.arme ? objet.arme.famille : "epee";
      if (familleObjet !== famille) continue;
      (objet.image || objet).destroy();
      liste.splice(i, 1);
    }
  }
}

function reinitialiserArmes(scene) {
  // Réinitialise les armes indépendamment des compétences pour la console.
  for (const famille of famillesArmes) retirerFamille(scene, famille);
  scene.emplacements = {};
  scene.armesPossedees = [];
  scene.lameEquipee = null;
  scene.lots = [];
  scene.revelerLot = false;
  scene.salvesMinigun = 0;
  scene.salvesSaturation = 0;
  if (scene.armeDepart) scene.obtenirArme(scene.armeDepart);
  else offrirArmeDepart(scene);
}

function animerArmes(scene, delta) {
  // Les objets supplémentaires visent ensemble, mais chacun garde sa cadence.
  if (scene.armesActives.length === 0) return;
  if (scene.rage) delta *= 2;
  const angle = directionEnnemiProche(scene, scene.joueur);
  const vitesse = cadenceArmes(scene);
  for (const objet of scene.armesActives) {
    objet.attente -= delta;
    if (objet.direction !== undefined) objet.age += delta;
    const arme = objet.arme;
    const delai = arme.delai / vitesse;
    if (angle === undefined) objet.attente = Math.max(0, objet.attente);
    // Une image lente peut couvrir plusieurs tirs. Ajouter le délai conserve le retard restant.
    while (objet.attente <= 0 && angle !== undefined) {
      objet.attente += delai;
      objet.direction = angle;
      objet.age = delai - objet.attente;
      tirerSalve(scene, arme, angle);
    }
    if (objet.direction === undefined) continue;
    // Le geste finit même quand le dernier ennemi vient de disparaître.
    animerRecul(scene, objet, angle);
  }
}

function tirerSalve(scene, arme, angle, origine = scene.joueur, puissance = 1) {
  // Applique les capacités de l’arme équipée à cette salve uniquement.
  // Un coup de mêlée peut déclencher une scène de boss après le calcul de la visée.
  if (attaquesSuspendues(scene)) return;
  const balle = scene.add.image(origine.x, origine.y, arme.balle).setRotation(angle);
  balle.arme = arme;
  balle.departX = origine.x;
  balle.departY = origine.y;
  balle.degats = degatsBalle(scene, arme) * puissance;
  if (arme.cibles > 1) balle.traverses = new Set();
  if (arme.zone) {
    balle.roquette = true;
    balle.setOrigin(arme === rpg ? .91 : .5, .5).setFlipY(Math.cos(angle) < 0).setDepth(1.5);
  } else {
    const rapide = arme === mitraillette;
    if (arme !== pistolet) balle.idImpact = rapide ? "balleRapide" : "balle";

  }
  if (origine === scene.joueur) {
    const bonus = scene.competences || {};
    const temps = scene.tempsSurvie || 0;
    balle.principale = true;
    balle.vitesseTraque = 1 + 0.25 * (bonus.Traque || 0);
    if (bonus["Sang-froid"] && temps - origine.immobileDepuis >= 1500) balle.stable = valeurPassive(scene, "Sang-froid");
    if (origine.changementCible) {
      balle.changement = valeurPassive(scene, "Changement de cible");
      origine.changementCible = false;
    }
    if (bonus["Balle temporelle"] && temps >= (origine.prochainEcho || 0)) {
      balle.temporel = valeurPassive(scene, "Balle temporelle");
      origine.prochainEcho = temps + 4000;
    }
  }
  lancerTir(scene, balle, angle, arme.rayon);
  if (!arme.zone) scene.sonCombat?.(arme === mitraillette ? "rafale" : "balle");
}

function attirerEnnemis(scene, centre) {
  // Rapproche les voisins du point d’impact sans les faire traverser les autres personnages.
  animerCercle(scene, centre.x, centre.y, 160, 0, 0xd5a4ff);
  const personnages = scene.grilleHorde || scene.ennemis.concat(scene.joueur);
  for (const ennemi of scene.ennemis) {
    if (ennemi.estBoss) continue;
    const dx = centre.x - ennemi.x;
    const dy = centre.y - ennemi.y;
    if (Math.hypot(dx, dy) <= 160) {
      deplacerCarre(ennemi, dx / 2, dy / 2, personnages);
    }
  }
}
