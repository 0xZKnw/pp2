const seuilCourse = 0.3; // Le personnage court à partir de 30 % de vitesse en plus.

function creerIndicateurDash(barre) {
  // Ajoute le losange du dash sous ceux des compétences actives.
  const losange = document.createElement("span");
  losange.className = "dash";
  losange.title = "Dash";
  losange.innerHTML = "<i></i><kbd>Shift</kbd><b></b>";
  placerIcone(losange.firstElementChild, 7);
  barre.append(losange);
  return losange;
}

function effetsDash(scene) {
  // Réserve la prochaine frappe d’épée et protège le début du dash.
  const joueur = scene.joueur;
  if (scene.competences.Dégainage && scene.lameEquipee?.famille === "epee") joueur.degainage = true;
  if (scene.competences.Esquive) {
    const duree = scene.dashRestant / (1 + 0.15 * (scene.competences.Ruée || 0));
    const debut = scene.prochainDash - scene.rechargeDash;
    joueur.prochainDegat = Math.max(joueur.prochainDegat || 0, debut + Math.min(duree, valeurPassive(scene, "Esquive")));
  }
}

function lireDirection(touches) {
  // Deux touches pour le même sens comptent une seule fois. Droite et gauche s’annulent.
  let x = 0;
  let y = 0;
  if (touches.D.isDown || touches.RIGHT.isDown) x++;
  if (touches.Q.isDown || touches.LEFT.isDown) x--;
  if (touches.S.isDown || touches.DOWN.isDown) y++;
  if (touches.Z.isDown || touches.UP.isDown) y--;
  return { x, y };
}

function actualiserDash(scene, temps, x, y, bossBloque, demandeDistante) {
  // L’arrivée et le cri du boss interrompent même un dash commencé à l’image précédente.
  if (bossBloque) scene.dashRestant = 0;
  const demandeDash = !bossBloque && (demandeDistante ?? Phaser.Input.Keyboard.JustDown(scene.touches.SHIFT));
  const enMouvement = x !== 0 || y !== 0;
  if (demandeDash && enMouvement && temps >= scene.prochainDash) {
    // La distance est en pixels et la recharge en millisecondes. Ruée modifie seulement la vitesse.
    scene.dashX = x;
    scene.dashY = y;
    scene.dashRestant = 120 + 40 * (scene.competences["Dash prolongé"] || 0);
    scene.rechargeDash = 4000 / (1 + 0.10 * (scene.competences["Recharge rapide"] || 0));
    scene.prochainDash = temps + scene.rechargeDash;
    effetsDash(scene);
    jouerSon(sonDash);
  }
  // Retenu avant le déplacement, qui peut terminer le dash dès cette image.
  scene.joueur.enDash = scene.dashRestant > 0 && !scene.rembobinage;

  // J2 n’a pas de losange sur l’écran de l’hôte : sa recharge part vers son propre écran.
  scene.resteDash = (scene.prochainDash - temps) / scene.rechargeDash;
  if (scene.indicateurDash) dessinerRecharge(scene.indicateurDash, scene.resteDash);
}

function avancerJoueur(scene, x, y, delta, personnages) {
  // Calcule la distance de marche ou de dash et pousse les ennemis devant le joueur.
  const joueur = scene.joueur;
  const sprint = scene.competences.Sprint || 0;
  const elan = joueur.finElan > scene.tempsSurvie ? 0.1 * (scene.competences.Élan || 0) : 0;
  const vitesse = 240 * (1 + 0.1 * sprint + elan);
  joueur.court = vitesse >= 240 * (1 + seuilCourse);
  let distance = (vitesse * delta) / 1000;
  if (scene.dashRestant > 0) {
    // La vitesse de base du dash est de 1 pixel par milliseconde.
    x = scene.dashX;
    y = scene.dashY;
    const vitesseDash = 1 + 0.15 * (scene.competences.Ruée || 0);
    distance = Math.min(delta * vitesseDash, scene.dashRestant);
    scene.dashRestant -= distance;
    if (!scene.dashRestant && scene.competences.Élan) joueur.finElan = scene.tempsSurvie + 2000;
  }
  joueur.marcheX = x;
  joueur.marcheY = y;

  // La division évite de gagner de la vitesse en diagonale.
  const pas = distance / Math.hypot(x, y);
  deplacerCarre(joueur, x * pas, y * pas, personnages, true);
}
