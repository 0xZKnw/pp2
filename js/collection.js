// Les trois armes offertes n’occupent aucune place dans les invocations payantes.
const armesOffertes = ["epee", "pistolet", "minigun"];
const poidsInvocation = [450, 300, 170, 60, 18, 2];
const coutFragments = [2, 4, 8, 15, 40, 100];
const cleArsenal = "time-travel-arsenal-v1";

function nouvelArsenal() {
  // Crédite le solde de test une seule fois, à la création de la collection.
  return { pieces: 10000000, fragments: 0, legendaire: 0, mythique: 0, depart: "epee", copies: {} };
}

function debloquee(profil, arme) {
  // Une copie suffit pour rendre l’objet disponible en partie.
  return armesOffertes.includes(arme.id) || profil.copies[arme.id] > 0;
}

function chargerArsenal() {
  // Vérifie la sauvegarde locale avant d’utiliser ses compteurs ou son équipement.
  const profil = nouvelArsenal();
  try {
    const donnees = JSON.parse(localStorage.getItem(cleArsenal));
    if (!donnees) return profil;
    for (const cle of ["pieces", "fragments", "legendaire", "mythique"]) {
      const valeur = donnees[cle];
      if (Number.isSafeInteger(valeur) && valeur >= 0) profil[cle] = valeur;
    }
    for (const arme of catalogueArmes) {
      const n = donnees.copies?.[arme.id];
      if (Number.isInteger(n) && n > 0 && !armesOffertes.includes(arme.id)) {
        profil.copies[arme.id] = Math.min(6, n);
      }
      if (arme.id === donnees.depart && !arme.balle && debloquee(profil, arme)) profil.depart = arme.id;
    }
  } catch {
    // Une sauvegarde illisible ne doit pas bloquer l’accueil.
  }
  return profil;
}

function rangInvocation(ticket) {
  // Répartit les mille tickets entiers entre les six raretés.
  for (let rang = 0; rang < poidsInvocation.length; rang++) {
    if (ticket < poidsInvocation[rang]) return rang;
    ticket -= poidsInvocation[rang];
  }
}

function invoquer(profil, nombre, hasard = Math.random) {
  // Fixe le résultat et les garanties avant l’animation, même si on la passe.
  if ((nombre !== 1 && nombre !== 10) || profil.pieces < nombre * 100) return [];
  profil.pieces -= nombre * 100;
  const lots = [];
  let epique = false;
  for (let i = 0; i < nombre; i++) {
    let rang = rangInvocation(Math.floor(hasard() * 1000));
    if (i === 9 && !epique) rang = Math.max(3, rang);
    if (profil.legendaire >= 49) rang = Math.max(4, rang);
    if (profil.mythique >= 299) rang = 5;
    profil.legendaire = rang >= 4 ? 0 : profil.legendaire + 1;
    profil.mythique = rang === 5 ? 0 : profil.mythique + 1;
    if (rang >= 3) epique = true;

    const choix = [];
    for (const arme of catalogueArmes) {
      if (arme.rang === rang && !armesOffertes.includes(arme.id)) choix.push(arme);
    }
    const arme = choix[Math.floor(hasard() * choix.length)];
    const avant = profil.copies[arme.id] || 0;
    if (avant === 6) profil.fragments++;
    else profil.copies[arme.id] = avant + 1;
    lots.push({ arme, nouveau: avant === 0, etoiles: Math.min(avant, 5), fragment: avant === 6 });
  }
  return lots;
}

function echangerFragments(profil, arme) {
  // Débloque une arme au choix sans modifier les garanties de tirage.
  const prix = coutFragments[arme.rang];
  if (debloquee(profil, arme) || profil.fragments < prix) return false;
  profil.fragments -= prix;
  profil.copies[arme.id] = 1;
  return true;
}

function presage(lots, hasard = Math.random) {
  // N’annonce que des événements compatibles avec les lots déjà gagnés.
  let vedette = lots[0];
  let legendaires = 0;
  let mythiques = 0;
  for (const lot of lots) {
    if (lot.arme.rang >= 4) legendaires++;
    if (lot.arme.rang === 5) mythiques++;
    if (lot.arme.rang > vedette.arme.rang || (lot.arme.rang === vedette.arme.rang && lot.nouveau)) vedette = lot;
  }
  let signe = "";
  if (mythiques >= 2) signe = "Paradoxe";
  else if (legendaires >= 2) signe = "Double impact";
  else if (mythiques && hasard() < 0.35) signe = "Rewind";
  else if (mythiques && vedette.nouveau) signe = "Time Travel";
  else if (mythiques) signe = "Visiteur du futur";
  else if (legendaires) signe = "Météore";
  else if (vedette.arme.rang === 3) signe = "Deux doubles";
  else if (vedette.arme.rang === 2) signe = "Un double";
  return { vedette, signe };
}

function preparerVoyage(lots, hasard = Math.random) {
  // Garde le meilleur lot pour la fin, sans changer l’ordre du récapitulatif.
  const { signe, vedette } = presage(lots, hasard);
  const rang = vedette.arme.rang;
  const scenes = [];
  let duree = 0;
  function ajouter(phase, secondes, lot = vedette) {
    // Attribue à chaque plan une plage de temps continue.
    scenes.push({ phase, debut: duree, secondes, arme: lot.arme });
    duree += secondes;
  }
  ajouter(0, 1.9);
  ajouter(1, 1.75 + rang * .24);
  if (signe === "Rewind") ajouter(2, 2.45);
  else if (rang === 5) ajouter(2, 1.95);
  else if (rang === 4) ajouter(2, 1.36);
  else ajouter(2, .8);
  for (const lot of lots) {
    if (lot !== vedette && lot.arme.rang >= 4) ajouter(3, 1.95, lot);
  }
  ajouter(3, 2.05 + rang * .18);
  return { lots, signe, scenes, duree };
}
