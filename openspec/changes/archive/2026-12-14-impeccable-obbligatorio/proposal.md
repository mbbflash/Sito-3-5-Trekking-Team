# Proposal

## Why

Con la change `skill-design-impeccable` la skill Impeccable è entrata nella repo, ma AGENTS.md la indicava solo "per
le richieste sull'aspetto del sito": nessun passo la richiedeva, e CONTRIBUTING.md, CLAUDE.md e il modello della PR
non la nominavano. Il primo audit ha trovato problemi veri (una tabella illeggibile da telefono, una fascia bianca nel
tema scuro) che una revisione al momento della PR avrebbe fermato. Matteo vuole che chiunque contribuisca la usi,
come OpenSpec.

## What Changes

- **Passo obbligatorio per ogni PR che tocca l'interfaccia** (file in `src/app/`, `src/quiz/`, `index.html`,
  `quiz.html`, stili o immagini del sito): prima della PR l'assistente fa `critique` e `audit` di Impeccable sulle
  schermate toccate, da telefono e da computer, in tema chiaro e scuro; corregge nella stessa PR i problemi P0 e P1
  o, se escono dalla modifica, li scrive nella PR come da fare.
- **Esenzioni**: correzioni di refusi nei testi e PR senza file dell'interfaccia.
- **Modello della PR**: nuova sezione "Revisione di design (Impeccable)" con l'esito in poche righe.
- **AGENTS.md** (percorso, regole "Sempre", sezione della skill), **CLAUDE.md**, **CONTRIBUTING.md** (parole, percorso
  in 6 passi, prompt pronti) e **README.md** riportano il passo.
- Gli assistenti diversi da Claude Code seguono gli stessi file della skill (`SKILL.md`, `reference/critique.md`,
  `reference/audit.md`).

Resta fuori: un controllo automatico in CI (la skill non ha più il suo rilevatore, tolto di proposito, e i workflow
sono zona sensibile); nessun cambio al codice del sito.

## Capabilities

### Modified Capabilities

- `flusso-contributi`: la revisione con Impeccable diventa obbligatoria per le PR che toccano l'interfaccia.

Impatto: `AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md`, `README.md`, `.github/pull_request_template.md`.
