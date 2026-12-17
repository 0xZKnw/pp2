function preparerArmes(scene) {
  // Prépare une barre fixe dont chaque case correspond toujours à la même famille.
  const poings = scene.textures.get("poings");
  if (!poings.has("gant")) poings.add("gant", 0, 31, 0, 20, 19);
  scene.inventaireArmes = scene.add.container(0, 0).setScrollFactor(0).setDepth(10);
  document.querySelector("#actives").style.setProperty("--demi-armes", "54px");
  scene.obtenirArme = (arme) => {
    // Réserve le remplacement direct au démarrage, à la confirmation et aux tests.
    if (armesParId.get(arme.id) !== arme || scene.emplacements[arme.famille] === arme) return;
    scene.emplacements[arme.famille] = arme;
    scene.armesPossedees = Object.values(scene.emplacements);
    if (arme.famille === "epee") {
      scene.lameEquipee = arme;
      scene.joueur.arme = arme.id;
      const poignee = arme.id === "epee" || arme.modele === "epee" ? 13.5 : 6.5;
      scene.epee.setTexture(arme.id).setOrigin(arme.double ? .5 : poignee / scene.epee.width, .5);
      scene.lameJumelle?.destroy();
      scene.lameJumelle = null;
      scene.tempsCoup = 0;
      scene.coupLame++;
    } else {
      retirerFamille(scene, arme.famille);
      const image = scene.add.image(0, 0, arme.id).setDepth(2).setVisible(false);
      image.setOrigin(arme.balle ? .13 : 6.5 / image.width, .5);
      const objet = { arme, image, attente: 0 };
      if (arme.id === "poings") {
        image.setFrame("gant").setOrigin(.5, .5);
        objet.garde = scene.add.image(0, 0, arme.id, "gant").setDepth(2).setVisible(false);
      }
      // Les ombres copient la dernière famille acquise. Son image doit garder le même ordre.
      const place = scene.armesPossedees.indexOf(arme) - 1;
      scene.armesActives.splice(place, 0, objet);
    }
    actualiserCasesArmes(scene);
  };
  scene.armesActives = [];
  reinitialiserArmes(scene);
}

function retirerFamille(scene, famille) {
  // Détruit aussi les projectiles encore en vol de l’ancienne version.
  for (const liste of [scene.armesActives, scene.tirsAllies]) {
    for (let i = liste.length - 1; i >= 0; i--) {
      const objet = liste[i];
      // Les vagues et renvois d’épée n’ont pas de champ arme.
      const familleObjet = objet.arme ? objet.arme.famille : "epee";
      if (familleObjet !== famille) continue;
      objet.garde?.destroy();
      (objet.image || objet).destroy();
      liste.splice(i, 1);
    }
  }
}

function reinitialiserArmes(scene) {
  // Réinitialise les armes indépendamment des compétences pour la console.
  for (const famille of famillesArmes) retirerFamille(scene, famille);
  scene.emplacements = {};
  scene.lots = [];
  scene.revelerLot = false;
  scene.salvesMinigun = 0;
  scene.salvesSaturation = 0;
  scene.obtenirArme(epeeMetal);
}

function animerArmes(scene, delta) {
  // Les objets supplémentaires visent ensemble, mais chacun garde sa cadence.
  if (scene.armesActives.length === 0) return;
  if (scene.rage) delta *= 2;
  const angle = directionEnnemiProche(scene, scene.joueur);
  const vitesse = 1 + 0.2 * (scene.competences?.Agilité || 0);
  for (const objet of scene.armesActives) {
    // La mêlée accélère aussi son geste pour que le contact reste à mi-frappe.
    const avance = objet.arme.balle ? delta : delta * vitesse;
    objet.attente -= avance;
    if (objet.direction !== undefined) objet.age += avance;
    const arme = objet.arme;
    let delai = arme.delai;
    if (arme.balle) delai /= vitesse;
    if (angle === undefined) objet.attente = Math.max(0, objet.attente);
    // Une image lente peut couvrir plusieurs tirs. Ajouter le délai conserve le retard restant.
    while (objet.attente <= 0 && angle !== undefined) {
      objet.attente += delai;
      objet.direction = angle;
      objet.sens = -(objet.sens || -1);
      objet.age = delai - objet.attente;
      if (arme.balle) tirerSalve(scene, arme, angle);
    }
    if (objet.direction === undefined) continue;
    // Le geste finit même quand le dernier ennemi vient de disparaître.
    if (arme.balle) {
      animerRecul(scene, objet, angle);
    } else {
      if (objet.age >= 120 && objet.age - avance < 120) {
        const arc = arme.arc ?? .96;
        if (arme.onde) animerCercle(scene, scene.joueur.x, scene.joueur.y, 0, longueurLame(scene, arme), 0xffcb43);
        toucherEnnemis(scene, objet.direction - arc, objet.direction + arc, false, arme);
      }
      animerFrappe(scene, objet);
    }
  }
}

function tirerSalve(scene, arme, angle, origine = scene.joueur, puissance = 1) {
  // Applique les capacités de l’arme équipée à cette salve uniquement.
  // Un coup de mêlée peut déclencher une scène de boss après le calcul de la visée.
  if (attaquesSuspendues(scene)) return;
  // Chaque ombre compte ses propres salves sans avancer le compteur du joueur.
  const compteurs = origine === scene.joueur ? scene : origine;
  const bonus = scene.competences;
  const rapide = arme === mitraillette;
  let degats = degatsBalle(scene, arme);
  if (rapide && bonus.Frénésie) {
    compteurs.salvesMinigun++;
    if (compteurs.salvesMinigun === 5) {
      degats *= 3;
      compteurs.salvesMinigun = 0;
    }
  }

  function tirer(direction, proportion = 1) {
    // Mémorise les effets sur la balle pour conserver ses propriétés après un changement d’arme.
    const balle = scene.add.image(origine.x, origine.y, arme.balle).setRotation(direction);
    balle.arme = arme;
    if (arme.zone) {
      balle.roquette = true;
      balle.setOrigin(.91, .5).setFlipY(Math.cos(direction) < 0).setDepth(1.5);
    }
    balle.degats = Math.round(degats * proportion) * puissance;
    let rayon = arme.rayon;
    balle.jugement = bonus.Jugement;
    balle.lointain = bonus["Tir lointain"];
    balle.departX = origine.x;
    balle.departY = origine.y;
    balle.lourde = bonus["Balle lourde"];
    balle.ricochet = bonus.Ricochet;
    if (rapide) {
      balle.rapide = bonus["Balles rapides"];
      balle.givre = bonus.Givre;
      if (bonus["Gros calibre"]) {
        balle.recul = true;
        balle.setScale(2);
        rayon *= 2;
      }
      if (bonus.Infinité) balle.traverses = new Set();
    }
    lancerTir(scene, balle, direction, rayon);
    return balle;
  }

  const principale = tirer(angle);
  if (!arme.zone) scene.sonCombat?.(rapide ? "rafale" : "balle");
  if (rapide) principale.guidage = bonus.Guidage;
  principale.singularite = bonus.Singularité;
  if (bonus["Tir arrière"]) tirer(angle + Math.PI);
  if (bonus["Double détente"]) tirer(angle, .6);
  if (bonus.Rosace) {
    for (let i = 0; i < 8; i++) {
      tirer(angle + (i + 0.5) * Math.PI / 4, .4);
    }
  }
  if (!rapide) return;
  if (bonus["Tir croisé"]) {
    tirer(angle - Math.PI / 12, .6);
    tirer(angle + Math.PI / 12, .6);
  }
  if (bonus.Saturation) {
    compteurs.salvesSaturation++;
    if (compteurs.salvesSaturation === 10) {
      compteurs.salvesSaturation = 0;
      for (let i = 0; i < 12; i++) {
        tirer(angle + i * Math.PI / 6, .4);
      }
    }
  }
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
