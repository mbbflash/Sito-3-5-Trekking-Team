## Why

Quattro file dell'interfaccia erano cresciuti oltre le mille righe: `Direttivo.tsx` (1.892, tutte le schede del
pannello), `NuovaUscita.tsx` (1.265, i quattro passi), `IscrittiDirettivo.tsx` (1.163, elenco, presenze, auto e
comunicazioni) e `Schede.tsx` (1.140, tutte le schede dei soci). Sono difficili da leggere e da rivedere, e due thread
che toccano schede diverse dello stesso file finiscono in conflitto.

## What Changes

- Ogni file diventa una cartella con un file per scheda o per passo: `direttivo/`, `schede/`, `nuova-uscita/`,
  `iscritti/`, più un `comuni.tsx` per gli aiuti condivisi. Il codice è spostato così com'è, senza cambiare una riga di
  logica, testo o stile.
- I quattro file originali restano come punto di raccolta e riesportano le stesse cose di prima: `main.tsx` e le altre
  pagine non cambiano e il pannello si scarica ancora in un solo pezzo a parte.
- Un test controlla che nessun file di `src/app` e `src/quiz` superi 1.100 righe (escluso il server finto
  dell'anteprima).

## Capabilities

### New Capabilities

### Modified Capabilities

- `flusso-contributi`: limite alla lunghezza dei file dell'interfaccia.

## Impact

- `src/app/pagine/area/Direttivo.tsx`, `Schede.tsx`, `NuovaUscita.tsx`, `IscrittiDirettivo.tsx` e le quattro cartelle
  nuove.
- `tests/unit/dimensione-file.test.ts`.
- Nessun cambiamento visibile, nessuna API, nessun dato.
