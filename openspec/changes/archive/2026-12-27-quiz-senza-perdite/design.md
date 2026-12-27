## Decisions

- Le modifiche si riconoscono confrontando il modulo con l'ultima versione salvata, non con quella del server, che può
  ripulire i testi.
- Per il foglio si leggono le righe di prima e si scrivono insieme le domande nuove e le righe vuote che coprono quelle in più.
  Le chiamate a Google restano due.
- Il segno "risultati già copiati" si mette prima di copiare e si toglie se la copia non riesce.
- "Meta salvata" si ricava dalla vista mandata dal server.
- La memoria del telefono passa da `src/quiz/memoria.ts`, che se non può scrivere tiene i valori finché la pagina è aperta.

Migrazione: nessuna. Si resta nel piano gratuito.

Skill Cloudflare: `workers-best-practices`, `durable-objects` (la partita vive nel Durable Object; cambia solo una regola di
gioco). Guide web moderne: `forms`, `js`, `accessibility`.
