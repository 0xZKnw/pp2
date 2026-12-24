function preparerExperience(scene) {
  // Remet la progression à zéro au début de chaque partie.
  scene.niveau = 1;
  scene.xp = 0;
  scene.seuil = 30;
  scene.cristaux = [];
  scene.ageMagnetisme = null;
  afficherExperience(scene);
}

function deposerCristal(scene, x, y, jaune = false, elite = false, danger) {
  // Un ennemi plus coûteux dans la vague laisse davantage d’expérience.
  const image = jaune ? "cristal-jaune" : "cristal";
  let points = jaune ? 20 : 10;
  if (scene.vague) {
    // De 1 à 25, une vague complète rapporte son budget plus le bonus des élites.
    const cout = danger ?? (jaune ? 4 : 2);
    const reduction = Math.min(0.5, Math.max(0, scene.vague.numero - 25) / 50);
    points = Math.max(1, Math.round(cout * (1 - reduction)));
    if (elite) points += 5;
  }
  if (regrouperCristal(scene.cristaux, x, y, image, points)) return;
  scene.cristaux.push({
    x, y, image, points, attire: false, active: true, dessin: null, depart: scene.tempsSurvie,
    destroy() {
      // Retire aussi le dessin si le cristal est à l’écran.
      this.active = false;
      this.dessin?.destroy();
    },
  });
}

function dessinerCristal(scene, cristal) {
  // Seuls les cristaux proches de l’écran ont un dessin. Les autres gardent leur place et leurs points.
  if (horsChamp(cristal, scene.cameras?.main)) {
    cristal.dessin?.destroy();
    cristal.dessin = null;
    return;
  }
  if (!cristal.dessin) cristal.dessin = scene.add.image(cristal.x, cristal.y, cristal.image).setScale(2).setDepth(3);
  cristal.dessin.x = cristal.x;
  cristal.dessin.y = cristal.y;
  // Le cristal monte de 6 pixels en 600 ms puis redescend, sauf pendant son trajet vers le joueur.
  if (!cristal.attire) {
    cristal.dessin.y -= 3 - 3 * Math.cos(Math.PI * (scene.tempsSurvie - cristal.depart) / 600);
  }
}

function gagnerExperience(scene, points) {
  // Conserve l’excédent et compte tous les niveaux gagnés en un ramassage.
  // On garde les centièmes : un cristal vaut 1,05 avec Savoir, et arrondir chacun d’eux au dixième fausserait le total.
  scene.xp = Math.round((scene.xp + points) * 1000) / 1000;
  let gains = 0;
  // Avec 80 XP au niveau 1, on paie 30 puis 50. La barre est vide et il y a deux choix à proposer.
  while (scene.xp >= scene.seuil) {
    scene.xp = Math.round((scene.xp - scene.seuil) * 1000) / 1000;
    scene.niveau++;
    scene.seuil += 20;
    gains++;
  }
  return gains;
}

function afficherExperience(scene) {
  // Remplit la barre en haut à droite de l’écran, à côté de l’ultime.
  const barre = document.querySelector("#experience");
  barre.max = scene.seuil;
  barre.value = scene.xp;
}

function ramasserCristaux(scene, delta) {
  // Un cristal attiré continue de suivre le joueur même s’il fait un dash.
  let points = 0;
  const periode = scene.competences?.Magnétisme && valeurPassive(scene, "Magnétisme") * 1000;
  if (periode) scene.tempsAimant = (scene.tempsAimant || 0) + delta;
  const attirer = periode && scene.tempsAimant >= periode;
  if (attirer) {
    scene.tempsAimant %= periode;
    scene.ageMagnetisme = 0;
  } else if (scene.ageMagnetisme != null) {
    scene.ageMagnetisme += delta;
    if (scene.ageMagnetisme >= 1150) scene.ageMagnetisme = null;
  }
  if (scene.ageMagnetisme != null && scene.etincelles) {
    for (const joueur of scene.membres || [scene.joueur]) {
      if (!joueur.aTerre) dessinerMagnetisme(scene, scene.etincelles, joueur, scene.ageMagnetisme);
    }
  }
  const attraction = 100 + 30 * (scene.competences?.Aimant || 0);
  // En partant de la fin, retirer un cristal ne déplace aucun de ceux qui restent à examiner.
  for (let i = scene.cristaux.length - 1; i >= 0; i--) {
    const cristal = scene.cristaux[i];
    if (attirer) {
      // La caméra limite uniquement le dessin, jamais la portée de Magnétisme.
      if (cristal.dessin) cristal.y = cristal.dessin.y;
      cristal.attire = true;
      cristal.magnetise = true;
    }
    const cible = scene.coop ? cibleDuo(scene, cristal) : scene.joueur;
    const dx = cible.x - cristal.x;
    const dy = cible.y - cristal.y;
    // La plupart des cristaux sont encore hors de portée.
    if (!cristal.attire && (Math.abs(dx) > attraction || Math.abs(dy) > attraction)) {
      dessinerCristal(scene, cristal);
      continue;
    }
    const distance = Math.hypot(dx, dy);
    if (!cristal.attire && distance <= attraction) {
      cristal.attire = true;
      // Le trajet vers le joueur part de la hauteur affichée pour éviter un saut du dessin.
      if (cristal.dessin) cristal.y = cristal.dessin.y;
    }
    if (!cristal.attire) {
      dessinerCristal(scene, cristal);
      continue;
    }

    // Les cristaux lointains rattrapent le joueur puis ralentissent pour rendre leur arrivée lisible.
    let pas = 720 * delta / 1000;
    if (cristal.magnetise) {
      const excedent = Math.max(0, distance - 360);
      // Même à moins de 360 px, la vitesse baisse jusqu’au contact sans bloquer la poursuite.
      const vitesse = 420 + 1.2 * Math.min(distance, 360);
      pas = vitesse * delta / 1000 + excedent * (1 - Math.exp(-3.5 * delta / 1000));
    }
    if (distance <= pas + 8) {
      scene.cristaux.splice(i, 1);
      cristal.destroy();
      points += cristal.points * (1 + 0.05 * (scene.competences?.Savoir || 0));
    } else {
      cristal.x += dx / distance * pas;
      cristal.y += dy / distance * pas;
      dessinerCristal(scene, cristal);
      if (cristal.magnetise && cristal.dessin && scene.etincelles) {
        if (scene.coop) cristal.dessin.cibleMagnetisme = cible === scene.membres[0] ? 1 : 2;
        tracerCristalMagnetique(scene, scene.etincelles, cristal, cible);
      }
    }
  }

  if (points === 0) return;
  const gains = gagnerExperience(scene, points);
  afficherExperience(scene);
  if (gains === 0) return;

  soignerNiveau(scene, gains);
  scene.proposerCompetences(gains);
}

function soignerNiveau(scene, gains) {
  // Chaque niveau rend un cinquième de la vie maximale, plus les points de Secouriste.
  const secouriste = scene.competences?.Secouriste ? valeurPassive(scene, "Secouriste") : 0;
  for (const membre of scene.membres || [scene.joueur]) {
    if (membre.aTerre) continue;
    const soin = gains * (Math.round(membre.pvMax / 5) + secouriste);
    membre.pv = Math.min(membre.pvMax, membre.pv + soin);
  }
  dessinerBarreVie(scene.joueur);
}
