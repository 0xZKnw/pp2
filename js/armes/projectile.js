function preparerArmes(scene) {
  // Fige les déblocages pour cette partie et équipe la mêlée choisie.
  scene.collection = collectionJoueur;
  scene.armeDepart = catalogueArmes.find(arme => {
    // Retrouve la texture et les caractéristiques du choix de départ.
    return arme.id === scene.collection.depart;
  });
  scene.epee.setTexture(scene.armeDepart.id);
  scene.chargeCosmique = 0;
  scene.salvesInfinity = 0;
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
    if (arme.id === "bigbang") {
      scene.jaugeCosmique = scene.add.rectangle(x - 12, 9, 24, 3, 0xffc24a).setOrigin(0, .5);
      scene.jaugeCosmique.scaleX = 0;
      scene.inventaireArmes.add(scene.jaugeCosmique);
    }
    scene.armesPossedees.push(arme);
    if (scene.collection.copies[arme.id] === 6) fond.setStrokeStyle(3, 0xffdd59);
    placerBarreArmes(scene);

    // L’épée de départ conserve son animation et ses compétences dans epee.js.
    if (arme !== scene.armeDepart) {
      const image = scene.add.image(0, 0, texture).setDepth(2).setVisible(false);
      image.setOrigin(0.13, 0.5);
      scene.armesActives.push({ arme, image, attente: 0 });
    }
  };
  scene.obtenirArme(scene.armeDepart);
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
    if (arme.balle && !arme.zone) {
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
        if (arme.rang === 5) effetMythique(scene, arme, angle);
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
    if (objet.arme.id === "chronos") echoChronos(scene, objet.arme, objet.direction);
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
    tir.puissance = puissance * puissanceCollection(scene, arme);
    lancerTir(scene, tir, angle, arme.rayon);
    return;
  }
  const compteurs = origine === scene.joueur ? scene : origine;
  const bonus = scene.competences;
  const pistoletActif = familleArme(arme) === "pistolet";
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
    if (arme.id === "singularite") balle.singularite = true;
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
    if (bonus.Singularité) principale.singularite = true;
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

function doubleArsenal(scene, x, y) {
  // Fait apparaître brièvement un double au point de départ de l’effet.
  const copie = scene.add.image(x, y, "joueur-attente").setScale(2).setAlpha(.7).setFlipX(scene.joueur.flipX);
  scene.tweens.add({
    targets: copie, alpha: 0, duration: 280,
    onComplete: () => {
      // Retire le double quand il disparaît.
      copie.destroy();
    },
  });
}

function echoChronos(scene, arme, angle) {
  // Mémorise le lieu du coup pour le reproduire après le déplacement du joueur.
  const origine = { x: scene.joueur.x, y: scene.joueur.y };
  scene.time.delayedCall(150, () => {
    // Répète le balayage une seule fois.
    if (scene.estMort) return;
    doubleArsenal(scene, origine.x, origine.y);
    const lame = scene.add.image(origine.x, origine.y, arme.id).setOrigin(.13, .5).setScale(2).setRotation(angle - .9);
    scene.tweens.add({
      targets: lame, rotation: angle + .9, alpha: 0, duration: 180,
      onComplete: () => {
        // Termine le mouvement du double.
        lame.destroy();
      },
    });
    toucherEnnemis(scene, angle - .9, angle + .9, true, arme, origine, .5);
  });
}

function effetMythique(scene, arme, angle) {
  // Seul le personnage principal peut déclencher une nouvelle salve spéciale.
  const { x, y } = scene.joueur;
  if (arme.id === "bigbang") {
    scene.chargeCosmique++;
    scene.jaugeCosmique.scaleX = (scene.chargeCosmique % 15) / 15;
    if (scene.chargeCosmique < 15) return;
    scene.chargeCosmique = 0;
    animerCercle(scene, x, y, 5, 220, 0xff7048);
    animerCercle(scene, x, y, 30, 180, 0xffed91);
    for (let i = scene.ennemis.length - 1; i >= 0; i--) {
      const cible = scene.ennemis[i];
      if (Math.hypot(cible.x - x, cible.y - y) <= 220) blesserEnnemi(cible, 150, scene);
    }
    return;
  }
  const portails = arme.id === "infinity";
  if (portails) {
    scene.salvesInfinity++;
    if (scene.salvesInfinity < 6) return;
    scene.salvesInfinity = 0;
  } else if (arme.id !== "paradoxe") return;
  const nombre = portails ? 4 : 2;
  for (let i = 0; i < nombre; i++) {
    const a = angle + Math.PI / 2 + i * Math.PI * 2 / nombre;
    const origine = { x: x + 64 * Math.cos(a), y: y + 64 * Math.sin(a) };
    if (portails) animerCercle(scene, origine.x, origine.y, 22, 2, 0x68f7ff);
    else doubleArsenal(scene, origine.x, origine.y);
    const direction = directionEnnemiProche(scene, origine);
    if (direction !== undefined) tirerSalve(scene, arme, direction, origine, portails ? 1 : .5);
  }
}
