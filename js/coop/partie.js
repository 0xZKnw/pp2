const messageDuo = document.getElementById("message-duo");
const viesDuo = document.querySelectorAll("#vies-duo div");

function afficherDuo(scene, joueurs, secours) {
  // Les couleurs des repères correspondent aux deux barres de vie.
  if (!scene.reperes) {
    scene.reperes = [];
    for (const couleur of ["#ffcd56", "#78ffdb"]) {
      const repere = scene.add.text(0, 0, "", {
        font: '22px "Jersey 10", monospace', color: couleur, stroke: "#181335", strokeThickness: 4,
      }).setDepth(9).setOrigin(.5, 1);
      scene.reperes.push(repere);
    }
  }
  positionnerReperes(scene, joueurs);
  let message = "";
  for (let i = 0; i < 2; i++) {
    const joueur = joueurs[i];
    const moi = scene.coop.hote === (i === 0);
    const nom = "J" + (i + 1);
    const ligne = viesDuo[i];
    const vie = joueur.aTerre ? "À terre" : Math.ceil(joueur.pv) + " PV";
    ligne.firstElementChild.textContent = nom + " · " + vie;
    ligne.lastElementChild.max = joueur.pvMax;
    ligne.lastElementChild.value = joueur.pv;
    if (!joueur.aTerre) continue;
    if (joueur.releve) {
      message = nom + " hors combat · Réanimation déjà utilisée";
    } else if (secours > 0) {
      message = "Réanimation · " + Math.floor(secours * 100 / dureeReanimation) + " %";
    } else if (moi) {
      message = "À terre · Ton allié peut te relever avec F";
    } else {
      const aide = joueurs[1 - i];
      const proche = Math.hypot(joueur.x - aide.x, joueur.y - aide.y) <= rayonReanimation;
      message = proche ? "Maintiens F 2,5 s sans bouger ni subir de dégâts" : "Approche-toi de " + nom + " pour le relever";
    }
  }
  messageDuo.textContent = message;
}

function positionnerReperes(scene, joueurs) {
  // Garde le numéro de l’allié au bord de l’écran s’il sort du champ.
  const centre = scene.centreDuo || scene.joueur;
  const { zoom } = scene.cameras.main;
  const margeX = Math.max(0, scene.scale.width / 2 - 46) / zoom;
  const margeY = Math.max(0, scene.scale.height / 2 - 82) / zoom;
  const voisins = Math.abs(joueurs[0].x - joueurs[1].x) < 70 && Math.abs(joueurs[0].y - joueurs[1].y) < 25;
  for (let i = 0; i < 2; i++) {
    const joueur = joueurs[i];
    const repere = scene.reperes[i];
    const suivi = !scene.coop.hote && i === 1 && !joueur.aTerre ? scene.joueur : joueur;
    const x = Phaser.Math.Clamp(suivi.x, centre.x - margeX, centre.x + margeX);
    const y = Phaser.Math.Clamp(suivi.y - (voisins && i === 1 ? 68 : 44), centre.y - margeY, centre.y + margeY);
    repere.setPosition(x, y).setVisible(!joueur.aTerre || !joueur.releve);
    if (!repere.text) repere.setText("J" + (i + 1) + (scene.coop.hote === (i === 0) ? " · Toi" : ""));
  }
}

function ouvrirDuo(scene, session) {
  // Les deux navigateurs quittent la liaison avec leur scène de jeu.
  scene.coop = session;
  session.scene = scene;
  session.dernierVote = 0;
  scene.reperes = null;
  document.getElementById("duo").hidden = false;
  messageDuo.textContent = "En attente du coéquipier…";
  scene.events.once("shutdown", () => {
    // Nettoie la session même en cas de retour anticipé au menu.
    if (liaison === session) quitterReseau();
  });
}

function recevoirCommandes(touches, message, date) {
  // Un invité peut indiquer une direction et presser des touches, jamais fixer sa position ni ses PV.
  if (![0, -1, 1].includes(message.x) || ![0, -1, 1].includes(message.y)) return;
  touches.x = message.x;
  touches.y = message.y;
  touches.dash = touches.dash || message.dash === true;
  touches.soin = message.soin === true;
  touches.date = date;
  if (Number.isFinite(message.envoi)) touches.envoi = message.envoi;
}

function demarrerHote(scene) {
  // Un seul navigateur calcule les vagues et arbitre les coups.
  const session = scene.coop;
  ouvrirDuo(scene, session);
  session.commandes = { x: 0, y: 0, date: 0 };
  session.prochaineImage = 0;
  session.recevoir = message => {
    // Le premier envoi de commandes indique que la scène distante est prête.
    if (message.type === "vote") return recevoirVote(scene, message);
    if (message.type === "pause-invite") {
      if (message.ouverte && scene.scene.isActive() && !document.querySelector("dialog[open]")) {
        session.pauseInvite = performance.now();
        scene.scene.pause();
        messageDuo.textContent = "Pause du coéquipier";
      } else if (!message.ouverte && session.pauseInvite) {
        reprendrePartie(scene, session.pauseInvite);
        session.pauseInvite = null;
      }
    }
    if (message.type !== "touches" || !scene.scene.isActive()) return;
    recevoirCommandes(session.commandes, message, performance.now());
    if (Number.isInteger(message.largeur) && Number.isInteger(message.hauteur)) {
      scene.vueInvite.largeur = Phaser.Math.Clamp(message.largeur, 320, 4096);
      scene.vueInvite.hauteur = Phaser.Math.Clamp(message.hauteur, 240, 2160);
    }
    session.pret = true;
  };

  scene.events.on("pause", signalerPause, scene);
  scene.events.once("shutdown", () => {
    // Supprime les écouteurs avant la partie suivante.
    scene.events.off("postupdate", transmettrePartie, scene);
    scene.events.off("pause", signalerPause, scene);
  });
}

function signalerPause() {
  // Les choix d’armes ou de niveaux suspendent aussi le combat de l’invité.
  if (!this.estMort && !this.coop.pauseInvite) {
    this.coop.envoyer({ type: "pause", menu: pause.open });
  }
}

function etatDuo(scene) {
  // Envoie les positions des images locales, sans lire les pixels du fichier ouvert en double-clic.
  const joueurs = [];
  for (const membre of scene.membres) {
    const { x, y, pv, pvMax, aTerre, releve } = membre;
    joueurs.push({ x, y, pv, pvMax, aTerre, releve });
  }
  const images = [];
  const dangers = [];
  const autre = scene.autre;
  // Transmet seulement les états, l’invité dessine le givre et le feu localement.
  const enFeu = new Set();
  for (const ennemi of scene.ennemis || []) {
    if (ennemi.incendie) enFeu.add(ennemi.sprite);
  }
  for (const sort of scene.sorts || []) {
    if (sort.nom === "Boule de feu" && sort.impact) {
      for (const cible of sort.touches) enFeu.add(cible.sprite);
    }
  }
  const equipement = new Set([autre.corpsJoueur, autre.bras, autre.secondBras, autre.epee,
    autre.lameJumelle, autre.secondeHache, ...autre.entailles]);
  for (const arme of autre.armesActives) {
    equipement.add(arme.image);
  }
  for (const objet of scene.children.list) {
    if (!objet.visible || !objet.alpha || !objet.scrollFactorX) continue;
    if (objet.type === "Graphics") {
      // Phaser conserve sous forme de nombres les cercles et trajectoires annoncés au sol.
      if (objet === scene.telegraphes || objet === scene.boss?.dessin || objet === scene.boss?.bras) {
        dangers.push([objet.x, objet.y, objet.depth, objet.commandBuffer]);
      }
      continue;
    }
    if (objet.type !== "Image" && objet.type !== "Sprite") continue;
    if (!dansVueInvite(scene, objet) || objet.texture.key.startsWith("flash-impact-")) continue;
    let cle = objet.plancheNormale || objet.texture.key;
    let image = objet.frame.name;
    let retourne = objet.flipX;
    if (objet === scene.corpsJoueur || objet === scene.autre.corpsJoueur) {
      const pose = objet.posture;
      if (!pose) continue;
      cle = pose.planche;
      image = caseDuCorps(pose);
      retourne = pose.retourne;
    }
    // Phaser trie par profondeur. Un identifiant stable évite de confondre deux ennemis qui se croisent.
    if (!objet.idDuo) objet.idDuo = ++scene.coop.prochaineImage;
    // Pour la majorité des monstres, la taille et le sens suffisent. Les autres paramètres sont facultatifs.
    const dessin = [objet.idDuo, cle, image, Math.round(objet.x), Math.round(objet.y), objet.depth,
      objet.scaleX, retourne ? 1 : 0];
    const local = equipement.has(objet);
    const flash = scene.tempsSurvie - objet.impactDuo < 150;
    const effets = (objet.plancheNormale ? 1 : 0) | (enFeu.has(objet) ? 2 : 0) | (objet.cibleMagnetisme << 2);
    if (effets || local || flash || objet.scaleY !== objet.scaleX || objet.rotation || objet.flipY ||
        objet.originX !== .5 || objet.originY !== .5 || objet.alpha !== 1) {
      dessin.push(objet.scaleY, objet.rotation, objet.flipY ? 1 : 0, objet.originX, objet.originY,
        objet.alpha, local ? 1 : 0);
      if (flash || effets) dessin.push(flash ? objet.impactDuo : null);
      if (effets) dessin.push(effets);
    }
    images.push(dessin);
  }
  return {
    ageMagnetisme: scene.ageMagnetisme ?? undefined,
    type: "partie", joueurs, images, dangers, secours: scene.secours, sol: scene.prairie.texture.key,
    niveau: scene.niveau, xp: scene.xp, seuil: scene.seuil, vague: scene.indicateurVague.textContent,
    chrono: scene.chronoVague.hidden ? "" : scene.chronoVague.textContent,
    // La vie du Pilon se compte en coups à lui porter.
    boss: scene.boss?.hud?.visible ? scene.boss.hudNom.text + " · " + Math.ceil(scene.boss.pilon ? PILON_COUPS_MORTELS - scene.boss.coups : scene.boss.pv) + " PV" : "",
    pilon: scene.boss ? resumerPilon(scene.boss) : undefined,
    dash: Math.max(0, autre.resteDash || 0), vitesse: 240 * (1 + .10 * (scene.competences.Sprint || 0)),
    bloque: autre.bloque || scene.rembobinage, enDash: autre.joueur.enDash,
    envoi: scene.coop.commandes.envoi, age: performance.now() - scene.coop.commandes.date,
  };
}

function transmettrePartie() {
  // Limite le débit à 25 mises à jour par seconde et saute une image si la précédente attend encore.
  const session = this.coop;
  if (!session || this.estMort || !session.pret) return;
  const maintenant = performance.now();
  if (maintenant < session.prochainEnvoi) return;
  session.prochainEnvoi = maintenant + 40;
  afficherDuo(this, this.membres, this.secours);
  session.envoyer(etatDuo(this));
}

function creerInvite(options) {
  // L’invité utilise les mêmes ressources Phaser, sans générer une seconde vague.
  retirerToilesIllisibles();
  ouvrirDuo(this, options.coop);
  creerTexturesArmes(this);
  this.touches = touchesJoueur(this);
  this.imagesDuo = [];
  this.objetsDuo = new Map();
  this.flashs = [];
  this.effetsInvite = this.add.graphics().setDepth(3);
  this.etatInvite = null;
  this.dangersDuo = [];
  this.joueur = new Phaser.Math.Vector2();
  this.cameras.main.startFollow(this.joueur);
  this.prairie = this.add.tileSprite(0, 0, this.scale.width, this.scale.height, solInitial());
  this.prairie.setOrigin(0).setScrollFactor(0).setDepth(-3);
  preparerDecors(this);
  preparerMusiquesPartie(this);
  this.vagueInvite = this.pvInvite = this.dashInvite = null;
  const actives = document.getElementById("actives");
  actives.replaceChildren();
  this.indicateurDash = creerIndicateurDash(actives);
  document.getElementById("alerte-vague").hidden = true;
  preparerCompetences(this);
  this.afficherRecap = liste => {
    // Affiche le même bilan d’équipe sur les deux ordinateurs.
    liste.textContent = this.coop.bilan || "Les compétences sont communes au duo.";
  };
  preparerPause(this);
  this.events.on("pause", pauseInvite, this);
  this.events.on("resume", pauseInvite, this);
  this.events.once("shutdown", () => {
    // Une sortie depuis la pause doit aussi retirer les deux écouteurs.
    this.events.off("pause", pauseInvite, this);
    this.events.off("resume", pauseInvite, this);
  });
  this.coop.recevoir = message => {
    // Conserve la dernière image complète pendant une pause.
    if (message.type === "offre") return this.ouvrirOffre(message);
    if (message.type === "vote") return recevoirVote(this, message);
    if (message.type === "fin-vote") return this.fermerOffre(message);
    if (message.type === "partie") {
      this.coop.image = message;
      this.coop.suspendue = false;
    }
    if (message.type === "pause") {
      this.coop.image = null;
      this.coop.suspendue = true;
      messageDuo.textContent = message.menu ? "Pause de l’hôte" : "L’hôte consulte les améliorations du duo";
    }
    if (message.type === "fin") {
      this.coop.fin = true;
      this.coop.bilan = message.bilan;
      this.tempsSurvie = message.temps;
      this.niveau = message.niveau;
      this.totalEliminations = message.score;
      if (pause.open) pause.close();
      afficherFinPartie(this);
    }
  };
}

function pauseInvite() {
  // La pause de J2 arrête également le combat chez J1.
  if (!this.coop.fin) {
    this.coop.envoyer({ type: "pause-invite", ouverte: pause.open });
  }
}

function jouerInvite(temps, delta) {
  // Envoie tout changement immédiatement et répète les touches maintenues dix fois par seconde.
  const session = this.coop;
  if (session.fin || session.suspendue || session.vote) return;
  const { x, y } = lireDirection(this.touches);
  const dash = Phaser.Input.Keyboard.JustDown(this.touches.SHIFT);
  const soin = this.touches.F.isDown;
  const avant = session.commandes;
  if (!avant || dash || avant.x !== x || avant.y !== y || avant.soin !== soin || temps - avant.temps >= 100) {
    const envoi = performance.now();
    // Une caméra reculée montre plus de terrain : l’hôte doit envoyer les images de toute cette zone.
    const vue = this.cameras.main.zoom;
    if (!avant || avant.x !== x || avant.y !== y || dash) session.changement = envoi;
    session.envoyer({ type: "touches", x, y, dash, soin, envoi, largeur: Math.round(this.scale.width / vue), hauteur: Math.round(this.scale.height / vue) });
    session.commandes = { x, y, soin, temps };
  }
  if (session.image) {
    dessinerPartieDistante(this, session.image);
    session.image = null;
  }
  if (this.etatInvite) animerVueInvite(this, x, y, delta);
  animerDecors(this, delta);
}

function dessinerPartieDistante(scene, etat) {
  // Réutilise les images d’une mise à jour à l’autre et ne charge aucune adresse reçue du réseau.
  const deux = etat.joueurs[1];
  const maintenant = performance.now();
  const precedent = scene.etatInvite;
  scene.intervalle = Math.max(16, Math.min(80, maintenant - (scene.reception || maintenant)));
  scene.reception = maintenant;
  scene.etatInvite = etat;
  if (!precedent || deux.aTerre || precedent.joueurs[1].aTerre) scene.joueur.set(deux.x, deux.y);
  if (scene.pvInvite > deux.pv) {
    scene.cameras.main.flash(150, 220, 40, 40);
    scene.cameras.main.shake(150, .012);
  }
  if (scene.dashInvite === 0 && etat.dash > 0) jouerSon(sonDash);
  if (scene.vagueInvite !== etat.vague) sonVague(scene.sound.context, false);
  scene.vagueInvite = etat.vague;
  scene.pvInvite = deux.pv;
  scene.dashInvite = etat.dash;

  if (scene.prairie.texture.key !== etat.sol) scene.prairie.setTexture(etat.sol);
  preparerImagesDuo(scene, etat.images);
  dessinerPilonInvite(scene, etat.pilon);
  for (const dessin of scene.dangersDuo) dessin.clear();
  for (let i = 0; i < etat.dangers.length; i++) {
    const [x, y, profondeur, commandes] = etat.dangers[i];
    if (!scene.dangersDuo[i]) scene.dangersDuo.push(scene.add.graphics());
    const dessin = scene.dangersDuo[i];
    dessin.setPosition(x, y).setDepth(profondeur);
    if (Array.isArray(commandes) && commandes.every(n => typeof n === "boolean" || Number.isFinite(n))) {
      dessin.commandBuffer = commandes;
    }
  }
  document.getElementById("vague").textContent = etat.boss || etat.vague;
  const chrono = document.getElementById("chrono-vague");
  chrono.textContent = etat.chrono;
  chrono.hidden = !etat.chrono;
  afficherExperience(etat);
  dessinerRecharge(scene.indicateurDash, etat.dash);
  afficherDuo(scene, etat.joueurs, etat.secours);
}

function preparerImagesDuo(scene, images) {
  // Part de la dernière position dessinée et réutilise les images sorties du champ.
  const presents = new Set();
  for (const image of images) presents.add(image[0]);
  for (const [id, objet] of scene.objetsDuo) {
    if (presents.has(id)) continue;
    objet.setVisible(false);
    scene.objetsDuo.delete(id);
  }
  // Détache la silhouette avant de réaffecter le dessin à un autre ennemi.
  for (const flash of scene.flashs) {
    if (flash.cible && !flash.cible.visible) {
      flash.image.setVisible(false);
      flash.cible = null;
    }
  }
  const libres = scene.imagesDuo.filter(objet => !objet.visible);
  for (const [id, cle, cadre, x, y, profondeur, sx, gauche, sy = sx, angle = 0, bas = 0,
    ox = .5, oy = .5, alpha = 1, local = 0, flash, effets = 0] of images) {
    if (!scene.textures.exists(cle) || !scene.textures.get(cle).has(cadre)) continue;
    let objet = scene.objetsDuo.get(id);
    if (!objet) {
      objet = libres.pop();
      if (!objet) {
        objet = scene.add.image(x, y, cle);
        scene.imagesDuo.push(objet);
      }
      objet.setPosition(x, y).setVisible(true);
      objet.impactDuo = null;
      scene.objetsDuo.set(id, objet);
    }
    objet.origineX = objet.x;
    objet.origineY = objet.y;
    objet.butX = x;
    objet.butY = y;
    objet.suitInvite = local;
    if (objet.plancheNormale && (objet.plancheNormale !== cle || !(effets & 1))) appliquerGivre(objet, false);
    if ((objet.plancheNormale || objet.texture.key) !== cle) objet.setTexture(cle, cadre);
    else if (objet.frame.name !== cadre) objet.setFrame(cadre);
    if (effets & 1) appliquerGivre(objet, true);
    objet.enFeu = !!(effets & 2);
    objet.cibleMagnetisme = effets >> 2;
    objet.setScale(sx, sy).setRotation(angle).setFlip(!!gauche, !!bas).setOrigin(ox, oy).setAlpha(alpha);
    ajusterProfondeur(objet, profondeur);
    if (Number.isFinite(flash) && objet.impactDuo !== flash) {
      objet.impactDuo = flash;
      eclairerEnnemi(scene, objet);
    }
  }
}

function anticiperPas(scene, x, y, delta, maintenant) {
  // J2 réagit au clavier sans attendre l’aller-retour. J1 reste seul juge des collisions.
  const etat = scene.etatInvite;
  const [un, deux] = etat.joueurs;
  const position = scene.joueur;
  if (deux.aTerre || etat.bloque || etat.enDash) {
    const suivi = deux.aTerre && deux.releve ? un : deux;
    position.set(suivi.x, suivi.y);
    return;
  }
  const duree = Math.min(40, delta);
  const vitesse = etat.vitesse / 1000 / (Math.hypot(x, y) || 1);
  const age = maintenant - scene.reception;
  if (age < 150) {
    position.x += x * vitesse * duree;
    position.y += y * vitesse * duree;
  }
  // Attend que l’hôte ait traité le dernier virage avant de corriger les écarts.
  if (etat.envoi < scene.coop.changement && age < 150 && Math.hypot(position.x - deux.x, position.y - deux.y) < 70) return;
  const avance = age < 150 && Number.isFinite(etat.envoi) ? Math.min(150, Math.max(0, maintenant - etat.envoi - etat.age)) : 0;
  const dx = deux.x + x * vitesse * avance - position.x;
  const dy = deux.y + y * vitesse * avance - position.y;
  const distance = Math.hypot(dx, dy);
  const part = distance > 100 || distance < .5 ? 1 : 1 - Math.exp(-duree / 65);
  position.x += dx * part;
  position.y += dy * part;
}

function etendreSolInvite(scene) {
  // Garde tout l’écran couvert par le sol, même quand la fenêtre change ou que la caméra recule.
  const { width, height } = scene.scale;
  const { zoom } = scene.cameras.main;
  const large = Math.ceil(width / zoom);
  const haut = Math.ceil(height / zoom);
  if (scene.prairie.width === large && scene.prairie.height === haut) return;
  scene.prairie.setSize(large, haut).setPosition((width - large) / 2, (height - haut) / 2);
}

function animerVueInvite(scene, x, y, delta) {
  // Phaser dessine aussi entre les paquets. Le corps et les armes suivent ensemble la caméra locale.
  const maintenant = performance.now();
  const etat = scene.etatInvite;
  const deux = etat.joueurs[1];
  anticiperPas(scene, x, y, delta, maintenant);
  const part = Math.min(1, (maintenant - scene.reception + delta) / scene.intervalle);
  scene.effetsInvite.clear();
  if (etat.ageMagnetisme != null) {
    for (const joueur of etat.joueurs) {
      if (!joueur.aTerre) dessinerMagnetisme(scene, scene.effetsInvite, joueur, etat.ageMagnetisme);
    }
  }
  for (const objet of scene.objetsDuo.values()) {
    if (objet.suitInvite) {
      objet.setPosition(objet.butX + scene.joueur.x - deux.x, objet.butY + scene.joueur.y - deux.y);
    } else {
      objet.x = objet.origineX + (objet.butX - objet.origineX) * part;
      objet.y = objet.origineY + (objet.butY - objet.origineY) * part;
    }
    const cible = etat.joueurs[objet.cibleMagnetisme - 1];
    if (cible) tracerCristalMagnetique(scene, scene.effetsInvite, objet, cible);
    if (objet.enFeu) dessinerBrulure(scene.effetsInvite, objet, maintenant);
  }
  reculerVueInvite(scene, etat.pilon, delta);
  etendreSolInvite(scene);
  positionnerPrairie(scene);
  positionnerReperes(scene, etat.joueurs);
  if (scene.flashs.length) animerFlashs(scene, delta);
}
