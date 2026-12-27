# Design

**Coda.** Dopo la risposta l'azione si toglie solo se in coda c'è ancora quella con la stessa ora di creazione, letta e tolta
nella stessa transazione di IndexedDB.

**Rete lenta.** Stesso limite di 4 secondi che valeva già per le pagine. Il service worker lo applica ai dati pubblici,
`area-offline.ts` a quelli del socio, sempre e solo se c'è una copia. Chi chiede il valore vero (`no-store`, `reload`) aspetta.
Il telefono non distingue bene tra rete assente e debole, quindi l'avviso dice "Sei offline o la rete non risponde." e sparisce cambiando pagina.

**Due passaggi.** Si raccolgono tutti i punti della traccia entro 40 m dal più vicino, separati lungo il percorso. Si sceglie
quello più coerente con l'ultimo km, pesando di più i passi indietro. Alla prima lettura vale l'andata e un pulsante permette
di correggere. Alternativa scartata: indovinare il verso dalla bussola, poco affidabile in tasca.

**Database e piano gratuito.** Nessuna migrazione, nessuna chiamata in più.

Guide web moderne: `js`, `html`, `accessibility`, `performance`.
