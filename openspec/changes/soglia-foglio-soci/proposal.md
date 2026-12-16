## Why

La revisione del codice (voce A3) ha trovato che la sincronizzazione oraria del foglio soci disattiva ogni socio la cui
email non compare più nel foglio, con una sola protezione: si ferma se il foglio non ha nessun socio valido. Un foglio
letto a metà, una scheda sbagliata, righe cancellate per errore o un filtro lasciato attivo farebbero quindi disattivare
in un colpo decine di soci, che non potrebbero più entrare. Peggio, la pulizia notturna cancella subito il contatto di
emergenza di chi non è attivo: anche rimettendo a posto il foglio il giorno dopo, quei dati sarebbero persi.

## What Changes

- Soglia di sicurezza: se una sincronizzazione disattiverebbe più di 5 soci o più del 10% dei soci attivi (il valore
  più alto dei due), non disattiva nessuno. Creazioni e aggiornamenti vanno avanti; il riepilogo mostra l'errore e
  l'avviso finisce nel registro errori del sito, che il direttivo riceve nel riepilogo settimanale.
- Se il foglio è giusto, il direttivo sincronizza con l'opzione "Disattiva comunque" (`POST
  /api/admin/foglio-soci/sincronizza` con `{ "forza": true }`); il pulsante nella scheda Foglio soci arriva con le
  correzioni dell'interfaccia.
- Nuova colonna `utenti.disattivato` (migrazione `0027_utenti_disattivato.sql`): data in cui l'account è stato
  disattivato, dalla sincronizzazione o dal pannello; si azzera quando torna attivo.
- La pulizia notturna cancella il contatto di emergenza solo 30 giorni dopo la disattivazione. Chi era già
  disattivato prima della migrazione (data vuota) si pulisce come prima.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `sincronizzazione-soci`: soglia di sicurezza sulle disattivazioni e opzione per superarla.
- `privacy`: il contatto di emergenza si cancella 30 giorni dopo la disattivazione.

## Impact

- Database: colonna `disattivato` in `utenti` (schema.sql e migrazione 0027).
- `src/worker/soci-foglio.ts`, `src/worker/profilo.ts`, `src/worker/persone.ts`, `src/worker/rotte/direttivo.ts`.
- Test in `tests/api/soci-foglio.test.ts` e `tests/api/profilo.test.ts`.
- Documentazione: `docs/foglio-soci.md`, `docs/database.md`, `docs/api.md`.
- Nessun cambio di interfaccia in questa change: la frase dell'informativa sul contatto di emergenza e il pulsante
  "Disattiva comunque" si aggiornano con le correzioni dell'interfaccia (passano dalla revisione di design).
