function preparerArmes(scene) {
  // Garde l’épée du jeu en première position et affiche les trois raccourcis.
  creerSpritesTir(scene);
  const armes = [{ id: "epee" }, pistolet, mitraillette];
  const boutons = document.querySelectorAll("#armes-test button");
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
    boutons[i].onclick = () => {
      // Équipe la même arme que le raccourci correspondant pendant la pause.
      equiper(armes[i]);
    };
  }

  function equiper(arme) {
    // Une seule arme attaque à la fois, même si les lames fantômes sont débloquées.
    const avecEpee = arme.id === "epee";
    scene.joueur.arme = arme.id;
    scene.epee.setVisible(avecEpee);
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
      boutons[i].setAttribute("aria-pressed", armes[i] === arme);
    }
  }

  equiper(armes[0]);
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
  // Vise depuis le centre de l’écran même quand la caméra se déplace.
  const joueur = scene.joueur;
  const arme = joueur.arme === "pistolet" ? pistolet : mitraillette;
  const souris = scene.input.activePointer;
  const dx = souris.x - scene.scale.width / 2;
  const dy = souris.y - scene.scale.height / 2;
  const angle = Math.atan2(dy, dx);
  joueur.flipX = dx < 0;
  scene.armeTir.setPosition(joueur.x, joueur.y).setRotation(angle).setFlipY(joueur.flipX);

  avancerTirs(scene, delta);
  scene.attenteTir -= delta;
  if (scene.attenteTir > 0 || Math.hypot(dx, dy) <= 2) {
    return;
  }
  const balle = scene.add.image(joueur.x, joueur.y, arme.balle).setRotation(angle);
  balle.degats = arme.degats;
  lancerTir(scene, balle, angle, arme.rayon);
  scene.attenteTir = arme.delai;
}
