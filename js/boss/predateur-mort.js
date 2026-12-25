// Mort du Prédateur : le joueur ouvre un portail sous lui, il s’accroche au bord, et le portail se referme sur son cou.
// La scène est une vidéo. Le jeu reprend sur la tête coupée, posée dans le nid.
const AGONIE = { noir: 900, retour: 12200, victoire: 13300, fin: 15600 }; // En millisecondes. La vidéo occupe le temps entre noir et retour.
const AGONIE_RESTES = { tete: [327, 156], mains: [[-126, 136], [-370, 172]], joueur: [112, 262] }; // Places de la dernière image du film, depuis le centre du nid.

function commencerAgoniePredateur(scene, boss) {
  // Il n’a plus de vie : tout se fige sur un éclair, et le joueur ne peut plus être blessé.
  exposer(scene, boss, false);
  exposer(scene, boss.pattes, false);
  changerEtatPredateur(scene, boss, "agonie", true);
  boss.gel = 320;
  boss.eclair = 1;
  boss.eclairCouleur = 0xfff0dc;
  boss.voileCouleur = 0x000000;
  scene.cameras.main.shake(600, 0.024);
  scene.sonCombat?.("predateurRugit");
  const { chutes } = boss.colosse;
  for (const pierre of chutes) pierre.image.destroy();
  chutes.length = 0;
  for (const rocher of [...boss.colosse.rochers]) briserRocher(scene, boss, rocher);
  scene.tweens.add({ targets: boss.hud, alpha: 0, duration: 400 });
}

function avancerAgoniePredateur(scene, boss, delta) {
  // Enchaîne le noir, la vidéo du portail, puis le retour dans le nid.
  const t = boss.etatTemps;
  if (t < AGONIE.noir) {
    boss.voileOpacite = part(t, 250, AGONIE.noir - 100);
    return;
  }
  if (!boss.tranchee) {
    lancerFilm(scene, boss);
    poserRestes(scene, boss);
  }
  boss.voileOpacite = 1 - part(t, AGONIE.retour, AGONIE.retour + 700);
  if (t < AGONIE.retour) return suivreFilm(boss, AGONIE.noir, AGONIE.retour, delta);
  finirAgonie(scene, boss, t, delta);
}

function poserRestes(scene, boss) {
  // Sous le film, remplace la bête par sa tête et ses mains coupées. Le joueur attend à côté.
  const { colosse, arene } = boss;
  colosse.bete.image.setVisible(false);
  const poser = ([x, y], nom) => scene.add.image(arene.x + x, arene.y + y, nom).setScale(2).setDepth(-0.3);
  const { tete, mains, joueur } = AGONIE_RESTES;
  boss.tranchee = poser(tete, "bete-tranchee");
  boss.mains = mains.map((place, i) => poser(place, "bete-main").setFlipX(i === 1).setDepth(-0.2));
  const [x, y] = joueur;
  scene.joueur.setPosition(arene.x + x, arene.y + y);
  boss.hud.setVisible(false);
  ravagerArene(scene, boss);
}

function finirAgonie(scene, boss, t, delta) {
  // Épuisé, le joueur met un genou à terre. Puis la victoire est annoncée.
  const { tranchee, arene } = boss;
  if (boss.cine) {
    retirerCineAnubis(boss);
    document.getElementById("partie").classList.add("cinematique");
  }
  // La mare continue de s’étendre sous la tête.
  const mare = 1 + 0.5 * part(t, AGONIE.retour, AGONIE.fin);
  boss.dessin.fillStyle(0x3a070d, 1);
  remplirOvale(boss.dessin, arene.x + 204, arene.y + 164, 384 * mare, 84 * mare);
  boss.dessin.fillStyle(0x5c0c14, 1);
  remplirOvale(boss.dessin, arene.x + 166, arene.y + 154, 226 * mare, 50 * mare);
  boss.cadre = { x: arene.x + 160, y: arene.y + 110, lenteur: 0, zoom: boss.vueLarge * (1.3 - 0.3 * part(t, AGONIE.retour, AGONIE.fin)) };
  boss.marionnette = t < AGONIE.victoire ? { image: MALMENE.genou, profondeur: 1.6 } : null;
  if (passeInstant(t, delta, AGONIE.victoire)) afficherBanniereVictoire(scene);
  if (t < AGONIE.fin) return;
  boss.setPosition(tranchee.x, tranchee.y + 60);
  creerRecompenseBoss(scene, boss);
  nettoyerPredateur(scene, boss);
  terminerBoss(scene, boss);
}
