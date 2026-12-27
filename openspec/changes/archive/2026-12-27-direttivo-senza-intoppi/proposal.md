## Why

La revisione completa del codice ha trovato piccoli difetti nel pannello del direttivo: unendo due righe della stessa persona
si perdevano le sue scelte sulle email, alcuni errori comparivano in verde come se fosse andato tutto bene e un valore non
salvato restava nella cella.

## What Changes

- Unendo due righe restano la scelta "niente promemoria", il riepilogo chiesto, ritrovo e passaggio abituali e la tessera con
  la scadenza più lontana.
- Gli errori di solleciti, annuncio e invito hanno l'aspetto di errori; un'email in coda quello di una conferma.
- Tessera e quota non salvate tornano al valore di prima; "Disattiva" chiede conferma.
- Il passaggio abituale si può scegliere solo con un socio alla guida.
- Due richieste con la stessa email approvate insieme non danno più un errore generico.
- Il registro del direttivo non annota azioni che non sono avvenute.
- Il foglio degli iscritti finito nel cestino di Drive viene rifatto dal giro di controllo.
- Se Google si ferma mentre si applicano le differenze del foglio Wrapped, quello già salvato resta e si dice cosa rifare.
- Segnare una presenza rilegge solo l'elenco e il registro presenze.

## Capabilities

### Modified Capabilities

- `gestione-direttivo`: unione, disattivazione, esiti e registro.

## Impact

Worker (`persone.ts`, `gioco.ts`, `rinnovi.ts`, `wrapped.ts`, `fogli-uscite.ts`, rotte del direttivo), schermate Soci, Iscritti,
Ricevute, Rinnovi, Statistiche, Presenze in diretta e Profilo. Nessuna modifica allo schema del database.
