const salon = document.getElementById("salon");
const optionsSalon = document.getElementById("options-salon");
const invitationSalon = document.getElementById("invitation");
const codeSalon = document.getElementById("code-salon");
const codeHote = document.getElementById("code-hote");
const etatSalon = document.getElementById("etat-salon");
const retourSalon = document.getElementById("retour-salon");
const versionDuo = JSON.stringify({ type: "version", version: 6 });
let liaison = null;
let erreurSalon = "";

function quitterReseau() {
  // Ignore les derniers événements d’un ancien salon, même après un nouvel essai.
  const ancien = liaison;
  liaison = null;
  if (!ancien) return;
  clearTimeout(ancien.delai);
  clearInterval(ancien.surveillance);
  ancien.direct?.close();
  ancien.rtc?.close();
  ancien.relais?.close();
}

function fermerSalon() {
  // Restaure les commandes de l’accueil et retire les indicateurs propres au duo.
  quitterReseau();
  salon.hidden = true;
  document.getElementById("aide").hidden = false;
  document.getElementById("duo").hidden = true;
}

function ouvrirSalon(scene, message = "") {
  // Le code n’est demandé qu’à la personne qui rejoint.
  quitterReseau();
  afficherDifficulte(true);
  difficulte.hidden = true;
  document.getElementById("aide").hidden = true;
  salon.hidden = optionsSalon.hidden = false;
  invitationSalon.hidden = codeHote.hidden = true;
  etatSalon.textContent = message || "Ennemis · Vie ×2 · Dégâts ×1,5";
  const rejoindre = document.getElementById("rejoindre-salon");
  rejoindre.focus();
  rejoindre.onclick = () => {
    // Préserve les zéros en début de code.
    invitationSalon.hidden = false;
    optionsSalon.hidden = true;
    codeSalon.value = "";
    etatSalon.textContent = "Demande le code à ton coéquipier.";
    codeSalon.focus();
  };
  invitationSalon.onsubmit = event => {
    // Empêche le navigateur de recharger le fichier local.
    event.preventDefault();
    if (/^[0-9]{6}$/.test(codeSalon.value)) connecterSalon(scene, codeSalon.value);
  };
  document.getElementById("creer-salon").onclick = () => {
    // Le service refusera un numéro déjà attribué.
    connecterSalon(scene);
  };
  retourSalon.onclick = () => {
    // Annule aussi une mise en relation qui n’a pas encore abouti.
    if (optionsSalon.hidden) return ouvrirSalon(scene);
    fermerSalon();
    afficherDifficulte(true);
    coop.focus();
  };
}

function naviguerSalon(event) {
  // Garde les flèches horizontales disponibles pour corriger le code.
  if (event.key === "Escape" && !event.repeat) retourSalon.click();
  if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
  event.preventDefault();
  const choix = [...salon.querySelectorAll("button, input")].filter(element => element.offsetWidth);
  const pas = event.key === "ArrowUp" ? -1 : 1;
  choix[(choix.indexOf(document.activeElement) + pas + choix.length) % choix.length].focus();
}

function connecterSalon(menuScene, code, essai = 1) {
  // Les deux navigateurs entrent par le même relais sécurisé sur le port 443.
  const hote = !code;
  const session = { hote, scene: menuScene, numero: 0, dernierRecu: 0 };
  liaison = session;
  invitationSalon.hidden = optionsSalon.hidden = true;
  etatSalon.textContent = "Connexion en cours…";
  retourSalon.focus();

  function echec(message) {
    // Une coupure en jeu revient au salon, y compris pendant un choix de compétence.
    if (liaison !== session || session.fin) return;
    if (!session.lancee) return ouvrirSalon(menuScene, message);
    quitterReseau();
    erreurSalon = message;
    for (const dialogue of document.querySelectorAll("dialog[open]")) dialogue.close();
    session.scene.scene.start("menu");
  }

  async function lancer() {
    // Le relais fonctionne immédiatement, y compris pendant la négociation WebRTC.
    clearTimeout(session.delai);
    etatSalon.textContent = "Connexion au coéquipier…";
    preparerConnexionDirecte(session);
    if (menuScene.load.isLoading()) {
      await new Promise(resolve => {
        // L’autre joueur peut se connecter avant la fin du chargement des images.
        menuScene.load.once("complete", resolve);
      });
    }
    if (liaison !== session) return;
    session.lancee = true;
    session.dernierSignal = performance.now();
    session.surveillance = setInterval(() => {
      // Même les menus en pause doivent signaler que le joueur est encore là.
      if (session.fin) return;
      if (performance.now() - session.dernierSignal > 15000) return echec("Connexion perdue.");
      session.envoyer({ type: "signal" });
    }, 2000);
    musiqueMenu.pause();
    musiqueMenu.currentTime = 0;
    decor.pause();
    salon.hidden = menu.hidden = true;
    afficherDifficulte(false);
    partie.hidden = false;
    menuScene.scene.start(hote ? "infini" : "invite", { coop: session });
  }

  if (hote) code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0");
  const adresse = "wss://survecrasement-coop.model-watch-bot.workers.dev/v1/";
  const indisponible = "Service de salons indisponible. Vérifie ta connexion et réessaie.";
  try {
    session.relais = new WebSocket(adresse + (hote ? "creer/" : "rejoindre/") + code);
  } catch {
    return echec(indisponible);
  }
  session.delai = setTimeout(() => {
    // Arrête une tentative bloquée avant la confirmation du serveur.
    echec(indisponible);
  }, 15000);
  session.relais.onclose = evenement => {
    // Un numéro occupé à la création est remplacé sans intervention du joueur.
    if (liaison !== session) return;
    if (hote && evenement.code === 4001 && essai < 4) {
      quitterReseau();
      return connecterSalon(menuScene, undefined, essai + 1);
    }
    if (evenement.code === 4004) return echec("Salon introuvable ou complet. Vérifie les six chiffres.");
    echec(session.lancee ? "Ton coéquipier a quitté le salon ou la connexion a été perdue." : indisponible);
  };
  session.relais.onmessage = evenement => {
    // Seul le serveur confirme la réservation du code puis l’arrivée du second joueur.
    if (liaison !== session || session.fin) return;
    if (evenement.data === "attente") {
      clearTimeout(session.delai);
      codeHote.textContent = code;
      codeHote.hidden = false;
      etatSalon.textContent = "Partage ce code. La partie démarre dès que ton coéquipier arrive.";
    } else if (evenement.data === "duo") {
      // L’ancienne version ne sait ni afficher ces images ni répondre au vote.
      session.attendVersion = true;
      session.relais.send(versionDuo);
      clearTimeout(session.delai);
      session.delai = setTimeout(() => {
        // Évite de laisser l’hôte en attente avec une version incompatible.
        echec("Ouvrez tous les deux la même version du jeu.");
      }, 10000);
    } else if (session.attendVersion) {
      if (evenement.data !== versionDuo) return echec("Ouvrez tous les deux la même version du jeu.");
      session.attendVersion = false;
      lancer();
    } else {
      recevoirDuo(session, evenement.data);
    }
  };
  session.envoyer = message => {
    // Les ordres ponctuels restent sur le relais pour ne pas perdre de pause ou de bilan lors d’une coupure.
    const frequent = message.type === "partie" || message.type === "touches";
    if (frequent || message.type === "pause") message.numero = ++session.numero;
    const direct = frequent && session.direct?.readyState === "open" && session.rtc.connectionState === "connected";
    const canal = direct ? session.direct : session.relais;
    if (message.type === "partie" && canal.bufferedAmount >= 32000) return;
    const texte = JSON.stringify(message);
    if (direct) {
      try {
        session.direct.send(texte);
        return;
      } catch {
        // Une vague très chargée peut dépasser la taille admise par le navigateur.
      }
    }
    if (session.relais.readyState === WebSocket.OPEN) session.relais.send(texte);
  };
}

function recevoirDuo(session, texte) {
  // Ignore une ancienne image du relais si WebRTC a déjà livré la suivante.
  if (liaison !== session || session.fin || typeof texte !== "string") return;
  let message;
  try {
    message = JSON.parse(texte);
  } catch {
    return;
  }
  if (!message || typeof message.type !== "string") return;
  if (message.type === "rtc") return negocierDuo(session, message);
  if (message.numero !== undefined) {
    if (!Number.isSafeInteger(message.numero) || message.numero <= session.dernierRecu) return;
    session.dernierRecu = message.numero;
  }
  session.dernierSignal = performance.now();
  session.recevoir?.(message);
}

async function preparerConnexionDirecte(session) {
  // L’hôte propose une liaison directe. Si le réseau la refuse, le jeu continue sur Cloudflare.
  function utiliser(canal) {
    // Le même lecteur traite les images et les commandes des deux chemins.
    session.direct = canal;
    canal.onmessage = evenement => {
      // Les messages tardifs d’une partie terminée sont ignorés.
      recevoirDuo(session, evenement.data);
    };
  }
  try {
    const rtc = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.cloudflare.com:3478" }] });
    session.rtc = rtc;
    rtc.onicecandidate = evenement => {
      // Transmet à l’autre navigateur les adresses disponibles pour cette partie.
      if (evenement.candidate) session.envoyer({ type: "rtc", candidat: evenement.candidate });
    };
    if (session.hote) {
      utiliser(rtc.createDataChannel("duo"));
      await rtc.setLocalDescription();
      session.envoyer({ type: "rtc", description: rtc.localDescription });
    } else {
      rtc.ondatachannel = evenement => {
        // L’invité adopte le canal créé par l’hôte.
        utiliser(evenement.channel);
      };
    }
  } catch {
    session.rtc?.close();
  }
}

async function negocierDuo(session, message) {
  // L’invité répond une fois à l’offre de l’hôte. Les adresses suivent sur le même WebSocket.
  const rtc = session.rtc;
  if (!rtc || rtc.signalingState === "closed") return;
  try {
    if (message.candidat) {
      await rtc.addIceCandidate(message.candidat);
      return;
    }
    if (message.description?.type !== (session.hote ? "answer" : "offer") || rtc.remoteDescription) return;
    await rtc.setRemoteDescription(message.description);
    if (!session.hote) {
      await rtc.setLocalDescription();
      session.envoyer({ type: "rtc", description: rtc.localDescription });
    }
  } catch {
    if (!message.candidat) rtc.close();
  }
}
