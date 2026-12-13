# Design

## Misure di partenza (dicembre 2026, 648 run fino al 13)

Minuti fatturati = somma dei job, ognuno arrotondato al minuto superiore.

| Workflow | Run | Minuti |
|---|--:|--:|
| CI su PR | 163 | 965 |
| CI su push di main | 76 | 400 |
| Anteprima (PR e main) | 234 | 234 |
| Registro | 75 | 75 |
| README allineato | 72 | 72 |
| Pubblica, import, altri | 28 | 51 |
| **Totale** | | **~1.800** |

Run tipica della CI dopo `ci-veloce`: controlli 53 s, test API 99 s, tre parti end-to-end da 90-113 s, esito 4 s,
cioè 1 + 2 + 2 + 2 + 2 + 1 = 10 minuti fatturati. In ogni parte end-to-end circa 45 s sono fissi (npm ci, librerie
di Chromium, avvio dei server) e i test veri sono 45-60 s.

## Decisioni

- **Controlli prima, test dopo** (`needs`): il job dei controlli calcola anche se la PR tocca codice; se i controlli
  falliscono i test non partono e non costano nulla. Costa circa un minuto di attesa in più, ma evita un job separato
  solo per il filtro (che pagherebbe un minuto da solo).
- **Un solo job di test**: test API (circa 75 s) ed end-to-end (circa 150 s in fila) nella stessa macchina dopo una
  sola installazione: circa 5 minuti fatturati invece di 8. Scelta di Matteo (13 dicembre) rispetto al tenere le
  3 parti in parallelo. Gli end-to-end girano anche se falliscono i test API, così una run mostra tutti gli errori.
- **Filtro sui file senza azioni esterne**: `git diff` fra il punto di partenza della PR e la sua testa, nessuna
  dipendenza nuova. Un file è "documento" se finisce in `.md` o sta in `docs/` o `openspec/`; nessuno di questi entra
  nel build (verificato: il codice li cita solo nei testi).
- **Niente filtro `paths` sulla CI**: con un filtro a livello di workflow "Esito CI" non comparirebbe sulle PR di soli
  documenti e il controllo mancherebbe. Il filtro sta dentro la CI e il job di test risulta "saltato"; "Esito CI"
  accetta `success` e `skipped` per i test, solo `success` per i controlli.
- **Push su main senza test**: il flusso (AGENTS.md, Merge in autonomia) fa il merge solo con il branch che contiene
  `main` e CI verde, quindi lo squash dà su `main` gli stessi file della PR. Restano i controlli statici, così l'ultimo
  commit di `main` ha "Esito CI" verde da controllare prima di Pubblica (che comunque esegue `npm run check`).
- **Concurrency**: gruppo per numero di PR con `cancel-in-progress` solo sulle PR; su `main` il gruppo è lo SHA e non
  si annulla nulla.
- **Anteprima e README allineato**: per loro un filtro `paths` a livello di workflow va bene perché non sono controlli
  richiesti. Per `pull_request` GitHub valuta il filtro sull'insieme dei file della PR, non solo dell'ultimo push.

## Stima del risparmio

Per merge, con la media di dicembre di circa 2,1 run di CI su PR per merge e un merge su 7 di soli documenti:

| | Prima | Dopo |
|---|--:|--:|
| CI sulle PR | 2,1 × 10 = 21 | 2,1 × (6/7 × 7 + 1/7 × 2) ≈ 13 |
| CI sul push di main | 10 | 2 |
| Anteprima | ~3 | ~2,7 |
| README allineato | ~2 | ~0,5 |
| Registro | 1 | 1 |
| **Totale per merge** | **~37** | **~19** |

Circa la metà dei minuti. Al ritmo di dicembre (circa 6 merge al giorno) il mese costerebbe ancora più di 2.000
minuti: il resto dipende da quante PR e quanti push si fanno.

## Rischi

- Un test che dipende da file in `docs/` o `openspec/` non girerebbe su una PR di soli documenti: oggi nessun test li
  legge.
- Attesa più lunga (circa 6 minuti) su una PR di codice.

## Misure dopo la modifica (13 dicembre 2026)

- PR 83 (codice): controlli 46 s, test API ed end-to-end 3:19, Esito CI 2 s. Fatturati 6 minuti invece di 10,
  attesa circa 4 minuti e 15 secondi.
- Push di `main` dopo il merge (f3c9329): solo controlli ed Esito CI, test saltati, Esito verde.
- PR di archiviazione (soli documenti): solo controlli ed Esito CI, nessuna anteprima.
