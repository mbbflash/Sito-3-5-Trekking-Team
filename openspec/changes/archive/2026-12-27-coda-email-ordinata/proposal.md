## Why

La revisione del codice (voci A9, M2, M14, M15, M21, B23) ha trovato che il giro orario e le email si pestano i piedi:

- il giro orario allinea il foglio di ogni uscita da 7 giorni fa in avanti, da 2 a 5 chiamate a Google ciascuna; con
  20 o più uscite in calendario si superano le 50 sottorichieste dell'esecuzione e conferme, subentri e promemoria non
  partono;
- il limite di 400 email in 24 ore conta solo le code (inviti, avvisi, conferme, avvisi di apertura), non promemoria
  delle presenze, avviso degli errori, riepilogo settimanale ed email di prova;
- il riepilogo "Nuovi eventi" del lunedì, a tutti i soci che l'hanno chiesto, sta nella coda delle conferme e passa
  davanti ai subentri e ai promemoria;
- l'avviso di cambio di orario o ritrovo e quello di subentro partono anche se nel frattempo l'uscita è stata annullata;
- il sollecito di gruppo mette fino a 500 parametri in una query, ma D1 ne accetta 100;
- la pulizia giornaliera lancia una ventina di compiti insieme e un errore in uno nasconde gli esiti degli altri.

## What Changes

- Il giro orario e le modifiche del direttivo allineano al massimo 6 fogli delle uscite per volta, a turno: prima quelli
  mai creati, poi quelli aggiornati da più tempo. Le modifiche a una sola uscita continuano ad aggiornarla subito.
- Ogni email partita dal sito, di qualunque tipo, entra in un contatore orario (righe `email_inviate:<ora>` in
  `impostazioni`); il limite delle 24 ore usa il valore più alto tra il contatore e la somma delle code.
- Ordine della coda: conferme, poi avvisi agli iscritti, per ultimo il riepilogo "Nuovi eventi".
- Cambio di orario o ritrovo e subentro non partono se l'uscita non è più in programma.
- Sollecito di gruppo con `json_each` al posto di un parametro per socio.
- Pulizia giornaliera con `Promise.allSettled`: ogni compito ha il suo esito nel log e gli errori finiscono nel registro
  errori del sito.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `iscrizioni-uscite`: limite giornaliero su tutte le email, ordine della coda, avvisi non più validi.
- `solleciti-rinnovo`: sollecito di gruppo con più di 100 soci.
- `piattaforma-sicurezza`: fogli delle uscite a turno nel giro orario, pulizia giornaliera con compiti indipendenti.

## Impact

- `src/worker/fogli-uscite.ts`, `src/worker/lib/email.ts`, `src/worker/inviti.ts`, `src/worker/conferme.ts`,
  `src/worker/avvisi.ts`, `src/worker/rotte/strumenti.ts`, `src/worker/index.ts`.
- Test in `tests/api/fogli-uscite.test.ts`, `avvisi-email.test.ts`, `email-conferme.test.ts`, `strumenti.test.ts`.
- Nessuna migrazione: il contatore usa la tabella `impostazioni`. Nessun cambio di interfaccia.
