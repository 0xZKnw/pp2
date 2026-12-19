function dessinerBarreVie(barre, pv, pvMax) {
  // Dessine la barre de vie du joueur en bas à gauche de l’écran.
  barre.clear();
  const largeur = 160;
  const hauteur = 16;
  const ratio = Math.max(0, pv / pvMax);

  barre.fillStyle(0x181818);
  barre.fillRect(0, 0, largeur, hauteur);
  barre.fillStyle(0xe04f4f);
  barre.fillRect(2, 2, (largeur - 4) * ratio, hauteur - 4);
  barre.lineStyle(2, 0xbcbcbc);
  barre.strokeRect(0, 0, largeur, hauteur);
}

function declencherMort(scene) {
  // Arrête le combat et le chronomètre, mais laisse Phaser animer la chute.
  if (scene.estMort) return;
  scene.estMort = true;
  sonParadoxe.pause();
  const joueur = scene.joueur;
  joueur.anims.stop();
  // Le zoom sur la chute ne doit pas figer une frappe ou un tir devant le personnage.
  scene.trace.clear();
  scene.etincelles.clear();
  for (const objet of scene.armesActives) {
    objet.image.setVisible(false);
  }
  for (const image of [...scene.fantomes, ...scene.tirsAllies, ...scene.entailles]) image.setVisible(false);

  function terminer() {
    // Rétablit les commandes pour la prochaine partie et ouvre le bilan.
    scene.scene.pause();
    partie.inert = false;
    afficherFinPartie(scene);
  }

  if (scene.coop || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    jouerSon(sonImpactSol);
    terminer();
    return;
  }

  partie.inert = true;
  jouerSon(sonChute);
  const camera = scene.cameras.main;
  camera.setFollowOffset(0, 0);
  camera.stopFollow();
  camera.centerOn(joueur.x, joueur.y);
  camera.zoomTo(Math.min(3.5, camera.width / 165, camera.height / 180), 650, "Sine.easeInOut");
  for (const objet of scene.children.list) {
    // Garde le terrain, mais retire les indicateurs fixes pendant le zoom.
    if (objet.scrollFactorX === 0 && objet !== scene.prairie) objet.setVisible(false);
    if (objet.anims) objet.anims.pause();
  }
  scene.epee.setVisible(false);
  scene.bras.setVisible(false);
  scene.secondBras.setVisible(false);
  scene.corpsJoueur.setVisible(false);
  if (scene.lameJumelle) scene.lameJumelle.setVisible(false);
  scene.secondeHache?.setVisible(false);
  const voile = scene.add.rectangle(joueur.x, joueur.y, camera.width * 2, camera.height * 2, 0x100b32)
    .setDepth(20).setAlpha(0);
  scene.tweens.add({ targets: voile, alpha: .76, duration: 750 });
  const sens = joueur.flipX ? -1 : 1;
  const ombre = scene.add.ellipse(joueur.x, joueur.y + 46, 54, 12, 0x090621, .65).setDepth(21);
  scene.tweens.add({ targets: ombre, delay: 650, duration: 380, scaleX: 2, x: joueur.x + sens * 14 });

  // Deux découpes de la même image pivotent à la ceinture, à la ligne 32 sur 48.
  joueur.setVisible(false);
  const corps = scene.add.container(joueur.x, joueur.y + 16).setDepth(22);
  corps.setScale(sens, 1);
  const jambes = scene.add.image(0, -16, "joueur-attente").setScale(2).setCrop(0, 32, 32, 16);
  const buste = scene.add.image(0, 0, "joueur-attente").setScale(2).setCrop(1, 0, 31, 34);
  buste.setOrigin(.5, 32 / 48);
  corps.add([jambes, buste]);
  // Le buste se penche avant que les jambes ne cèdent.
  scene.tweens.chain({
    targets: buste,
    tweens: [
      { angle: -12, duration: 180, ease: "Quad.easeOut" },
      { angle: 26, duration: 470, ease: "Sine.easeInOut" },
      { angle: 0, duration: 380, ease: "Quad.easeIn" },
    ],
  });
  scene.tweens.chain({
    targets: corps,
    tweens: [
      { delay: 650, angle: 90, y: joueur.y + 25, duration: 380, ease: "Quad.easeIn",
        onComplete: () => {
          // Synchronise le choc avec la poussière, même si le jeu ralentit.
          jouerSon(sonImpactSol);
          poussiereImpact(scene, joueur.x + sens * 14, joueur.y + 45);
        } },
      { angle: 85, y: joueur.y + 21, duration: 85, ease: "Quad.easeOut" },
      { angle: 90, y: joueur.y + 25, duration: 110, ease: "Quad.easeIn" },
      { alpha: .55, duration: 650 },
    ],
    onComplete: terminer,
  });
}

function poussiereImpact(scene, x, y) {
  // Soulève quelques pixels de poussière des deux côtés du corps à l'impact.
  for (const sens of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const grain = scene.add.rectangle(x + sens * (30 + i * 3), y, 3, 3, 0xffdaa4).setDepth(23);
      scene.tweens.add({
        targets: grain, x: grain.x + sens * (8 + i * 3), y: y - 5 - (i * 7) % 17,
        alpha: 0, duration: 380, ease: "Quad.easeOut",
      });
    }
  }
}
