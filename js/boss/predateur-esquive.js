// L’esquive parfaite : quitter une zone avec un dash, au tout dernier moment. La bête ralentit un instant et le dash revient.
// Chaque attaque dit quand le joueur est encore dans sa zone, puis quand elle frappe.
const ESQUIVE = { marge: 130, ralenti: 460, lenteur: 0.25, repos: 600 }; // Durées en millisecondes.
// Quelques derniers coups collent au joueur, puis se figent trop tard pour en sortir en marchant : il faut dasher.
// repos : temps minimum entre deux coups de ce genre. Le dash se recharge en 4 secondes, il est donc toujours revenu.
const COUP_DASH = { fige: 615, repos: 5400, rayon: 156, suivi: 25, couleur: 0xffd8c0 }; // Durées en millisecondes, rayon en pixels.

function exigerDash(scene, boss, coup, delai, temps) {
  // Décide une seule fois si ce coup demande le dash. delai : temps avant l’impact.
  // Si le dernier est trop proche ou si un joueur recharge encore son dash, le coup reste évitable en marchant.
  if (coup.dash !== undefined) return coup.dash;
  const pret = [scene, scene.autre].every((partie) => !((partie?.prochainDash || 0) > temps + delai - COUP_DASH.fige - 200));
  coup.dash = pret && boss.age + delai - (boss.dernierCoupDash ?? -9999) >= COUP_DASH.repos;
  if (coup.dash) boss.dernierCoupDash = boss.age + delai;
  return coup.dash;
}

function montrerCoupDash(scene, boss, coup, x, y, rx, ry, reste, delta) {
  // Un bord clair serre la zone puis claque quand elle se fige. reste : temps avant l’impact.
  const { dessin } = boss;
  const { fige, couleur } = COUP_DASH;
  const attend = Math.min(1, Math.max(0, reste - fige) / 500);
  dessin.lineStyle(5, couleur, 0.55 + 0.45 * Math.abs(Math.sin(reste / 55)));
  tracerOvale(dessin, x, y, 2 * rx * (1 + 0.35 * attend), 2 * ry * (1 + 0.35 * attend));
  if (reste > fige || reste + delta <= fige) return;
  scene.sonCombat?.("predateurClaque", 1.3);
  ondeAnubis(boss, x, y, 1.3 * rx, 260, couleur);
}

function surveillerZone(scene, boss, coup, dedans) {
  // Retient la dernière fois où le joueur était dans la zone de ce coup, puis s’il en est sorti avec un dash.
  if (dedans) Object.assign(coup, { frole: boss.age, sortieDash: undefined });
  else if (coup.frole !== undefined) coup.sortieDash ??= Boolean(scene.joueur.enDash);
}

function surveillerCourse(scene, boss, coup, bete, dx, dy, largeur) {
  // Suit une course en ligne droite. Quand la bête dépasse le joueur sans le toucher, juge son esquive et renvoie le résultat.
  if (coup.touche || coup.passee) return false;
  const rx = scene.joueur.x - bete.x;
  const ry = scene.joueur.y - bete.y;
  const devant = rx * dx + ry * dy;
  const dedans = Math.abs(rx * dy - ry * dx) < largeur;
  surveillerZone(scene, boss, coup, devant > 0 && dedans);
  if (devant > 0) return false;
  coup.passee = true;
  return !dedans && jugerEsquive(scene, boss, coup);
}

function jugerEsquive(scene, boss, coup) {
  // Au moment du choc : le joueur vient-il tout juste de sortir avec un dash ? Renvoie vrai quand l’esquive est parfaite.
  // En marchant, on évite le coup mais ce n’est jamais une esquive parfaite.
  if (!(coup.sortieDash ?? scene.joueur.enDash)) return false;
  if (boss.cinematique || coup.frole === undefined || boss.age - coup.frole > ESQUIVE.marge) return false;
  if (boss.age - (boss.derniereEsquive ?? -9999) < ESQUIVE.repos) return false;
  boss.derniereEsquive = boss.age;
  boss.ralenti = ESQUIVE.ralenti;
  // Le dash est rendu tout de suite : une belle esquive en permet une autre.
  scene.prochainDash = 0;
  const { joueur } = scene;
  ondeAnubis(boss, joueur.x, joueur.y + 30, 190, 420, 0x9ff4ff);
  semerGrains(boss, joueur.x, joueur.y, 16, { couleurs: [0xffffff, 0x9ff4ff, 0x4fc4dc], force: 260, duree: 420, taille: 7 });
  scene.sonCombat?.("predateurEsquive");
  return true;
}

function ralentirCombat(boss, delta) {
  // Après une esquive parfaite, la bête bouge au ralenti mais pas le joueur.
  if (boss.ralenti <= 0) return delta;
  boss.ralenti -= delta;
  return delta * ESQUIVE.lenteur;
}
