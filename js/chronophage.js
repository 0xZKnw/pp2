function demarrerChronophage(scene) {
  // Vide l’arène sans XP et place le gardien à côté du joueur.
  retirerEnnemisSansXp(scene);
  scene.prochainSpawnEnnemi = Infinity;
  const x = scene.joueur.x + Math.min(245, Math.max(150, scene.scale.width / 4));
  const boss = scene.add.rectangle(x, scene.joueur.y, 174, 178).setVisible(false);
  scene.boss = boss;
  boss.estBoss = true;
  boss.chronophage = true;
  boss.solide = true;
  boss.pvMax = 3600 + 1800 * (scene.vague.numero / 10 - 1);
  boss.pv = boss.pvMax;
  boss.pvAffiche = boss.pv;
  boss.prochainSonImpact = 0;
  boss.prochaineSecousse = 0;
  boss.phase = 1;
  boss.age = 0;
  boss.cycle = 0;
  boss.etat = "arrivee";
  boss.ombre = scene.add.graphics().setDepth(0.5);
  boss.sprite = scene.add.image(x, boss.y, "chronophage", 0).setDepth(1.5).setScale(0);
  boss.dessin = scene.add.graphics().setDepth(2);
  creerHudBoss(scene, boss);
  boss.hud.setVisible(true);
  noteBoss(scene, 90, 1, 0.18, 0, "triangle", 440);
}

function preparerChronophage(boss, joueur) {
  // Fixe la cible au début de l’annonce pour que le joueur puisse sortir du danger.
  const cycle = ["aiguilles", "cadran", "anneau", "cadran"];
  const type = cycle[boss.cycle % cycle.length];
  boss.cycle++;
  boss.etat = "attaque";
  boss.attaque = {
    type, x: joueur.x, y: joueur.y,
    angle: Math.atan2(joueur.y - boss.y, joueur.x - boss.x),
    duree: 1050 - 140 * boss.phase,
    temps: 0,
    rayon: Math.hypot(joueur.x - boss.x, joueur.y - boss.y),
  };
}

function zonesChronophage(boss, joueur, impact) {
  // Dessine les mêmes zones que celles utilisées pour vérifier l’impact.
  const dessin = boss.dessin;
  const a = boss.attaque;
  const progression = Math.min(1, a.temps / a.duree);
  const couleur = impact ? 0xfff6bb : 0xff375e;
  let touche = false;
  if (a.type === "cadran") {
    // Une explosion centrale et des satellites séparés par des passages libres.
    const nombre = boss.phase * 2 + 2;
    for (let i = 0; i <= nombre; i++) {
      const angle = a.angle + i * 2 * Math.PI / nombre;
      const distance = i === 0 ? 0 : 177;
      const x = a.x + distance * Math.cos(angle);
      const y = a.y + distance * Math.sin(angle);
      const rayon = i === 0 ? 77 : 50;
      dessinerCercleDanger(dessin, x, y, rayon, progression, impact);
      if (joueurDansCercle(joueur, x, y, rayon)) touche = true;
    }
  } else if (a.type === "anneau") {
    // La bande dangereuse reste à la distance où le joueur était au départ.
    dessin.lineStyle(104, couleur, impact ? 0.85 : 0.24);
    dessin.strokeCircle(boss.x, boss.y, a.rayon);
    dessin.lineStyle(3, couleur, 1);
    dessin.strokeCircle(boss.x, boss.y, a.rayon + 52);
    dessin.strokeCircle(boss.x, boss.y, a.rayon - 52);
    dessin.strokeCircle(boss.x, boss.y, a.rayon + 52 - 104 * progression);
    touche = Math.abs(Math.hypot(joueur.x - boss.x, joueur.y - boss.y) - a.rayon) <= 52;
  } else {
    // Chaque aiguille traverse le cadran et vise les deux côtés du boss.
    const nombre = boss.phase + 2;
    const longueur = Math.max(1100, a.rayon + 400);
    for (let i = 0; i < nombre; i++) {
      const angle = a.angle + i * Math.PI / nombre;
      const x = Math.cos(angle);
      const y = Math.sin(angle);
      const dx = joueur.x - boss.x;
      const dy = joueur.y - boss.y;
      dessin.lineStyle(48, couleur, impact ? 0.85 : 0.22);
      dessin.lineBetween(boss.x - x * longueur, boss.y - y * longueur, boss.x + x * longueur, boss.y + y * longueur);
      dessin.lineStyle(2 + 7 * progression, couleur, 1);
      dessin.lineBetween(boss.x - x * longueur, boss.y - y * longueur, boss.x + x * longueur, boss.y + y * longueur);
      if (Math.abs(dx * y - dy * x) <= 24 && Math.abs(dx * x + dy * y) <= longueur) touche = true;
    }
  }
  return touche;
}

function avancerChronophage(scene, boss, delta, temps) {
  // Anime l’arrivée puis alterne poursuite et attaques de plus en plus rapides.
  boss.age += delta;
  const joueur = scene.joueur;
  const phase = boss.pv <= boss.pvMax / 3 ? 3 : boss.pv <= 2 * boss.pvMax / 3 ? 2 : 1;
  if (phase !== boss.phase) {
    boss.phase = phase;
    boss.hudNom.setText("CHRONOPHAGE " + (phase === 2 ? "II" : "III"));
    noteBoss(scene, 540, 0.6, 0.2, 0, "sawtooth", 80);
  }
  boss.sprite.setFrame((phase - 1) * 8 + Math.floor(boss.age / 100) % 8);
  boss.frappeTemps = Math.max(0, (boss.frappeTemps || 0) - delta);
  if (!boss.frappeTemps) boss.sprite.clearTint();
  boss.pvAffiche = Math.max(boss.pv, boss.pvAffiche - delta * 0.7);
  dessinerBarreBoss(boss);
  dessinerOmbreBoss(boss, 0.3, 245, 60);
  if (boss.etat === "arrivee") {
    const progression = Math.min(1, boss.age / 1000);
    boss.sprite.setScale(2 * progression);
    boss.hud.setAlpha(progression);
    if (progression === 1) {
      scene.ennemis.push(boss);
      boss.etat = "repos";
      boss.repos = 500;
    }
    return false;
  }
  if (boss.etat === "repos") {
    const dx = joueur.x - boss.x;
    const dy = joueur.y - boss.y;
    const distance = Math.hypot(dx, dy);
    if (distance > 155) {
      const pas = Math.min(distance - 155, delta * (0.18 + 0.06 * phase));
      deplacerCarre(boss, dx * pas / distance, dy * pas / distance, [joueur]);
    }
    boss.repos -= delta;
    if (boss.repos <= 0) {
      preparerChronophage(boss, joueur);
      noteBoss(scene, 440, 0.14, 0.1);
    }
  }
  boss.sprite.setPosition(boss.x, boss.y + 5 * Math.sin(boss.age / 190));
  if (boss.etat !== "attaque") return false;
  const a = boss.attaque;
  const avant = a.temps;
  a.temps += delta;
  const touche = zonesChronophage(boss, joueur, a.temps >= a.duree);
  if (a.temps >= a.duree + 155) {
    boss.etat = "repos";
    boss.repos = 675 - 150 * phase;
  }
  // Un seul impact, même si plusieurs aiguilles se croisent sur le joueur.
  if (avant >= a.duree || a.temps < a.duree) return false;
  noteBoss(scene, 180, 0.2, 0.16, 0, "triangle", 40);
  if (!touche || temps < joueur.prochainDegat) return false;
  infligerDegatsJoueur(joueur, degatsBoss(scene, 18 + 4 * phase), boss.x, boss.y, temps, scene);
  return true;
}
