## Decisions

- I dati del bonifico nel modulo sono quelli del server, con gli stessi valori fissi come riserva: la richiesta è già salvata,
  quindi un errore farebbe credere il contrario.
- Il limite di 200 righe del connettore resta, perché protegge da risposte enormi. L'elenco dei soci è l'unico che può
  superarlo senza un modo per restringerlo, quindi riceve `cerca`. Il filtro agisce sui dati già letti, prima del taglio.
- Il nome del grado successivo si calcola insieme al badge, dove si conoscono le soglie.

Migrazione: nessuna. Si resta nel piano gratuito.

Skill Cloudflare: `workers-best-practices`. Guide web moderne: `forms`, `js`, `accessibility`.
