function preparerExperience(scene) {
  // Remet la progression à zéro au début de chaque partie.
  scene.niveau = 1;
  scene.xp = 0;
  scene.seuil = 30;
  scene.cristaux = [];
  afficherExperience(scene);

  function apresDeplacement(temps, delta) {
    // Attend la fin des déplacements et des frappes pour ramasser les cristaux.
    if (!scene.estMort) {
      ramasserCristaux(scene, delta);
    }
  }
  scene.events.on("postupdate", apresDeplacement);
  scene.events.once("shutdown", () => {
    // Arrête le ramassage quand on quitte la partie.
    scene.events.off("postupdate", apresDeplacement);
  });
}

function deposerCristal(scene, x, y, jaune = false) {
  // Laisse un cristal bleu, ou un jaune qui vaut le double, à la place de l’ennemi éliminé.
  const image = jaune ? "cristal-jaune" : "cristal";
  const cristal = scene.add.image(x, y, image).setScale(2).setDepth(3);
  const valeur = scene.vague ? 5 : 10;
  cristal.points = jaune ? valeur * 2 : valeur;
  cristal.attire = false;
  cristal.flottement = scene.tweens.add({
    targets: cristal,
    y: y - 6,
    duration: 600, // En millisecondes, pour la montée. La descente dure autant.
    ease: "Sine.easeInOut",
    yoyo: true,
    repeat: -1,
  });
  scene.cristaux.push(cristal);
}

function gagnerExperience(scene, points) {
  // Conserve l’excédent et compte tous les niveaux gagnés en un ramassage.
  scene.xp += points;
  let gains = 0;
  // Avec 80 XP au niveau 1, on paie 30 puis 40. Il reste 10 XP et deux choix à proposer.
  while (scene.xp >= scene.seuil) {
    scene.xp -= scene.seuil;
    scene.niveau++;
    scene.seuil += 10;
    gains++;
  }
  return gains;
}

function afficherExperience(scene) {
  // Met à jour la barre et les valeurs visibles en bas de l’écran.
  document.querySelector("#niveau").textContent = "Niv. " + scene.niveau;
  document.querySelector("#points").textContent = scene.xp + " / " + scene.seuil + " XP";
  const barre = document.querySelector("#experience");
  barre.max = scene.seuil;
  barre.value = scene.xp;
}

function ramasserCristaux(scene, delta) {
  // Un cristal attiré continue de suivre le joueur même s’il fait un dash.
  let points = 0;
  const attraction = 64 + 24 * (scene.competences?.Aimant || 0);
  // En partant de la fin, retirer un cristal ne déplace aucun de ceux qui restent à examiner.
  for (let i = scene.cristaux.length - 1; i >= 0; i--) {
    const cristal = scene.cristaux[i];
    const dx = scene.joueur.x - cristal.x;
    const dy = scene.joueur.y - cristal.y;
    const distance = Math.hypot(dx, dy);
    if (!cristal.attire && distance <= attraction) {
      cristal.attire = true;
      // Le flottement ne doit plus changer la hauteur pendant le trajet vers le joueur.
      cristal.flottement.stop();
    }
    if (!cristal.attire) {
      continue;
    }

    const pas = 720 * delta / 1000;
    if (distance <= pas + 8) {
      scene.cristaux.splice(i, 1);
      cristal.destroy();
      points += scene.competences?.Savoir ? cristal.points * 1.2 : cristal.points;
    } else {
      cristal.x += dx / distance * pas;
      cristal.y += dy / distance * pas;
    }
  }

  if (points > 0) {
    const gains = gagnerExperience(scene, points);
    afficherExperience(scene);
    if (gains > 0) {
      if (scene.competences?.Secouriste) {
        const joueur = scene.joueur;
        joueur.pv = Math.min(joueur.pvMax, joueur.pv + 5 * gains);
        dessinerBarreVie(scene.barreVie, joueur.pv, joueur.pvMax);
      }
      scene.proposerCompetences(gains);
    }
  }
}
