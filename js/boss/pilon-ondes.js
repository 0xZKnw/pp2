// Les attaques au sol du Pilon : ondes de choc et décharges électriques.
// Le sol est vu en biais : un cercle au sol est dessiné comme un ovale. Une « portée » se mesure donc toujours sur l’axe horizontal.
const PILON_ARENE = { x: 900, y: 655, piliers: 26, marge: 14 };
const PILON_APLAT = PILON_ARENE.y / PILON_ARENE.x;
// Une onde brisée est rapide et laisse beaucoup de passages. Une onde lourde est lente, avec un ou deux passages très éloignés.
// « decalage » est l’angle entre les passages de deux ondes qui se suivent. « demi » est la moitié de l’ouverture d’un passage, en radians.
// L’onde pleine avance moins vite que les ondes brisées, pour laisser le temps de préparer son dash.
const PILON_ONDE = { depart: 110, vitesse: 520, vitessePleine: 400, epaisseur: 14, demi: 0.3, decalage: 0.3 };
const PILON_LOURDE = { vitesse: 320, demi: 0.36, decalage: 1.45, decalageUnique: 1.25, premier: 1, repos: 750 };
const PILON_FOUDRE = { annonce: 1000, active: 240, demi: 24 };

function porteeSol(dx, dy) {
  // Mesure une distance au sol en corrigeant l’aplatissement de la vue.
  return Math.hypot(dx, dy / PILON_APLAT);
}

function angleSol(dx, dy) {
  // Donne l’angle au sol dans le même repère que les passages d’une onde.
  return Math.atan2(dy / PILON_APLAT, dx);
}

function ecartAngle(a, b) {
  // Donne l’écart le plus court entre deux angles, entre 0 et π.
  const ecart = Math.abs(a - b) % (2 * Math.PI);
  return Math.min(ecart, 2 * Math.PI - ecart);
}

function creerPassages(nombre, angle) {
  // Répartit les passages d’une onde brisée à égale distance. Une onde pleine n’en a aucun.
  const passages = [];
  for (let i = 0; i < nombre; i++) passages.push(angle + i * 2 * Math.PI / nombre);
  return passages;
}

function preparerOnde(nombre, angle, lourde = false) {
  // Décrit une onde avant son départ : ses passages, leur largeur et sa vitesse.
  const vitesse = lourde ? PILON_LOURDE.vitesse : nombre ? PILON_ONDE.vitesse : PILON_ONDE.vitessePleine;
  return { passages: creerPassages(nombre, angle), demi: lourde ? PILON_LOURDE.demi : PILON_ONDE.demi, vitesse, lourde };
}

function dansPassage(onde, angle) {
  // Vrai si cet angle tombe dans une ouverture de l’onde.
  for (const passage of onde.passages) {
    if (ecartAngle(passage, angle) <= onde.demi) return true;
  }
  return false;
}

function ondeTouche(onde, avant, x, y) {
  // Vérifie si l’onde vient de balayer ce point. « avant » est son rayon à l’image précédente.
  const portee = porteeSol(x - onde.x, y - onde.y);
  if (portee < avant - PILON_ONDE.epaisseur || portee > onde.rayon + PILON_ONDE.epaisseur) return false;
  return !dansPassage(onde, angleSol(x - onde.x, y - onde.y));
}

function porteeJusquaCloture(arene, x, y, angle) {
  // Prolonge un rayon au sol jusqu’à la clôture, pour qu’aucune onde ne soit dessinée dehors.
  const px = (x - arene.x) / PILON_ARENE.x;
  const py = (y - arene.y) / PILON_ARENE.y;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const b = px * cos + py * sin;
  const c = px * px + py * py - 1;
  return PILON_ARENE.x * (-b + Math.sqrt(Math.max(0, b * b - c)));
}

function distanceSegment(x, y, ligne) {
  // Donne la distance entre un point et le trajet d’une décharge.
  const dx = ligne.x2 - ligne.x1;
  const dy = ligne.y2 - ligne.y1;
  const part = ((x - ligne.x1) * dx + (y - ligne.y1) * dy) / (dx * dx + dy * dy);
  const p = Math.max(0, Math.min(1, part));
  return Math.hypot(x - ligne.x1 - dx * p, y - ligne.y1 - dy * p);
}

function annoncerOnde(boss, prevue, progression) {
  // Dessine l’annonce et la retient pour l’écran du second joueur.
  const annonce = { x: boss.x, y: boss.y + PILON_PIED, prevue, progression };
  boss.annonces.push(annonce);
  dessinerAnnonceOnde(boss.vagues, boss.arene, annonce);
}

function dessinerAnnonceOnde(dessin, arene, { x, y, prevue, progression }) {
  // Teinte le sol que l’onde va balayer. Les passages restent vides et bordés de clair.
  const pas = Math.PI / 48;
  dessin.fillStyle(prevue.lourde ? 0xf0301c : prevue.passages.length ? 0xff7d22 : 0xffd98a, 0.1 + 0.24 * progression);
  for (let i = 0; i < 96; i++) {
    const angle = i * pas;
    if (dansPassage(prevue, angle + pas / 2)) continue;
    const points = [];
    for (const [cote, loin] of [[angle, 0], [angle, 1], [angle + pas, 1], [angle + pas, 0]]) {
      const portee = loin ? porteeJusquaCloture(arene, x, y, cote) : PILON_ONDE.depart;
      points.push({ x: x + Math.cos(cote) * portee, y: y + Math.sin(cote) * portee * PILON_APLAT });
    }
    dessin.fillPoints(points, true);
  }
  dessin.lineStyle(4, 0xfff0c0, 0.25 + 0.6 * progression);
  for (const passage of prevue.passages) {
    for (const cote of [-1, 1]) {
      const angle = passage + cote * prevue.demi;
      const portee = porteeJusquaCloture(arene, x, y, angle);
      dessin.lineBetween(x + Math.cos(angle) * PILON_ONDE.depart, y + Math.sin(angle) * PILON_ONDE.depart * PILON_APLAT,
        x + Math.cos(angle) * portee, y + Math.sin(angle) * portee * PILON_APLAT);
    }
  }
  if (prevue.passages.length) return;
  // Sans passage, trois anneaux complets se resserrent sur la presse : il faudra dasher au travers.
  for (let i = 0; i < 3; i++) {
    const portee = PILON_ONDE.depart + (150 + i * 130) * (1 - progression);
    dessin.strokeEllipse(x, y, 2 * portee, 2 * portee * PILON_APLAT, 48);
  }
}

function lacherOnde(boss, prevue) {
  // Libère l’onde annoncée depuis le pied de la presse.
  boss.ondes.push({ ...prevue, x: boss.x, y: boss.y + PILON_PIED, rayon: PILON_ONDE.depart, touches: [] });
}

function avancerOndesPilon(scene, boss, delta, temps) {
  // Agrandit les ondes et blesse chaque joueur une seule fois par onde. Un dash passe au travers.
  for (let i = boss.ondes.length - 1; i >= 0; i--) {
    const onde = boss.ondes[i];
    const avant = onde.rayon;
    onde.rayon += onde.vitesse * delta / 1000;
    dessinerOndePilon(boss.vagues, boss.arene, onde);
    for (const joueur of joueursPilon(scene)) {
      if (joueur.enDash || onde.touches.includes(joueur)) continue;
      if (!ondeTouche(onde, avant, joueur.x, joueur.y + PILON_PIED_JOUEUR)) continue;
      if (blesserParPilon(scene, joueur, PILON_DEGATS.onde, onde.x, onde.y, temps)) onde.touches.push(joueur);
    }
    if (onde.rayon > 2 * PILON_ARENE.x) boss.ondes.splice(i, 1);
  }
}

function dessinerOndePilon(dessin, arene, onde) {
  // Soulève les dalles du sol en cercle, avec une crête brûlante devant.
  const nombre = Math.ceil(onde.rayon * 2 * Math.PI / 20);
  const pleine = onde.passages.length === 0;
  for (let i = 0; i < nombre; i++) {
    const angle = i * 2 * Math.PI / nombre;
    if (dansPassage(onde, angle)) continue;
    if (onde.rayon > porteeJusquaCloture(arene, onde.x, onde.y, angle)) continue;
    const hasard = (i * 37 + Math.floor(onde.rayon / 40) * 13) % 11;
    const x = 2 * Math.round((onde.x + Math.cos(angle) * onde.rayon) / 2);
    const y = 2 * Math.round((onde.y + Math.sin(angle) * onde.rayon * PILON_APLAT) / 2);
    const haut = 12 + 2 * hasard + (pleine ? 10 : onde.lourde ? 18 : 0);
    // Les gravats qui retombent derrière la crête.
    const recul = 26 + hasard * 2;
    dessin.fillStyle(0x1c1d2a, 0.55);
    dessin.fillRect(x - Math.cos(angle) * recul - 6, y - Math.sin(angle) * recul * PILON_APLAT - hasard, 12, 6);
    dessin.fillStyle(0x05050b, 1);
    dessin.fillRect(x - 12, y - haut - 2, 24, haut + 6);
    dessin.fillStyle(hasard % 2 ? 0x5d5f74 : 0x474a5e, 1);
    dessin.fillRect(x - 10, y - haut, 20, haut + 2);
    dessin.fillStyle(pleine ? 0xfff0c0 : 0xffb84a, 1);
    dessin.fillRect(x - 10, y - haut, 20, 4);
    dessin.fillStyle(pleine ? 0xffb84a : onde.lourde ? 0xc01818 : 0xec4a12, 1);
    dessin.fillRect(x - 10, y - haut + 4, 20, onde.lourde ? 10 : 4);
  }
}

function choisirDecharges(piliers, joueur, nombre, hasard = Math.random) {
  // Relie des piliers éloignés. La première décharge passe toujours près du joueur, les autres quadrillent l’arène.
  const lignes = [];
  const total = piliers.length;
  const depart = Math.floor(hasard() * total);
  for (let i = 0; i < nombre; i++) {
    const a = (depart + Math.round(i * total / nombre)) % total;
    let b = (a + 7 + Math.floor(hasard() * 7)) % total;
    if (i === 0) {
      let meilleure = Infinity;
      for (let saut = 6; saut <= total - 6; saut++) {
        const autre = piliers[(a + saut) % total];
        const ligne = { x1: piliers[a].x, y1: piliers[a].y, x2: autre.x, y2: autre.y };
        const distance = distanceSegment(joueur.x, joueur.y + PILON_PIED_JOUEUR, ligne);
        if (distance < meilleure) {
          meilleure = distance;
          b = (a + saut) % total;
        }
      }
    }
    lignes.push({ a, b, x1: piliers[a].x, y1: piliers[a].y, x2: piliers[b].x, y2: piliers[b].y, temps: -i * 140, touches: [] });
  }
  return lignes;
}

function lancerDecharges(scene, boss, nombre) {
  // Ajoute des décharges à celles qui sont déjà annoncées.
  boss.decharges.push(...choisirDecharges(boss.arene.piliers, ciblePilon(scene, boss), nombre));
  scene.sonCombat?.("pilonCharge");
}

function avancerDecharges(scene, boss, delta, temps) {
  // Annonce chaque trajet pendant une seconde, puis fait claquer l’éclair d’un pilier à l’autre.
  for (let i = boss.decharges.length - 1; i >= 0; i--) {
    const ligne = boss.decharges[i];
    ligne.temps += delta;
    if (ligne.temps < 0) continue;
    if (ligne.temps < PILON_FOUDRE.annonce) {
      annoncerDecharge(boss, ligne);
      continue;
    }
    if (ligne.temps >= PILON_FOUDRE.annonce + PILON_FOUDRE.active) {
      boss.decharges.splice(i, 1);
      continue;
    }
    if (passeInstant(ligne.temps, delta, PILON_FOUDRE.annonce)) {
      scene.sonCombat?.("pilonFoudre");
      scene.cameras.main.shake(110, 0.005);
    }
    for (const rang of [0, 1, 2]) tracerArcPilon(boss.dessin, ligne.x1, ligne.y1, ligne.x2, ligne.y2, 26, boss.age, rang * 7 + i, rang ? 5 : 12);
    for (const joueur of joueursPilon(scene)) {
      if (joueur.enDash || ligne.touches.includes(joueur)) continue;
      if (distanceSegment(joueur.x, joueur.y + PILON_PIED_JOUEUR, ligne) > PILON_FOUDRE.demi) continue;
      if (blesserParPilon(scene, joueur, PILON_DEGATS.foudre, joueur.x, joueur.y - 1, temps)) ligne.touches.push(joueur);
    }
  }
}

function annoncerDecharge(boss, ligne) {
  // Trace au sol la bande dangereuse et des tirets bleus qui filent d’un pilier vers l’autre.
  const p = ligne.temps / PILON_FOUDRE.annonce;
  const dx = ligne.x2 - ligne.x1;
  const dy = ligne.y2 - ligne.y1;
  const longueur = Math.hypot(dx, dy);
  boss.dessin.lineStyle(2 * PILON_FOUDRE.demi, 0x58c8f4, 0.08 + 0.2 * p);
  boss.dessin.lineBetween(ligne.x1, ligne.y1, ligne.x2, ligne.y2);
  boss.dessin.lineStyle(4, 0xbdf4ff, 0.4 + 0.6 * p);
  for (let d = ligne.temps * 0.5 % 44; d < longueur; d += 44) {
    const fin = Math.min(longueur, d + 22);
    boss.dessin.lineBetween(ligne.x1 + dx * d / longueur, ligne.y1 + dy * d / longueur, ligne.x1 + dx * fin / longueur, ligne.y1 + dy * fin / longueur);
  }
}

function tracerArcPilon(dessin, x1, y1, x2, y2, ampleur, age, graine, epaisseur) {
  // Dessine un éclair anguleux qui change de forme toutes les 55 millisecondes, sans tirage au hasard.
  const longueur = Math.hypot(x2 - x1, y2 - y1);
  const morceaux = Math.max(3, Math.round(longueur / 38));
  const moment = Math.floor(age / 55) + graine * 17;
  const points = [];
  for (let i = 0; i <= morceaux; i++) {
    const p = i / morceaux;
    const bout = i === 0 || i === morceaux ? 0 : 1;
    const ecart = bout * ampleur * Math.sin(moment * 12.9 + i * 78.2 + graine);
    points.push([
      4 * Math.round((x1 + (x2 - x1) * p - (y2 - y1) / longueur * ecart) / 4),
      4 * Math.round((y1 + (y2 - y1) * p + (x2 - x1) / longueur * ecart) / 4),
    ]);
  }
  for (const [largeur, couleur, opacite] of [[epaisseur + 6, 0x1f6fb8, 0.45], [epaisseur, 0x58c8f4, 1], [Math.max(2, epaisseur / 3), 0xffffff, 1]]) {
    dessin.lineStyle(largeur, couleur, opacite);
    for (let i = 0; i < morceaux; i++) dessin.lineBetween(points[i][0], points[i][1], points[i + 1][0], points[i + 1][1]);
  }
}
