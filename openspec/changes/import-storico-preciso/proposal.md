## Why

La revisione del codice del 16 dicembre ha trovato tre errori nell'importazione dello storico delle presenze: i numeri perdevano tutti i punti, quindi "12.5" km diventava 125 (M12); negli eventi toccati l'import segnava assenti anche gli ospiti e i soci il cui nome nel foglio non era stato abbinato, e poi chiudeva il registro presenze (M13); due escursioni in giorni consecutivi con una sola parola in comune nel titolo venivano unite in una sola uscita di più giorni (B20).

## What Changes

- Km e dislivello letti con la stessa regola delle statistiche: il punto separa le migliaia solo in gruppi di tre cifre ("1.200"), "12.5" resta 12,5.
- Assenze segnate solo ai soci iscritti sul sito, mai agli ospiti, e solo negli eventi in cui tutti i nomi del foglio sono abbinati; gli altri eventi restano "da controllare" nel registro presenze e l'esito dell'import dice quanti sono.
- Giorni consecutivi uniti solo con lo stesso titolo (senza "Day 1", "Day 2") o con più di metà delle parole significative in comune.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `gestione-direttivo`: regole dell'importazione dello storico delle presenze.

## Impact

- `src/worker/storico-presenze.ts`, `src/shared/statistiche.ts` (regola dei numeri condivisa), `src/shared/tipi.ts` (`daControllare` nell'esito), messaggio dopo l'import in `src/app/pagine/area/StoricoPresenze.tsx`, server finto dell'anteprima, test.
- Nessuna modifica allo schema o alle dipendenze.
