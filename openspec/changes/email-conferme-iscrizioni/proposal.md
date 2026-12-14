## Why

Chi si iscrive a un'uscita, la modifica o la disdice oggi vede solo un messaggio sullo schermo: non resta nulla
nella sua casella e un ospite che ha sbagliato a scrivere l'email non se ne accorge. Chi manda la richiesta di
adesione all'associazione non riceve conferma né il riepilogo del bonifico. Un ospite che non può più venire non ha
modo di liberare il posto da solo. Il giorno prima dell'uscita il direttivo ricorda a mano ora e ritrovo.

## What Changes

- Email di conferma dell'iscrizione a un'uscita, per soci e ospiti, con data, ora, ritrovo e scelte fatte; chi entra
  in lista d'attesa riceve la sua posizione. A chi è iscritto l'email porta un file `.ics` per il calendario.
- Email di conferma quando il socio modifica la sua iscrizione (auto, posti, ritrovo, note).
- Email di conferma quando il socio o l'ospite disdice.
- Link di disdetta per gli ospiti nelle email (conferma, subentro, promemoria): apre la pagina `/disdici` con un
  pulsante; il link da solo non cancella nulla.
- Promemoria la sera prima dell'uscita (dalle 17, ora italiana) a chi è iscritto, con ora, ritrovo e link.
- Email di ricevuta della richiesta di adesione con tessera scelta, dati del bonifico, causale e prossimi passi.
- Tre interruttori per il direttivo: conferme, promemoria, file per il calendario (accesi all'inizio).
- L'allegato `.ics` anche nell'email di chi subentra dalla lista d'attesa.

Restano fuori: email per azioni del direttivo sulle iscrizioni (togliere o segnare disdetto un iscritto), email
all'approvazione o al rifiuto della richiesta di adesione (all'approvazione parte già l'email di primo accesso),
preferenze per non ricevere conferme e promemoria (sono email di servizio legate all'iscrizione), modifica
dell'iscrizione da parte dell'ospite, SMS o notifiche push.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `iscrizioni-uscite`: conferme di iscrizione, modifica e disdetta, disdetta dell'ospite con link, promemoria.
- `adesione-soci`: email di ricevuta della richiesta.
- `gestione-direttivo`: interruttori delle email di conferma, del promemoria e del file calendario.
- `privacy`: conservazione dei dati delle email di conferma.

## Impact

- Codice: `src/worker/avvisi.ts`, `src/worker/lib/email.ts` (testi e allegato), `src/worker/rotte/soci.ts`,
  `src/worker/rotte/pubbliche.ts`, `src/worker/iscrizione.ts`, `src/worker/index.ts` (cron), nuovo
  `src/worker/conferme.ts`; frontend: pagina `/disdici`, riga "ti abbiamo mandato un'email" dopo l'iscrizione;
  server finto dell'anteprima.
- Database: nuova tabella `email_conferme` (migrazione `0014_email_conferme.sql`) per le email che non hanno più
  un'iscrizione a cui appoggiarsi (disdetta) o che non riguardano un'uscita (adesione).
- Dati personali: per le email in `email_conferme` destinatario e testo restano salvati solo finché l'email non
  parte; poi si cancellano e la riga sparisce dopo 30 giorni. Le altre email usano la coda `avvisi_email`, che non
  copia indirizzi. Nessun dato nuovo chiesto alle persone.
- Sicurezza: il link di disdetta è firmato (HMAC, come i cookie temporanei), scade il giorno dopo l'uscita e vale
  solo per quella iscrizione; la disdetta è una POST dalla stessa origine.
- Volumi: una email per azione della persona più un promemoria per iscritto; restano nel limite di 400 email in 24
  ore condiviso con inviti e avvisi.
