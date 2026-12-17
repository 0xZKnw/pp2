export default {
  async fetch(requete, env) {
    // Un fichier ouvert par double-clic envoie l’origine « null ».
    const chemin = new URL(requete.url).pathname;
    const route = /^\/v1\/(creer|rejoindre)\/([0-9]{6})$/.exec(chemin);
    if (!route || requete.method !== "GET" || requete.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
      return new Response(null, { status: 404 });
    }
    if (requete.headers.get("Origin") !== "null") return new Response(null, { status: 403 });
    const ip = requete.headers.get("CF-Connecting-IP");
    const limite = await env.ENTREES.limit({ key: ip });
    if (!limite.success) return new Response(null, { status: 429 });
    return env.SALONS.getByName(route[2]).fetch(requete);
  },
};

export class Salon {
  constructor(contexte) {
    // Cloudflare conserve les connexions même lorsque le salon est en veille.
    this.contexte = contexte;
  }

  fetch(requete) {
    // Réserve les deux places sans interruption entre le contrôle et l’admission.
    const creation = new URL(requete.url).pathname.startsWith("/v1/creer/");
    const joueurs = this.contexte.getWebSockets();
    const [client, serveur] = Object.values(new WebSocketPair());
    const reponse = new Response(null, { status: 101, webSocket: client });
    const libre = joueurs.length === 1 && joueurs[0].readyState === 1 && !joueurs[0].deserializeAttachment();
    if (creation ? joueurs.length !== 0 : !libre) {
      serveur.accept();
      serveur.close(creation ? 4001 : 4004, "Indisponible");
      return reponse;
    }
    this.contexte.acceptWebSocket(serveur, [creation ? "hote" : "invite"]);
    if (creation) {
      serveur.send("attente");
    } else {
      // Une déconnexion termine le duo. Personne ne peut remplacer un joueur en cours de partie.
      const partie = crypto.randomUUID();
      for (const joueur of [joueurs[0], serveur]) {
        joueur.serializeAttachment(partie);
        joueur.send("duo");
      }
    }
    return reponse;
  }

  webSocketMessage(joueur, texte) {
    // Seuls les objets du jeu circulent entre joueurs. Les mots « attente » et « duo » restent réservés.
    const hote = this.contexte.getTags(joueur).includes("hote");
    if (typeof texte !== "string" || !texte.startsWith("{") || texte.length > (hote ? 524288 : 16384)) {
      joueur.close(4003, "Message invalide");
      return;
    }
    const partie = joueur.deserializeAttachment();
    if (!partie) return;
    const autre = this.contexte.getWebSockets(hote ? "invite" : "hote")[0];
    if (autre?.readyState === 1 && autre.deserializeAttachment() === partie) autre.send(texte);
  }

  webSocketClose(joueur) {
    // Ferme seulement la partie concernée, même si le code a déjà été réutilisé.
    const partie = joueur.deserializeAttachment();
    joueur.close(1000);
    if (!partie) return;
    for (const autre of this.contexte.getWebSockets()) {
      if (autre.deserializeAttachment() === partie) autre.close(1000);
    }
  }

  webSocketError(joueur) {
    // Une coupure brutale doit libérer les deux places.
    this.webSocketClose(joueur);
  }
}
