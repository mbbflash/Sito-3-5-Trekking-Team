# Design

**Foglio.** Salvataggio e "Carica dal foglio" usano la stessa funzione `aggiornaStanza`, che prepara la stanza se la partita è aperta. Il modulo riparte dalle domande caricate; ciò che non era stato salvato viene sostituito, come promette il pulsante.

**Tempo scaduto.** Il server sa già che il tempo è finito ma in libera non ha un motivo per scrivere al telefono. A tempo scaduto, più la tolleranza, il telefono rimanda la sua meta invariata e riceve la vista aggiornata. Alternativa scartata: una sveglia per ogni giocatore nel Durable Object, che scriverebbe di più senza dare altro.

**Piano gratuito.** Un messaggio in più per domanda lasciata scadere.

Guide web moderne: `js`. Skill Cloudflare: `workers-best-practices`, `durable-objects` (chiamate RPC e WebSocket con ibernazione).
