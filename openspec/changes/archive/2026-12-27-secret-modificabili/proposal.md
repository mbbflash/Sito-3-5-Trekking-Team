# Secret del sito modificabili dal pannello

## Why

In Avvisi tecnici le chiavi senza scadenza e le impostazioni salvate come secret si possono solo leggere, e le spiegazioni si cambiano solo
nel codice. Il direttivo vuole correggerle e aggiungerne altre dal pannello, come già fa con le chiavi che scadono.

## What Changes

- "Chiavi senza scadenza" e "Impostazioni salvate come secret" diventano elenchi come quello delle chiavi che scadono, senza la data: campo
  con il nome, spiegazione, "Togli" e "Aggiungi".
- In tutti e tre gli elenchi la spiegazione si cambia voce per voce con "Modifica la spiegazione". Prende il posto della nota facoltativa,
  uscita solo in anteprima.
- I testi di oggi sono quelli di partenza. Quelli scritti dal direttivo prevalgono e si può tornare indietro, voce per voce; le voci di
  partenza tolte si possono rimettere.
- Un freno: se un nome o un testo contiene qualcosa che somiglia al valore di una chiave, il salvataggio si ferma.
- Il controllo tra guida e pannello vale per i testi di partenza.

Resta fuori:
- cambiare dal pannello i secret veri, che restano su Cloudflare e GitHub;
- riportare nella guida quello che si scrive dal pannello.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `gestione-direttivo`: elenchi degli altri secret modificabili, spiegazioni modificabili, freno sui valori.

## Impact

- Codice: `src/shared/avvisi-tecnici.ts` (dati e controlli), `src/app/chiavi-sito.ts`, la card `AvvisiTecnici.tsx` e i suoi stili,
  `scripts/chiavi-guida.ts`, dati finti dell'anteprima.
- API: `GET` e `PUT /api/admin/avvisi-tecnici` portano anche `fisse` e `impostazioni`, e `testi` facoltativi in ogni voce al posto di `nota`.
- Database: nessuna modifica allo schema; stessa riga di `impostazioni`, e quelle già scritte restano valide.
- Sicurezza: stessa rotta riservata al direttivo ed esclusa dal connettore per assistenti AI. I link scritti a mano si aprono solo se
  iniziano con `https://`.
- Documenti: `docs/api.md`, `docs/contributi-e-segreti.md`, README.
