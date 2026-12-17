// Suite du combat d’Anubis : sa fausse mort, son titre de défaite qu’il tranche, puis la poursuite sur le Sphinx.
// Pendant la poursuite, boss.sphinx.y est la ligne du bas de son corps dans le monde. Tout s’y accroche.
const ANUBIS_FAUX = { genou: 1350, titre: 2800, regard: 4700, reveil: 5050, charge: 5450, coupe: 6350, bond: 7800, fin: 8500 };
const SPHINX_VENUE = { gauche: 1500, droite: 2150, corps: 2750, arret: 3750, piques: 4000, yeux: 4300, anubis: 4600, cri: 5100, fin: 6500 };
const SPHINX_CHUTE = { fissure: 500, arret: 2600, tete: 3000, sol: 3620, cri: 4500, plonge: 5500 };
const SPHINX_DUREE = 45000;
const SPHINX_PLEINE_VITESSE = 30000; // À partir de là, il court aussi vite que le joueur.
const SPHINX_FOULEE = 210; // Distance parcourue pendant un cycle complet des deux pattes.
const SPHINX_PATTES = [-92, -116]; // Hauteur de chaque patte par rapport au bas du corps.
// Heure de chaque attaque. Elles s’espacent quand le Sphinx atteint la vitesse du joueur.
const SPHINX_ATTAQUES = [
  [1500, "ankh"], [4200, "ankh"], [6800, "eventail"], [9600, "colonnes"], [12800, "ankh"], [14500, "ankh"],
  [16800, "eventail"], [19800, "colonnes"], [23000, "ankhs"], [25600, "eventail"], [28500, "colonnes"],
  [32200, "ankh"], [35000, "eventail"], [38200, "ankh"], [41200, "colonnes"],
];

function commencerFausseMort(scene, boss) {
  // Vide le combat : il tombe à genoux comme un boss vaincu.
  changerEtatAnubis(scene, boss, "fausseMort", true);
  boss.solide = false;
  boss.hauteurSaut = 0;
  boss.gel = 200;
  boss.eclair = 0.8;
  boss.frappeTemps = BOSS_ECLAIR_COUP;
  dissiperVagues(scene, boss);
  viderCombat(scene.projectiles);
  scene.cameras.main.shake(400, 0.016);
  scene.sonCombat?.("anubisChute");
}

function avancerFausseMort(scene, boss, delta) {
  // Le désert le croit mort. Le titre s’affiche, puis Anubis se relève et le fend d’un coup de bâton.
  const t = boss.etatTemps;
  const pieds = boss.y + ANUBIS_PIEDS;
  // La pointe du bâton monte avec le geste, de la position à genoux jusqu’au bras tendu.
  const leve = part(t, ANUBIS_FAUX.reveil + 560, ANUBIS_FAUX.reveil + 1080);
  const pointe = { x: boss.x + boss.sens * (82 - 46 * leve), y: pieds - 272 - 88 * leve };
  boss.cadre = { x: boss.x, y: pieds - scene.scale.height * 0.22, lenteur: 420 };
  boss.voileCouleur = ANUBIS_NUIT;
  boss.voileOpacite = t < ANUBIS_FAUX.coupe
    ? 0.22 * part(t, 900, 2300) + 0.45 * part(t, ANUBIS_FAUX.regard, ANUBIS_FAUX.charge)
    : 0.67 * (1 - part(t, ANUBIS_FAUX.coupe, ANUBIS_FAUX.bond));
  for (let i = 0; i < 3; i++) {
    if (passeInstant(t, delta, 500 + i * 420)) boss.ankhs[i].eteint = true;
    if (passeInstant(t, delta, ANUBIS_FAUX.regard + 260 + i * 170)) allumerAnkh(scene, boss, i);
  }
  boss.ankhsMode = t > 900 && t < ANUBIS_FAUX.reveil ? "bas" : "tete";
  if (t >= ANUBIS_FAUX.reveil) boss.ankhsMode = "large";
  if (passeInstant(t, delta, ANUBIS_FAUX.genou)) {
    // Son genou heurte le sol.
    scene.cameras.main.shake(260, 0.01);
    ondeAnubis(boss, boss.x, pieds, 260, 520, 0xd99a50);
    semerGrains(boss, boss.x, pieds, 34, { force: 260, duree: 900, taille: 8 });
  }
  if (passeInstant(t, delta, 2250)) scene.tweens.add({ targets: boss.hud, alpha: 0, duration: 420 });
  if (passeInstant(t, delta, ANUBIS_FAUX.titre)) ecrireTitreAnubis(scene, boss);
  if (t < ANUBIS_FAUX.reveil) poserAnubis(boss, "agonie", t);
  if (passeInstant(t, delta, ANUBIS_FAUX.regard)) {
    scene.sonCombat?.("anubisGrogne");
    trancher(boss, boss.x + boss.sens * 50, pieds - 168, 0, 210, 620, 9);
  }
  if (t >= ANUBIS_FAUX.reveil && t < ANUBIS_FAUX.bond) {
    const geste = t - ANUBIS_FAUX.reveil;
    poserAnubis(boss, geste < 1300 ? "reveil" : "cielTenu", geste < 1300 ? geste : geste - 1300);
    boss.jitterX = t < ANUBIS_FAUX.coupe ? Math.round(Math.sin(t / 17) * 2) : 0;
  }
  if (passeInstant(t, delta, ANUBIS_FAUX.reveil)) {
    // Ses effets passent devant le titre, qui appartient pourtant à l’interface.
    boss.bras.setDepth(18.5);
    boss.calqueGrains.setDepth(18.6);
    boss.calqueLames.setDepth(18.7);
  }
  if (passeInstant(t, delta, ANUBIS_FAUX.charge)) scene.sonCombat?.("anubisCharge");
  if (t > ANUBIS_FAUX.charge && t < ANUBIS_FAUX.coupe + 900) {
    dessinerSoleilBaton(boss, pointe.x, pointe.y, part(t, ANUBIS_FAUX.charge, ANUBIS_FAUX.coupe) * (1 - part(t, ANUBIS_FAUX.coupe + 500, ANUBIS_FAUX.coupe + 900)), t);
  }
  if (passeInstant(t, delta, ANUBIS_FAUX.coupe)) trancherTitre(scene, boss, pointe);
  if (passeInstant(t, delta, ANUBIS_FAUX.coupe + 260)) scene.sonCombat?.("anubisCri");
  for (const retard of [300, 620, 940]) {
    if (passeInstant(t, delta, ANUBIS_FAUX.coupe + retard)) {
      ondeAnubis(boss, boss.x, pieds - 240, 560, 620, 0xffc04a, 1);
      scene.cameras.main.shake(260, 0.008);
    }
  }
  if (t < ANUBIS_FAUX.bond) return;
  const saut = t - ANUBIS_FAUX.bond;
  poserAnubis(boss, "bond", saut);
  boss.hauteurSaut = 1500 * Math.pow(part(saut, 440, 700), 1.4);
  if (passeInstant(saut, delta, 440)) {
    // Il quitte l’écran d’un bond.
    scene.sonCombat?.("anubisBond");
    scene.cameras.main.shake(300, 0.014);
    ondeAnubis(boss, boss.x, pieds, 420, 620);
    briserPierre(scene, boss, boss.x, pieds, 8, 340);
  }
  if (t >= ANUBIS_FAUX.fin) commencerVenueSphinx(scene, boss);
}

function ecrireTitreAnubis(scene, boss) {
  // Affiche le même titre que pour les autres boss vaincus, mais le garde jusqu’au coup de bâton.
  const { width: largeur, height: hauteur } = scene.scale;
  const taille = Math.max(34, Math.min(68, largeur * 0.065));
  boss.titre = scene.add.text(largeur / 2, hauteurTitreAnubis(hauteur), "ANUBIS VAINCU !", {
    font: taille + 'px "Jersey 10", monospace', color: "#ffe6a8", stroke: "#2a1626", strokeThickness: 8,
  }).setOrigin(0.5).setScrollFactor(0).setDepth(18).setAlpha(0).setScale(0.8);
  scene.tweens.add({ targets: boss.titre, alpha: 1, scale: 1, duration: 240, ease: "Back.easeOut" });
}

function hauteurTitreAnubis(hauteur) {
  // Place le titre juste au-dessus du bâton tendu, même sur un écran bas.
  return Math.max(70, Math.min(hauteur * 0.2, hauteur * 0.72 - 450));
}

function trancherTitre(scene, boss, pointe) {
  // Le rayon de son bâton traverse l’écran et fend le titre en deux morceaux qui tombent.
  const { width: largeur, height: hauteur } = scene.scale;
  const titre = boss.titre;
  const source = titre.canvas;
  const coupe = Math.round(source.width / 2 + boss.sens * 36);
  // Les deux moitiés partagent le même bord brisé.
  const bord = [];
  for (let y = 0; y <= source.height + 8; y += 8) bord.push([coupe + (Math.floor(y / 8) % 2 ? 7 : -7) + Math.round(Math.random() * 4), y]);
  for (const cote of [-1, 1]) {
    const cle = "titre-anubis" + cote;
    if (scene.textures.exists(cle)) scene.textures.remove(cle);
    const pinceau = scene.textures.createCanvas(cle, source.width, source.height).getContext();
    pinceau.beginPath();
    pinceau.moveTo(cote < 0 ? 0 : source.width, 0);
    for (const [x, y] of bord) pinceau.lineTo(x, y);
    pinceau.lineTo(cote < 0 ? 0 : source.width, source.height + 8);
    pinceau.clip();
    pinceau.drawImage(source, 0, 0);
    const moitie = scene.add.image(titre.x, titre.y, cle).setScrollFactor(0).setDepth(18);
    scene.tweens.chain({
      targets: moitie,
      tweens: [
        { x: titre.x + cote * 34, rotation: cote * 0.1, duration: 170, ease: "Cubic.easeOut" },
        { x: titre.x + cote * 64, rotation: cote * 0.16, duration: 420 },
        { x: titre.x + cote * 230, y: hauteur + 160, rotation: cote * 1.5, duration: 760, ease: "Quad.easeIn" },
      ],
      onComplete() {
        // Le morceau est tombé sous l’écran.
        moitie.destroy();
      },
    });
  }
  titre.destroy();
  boss.titre = null;
  boss.gel = 130;
  boss.eclair = 1;
  creerRayonAnubis(boss, pointe.x, pointe.y, -Math.PI / 2, { annonce: 0, duree: 620, largeur: 58, longueur: hauteur });
  fendreVitre(boss, largeur / 2 + boss.sens * 36, titre.y);
  scene.cameras.main.shake(620, 0.022);
  semerGrains(boss, pointe.x, boss.centre.y - hauteur / 2 + titre.y, 90, { couleurs: ANUBIS_BRAISES, force: 620, duree: 1100, taille: 9, gravite: 500, etendue: 30 });
  scene.sonCombat?.("anubisFend");
}

function vueSphinx(scene) {
  // Donne le recul de la caméra et la partie du désert visible : il faut voir Anubis en entier et garder de la place pour esquiver.
  const { width, height } = scene.scale;
  const zoom = Math.max(0.55, Math.min(1, height / 1080, width / 560));
  return { zoom, largeur: width / zoom, hauteur: height / zoom };
}

function commencerVenueSphinx(scene, boss) {
  // Cache Anubis et prépare toutes les pièces du Sphinx au-dessus de l’écran.
  changerEtatAnubis(scene, boss, "venueSphinx", true);
  const { largeur, hauteur } = vueSphinx(scene);
  boss.sprite.setVisible(false);
  for (const ankh of boss.ankhs) ankh.image.setVisible(false);
  boss.hauteurSaut = 0;
  boss.jitterX = 0;
  boss.rayons.length = 0;
  boss.calqueGrains.setDepth(4);
  boss.bras.setDepth(5);
  boss.calqueLames.setDepth(6);
  const joueur = scene.joueur;
  const base = Math.max(340, Math.min(470, hauteur * 0.42));
  const bord = Math.min(235, largeur * 0.17);
  const sphinx = {
    base, x: joueur.x, y: joueur.y - hauteur * 0.78 + base, chute: 1, chuteTete: 0, pattes: [-900, -900], piques: 1,
    distance: 0, secousse: 0, trace: 0,
    demi: largeur / 2 - bord - 36, bord: largeur / 2 - bord,
    image: (cle, cadre, profondeur, echelle) => scene.add.image(0, -9999, cle, cadre).setOrigin(0.5, 0).setScale(echelle).setDepth(profondeur),
  };
  boss.sphinx = sphinx;
  // La barre de vie vide laisse sa place aux trois ankhs, qui apparaîtront avec lui.
  boss.hud.setVisible(false);
  // Le nom de la vague cacherait la tête d’Anubis.
  scene.indicateurVague.style.visibility = "hidden";
  sphinx.corps = [0];
  // Sur un très grand écran, des copies en miroir prolongent son corps de chaque côté.
  for (let i = 1; i * 2000 - 1000 < largeur / 2; i++) sphinx.corps.push(-i, i);
  sphinx.corps = sphinx.corps.map((rang) => ({ rang, objet: sphinx.image("sphinx-corps", 0, 2, 4).setFlipX(rang % 2 !== 0) }));
  sphinx.dents = [];
  const nombre = Math.ceil((sphinx.bord + 40) / 80);
  for (let i = -nombre; i <= nombre; i++) {
    sphinx.dents.push({ x: i * 80, chute: 0, objet: sphinx.image("sphinx-piques", (i + nombre + 2) % 25, 1.8, 4) });
  }
  sphinx.images = [0, 1].map((cote) => sphinx.image("sphinx-patte", cote, 1.9, 4).setOrigin(cote ? 0 : 1, 0));
  sphinx.tete = sphinx.image("sphinx-tete", 0, 2.1, 6);
}

function placerSphinx(boss) {
  // Replace chaque pièce selon la ligne du corps, le pas en cours et les secousses.
  const sphinx = boss.sphinx;
  const bas = sphinx.y - sphinx.chute * 760 + Math.round(sphinx.secousse);
  const { largeur } = vueSphinx(boss.scene);
  // L’ombre du géant couvre le sol sous son ventre.
  const ombre = 1 - sphinx.chute;
  if (ombre > 0) {
    boss.ombre.fillStyle(0x261030, 0.42 * ombre);
    boss.ombre.fillRect(sphinx.x - largeur, sphinx.y - 700, largeur * 2, 800);
    boss.ombre.fillStyle(0x261030, 0.2 * ombre);
    boss.ombre.fillRect(sphinx.x - largeur, sphinx.y + 100, largeur * 2, 36);
  }
  for (const { rang, objet } of sphinx.corps) objet.setPosition(sphinx.x + rang * 2000, bas - 664);
  for (const dent of sphinx.dents) {
    if (dent.objet.active) dent.objet.setPosition(sphinx.x + dent.x, bas - 14 - 120 * sphinx.piques);
  }
  for (const cote of [0, 1]) {
    const sens = cote ? 1 : -1;
    const { pas, leve } = pasSphinx(sphinx, cote);
    const x = sphinx.x + sens * (sphinx.bord - 14);
    const y = Math.round(sphinx.y + SPHINX_PATTES[cote] + pas + sphinx.pattes[cote]);
    boss.ombre.fillStyle(0x1c0c26, 0.3);
    if (sphinx.pattes[cote] > -700) boss.ombre.fillEllipse(x + sens * 150, y + 452 - sphinx.pattes[cote], 330, 70);
    sphinx.images[cote].setPosition(x, Math.round(y - 34 * leve));
  }
  if (!sphinx.teteTombee) sphinx.tete.setPosition(sphinx.x, bas - 260);
}

function pasSphinx(sphinx, cote) {
  // Une patte reste plantée dans le sable pendant que l’autre passe devant.
  const cycle = (sphinx.distance / SPHINX_FOULEE + cote * 0.5) % 1;
  const amplitude = SPHINX_FOULEE * 0.3;
  if (cycle < 0.6) return { pas: amplitude - cycle * SPHINX_FOULEE, leve: 0, cycle };
  const p = (cycle - 0.6) / 0.4;
  return { pas: -amplitude + 2 * amplitude * adoucir(p), leve: Math.sin(Math.PI * p), cycle };
}

function frapperPatte(scene, boss, cote, force) {
  // Une patte s’écrase au sol : l’écran tremble et le sable gicle.
  const sphinx = boss.sphinx;
  const sens = cote ? 1 : -1;
  const x = sphinx.x + sens * (sphinx.bord + 110);
  const y = sphinx.y + SPHINX_PATTES[cote] + 440;
  scene.cameras.main.shake(130 + 260 * force, 0.004 + 0.016 * force);
  scene.sonCombat?.("anubisPas");
  for (let i = -1; i <= 1; i++) semerGrains(boss, x + i * 100, y, 8 + Math.round(14 * force), { force: 200 + 260 * force, duree: 800, taille: 9, etendue: 30 });
  if (force > 0.5) ondeAnubis(boss, x, y, 420, 620, 0xe8b468);
}

function avancerVenueSphinx(scene, boss, delta) {
  // Le sol tremble, deux pattes s’abattent aux bords de l’écran, puis le corps bouche tout le haut.
  const t = boss.etatTemps;
  const sphinx = boss.sphinx;
  const { largeur, hauteur, zoom } = vueSphinx(scene);
  // L’écran descend pour voir les pattes s’abattre, remonte avec le corps, puis s’élève vers Anubis.
  const bas = 470 * (1 - adoucir(part(t, SPHINX_VENUE.corps + 250, SPHINX_VENUE.arret + 200)));
  const haut = 120 * (adoucir(part(t, SPHINX_VENUE.yeux, SPHINX_VENUE.anubis)) - adoucir(part(t, SPHINX_VENUE.fin - 600, SPHINX_VENUE.fin)));
  boss.cadre = { x: sphinx.x, y: sphinx.y - sphinx.base + hauteur / 2 + bas - haut, lenteur: t < 900 ? 260 : 70, zoom };
  for (const [instant, force] of [[150, 0.004], [650, 0.007], [1100, 0.01]]) {
    if (passeInstant(t, delta, instant)) {
      scene.cameras.main.shake(480, force);
      scene.sonCombat?.("anubisPas");
    }
  }
  // Du sable tombe du haut de l’écran avant l’arrivée du géant.
  if (t < SPHINX_VENUE.arret && Math.random() < delta / 20) {
    semerGrains(boss, boss.centre.x + (Math.random() - 0.5) * largeur, boss.centre.y - hauteur / 2, 3, { force: 60, gravite: 900, duree: 1200, taille: 8, etendue: 60 });
  }
  for (const [cote, instant] of [[0, SPHINX_VENUE.gauche], [1, SPHINX_VENUE.droite]]) {
    sphinx.pattes[cote] = -900 * (1 - Math.pow(part(t, instant - 240, instant), 2));
    if (passeInstant(t, delta, instant)) frapperPatte(scene, boss, cote, 1);
  }
  const glisse = part(t, SPHINX_VENUE.corps, SPHINX_VENUE.arret);
  sphinx.chute = 1 - (1 - Math.pow(1 - glisse, 2.4));
  sphinx.secousse = glisse > 0 && glisse < 1 ? Math.sin(t / 22) * 4 : 0;
  if (passeInstant(t, delta, SPHINX_VENUE.corps)) {
    scene.sonCombat?.("anubisRompt");
    scene.cameras.main.shake(1000, 0.008);
  }
  if (passeInstant(t, delta, SPHINX_VENUE.arret)) {
    scene.cameras.main.shake(320, 0.016);
    scene.sonCombat?.("anubisImpact");
    for (let i = -4; i <= 4; i++) semerGrains(boss, sphinx.x + i * sphinx.demi / 4, sphinx.y + 20, 12, { force: 260, angle: Math.PI / 2, ouverture: 2, duree: 900, taille: 9 });
  }
  // Les piques jaillissent de dessous son ventre.
  const sortie = part(t, SPHINX_VENUE.piques, SPHINX_VENUE.piques + 150);
  sphinx.piques = 1 - sortie - 0.12 * Math.sin(Math.PI * part(t, SPHINX_VENUE.piques + 100, SPHINX_VENUE.piques + 300));
  if (passeInstant(t, delta, SPHINX_VENUE.piques)) {
    scene.sonCombat?.("anubisTranche");
    scene.cameras.main.shake(200, 0.01);
  }
  if (passeInstant(t, delta, SPHINX_VENUE.yeux)) {
    sphinx.tete.setFrame(1);
    boss.eclair = 0.3;
    for (const cote of [-1, 1]) trancher(boss, sphinx.x + cote * 42, sphinx.y - 160, 0, 190, 520, 10);
    scene.sonCombat?.("anubisAnkh");
  }
  if (t >= SPHINX_VENUE.anubis) poserAnubisSurSphinx(scene, boss, t - SPHINX_VENUE.anubis, delta);
  placerSphinx(boss);
  if (t < SPHINX_VENUE.fin) return;
  changerEtatAnubis(scene, boss, "poursuite", false);
  boss.rangAttaque = 0;
  boss.attaqueSphinx = null;
  boss.avance = 0;
  boss.poussee = 0;
}

function poserAnubisSurSphinx(scene, boss, temps, delta) {
  // Anubis retombe sur la tête du Sphinx, les veines brûlantes, et pousse son cri.
  const sphinx = boss.sphinx;
  if (passeInstant(temps, delta, 0)) {
    boss.sprite.setVisible(true).setDepth(2.3);
    boss.masque.setDepth(2.35);
    boss.sansOmbre = true;
    boss.sens = 1;
    boss.ankhsMode = "orbite";
    for (const ankh of boss.ankhs) {
      ankh.image.setVisible(true);
      ankh.pose = false;
    }
  }
  accrocherAnubis(boss);
  boss.hauteurSaut = 900 * (1 - Math.pow(part(temps, 0, 320), 2));
  if (passeInstant(temps, delta, 320)) {
    scene.cameras.main.shake(320, 0.014);
    scene.sonCombat?.("anubisPose");
    ondeAnubis(boss, boss.x, boss.y + ANUBIS_PIEDS, 300, 480);
    semerGrains(boss, boss.x, boss.y + ANUBIS_PIEDS, 40, { force: 360, duree: 700 });
  }
  const cri = temps - (SPHINX_VENUE.cri - SPHINX_VENUE.anubis);
  poserAnubis(boss, cri > 0 && cri < 1000 ? "armeTenue" : "rage", temps);
  if (passeInstant(cri, delta, 0)) {
    scene.sonCombat?.("anubisCri");
    passerHudAuxAnkhs(scene, boss);
  }
  for (const retard of [60, 340, 620]) {
    if (passeInstant(cri, delta, retard)) {
      ondeAnubis(boss, boss.x, sphinx.y - 400, 620, 620, 0xff8a2e, 1);
      scene.cameras.main.shake(260, 0.009);
    }
  }
}

function accrocherAnubis(boss) {
  // Garde ses pieds sur la tête du Sphinx, même quand elle tremble.
  boss.x = boss.sphinx.x;
  boss.y = boss.sphinx.y - 234 - ANUBIS_PIEDS + Math.round(boss.sphinx.secousse);
}

function vitesseSphinx(temps, vitesseJoueur) {
  // Accélère doucement pendant trente secondes, puis court exactement à la vitesse du joueur.
  const depart = 70 * adoucir(temps / 2500);
  const marche = depart + 85 * part(temps, 2500, SPHINX_PLEINE_VITESSE - 2500);
  return marche + (vitesseJoueur - marche) * adoucir(part(temps, SPHINX_PLEINE_VITESSE - 2500, SPHINX_PLEINE_VITESSE));
}

function avancerPoursuiteSphinx(scene, boss, delta, temps) {
  // Fait descendre le mur vivant, ses pas et l’écran. Le joueur doit fuir vers le bas en esquivant.
  const t = boss.etatTemps;
  const sphinx = boss.sphinx;
  const vitesseJoueur = 240 * (1 + 0.15 * (scene.competences.Sprint || 0));
  boss.avance = vitesseSphinx(t, vitesseJoueur);
  boss.hudTemps = 1 - t / SPHINX_DUREE;
  marcherSphinx(scene, boss, delta);
  accrocherAnubis(boss);
  const { hauteur, zoom } = vueSphinx(scene);
  boss.cadre = { x: sphinx.x, y: sphinx.y - sphinx.base + hauteur / 2, lenteur: 0, zoom };
  boss.sens = scene.joueur.x < boss.x ? -1 : 1;
  // Des traits de vitesse annoncent l’accélération finale.
  boss.traits = 0.35 * part(t, SPHINX_PLEINE_VITESSE - 1500, SPHINX_PLEINE_VITESSE + 500);
  if (passeInstant(t, delta, SPHINX_PLEINE_VITESSE - 2500)) {
    scene.sonCombat?.("anubisCri");
    scene.cameras.main.shake(700, 0.012);
    sphinx.tete.setFrame(2);
    briserPierre(scene, boss, sphinx.x, sphinx.y - 150, 12, 380);
  }
  avancerAttaquesSphinx(scene, boss, delta);
  retenirDevantSphinx(scene, boss, delta, temps);
  placerSphinx(boss);
  if (t >= SPHINX_DUREE) {
    changerEtatAnubis(scene, boss, "effondrement", true);
    dissiperVagues(scene, boss);
    boss.rayons.length = 0;
  }
}

function marcherSphinx(scene, boss, delta) {
  // Avance le corps et fait trembler le sol à chaque patte posée.
  const sphinx = boss.sphinx;
  const pas = boss.avance * delta / 1000;
  const avant = [0, 1].map((cote) => pasSphinx(sphinx, cote).cycle);
  sphinx.y += pas;
  sphinx.distance += pas;
  for (const cote of [0, 1]) {
    if (pasSphinx(sphinx, cote).cycle < avant[cote]) {
      frapperPatte(scene, boss, cote, 0.12 + 0.3 * part(boss.avance, 70, 240));
      sphinx.choc = 1;
    }
  }
  sphinx.choc = (sphinx.choc || 0) * Math.exp(-delta / 90);
  sphinx.secousse = 8 * sphinx.choc;
  // Son ventre racle le sable.
  if (boss.avance > 20 && Math.random() < delta / 26) {
    semerGrains(boss, sphinx.x + (Math.random() - 0.5) * 2 * sphinx.demi, sphinx.y + 24, 2, { force: 120, angle: Math.PI / 2, ouverture: 2.4, duree: 500 });
  }
}

function retenirDevantSphinx(scene, boss, delta, temps) {
  // Bloque le joueur entre les deux pattes et le bas de l’écran. Les piques blessent puis repoussent vers le bas.
  const joueur = scene.joueur;
  const sphinx = boss.sphinx;
  const { hauteur, zoom } = vueSphinx(scene);
  const bas = sphinx.y - sphinx.base + hauteur - (scene.scale.width <= 700 ? 285 : 115) / zoom;
  const pointes = sphinx.y + 118;
  if (joueur.y < pointes) {
    if (blesserParAnubis(scene, boss, ANUBIS_DEGATS.piques, joueur.x, joueur.y - 60, temps)) {
      semerGrains(boss, joueur.x, joueur.y - 30, 14, { couleurs: [0xff5a44, 0xd94b3d, 0xfffbe6], force: 240, duree: 420 });
      scene.sonCombat?.("anubisTranche");
    }
    boss.poussee = 620;
  }
  // La poussée s’éteint d’elle-même et éloigne assez le joueur pour qu’il puisse repartir.
  joueur.y += boss.poussee * delta / 1000;
  boss.poussee *= Math.exp(-delta / 130);
  joueur.x = Math.max(sphinx.x - sphinx.demi, Math.min(sphinx.x + sphinx.demi, joueur.x));
  joueur.y = Math.max(pointes - 40, Math.min(bas, joueur.y));
}

function avancerAttaquesSphinx(scene, boss, delta) {
  // Lance chaque attaque à son heure, puis tient le geste correspondant.
  const t = boss.etatTemps;
  const prevue = SPHINX_ATTAQUES[boss.rangAttaque];
  if (prevue && t >= prevue[0]) {
    boss.attaqueSphinx = { type: prevue[1], temps: 0, compte: 0 };
    boss.rangAttaque++;
  }
  const attaque = boss.attaqueSphinx;
  if (!attaque) return poserAnubis(boss, "rage", boss.age);
  attaque.temps += delta;
  if (attaque.type === "ankh" || attaque.type === "ankhs") lancerAnkhsDuSphinx(scene, boss, attaque, delta);
  else if (attaque.type === "eventail") tirerEventailSphinx(scene, boss, attaque, delta);
  else tirerColonnesSphinx(scene, boss, attaque, delta);
}

function lancerAnkhsDuSphinx(scene, boss, attaque, delta) {
  // Forme un ankh dans sa main puis le projette. La variante double en lance un second aussitôt.
  const t = attaque.temps;
  const nombre = attaque.type === "ankhs" ? 2 : 1;
  const duree = 1150;
  const rang = Math.min(nombre - 1, Math.floor(t / duree));
  poserAnubis(boss, "lance", (t - rang * duree) * 0.72);
  if (attaque.compte < nombre && t >= attaque.compte * duree) {
    lancerAnkhGeant(scene, boss, 820, 620);
    scene.sonCombat?.("anubisCharge");
    attaque.compte++;
  }
  if (t >= nombre * duree + 150) boss.attaqueSphinx = null;
}

function tenirArme(boss, temps, fin) {
  // Lève son bâton vers le ciel, le garde chargé, puis rend la position de sa pointe.
  poserAnubis(boss, temps < 480 ? "arme" : "armeTenue", temps);
  const x = boss.x + boss.sens * 56;
  const y = boss.y + ANUBIS_PIEDS - 248;
  dessinerSoleilBaton(boss, x, y, 0.8 * part(temps, 100, 480) * (1 - part(temps, fin - 200, fin)), temps);
  return { x, y };
}

function tirerEventailSphinx(scene, boss, attaque, delta) {
  // Ouvre deux éventails de rayons vers le bas. Le second passe dans les intervalles du premier.
  const pointe = tenirArme(boss, attaque.temps, 2700);
  for (const [rang, instant] of [[0, 420], [1, 1420]]) {
    if (!passeInstant(attaque.temps, delta, instant)) continue;
    scene.sonCombat?.("anubisCharge");
    const vise = Math.atan2(scene.joueur.y - pointe.y, scene.joueur.x - pointe.x);
    if (rang === 0) attaque.angle = vise;
    const ecart = 0.36;
    for (let i = -4; i <= 4; i++) {
      const angle = attaque.angle + (i + rang * 0.5) * ecart;
      if (Math.sin(angle) > 0.12) creerRayonAnubis(boss, pointe.x, pointe.y, angle, { annonce: 760, duree: 330, largeur: 36 });
    }
  }
  if (attaque.temps >= 2700) boss.attaqueSphinx = null;
}

function tirerColonnesSphinx(scene, boss, attaque, delta) {
  // Fait tomber un rideau de lumière sous le Sphinx, sauf dans un passage proche du joueur.
  const sphinx = boss.sphinx;
  tenirArme(boss, attaque.temps, 3100);
  for (const instant of [420, 1750]) {
    if (!passeInstant(attaque.temps, delta, instant)) continue;
    scene.sonCombat?.("anubisCharge");
    const place = scene.joueur.x - sphinx.x;
    const trou = Math.max(-sphinx.demi + 120, Math.min(sphinx.demi - 120, tirerTrou(place, 170, sphinx.demi - 110)));
    const nombre = Math.ceil(sphinx.demi / 112);
    for (let i = -nombre; i <= nombre; i++) {
      const x = trou + i * 112;
      if (i === 0 || Math.abs(x) > sphinx.demi + 40) continue;
      creerRayonAnubis(boss, sphinx.x + x, sphinx.y + 40, Math.PI / 2, { annonce: 900, duree: 340, largeur: 46, longueur: 900 });
    }
  }
  if (attaque.temps >= 3100) boss.attaqueSphinx = null;
}

function avancerEffondrement(scene, boss, delta) {
  // Le Sphinx ralentit, se fissure, perd ses piques, puis son visage tombe avec Anubis debout dessus.
  const t = boss.etatTemps;
  const sphinx = boss.sphinx;
  const joueur = scene.joueur;
  if (passeInstant(t, delta, 0.5)) sphinx.vitesse = boss.avance;
  const ralentit = 1 - part(t, 0, SPHINX_CHUTE.arret);
  boss.avance = (sphinx.vitesse || 0) * ralentit * (0.75 + 0.25 * Math.sin(t / 130));
  boss.traits = 0.35 * ralentit;
  boss.hudTemps = 0;
  marcherSphinx(scene, boss, delta);
  if (t < SPHINX_CHUTE.arret) sphinx.secousse += Math.sin(t / 19) * 5;
  const descente = 150 * adoucir(part(t, SPHINX_CHUTE.arret, SPHINX_CHUTE.sol));
  const { hauteur, zoom } = vueSphinx(scene);
  boss.cadre = { x: sphinx.x, y: sphinx.y - sphinx.base + hauteur / 2 + descente, lenteur: 60, zoom };
  for (const instant of [60, 900, 1700, SPHINX_CHUTE.tete - 200]) {
    if (!passeInstant(t, delta, instant)) continue;
    scene.cameras.main.shake(520, 0.012);
    scene.sonCombat?.(instant === 900 ? "anubisRompt" : "anubisImpact");
    briserPierre(scene, boss, sphinx.x + (Math.random() - 0.5) * sphinx.demi, sphinx.y - 120, 14, 420);
  }
  if (passeInstant(t, delta, SPHINX_CHUTE.fissure)) sphinx.tete.setFrame(2);
  faireTomberPiques(scene, boss, t);
  // Le joueur recule tout seul pour laisser la place au visage de pierre.
  const abri = { x: sphinx.x + Math.sign(joueur.x - sphinx.x || 1) * Math.min(Math.abs(joueur.x - sphinx.x), 150), y: sphinx.y + Math.min(470, hauteur - sphinx.base - 150 + descente) };
  const reste = abri.y - joueur.y;
  if (Math.abs(reste) > 4 || Math.abs(abri.x - joueur.x) > 4) {
    const distance = Math.hypot(abri.x - joueur.x, reste);
    const pas = Math.min(distance, 300 * delta / 1000);
    joueur.marcheX = (abri.x - joueur.x) / distance;
    joueur.marcheY = reste / distance;
    joueur.x += joueur.marcheX * pas;
    joueur.y += joueur.marcheY * pas;
  } else {
    joueur.regardX = 0;
    joueur.regardY = -1;
  }
  accrocherAnubis(boss);
  if (t < SPHINX_CHUTE.tete) poserAnubis(boss, "rage", boss.age * 1.6);
  else faireTomberTete(scene, boss, t, delta);
  placerSphinx(boss);
  if (t >= SPHINX_CHUTE.plonge) commencerSaisie(scene, boss);
}

function faireTomberPiques(scene, boss, temps) {
  // Détache les piques une par une, du centre vers les pattes.
  const sphinx = boss.sphinx;
  for (const dent of sphinx.dents) {
    if (!dent.objet.active || temps < 1000 + Math.abs(dent.x) * 1.7) continue;
    lancerEclat(scene, boss, "sphinx-piques", dent.objet.x, sphinx.y + 46, {
      frame: dent.objet.frame.name, echelle: 4, vx: (Math.random() - 0.5) * 120, vy: 40 + Math.random() * 60, vz: 60, tour: (Math.random() - 0.5) * 7, duree: 1500, profondeur: 1.8,
    });
    semerGrains(boss, dent.objet.x, sphinx.y + 30, 5, { force: 160 });
    dent.objet.destroy();
  }
}

function faireTomberTete(scene, boss, temps, delta) {
  // Le visage se décroche, tombe, rebondit et se plante. Anubis chevauche la chute puis hurle.
  const sphinx = boss.sphinx;
  const depart = sphinx.y - 260;
  const sol = sphinx.y + 20;
  const chute = part(temps, SPHINX_CHUTE.tete, SPHINX_CHUTE.sol);
  const rebond = Math.sin(Math.PI * part(temps, SPHINX_CHUTE.sol, SPHINX_CHUTE.sol + 320));
  const y = depart + (sol - depart) * chute * chute - 46 * rebond;
  sphinx.teteTombee = true;
  sphinx.tete.setFrame(3).setPosition(sphinx.x, Math.round(y));
  // Le trou laissé par le visage.
  boss.calqueTrou ??= scene.add.graphics().setDepth(2.05);
  boss.calqueTrou.clear().fillStyle(0x1c0c26, 1);
  for (let i = 0; i < 14; i++) {
    const demi = 4 * Math.round((62 + 46 * Math.sin(Math.PI * (i + 2) / 17) + 9 * Math.sin(i * 5.3)) / 4);
    boss.calqueTrou.fillRect(sphinx.x - demi, sphinx.y - 252 + i * 16, 2 * demi, 16);
  }
  boss.ombre.fillStyle(0x1c0c26, 0.4 * chute);
  boss.ombre.fillEllipse(sphinx.x, sol + 236, 380 * chute, 60 * chute);
  boss.y = y + 26 - ANUBIS_PIEDS;
  if (passeInstant(temps, delta, SPHINX_CHUTE.tete)) scene.sonCombat?.("anubisRompt");
  if (passeInstant(temps, delta, SPHINX_CHUTE.sol)) {
    scene.cameras.main.shake(620, 0.026);
    boss.eclair = 0.4;
    boss.gel = 90;
    ondeAnubis(boss, sphinx.x, sol + 220, 620, 760);
    briserPierre(scene, boss, sphinx.x, sol + 220, 22, 520);
    scene.sonCombat?.("anubisPose");
  }
  const cri = temps - SPHINX_CHUTE.cri;
  if (cri < 0) return poserAnubis(boss, "rage", boss.age);
  // Sa planche de ruée est dessinée en plus grand : l’échelle compense.
  boss.echelle = 1.5 + 0.5 * adoucir(part(cri, 300, 900));
  poserAnubis(boss, cri < 520 ? "elanCri" : "cri", cri < 520 ? cri : cri - 520);
  if (passeInstant(cri, delta, 400)) scene.sonCombat?.("anubisCri");
  for (const retard of [430, 640, 850]) {
    if (!passeInstant(cri, delta, retard)) continue;
    ondeAnubis(boss, boss.x, boss.y - 40, 700, 560, 0xff8a2e, 1);
    scene.cameras.main.shake(240, 0.012);
  }
}

function retirerSphinx(boss) {
  // Libère toutes les pièces du Sphinx une fois hors de l’écran.
  const sphinx = boss.sphinx;
  if (!sphinx) return;
  for (const { objet } of [...sphinx.corps, ...sphinx.dents]) if (objet.active) objet.destroy();
  for (const objet of [...sphinx.images, sphinx.tete]) objet.destroy();
  boss.calqueTrou?.destroy();
  boss.sphinx = null;
  boss.scene.indicateurVague.style.visibility = "";
}
