function preparerArmes(scene) {
  // Repart avec l’épée seule à chaque nouvelle partie.
  // L’inventaire affiche les deux poings. Chaque main en jeu utilise le gant droit de la même image.
  const poings = scene.textures.get("poings");
  if (!poings.has("gant")) poings.add("gant", 0, 31, 0, 20, 19);
  scene.armesPossedees = [];
  scene.armesActives = [];
  scene.salvesMinigun = 0;
  scene.salvesSaturation = 0;
  scene.inventaireArmes = scene.add.container(0, 0).setScrollFactor(0).setDepth(10);

  scene.obtenirArme = (arme) => {
    // Ajoute une seule fois l’icône et le délai indépendant de chaque objet.
    if (scene.armesPossedees.includes(arme)) return;
    // Décale les anciennes icônes d’une demi-case pour garder la barre centrée.
    for (const element of scene.inventaireArmes.list) {
      element.x -= 16;
    }
    const x = scene.armesPossedees.length * 16;
    const couleur = parseInt(raretes[arme.rang].couleur.slice(1), 16);
    const fond = scene.add.rectangle(x, 0, 29, 26, 0x211d51).setStrokeStyle(2, couleur);
    const icone = scene.add.image(x, 0, arme.id);
    icone.setScale(24 / icone.width);
    scene.inventaireArmes.add([fond, icone]);
    scene.armesPossedees.push(arme);
    document.querySelector("#actives").style.setProperty("--demi-armes", 16 * scene.armesPossedees.length + "px");

    // L’épée de départ conserve son animation et ses compétences dans epee.js.
    if (arme !== epeeMetal) {
      const image = scene.add.image(0, 0, arme.id).setDepth(2).setVisible(false);
      image.setOrigin(arme.balle ? 0.13 : 6.5 / image.width, 0.5);
      const objet = { arme, image, attente: 0 };
      if (arme.id === "poings") {
        image.setFrame("gant").setOrigin(.5, .5);
        objet.garde = scene.add.image(0, 0, arme.id, "gant").setDepth(2).setVisible(false);
      }
      scene.armesActives.push(objet);
    }
  };
  scene.obtenirArme(epeeMetal);
}

function animerArmes(scene, delta) {
  // Les objets supplémentaires visent ensemble, mais chacun garde sa cadence.
  if (scene.armesActives.length === 0) return;
  if (scene.rage) delta *= 2;
  const angle = directionEnnemiProche(scene, scene.joueur);
  for (const objet of scene.armesActives) {
    objet.attente -= delta;
    if (objet.direction !== undefined) objet.age += delta;
    const arme = objet.arme;
    let delai = arme.delai;
    if (arme === pistolet || arme === mitraillette) {
      delai /= 1 + 0.2 * (scene.competences.Agilité || 0);
    }
    if (angle === undefined) {
      objet.attente = Math.max(0, objet.attente);
    }
    // Une image lente peut couvrir plusieurs tirs. Ajouter le délai conserve le retard restant.
    while (objet.attente <= 0 && angle !== undefined) {
      objet.attente += delai;
      objet.direction = angle;
      objet.sens = -(objet.sens || -1);
      objet.age = delai - objet.attente;
      if (arme.balle) {
        tirerSalve(scene, arme, angle);
      }
    }
    if (objet.direction === undefined) continue;
    // Le geste finit même quand le dernier ennemi vient de disparaître.
    if (arme.balle) {
      animerRecul(scene, objet, angle);
    } else {
      if (objet.age >= 120 && objet.age - delta < 120) {
        toucherEnnemis(scene, objet.direction - 0.9, objet.direction + 0.9, false, arme);
      }
      animerFrappe(scene, objet);
    }
  }
}

function tirerSalve(scene, arme, angle, origine = scene.joueur, puissance = 1) {
  // Applique les capacités de l’arme équipée à cette salve uniquement.
  if (arme === rpg) {
    const tir = scene.add.image(origine.x, origine.y, arme.balle);
    // La gueule suit le point de contact et reste à l’endroit quand on vise à gauche.
    tir.setOrigin(.91, .5).setRotation(angle).setFlipY(Math.cos(angle) < 0);
    tir.setDepth(1.5);
    tir.roquette = true;
    tir.puissance = puissance;
    lancerTir(scene, tir, angle, arme.rayon);
    return;
  }
  // Chaque ombre compte ses propres salves sans avancer le compteur du joueur.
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
    const balle = scene.add.image(origine.x, origine.y, arme.balle).setRotation(direction);
    balle.degats = degats * puissance;
    let rayon = arme.rayon;
    if (pistoletActif) {
      balle.jugement = bonus.Jugement;
      balle.lointain = bonus["Tir lointain"];
      balle.departX = origine.x;
      balle.departY = origine.y;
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
  scene.sonCombat?.(pistoletActif ? "balle" : "rafale");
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
