# Proposal

## Why

Il 13 dicembre 2026 i minuti gratuiti di GitHub Actions del mese sono finiti e Matteo ha reso pubblica la repo. Sulle
repo pubbliche Actions è gratuito e senza limite di minuti, e le macchine standard hanno 4 processori invece di 2.
Le scelte della change `ci-risparmio-minuti` (un solo job di test, in fila dopo i controlli) non servono più: ora
conta la velocità, sia della CI sia della pubblicazione, che oggi rifà da capo tutti i controlli già fatti nella PR.

## What Changes

- **CI in parallelo**: dopo un controllo rapido dei file cambiati partono insieme i controlli statici (lockfile,
  lint, spec, tipi, build, peso del bundle), i test API e i test end-to-end divisi in 3 parti. "Esito CI" resta il
  controllo unico da guardare.
- **Restano gli accorgimenti che tolgono solo sprechi**: run vecchia annullata a ogni push nuovo sulla PR; per le PR
  di soli documenti (`*.md`, `docs/`, `openspec/`) solo lockfile, lint e spec; sul push di `main` nessun controllo
  ripetuto; cache di npm e di Chromium.
- **Pubblicazione più rapida**: se il commit di `main` arriva da una PR con "Esito CI" verde sul suo ultimo commit,
  il workflow Pubblica in produzione non rilancia `npm run check`; altrimenti lo esegue come oggi.
- **Registro di nuovo a ogni merge** (come prima di `ci-risparmio-minuti`).
- **Merge in autonomia**: prima del merge si aggiorna il branch da `main` solo se `main` ha cambiato codice; se ha
  cambiato solo documenti non serve. Evita giri di CI e attese inutili quando ci sono più PR aperte.
- **Test instabile**: il test `copia-fogli` "senza secret" non fallisce più quando una copia in background di un test
  precedente scrive il suo esito in ritardo.

Tempi attesi, dalle run del 13 dicembre: CI di una PR di codice da circa 2:00 a circa 1:10; pubblicazione da circa
2:30 a circa 45 secondi.

## Capabilities

### Modified Capabilities

- `flusso-contributi`: CI in parallelo al posto della CI leggera sui minuti; aggiornamento da `main` solo se cambia
  codice.
- `piattaforma-sicurezza`: la pubblicazione salta i controlli già verdi nella PR del commit pubblicato.

Impatto: `.github/workflows/ci.yml`, `produzione.yml` (zona sensibile, previsti da questa change), test
`tests/api/copia-fogli.test.ts`, AGENTS.md, CLAUDE.md, PREREQUISITI.md, CONTRIBUTING.md, README.md, `docs/`.
Nessuna dipendenza nuova, nessun test tolto.
