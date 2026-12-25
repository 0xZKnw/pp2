// Le Pilon vu par l’invité en coop. L’hôte envoie quelques nombres et l’invité refait lui-même les dessins les plus lourds.
// Sans ce résumé, chaque message pèserait près de cent kilo-octets pendant une rafale.

function resumerPilon(boss) {
  // Réunit ce qu’il faut pour redessiner la clôture, les ondes et leurs annonces.
  if (!boss?.pilon || !boss.arene.piliers[0].image.active) return undefined;
  const { arene } = boss;
  const net = (valeur) => Math.round(valeur * 1000) / 1000;
  const onde = (o) => [Math.round(o.x), Math.round(o.y), o.demi, o.lourde ? 1 : 0, ...o.passages.map(net)];
  return {
    x: arene.x, y: arene.y, allumes: arene.piliers.map((pilier) => pilier.allume ? 1 : 0), fermee: arene.fermee ? 1 : 0,
    fort: arene.onde > 0 ? 1 : 0, age: Math.round(boss.age),
    ondes: boss.ondes.map((o) => [Math.round(o.rayon), ...onde(o)]),
    annonces: boss.annonces.map((a) => [net(a.progression), ...onde({ ...a.prevue, x: a.x, y: a.y })]),
  };
}

function lireOndePilon(liste) {
  // Refait une onde à partir de sa liste de nombres, ou renvoie null si elle est abîmée.
  if (!Array.isArray(liste) || liste.length < 5 || liste.length > 13 || !liste.every(Number.isFinite)) return null;
  const [mesure, x, y, demi, lourde, ...passages] = liste;
  return { mesure, x, y, demi, lourde: lourde === 1, passages };
}

function dessinerPilonInvite(scene, resume) {
  // Redessine les attaques au sol et la clôture chez l’invité à chaque message reçu.
  if (!resume && !scene.pilonInvite) return;
  scene.pilonInvite ??= {
    vagues: scene.add.graphics().setDepth(-0.6), arcs: scene.add.graphics().setDepth(-0.6), devant: scene.add.graphics().setDepth(3.55),
  };
  const { vagues, arcs, devant } = scene.pilonInvite;
  for (const dessin of [vagues, arcs, devant]) dessin.clear();
  if (!resume || !Number.isFinite(resume.x) || !Number.isFinite(resume.y) || !Number.isFinite(resume.age)) return;
  const arene = { x: resume.x, y: resume.y };
  for (const liste of (resume.annonces || []).slice(0, 4)) {
    const prevue = lireOndePilon(liste);
    if (prevue) dessinerAnnonceOnde(vagues, arene, { x: prevue.x, y: prevue.y, prevue, progression: Math.min(1, prevue.mesure) });
  }
  for (const liste of (resume.ondes || []).slice(0, 20)) {
    const onde = lireOndePilon(liste);
    if (onde) dessinerOndePilon(vagues, arene, { ...onde, rayon: Math.min(onde.mesure, 2 * PILON_ARENE.x) });
  }
  const piliers = placerPiliers(arene.x, arene.y);
  for (let i = 0; i < piliers.length; i++) piliers[i].allume = resume.allumes?.[i] === 1;
  tracerCloture(arcs, devant, piliers, resume.fermee === 1, resume.fort === 1, resume.age);
}

function reculerVueInvite(scene, resume, delta) {
  // Recule la caméra de l’invité pendant ce combat, puis lui rend sa vue normale.
  const camera = scene.cameras.main;
  const but = resume ? zoomPilon(scene.scale) : 1;
  if (camera.zoom === but) return;
  const suivant = camera.zoom + (but - camera.zoom) * (1 - Math.exp(-delta / 260));
  camera.setZoom(Math.abs(suivant - but) < 0.002 ? but : suivant);
}
