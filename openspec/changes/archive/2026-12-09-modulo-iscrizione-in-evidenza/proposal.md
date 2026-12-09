## Why

Nella pagina Associazione il modulo d'iscrizione è l'ultima sezione, dopo tessere, vantaggi, storia e direttivo: chi vuole iscriversi deve scorrere tutta la pagina e su telefono rischia di non trovarlo. Le tessere sono descritte due volte, nella sezione "Le tessere" e nel primo passaggio del modulo. Richiesta del presidente: modulo più in evidenza.

## What Changes

- Nella pagina Associazione il **modulo d'iscrizione diventa la prima sezione**, subito sotto il blocco in alto, con il titolo "Iscriviti a Tre Quinti Trekking".
- La sezione separata "Le tessere" viene **tolta**: prezzi, durata e assicurazione sono già nel primo passaggio del modulo.
- Su computer accanto al modulo compare un riquadro con "Cosa comprende la tessera"; su telefono va sotto il modulo.
- Storia, missione e direttivo restano, dopo il modulo.
- I pulsanti **"Diventa socio"** (menu, home, fascia in fondo alle pagine) aprono la pagina Associazione **direttamente sul modulo**.
- **Ricevuta del bonifico più visibile**: al posto del piccolo campo "Scegli file", un riquadro grande "Carica la ricevuta" da toccare o su cui trascinare il file (da telefono si può fotografare), con nome, dimensione e anteprima del file scelto, pulsante "Togli" e avviso immediato se il file è troppo grande o del formato sbagliato. Resta facoltativa.
- Nessun cambio di API, dati o permessi.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `adesione-soci`: nuovo requisito sulla posizione del modulo e sui pulsanti "Diventa socio".

## Impact

- `src/pagina.html` (funzione `pagAssociazione`, gestione dei pulsanti "Diventa socio", CSS), `anteprima/index.html`, `public/sw.js` (`VERSIONE`).
- Test e2e: verificare che "Diventa socio" porti al modulo.
