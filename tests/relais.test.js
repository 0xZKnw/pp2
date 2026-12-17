const { test } = require("node:test");
const assert = require("node:assert/strict");

test("Le relais réserve les codes à six chiffres et applique la limite avant de contacter le salon", async () => {
  // Essaie toutes les combinaisons de méthode, origine, protocole, code, action et quota ci-dessous.
  const { default: relais } = await import("../cloudflare/salon.mjs");
  for (const method of ["GET", "POST"])
  for (const origin of ["null", "https://exemple.fr"])
  for (const upgrade of ["websocket", "http"])
  for (const code of ["000000", "999999", "12345", "1234567", "12345a"])
  for (const action of ["creer", "rejoindre", "autre"])
  for (const success of [true, false]) {
    const requete = new Request("https://exemple.fr/v1/" + action + "/" + code, { method,
      headers: { origin, upgrade, "CF-Connecting-IP": "192.0.2.1" } });
    const resultat = await relais.fetch(requete, {
      ENTREES: { limit({ key }) {
        // La limite porte sur l’adresse du joueur, indépendamment du code essayé.
        assert.equal(key, "192.0.2.1");
        return { success };
      } },
      SALONS: { getByName(nom) {
        // Les deux actions arrivent dans le même salon, y compris avec des zéros initiaux.
        assert.equal(nom, code);
        return { fetch: Object };
      } },
    });
    const accepte = method === "GET" && origin === "null" && upgrade === "websocket" &&
      ["000000", "999999"].includes(code) && action !== "autre" && success;
    assert.equal(resultat === requete, accepte);
  }
});

test("Deux places, pas de remplacement, messages isolés et réutilisation du code", async t => {
  // Simule seulement les prises WebSocket et la réponse 101 propres au serveur Cloudflare.
  const { Salon } = await import("../cloudflare/salon.mjs");
  class Prise {
    readyState = 1;
    messages = [];
    accept() {
      // Marque les tentatives refusées qui reçoivent un code de fermeture.
      this.refusee = true;
    }
    send(texte) {
      // Enregistre les messages sortants.
      this.messages.push(texte);
    }
    close(code) {
      // Retire la prise des connexions actives.
      this.readyState = 3;
      this.code = code;
    }
    serializeAttachment(valeur) {
      // Conserve l’identifiant du duo.
      this.partie = valeur;
    }
    deserializeAttachment() {
      // Relit cet identifiant après une mise en veille.
      return this.partie;
    }
  }
  t.after(() => {
    // Restaure les objets globaux de ce processus de test.
    global.Response = reponse;
    delete global.WebSocketPair;
  });
  const reponse = global.Response;
  global.Response = class {
    constructor(corps, options) {
      // Renvoie la prise du test.
      assert.equal(options.status, 101);
      this.prise = options.webSocket;
    }
  };
  global.WebSocketPair = class {
    constructor() {
      // Les deux extrémités partagent ici le même historique.
      this[0] = this[1] = new Prise();
    }
  };
  const prises = [];
  const salon = new Salon({
    acceptWebSocket(prise, tags) {
      // Ajoute un joueur avec son rôle.
      prise.tags = tags;
      prises.push(prise);
    },
    getTags(prise) {
      // Relit le rôle.
      return prise.tags;
    },
    getWebSockets(role) {
      // Écarte les prises fermées.
      return prises.filter(p => p.readyState === 1 && (!role || p.tags.includes(role)));
    },
  });
  function entrer(action) {
    // Utilise le même code pour toutes les tentatives.
    return salon.fetch({ url: "https://exemple.fr/v1/" + action + "/012345" }).prise;
  }
  assert.equal(entrer("rejoindre").code, 4004);
  const a = entrer("creer");
  assert.equal(entrer("creer").code, 4001);
  const b = entrer("rejoindre");
  assert.deepEqual(a.messages, ["attente", "duo"]);
  assert.deepEqual(b.messages, ["duo"]);
  assert.equal(entrer("rejoindre").code, 4004);
  salon.webSocketMessage(b, '{"type":"touches"}');
  assert.equal(a.messages.at(-1), '{"type":"touches"}');
  salon.webSocketMessage(b, "duo");
  assert.equal(b.code, 4003);
  assert.equal(entrer("rejoindre").code, 4004);
  salon.webSocketClose(b);
  assert.equal(a.readyState, 3);
  const c = entrer("creer");
  const d = entrer("rejoindre");
  salon.webSocketClose(a);
  salon.webSocketMessage(a, '{"type":"fin"}');
  assert.deepEqual(d.messages, ["duo"]);
  assert.equal(c.readyState, 1);
  salon.webSocketError(c);
  assert.equal(d.readyState, 3);
});
