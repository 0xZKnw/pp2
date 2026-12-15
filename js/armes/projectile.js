function preparerArmes(scene) {
  // Garde l’épée du jeu en première position et affiche les trois raccourcis.
  creerSpritesTir(scene);
  const armes = [{ id: "epee" }, pistolet, mitraillette];
  const cases = [];
  scene.armeTir = scene.add.image(0, 0, "pistolet").setDepth(2).setVisible(false);
  scene.armeTir.setOrigin(0.1, 0.5).setScale(1.5);
  scene.inventaireArmes = scene.add.container(0, 0).setScrollFactor(0).setDepth(10);
  for (let i = 0; i < armes.length; i++) {
    const x = (i - 1) * 62;
    const fond = scene.add.rectangle(x, 0, 56, 32, 0x211d51);
    const numero = scene.add.text(x - 25, -10, String(i + 1), { fontSize: "16px" });
    const icone = scene.add.image(x + 6, 0, armes[i].id);
    icone.setScale(Math.min(1, 34 / icone.width));
    scene.inventaireArmes.add([fond, numero, icone]);
    cases.push(fond);
  }

  function equiper(arme) {
    // Une seule arme attaque à la fois, même si les lames fantômes sont débloquées.
    const avecEpee = arme.id === "epee";
    scene.joueur.arme = arme.id;
    scene.epee.setVisible(avecEpee);
    if (scene.lameJumelle) scene.lameJumelle.setVisible(avecEpee);
    scene.trace.setVisible(avecEpee);
    for (const lame of scene.fantomes) {
      lame.setVisible(avecEpee);
    }
    scene.armeTir.setVisible(!avecEpee);
    if (!avecEpee) {
      scene.armeTir.setTexture(arme.id);
    }
    for (let i = 0; i < armes.length; i++) {
      cases[i].setStrokeStyle(2, armes[i] === arme ? 0xffda71 : 0x9687db);
    }
  }

  equiper(armes[0]);
  scene.salvesMinigun = 0;
  scene.salvesSaturation = 0;
  scene.attenteTir = 0;
  scene.input.keyboard.on("keydown", (touche) => {
    // Les touches physiques fonctionnent aussi en AZERTY sans appuyer sur Maj.
    if (touche.repeat || scene.estMort || !scene.scene.isActive()) {
      return;
    }
    for (let i = 0; i < armes.length; i++) {
      const numero = i + 1;
      if (touche.code === "Digit" + numero || touche.code === "Numpad" + numero) {
        equiper(armes[i]);
      }
    }
  });
}

function animerTir(scene, delta) {
  // Suit la cible la plus proche entre les tirs et attend si la zone est vide.
  avancerTirs(scene, delta);
  scene.attenteTir -= delta;
  const joueur = scene.joueur;
  const arme = joueur.arme === "pistolet" ? pistolet : mitraillette;
  const angle = directionEnnemiProche(scene, joueur);
  scene.armeTir.setPosition(joueur.x, joueur.y);
  if (angle === undefined) {
    scene.attenteTir = Math.max(0, scene.attenteTir);
    return;
  }
  joueur.flipX = Math.cos(angle) < 0;
  scene.armeTir.setRotation(angle).setFlipY(joueur.flipX);
  const delai = arme.delai / (1 + 0.2 * (scene.competences.Agilité || 0));
  // Une cadence élevée peut produire plusieurs salves entre deux images.
  while (scene.attenteTir <= 0) {
    tirerSalve(scene, arme, angle);
    scene.attenteTir += delai;
  }
}

function tirerSalve(scene, arme, angle) {
  // Applique les capacités de l’arme équipée à cette salve uniquement.
  const joueur = scene.joueur;
  const bonus = scene.competences;
  const pistoletActif = arme === pistolet;
  let degats = arme.degats + 3 * (bonus.Puissance || 0);
  if (!pistoletActif && bonus.Frénésie) {
    scene.salvesMinigun++;
    if (scene.salvesMinigun === 5) {
      degats *= 3;
      scene.salvesMinigun = 0;
    }
  }

  function tirer(direction) {
    // Mémorise les effets sur la balle pour conserver ses propriétés après un changement d’arme.
    const balle = scene.add.image(joueur.x, joueur.y, arme.balle).setRotation(direction);
    balle.degats = degats;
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
    scene.salvesSaturation++;
    if (scene.salvesSaturation === 10) {
      scene.salvesSaturation = 0;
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
