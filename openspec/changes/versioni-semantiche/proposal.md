# Proposal

## Why

La versione mostrata in fondo al sito, per esempio `2026.12.26-da8be6c`, non dice niente a chi la legge. Un numero come
1.18.3 fa capire se è arrivata una funzione nuova o solo una correzione, e si cita facilmente a voce o in un messaggio.
Manca anche una storia leggibile del sito: `REGISTRO.md` elenca ogni PR, ma non dice cosa è andato online, quando e chi
l'ha fatto.

## What Changes

- **Versioni `x.y.z`** nel piè di pagina e nelle release. Cambia il terzo numero per le correzioni, il secondo se c'è
  almeno una novità, il primo per i cambi grossi, che si scelgono a mano. La 1.0.0 è il passaggio su
  trequintitrekking.it del 14 dicembre 2026; quello che c'era prima è 0.x.
- **`CHANGELOG.md`** con tutte le versioni pubblicate dal 9 dicembre 2026, ricostruite da release, pubblicazioni e PR. Ogni
  voce ha la PR e il nome GitHub di chi ha creato la modifica. Le versioni vecchie riportano anche il nome di allora.
- **Tutte le versioni anche nel `README.md`**, una riga per versione con autori: le ultime 5 in vista, le altre in un riquadro
  da aprire. Le copia il comando dal changelog.
- **Comando `npm run versione`**: prima di pubblicare raccoglie le PR non ancora uscite, calcola il numero e aggiorna
  changelog e README. Si unisce con una PR come le altre.
- **Il workflow Pubblica in produzione** legge il numero dal changelog. Si ferma subito, prima di toccare il sito, se
  manca la versione nuova o se nel changelog manca una PR che sta per andare online.
- **La copia settimanale del database** riconosce anche i tag nuovi.
- **Le release** si chiamano `v1.19.0`, hanno come testo la voce del changelog e indicano il commit.

Resta fuori: rinominare le release già fatte, creare tag per le versioni vecchie, sostituire `REGISTRO.md`, scrivere la
versione in `package.json`, mettere un link al changelog nel sito.

Nessun dato personale: nel changelog ci sono solo nomi GitHub già pubblici, mai nomi veri o email. Le correzioni di
sicurezza sono descritte in modo generico. Il workflow non riceve permessi né segreti nuovi.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `piattaforma-sicurezza`: numero di versione, release e controllo prima della pubblicazione.
- `sito-pubblico`: formato della versione nel piè di pagina.
- `flusso-contributi`: changelog delle versioni e come si prepara.

## Impact

`.github/workflows/produzione.yml` e `.github/workflows/copia-database.yml` (zona sensibile, prevista da questa change), `scripts/versione/`, `CHANGELOG.md`,
`package.json` (solo il comando `versione`), `src/shared/versione.ts` (solo il commento), test, `README.md`, `AGENTS.md`,
`CLAUDE.md`, `CONTRIBUTING.md`, `LEGGIMI.md`, `docs/contributi-e-segreti.md`. Nessuna dipendenza nuova, resta tutto nel piano gratuito.
