// Les petites vagues coûtent moins cher à parcourir directement.
const seuilGrille = 48;
const tailleCase = 40;
const seuilHorde = 2000;

function preparerCollisions(scene) {
  // Range les ennemis par case, en gardant le joueur et les gros boss toujours accessibles.
  // Les déplacements et les éliminations maintiennent la grille entre deux images.
  if (scene.grilleHorde && scene.grilleHorde.nombre() === scene.ennemis.length) return scene.grilleHorde;
  // Les derniers survivants légers ont encore besoin de leur dessin à l'approche du joueur.
  const horde = scene.ennemis.length >= seuilHorde || scene.ennemis.some(e => e.actifLeger);
  if (scene.grilleHorde) scene.grilleHorde = null;
  const joueurs = scene.membres || [scene.joueur];
  const personnages = scene.ennemis.concat(joueurs);
  if (!horde && scene.ennemis.length < seuilGrille) return personnages;

  const lignes = new Map();
  const voisinsMarche = [];
  const positions = new Map();
  const ordre = new Map();
  const toujours = [];
  let marge = espace;

  function placer(ennemi) {
    // Met à jour la case dès qu'un déplacement franchit une frontière.
    if (ennemi.estBoss || joueurs.includes(ennemi)) return;
    const x = Math.floor(ennemi.x / tailleCase);
    const y = Math.floor(ennemi.y / tailleCase);
    const ancienne = positions.get(ennemi);
    if (ancienne && ancienne.x === x && ancienne.y === y) return;
    if (ancienne) retirer(ennemi);
    // Deux indices numériques évitent de fabriquer une chaîne à chaque recherche.
    let ligne = lignes.get(y);
    if (!ligne) {
      ligne = new Map();
      lignes.set(y, ligne);
    }
    let cellule = ligne.get(x);
    if (!cellule) {
      cellule = { x, y, groupe: [] };
      ligne.set(x, cellule);
    }
    cellule.groupe.push(ennemi);
    positions.set(ennemi, cellule);
  }

  function retirer(ennemi) {
    // Libère les cases et les lignes vides après un déplacement ou une mort.
    const cellule = positions.get(ennemi);
    if (!cellule) return;
    positions.delete(ennemi);
    // Le dernier ennemi de la case prend la place libérée.
    const groupe = cellule.groupe;
    const dernier = groupe.pop();
    if (dernier !== ennemi) groupe[groupe.indexOf(ennemi)] = dernier;
    if (groupe.length) return;
    const ligne = lignes.get(cellule.y);
    ligne.delete(cellule.x);
    if (!ligne.size) lignes.delete(cellule.y);
  }

  function oublier(ennemi) {
    // Un ennemi vaincu ne doit plus être ciblé pendant la même image.
    retirer(ennemi);
    ordre.delete(ennemi);
    if (ennemi.estBoss && toujours.includes(ennemi)) toujours.splice(toujours.indexOf(ennemi), 1);
  }

  function nombre() {
    // Le joueur fait partie de la grille mais ne compte pas comme ennemi.
    return ordre.size - joueurs.length;
  }

  function voisins(carre, axe, pas, pousse) {
    // Couvre tout le trajet, même si un dash traverse plusieurs cases.
    const largeur = carre.displayWidth / 2 + marge;
    const hauteur = carre.displayHeight / 2 + marge;
    let gauche = carre.x - largeur;
    let droite = carre.x + largeur;
    let haut = carre.y - hauteur;
    let bas = carre.y + hauteur;
    // Les voisins situés derrière ne bloquent jamais : la recherche part du centre.
    if (axe === "x") {
      if (pas > 0) {
        gauche = carre.x;
        droite += pas;
      } else {
        gauche += pas;
        droite = carre.x;
      }
    } else if (pas > 0) {
      haut = carre.y;
      bas += pas;
    } else {
      haut += pas;
      bas = carre.y;
    }
    gauche = Math.floor(gauche / tailleCase);
    droite = Math.floor(droite / tailleCase);
    haut = Math.floor(haut / tailleCase);
    bas = Math.floor(bas / tailleCase);
    // Une poussée est récursive. Seule la marche peut partager le tableau.
    const proches = chercher(gauche, droite, haut, bas, pousse ? [] : voisinsMarche);
    if (pousse) proches.sort((a, b) => ordre.get(a) - ordre.get(b));
    return proches;
  }

  function autour(x, y, rayon, limitesTir) {
    // Retrouve les cibles locales dans le même ordre que la liste du jeu.
    const proches = chercher(Math.floor((x - rayon) / tailleCase), Math.floor((x + rayon) / tailleCase),
      Math.floor((y - rayon) / tailleCase), Math.floor((y + rayon) / tailleCase));
    for (const joueur of joueurs) {
      const index = proches.indexOf(joueur);
      if (index !== -1) proches.splice(index, 1);
    }
    // Les balles ne trient que les ennemis dont le dessin peut croiser leur trajet.
    if (limitesTir) {
      let nombre = 0;
      for (const cible of proches) {
        if (!loinDuTir(cible, limitesTir)) proches[nombre++] = cible;
      }
      proches.length = nombre;
    }
    if (proches.length > 1) proches.sort((a, b) => ordre.get(a) - ordre.get(b));
    return proches;
  }

  function chercher(gauche, droite, haut, bas, proches = []) {
    // Parcourt uniquement les cases traversées par une attaque ou un déplacement.
    proches.length = 0;
    for (const personnage of toujours) proches.push(personnage);
    for (let y = haut; y <= bas; y++) {
      const ligne = lignes.get(y);
      if (!ligne) continue;
      for (let x = gauche; x <= droite; x++) {
        const groupe = ligne.get(x)?.groupe;
        if (!groupe) continue;
        for (const ennemi of groupe) proches.push(ennemi);
      }
    }
    return proches;
  }

  for (const personnage of personnages) {
    ordre.set(personnage, ordre.size);
    if (personnage.estBoss || joueurs.includes(personnage)) {
      toujours.push(personnage);
    } else {
      marge = Math.max(marge, espace + Math.max(personnage.displayWidth, personnage.displayHeight) / 2);
      placer(personnage);
    }
  }
  const grille = { placer, voisins, autour, oublier, nombre, horde };
  scene.grilleHorde = grille;
  return grille;
}

function horsChamp(ennemi, camera) {
  // Laisse une marge pour les grands dessins et continue d'animer les sauts.
  if (!camera || ennemi.espece?.vol || ennemi.ruee > 0) return false;
  if (camera.scene?.vueInvite && dansVueInvite(camera.scene, ennemi)) return false;
  const vue = camera.worldView;
  return vue && (ennemi.x < vue.left - 128 || ennemi.x > vue.right + 128 ||
    ennemi.y < vue.top - 128 || ennemi.y > vue.bottom + 128);
}

function zoneDuTir(trajet, rayon) {
  // Calcule une seule fois les limites du trajet, quelle que soit la direction du tir.
  return {
    gauche: Math.min(trajet.x1, trajet.x2) - rayon,
    droite: Math.max(trajet.x1, trajet.x2) + rayon,
    haut: Math.min(trajet.y1, trajet.y2) - rayon,
    bas: Math.max(trajet.y1, trajet.y2) + rayon,
  };
}

function loinDuTir(ennemi, zone) {
  // La zone précise de Phaser tient dans ce carré, même pendant un saut.
  if (ennemi.estBoss || !ennemi.espece) return false;
  const marge = Math.max(ennemi.espece.taille / 2, 11 * ennemi.espece.echelle);
  const y = ennemi.y - (ennemi.hauteur || 0);
  return ennemi.x < zone.gauche - marge || ennemi.x > zone.droite + marge ||
    y < zone.haut - marge || y > zone.bas + marge;
}

function regrouperCristal(cristaux, x, y, image, points) {
  // Regroupe les dépôts proches de même couleur sans déplacer un cristal déjà attiré.
  if (cristaux.length < 80) return false;
  for (let i = cristaux.length - 1; i >= 0; i--) {
    const cristal = cristaux[i];
    const dx = cristal.x - x;
    const dy = cristal.y - y;
    if (dx * dx + dy * dy > 24 * 24) continue;
    if (!cristal.attire && cristal.image === image) {
      cristal.points += points;
      return true;
    }
  }
  return false;
}

function creerEnnemiLeger(x, y, taille) {
  // Garde une zone de collision sans ajouter de rectangle invisible à Phaser.
  // Dans les très grandes vagues, actifLeger autorise aussi à retirer le dessin hors champ.
  return {
    x, y, displayWidth: taille, displayHeight: taille, actifLeger: true, active: true,
    // Le navigateur lit plus vite des objets qui ont tous les mêmes champs, dans le même ordre.
    sprite: undefined, galerie: undefined, sousTerre: undefined, enCourse: undefined,
    ruee: undefined, frappe: undefined, tempsMelee: undefined, animationTir: undefined, ballesRestantes: undefined,
    delaiBalle: undefined, cibleX: undefined, cibleY: undefined, prochainTunnel: undefined, attenteMarche: undefined,
    bowling: null, reculRestant: undefined, reculX: undefined, reculY: undefined, projection: undefined, givreRestant: undefined, incendie: null, arretRestant: undefined,
    gelFin: undefined, coupLameRecu: undefined, prochainCoupFantome: undefined, coupsRecus: undefined,
    numeroTemps: undefined,
    setPosition(x, y) {
      // Le retour dans le temps peut aussi déplacer un ennemi hors champ.
      this.x = x;
      this.y = y;
    },
    getBounds() {
      // Une attaque lointaine conserve la même zone de contact que le dessin.
      let largeur = taille;
      let hauteur = taille;
      if (this.actifLeger) {
        largeur = Math.max(taille, 22 * this.espece.echelle);
        hauteur = Math.max(taille, 18 * this.espece.echelle);
      }
      return new Phaser.Geom.Rectangle(this.x - largeur / 2, this.y - hauteur / 2, largeur, hauteur);
    },
    destroy() {
      // Supprime le dessin et la galerie éventuelle du mineur.
      this.active = false;
      if (this.galerie) effacerGalerie(this);
      this.sprite?.destroy();
    },
  };
}

function actualiserHorde(scene, delta, personnages) {
  // Traite les monstres proches à chaque image et répartit les autres sur huit images.
  const proches = [];
  const joueur = scene.centreDuo || scene.joueur;
  const camera = scene.cameras.main;
  const largeur = camera.width / (2 * camera.zoom) + 180 + Math.abs(camera.followOffset?.x || 0);
  const hauteur = camera.height / (2 * camera.zoom) + 180;
  scene.groupeHorde = ((scene.groupeHorde || 0) + 1) % 8;
  for (const ennemi of scene.ennemis) {
    const cible = scene.vueInvite ? cibleDuo(scene, ennemi) : joueur;
    const dx = cible.x - ennemi.x;
    const dy = cible.y - ennemi.y;
    if (ennemi.estBoss || (Math.abs(joueur.x - ennemi.x) <= largeur && Math.abs(joueur.y - ennemi.y) <= hauteur) ||
        (scene.vueInvite && dansVueInvite(scene, ennemi, 180)) ||
        ennemi.viseeRestante || ennemi.ballesRestantes || ennemi.ruee || ennemi.galerie || ennemi.tempsMelee ||
        ennemi.reculRestant > 0 || ennemi.givreRestant > 0 || ennemi.incendie || ennemi.arretRestant > 0) {
      if (ennemi.actifLeger && !ennemi.sprite) {
        const type = ennemi.espece;
        ennemi.sprite = scene.add.sprite(ennemi.x, ennemi.y, type.image, 0).setScale(type.echelle);
      }
      ennemi.attenteMarche = 0;
      proches.push(ennemi);
      continue;
    }
    if (ennemi.actifLeger && ennemi.sprite && (Math.abs(dx) > largeur + 160 || Math.abs(dy) > hauteur + 160)) {
      ennemi.sprite.destroy();
      ennemi.sprite = null;
    }
    if (scene.tempsFige || ennemi.gelFin > scene.tempsSurvie) continue;
    ennemi.attenteMarche = (ennemi.attenteMarche || 0) + delta;
    if (ennemi.decalage % 8 !== scene.groupeHorde) continue;
    const vitesse = scene.chronosActif ? ennemi.vitesse / 2 : ennemi.vitesse;
    const distance = Math.hypot(dx, dy);
    const pas = Math.min(distance, vitesse * ennemi.attenteMarche / 1000);
    ennemi.attenteMarche = 0;
    deplacerSurAxe(ennemi, "x", "y", dx * pas / distance, personnages, false);
    deplacerSurAxe(ennemi, "y", "x", dy * pas / distance, personnages, false);
  }
  return proches;
}
