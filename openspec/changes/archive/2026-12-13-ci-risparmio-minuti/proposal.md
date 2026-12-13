# Proposal

## Why

Il 13 dicembre 2026 GitHub avvisa che l'account ha usato il 90% dei minuti di Actions inclusi nel piano gratuito
(repo privata, 2.000 minuti al mese). Finiti i minuti si fermano la CI e il workflow Pubblica in produzione.

Misura sulle run di dicembre (durata dei job arrotondata al minuto, come fattura GitHub): circa 1.800 minuti, di cui
1.365 della CI. Dopo la change `ci-veloce` (12 dicembre) ogni run della CI costa 10 minuti, anche se dura 2: sei job
(controlli, test API, 3 parti di end-to-end, esito) e ognuno paga almeno un minuto intero, con installazione e avvio
ripetuti in ogni macchina. La CI gira anche sul push di `main` dopo ogni merge, su file già provati nella PR, e gira
per intero anche sulle PR di soli documenti. Matteo sceglie di alleggerire la CI e, alla domanda se togliere la
divisione in 3 dei test end-to-end, sceglie un solo job di test, accettando un'attesa più lunga.

## What Changes

- **Tre job invece di sei**: "Tipi, lint, spec e build" gira sempre; "Test API ed end-to-end" gira dopo, in una sola
  macchina (niente più `--shard`), con Chromium in cache; "Esito CI" resta il controllo unico da guardare.
- **PR di soli documenti** (file `*.md`, `docs/`, `openspec/`): solo i controlli statici (che includono
  `spec:validate` e Prettier), niente test e niente anteprima su Cloudflare. "Esito CI" resta presente e verde, quindi
  nessun controllo manca.
- **Push su `main`**: solo i controlli statici. Lo squash merge di un branch aggiornato a `main` produce gli stessi
  file già provati nella PR.
- **Run annullate**: un push nuovo sulla stessa PR annulla la run vecchia della CI (l'anteprima lo faceva già).
- **README allineato**: parte solo se la PR tocca i file che controlla.
- Cache npm e Playwright restano come oggi.

Fuori dalla modifica: il workflow Pubblica in produzione (ci lavora la change `migrazioni-database`), Registro e
Importa vecchio sito.

Impatto: tocca `.github/workflows/ci.yml`, `anteprima.yml`, `readme.yml` (zona sensibile). Nessuna dipendenza nuova,
nessun test tolto o saltato quando il codice cambia. L'attesa della CI su una PR di codice sale da circa 2 a circa
6 minuti.

## Capabilities

### Modified Capabilities

- `flusso-contributi`: la CI passa da "veloce e in parallelo" a "leggera sui minuti"; l'anteprima salta le PR di soli
  documenti.
