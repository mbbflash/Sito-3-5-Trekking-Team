## Why

Ultime proposte del documento "Proposte di ammodernamento con le guide web moderne", scelte da Matteo: piccoli
ritocchi che usano funzioni del browser ormai diffuse. Gli interruttori sì/no non dichiarano l'attributo HTML `switch`;
i titoli a volte lasciano una parola sola sulla seconda riga e i paragrafi l'ultima parola da sola; il codice copia gli
elenchi a mano prima di ordinarli. Proposte 9, 10, 11 e 12.

## What Changes

- Proposta 9: le 17 caselle sì/no disegnate come interruttore hanno anche l'attributo `switch` (costante
  `INTERRUTTORE` in `componenti/interruttore.ts`); il pallino è disegnato con un fondo sfumato invece di `::before`,
  così l'aspetto resta quello di `DESIGN.md` anche dove Safari disegna lo switch a modo suo.
- Proposta 10: `toSorted()` al posto di `[...elenco].sort()` dove si ordinava la copia di un elenco (9 punti).
- Proposta 11: `text-wrap: balance` sui titoli `h1`-`h3`, `text-wrap: pretty` su paragrafi, voci di elenco, citazioni
  e didascalie.
- Proposta 12 (transizioni animate tra le pagine): **non applicata**, `DESIGN.md` esclude le animazioni d'ingresso.
  Resta una scelta di Matteo.

## Capabilities

### New Capabilities

### Modified Capabilities

- `interfaccia`: nuovi requisiti "Interruttori con l'attributo switch" e "Righe di titoli e paragrafi equilibrate".

## Impact

- `src/app/stili.css`, `src/app/tema-scuro.css`, nuovo `src/app/componenti/interruttore.ts` e i 17 punti con gli
  interruttori; `toSorted` in `src/shared/assistente.ts`, `src/shared/gioco.ts`, `src/app/anteprima/server.ts`,
  `SociDirettivo.tsx`, `Statistiche.tsx`, `src/worker/backup-foglio-soci.ts`, `src/worker/storico-presenze.ts`.
- Nessuna dipendenza, nessuna zona sensibile.
