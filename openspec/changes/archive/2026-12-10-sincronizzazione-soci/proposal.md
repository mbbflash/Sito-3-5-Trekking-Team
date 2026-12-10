# Proposal

## Why

Il direttivo gestisce i soci in un foglio Google. Matteo (9 dicembre 2026) ha deciso che il foglio resta in uso finché
il nuovo sito non sostituisce del tutto i processi attuali, e che anche dopo deve restare allineato al database. Un
import una tantum da `.xlsx` (previsto da `import-vecchio-sito`) non basta: serve una sincronizzazione continua, fatta
dal Worker con l'account di servizio Google, senza rendere pubblico il foglio e senza far passare dati dei soci dalla
chat, dai log o da git.

## What Changes

- **Sincronizzazione foglio → database** ogni ora (cron del Worker) e a richiesta dal pannello del direttivo
  ("Sincronizza ora"). Il Worker legge la scheda dei soci con l'account di servizio, riconosce le colonne dal titolo e
  per ogni riga valida crea o aggiorna l'utente con la stessa email.
- **Sito → foglio solo con approvazione** (decisione di Matteo, 9 dicembre 2026): ogni modifica fatta sul sito che
  riguarda i dati del foglio (nuovo socio approvato, telefono cambiato dal Profilo) diventa una **proposta di modifica**
  che il direttivo approva o rifiuta dal pannello. Solo dopo l'approvazione il Worker la scrive nel foglio. Il sito non
  cancella mai righe del foglio.
- **Fonte di verità** (decisione di Matteo, 9 dicembre 2026): comanda il foglio Google su nome, cognome, email,
  telefono, tessera e quota; il sito comanda su password, ruolo, sessioni e iscrizioni alle uscite.
- **Soci tolti dal foglio**: l'utente viene disattivato (non cancellato, così restano storico e iscrizioni); il
  direttivo non viene mai disattivato dalla sincronizzazione.
- **Primo accesso dei soci creati dal foglio**: l'account nasce senza password utilizzabile. Il direttivo usa il
  pulsante già esistente "Nuova password" nella scheda del socio, che mostra una volta sola una password temporanea da
  consegnare (cambio obbligatorio al primo accesso); quando arriverà `accesso-google` il socio potrà entrare anche con
  Google. Nessuna password viene salvata in chiaro.
- **Scheda dei volontari** (richiesta di Matteo, 9 dicembre 2026): se è impostato `FOGLIO_VOLONTARI_SCHEDA` (per
  esempio "Libro Volontari", nello stesso file), il Worker legge anche quella scheda e segna come volontari i soci con la
  stessa email; chi non è più nella scheda perde il segno. Solo lettura: il sito non scrive mai nella scheda dei
  volontari e non crea account da lì (chi non è socio viene segnalato nel riepilogo).
- **Riepilogo** dell'ultima sincronizzazione nel pannello del direttivo: righe lette, create, aggiornate, disattivate,
  scartate con il motivo (numero di riga, mai i dati).
- Sostituisce la parte "soci da `.xlsx`" di `import-vecchio-sito` (task 3.x), che non verrà implementata.

Nuovi secret del Worker: `FOGLIO_SOCI_ID`, `FOGLIO_SOCI_SCHEDA`, facoltativo `FOGLIO_VOLONTARI_SCHEDA`; si riusano `GOOGLE_SA_EMAIL` e `GOOGLE_SA_KEY` del
modulo d'iscrizione. Il foglio soci va condiviso con l'account di servizio come Editor.

Impatto: tocca utenti e login (zona sensibile), lo schema (stato della sincronizzazione e modifiche da approvare) e `wrangler.jsonc` (un cron in più). Resta nel piano gratuito: 24 letture all'ora del foglio sono
molto sotto le quote delle Google Sheets API, il cron in più è nei limiti di Workers.

## Capabilities

### New Capabilities

- `sincronizzazione-soci`: allineamento continuo tra foglio soci e database.

### Modified Capabilities

- Nessuna modifica alle spec esistenti: profilo e pannello sono coperti dai requisiti della nuova capability.

## Impact

`src/worker/soci-foglio.ts` (nuovo), `src/worker/foglio.ts` (token Google in comune), `src/worker/index.ts`
(scheduled), rotte del direttivo e del profilo, `schema.sql` con `ALTER`/`CREATE` per produzione e anteprima,
`wrangler.jsonc`, pannello del direttivo (React; il sito storico resta com'è fino alla fase 4), `docs/foglio-soci.md`, `LEGGIMI.md`.
