// La salle de la chaîne de production : décor, tapis, générateurs, gouffres et limites du joueur.
// Le centre de la salle est l’origine du monde (0, 0). Une position « au sol » est celle des pieds, pas du centre d’un dessin.
const FONDERIE_SALLE = { largeur: 2080, hauteur: 1200, gauche: -488, droite: 488, haut: -312, bas: 482, pied: 44, depart: -20 };
const FONDERIE_GOUFFRE = 520; // Au-delà de cette distance du centre, il n’y a plus de plancher.
const FONDERIE_BRAISES = [0xffdb62, 0xffa328, 0xee6a16, 0xc23a0e];
const FONDERIE_ACIER = [0x94b2b4, 0x5d7f8a, 0xffdb62, 0xfff4b4];

// Un tapis va de x0 à x1. Son sens vaut 1 vers la droite et -1 vers la gauche. Sa vitesse est en pixels par seconde.
const FONDERIE_TAPIS = {
  haut: { x0: -400, x1: 400, y: -200, vitesse: 70, sens: 1, bati: "fonderie-bati-long" },
  ouest: { x0: -780, x1: -180, y: 100, vitesse: 150, sens: 1, bati: "fonderie-bati-court" },
  est: { x0: 180, x1: 780, y: 100, vitesse: 190, sens: -1, bati: "fonderie-bati-court" },
};
const FONDERIE_TAPIS_DEMI = 48; // Moitié de la largeur utile d’un tapis.

// Le premier générateur est sur le plancher. Les deux autres sont de l’autre côté du gouffre, au bout d’un tapis.
const FONDERIE_GENERATEURS = [
  { x: 0, y: 350, tapis: "haut", but: { x: 0, y: 330 } },
  { x: -900, y: 184, tapis: "ouest", but: { x: -226, y: 100 } },
  { x: 900, y: 184, tapis: "est", but: { x: 226, y: 100 } },
];
const FONDERIE_SOCLE = { x: 142, haut: 296, bas: 362 }; // Le pied du premier générateur : le joueur en fait le tour.
const FONDERIE_TROU = { x: 0, y: 330, largeur: 164, hauteur: 100 }; // Le trou que son explosion laisse dans le plancher.

function profondeurFonderie(scene, pied) {
  // Range un dessin devant ou derrière le joueur selon la place de ses pieds. L’écart minuscule range les machines entre elles.
  const devant = pied > scene.joueur.y + FONDERIE_SALLE.pied;
  return (devant ? 3.6 : -0.5) + pied / 5000;
}

function creerSalleFonderie(scene, boss) {
  // Pose le décor derrière l’écran noir.
  const salle = { images: [], tapis: {}, generateurs: [], temps: 0, trou: null, ilots: [] };
  boss.salle = salle;
  const poser = (objet, profondeur) => {
    // Agrandit un dessin deux fois, comme tout le jeu, et le retient pour le ménage.
    objet.setScale(2).setDepth(profondeur);
    salle.images.push(objet);
    return objet;
  };
  // Le métal fondu déborde de la salle pour remplir les grands écrans. Au-dessus du mur, tout est noir.
  salle.fonte = poser(scene.add.tileSprite(0, 0, 2048, 1280, "fonderie-fonte", 0), -2.9);
  poser(scene.add.rectangle(0, -FONDERIE_SALLE.hauteur / 2, 2048, 700, 0x05060b).setOrigin(0.5, 1), -2.85);
  poser(scene.add.image(0, 0, "fonderie-salle"), -2.8);
  salle.ilots.push(poser(scene.add.image(-1040, -108, "fonderie-ilots", 0).setOrigin(0), -2.82));
  salle.ilots.push(poser(scene.add.image(740, -108, "fonderie-ilots", 1).setOrigin(0), -2.82));
  salle.coulees = [-740, 740].map((x) => poser(scene.add.image(x, -190, "fonderie-coulee", 0).setOrigin(0.5, 1), -2.7));
  salle.oeil = poser(scene.add.image(0, -466, "fonderie-oeil", 0), -2.75);
  salle.fermeture = 0;
  for (const nom of Object.keys(FONDERIE_TAPIS)) creerTapisFonderie(scene, salle, nom, poser);
  for (let i = 0; i < FONDERIE_GENERATEURS.length; i++) {
    const { x, y } = FONDERIE_GENERATEURS[i];
    const image = poser(scene.add.image(x, y, "fonderie-generateur-" + (i + 1), 0).setOrigin(0.5, 186 / 200), 0);
    // Un générateur endormi est sombre et immobile. Il s’éveille quand vient son tour.
    salle.generateurs.push({ ...FONDERIE_GENERATEURS[i], image, coups: 0, eveille: false });
    image.setTint(0x5a6478);
  }
  // Le blindage du premier générateur reçoit les coups d’arme, sans rien sentir.
  salle.blindage = creerCibleFonderie(scene, 0, 270, 270, 150, frapperBlindage);
  scene.prairie.setVisible(false);
  scene.cameras.main.setBackgroundColor(0x05060b);
}

function creerTapisFonderie(scene, salle, nom, poser) {
  // Un tapis est une bande de lattes qui défile, sous un cadre fixe.
  const reglage = FONDERIE_TAPIS[nom];
  const milieu = (reglage.x0 + reglage.x1) / 2;
  const longueur = (reglage.x1 - reglage.x0) / 2;
  const bande = poser(scene.add.tileSprite(milieu, reglage.y, longueur - 16, 46, "fonderie-tapis"), -2.6);
  const cadre = poser(scene.add.image(milieu, reglage.y - 62, reglage.bati).setOrigin(0.5, 0), -2.55);
  salle.tapis[nom] = { ...reglage, nom, bande, cadre, enMarche: false, elan: 0, course: 1, coupe: false };
}

function creerCibleFonderie(scene, x, y, largeur, hauteur, frapper) {
  // Une cible invisible que les armes savent viser. frapper décide de ce que produit le coup.
  const cible = scene.add.rectangle(x, y, largeur, hauteur).setVisible(false);
  return Object.assign(cible, { fonderie: true, estBoss: true, solide: false, etat: "combat", pv: 1, pvMax: 1, frapper });
}

function frapperFonderie(scene, cible) {
  // Un coup d’arme ne retire jamais de vie à la Fonderie : il pousse un baril, bascule un levier ou rebondit.
  if (!scene.boss.cinematique) cible.frapper(scene, scene.boss, cible);
}

function frapperBlindage(scene, boss, cible) {
  // La lame rebondit sur le blindage : des étincelles, un bruit clair, aucun dégât.
  if (scene.tempsSurvie < (cible.prochainRicochet || 0)) return;
  cible.prochainRicochet = scene.tempsSurvie + 260;
  const { joueur } = scene;
  const angle = Math.atan2(joueur.y - cible.y, joueur.x - cible.x);
  semerGrains(boss, cible.x + Math.cos(angle) * 110, cible.y + Math.sin(angle) * 60, 9, { angle, ouverture: 1.6, force: 330, gravite: 500, duree: 320, couleurs: FONDERIE_ACIER });
  scene.sonCombat?.("fonderieMetal", 0.9 + 0.2 * Math.random());
}

function tapisSous(salle, x, y) {
  // Donne le tapis posé sous ce point du sol, ou undefined.
  for (const tapis of Object.values(salle.tapis)) {
    const bout = tapis.coupe ? -FONDERIE_GOUFFRE : tapis.x0;
    if (x > bout && x < tapis.x1 && Math.abs(y - tapis.y) < FONDERIE_TAPIS_DEMI) return tapis;
  }
  return undefined;
}

function vitesseTapis(tapis) {
  // Vitesse réelle, avec son signe. L’emballement la multiplie, l’élan la fait démarrer doucement.
  return tapis.sens * tapis.vitesse * tapis.course * tapis.elan;
}

function dansLeTrou(salle, x, y) {
  // Vrai si ce point du sol est au-dessus du plancher crevé.
  if (!salle.trou) return false;
  return Math.hypot((x - FONDERIE_TROU.x) / FONDERIE_TROU.largeur, (y - FONDERIE_TROU.y) / FONDERIE_TROU.hauteur) < 1;
}

function auDessusDuVide(salle, x, y) {
  // Vrai si rien ne retient un objet à cet endroit : ni plancher, ni tapis.
  if (tapisSous(salle, x, y)) return false;
  return Math.abs(x) > FONDERIE_GOUFFRE || y > 500 || dansLeTrou(salle, x, y);
}

function animerSalleFonderie(scene, boss, delta) {
  // Fait vivre le décor : métal fondu, coulées, tapis, générateurs, œil.
  const { salle } = boss;
  salle.temps += delta;
  const dessin = Math.floor(salle.temps / 190) % 4;
  salle.fonte.setFrame(Math.floor(salle.temps / 420) % 4);
  salle.fonte.tilePositionX = Math.round(salle.temps / 260);
  salle.trou?.setFrame(Math.floor(salle.temps / 420) % 4);
  for (const coulee of salle.coulees) coulee.setFrame(Math.floor(salle.temps / 90) % 4);
  for (const tapis of Object.values(salle.tapis)) {
    // Une seconde environ pour prendre sa vitesse ou s’arrêter.
    const voulu = tapis.enMarche ? 1 : 0;
    tapis.elan += Math.max(-delta / 700, Math.min(delta / 700, voulu - tapis.elan));
    tapis.defilement = (tapis.defilement || 0) + Math.abs(vitesseTapis(tapis)) * delta / 1000;
    tapis.bande.setFlipX(tapis.sens < 0);
    tapis.bande.tilePositionX = -Math.round(tapis.defilement / 2);
  }
  for (const generateur of salle.generateurs) {
    const detruit = generateur.coups >= FONDERIE_COUPS;
    if (detruit) generateur.image.setFrame(8);
    else if (generateur.eveille) generateur.image.setFrame(dessin + (generateur.coups ? 4 : 0));
    generateur.image.setDepth(profondeurFonderie(scene, generateur.y));
    if (generateur.coups && !detruit && Math.random() < delta / 90) {
      semerGrains(boss, generateur.x + 60 * (Math.random() - 0.5), generateur.y - 150, 1, { angle: -Math.PI / 2, ouverture: 1, force: 120, duree: 900, taille: 5, couleurs: FONDERIE_BRAISES });
    }
  }
  if (Math.random() < delta / 160) {
    // Une braise monte du gouffre.
    const x = (Math.random() < 0.5 ? -1 : 1) * (540 + 480 * Math.random());
    semerGrains(boss, x, -200 + 780 * Math.random(), 1, { angle: -Math.PI / 2, ouverture: 0.8, force: 90, duree: 1800, taille: 4, couleurs: FONDERIE_BRAISES });
  }
  suivreDuRegard(scene, salle, delta);
}

function suivreDuRegard(scene, salle, delta) {
  // L’œil du mur suit le joueur. Il se ferme de douleur quand un générateur est touché.
  salle.fermeture = Math.max(0, salle.fermeture - delta);
  if (salle.fermeture > 0) {
    const etape = salle.fermeture > 700 ? 0 : salle.fermeture > 350 ? 1 : 2;
    salle.oeil.setFrame(etape);
    return;
  }
  const cote = Math.max(-2, Math.min(2, Math.round(scene.joueur.x / 170)));
  salle.oeil.setFrame(5 + cote);
}

function retenirJoueurFonderie(scene, boss, delta, temps) {
  // Garde le joueur sur le plancher, le fait glisser avec les tapis et le brûle au bord du trou.
  const { joueur } = scene;
  const { salle } = boss;
  const pied = joueur.y + FONDERIE_SALLE.pied;
  const tapis = tapisSous(salle, joueur.x, pied);
  if (tapis && !joueur.enDash) joueur.x += 0.8 * vitesseTapis(tapis) * delta / 1000;
  if (!salle.trou) contournerSocle(joueur, pied);
  else if (!joueur.enDash && dansLeTrou(salle, joueur.x, pied)) sortirDuTrou(scene, boss, pied, temps);
  joueur.x = Math.max(FONDERIE_SALLE.gauche, Math.min(FONDERIE_SALLE.droite, joueur.x));
  joueur.y = Math.max(FONDERIE_SALLE.haut, Math.min(FONDERIE_SALLE.bas, joueur.y + FONDERIE_SALLE.pied)) - FONDERIE_SALLE.pied;
}

function contournerSocle(joueur, pied) {
  // Repousse le joueur par le côté le plus proche du premier générateur.
  const { x, haut, bas } = FONDERIE_SOCLE;
  const manqueX = x + 20 - Math.abs(joueur.x);
  if (manqueX <= 0 || pied <= haut || pied >= bas) return;
  const versHaut = pied - haut;
  const versBas = bas - pied;
  const plusCourt = Math.min(manqueX, versHaut, versBas);
  if (plusCourt === manqueX) joueur.x += (joueur.x < 0 ? -1 : 1) * manqueX;
  else if (plusCourt === versHaut) joueur.y -= versHaut;
  else joueur.y += versBas;
}

function sortirDuTrou(scene, boss, pied, temps) {
  // Ramène le joueur au bord le plus proche. Le métal fondu le brûle au passage.
  const { joueur } = scene;
  const angle = Math.atan2((pied - FONDERIE_TROU.y) / FONDERIE_TROU.hauteur, (joueur.x - FONDERIE_TROU.x) / FONDERIE_TROU.largeur);
  if (blesserParFonderie(scene, boss, FONDERIE_DEGATS.brulure, joueur.x, joueur.y, temps)) scene.sonCombat?.("fonderiePlouf", 1.3);
  joueur.x = FONDERIE_TROU.x + Math.cos(angle) * (FONDERIE_TROU.largeur + 6);
  joueur.y = FONDERIE_TROU.y + Math.sin(angle) * (FONDERIE_TROU.hauteur + 6) - FONDERIE_SALLE.pied;
}

function reveillerGenerateur(scene, boss, rang) {
  // Allume un générateur et met son tapis en marche.
  const generateur = boss.salle.generateurs[rang];
  generateur.eveille = true;
  generateur.image.clearTint();
  boss.salle.tapis[generateur.tapis].enMarche = true;
  scene.sonCombat?.("fonderieOeil");
  semerGrains(boss, generateur.x, generateur.y - 200, 24, { force: 260, gravite: 400, duree: 700, couleurs: FONDERIE_ACIER });
}

function toucherGenerateur(scene, boss, rang) {
  // Un baril a explosé contre lui. Au premier coup il s’ouvre, au troisième il est détruit et la salle change.
  const { salle } = boss;
  const generateur = salle.generateurs[rang];
  if (!generateur.eveille || generateur.coups >= FONDERIE_COUPS) return;
  generateur.coups++;
  boss.pv--;
  salle.fermeture = 1100;
  if (generateur.coups < FONDERIE_COUPS) {
    boss.gel = 70;
    scene.cameras.main.shake(320, 0.012);
    semerGrains(boss, generateur.x, generateur.y - 120, 40, { force: 420, gravite: 700, duree: 900, taille: 8, couleurs: FONDERIE_ACIER });
    return;
  }
  generateur.image.clearTint();
  ajouterBoumFonderie(scene, boss, generateur.x, generateur.y - 90, true);
  semerGrains(boss, generateur.x, generateur.y - 100, 90, { force: 620, gravite: 800, duree: 1300, taille: 9, couleurs: [...FONDERIE_BRAISES, 0x5d7f8a, 0x384048] });
  scene.sonCombat?.("fonderieGrandBoum");
  scene.cameras.main.shake(900, 0.022);
  boss.gel = 130;
  boss.eclair = 0.8;
  if (rang === 0) creverPlancher(scene, boss);
  if (rang === 1) coulerIlot(scene, boss, 0);
  boss.detruits++;
  changerEtatFonderie(scene, boss, boss.detruits < FONDERIE_GENERATEURS.length ? "bascule" : "rupture", true);
}

function creverPlancher(scene, boss) {
  // Le premier générateur emporte le plancher : le milieu de la salle devient dangereux.
  const { salle } = boss;
  salle.trou = scene.add.image(FONDERIE_TROU.x, FONDERIE_TROU.y, "fonderie-trou", 0).setScale(2).setDepth(-2.5);
  salle.images.push(salle.trou);
  salle.generateurs[0].image.setVisible(false);
  exposer(scene, salle.blindage, false);
  for (const baril of [...boss.barils]) if (dansLeTrou(salle, baril.solX, baril.solY)) tomberDansLaFonte(scene, baril);
}

function coulerIlot(scene, boss, rang) {
  // L’îlot du deuxième générateur s’enfonce dans le métal fondu. Son tapis est coupé net au bord du plancher.
  const { salle } = boss;
  const tapis = salle.tapis.ouest;
  tapis.enMarche = false;
  tapis.coupe = true;
  tapis.cadre.setCrop((-FONDERIE_GOUFFRE - tapis.x0) / 2, 0, 300, 76);
  tapis.bande.setSize((tapis.x1 + FONDERIE_GOUFFRE) / 2 - 8, 46).setX((tapis.x1 - 16 - FONDERIE_GOUFFRE) / 2);
  scene.tweens.add({ targets: [salle.ilots[rang], salle.generateurs[1].image], y: "+=90", alpha: 0, delay: 500, duration: 1500, ease: "Quad.easeIn" });
}

function nettoyerSalleFonderie(scene, boss) {
  // Retire le décor et rend le terrain ordinaire.
  exposer(scene, boss.salle.blindage, false);
  boss.salle.blindage.destroy();
  for (const image of boss.salle.images) image.destroy();
  boss.salle = null;
  scene.prairie.setVisible(true);
  scene.cameras.main.setBackgroundColor("rgba(0, 0, 0, 0)");
}
