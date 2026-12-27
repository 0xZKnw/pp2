const dureeRayon = 450; // En millisecondes, avant que le joueur ne tombe.
const dureeChute = 320; // En millisecondes, du haut de l’écran jusqu’au sol.
const dureeDissipation = 480; // En millisecondes, après l’atterrissage.
const dureeGenou = 380; // En millisecondes, genou à terre avant de se relever.

function lancerChuteTemporelle(scene) {
  // Fait tomber le joueur dans un rayon temporel au début de chaque partie.
  // La scène est réutilisée d’une partie à l’autre : une chute interrompue ne doit pas bloquer la suivante.
  scene.chuteTemporelle = false;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  scene.chuteTemporelle = true;
  const joueur = scene.joueur;
  const sol = joueur.y + 46;
  const camera = scene.cameras.main;
  // Les pieds partent juste au-dessus du bord de l’écran pour que la chute soit visible en entier.
  const haut = joueur.y - camera.height / (2 * camera.zoom) - 10;
  scene.corpsJoueur.setVisible(false);
  scene.epee.setVisible(false);
  scene.secondeHache?.setVisible(false);
  scene.bras.setVisible(false);
  scene.secondBras.setVisible(false);
  jouerSon(sonChute);

  // Le rayon dépasse le cadre même si le zoom ou le centrage change pendant la chute.
  const hauteurRayon = () => Math.max(camera.height / camera.zoom, sol - (camera.worldView?.top ?? haut)) + 64;
  const hauteur = hauteurRayon();
  const aura = scene.add.rectangle(joueur.x, sol, 160, hauteur, 0x4bf9e6, 0.12).setOrigin(0.5, 1).setDepth(4);
  const halo = scene.add.rectangle(joueur.x, sol, 84, hauteur, 0x93faff, 0.3).setOrigin(0.5, 1).setDepth(4);
  const coeur = scene.add.rectangle(joueur.x, sol, 22, hauteur, 0xfffce7, 0.75).setOrigin(0.5, 1).setDepth(4);
  const bandesRayon = [aura, halo, coeur];
  for (const bande of bandesRayon) bande.scaleX = 0;
  scene.tweens.add({ targets: bandesRayon, scaleX: 1, duration: dureeRayon, ease: "Quad.easeOut" });

  const cadran = scene.add.graphics().setDepth(-1);
  const dureeTotale = dureeRayon + dureeChute + dureeDissipation;
  scene.tweens.addCounter({
    from: 0, to: dureeTotale, duration: dureeTotale,
    onUpdate: animation => {
      // Ouvre le cadran pendant le rayon, puis le referme après l’atterrissage.
      const taille = hauteurRayon() / hauteur;
      for (const bande of bandesRayon) bande.scaleY = taille;
      const temps = animation.getValue();
      const ouverture = Math.min(1, temps / dureeRayon);
      const fermeture = Math.max(0, (temps - dureeRayon - dureeChute) / dureeDissipation);
      dessinerCadranArrivee(cadran, joueur.x, sol, 100 * ouverture * (1 - fermeture), temps / 1000);
    },
    onComplete: () => cadran.destroy(),
  });

  // L’origine en bas place les pieds sur le sol, même quand l’image s’écrase à l’impact.
  const silhouette = scene.add.image(joueur.x, haut, "joueur-attente", 0).setScale(2).setDepth(5);
  silhouette.setOrigin(0.5, 1).setFlipX(joueur.flipX);
  scene.tweens.add({
    targets: silhouette,
    y: joueur.y + 48,
    delay: dureeRayon,
    duration: dureeChute,
    ease: "Cubic.easeIn",
    onComplete: () => {
      // Le joueur atterrit un genou à terre. Le sol et le rayon réagissent au choc.
      frapperSol(scene, silhouette, joueur.x, sol);
      scene.tweens.add({ targets: bandesRayon, alpha: 0, scaleX: 0.2, duration: dureeDissipation,
        onComplete: () => {
          // Le rayon a disparu, ses trois rectangles ne servent plus.
          for (const bande of bandesRayon) bande.destroy();
        } });
      releverJoueur(scene, silhouette);
    },
  });
}

function frapperSol(scene, silhouette, x, sol) {
  // Donne du poids à l’atterrissage : écrasement, choc de caméra, sol fissuré et débris.
  silhouette.setTexture("joueur-genou").setScale(2.4, 1.6);
  scene.tweens.add({ targets: silhouette, scaleX: 2, scaleY: 2, duration: 200, ease: "Back.easeOut" });
  jouerSon(sonImpactSol);
  scene.sonCombat("explosion");

  const camera = scene.cameras.main;
  const zoom = camera.zoom;
  camera.shake(280, 0.012);
  camera.setZoom(zoom * 1.08);
  camera.zoomTo(zoom, 300, "Quad.easeOut");

  // Les fissures de la Foreuse dessinent sur l’objet « dessin » qu’on leur confie.
  const fissures = scene.add.graphics().setDepth(-1.5);
  dessinerFissures({ dessin: fissures }, x, sol, 1, 80);
  scene.tweens.add({ targets: fissures, alpha: 0, delay: 700, duration: 700, onComplete: () => fissures.destroy() });

  const eclat = scene.add.ellipse(x, sol, 110, 34, 0xfffce7, 0.9).setDepth(-1);
  scene.tweens.add({ targets: eclat, scale: 2.4, alpha: 0, duration: 260, ease: "Quad.easeOut",
    onComplete: () => eclat.destroy() });
  // La première onde est la plus large et la plus épaisse. La seconde, cyan, rappelle le rayon temporel.
  const couleursOndes = [0xffdaa4, 0x4bf9e6];
  for (let i = 0; i < 2; i++) {
    const onde = scene.add.ellipse(x, sol, 60, 20).setStrokeStyle(6 - 2 * i, couleursOndes[i]).setDepth(-1);
    scene.tweens.add({ targets: onde, scale: 6 - 1.5 * i, alpha: 0, delay: i * 90, duration: dureeDissipation + 120,
      ease: "Quad.easeOut", onComplete: () => onde.destroy() });
  }
  poussiereImpact(scene, x, sol);
  projeterDebris(scene, x, sol);
}

function projeterDebris(scene, x, sol) {
  // Lance des éclats de sol en arc de cercle autour du point d’impact.
  const couleurs = [0x6b5440, 0x8c7a62, 0x4a3b2e];
  for (let i = 0; i < 10; i++) {
    const taille = 5 + 2 * (i % 2);
    const caillou = scene.add.rectangle(x, sol, taille, taille, couleurs[i % 3]).setDepth(4);
    const angle = i * Math.PI / 5 + Math.random() * 0.4;
    const distance = 60 + Math.random() * 50;
    const hauteur = 40 + Math.random() * 35;
    scene.tweens.addCounter({
      from: 0, to: 1, duration: 450 + Math.random() * 150,
      onUpdate: animation => {
        // Avance en ligne droite au sol tout en montant puis en retombant, comme lancé en l’air.
        const t = animation.getValue();
        caillou.x = x + Math.cos(angle) * distance * t;
        caillou.y = sol + Math.sin(angle) * distance * 0.4 * t - hauteur * 4 * t * (1 - t);
        caillou.alpha = Math.min(1, 3 * (1 - t));
      },
      onComplete: () => caillou.destroy(),
    });
  }
}

function releverJoueur(scene, silhouette) {
  // Après une courte pause à genou, le joueur se redresse d’un petit bond puis reprend la main.
  scene.tweens.add({
    targets: silhouette,
    y: silhouette.y - 6,
    delay: dureeGenou,
    duration: 90,
    yoyo: true,
    ease: "Quad.easeOut",
    onStart: () => silhouette.setTexture("joueur-attente", 0),
    onComplete: () => {
      // La silhouette laisse sa place au vrai corps, avec ses bras et son épée.
      silhouette.destroy();
      scene.chuteTemporelle = false;
      scene.corpsJoueur.setVisible(true);
      scene.epee.setVisible(true);
      scene.secondeHache?.setVisible(true);
      scene.bras.setVisible(true);
      scene.secondBras.setVisible(true);
    },
  });
}

function dessinerCadranArrivee(crayon, x, y, rayon, secondes) {
  // Dessine au sol un cadran doré écrasé en perspective, dont les graduations tournent.
  crayon.clear();
  if (rayon < 1) return;
  crayon.fillStyle(0x100d36, 0.35);
  crayon.fillEllipse(x, y, rayon * 2, rayon * 0.7);
  crayon.lineStyle(4, 0x4bf9e6, 1);
  crayon.strokeEllipse(x, y, rayon * 2, rayon * 0.7);
  crayon.lineStyle(2, 0xffe4a3, 1);
  crayon.strokeEllipse(x, y, rayon * 1.68, rayon * 0.59);
  for (let heure = 0; heure < 12; heure++) {
    const angle = heure * Math.PI / 6 - secondes * 6;
    const taille = heure % 3 === 0 ? 6 : 4;
    crayon.fillStyle(heure % 3 === 0 ? 0xffda71 : 0xb5fff8, 1);
    crayon.fillRect(Math.round(x + Math.cos(angle) * rayon * 0.92 - taille / 2), Math.round(y + Math.sin(angle) * rayon * 0.32 - 2), taille, 4);
  }
}
