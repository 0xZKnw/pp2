// Le combo de la Double hache : huit coups secs, une hache puis l’autre, et le dernier des deux à la fois.
// Chaque coup s’arme, reste un instant suspendu, part d’un coup sec puis se fige avant de revenir.
// Les temps sont des fractions du coup (u, de 0 à 1). Les angles sont en degrés, par rapport à la cible.
// Main 0 : la main mécanique. Main 1 : la seconde main.

const reposHaches = [-55, 55]; // Les deux haches attendent écartées devant le joueur.
const longueurVolHache = 250; // Distance atteinte par la hache lancée au sixième coup, en pixels.
const porteeFissure = 210; // Longueur de la fissure de sang du deuxième coup, en pixels.
const rayonAnneauSang = 100; // Rayon de l’onde de sang du bond, en pixels.
const reculAnneauSang = 60; // L’onde du bond naît devant le joueur, en pixels.
const paletteSang = [null, [52, 6, 16], [110, 12, 28], [170, 20, 40], [222, 42, 58], [255, 128, 112]];

// mouvement : « arme » s’élance en douceur, « frappe » part d’un coup sec, « tenue » ne bouge pas.
// coupes : moments où la hache blesse. nouveau : ce passage peut toucher de nouveau les mêmes ennemis.
const coupsHaches = [
  {
    nom: "Entaille", duree: 380, force: 1, sens: [1, -1],
    cles: [
      { u: .22, l0: -140, elan: -2, tour: -10 },
      { u: .34, mouvement: "tenue" },
      { u: .44, mouvement: "frappe", l0: 75, elan: 6, fente: 1, tour: 15 },
      { u: .72, mouvement: "tenue" },
      { u: 1, l0: reposHaches[0], elan: 0, fente: 0, tour: 0 },
    ],
    coupes: [{ de: .34, a: .48, mains: [0] }],
  },
  {
    nom: "Couperet", duree: 440, force: 1.1, sens: [1, 1],
    // La hache passe au-dessus de la tête et s’abat droit devant : le sol se fend jusqu’à 210 px.
    cles: [
      { u: .25, l1: -190, elan: -3, tour: 10 },
      { u: .36, mouvement: "tenue" },
      { u: .45, mouvement: "frappe", l1: 5, elan: 8, fente: 1, tour: 0 },
      { u: .78, mouvement: "tenue" },
      { u: 1, l1: reposHaches[1], elan: 0, fente: 0 },
    ],
    coupes: [{ de: .36, a: .48, mains: [1] }],
    evenements: [{ u: .45, effet: "fissure" }],
  },
  {
    nom: "Faux", duree: 440, force: 1.1, sens: [-1, -1],
    // Un grand revers qui fauche 240 degrés devant le joueur.
    cles: [
      { u: .25, l0: 125, elan: -2, tour: 25 },
      { u: .34, mouvement: "tenue" },
      { u: .47, mouvement: "frappe", l0: -120, elan: 5, fente: 1, tour: -25 },
      { u: .74, mouvement: "tenue" },
      { u: 1, l0: reposHaches[0], elan: 0, fente: 0, tour: 0 },
    ],
    coupes: [{ de: .34, a: .5, mains: [0] }],
  },
  {
    nom: "Toupie", duree: 520, force: 1.2, sens: [1, 1],
    // Le joueur fait un tour complet, la seconde hache tendue : tout autour de lui est touché.
    cles: [
      { u: .2, l1: 90, tour: -25 },
      { u: .27, mouvement: "tenue" },
      { u: .64, mouvement: "lineaire", l1: 450, tour: 335, fente: 1 },
      { u: .8, mouvement: "tenue" },
      { u: 1, l1: reposHaches[1] + 360, tour: 360, fente: 0 },
    ],
    coupes: [{ de: .27, a: .66, mains: [1] }],
  },
  {
    nom: "Rafale", duree: 460, force: .65, sens: [1, -1],
    // Trois petits coups hachés de la main mécanique. Chacun touche de nouveau.
    cles: [
      { u: .12, l0: -85, elan: -1 },
      { u: .2, mouvement: "frappe", l0: 25, elan: 3, fente: 1 },
      { u: .3, mouvement: "tenue" },
      { u: .37, mouvement: "frappe", l0: -65, elan: 1 },
      { u: .46, mouvement: "tenue" },
      { u: .53, mouvement: "frappe", l0: 55, elan: 7 },
      { u: .78, mouvement: "tenue" },
      { u: 1, l0: reposHaches[0], elan: 0, fente: 0 },
    ],
    coupes: [
      { de: .12, a: .23, mains: [0] },
      { de: .3, a: .4, mains: [0], nouveau: true },
      { de: .46, a: .56, mains: [0], nouveau: true },
    ],
  },
  {
    nom: "Lancer", duree: 700, force: 1, sens: [1, 1],
    // La seconde hache part en tournoyant jusqu’à 250 px puis revient dans la main : elle touche à l’aller et au retour.
    cles: [
      { u: .18, l1: -150, elan: -2, tour: 15 },
      { u: .26, mouvement: "frappe", l1: 0, elan: 5, fente: 1, tour: -5 },
      { u: .8, mouvement: "tenue" },
      { u: .86, mouvement: "frappe", elan: -2, fente: 0, tour: 0 },
      { u: 1, l1: reposHaches[1], elan: 0 },
    ],
    vol: [.26, .82],
    coupes: [{ de: .26, a: .54, mains: [1] }, { de: .54, a: .82, mains: [1], nouveau: true }],
  },
  {
    nom: "Bond", duree: 620, force: 1.4, sens: [1, -1],
    // Le joueur se ramasse, bondit et abat la hache : une onde de sang éclate devant lui.
    cles: [
      { u: .25, l0: -165, elan: -4, tour: -15 },
      { u: .36, mouvement: "tenue" },
      { u: .45, mouvement: "frappe", l0: 10, elan: 14, fente: 1, tour: 0 },
      { u: .76, mouvement: "tenue" },
      { u: 1, l0: reposHaches[0], elan: 0, fente: 0 },
    ],
    coupes: [{ de: .36, a: .48, mains: [0] }],
    evenements: [{ u: .45, effet: "anneau" }],
  },
  {
    nom: "Ciseaux", duree: 820, force: 2.2, sens: [1, -1],
    // Les deux haches se lèvent, se chargent de sang, puis se croisent devant le joueur. Ce coup projette.
    cles: [
      { u: .3, l0: -155, l1: 155, elan: -4 },
      { u: .5, mouvement: "tenue" },
      { u: .58, mouvement: "frappe", l0: 45, l1: -45, elan: 11, fente: 1 },
      { u: .85, mouvement: "tenue" },
      { u: 1, l0: reposHaches[0], l1: reposHaches[1], elan: 0, fente: 0 },
    ],
    coupes: [{ de: .5, a: .62, mains: [0, 1] }],
    evenements: [{ u: .57, effet: "croix" }],
  },
];

// Chaque clé ne donne que ce qui change : on complète avec la clé précédente.
for (const coup of coupsHaches) {
  let avant = { u: 0, l0: reposHaches[0], l1: reposHaches[1], tour: 0, elan: 0, fente: 0 };
  const pleines = [avant];
  for (const cle of coup.cles) {
    avant = { ...avant, mouvement: "arme", ...cle };
    pleines.push(avant);
  }
  coup.cles = pleines;
  coup.evenements ||= [];
}

function comboHaches(scene) {
  // La Double hache a son propre combo de huit coups. Excalibur garde son tour complet autour du joueur.
  return scene.lameEquipee?.id === "doublehache" && !scene.competences?.Excalibur && !!scene.corpsJoueur;
}

function coupHaches(scene) {
  // Donne la description du coup en cours.
  return coupsHaches[scene.coupCombo % coupsHaches.length];
}

function courbeHaches(mouvement, p) {
  // Un coup sec atteint presque toute sa course dans le premier quart du temps.
  if (mouvement === "frappe") return 1 - (1 - p) ** 4;
  if (mouvement === "lineaire") return p;
  return p * p * (3 - 2 * p);
}

function anglesHaches(scene, temps) {
  // Donne, à cet instant du coup, l’angle de chaque hache, le pivot du corps, l’élan et la fente.
  const coup = coupHaches(scene);
  const u = Math.min(1, temps / dureeCoupActuel(scene));
  const cles = coup.cles;
  let i = 1;
  while (i < cles.length - 1 && u > cles[i].u) i++;
  const a = cles[i - 1];
  const b = cles[i];
  const k = courbeHaches(b.mouvement, Math.min(1, Math.max(0, (u - a.u) / (b.u - a.u))));
  const valeur = nom => a[nom] + (b[nom] - a[nom]) * k;
  const l0 = valeur("l0") * degre;
  const l1 = valeur("l1") * degre;
  // Le bras qui frappe entraîne le haut du corps.
  const meneuse = coup.cles.some(cle => cle.l0 !== reposHaches[0]) ? l0 - reposHaches[0] * degre : 0;
  const seconde = coup.cles.some(cle => cle.l1 !== reposHaches[1]) ? l1 - reposHaches[1] * degre : 0;
  let vol = null;
  if (coup.vol && u > coup.vol[0] && u < coup.vol[1]) {
    // La hache lancée s’éloigne puis revient, en faisant quatre tours sur elle-même.
    const p = (u - coup.vol[0]) / (coup.vol[1] - coup.vol[0]);
    vol = { distance: 30 + longueurVolHache * Math.sin(Math.PI * p), rotation: 8 * Math.PI * p };
  }
  return {
    l0, l1, vol,
    bras: .5 * (meneuse + seconde),
    tour: valeur("tour") * degre,
    elan: valeur("elan"),
    fente: valeur("fente") > .5 ? 7 : valeur("fente") > .2 ? 5 : 0,
    flip: coup.sens.map(sens => sens < 0),
  };
}

function poseHaches(scene, temps) {
  // Place les deux haches à cet instant. Le dessin, la traînée et les collisions utilisent ce même calcul.
  const posture = postureDuCoup(scene, temps);
  const main = positionLame(scene, posture);
  const haches = [{ x: main.x, y: main.y, angle: posture.angleLame }];
  if (posture.vol) {
    haches.push({ x: posture.vol.x, y: posture.vol.y, angle: posture.vol.angle, volante: true });
  } else {
    const epaule = positionEpaule(scene, posture, vuesCorps[posture.vue].second);
    const angle = posture.angleLame2;
    haches.push({ x: epaule.x + longueurBras * Math.cos(angle), y: epaule.y + longueurBras * Math.sin(angle), angle });
  }
  return haches;
}

function segmentsHaches(scene, debut, fin, mains) {
  // Relève les tranchants toutes les 3 unités pour ne sauter aucun ennemi entre deux images.
  const segments = [];
  const longueur = longueurLame(scene);
  const etapes = Math.max(1, Math.ceil((fin - debut) / 3));
  for (let i = 0; i <= etapes; i++) {
    const haches = poseHaches(scene, debut + (fin - debut) * i / etapes);
    for (const numero of mains) {
      const hache = haches[numero];
      if (hache.volante) {
        // En vol, toute la hache coupe, de part et d’autre de son centre, avec un peu de marge.
        const demi = .5 * longueur;
        segments.push({ x: hache.x - demi * Math.cos(hache.angle), y: hache.y - demi * Math.sin(hache.angle), angle: hache.angle, longueur: 2 * demi });
      } else {
        segments.push({ x: hache.x, y: hache.y, angle: hache.angle, longueur });
      }
    }
  }
  return segments;
}

function frapperHaches(scene, avant, apres) {
  // Touche les ennemis sur le passage des haches et déclenche les effets propres à chaque coup.
  const coup = coupHaches(scene);
  const duree = dureeCoupActuel(scene);
  for (const coupe of coup.coupes) {
    const debut = coupe.de * duree;
    const fin = coupe.a * duree;
    if (avant >= fin || apres < debut) continue;
    // Un nouveau passage peut toucher de nouveau les ennemis du passage précédent.
    if (coupe.nouveau && avant <= debut) scene.coupLame++;
    const segments = segmentsHaches(scene, Math.max(avant, debut), Math.min(apres, fin), coupe.mains);
    toucherEnnemis(scene, 0, 0, false, null, scene.joueur, coup.force, segments);
  }
  for (const evenement of coup.evenements) {
    const moment = evenement.u * duree;
    if (avant < moment && apres >= moment) effetsHaches[evenement.effet](scene);
  }
}

function segmentsRayonnants(x, y, rayon, nombre) {
  // Couvre un disque avec des rayons partant du centre : chaque ennemi touché par un rayon est dans le disque.
  const segments = [];
  for (let i = 0; i < nombre; i++) segments.push({ x, y, angle: i * 2 * Math.PI / nombre, longueur: rayon });
  return segments;
}

const effetsHaches = {
  fissure(scene) {
    // Le sol se fend droit devant : une bande de 70 px de large blesse tout ce qu’elle traverse.
    const { x, y } = scene.joueur;
    const angle = scene.visee;
    const segments = [];
    for (const ecart of [-26, 0, 26]) {
      const px = x + 24 * Math.cos(angle) - ecart * Math.sin(angle);
      const py = y + 24 * Math.sin(angle) + ecart * Math.cos(angle);
      segments.push({ x: px, y: py, angle, longueur: porteeFissure });
    }
    scene.coupLame++;
    toucherEnnemis(scene, 0, 0, false, null, scene.joueur, .9, segments);
    ajouterMarqueSang(scene, "fissure", x, y + 22, angle);
    secouerLaser(scene, 90, 5);
  },
  anneau(scene) {
    // Le bond retombe : une onde de sang touche tout le disque devant le joueur.
    const angle = scene.visee;
    const x = scene.joueur.x + reculAnneauSang * Math.cos(angle);
    const y = scene.joueur.y + reculAnneauSang * Math.sin(angle);
    scene.coupLame++;
    toucherEnnemis(scene, 0, 0, false, null, { x, y }, 1, segmentsRayonnants(x, y, rayonAnneauSang, 20));
    ajouterMarqueSang(scene, "anneau", x, y + 16, angle);
    for (let i = 0; i < 14; i++) projeterGoutte(scene, x, y, i * Math.PI / 7, 120 + 80 * hasard(i + scene.coupLame), 90);
    secouerLaser(scene, 120, 7);
  },
  croix(scene) {
    // Les deux haches se croisent : une croix de sang reste un instant devant le joueur.
    const angle = scene.visee;
    ajouterMarqueSang(scene, "croix", scene.joueur.x + 70 * Math.cos(angle), scene.joueur.y + 70 * Math.sin(angle), angle);
    secouerLaser(scene, 160, 9);
    if (!scene.decors?.mouvementReduit.matches) scene.arretImpact = Math.max(scene.arretImpact, 90);
  },
};

function ajouterMarqueSang(scene, type, x, y, angle) {
  // Garde au plus douze marques au sol. Les plus anciennes laissent leur place.
  scene.marquesSang ||= [];
  if (scene.marquesSang.length >= 12) scene.marquesSang.shift();
  scene.marquesSang.push({ type, x, y, angle, age: 0, graine: scene.coupLame });
}

function projeterGoutte(scene, x, y, angle, vitesse, monte = 60) {
  // Une goutte part en l’air, retombe, puis laisse une petite flaque. Au plus 120 gouttes à la fois.
  scene.gouttesSang ||= [];
  if (scene.gouttesSang.length >= 120) scene.gouttesSang.shift();
  scene.gouttesSang.push({ x, y, z: 6, vx: vitesse * Math.cos(angle), vy: vitesse * Math.sin(angle), vz: monte, taille: hasard(x + y) < .4 ? 4 : 2 });
}

function dessinerHaches(scene) {
  // Dessine la traînée de sang des haches sur une grille de gros pixels centrée sur le joueur.
  const temps = scene.tempsCoup;
  const duree = dureeCoupActuel(scene);
  const coup = coupHaches(scene);
  const effets = preparerEffetsHaches(scene);
  const grille = effets.grille;
  grille.fill(0);
  for (const coupe of coup.coupes) {
    const debut = coupe.de * duree;
    const fin = coupe.a * duree;
    if (temps < debut) continue;
    // La traînée suit la tête de la hache puis s’efface en damier peu après la fin du passage.
    const effacement = Math.min(1, Math.max(0, (temps - fin) / 120));
    if (effacement >= 1) continue;
    const niveau = 4 - Math.floor(4 * effacement);
    for (const main of coupe.mains) {
      traineeSang(scene, grille, Math.max(debut, Math.min(temps, fin) - 110), Math.min(temps, fin), main, niveau);
      // Quelques gouttes s’échappent de la tête pendant la frappe.
      if (temps < fin && hasard(temps + main) < .35) {
        const hache = poseHaches(scene, temps)[main];
        const bout = hache.volante ? 0 : .85 * longueurLame(scene);
        const sens = coup.sens[main];
        projeterGoutte(scene, hache.x + bout * Math.cos(hache.angle), hache.y + bout * Math.sin(hache.angle),
          hache.angle + sens * Math.PI / 2, 70 + 90 * hasard(temps * 3 + main));
      }
    }
  }
  if (coup.nom === "Ciseaux") chargerCiseaux(scene, grille, temps / duree);
  peindreEffetsHaches(scene, effets);
}

function traineeSang(scene, grille, debut, fin, main, niveau) {
  // Remplit l’espace balayé par la tête de la hache. Le tranchant est vif, l’intérieur sombre.
  if (fin - debut < 1) return;
  const longueur = longueurLame(scene);
  let avant = null;
  for (let i = 0; i <= 12; i++) {
    const hache = poseHaches(scene, debut + (fin - debut) * i / 12)[main];
    const dx = Math.cos(hache.angle);
    const dy = Math.sin(hache.angle);
    // Une hache en vol tourne sur elle-même : seule sa tête, d’un côté, laisse du sang.
    const pres = hache.volante ? 0 : .7 * longueur;
    const loin = hache.volante ? .5 * longueur : longueur;
    const position = {
      pointe: versGrille(scene, hache.x + loin * dx, hache.y + loin * dy),
      base: versGrille(scene, hache.x + pres * dx, hache.y + pres * dy),
    };
    if (avant) {
      const etapes = Math.max(1, Math.ceil(Math.hypot(position.pointe.x - avant.pointe.x, position.pointe.y - avant.pointe.y)));
      for (let k = 0; k < etapes; k++) {
        const m = k / etapes;
        const age = 1 - (i - 1 + m) / 12;
        bandeSang(grille, {
          x: avant.pointe.x + (position.pointe.x - avant.pointe.x) * m,
          y: avant.pointe.y + (position.pointe.y - avant.pointe.y) * m,
        }, {
          x: avant.base.x + (position.base.x - avant.base.x) * m,
          y: avant.base.y + (position.base.y - avant.base.y) * m,
        }, age, niveau);
      }
    }
    avant = position;
  }
}

function bandeSang(grille, pointe, base, age, niveau) {
  // Allume une position de la tête : un liseré clair au bord, du sang vif puis sombre vers le manche.
  // Plus elle est ancienne, plus la bande est courte, sombre et trouée.
  const longueur = Math.hypot(base.x - pointe.x, base.y - pointe.y);
  if (longueur === 0) return;
  const ux = (base.x - pointe.x) / longueur;
  const uy = (base.y - pointe.y) / longueur;
  const visible = Math.ceil(longueur * (1 - .8 * age));
  for (let j = 0; j <= visible; j++) {
    const part = j / Math.max(1, visible);
    let couleur = part < .12 ? 5 : part < .4 ? 4 : part < .75 ? 3 : 2;
    if (age > .4) couleur = Math.max(1, couleur - 2);
    allumer(grille, pointe.x + ux * j, pointe.y + uy * j, couleur, age > .6 ? Math.min(niveau, 2) : niveau);
  }
}

function chargerCiseaux(scene, grille, u) {
  // Pendant que les haches sont levées, le sang perle sur leurs têtes avant le croisement.
  if (u < .3 || u > .52) return;
  const haches = poseHaches(scene, scene.tempsCoup);
  const longueur = longueurLame(scene);
  for (let main = 0; main < 2; main++) {
    const hache = haches[main];
    const tete = versGrille(scene, hache.x + .85 * longueur * Math.cos(hache.angle), hache.y + .85 * longueur * Math.sin(hache.angle));
    const t = (u - .3) / .22;
    for (let i = 0; i < 5; i++) {
      const goutte = (t * 3 + i / 5) % 1;
      allumer(grille, tete.x + (i - 2) * 2, tete.y + 2 + goutte * 7, goutte < .5 ? 4 : 3, 4);
    }
    etincellePixelSang(grille, tete.x, tete.y, Math.round(1 + 2 * t));
  }
}

function etincellePixelSang(grille, x, y, taille) {
  // Petite croix de pixels : cœur clair, branches rouges.
  allumer(grille, x, y, 5);
  for (let k = 1; k <= taille; k++) {
    const couleur = k === 1 ? 4 : 3;
    allumer(grille, x + k, y, couleur);
    allumer(grille, x - k, y, couleur);
    allumer(grille, x, y + k, couleur);
    allumer(grille, x, y - k, couleur);
  }
}

function preparerEffetsHaches(scene) {
  // Crée une seule fois l’image affichée, la grille de couleurs et le tableau de pixels.
  if (!scene.effetsHaches) {
    const cle = scene.joueur.numero === 2 ? "sang-partenaire" : "sang-effets";
    if (!scene.textures.exists(cle)) scene.textures.createCanvas(cle, tailleEffetsLaser, tailleEffetsLaser);
    const texture = scene.textures.get(cle);
    const image = scene.add.image(0, 0, cle).setScale(3).setDepth(-1.5);
    const pixels = texture.getContext().createImageData(tailleEffetsLaser, tailleEffetsLaser);
    scene.effetsHaches = { texture, image, pixels, grille: new Uint8Array(tailleEffetsLaser * tailleEffetsLaser) };
  }
  return scene.effetsHaches;
}

function peindreEffetsHaches(scene, effets) {
  // Recopie la grille dans la toile avec les couleurs du sang.
  const donnees = effets.pixels.data;
  for (let i = 0; i < effets.grille.length; i++) {
    const couleur = paletteSang[effets.grille[i]];
    if (couleur) {
      donnees[4 * i] = couleur[0];
      donnees[4 * i + 1] = couleur[1];
      donnees[4 * i + 2] = couleur[2];
      donnees[4 * i + 3] = 255;
    } else {
      donnees[4 * i + 3] = 0;
    }
  }
  effets.texture.getContext().putImageData(effets.pixels, 0, 0);
  effets.texture.refresh();
  effets.image.setVisible(true).setPosition(Math.round(scene.joueur.x), Math.round(scene.joueur.y));
}

function rangerHaches(scene) {
  // Cache la traînée quand la Double hache n’a plus son combo, par exemple sous Excalibur.
  scene.effetsHaches?.image.setVisible(false);
}

function bloc(g, x, y, taille, couleur, alpha) {
  // Pose un carré aligné sur la grille de 2 pixels du jeu.
  g.fillStyle(couleur, alpha);
  g.fillRect(2 * Math.round((x - taille / 2) / 2), 2 * Math.round((y - taille / 2) / 2), taille, taille);
}

function animerSang(scene, delta) {
  // Fait tomber les gouttes, sécher les flaques et s’effacer les marques des coups.
  const g = scene.trace;
  const gouttes = scene.gouttesSang || [];
  scene.flaquesSang ||= [];
  for (let i = gouttes.length - 1; i >= 0; i--) {
    const goutte = gouttes[i];
    const s = delta / 1000;
    goutte.x += goutte.vx * s;
    goutte.y += goutte.vy * s;
    goutte.vz -= 520 * s;
    goutte.z += goutte.vz * s;
    if (goutte.z <= 0) {
      gouttes.splice(i, 1);
      if (scene.flaquesSang.length >= 80) scene.flaquesSang.shift();
      scene.flaquesSang.push({ x: goutte.x, y: goutte.y, taille: goutte.taille + 2, age: 0 });
      continue;
    }
    bloc(g, goutte.x, goutte.y - goutte.z, goutte.taille, 0xc4182e, 1);
  }
  for (let i = scene.flaquesSang.length - 1; i >= 0; i--) {
    const flaque = scene.flaquesSang[i];
    flaque.age += delta;
    if (flaque.age > 1600) {
      scene.flaquesSang.splice(i, 1);
      continue;
    }
    const alpha = .85 * Math.min(1, (1600 - flaque.age) / 500);
    bloc(g, flaque.x, flaque.y, flaque.taille, 0x6e0a18, alpha);
    bloc(g, flaque.x - 1, flaque.y - 1, Math.max(2, flaque.taille - 2), 0x9c1224, alpha);
  }
  const marques = scene.marquesSang || [];
  for (let i = marques.length - 1; i >= 0; i--) {
    const marque = marques[i];
    marque.age += delta;
    const duree = marque.type === "croix" ? 520 : 900;
    if (marque.age >= duree) {
      marques.splice(i, 1);
      continue;
    }
    dessinerMarqueSang(g, scene.etincelles, marque, marque.age / duree);
  }
}

function dessinerMarqueSang(sol, air, marque, t) {
  // Fissure droite, onde du bond ou croix des ciseaux, faites de blocs comme le reste du jeu.
  const { x, y, angle, graine } = marque;
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const alpha = 1 - t * t;
  if (marque.type === "fissure") {
    // La fente s’ouvre très vite jusqu’au bout, puis sèche.
    const ouverture = Math.min(1, t * 6);
    const pas = 6;
    for (let d = 20; d < porteeFissure * ouverture; d += pas) {
      const zigzag = 6 * (hasard(graine * 31 + d) - .5);
      const px = x + d * dx - zigzag * dy;
      const py = y + d * dy + zigzag * dx;
      const largeur = 8 * (1 - d / porteeFissure) + 3;
      bloc(sol, px, py, Math.ceil(largeur / 2) * 2, 0x52070f, alpha);
      bloc(sol, px, py, Math.max(2, Math.ceil(largeur / 4) * 2), 0xd01f33, alpha);
      if (t < .3 && d % 24 === 2) bloc(air, px - 10 * dy, py + 10 * dx - 30 * t, 4, 0xff7d6e, 1 - t / .3);
    }
    return;
  }
  if (marque.type === "anneau") {
    // Un anneau de blocs s’élargit, plus épais devant le joueur.
    const rayon = 30 + (rayonAnneauSang - 20) * (1 - (1 - t) ** 3);
    const nombre = Math.floor(rayon * 2 * Math.PI / 9);
    for (let i = 0; i < nombre; i++) {
      if (t > .4 && (i * 5 + graine) % 4 < 4 * (t - .4)) continue;
      const a = i * 2 * Math.PI / nombre;
      const devant = .5 + .5 * Math.cos(a - angle);
      const taille = 2 * Math.ceil((4 + 5 * devant) * (1 - t) / 2);
      if (taille <= 0) continue;
      bloc(sol, x + rayon * Math.cos(a), y + .6 * rayon * Math.sin(a), taille, i % 3 ? 0xb3162b : 0xff5a4c, alpha);
    }
    return;
  }
  // Croix : deux grandes entailles qui se rejoignent au centre.
  const ouverture = Math.min(1, t * 5);
  for (const ecart of [Math.PI / 4, -Math.PI / 4]) {
    const a = angle + ecart;
    for (let d = -90 * ouverture; d <= 90 * ouverture; d += 4) {
      const largeur = 2 * Math.ceil((10 * (1 - Math.abs(d) / 95)) * (1 - t) / 2);
      if (largeur <= 0) continue;
      bloc(air, x + d * Math.cos(a), y + d * Math.sin(a), largeur + 4, 0x52070f, alpha);
      bloc(air, x + d * Math.cos(a), y + d * Math.sin(a), largeur, t < .15 ? 0xfff1e4 : 0xe0243a, alpha);
    }
  }
}

function viserHaches(scene, direction, delta) {
  // Vise pendant que la hache s’arme, puis garde l’axe : chaque coup part sec dans une direction figée.
  const duree = dureeCoupActuel(scene);
  if (scene.tempsCoup >= coupHaches(scene).coupes[0].de * duree && scene.tempsCoup < .85 * duree) return;
  scene.visee = Phaser.Math.Angle.RotateTo(scene.visee, direction, .03 * delta);
}
