## Why

La revisione del codice del 16 dicembre ha trovato errori di date e orari: il calendario .ics non piegava le righe lunghe, lasciava passare un a capo `\r` dal titolo e non definiva il fuso né la versione dell'evento (M16); l'ora dell'uscita non era controllata ("8.30" rompeva calendario e dati per Google) e chilometri e prezzo con la virgola diventavano "non un numero" (M17); la conversione dall'ora di Roma all'UTC sbagliava di un'ora nelle notti del cambio d'ora (B10); le conferme scadute della lista d'attesa erano lette e cancellate in due momenti diversi (B11); "uscita fatta" usava il giorno UTC (B12) e i solleciti mescolavano giorni UTC e di Roma (B13).

## What Changes

- Calendario .ics: a capo normalizzati, righe piegate a 75 byte senza spezzare le lettere accentate, definizione del fuso Europe/Rome, `SEQUENCE` che cresce col tempo; fine dell'evento entro le 23:59 e mai uguale all'inizio.
- Ora dell'uscita salvata sempre come "HH:MM" ("8.30" e "8,30" diventano "08:30"), un'ora non valida non si salva; chilometri e prezzo accettano la virgola.
- Ora di Roma in UTC corretta anche nelle notti del cambio d'ora; la conferma dei subentri usa la stessa funzione.
- Conferme scadute tolte con un solo comando, che dice anche quali uscite riempire.
- "Uscita fatta" e solleciti contati col giorno di Roma; l'import dei solleciti della vecchia app confronta lo stesso giorno di Roma.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `calendario-ics`: requisito nuovo sul formato del file.
- `gestione-direttivo`: ora e numeri dell'uscita salvati in forma pulita.
- `solleciti-rinnovo`: giorni contati a Roma.

## Impact

- `src/shared/` (orari-evento, apertura, schemi, tessera, testo), `src/worker/` (lib/ics, lista-attesa, uscite-fatte, copia-fogli, meta-pagine), test unitari.
- Nessuna modifica allo schema del database, alle dipendenze o all'interfaccia.
