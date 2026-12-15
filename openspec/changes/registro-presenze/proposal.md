## Why

Nella finestra Iscritti del direttivo la colonna "Confermato" è in realtà il registro delle presenze, ma non si
capisce: non dice a cosa serve, si usa al contrario di come si pensa (si spuntano tutti i presenti uno per uno) e
nessuno ricorda di compilarla dopo l'uscita. Quasi sempre c'erano tutti: è più semplice partire da "tutti presenti"
e togliere solo chi mancava, con un promemoria al direttivo il giorno dopo.

## What Changes

- La colonna "Confermato" diventa **"Presente"** e compare dal giorno dell'uscita in poi. Ogni iscritto ha un
  interruttore acceso di base; spegnerlo segna l'iscritto come assente e la riga diventa grigia con l'etichetta
  "assente".
- Sopra l'elenco, dal giorno dell'uscita, una barra **Registro presenze**: "12 presenti su 14", pulsante
  **"Tutti presenti"** (rimette tutti presenti) e pulsante **"Presenze a posto"** che chiude il controllo e mostra
  chi l'ha fatto e quando. Gli interruttori restano modificabili anche dopo.
- Le uscite fatte (`uscitaFatta()`: storico, curriculum, "Le mie uscite", "Il tuo anno", traguardi, gradimento)
  contano tutti gli iscritti validi tranne gli assenti. Prima contavano solo i confermati se ce n'era almeno uno.
- **Promemoria al direttivo**: la mattina dopo l'uscita (dalle 9, ora italiana) ogni membro attivo del direttivo
  riceve un'email "Chi c'era a <uscita>?" con il numero di iscritti e il link che apre direttamente il registro
  presenze. Nella scheda Uscite del direttivo una card "Presenze da segnare" elenca le uscite degli ultimi 14 giorni
  non ancora a posto. Interruttore `promemoria_presenze` nelle Funzioni del sito, acceso di default (change
  `funzioni-attivabili`).
- API: `POST /api/admin/iscrizioni/:id/direttivo` accetta `presente` al posto di `confermato` (solo dal giorno
  dell'uscita); nuova `POST /api/admin/eventi/:id/presenze` con `{ tutti_presenti?, a_posto? }`.
- Database (migrazione nuova): `iscrizioni.assente`, `eventi.presenze_controllate`, `eventi.presenze_da`,
  `eventi.promemoria_presenze`. I dati già salvati si convertono senza cambiare nessun conteggio: nelle uscite con
  almeno un confermato, gli iscritti validi non confermati diventano assenti e l'uscita risulta già controllata.
  `confermato` resta nel database ma non si usa più.
- CSV (colonna "Presente"), statistiche ("Aggiungi al foglio" propone i presenti), registro del direttivo e copia
  sui Fogli della vecchia app (colonna `confermato` = presente, per non cambiare il formato) seguono il nuovo dato.

## Capabilities

### New Capabilities

### Modified Capabilities
- `gestione-direttivo`: registro presenze al posto della conferma, uscite fatte, promemoria al direttivo, CSV.
- `statistiche-uscite`: le righe proposte per il foglio sono i presenti.

## Impact

- `schema.sql` e `migrations/` (zona sensibile, prevista da questa change), `src/worker/uscite-fatte.ts`,
  `src/worker/rotte/strumenti.ts`, `src/worker/rotte/direttivo.ts`, `src/worker/rotte/statistiche.ts`,
  `src/worker/copia-fogli.ts`, `src/worker/storico-presenze.ts`, `src/worker/lib/email.ts`, nuovo
  `src/worker/promemoria-presenze.ts`, `src/worker/index.ts`, `src/shared/schemi.ts`, `src/shared/funzioni.ts`,
  `src/app/pagine/area/IscrittiDirettivo.tsx`, `Direttivo.tsx`, `Registro.tsx`, `iscritti-csv.ts`, `src/app/tipi.ts`,
  server finto dell'anteprima.
- Privacy: l'email al direttivo non contiene nomi di soci, solo titolo, data, numero di iscritti e link al sito.
- Limiti: poche email (una per membro del direttivo per mattina con uscite), mandate solo se c'è margine nel giro
  orario e nel limite di 400 in 24 ore di inviti e avvisi.
- Test: `tests/api/presenze.test.ts`, aggiornamento dei test su uscite fatte e statistiche, e2e della finestra.
