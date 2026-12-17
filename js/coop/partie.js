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
  let message = "";
  for (let i = 0; i < 2; i++) {
    const joueur = joueurs[i];
    const moi = scene.coop.hote === (i === 0);
    const nom = "J" + (i + 1);
    const repere = scene.reperes[i];
    const voisins = Math.abs(joueurs[0].x - joueurs[1].x) < 70 && Math.abs(joueurs[0].y - joueurs[1].y) < 25;
    const centre = scene.centreDuo || scene.joueur;
    const margeX = Math.max(0, scene.scale.width / 2 - 46);
    const margeY = Math.max(0, scene.scale.height / 2 - 82);
    const x = Phaser.Math.Clamp(joueur.x, centre.x - margeX, centre.x + margeX);
    const y = Phaser.Math.Clamp(joueur.y - (voisins && i === 1 ? 68 : 44), centre.y - margeY, centre.y + margeY);
    repere.setPosition(x, y).setVisible(!joueur.aTerre || !joueur.releve);
    repere.setText(nom + (moi ? " · Toi" : ""));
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
      message = proche ? "Maintiens F 3 s sans bouger ni subir de dégâts" : "Approche-toi de " + nom + " pour le relever";
    }
  }
  messageDuo.textContent = message;
}

function ouvrirDuo(scene, session) {
  // Les deux navigateurs quittent la liaison avec leur scène de jeu.
  scene.coop = session;
  session.scene = scene;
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
}

function demarrerHote(scene) {
  // Un seul navigateur calcule les vagues et arbitre les coups.
  const session = scene.coop;
  ouvrirDuo(scene, session);
  session.commandes = { x: 0, y: 0, date: 0 };
  session.recevoir = message => {
    // Le premier envoi de commandes indique que la scène distante est prête.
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
    if (horsChamp(objet, scene.cameras.main)) continue;
    let cle = objet.texture.key;
    let image = objet.frame.name;
    let retourne = objet.flipX;
    if (objet === scene.corpsJoueur || objet === scene.autre.corpsJoueur) {
      const pose = objet.posture;
      if (!pose) continue;
      cle = pose.planche;
      image = vuesCorps[pose.vue].ligne * 16 + pose.image;
      retourne = pose.retourne;
    }
    images.push([cle, image, Math.round(objet.x), Math.round(objet.y), objet.depth, objet.scaleX,
      objet.scaleY, objet.rotation, retourne, objet.flipY, objet.originX, objet.originY, objet.alpha]);
  }
  return {
    type: "partie", joueurs, images, dangers, secours: scene.secours, sol: scene.prairie.texture.key,
    niveau: scene.niveau, xp: scene.xp, seuil: scene.seuil, vague: scene.indicateurVague.textContent,
    chrono: scene.chronoVague.hidden ? "" : scene.chronoVague.textContent,
    boss: scene.boss?.hud?.visible ? scene.boss.hudNom.text + " · " + Math.ceil(scene.boss.pv) + " PV" : "",
    dash: scene.autre.indicateurDash.recharge.scaleX,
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
  this.dangersDuo = [];
  this.joueur = new Phaser.Math.Vector2();
  this.cameras.main.startFollow(this.joueur);
  this.prairie = this.add.tileSprite(0, 0, this.scale.width, this.scale.height, solInitial());
  this.prairie.setOrigin(0).setScrollFactor(0).setDepth(-3);
  preparerDecors(this);
  this.vagueInvite = this.pvInvite = this.dashInvite = null;
  this.indicateurDash = creerIndicateurDash(this);
  document.getElementById("actives").replaceChildren();
  document.getElementById("alerte-vague").hidden = true;
  this.afficherRecap = liste => {
    // Affiche le même bilan d’équipe sur les deux ordinateurs.
    liste.textContent = this.coop.bilan || "L’hôte choisit les améliorations du duo.";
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
    if (message.type === "partie") this.coop.image = message;
    if (message.type === "pause") {
      this.coop.image = null;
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
  if (session.fin) return;
  const { x, y } = lireDirection(this.touches);
  const dash = Phaser.Input.Keyboard.JustDown(this.touches.SHIFT);
  const soin = this.touches.F.isDown;
  const avant = session.commandes;
  if (!avant || dash || avant.x !== x || avant.y !== y || avant.soin !== soin || temps - avant.temps >= 100) {
    session.envoyer({ type: "touches", x, y, dash, soin });
    session.commandes = { x, y, soin, temps };
  }
  if (session.image) {
    dessinerPartieDistante(this, session.image);
    session.image = null;
  }
  animerDecors(this, delta);
}

function dessinerPartieDistante(scene, etat) {
  // Réutilise les images d’une mise à jour à l’autre et ne charge aucune adresse reçue du réseau.
  const [un, deux] = etat.joueurs;
  const suivi = deux.aTerre ? un : deux;
  if (scene.pvInvite > deux.pv) scene.cameras.main.flash(150, 220, 40, 40);
  if (scene.dashInvite === 1 && etat.dash < 1) jouerSon(sonDash);
  if (scene.vagueInvite !== etat.vague) sonVague(scene.sound.context, false);
  scene.vagueInvite = etat.vague;
  scene.pvInvite = deux.pv;
  scene.dashInvite = etat.dash;
  scene.joueur.set(suivi.x, suivi.y);
  if (scene.prairie.texture.key !== etat.sol) scene.prairie.setTexture(etat.sol);
  if (scene.prairie.width !== scene.scale.width || scene.prairie.height !== scene.scale.height) {
    scene.prairie.setSize(scene.scale.width, scene.scale.height);
  }
  positionnerPrairie(scene);
  let nombre = 0;
  for (const [cle, cadre, x, y, profondeur, sx, sy, angle, gauche, bas, ox, oy, alpha] of etat.images) {
    if (!scene.textures.exists(cle) || !scene.textures.get(cle).has(cadre)) continue;
    if (!scene.imagesDuo[nombre]) scene.imagesDuo.push(scene.add.image(0, 0, cle));
    const objet = scene.imagesDuo[nombre++];
    objet.setTexture(cle, cadre).setPosition(x, y).setScale(sx, sy).setRotation(angle);
    objet.setFlip(gauche, bas).setOrigin(ox, oy).setAlpha(alpha).setVisible(true);
    ajusterProfondeur(objet, profondeur);
  }
  for (let i = nombre; i < scene.imagesDuo.length; i++) scene.imagesDuo[i].setVisible(false);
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
  scene.indicateurDash.setPosition(scene.scale.width - 16, scene.scale.height - 36);
  dessinerRecharge(scene.indicateurDash, etat.dash);
  afficherDuo(scene, etat.joueurs, etat.secours);
}
