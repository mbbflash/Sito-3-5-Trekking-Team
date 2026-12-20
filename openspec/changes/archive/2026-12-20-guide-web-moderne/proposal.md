# Proposal

## Why

Gli assistenti AI scrivono HTML, CSS e JavaScript con quello che hanno imparato durante l'addestramento, che spesso è
vecchio di qualche anno: finestre fatte a mano invece di `<dialog>`, blocco dello scorrimento con `overflow: hidden`,
moduli senza i suggerimenti giusti per il riempimento automatico. Le guide
[Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance), curate dai team di Chrome, Edge, Firefox e
MDN, dicono come si fanno oggi queste cose e con quali alternative per i browser più vecchi. Matteo vuole che chiunque
lavori sulla repo le usi, allo stesso livello di OpenSpec e Impeccable.

## What Changes

- Nuova skill di progetto in `.claude/skills/modern-web-guidance/`: le 217 guide in testo (`guides/`, identiche
  all'originale), un indice per cercarle (`INDICE.md`), una `SKILL.md` adattata per leggerle in locale, `LICENSE`
  (Apache 2.0) e `PROVENIENZA.md` (origine, versione, licenza CC BY 4.0 delle guide, cosa è stato escluso e perché).
- **Escluso** il comando `npx modern-web-guidance` (search, retrieve, legacy-scan): a ogni uso scarica ed esegue codice
  da npm e di default manda dati d'uso a Google. Nella repo pubblica niente codice esterno che parte da solo e niente
  telemetria verso terzi.
- `AGENTS.md`: nuova sezione "Guide web moderne (Modern Web Guidance): obbligatorie per il codice del browser", allo
  stesso livello di OpenSpec e Impeccable: chi cambia il codice che gira nel browser cerca e legge le guide pertinenti
  prima di scrivere il codice, le cita nel design della change e lo dichiara nella PR. Regola sul supporto dei browser.
- `.github/pull_request_template.md`: nuova sezione "Guide web moderne" da compilare.
- `CLAUDE.md`, `CONTRIBUTING.md`, `README.md`: citano il nuovo passo obbligatorio e la skill.

Resta fuori: qualsiasi modifica al codice del sito. Le proposte di ammodernamento che emergono dalle guide si
presentano a Matteo e si fanno ognuna con una change propria. Nessun controllo automatico in CI (come per Impeccable),
nessuna dipendenza nuova in `package.json`, nessun workflow toccato, nessun costo.

Dati personali e sicurezza: nessun dato dei soci coinvolto. Sicurezza migliorata rispetto all'installazione standard
della skill, perché non si esegue codice scaricato e non parte telemetria.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `flusso-contributi`: aggiunti i requisiti sulle guide web moderne per il codice del browser (consultazione
  obbligatoria, skill senza codice eseguibile né telemetria).

## Impact

`.claude/skills/modern-web-guidance/` (nuova, circa 2,7 MB di testo, non finisce nel sito pubblicato), `AGENTS.md`,
`CLAUDE.md`, `CONTRIBUTING.md`, `README.md`, `.github/pull_request_template.md`. Nessun cambiamento al codice del sito
né al peso delle pagine.
