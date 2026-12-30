// La halle du four principal, en phase 2 : le décor, les quatre vérins à détruire, ce qui se ramasse et se lance, les effets.
// Son centre est l’origine du monde. x et y sont toujours des positions au sol ; hauteur est la distance au sol.
const VERIN_PV = 40;
const HALLE_VERINS = [
  { x: -352, y: -176 }, { x: 352, y: -176 }, { x: -742, y: 92 }, { x: 742, y: 92 },
];
const VERIN = { demiX: 112, demiY: 34, colere: 6, alerte: 850, rayon: 215, vapeur: 300 }; // colere : points de vie perdus entre deux jets de vapeur.
const HALLE_OBJETS = {
  depart: [[-560, 330, 0], [-170, 60, 1], [170, 60, 0], [560, 330, 1], [-90, 430, 3], [250, 420, 2]],
  maximum: 7, repos: 3300, chute: 620, hauteur: 700,
};
const HALLE_DEGATS = { objet: 4, baril: 5, robot: 3, rayonBaril: 190 }; // Ce qu’un vérin ou un robot perd quand on lui lance quelque chose.
const HALLE_GRAVITE = 900;

function creerHalleFonderie(scene, boss) {
  // Construit la salle, ses vérins et les premiers objets, derrière l’écran noir.
  const halle = { images: [], verins: [], objets: [], ennemis: [], tirs: [], mains: [], effets: [], temps: 0, livraison: 0, renfort: 900, prochaineMain: 4000, prochaineAttaque: 0 };
  boss.halle = halle;
  halle.images.push(scene.add.rectangle(0, 0, 6000, 4000, 0x05060b).setDepth(-2.9));
  halle.images.push(scene.add.image(0, 0, "fonderie-halle").setScale(2).setDepth(-2.8));
  for (const place of HALLE_VERINS) {
    const image = scene.add.image(place.x, place.y, "fonderie-verin", 0).setOrigin(0.5, 220 / 230).setScale(2);
    halle.verins.push({ ...place, image, pv: VERIN_PV, demiX: VERIN.demiX, demiY: VERIN.demiY, choc: 0, colere: 0, phase: "calme", temps: 0 });
  }
  for (const [x, y, sorte] of HALLE_OBJETS.depart) creerObjet(scene, boss, x, y, sorte, 0);
  scene.prairie.setVisible(false);
  scene.cameras.main.setBackgroundColor(0x05060b);
}

function creerObjet(scene, boss, x, y, sorte, hauteur) {
  // Caisse (0), bobine (1), wagonnet (2) ou baril explosif (3). Venu du plafond, il tombe d’abord au sol.
  const baril = sorte === 3;
  const image = scene.add.image(x, y, baril ? "fonderie-baril" : "fonderie-objets", baril ? 0 : sorte).setOrigin(0.5, baril ? 55 / 60 : 66 / 72).setScale(2);
  boss.halle.objets.push({ objet: true, sorte, baril, image, x, y, hauteur, vx: 0, vy: 0, vh: 0, etat: hauteur ? "tombe" : "pose", temps: 0, lance: false, demiX: 40, demiY: 26, touches: [] });
}

function projeter(corps, angle, vitesse, elan) {
  // Fait décoller un robot ou un objet. touches retient ce qu’il a déjà heurté pendant ce vol.
  corps.etat = "vole";
  corps.temps = 0;
  corps.vx = Math.cos(angle) * vitesse;
  corps.vy = Math.sin(angle) * vitesse * 0.7;
  corps.vh = elan + 120;
  corps.hauteur = Math.max(corps.hauteur, 30);
  corps.touches = [];
}

function volerCorps(corps, delta) {
  // Avance un corps en vol. Renvoie vrai quand il retombe ou sort de la halle.
  const secondes = delta / 1000;
  corps.x += corps.vx * secondes;
  corps.y += corps.vy * secondes;
  corps.vh -= HALLE_GRAVITE * secondes;
  corps.hauteur += corps.vh * secondes;
  const dehors = Math.abs(corps.x) > 1000 || corps.y < -300 || corps.y > 500;
  return corps.hauteur <= 0 || dehors;
}

function heurterEnVol(scene, boss, corps, degats) {
  // Un corps en vol frappe les robots et les vérins qu’il croise. Renvoie vrai s’il s’est écrasé contre un vérin.
  const { halle } = boss;
  const angle = Math.atan2(corps.vy, corps.vx);
  for (const ennemi of [...halle.ennemis]) {
    // Relancer deux robots déjà en vol réinitialisait leurs contacts et le gel à chaque image.
    if (ennemi === corps || ennemi.etat === "vole" || ennemi.etat === "porte" || corps.touches.includes(ennemi)) continue;
    if (Math.abs(ennemi.x - corps.x) > 78 || Math.abs(ennemi.y - corps.y) > 62) continue;
    corps.touches.push(ennemi);
    frapperEnnemi(scene, boss, ennemi, degats, angle, "objet");
    // Même si le premier retombe avant le second, on ne compte pas le choc en retour.
    if (ennemi.etat === "vole") ennemi.touches.push(corps);
    boss.gel = 40;
  }
  for (const verin of halle.verins) {
    if (verin.pv <= 0 || Math.abs(verin.x - corps.x) > verin.demiX + 26 || Math.abs(verin.y - corps.y) > verin.demiY + 40) continue;
    blesserVerin(scene, boss, verin, degats, corps.x, corps.y - corps.hauteur);
    return true;
  }
  return false;
}

function avancerObjets(scene, boss, delta) {
  // Fait tomber, voler, éclater et dessine chaque objet. Le plafond en livre d’autres.
  const { halle } = boss;
  for (const objet of [...halle.objets]) {
    objet.temps += delta;
    if (objet.etat === "tombe") {
      const part = Math.min(1, objet.temps / HALLE_OBJETS.chute);
      objet.hauteur = HALLE_OBJETS.hauteur * (1 - part * part);
      if (part === 1) {
        objet.etat = "pose";
        scene.sonCombat?.("fonderieBarilPose");
      }
    } else if (objet.etat === "vole") {
      const fini = volerCorps(objet, delta);
      const ecrase = heurterEnVol(scene, boss, objet, HALLE_DEGATS.objet);
      if (fini || ecrase) {
        briserObjet(scene, boss, objet);
        continue;
      }
    }
    poserCorpsHalle(scene, boss, objet, objet.baril ? 56 : 70);
    // En vol, il culbute par quarts de tour, comme un dessin animé image par image.
    objet.image.setAngle(objet.etat === "vole" ? 90 * (Math.floor(objet.temps / 90) % 4) : 0);
    if (objet.baril) objet.image.setFrame(Math.floor(objet.temps / 170) % 6);
  }
  if (boss.cinematique) return;
  halle.livraison += delta;
  if (halle.livraison < HALLE_OBJETS.repos || halle.objets.length >= HALLE_OBJETS.maximum) return;
  halle.livraison = 0;
  creerObjet(scene, boss, -620 + 1240 * Math.random(), 10 + 440 * Math.random(), Math.floor(4 * Math.random()), HALLE_OBJETS.hauteur);
}

function poserCorpsHalle(scene, boss, corps, large) {
  // Pose l’image au pixel de dessin près, avec son ombre au sol. Porté, un corps passe devant la machine.
  corps.image.setPosition(2 * Math.round(corps.x / 2), 2 * Math.round((corps.y - corps.hauteur) / 2));
  corps.image.setDepth(corps.etat === "porte" ? 1.6 : profondeurFonderie(scene, corps.y));
  if (corps.etat === "porte") return;
  boss.ombre.fillStyle(0x05070c, 0.45);
  boss.ombre.fillEllipse(corps.x, corps.y, Math.max(20, large - corps.hauteur / 14), Math.max(8, large / 3 - corps.hauteur / 30));
}

function briserObjet(scene, boss, objet) {
  // Casse l’objet. Un baril emporte tout ce qui l’entoure.
  const { x, y } = objet;
  retirerObjet(boss, objet);
  scene.sonCombat?.(objet.baril ? "fonderieBoum" : "fonderieCasse", 0.92 + 0.16 * Math.random());
  semerGrains(boss, x, y - 40, objet.baril ? 40 : 26, { force: 420, gravite: 800, duree: 700, taille: 9, couleurs: objet.baril ? FONDERIE_BRAISES : [0x8a5a3c, 0xb87a48, 0x5d7f8a, 0x384048] });
  if (!objet.baril) return;
  ajouterBoumFonderie(scene, boss, x, y - 26, false);
  scene.cameras.main.shake(240, 0.011);
  for (const ennemi of [...boss.halle.ennemis]) {
    if (ennemi.etat !== "porte" && Math.hypot(ennemi.x - x, ennemi.y - y) < HALLE_DEGATS.rayonBaril) frapperEnnemi(scene, boss, ennemi, HALLE_DEGATS.baril, Math.atan2(ennemi.y - y, ennemi.x - x), "objet");
  }
  for (const verin of boss.halle.verins) {
    if (verin.pv > 0 && !objet.touches.includes(verin) && Math.hypot(verin.x - x, verin.y - y) < HALLE_DEGATS.rayonBaril) blesserVerin(scene, boss, verin, HALLE_DEGATS.baril, verin.x, verin.y - 90);
  }
}

function retirerObjet(boss, objet) {
  // Oublie un objet et son dessin.
  boss.halle.objets.splice(boss.halle.objets.indexOf(objet), 1);
  objet.image.destroy();
}

function blesserVerin(scene, boss, verin, degats, x, y) {
  // Un vérin perd des points. À zéro, il explose et les portes du four gémissent.
  if (verin.pv <= 0 || boss.cinematique) return;
  const perdus = Math.min(verin.pv, degats);
  verin.pv -= perdus;
  boss.pv -= perdus;
  verin.colere += perdus;
  verin.choc = 160;
  semerGrains(boss, x, y, 16, { force: 420, gravite: 700, duree: 420, taille: 7, couleurs: FONDERIE_ACIER });
  if (verin.pv > 0) return;
  verin.phase = "brise";
  ajouterBoumFonderie(scene, boss, verin.x, verin.y - 60, true);
  semerGrains(boss, verin.x, verin.y - 140, 90, { force: 680, gravite: 900, duree: 1300, taille: 10, couleurs: [...FONDERIE_BRAISES, 0x5d7f8a, 0x384048] });
  scene.sonCombat?.("fonderieGrandBoum");
  scene.cameras.main.shake(800, 0.02);
  boss.gel = 130;
  boss.eclair = 0.7;
  if (niveauHalle(boss) === 2) {
    installerTourelle(scene, boss);
    boss.halle.renfort = HALLE_NIVEAUX[2].renfort;
  }
  if (boss.halle.verins.every((autre) => autre.pv <= 0)) changerEtatFonderie(scene, boss, "percee", true);
}

function avancerVerins(scene, boss, delta, temps) {
  // Anime les vérins. Trop malmené, un vérin purge sa vapeur : le cercle prévient, puis tout ce qui est dedans est repoussé.
  for (const verin of boss.halle.verins) {
    verin.temps += delta;
    verin.choc = Math.max(0, verin.choc - delta);
    if (verin.phase === "calme" && verin.colere >= VERIN.colere && !boss.cinematique
      && (niveauHalle(boss) < 2 || voieLibreHalle(boss.halle))) {
      verin.colere = 0;
      verin.phase = "alerte";
      verin.temps = 0;
      scene.sonCombat?.("fonderiePresseMonte", 0.8);
    } else if (verin.phase === "alerte") {
      dessinerCercleDanger(boss.dessin, verin.x, verin.y, VERIN.rayon, verin.temps / VERIN.alerte, false);
      if (verin.temps >= VERIN.alerte) purgerVerin(scene, boss, verin, temps);
    } else if (verin.phase === "purge") {
      if (verin.temps < 140) dessinerCercleDanger(boss.dessin, verin.x, verin.y, VERIN.rayon, 1, true);
      if (verin.temps >= VERIN.vapeur) verin.phase = "calme";
    }
    const brise = verin.pv <= 0;
    const fendu = verin.pv <= VERIN_PV / 2;
    verin.image.setFrame(brise ? 8 : (fendu ? 4 : 0) + Math.floor(boss.age / 170) % 4);
    verin.image.setPosition(verin.x + (verin.choc > 0 ? 4 * (Math.floor(verin.choc / 40) % 2) - 2 : 0), verin.y);
    verin.image.setTint(verin.choc > 110 ? 0xffe0b0 : 0xffffff);
    verin.image.setDepth(profondeurFonderie(scene, verin.y));
    if (fendu && Math.random() < delta / 130) semerGrains(boss, verin.x + 80 * (Math.random() - 0.5), verin.y - (brise ? 60 : 180), 1, { angle: -Math.PI / 2, ouverture: 1, force: 130, duree: 900, taille: 5, couleurs: FONDERIE_BRAISES });
  }
}

function purgerVerin(scene, boss, verin, temps) {
  // La vapeur part en couronne : elle brûle, et repousse la machine d’un pas.
  const { ouvrier } = boss;
  verin.phase = "purge";
  verin.temps = 0;
  scene.sonCombat?.("fonderieJet", 0.8);
  for (let i = 0; i < 10; i++) {
    const angle = i * Math.PI / 5;
    ajouterVapeur(scene, boss, verin.x + Math.cos(angle) * 150, verin.y - 20 + Math.sin(angle) * 110, 2);
  }
  if (Math.hypot(ouvrier.x - verin.x, ouvrier.y - verin.y) > VERIN.rayon) return;
  if (blesserOuvrier(scene, boss, FONDERIE_DEGATS.purge, verin, temps) !== "touche") return;
  const angle = Math.atan2(ouvrier.y - verin.y, ouvrier.x - verin.x);
  ouvrier.x += Math.cos(angle) * 90;
  ouvrier.y += Math.sin(angle) * 70;
}

function ajouterVapeur(scene, boss, x, y, taille) {
  // Une bouffée dessinée, qui monte un peu et disparaît.
  const image = scene.add.image(x, y, "fonderie-vapeur", 0).setScale(taille > 1.3 ? 2 : 1).setDepth(4.15);
  boss.halle.effets.push({ image, temps: 0, duree: 560, images: 7, monte: 60 });
}

function ajouterOnde(scene, boss, x, y) {
  // La couronne de dalles soulevées par le marteau-pilon.
  const image = scene.add.image(x, y, "fonderie-onde", 0).setScale(2).setDepth(profondeurFonderie(scene, y - 30));
  boss.halle.effets.push({ image, temps: 0, duree: 420, images: 7, monte: 0 });
}

function avancerEffetsHalle(boss, delta) {
  // Fait défiler les dessins de chaque effet, puis l’efface.
  const { effets } = boss.halle;
  for (const effet of [...effets]) {
    effet.temps += delta;
    if (effet.temps >= effet.duree) {
      effet.image.destroy();
      effets.splice(effets.indexOf(effet), 1);
      continue;
    }
    effet.image.setFrame(Math.floor(effet.temps / effet.duree * effet.images));
    effet.image.y -= effet.monte * delta / 1000;
  }
}

function avancerHalle(scene, boss, delta, temps) {
  // Fait vivre toute la halle, dans l’ordre : vérins, robots, objets, puis la machine du joueur.
  avancerVerins(scene, boss, delta, temps);
  avancerEnnemisHalle(scene, boss, delta, temps);
  avancerBoulets(scene, boss, delta, temps);
  avancerMains(scene, boss, delta, temps);
  avancerOuvrier(scene, boss, delta, temps);
  avancerObjets(scene, boss, delta);
  avancerBoumsFonderie(boss, delta);
  avancerEffetsHalle(boss, delta);
}

function cadreHalle(scene, boss) {
  // La caméra suit la machine et ne montre jamais l’extérieur de la halle.
  const { width, height } = scene.scale;
  const { ouvrier } = boss;
  const bordX = Math.max(0, (FONDERIE_SALLE.largeur - width) / 2);
  const bordY = Math.max(0, (FONDERIE_SALLE.hauteur - height) / 2);
  const x = ouvrier.x + 70 * Math.cos(ouvrier.vise);
  const y = ouvrier.y - 130 + Math.max(0, Math.sin(ouvrier.vise)) * 80;
  return { x: Math.max(-bordX, Math.min(bordX, x)), y: Math.max(-bordY, Math.min(bordY, y)), lenteur: 170 };
}

function viderHalle(scene, boss) {
  // Retire la halle et tout ce qu’elle contient.
  const { halle } = boss;
  for (const corps of [...halle.verins, ...halle.objets, ...halle.ennemis, ...halle.tirs, ...halle.mains, ...halle.effets]) corps.image.destroy();
  for (const boum of boss.boums) boum.image.destroy();
  boss.boums.length = 0;
  boss.grains.length = 0;
  for (const image of halle.images) image.destroy();
  boss.halle = null;
  scene.prairie.setVisible(true);
  scene.cameras.main.setBackgroundColor("rgba(0, 0, 0, 0)");
}
