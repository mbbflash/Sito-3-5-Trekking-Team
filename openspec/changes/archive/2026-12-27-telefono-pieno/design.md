## Decisions

- Si ignora solo l'errore della scrittura in cache. La lettura del corpo della risposta resta fuori: se la rete cade a metà
  si usa ancora la copia.
- La copia precedente resta com'è: serve comunque di più di niente quando manca la rete.
- Il quiz è un'altra app e serve solo con la rete: senza rete il browser mostra il suo avviso.

Migrazione: nessuna. Si resta nel piano gratuito.

Skill Cloudflare: non serve. Guide web moderne: `js`, `performance`.
