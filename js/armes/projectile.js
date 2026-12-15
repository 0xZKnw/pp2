function preparerArmes(scene) {
  // Repart avec l’épée seule à chaque nouvelle partie.
  creerSpritesTir(scene);
  scene.armesPossedees = [];
  scene.armesActives = [];
  scene.salvesMinigun = 0;
  scene.salvesSaturation = 0;
  scene.inventaireArmes = scene.add.container(0, 0).setScrollFactor(0).setDepth(10);

  scene.obtenirArme = (arme) => {
    // Ajoute une seule fois l’icône et le délai indépendant de chaque objet.
    if (scene.armesPossedees.includes(arme)) {
      return;
    }
    const texture = arme.balle ? arme.id : textureMelee(scene, arme);
    // Décale les anciennes icônes d’une demi-case pour garder la barre centrée.
    for (const element of scene.inventaireArmes.list) {
      element.x -= 16;
    }
    const x = scene.armesPossedees.length * 16;
    const couleur = parseInt(raretes[arme.rang].couleur.slice(1), 16);
    const fond = scene.add.rectangle(x, 0, 29, 26, 0x211d51).setStrokeStyle(2, couleur);
    const icone = scene.add.image(x, 0, texture);
    icone.setScale(24 / icone.width);
    scene.inventaireArmes.add([fond, icone]);
    scene.armesPossedees.push(arme);
    document.querySelector("#actives").style.setProperty("--demi-armes", 16 * scene.armesPossedees.length + "px");

    // L’épée de départ conserve son animation et ses compétences dans epee.js.
    if (arme !== epeeMetal) {
      const image = scene.add.image(0, 0, texture).setDepth(2).setVisible(false);
      image.setOrigin(0.13, 0.5);
      scene.armesActives.push({ arme, image, attente: 0 });
    }
  };
  scene.obtenirArme(epeeMetal);
}

function animerArmes(scene, delta) {
  // Les objets supplémentaires visent ensemble, mais chacun garde sa cadence.
  if (scene.armesActives.length === 0) {
    return;
  }
  if (scene.rage) delta *= 2;
  const angle = directionEnnemiProche(scene, scene.joueur);
  for (const objet of scene.armesActives) {
    objet.attente -= delta;
    const arme = objet.arme;
    let delai = arme.delai;
    if (arme === pistolet || arme === mitraillette) {
      delai /= 1 + 0.2 * (scene.competences.Agilité || 0);
    }
    if (angle === undefined) {
      objet.attente = Math.max(0, objet.attente);
    }
    while (objet.attente <= 0 && angle !== undefined) {
      objet.attente += delai;
      objet.direction = angle;
      if (arme.balle) {
        tirerSalve(scene, arme, angle);
      }
    }
    if (objet.direction === undefined) continue;
    const temps = delai - objet.attente;
    if (arme.balle) {
      // Montre brièvement l’objet à chaque tir pour laisser le personnage visible.
      objet.image.setVisible(temps < 90);
      if (temps < 90) {
        objet.image.setPosition(scene.joueur.x, scene.joueur.y);
        objet.image.setRotation(objet.direction).setFlipY(Math.cos(objet.direction) < 0);
      }
    } else {
      animerFrappe(scene, objet, temps, delta);
    }
  }
}

function animerFrappe(scene, objet, temps, delta) {
  // Balaie un arc en 240 ms et applique ses dégâts une seule fois à mi-course.
  objet.image.setVisible(temps < 240);
  if (temps >= 120 && temps - delta < 120 && objet.direction !== undefined) {
    toucherEnnemis(scene, objet.direction - 0.9, objet.direction + 0.9, false, objet.arme);
  }
  if (temps < 240) {
    const angle = objet.direction + 1.8 * (temps / 240 - 0.5);
    const main = distancePoignee(angle - scene.visee);
    objet.image.scaleX = longueurLame(scene) / (objet.image.width - 6.5);
    objet.image.scaleY = 2;
    objet.image.setRotation(angle);
    objet.image.setPosition(scene.joueur.x + main * Math.cos(angle), scene.joueur.y + main * Math.sin(angle));
  }
}

function tirerSalve(scene, arme, angle, origine = scene.joueur, puissance = 1) {
  // Applique les capacités de l’arme équipée à cette salve uniquement.
  const joueur = origine;
  if (arme === rpg) {
    const tir = scene.add.image(origine.x, origine.y, arme.balle);
    tir.setRotation(angle);
    tir.roquette = true;
    tir.puissance = puissance;
    lancerTir(scene, tir, angle, arme.rayon);
    return;
  }
  const compteurs = origine === scene.joueur ? scene : origine;
  const bonus = scene.competences;
  const pistoletActif = arme === pistolet;
  let degats = degatsBalle(scene, arme);
  if (!pistoletActif && bonus.Frénésie) {
    compteurs.salvesMinigun++;
    if (compteurs.salvesMinigun === 5) {
      degats *= 3;
      compteurs.salvesMinigun = 0;
    }
  }

  function tirer(direction) {
    // Mémorise les effets sur la balle pour conserver ses propriétés après un changement d’arme.
    const balle = scene.add.image(joueur.x, joueur.y, arme.balle).setRotation(direction);
    balle.degats = degats * puissance;
    let rayon = arme.rayon;
    if (pistoletActif) {
      balle.jugement = bonus.Jugement;
      balle.lointain = bonus["Tir lointain"];
      balle.departX = joueur.x;
      balle.departY = joueur.y;
      balle.lourde = bonus["Balle lourde"];
      balle.ricochet = bonus.Ricochet;
    } else {
      balle.rapide = bonus["Balles rapides"];
      balle.givre = bonus.Givre;
      balle.guidage = bonus.Guidage;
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
  if (pistoletActif) {
    principale.singularite = bonus.Singularité;
    if (bonus["Tir arrière"]) tirer(angle + Math.PI);
    if (bonus["Double détente"]) tirer(angle);
    if (bonus.Rosace) {
      for (let i = 0; i < 8; i++) {
        tirer(angle + (i + 0.5) * Math.PI / 4);
      }
    }
    return;
  }
  if (bonus["Tir croisé"]) {
    tirer(angle - Math.PI / 12);
    tirer(angle + Math.PI / 12);
  }
  if (bonus.Saturation) {
    compteurs.salvesSaturation++;
    if (compteurs.salvesSaturation === 10) {
      compteurs.salvesSaturation = 0;
      for (let i = 0; i < 12; i++) {
        tirer(angle + i * Math.PI / 6);
      }
    }
  }
}

function attirerEnnemis(scene, centre) {
  // Rapproche les voisins du point d’impact sans les faire traverser les autres personnages.
  animerCercle(scene, centre.x, centre.y, 160, 0, 0xd5a4ff);
  const personnages = scene.ennemis.concat(scene.joueur);
  for (const ennemi of scene.ennemis) {
    const dx = centre.x - ennemi.x;
    const dy = centre.y - ennemi.y;
    if (Math.hypot(dx, dy) <= 160) {
      deplacerCarre(ennemi, dx / 2, dy / 2, personnages);
    }
  }
}
