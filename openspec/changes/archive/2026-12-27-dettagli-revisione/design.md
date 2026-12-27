## Versione della pagina di un'uscita

- **Impronta del contenuto invece di un contatore**: `versione` è lo SHA-256 di `pagina_bozza ?? pagina`. Non serve una
  migrazione e cambia da sola anche quando le box dell'uscita riscrivono la pagina. Con un contatore ogni punto che
  scrive la pagina avrebbe dovuto ricordarsi di alzarlo.
- **Controllo nella stessa transazione**: `batchSe` scrive solo se il contenuto è ancora quello letto, quindi di due
  salvataggi arrivati insieme ne passa uno.
- Se due persone salvano lo stesso identico contenuto non c'è conflitto, ed è giusto così.
- Senza `versione` la risposta è 409, come per le pagine del sito.
- "Togli la pagina dal sito" non cambia il contenuto e non chiede la versione.

## Avvisi

`Messaggio` ha `role="status"` per gli esiti e `role="alert"` per gli errori. Le zone annunciate che lo avvolgevano si
tolgono, altrimenti il testo verrebbe letto due volte.

## Guide

- Modern Web Guidance: `accessibility` (Live Regions), `js`, `capture-location-agnostic-data`,
  `calculate-event-differentials`. `Temporal` non si usa: non è ancora in tutti i telefoni e qui bastano date
  AAAA-MM-GG confrontate come testo.
- Cloudflare: `workers-best-practices` (regole del progetto, anti-pattern).
