const dureeCoup = 500;
const debutFrappe = 70;
const finFrappe = dureeCoup - debutFrappe;
const amplitude = Math.PI / 2;
const portee = 89;
// Entrées en scène, transformations et défaites des boss, plus la poursuite du Sphinx où Anubis est intouchable.
const etatsSansAttaque = ["arrivee", "demarrage", "enrage", "rugissement", "blindage", "poursuite", "vaincu"];

function creerEpee(scene) {
  // Place le point de rotation sous la main mécanique, à 13,5 pixels du bord gauche du dessin.
  scene.joueur.arme = "epee";
  scene.trace = scene.add.graphics().setDepth(-2);
  scene.etincelles = scene.add.graphics().setDepth(3);
  scene.impacts = [];
  scene.flashs = [];
  scene.arretImpact = 0;
  scene.pauseImpact = 0;
  scene.prochainChoc = 0;
  scene.frappe = null;
  scene.epee = scene.add.image(0, 0, "epee").setScale(2).setDepth(2);
  scene.epee.setOrigin(13.5 / scene.epee.width, 0.5);
  scene.lameJumelle = null;
  scene.eliminations = 0;
  scene.coupsOnde = 0;
  scene.tirsAllies = [];
  scene.fantomes = [];
  scene.angleFantomes = 0;
  scene.visee = 0;
  scene.tempsCoup = 0;
  scene.ageExcalibur = null;
  scene.sensCoup = 1;
  scene.coupCombo = 0;
  scene.coupLame = 0;
  scene.garde = 0;
  // Effets de la famille de la batte, dans batte.js.
  scene.poussieres = [];
  scene.fracas = null;
  scene.coupFracas = null;
}

function batteEnMain(scene) {
  // Toute la famille de la batte partage le même combo de trois coups.
  return scene.lameEquipee?.famille === "batte";
}

function poigneeArme(arme) {
  // Distance en pixels du dessin entre son bord gauche et la main mécanique.
  if (arme?.famille === "batte") return 12;
  return arme?.id === "epee" || arme?.modele === "epee" ? 13.5 : 6.5;
}

function cadreEnMain(arme) {
  // Certaines images montrent deux exemplaires de l’arme : chaque main n’en tient qu’un.
  if (arme?.id === "poings") return "gant";
  if (arme?.paire) return "hache";
  return undefined;
}

function attaquesSuspendues(scene) {
  // Le joueur n’attaque pas pendant les scènes d’un boss, ni pendant la pluie de cristaux qui suit sa défaite, ni sans arme.
  const boss = scene.boss;
  // Dans le puits et pendant la fuite, le joueur garde les mains libres pour les vannes et les esquives.
  if (boss?.fonderie && (boss.etat === "vannes" || boss.etat === "course")) return true;
  return Boolean(boss && (boss.cinematique || boss.recompense || boss.desarme || boss.aBord || etatsSansAttaque.includes(boss.etat)));
}

function angleDuCoup(temps, tourComplet) {
  // Un tour complet garde une vitesse constante pendant le coup.
  if (tourComplet) return Math.PI * (2 * temps / dureeCoup - 1);
  // Le coup suivant repart du même angle, avec une vitesse nulle aux deux extrémités.
  return -amplitude * Math.cos(Math.PI * temps / dureeCoup);
}

function angleActuel(scene, temps, tourComplet) {
  // La batte a son propre rythme. Excalibur impose le même tour à toutes les armes.
  if (batteEnMain(scene) && !tourComplet) return angleBatte(scene, temps);
  return angleDuCoup(temps, tourComplet);
}

function distancePoignee(angle) {
  // La main se rapproche du corps aux extrémités et avance au milieu du geste.
  return 15 + 11 * Math.abs(Math.cos(angle));
}

function comboLaser(scene) {
  // L’épée laser se tient en main pour ses trois coups. Excalibur garde son tour complet autour du joueur.
  return scene.lameEquipee?.id === "laser" && !scene.competences?.Excalibur && !!scene.corpsJoueur;
}

function dureeCoupActuel(scene) {
  // Le troisième coup laser dure comme deux coups : les lames ont le temps de faire le tour du joueur.
  if (comboLaser(scene) && scene.coupCombo === 2) return 2 * dureeCoup;
  // Chaque coup de la Double hache a sa propre durée.
  if (comboChoregraphie(scene)) return coupChoregraphie(scene).duree;
  // La batte arme son troisième coup plus longtemps.
  if (batteEnMain(scene) && scene.coupCombo === 2 && !scene.competences?.Excalibur) return dureeFinaleBatte;
  return dureeCoup;
}

function longueurLame(scene, arme = scene.lameEquipee) {
  // Utilise la même portée pour le dessin et les collisions.
  return arme?.onde || arme?.portee || portee;
}

function degatsAvecBonus(scene, degats) {
  // Les bonus s’additionnent sur les dégâts de base, avec un seul arrondi par impact.
  const puissance = scene.competences?.Puissance || 0;
  return Math.round(degats * (100 + 5 * puissance) / 100);
}

function degatsLame(scene, arme = scene.lameEquipee) {
  // Les lames, les ondes et les renvois partagent les mêmes bonus de dégâts.
  return degatsAvecBonus(scene, arme?.degats || 30);
}

function zoneTouchee(cible) {
  // Le dessin peut déborder de la zone solide, notamment pendant un saut ou un recul.
  const zone = cible.getBounds();
  if (cible.vapeurBoss) {
    const rayon = cible.rayonNoyau;
    zone.setTo(cible.x - rayon, cible.y - rayon, 2 * rayon, 2 * rayon);
  } else if (cible.sprite && (cible.espece || cible.estBoss)) {
    let largeur = cible.estBoss ? 116 * cible.sprite.scaleX : Math.max(zone.width, 22 * cible.sprite.scaleX);
    let hauteur = cible.estBoss ? 118 * cible.sprite.scaleY : Math.max(zone.height, 18 * cible.sprite.scaleY);
    if (cible.spinosaure) {
      // La mâchoire dépasse du corps et la voile est plus basse que les boss debout.
      largeur = 134 * cible.sprite.scaleX;
      hauteur = 72 * cible.sprite.scaleY;
    }
    if (cible.chevalier) {
      // Son corps est bien plus mince que celui des autres boss. Sa lame ne compte pas.
      largeur = 64 * cible.sprite.scaleX;
      hauteur = 104 * cible.sprite.scaleY;
    }
    if (cible.stanley) {
      // Son corps, puis la carapace entière une fois l’armure refermée.
      largeur = (cible.phase2 ? 97 : 43) * cible.sprite.scaleX;
      hauteur = (cible.phase2 ? 83 : 72) * cible.sprite.scaleY;
    }
    if (cible.pilon) {
      // Son image est ancrée au sol. Seul le corps compte, sans les pattes.
      zone.setTo(cible.x - 100, cible.y - 150 - cible.hauteurSaut, 200, 250);
      return zone;
    }
    if (cible.scorpion) {
      // Son image est ancrée au sol. Le corps et la tête comptent, sans les pattes, les bras ni la queue.
      zone.setTo(cible.x - (cible.sens > 0 ? 340 : 440), cible.y - 230, 780, 300);
      return zone;
    }
    if (cible.nekharos) {
      // Le pivot est au sol. Seuls le tronc et les jambes comptent, même bras tendus.
      zone.setTo(cible.x - 62, cible.y - 168 - cible.hauteurSaut, 124, 280);
      return zone;
    }
    if (cible.anubis) {
      // Son image est ancrée aux pieds. Le corps occupe 260 pixels au-dessus, sans le bâton ni les oreilles.
      zone.setTo(cible.x - 58, cible.y - 150 - cible.hauteurSaut, 116, 260);
      return zone;
    }
    const x = cible.estBoss ? cible.sprite.x : cible.x;
    const y = cible.estBoss ? cible.sprite.y : cible.y - (cible.hauteur || 0);
    zone.setTo(x - largeur / 2, y - hauteur / 2, largeur, hauteur);
  }
  return zone;
}

function trajectoireEpee(scene, debut, fin) {
  // Échantillonne le geste une seule fois par image, y compris le moulinet du troisième coup.
  const pas = scene.coupCombo === 2 ? 1 : 3;
  const etapes = Math.max(1, Math.ceil((fin - debut) / pas));
  const positions = [];
  for (let i = 0; i <= etapes; i++) {
    const temps = debut + (fin - debut) * i / etapes;
    positions.push(positionLame(scene, postureDuCoup(scene, temps)));
  }
  return positions;
}

function cadenceArmes(scene) {
  // Seule la cadence permanente et le bonus temporaire de Momentum accélèrent les armes.
  const bonus = scene.competences || {};
  return 1 + 0.15 * (bonus.Agilité || 0) + (scene.joueur?.momentum || 0) * (bonus.Momentum || 0) / 100;
}

function bonusMelee(scene, cible, final) {
  // Une frappe dépense une seule Riposte ou un seul Dégainage, même si elle balaie plusieurs cibles.
  const joueur = scene.joueur;
  const bonus = scene.competences || {};
  if (batteEnMain(scene)) {
    let gain = 0;
    if (bonus.Fracture && cible.pv === cible.pvMax) gain += valeurPassive(scene, "Fracture");
    if (bonus.Encerclement && joueur.encercle) gain += 5 * bonus.Encerclement;
    if (final && bonus["Coup de grâce"] && cible.pv < cible.pvMax / 4) {
      gain += valeurPassive(scene, "Coup de grâce") * (cible.estBoss ? 0.5 : 1);
    }
    return gain;
  }
  if (joueur.frappeBonus !== scene.coupLame || joueur.gainFrappe === undefined) {
    joueur.frappeBonus = scene.coupLame;
    joueur.gainFrappe = 0;
    if (joueur.riposte) joueur.gainFrappe += valeurPassive(scene, "Riposte");
    if (joueur.degainage) joueur.gainFrappe += valeurPassive(scene, "Dégainage");
    joueur.degainage = joueur.riposte = false;
  }
  let gain = joueur.gainFrappe;
  if (final && bonus.Affûtage) gain += valeurPassive(scene, "Affûtage");
  if (joueur.danse) gain += joueur.danse * valeurPassive(scene, "Danse des lames");
  joueur.comboTouche = true;
  return gain;
}

function toucherEnnemis(scene, debut, fin, fantome = false, arme, origine = scene.joueur, puissance = 1, positions, jumelle = false) {
  // La lame tenue suit le bras. Les autres armes, les lames doubles et les fantômes ont leur propre axe.
  const profil = arme || scene.lameEquipee;
  const double = profil?.double && (!fantome || arme);
  const lame = new Phaser.Geom.Line();
  const spectre = fantome && !arme;
  const longueur = spectre ? 68 : longueurLame(scene, profil);
  const etapes = positions ? positions.length - 1 : Math.max(1, Math.ceil(Math.abs(fin - debut) / (Math.PI / 36)));
  const projette = !fantome && !arme && coupFinalBatte(scene);
  function touche(cible) {
    // Le corps dessiné peut bouger indépendamment du carré qui bloque les déplacements.
    if (!spectre && profil?.onde && Math.hypot(cible.x - origine.x, cible.y - origine.y) <= longueur) return true;
    const zone = zoneTouchee(cible);
    Phaser.Geom.Rectangle.Inflate(zone, 4, 4);
    for (let j = 0; j <= etapes; j++) {
      if (positions) {
        // Les segments de l’épée laser donnent aussi leur propre longueur.
        const pose = positions[j];
        const x = jumelle ? 2 * origine.x - pose.x : pose.x;
        const y = jumelle ? 2 * origine.y - pose.y : pose.y;
        Phaser.Geom.Line.SetToAngle(lame, x, y, pose.angle + (jumelle ? Math.PI : 0), pose.longueur || longueur);
      } else {
        const angle = debut + (fin - debut) * j / etapes;
        const main = double ? 0 : fantome ? 32 : distancePoignee(angle - scene.visee);
        const x = origine.x + main * Math.cos(angle);
        const y = origine.y + main * Math.sin(angle);
        Phaser.Geom.Line.SetToAngle(lame, x, y, angle, longueur);
        if (double) {
          lame.x1 = x - longueur * Math.cos(angle);
          lame.y1 = y - longueur * Math.sin(angle);
        }
      }
      if (Phaser.Geom.Intersects.LineToRectangle(lame, zone)) return true;
    }
    return false;
  }

  const degats = spectre ? Math.round((profil?.degats || 30) * valeurPassive(scene, "Lames fantômes") / 100) : Math.round(degatsLame(scene, profil) * (projette ? forceFinaleBatte : 1)) * puissance;
  const cibles = scene.grilleHorde?.autour(origine.x, origine.y, longueur + 180) || scene.ennemis;
  for (let i = cibles.length - 1; i >= 0; i--) {
    const ennemi = cibles[i];
    // Un coup bloqué par le cri ne produit ni bruit d’impact ni étincelles.
    if (ennemi.estBoss && ennemi.etat === "enrage") continue;
    if (!ennemi.sousTerre && touche(ennemi)) {
      // Les deux extrémités, le boss et les images successives partagent le même numéro de coup.
      if (!fantome && !arme) {
        const coup = scene.coupLame || 0;
        const cle = scene.joueur?.numero === 2 ? "coupPartenaireRecu" : "coupLameRecu";
        if (ennemi[cle] === coup) continue;
        ennemi[cle] = coup;
      } else if (spectre) {
        const maintenant = scene.tempsSurvie || 0;
        if (maintenant < (ennemi.prochainCoupFantome || 0)) continue;
        ennemi.prochainCoupFantome = maintenant + 600;
      }
      const impact = {
        angle: Math.atan2(ennemi.y - origine.y, ennemi.x - origine.x),
        id: profil?.id === "doublehache" ? "sang" : profil?.famille === "batte" ? profil.modele || profil.id : profil?.id || "epee",
        direct: !fantome,
        final: !arme && coupFinalCombo(scene),
        projete: projette,
      };
      impact.principal = !fantome && !arme;
      if (impact.principal) impact.bonus = bonusMelee(scene, ennemi, impact.final);
      const pvAvant = ennemi.pv;
      const elimine = blesserEnnemi(ennemi, degats, scene, true, impact);
      // Les coups de l’arme tenue remplissent la jauge de sa compétence unique.
      if (!fantome && !arme && profil?.unique) chargerUnique(scene, pointsCoupUnique * (projette ? 2 : 1));
      // Un combo chorégraphié peut marquer chaque coup qui touche, comme la Langue de dragon.
      if (!fantome && !arme) choregraphie(scene)?.toucher?.(scene, ennemi);
      if (spectre) continue;
      if (projette) fracasserBatte(scene);
      if (impact.principal && profil?.famille === "batte" && scene.competences?.Commotion &&
          !elimine && !ennemi.estBoss && !ennemi.espece?.elite && Math.random() < valeurPassive(scene, "Commotion") / 100) {
        ennemi.arretRestant = 500;
      }
      if (!elimine && profil?.incendie && ennemi.pv < pvAvant) {
        enflammer(ennemi, profil.incendie);
      }
      if (!elimine && !ennemi.estBoss && scene.joueur) {
        const dx = ennemi.x - origine.x;
        const dy = ennemi.y - origine.y;
        const distance = Math.hypot(dx, dy);
        if (distance > 0) {
          if (profil?.givre) ennemi.givreRestant = profil.givre;
          // Une lame fantôme ne coupe pas l’élan d’un ennemi en plein vol.
          if (ennemi.projection && !projette) continue;
          const vitesseRecul = 240 * (projette ? 1.25 * profil.recul : 1);
          ennemi.reculX = (dx / distance) * vitesseRecul;
          ennemi.reculY = (dy / distance) * vitesseRecul;
          ennemi.reculRestant = 180 * (projette ? 2 : 1);
          ennemi.projection = projette ? ennemi.reculRestant : 0;
          ennemi.bowling = null;
          if (projette && scene.competences?.Bowling) {
            ennemi.bowling = new Set();
            ennemi.bowling.touchees = new Set();
            ennemi.bowling.degats = Math.round(profil.degats * valeurPassive(scene, "Bowling") / 100);
          }
        }
      }
    }
  }
}

function enflammer(ennemi, degats) {
  // Conserver le prochain impact même si la lame frappe plus vite que la brûlure.
  ennemi.incendie = { degats, restant: 4, attente: ennemi.incendie?.attente ?? 500 };
}

function avancerIncendies(scene, delta) {
  // Parcours inverse car les dégâts peuvent retirer une cible de la liste.
  for (let i = scene.ennemis.length - 1; i >= 0; i--) {
    const cible = scene.ennemis[i];
    const feu = cible.incendie;
    if (!feu) continue;
    if (cible.sprite?.visible && scene.etincelles) dessinerBrulure(scene.etincelles, cible.sprite, scene.tempsSurvie);
    feu.attente -= delta;
    while (feu.attente <= 0) {
      feu.attente += 500;
      // La brûlure continue sans rejouer le choc de la lame.
      if (--feu.restant === 0) cible.incendie = null;
      if (blesserEnnemi(cible, feu.degats, scene, true) || !feu.restant) break;
    }
  }
}

function animerEpee(scene, delta) {
  // Les deux lames peuvent allumer un feu, son horloge avance une seule fois.
  if (scene.lameEquipee?.incendie && (scene.joueur.numero !== 2 || scene.membres[0].aTerre)) avancerIncendies(scene, delta);
  // Oriente la frappe vers l’ennemi le plus proche après les impacts des tirs précédents.
  const joueur = scene.joueur;
  if (scene.tirsAllies) avancerTirs(scene, delta);
  // Les effets de la batte gardent leur vitesse normale, même si la cadence augmente.
  const delaiImage = delta;
  const direction = directionEnnemiProche(scene, joueur);
  const tourComplet = scene.competences?.Excalibur;
  if (tourComplet && scene.ageExcalibur == null) {
    // Recale le tour sur la position du demi-coup interrompu par le choix de la carte.
    const temps = Math.min(scene.tempsCoup, dureeCoup);
    // Le combo de huit coups de la Double hache reprend sur trois coups.
    scene.coupCombo %= 3;
    scene.visee += scene.sensCoup * (angleActuel(scene, temps, false) - angleDuCoup(temps, true));
  }
  if (direction !== undefined) {
    joueur.flipX = Math.cos(direction) < 0;
    // Excalibur garde un axe fixe pour terminer son tour même si la cible change.
    if (comboChoregraphie(scene)) viserChoregraphie(scene, direction, delta);
    else if (batteEnMain(scene) && !tourComplet) viserBatte(scene, direction, delta);
    else if (!tourComplet) scene.visee = direction;
  }
  const suspendu = attaquesSuspendues(scene);
  if (suspendu || scene.garde > 0) avancerRepos(scene, delta);
  if (scene.corpsJoueur) scene.faceCorps = Phaser.Math.Angle.RotateTo(scene.faceCorps, scene.visee, vitessePivot * delta);
  // Sans épée ni batte, le joueur ne donne aucun coup. Seul son pistolet tire.
  if (pistoletSeul(scene)) return;
  if (scene.rage) delta *= 2;
  delta *= cadenceArmes(scene);
  if (batteEnMain(scene) && scene.competences?.Encerclement) {
    let proches = 0;
    for (const cible of scene.ennemis) {
      if (!cible.sousTerre && Math.hypot(cible.x - joueur.x, cible.y - joueur.y) < 150) proches++;
      if (proches === 3) break;
    }
    joueur.encercle = proches >= 3;
  }
  if (scene.lameEquipee) delta *= dureeCoup / scene.lameEquipee.delai;
  scene.ageExcalibur = tourComplet ? (scene.ageExcalibur || 0) + delta : null;
  const spectres = !batteEnMain(scene) && scene.competences?.["Lames fantômes"] && !suspendu;
  if (spectres) tournerFantomes(scene, delaiImage);
  for (const lame of scene.fantomes || []) lame.setVisible(Boolean(spectres));
  avancerCombo(scene, delta, tourComplet);
  placerEpees(scene, tourComplet);
  if (batteEnMain(scene) || scene.fracas || scene.poussieres?.length) animerBatte(scene, delaiImage);
  if (scene.gouttesSang?.length || scene.flaquesSang?.length || scene.marquesSang?.length) animerSang(scene, delaiImage);
  if (scene.astresChaos?.length) animerAstres(scene, delaiImage);
  if (scene.laveDragon?.length || scene.couleeDragon?.length) animerLave(scene, delaiImage);
}

function nombreCoupsCombo(scene) {
  // La Double hache enchaîne huit coups. Les autres armes en enchaînent trois.
  return comboChoregraphie(scene) ? choregraphie(scene).coups.length : 3;
}

function coupFinalCombo(scene) {
  // Vrai pendant le dernier coup du combo : le troisième, ou le huitième de la Double hache.
  return scene.coupCombo === nombreCoupsCombo(scene) - 1;
}

function coupFinalBatte(scene) {
  // Seul le dernier coup de la batte et de ses évolutions projette les ennemis, même avec Excalibur.
  return batteEnMain(scene) && coupFinalCombo(scene);
}

function avancerCombo(scene, delta, tourComplet) {
  // Une image lente peut contenir la fin d’un coup et le début du suivant.
  const batte = batteEnMain(scene) && !tourComplet;
  let debutActif = tourComplet ? 0 : debutFrappe;
  let finActive = tourComplet ? dureeCoup : finFrappe;
  while (delta > 0) {
    // Pendant la scène d’un boss, le coup en cours se termine puis l’épée attend.
    if (scene.tempsCoup === 0 && attaquesSuspendues(scene)) return;
    const duree = dureeCoupActuel(scene);
    if (batte) {
      // Seul le balayage blesse, jamais la préparation.
      const geste = tempsBatte(scene);
      debutActif = geste.arme * duree;
      finActive = geste.fin * duree;
    }
    // Si Excalibur arrive pendant un long troisième coup, le temps déjà écoulé ne doit pas dépasser le coup ordinaire.
    const avant = Math.min(scene.tempsCoup, duree);
    const apres = Math.min(avant + delta, duree);
    if (comboLaser(scene)) {
      frapperLaser(scene, avant, apres);
    } else if (comboChoregraphie(scene)) {
      frapperChoregraphie(scene, avant, apres);
    } else if (avant < finActive && apres >= debutActif) {
      const debut = angleActuel(scene, Math.max(avant, debutActif), tourComplet);
      const fin = angleActuel(scene, Math.min(apres, finActive), tourComplet);
      const angleDebut = scene.visee + scene.sensCoup * debut;
      const angleFin = scene.visee + scene.sensCoup * fin;
      const positions = !scene.lameEquipee?.double && scene.corpsJoueur ? trajectoireEpee(scene, Math.max(avant, debutActif), Math.min(apres, finActive)) : null;
      toucherEnnemis(scene, angleDebut, angleFin, false, null, scene.joueur, 1, positions);
      if (!scene.lameEquipee?.double && scene.competences?.["Lame jumelle"]) {
        toucherEnnemis(scene, angleDebut + Math.PI, angleFin + Math.PI, false, null, scene.joueur, 1, positions, true);
      }
    }
    if (batte) frapperOnde(scene, avant, apres);
    if (avant < duree / 2 && apres >= duree / 2) lancerVagues(scene);
    scene.tempsCoup = apres;
    if (apres < duree) break;
    delta -= duree - avant;
    scene.sensCoup *= -1;
    // Les coups forment un combo qui recommence : trois coups, ou huit avec la Double hache.
    if (coupFinalCombo(scene) && scene.joueur) {
      const joueur = scene.joueur;
      if (!batte && scene.competences?.["Danse des lames"] && joueur.comboTouche && !joueur.comboBlesse) {
        joueur.danse = Math.min(4, (joueur.danse || 0) + 1);
      }
      joueur.comboBlesse = joueur.comboTouche = false;
    }
    scene.coupCombo = (scene.coupCombo + 1) % nombreCoupsCombo(scene);
    scene.coupLame = (scene.coupLame || 0) + 1;
    scene.tempsCoup = 0;
  }
}

function ajusterProfondeur(objet, profondeur) {
  // Phaser retrie toute la scène à chaque appel de setDepth.
  if (objet.depth !== profondeur) objet.setDepth(profondeur);
}

function placerEpees(scene, tourComplet) {
  // La seconde épée occupe la position symétrique de la première autour du joueur.
  const joueur = scene.joueur;
  const angle = angleActuel(scene, scene.tempsCoup, tourComplet);
  const rotation = scene.visee + scene.sensCoup * angle;
  const main = scene.lameEquipee?.double ? 0 : distancePoignee(angle);
  const poignee = poigneeArme(scene.lameEquipee);
  // Pour une lame double, on mesure le dessin complet : l’épée laser peut n’afficher que sa poignée.
  const demiLargeur = scene.lameEquipee?.double ? scene.epee.texture.getSourceImage().width / 2 : (scene.epee.width || 58) - poignee;
  // Pendant un combo chorégraphié, la lame peut paraître plus courte quand elle pointe vers nous.
  const portee = comboChoregraphie(scene) ? anglesChoregraphie(scene, scene.tempsCoup).portee : 1;
  scene.epee.scaleX = longueurLame(scene) * portee / demiLargeur;
  scene.epee.x = joueur.x + main * Math.cos(rotation);
  scene.epee.y = joueur.y + main * Math.sin(rotation);
  scene.epee.rotation = rotation;
  const derriere = Math.sin(rotation) < -0.5;
  if (!scene.bras || scene.lameEquipee?.double) ajusterProfondeur(scene.epee, derriere ? -1 : 2);
  if (!scene.lameEquipee?.double && scene.competences?.["Lame jumelle"]) {
    if (!scene.lameJumelle) {
      scene.lameJumelle = scene.add.image(0, 0, scene.lameEquipee?.id || "epee", cadreEnMain(scene.lameEquipee));
      scene.lameJumelle.setOrigin(scene.epee.originX, 0.5);
    }
    scene.lameJumelle.setScale(scene.epee.scaleX, 2).setRotation(rotation + Math.PI);
    scene.lameJumelle.setPosition(2 * joueur.x - scene.epee.x, 2 * joueur.y - scene.epee.y);
    if (!scene.bras) ajusterProfondeur(scene.lameJumelle, Math.sin(rotation) > 0.5 ? -1 : 2);
  }
  dessinerTrace(scene, angle);
}

function dessinerOnde(onde) {
  // Dessine les deux moitiés du croissant sur une grille de 3 pixels.
  const image = Math.floor(onde.distanceParcourue / 24);
  if (onde.imageOnde === image) return;
  onde.imageOnde = image;
  onde.clear();
  const bord = [8, 8, 8, 8, 7, 7, 6, 5, 4, 3, 1, -1, -4];
  for (let ligne = -12; ligne <= 12; ligne++) {
    const distance = Math.abs(ligne);
    const x = bord[distance] * 3;
    const y = ligne * 3 - 1;
    const largeur = distance < 8 ? 15 : 12;
    onde.fillStyle(0x163b85).fillRect(x - largeur, y, largeur + 3, 3);
    onde.fillStyle(0x009bea).fillRect(x - largeur + 3, y, largeur - 3, 3);
    onde.fillStyle(0x42fbff).fillRect(x - largeur + 6, y, largeur - 6, 3);
    if (distance < 11) {
      const reflet = (ligne + 12 + image) % 8;
      onde.fillStyle(0xf2ffff).fillRect(x - 6, y, reflet < 3 ? 9 : 6, 3);
    }
  }

  // Les éclats se détachent du bord intérieur et s’éteignent en arrière.
  for (let i = 0; i < 9; i++) {
    const age = (image + i * 3) % 8;
    const ligne = (i - 4) * 2;
    const x = (bord[Math.abs(ligne)] - 5 - 2 * age) * 3;
    const y = ligne * 3 - 1;
    onde.fillStyle(0x42fbff, 1 - age / 10).fillRect(x - 6, y, 9, 3);
    if (age === 3 || age === 4) {
      onde.fillStyle(0xefffff).fillRect(x - 3, y - 3, 3, 9);
    }
  }
}

function lancerVagues(scene) {
  // Projette une vague tous les trois coups d’épée.
  const onde = scene.competences?.["Onde de choc"];
  if (!onde || batteEnMain(scene) || attaquesSuspendues(scene)) return;
  scene.coupsOnde++;
  if (scene.coupsOnde < 3) return;
  scene.coupsOnde = 0;
  const joueur = scene.joueur;
  const direction = directionEnnemiProche(scene, joueur);
  if (direction === undefined) return;

  function vague(angle) {
    // Lance un arc visible dans la direction de son déplacement.
    const arc = scene.add.graphics().setPosition(joueur.x, joueur.y).setRotation(angle);
    arc.degats = Math.round(degatsLame(scene) * valeurPassive(scene, "Onde de choc") / 100);
    lancerTir(scene, arc, angle, 36);
    dessinerOnde(arc);
  }

  vague(direction);
}

function tournerFantomes(scene, delta) {
  // Les deux lames restent opposées et font un tour par seconde.
  const debut = scene.angleFantomes;
  const fin = debut + 2 * Math.PI * delta / 1000;
  // Les fantômes copient la batte et ses évolutions. Toutes les épées partagent le même fantôme.
  const batte = batteEnMain(scene);
  const poings = scene.lameEquipee?.id === "poings";
  for (let i = 0; i < 2; i++) {
    if (!scene.fantomes[i]) {
      const lame = scene.add.image(0, 0, batte ? scene.lameEquipee.id : "epee", batte ? cadreEnMain(scene.lameEquipee) : undefined)
        .setScale(2).setAlpha(0.65);
      const poignee = batte ? poigneeArme(scene.lameEquipee) : 13.5;
      lame.setOrigin(poings ? 0.5 : poignee / (lame.width || 58), 0.5).setTint(0x80eaff);
      scene.fantomes.push(lame);
    }
    const lame = scene.fantomes[i];
    const angle = fin + i * Math.PI;
    lame.scaleX = 2 * 68 / portee;
    lame.setPosition(scene.joueur.x + 32 * Math.cos(angle), scene.joueur.y + 32 * Math.sin(angle));
    lame.setRotation(angle);
    toucherEnnemis(scene, debut + i * Math.PI, angle, true);
  }
  scene.angleFantomes = fin % (2 * Math.PI);
}

function directionEnnemiProche(scene, origine, ignorer) {
  // Cherche depuis le joueur ou le projectile et garde la première cible en cas d’égalité.
  // Sans cible pendant la scène d’un boss, les armes et les ombres attendent sans accumuler de tirs.
  if (attaquesSuspendues(scene)) return undefined;
  let distance = Infinity;
  let direction;
  const proches = scene.grilleHorde?.autour(origine.x, origine.y, 160);
  const groupes = proches ? [proches, scene.ennemis] : [scene.ennemis];
  for (const groupe of groupes) {
    for (const ennemi of groupe) {
      if (ennemi.sousTerre || ennemi === ignorer || origine.traverses?.has(ennemi)) continue;
      const cible = ennemi.estBoss && ennemi.sprite && !ennemi.anubis ? ennemi.sprite : ennemi;
      const dx = cible.x - origine.x;
      const dy = cible.y - origine.y;
      // Quand la queue de Serkhât est à portée, sa carapace passe en dernier.
      const ecart = dx * dx + dy * dy + (ennemi.viseeSecondaire ? 1e9 : 0);
      if (ecart < distance) {
        distance = ecart;
        direction = Math.atan2(dy, dx);
      }
    }
    // Une cible dans le rayon est forcément plus proche que celles des autres cases.
    if (distance < 160 * 160) break;
  }
  return direction;
}

function renvoyerTir(scene, tir) {
  // Réoriente le projectile vers la cible la plus proche ou le supprime sans cible.
  const direction = directionEnnemiProche(scene, tir);
  if (direction === undefined) {
    tir.destroy();
    return;
  }
  tir.setRotation(direction);
  if (tir.texture?.key === "balleSniper") tir.setTexture("balle").setScale(1);
  lancerTir(scene, tir, direction, 5);
}

function lancerTir(scene, tir, direction, rayon) {
  // Les tirs alliés restent séparés des projectiles qui blessent le joueur.
  tir.direction = direction;
  tir.rayon = rayon;
  tir.distanceParcourue = 0;
  scene.tirsAllies.push(tir);
}

function impactDistance(scene, tir, ennemi) {
  // Seule la première cible peut bénéficier du changement de cible et de l’écho.
  const impact = { angle: tir.direction, id: tir.idImpact || tir.texture?.key, tir, principal: tir.principale };
  if (!tir.principale) return impact;
  const distance = Math.hypot(ennemi.x - tir.departX, ennemi.y - tir.departY);
  impact.bonus = (tir.stable || 0) + (tir.changement || 0);
  if (distance > 300) impact.bonus += valeurPassive(scene, "Tir lointain");
  if (distance < 150) impact.bonus += valeurPassive(scene, "À bout portant");
  return impact;
}

function avancerTirs(scene, delta) {
  // Vérifie tout le trajet pour éviter de traverser une cible entre deux images.
  for (let i = scene.tirsAllies.length - 1; i >= 0; i--) {
    const tir = scene.tirsAllies[i];
    if (tir.guidage) {
      const angle = directionEnnemiProche(scene, tir);
      if (angle !== undefined) {
        // Une correction progressive préserve l’éventail initial de Tir croisé et Saturation.
        tir.direction = Phaser.Math.Angle.RotateTo(tir.direction, angle, delta * Math.PI / 200);
        tir.setRotation(tir.direction);
      }
    }
    const pas = delta * (tir.arme?.rayonLaser ? 2.4 : 0.5) * (tir.vitesseTraque || 1);
    const trajet = new Phaser.Geom.Line();
    Phaser.Geom.Line.SetToAngle(trajet, tir.x, tir.y, tir.direction, pas);
    tir.setPosition(trajet.x2, trajet.y2);
    tir.distanceParcourue += pas;
    const termine = verifierTrajet(scene, tir, trajet);
    // Laisse sortir la traînée entière, même quand la caméra suit le joueur.
    const vue = scene.cameras.main.worldView;
    const marge = tir.roquette ? 192 : 64;
    const horsChamp = tir.x < vue.left - marge || tir.x > vue.right + marge ||
      tir.y < vue.top - marge || tir.y > vue.bottom + marge;
    const tropLoin = tir.porteeMax !== undefined && tir.distanceParcourue >= tir.porteeMax;
    if (termine || horsChamp || tropLoin) {
      tir.destroy();
      scene.tirsAllies.splice(i, 1);
    } else if (tir.imageOnde !== undefined) {
      dessinerOnde(tir);
    }
  }
}

function toucherEnLigne(scene, tir, touches) {
  // La première cible reçoit toute la puissance, quel que soit l’ordre de la grille.
  touches.sort((a, b) => a.entree - b.entree);
  for (const { ennemi } of touches) {
    if (ennemi.estBoss && ennemi.etat === "enrage") return true;
    appliquerImpact(scene, tir, ennemi);
    tir.traverses.add(ennemi);
    if (tir.traverses.size >= tir.arme.cibles) {
      // Un ricochet acheté ajoute un seul impact et ne recharge pas la perforation.
      if (tir.ricochet && !tir.rebondSur && rebondir(scene, tir, ennemi)) return false;
      return true;
    }
    tir.degats = Math.round(tir.degats * 0.55);
  }
  return false;
}

function verifierTrajet(scene, tir, trajet) {
  // Une cible déjà traversée ou à l’origine du rebond ne peut pas recevoir deux fois le même tir.
  const limites = zoneDuTir(trajet, tir.rayon);
  const rayon = Math.max(Math.abs(trajet.x2 - trajet.x1), Math.abs(trajet.y2 - trajet.y1)) + tir.rayon + 128;
  const cibles = scene.grilleHorde?.autour(tir.x, tir.y, rayon, limites) || scene.ennemis;
  const touches = tir.arme?.cibles > 1 ? [] : null;
  for (let j = cibles.length - 1; j >= 0; j--) {
    const ennemi = cibles[j];
    if (ennemi.sousTerre || ennemi === tir.rebondSur || tir.traverses?.has(ennemi)) continue;
    if (!scene.grilleHorde && loinDuTir(ennemi, limites)) continue;
    const zone = zoneTouchee(ennemi);
    Phaser.Geom.Rectangle.Inflate(zone, tir.rayon, tir.rayon);
    if (!Phaser.Geom.Intersects.LineToRectangle(trajet, zone)) continue;
    if (touches) {
      // Fraction du trajet où le projectile franchit le dernier bord d’entrée.
      const dx = trajet.x2 - trajet.x1;
      const dy = trajet.y2 - trajet.y1;
      const tx = dx ? ((dx > 0 ? zone.left : zone.right) - trajet.x1) / dx : 0;
      const ty = dy ? ((dy > 0 ? zone.top : zone.bottom) - trajet.y1) / dy : 0;
      touches.push({ ennemi, entree: Math.max(0, tx, ty) });
      continue;
    }

    // Le cri absorbe le projectile au contact, sans dégâts ni bruit de coup.
    if (ennemi.estBoss && ennemi.etat === "enrage") return true;
    if (tir.missile || tir.roquette) {
      if (tir.missile) impactMissileRenvoye(scene, tir, ennemi);
      else {
        explosionRpg(scene, ennemi, tir.puissance, tir.degats, tir.arme?.zone, impactDistance(scene, tir, ennemi));
        if (tir.singularite) attirerEnnemis(scene, ennemi);
        if (tir.lourde && !ennemi.estBoss) ennemi.arretRestant = 400;
        if (tir.ricochet && !tir.rebondSur && rebondir(scene, tir, ennemi)) return false;
      }
      return true;
    }
    appliquerImpact(scene, tir, ennemi);
    if (tir.ricochet && !tir.rebondSur && rebondir(scene, tir, ennemi)) return false;
    if (!tir.traverses) return true;
    tir.traverses.add(ennemi);
  }
  return touches ? toucherEnLigne(scene, tir, touches) : false;
}

function impactMissileRenvoye(scene, tir, ennemi) {
  // L’explosion part du centre de la cible, pas de la fin du trajet calculé pour cette image.
  tir.setPosition(ennemi.x, ennemi.y);
  exploserMissile(scene, tir);
  blesserDansRayon(scene, tir, rayonExplosion, tir.degats);
}

function appliquerImpact(scene, tir, ennemi) {
  // Les effets temporaires concernent seulement les ennemis ordinaires qui survivent à l’impact.
  const impact = impactDistance(scene, tir, ennemi);
  blesserEnnemi(ennemi, tir.degats ?? degatsLame(scene), scene, false, impact);
  tir.temporel = tir.changement = 0;
}

function rebondir(scene, tir, ennemi) {
  // Relance la balle et sa traînée depuis le point d’impact.
  const origine = tir.arme?.cibles > 1 ? { x: ennemi.x, y: ennemi.y, traverses: tir.traverses } : ennemi;
  const angle = directionEnnemiProche(scene, origine, ennemi);
  if (angle === undefined) return false;
  tir.rebondSur = ennemi;
  tir.direction = angle;
  tir.setPosition(ennemi.x, ennemi.y).setRotation(angle);
  tir.departX = ennemi.x;
  tir.departY = ennemi.y;
  tir.distanceParcourue = 0;
  return true;
}
