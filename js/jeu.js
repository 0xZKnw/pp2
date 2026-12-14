function create() {
  // Crée le joueur et prépare les commandes du jeu et du menu.
  creerSprites(this);
  this.joueur = this.add.image(480, 270, "joueur");
  this.armeVisible = this.add.image(480, 270, "pistolet");
  this.armeVisible.setOrigin(-0.2, 0.5).setVisible(false);
  this.touches = this.input.keyboard.addKeys("Z,Q,S,D,UP,LEFT,DOWN,RIGHT,SHIFT");
  this.rechargeDash = 4000; // En millisecondes.
  this.prochainDash = 0;
  this.dashRestant = 0;
  this.bulleDash = this.add.graphics();
  this.bulleDash.setPosition(this.scale.width - 36, this.scale.height - 36);
  this.bulleDash.setScrollFactor(0);
  creerInventaire(this);
  this.events.on("postupdate", () => {
    // Place l’arme après le déplacement du personnage, même pendant le dash.
    if (!this.curseur || this.arme === epee) {
      this.armeVisible.setVisible(false);
      return;
    }
    const dx = this.curseur.x - this.joueur.x;
    const dy = this.curseur.y - this.joueur.y;
    this.armeVisible.setVisible(true);
    this.armeVisible.setPosition(this.joueur.x, this.joueur.y);
    this.armeVisible.setFlipY(dx < 0);
    this.armeVisible.rotation = Math.atan2(dy, dx);
  });
  this.input.on("pointermove", (curseur) => {
    // Attend le premier mouvement pour éviter de viser le coin par défaut.
    this.curseur = curseur;
  });
  this.competences = [];
  const ouvrir = document.querySelector("#ouvrir");
  const menu = document.querySelector("dialog");
  const liste = document.querySelector("#choix");
  ouvrir.disabled = false;
  ouvrir.onclick = () => {
    // Met le jeu en pause et affiche les choix conservés ou un nouveau tirage.
    if (menu.open) {
      return;
    }
    if (liste.childElementCount === 0) {
      const choix = tirerCompetences(this.joueur.arme, this.competences);
      for (const competence of choix) {
        const bouton = document.createElement("button");
        const titre = document.createElement("strong");
        titre.style.color = competence.rarete.couleur;
        titre.textContent = competence.nom + " · " + competence.rarete.nom;
        bouton.append(titre, competence.effet);
        bouton.onclick = () => {
          // Applique le choix et met à jour le nombre de compétences acquises.
          this.competences.push(competence.nom);
          if (competence.nom === "Petit gabarit") {
            this.joueur.setScale(0.75);
          }
          liste.replaceChildren();
          menu.close();
          ouvrir.textContent = "Compétences (C) · " + this.competences.length;
          ouvrir.disabled = true;
          for (const universelle of universelles) {
            if (!this.competences.includes(universelle.nom)) {
              ouvrir.disabled = false;
              break;
            }
          }
        };
        liste.append(bouton);
      }
    }
    this.scene.pause();
    menu.showModal();
  };
  menu.onclose = () => {
    // Relance le jeu à la fermeture du menu, même sans sélection.
    this.scene.resume();
  };
  this.input.keyboard.on("keydown-C", () => {
    // Utilise le même bouton pour ouvrir le menu au clavier.
    ouvrir.click();
  });
}

function creerInventaire(scene) {
  // Affiche les trois emplacements et équipe la première arme.
  const armes = [epee, pistolet, mitraillette];
  const etiquettes = [];
  let x = 16;
  for (let i = 0; i < armes.length; i++) {
    const texte = (i + 1) + "     " + armes[i].nom;
    const etiquette = scene.add.text(x, scene.scale.height - 44, texte, {
      fontFamily: "monospace", fontSize: "16px", padding: { x: 10, y: 6 },
    });
    etiquette.setScrollFactor(0).setDepth(10);
    const icone = scene.add.image(x + 38, etiquette.y + 14, armes[i].id);
    icone.setDisplaySize(26, 12).setDepth(11).setScrollFactor(0);
    etiquettes.push(etiquette);
    x += etiquette.width + 6;
  }

  function equiper(index) {
    // Remplace le rythme de l’ancienne arme et souligne le choix actif.
    if (scene.arme === armes[index]) {
      return;
    }
    if (scene.minuteurAttaque) {
      scene.minuteurAttaque.remove();
    }
    scene.arme = armes[index];
    scene.joueur.arme = scene.arme.id;
    scene.armeVisible.setTexture(scene.arme.id);
    for (let i = 0; i < etiquettes.length; i++) {
      if (i === index) {
        etiquettes[i].setBackgroundColor("#ffc568").setColor("#191919");
      } else {
        etiquettes[i].setBackgroundColor("#191919").setColor("#bcbcbc");
      }
    }
    scene.minuteurAttaque = scene.time.addEvent({
      delay: scene.arme.delai,
      loop: true,
      callback: attaquer,
      callbackScope: scene,
    });
  }

  equiper(0);
  scene.input.keyboard.on("keydown", (touche) => {
    // Utilise la position physique des touches, y compris sur un clavier AZERTY.
    for (let i = 0; i < armes.length; i++) {
      const numero = i + 1;
      if (touche.code === "Digit" + numero || touche.code === "Numpad" + numero) {
        equiper(i);
      }
    }
  });
}

function attaquer() {
  // Calcule la direction du curseur et la transmet à l’arme active.
  const curseur = this.curseur;
  if (!curseur) {
    return;
  }
  const joueur = this.joueur;
  const dx = curseur.x - joueur.x;
  const dy = curseur.y - joueur.y;
  const distance = Math.hypot(dx, dy);
  if (distance === 0) {
    return;
  }

  this.arme.attaquer(this, dx / distance, dy / distance);
}

function dessinerRecharge(bulle, progression) {
  // Dessine la recharge et efface l’anneau quand le dash est prêt.
  bulle.clear();
  if (progression >= 1) {
    return;
  }

  for (let i = 0; i < 36; i++) {
    const angle = (i / 36) * 2 * Math.PI - Math.PI / 2;
    const x = Math.round(6 * Math.cos(angle)) * 3;
    const y = Math.round(6 * Math.sin(angle)) * 3;
    if (i / 36 < progression) {
      bulle.fillStyle(0x80f8ef);
    } else {
      bulle.fillStyle(0x64688f);
    }
    bulle.fillRect(x, y, 3, 3);
  }
}

function update(temps, delta) {
  // Déplace le joueur selon les touches, ses compétences et le temps écoulé.
  const touches = this.touches;
  let x = 0;
  let y = 0;
  if (touches.D.isDown || touches.RIGHT.isDown) {
    x++;
  }
  if (touches.Q.isDown || touches.LEFT.isDown) {
    x--;
  }
  if (touches.S.isDown || touches.DOWN.isDown) {
    y++;
  }
  if (touches.Z.isDown || touches.UP.isDown) {
    y--;
  }
  if (Phaser.Input.Keyboard.JustDown(touches.SHIFT) && (x !== 0 || y !== 0) && temps >= this.prochainDash) {
    this.dashX = x;
    this.dashY = y;
    this.dashRestant = 120;
    this.prochainDash = temps + this.rechargeDash;
  }

  const progression = 1 - (this.prochainDash - temps) / this.rechargeDash;
  dessinerRecharge(this.bulleDash, progression);

  if (x === 0 && y === 0 && this.dashRestant <= 0) {
    return;
  }

  const joueur = this.joueur;
  const largeur = this.scale.width;
  const hauteur = this.scale.height;
  let vitesse = 240;
  if (this.competences.includes("Sprint")) {
    vitesse *= 1.15;
  }
  if (x !== 0 && y !== 0 && this.competences.includes("Pas croisé")) {
    vitesse *= 1.25;
  }
  const distanceAuBord = Math.min(joueur.x, joueur.y, largeur - joueur.x, hauteur - joueur.y);
  if (distanceAuBord < 80 && this.competences.includes("Échappée")) {
    vitesse *= 1.4;
  }

  let distance = (vitesse * delta) / 1000;
  if (this.dashRestant > 0) {
    // On garde la direction de départ et on avance de 1 pixel par milliseconde.
    x = this.dashX;
    y = this.dashY;
    distance = Math.min(delta, this.dashRestant);
    this.dashRestant -= distance;
  }

  // La division évite de gagner de la vitesse en diagonale.
  const pas = distance / Math.hypot(x, y);
  const prochainX = joueur.x + x * pas;
  const prochainY = joueur.y + y * pas;
  if (this.competences.includes("Passe-muraille")) {
    joueur.x = Phaser.Math.Wrap(prochainX, 0, largeur);
    joueur.y = Phaser.Math.Wrap(prochainY, 0, hauteur);
  } else {
    const bord = joueur.displayWidth / 2;
    joueur.x = Phaser.Math.Clamp(prochainX, bord, largeur - bord);
    joueur.y = Phaser.Math.Clamp(prochainY, bord, hauteur - bord);
  }
}

if (window.Phaser) {
  new Phaser.Game({
    type: Phaser.CANVAS,
    pixelArt: true,
    parent: "jeu",
    width: 960,
    height: 540,
    backgroundColor: "#252525",
    scene: { create, update },
  });
} else {
  document.querySelector("#ouvrir").textContent = "Phaser indisponible. Vérifiez votre connexion et rechargez la page.";
}
