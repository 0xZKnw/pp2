// Les deux fins du duel contre Aratyr du Chaos (aratyr-duel.js).
// Si le joueur perd toute sa vie pendant le duel, il tombe à genoux et Aratyr le transperce de son espadon :
// un immense halo du chaos jaillit de son corps, tout s’assombrit et la partie se termine.
// S’il réussit la charge croisée, les deux combattants se croisent d’un seul coup et se retrouvent dos à dos.
// Après un silence, les lames d’Aratyr cèdent : son espadon s’envole, puis retombe sur lui et le transperce.
// Il s’affaisse et tombe en cendres. Un éclair efface l’abîme, le sol d’origine revient
// et le jeu reprend avec la récompense du boss.
// Ses poses viennent d’outils/aratyr-duel.py. Les durées sont en millisecondes et les distances en pixels du jeu.

// Instants de la défaite du joueur : l’estoc, le halo, puis le noir.
const ARATYR_ESTOC = { plonge: 800, halo: 1800, noir: 4000, fin: 4900 };
// Instants de la chute d’Aratyr après la charge croisée : le silence, ses lames qui cèdent, il titube, tombe à genoux,
// l’espadon retombe et le transperce, il s’affaisse, son œil s’éteint, il tombe en cendres, puis l’abîme disparaît.
const ARATYR_FIN = {
  silence: 1300, titube: 1900, genou: 2700, chute: 3500, plante: 3950,
  affaisse: 4600, eteint: 5300, cendre: 5800, aube: 7300, fin: 8600,
};
const ARATYR_CROISEMENT = 190; // Après la charge croisée, distance de chacun au point où ils se sont croisés.
// L’espadon planté dans Aratyr : sa main sur la garde, en pixels du jeu depuis ses pieds quand il regarde vers la droite,
// et l’angle de sa lame vers le bas. Ces valeurs viennent d’ESPADON_PLANTE dans outils/aratyr-duel.py.
const ARATYR_ESPADON_PLANTE = { x: -24, y: -280, angle: 86 * Math.PI / 180 };
// Dans aratyr-espadon.png, la main se place à 27 pixels du bord gauche, au milieu de la hauteur.
const ARATYR_ESPADON_PRISE = 27 / 144;

// ---------- Le joueur perd ----------

function commencerEstocAratyr(scene, boss) {
  // Le joueur n’a plus de vie : il tombe à genoux et lâche son épée. Aratyr ramène son espadon en arrière.
  const duel = boss.duel;
  changerEtatAratyr(scene, boss, "estoc", true);
  duel.passe = "estoc";
  duel.ralenti = 1;
  duel.attente = null;
  duel.touche.setVisible(false);
  duel.espace.setVisible(false);
  rapprocherDuel(scene, boss);
  duel.pose = { genou: true };
  duel.halo = scene.add.image(0, 0, "aratyr-halo", 0).setDepth(3.06).setVisible(false);
  scene.sonCombat?.("aratyrRacle");
  cadrerDuel(scene, boss, "profil", true);
}

function avancerEstocAratyr(scene, boss, delta) {
  // Aratyr plonge son espadon dans le joueur agenouillé et le tient embroché. Un immense halo du chaos jaillit
  // alors du corps du joueur, puis tout s’assombrit et la partie se termine.
  const E = ARATYR_ESTOC;
  const t = boss.etatTemps;
  const duel = boss.duel;
  const joueur = scene.joueur;
  const corps = { x: joueur.x, y: joueur.y + CATHEDRALE_PIEDS - 40 };
  avancerEffetsDuel(scene, boss, delta);
  // Il recule son espadon, le plonge, puis respire, le joueur embroché.
  let image = 0;
  if (t >= E.plonge) image = 1;
  if (t >= E.plonge + 160) image = 2 + Math.floor((t - E.plonge - 160) / 240) % 4;
  montrerAratyrDuel(boss, "duel", ARATYR_DUEL_IMAGES.estoc + image);
  if (passeInstant(t, delta, E.plonge)) {
    // Un éclair blanc, comme aux chocs des lames : un éclair rouge blanchirait l’image négative de l’impact.
    boss.eclair = 0.5;
    boss.eclairCouleur = 0xf2e6ff;
    scene.cameras.main.shake(420, 0.02);
    scene.sonCombat?.("aratyrTaille");
    scene.sonCombat?.("impact");
    // La lame ressort dans son dos : le chaos jaillit de ce côté.
    const dos = duel.cote > 0 ? Math.PI : 0;
    semerGrains(boss, corps.x - duel.cote * 30, corps.y + 10, 40, { couleurs: ARATYR_ETINCELLES, force: 380, angle: dos, ouverture: 0.9, duree: 700, taille: 4, gravite: 600 });
    frapperImpactDuel(boss, 1);
    cadrerDuel(scene, boss, "joueur", true);
  }
  if (passeInstant(t, delta, E.halo)) {
    scene.sonCombat?.("aratyrBrume");
    scene.sonCombat?.("aratyrOeil");
    scene.cameras.main.shake(2200, 0.008);
    boss.eclair = 0.5;
    boss.eclairCouleur = ARATYR_VIOLET;
    duel.hud.setVisible(false);
    // Le halo est immense : la caméra recule et se centre sur le joueur pour le montrer en entier.
    boss.cadre = { x: corps.x, y: corps.y - 20, zoom: 0.85, lenteur: 300 };
    boss.coupe = true;
  }
  if (t >= E.halo) faireJaillirHalo(boss, corps, t - E.halo, delta);
  // La nuit tombe sur tout, sauf le halo dessiné au-dessus d’elle. Puis le halo s’éteint à son tour.
  boss.nuit = 0.75 * part(t, E.halo, E.halo + 900) + 0.25 * part(t, E.noir, E.fin - 300);
  if (passeInstant(t, delta, E.fin)) terminerPartieAratyr(scene);
}

function faireJaillirHalo(boss, corps, age, delta) {
  // Le halo grandit vite autour du joueur, puis palpite. Des rayons et des braises montent de son corps.
  const E = ARATYR_ESTOC;
  const halo = boss.duel.halo;
  const grandit = adoucir(age / 1100);
  const eteint = part(age, E.noir - E.halo, E.fin - E.halo);
  halo.setVisible(true).setFrame(Math.floor(age / 90) % 4).setPosition(corps.x, corps.y);
  halo.setScale(0.6 + 2.8 * grandit + 0.08 * Math.sin(age / 120)).setAlpha(1 - eteint);
  for (let i = 0; i < 5; i++) {
    const x = Math.round(corps.x + (i - 2) * 14 + Math.sin(age / 200 + i) * 6);
    const hauteur = Math.round(260 + 340 * grandit);
    boss.dessin.fillStyle(i % 2 === 0 ? ARATYR_VIOLET : 0xe2b8ff, (0.35 - 0.05 * Math.abs(i - 2)) * (1 - eteint));
    boss.dessin.fillRect(x - 2, corps.y - hauteur, 4, hauteur);
  }
  if (Math.random() < delta / 30 * (1 - eteint)) {
    semerGrains(boss, corps.x + (Math.random() - 0.5) * 50, corps.y, 2, { couleurs: ARATYR_ETINCELLES, force: 260, angle: -Math.PI / 2, ouverture: 0.8, duree: 900, taille: 3 });
  }
}

function rapprocherDuel(scene, boss) {
  // Remet Aratyr face au joueur, à la distance où leurs lames se touchent : les images de l’estoc le supposent.
  // Près du bord du disque, c’est le joueur qui se décale.
  const duel = boss.duel;
  const joueur = scene.joueur;
  duel.cote = boss.x >= joueur.x ? 1 : -1;
  boss.hauteur = 0;
  const x = limiterAratyrDuel(boss, joueur.x + duel.cote * ARATYR_DUEL_ECART);
  joueur.x = x - duel.cote * ARATYR_DUEL_ECART;
  placerAratyrDuel(scene, boss, x, -duel.cote);
}

function terminerPartieAratyr(scene) {
  // Sa vie tombe enfin à zéro : comme après une chute ordinaire, la partie s’arrête et son bilan s’ouvre.
  // La toile perd son filtre et la touche Espace revient à la page avant que le bilan s’ouvre.
  scene.game.canvas.style.filter = "";
  libererEspaceDuel(scene, scene.boss.duel);
  scene.joueur.pv = 0;
  scene.estMort = true;
  sonParadoxe.pause();
  scene.scene.pause();
  partie.inert = false;
  afficherFinPartie(scene);
}

// ---------- Le joueur gagne ----------

function commencerFinAratyr(scene, boss) {
  // La charge croisée réussit : en un éclair, les deux combattants se croisent et se retrouvent dos à dos,
  // chacun dans la direction de sa course. Le jeu se fige, l’image s’inverse,
  // et un trait de lumière reste suspendu là où ils se sont croisés.
  const duel = boss.duel;
  const joueur = scene.joueur;
  const milieu = (joueur.x + boss.x) / 2;
  const hauteur = joueur.y + CATHEDRALE_PIEDS - 110;
  changerEtatAratyr(scene, boss, "fin", true);
  duel.passe = "fin";
  duel.ralenti = 1;
  joueur.x = limiterJoueurDuel(boss, milieu + duel.cote * ARATYR_CROISEMENT);
  placerAratyrDuel(scene, boss, limiterAratyrDuel(boss, milieu - duel.cote * ARATYR_CROISEMENT), -duel.cote);
  poserAratyr(boss, "taille");
  boss.image = 5;
  duel.pose = poseApresCroisement(boss);
  duel.hud.setVisible(false);
  duel.espadon = scene.add.image(0, 0, "aratyr-espadon").setOrigin(ARATYR_ESPADON_PRISE, 0.5).setScale(2).setDepth(3.07).setVisible(false);
  duel.trait = { x: Math.round(milieu), y: hauteur, age: 0, duree: 1600, longueur: 760 };
  frapperImpactDuel(boss, 2);
  // Un éclair léger : plus fort, il noierait les silhouettes de l’image d’impact.
  boss.eclair = 0.3;
  boss.eclairCouleur = 0xffffff;
  scene.cameras.main.shake(500, 0.02);
  semerGrains(boss, milieu, hauteur, 60, { couleurs: ARATYR_ETINCELLES, force: 420, duree: 900, taille: 4, gravite: 300 });
  scene.sonCombat?.("aratyrTaille");
  scene.sonCombat?.("aratyrFracas");
  scene.sonCombat?.("impact");
  // Plan bas et large sur les deux combattants dos à dos. Pendant le silence, la caméra s’approche lentement.
  boss.cadre = { x: milieu, y: hauteur - 20, zoom: 1.15, lenteur: 300 };
  boss.coupe = true;
}

function avancerFinAratyr(scene, boss, delta) {
  // Enchaîne le silence après la charge croisée, la chute d’Aratyr, puis le retour au jeu.
  const F = ARATYR_FIN;
  const t = boss.etatTemps;
  avancerEffetsDuel(scene, boss, delta);
  if (t < F.titube) cederLamesAratyr(scene, boss, t, delta);
  else if (t < F.aube) transpercerAratyr(scene, boss, t, delta);
  else ramenerJour(scene, boss, t, delta);
  faireVolerEspadon(boss, delta);
}

function cederLamesAratyr(scene, boss, t, delta) {
  // Silence : ils restent dos à dos, figés dans leur geste, pendant que le trait de lumière s’efface.
  // Puis les lames d’Aratyr cèdent : sa lame du chaos vole en éclats et son espadon s’envole en tournoyant.
  const F = ARATYR_FIN;
  const duel = boss.duel;
  if (t < F.silence) {
    poserAratyr(boss, "taille");
    boss.image = 5;
    duel.pose = poseApresCroisement(boss);
    boss.cadre.zoom = 1.15 + 0.2 * part(t, 0, F.silence);
    return;
  }
  montrerAratyrDuel(boss, "duel", ARATYR_DUEL_IMAGES.fin + 2);
  duel.pose = poseApresCroisement(boss);
  if (t >= F.silence + 300) duel.pose = poseReposDuel(boss);
  if (passeInstant(t, delta, F.silence)) {
    const main = pointDuel(boss, { x: 232, y: 138 });
    duel.vol = { x: main.x, y: main.y, vx: -boss.sens * 260, vy: -1700, rotation: 0, tourne: 16 };
    duel.espadon.setVisible(true).setFlipY(false);
    semerGrains(boss, main.x, main.y, 50, { couleurs: ARATYR_ETINCELLES, force: 360, duree: 800, taille: 4, gravite: 500 });
    jouerEffetAratyr(scene, main.x, main.y + 30, "aratyr-eclat", 3.05);
    frapperImpactDuel(boss, 1);
    scene.sonCombat?.("aratyrFracas");
    scene.cameras.main.shake(300, 0.012);
    cadrerDuel(scene, boss, "large", true);
  }
}

function poseApresCroisement(boss) {
  // Le joueur, plié au bout de sa course, la lame tendue derrière lui vers le sol.
  return poseDuel(boss, 2.4, 2.9, { x: 3, y: 4 }, 0, 7);
}

function faireVolerEspadon(boss, delta) {
  // Fait tournoyer l’espadon arraché : il monte en ralentissant, puis disparaît loin au-dessus de l’écran.
  const vol = boss.duel.vol;
  if (!vol) return;
  const secondes = delta / 1000;
  vol.vy += 500 * secondes;
  vol.x += vol.vx * secondes;
  vol.y += vol.vy * secondes;
  vol.rotation += vol.tourne * secondes;
  boss.duel.espadon.setPosition(vol.x, vol.y).setRotation(vol.rotation);
  if (vol.y < boss.y - 1500) {
    boss.duel.vol = null;
    boss.duel.espadon.setVisible(false);
  }
}

function transpercerAratyr(scene, boss, t, delta) {
  // Il titube, tombe à genoux, la tête levée. L’espadon retombe du ciel et le transperce. Il s’affaisse,
  // son œil s’éteint, puis il tombe en cendres.
  const F = ARATYR_FIN;
  const duel = boss.duel;
  const pieds = boss.y + ARATYR_PIEDS;
  let image = 3;
  if (t >= F.genou) image = 4;
  if (t >= F.plante) image = 5;
  if (t >= F.affaisse) image = 6;
  if (t >= F.eteint) image = 7;
  montrerAratyrDuel(boss, "duel", ARATYR_DUEL_IMAGES.fin + image);
  duel.pose = poseReposDuel(boss);
  if (passeInstant(t, delta, F.titube)) cadrerDuel(scene, boss, "contre", true);
  if (passeInstant(t, delta, F.genou)) {
    scene.sonCombat?.("aratyrPas");
    jouerEffetAratyr(scene, boss.x, pieds, "aratyr-poussiere", 3.05);
    cadrerDuel(scene, boss, "profil", true);
  }
  if (passeInstant(t, delta, F.chute)) {
    duel.vol = null;
    scene.sonCombat?.("lame");
  }
  if (t >= F.chute && t < F.plante) faireTomberEspadon(boss, part(t, F.chute, F.plante));
  if (passeInstant(t, delta, F.plante)) {
    duel.espadon.setVisible(false);
    boss.eclair = 0.8;
    boss.eclairCouleur = 0xf2e6ff;
    scene.cameras.main.shake(600, 0.024);
    scene.sonCombat?.("aratyrPilier");
    scene.sonCombat?.("impact");
    const torse = pointDuel(boss, { x: 186, y: 150 });
    semerGrains(boss, torse.x, torse.y, 40, { couleurs: ARATYR_ETINCELLES, force: 300, duree: 700, taille: 4, gravite: 600 });
    ondeAnubis(boss, boss.x, pieds, 500, 800, ARATYR_VIOLET, 0.42);
    jouerEffetAratyr(scene, boss.x, pieds, "aratyr-poussiere", 3.05);
    cadrerDuel(scene, boss, "contre", true);
  }
  if (passeInstant(t, delta, F.eteint)) {
    // Son œil s’éteint en lâchant une dernière lueur.
    const oeil = pointDuel(boss, { x: 206, y: 120 });
    semerGrains(boss, oeil.x, oeil.y, 10, { couleurs: ARATYR_ETINCELLES, force: 90, angle: -Math.PI / 2, ouverture: 1.2, duree: 700, taille: 3 });
    scene.sonCombat?.("aratyrOeil");
  }
  if (passeInstant(t, delta, F.cendre)) {
    scene.sonCombat?.("aratyrBrume");
    cadrerDuel(scene, boss, "large", false);
  }
  if (t >= F.cendre) {
    // Il tombe en cendres : son corps pâlit pendant que des cendres s’envolent.
    boss.presence = 1 - part(t, F.cendre, F.aube - 200);
    if (Math.random() < delta / 18) {
      semerGrains(boss, boss.x + (Math.random() - 0.5) * 120, pieds - Math.random() * 260, 2, { couleurs: ARATYR_POUSSIERE, force: 120, angle: -Math.PI / 2 - 0.4, ouverture: 0.8, duree: 1400, taille: 4 });
    }
  }
}

function faireTomberEspadon(boss, chute) {
  // L’espadon tombe pointe en avant, le long de sa lame, jusqu’à la place qu’il a dans l’image où il le transperce.
  const P = ARATYR_ESPADON_PLANTE;
  const espadon = boss.duel.espadon;
  // Quand Aratyr regarde vers la gauche, son dessin est retourné : l’angle de la lame passe de l’autre côté
  // de la verticale, et l’espadon se retourne aussi pour garder sa face claire du même côté.
  let angle = P.angle;
  if (boss.sens < 0) angle = Math.PI - P.angle;
  const garde = { x: boss.x + boss.sens * P.x, y: boss.y + ARATYR_PIEDS + P.y };
  const distance = 1300 * (1 - chute * chute);
  espadon.setVisible(true).setFlipY(boss.sens < 0).setRotation(angle);
  espadon.setPosition(garde.x - Math.cos(angle) * distance, garde.y - Math.sin(angle) * distance);
}

function ramenerJour(scene, boss, t, delta) {
  // Un éclair blanc efface l’abîme : le sol d’origine revient, le joueur reprend la main, puis le combat s’achève.
  const F = ARATYR_FIN;
  if (passeInstant(t, delta, F.aube)) {
    boss.eclair = 1;
    boss.eclairCouleur = 0xffffff;
    boss.sprite.setVisible(false);
    retirerAbime(scene, boss);
    finirDuelAratyr(scene, boss);
    // Les bandes noires s’en vont et l’interface revient.
    boss.cinematique = false;
    afficherBanniereVictoire(scene);
  }
  // La caméra revient sur le joueur, qui peut de nouveau marcher.
  boss.cadre = { x: scene.joueur.x, y: scene.joueur.y, zoom: 1, lenteur: 400 };
  if (passeInstant(t, delta, F.fin)) {
    nettoyerAratyr(scene, boss);
    terminerBoss(scene, boss);
  }
}

function retirerAbime(scene, boss) {
  // Efface le disque, ses traînées de lumière et ses débris, puis remet le sol de départ sous le joueur.
  const abime = boss.abime;
  abime.disque.destroy();
  abime.lumiere.destroy();
  for (const debris of abime.debris) debris.sprite.destroy();
  boss.abime = null;
  scene.prairie.setTexture(solInitial(scene.bossDemo));
}

function finirDuelAratyr(scene, boss) {
  // Rend au joueur sa pose ordinaire et ses armes, puis retire tout l’affichage du duel, son filtre et sa touche Espace.
  const duel = boss.duel;
  scene.events.off("postupdate", tenirJoueurDuel, scene);
  scene.game.canvas.style.filter = "";
  libererEspaceDuel(scene, duel);
  rendreArmesDuel(duel);
  scene.corpsJoueur.setVisible(true);
  duel.pose = null;
  for (const objet of [duel.hud, duel.genou, duel.halo, duel.espadon]) {
    if (objet) objet.destroy();
  }
}

function nettoyerAratyr(scene, boss) {
  // Libère tout ce que terminerBoss ne connaît pas, puis rend la caméra et l’interface au joueur.
  const objets = ["voile", "ecran", "brumeDerriere", "brumeDevant", "lueur", "oeilBrume", "calqueGrains",
    "grosPlan", "silhouettePlan", "silhouette", "lameGeante", "joueurPlan", "fente"];
  for (const nom of objets) {
    if (boss[nom]) {
      boss[nom].destroy();
      boss[nom] = null;
    }
  }
  boss.cinematique = false;
  scene.cameras.main.setZoom(1);
  compenserRecul(scene, boss);
  for (const objet of [scene.barreVie, scene.indicateurDash, scene.inventaireArmes]) objet.setAlpha(1);
  for (const element of boss.interfacePage) element.style.opacity = "";
  scene.indicateurVague.style.visibility = "";
  retirerCarteAratyr(boss);
}
