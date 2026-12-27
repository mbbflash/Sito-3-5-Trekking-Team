# Proposal

## Why

Gli assistenti AI tendono a scrivere più codice del necessario: opzioni che nessuno ha chiesto, funzioni doppie di altre
che esistono già, dipendenze per poche righe. Ogni riga in più va letta, provata e corretta da chi viene dopo.
[Ponytail](https://github.com/DietrichGebert/ponytail) (licenza MIT) insegna all'assistente a cercare la modifica più
piccola che risolve tutto il problema, senza tagliare sicurezza, accessibilità e gestione degli errori.

## What Changes

- Quattro skill di progetto copiate dalla versione 5.4.0, solo testo: `ponytail` (come scrivere), `ponytail-review` (rilettura
  di una modifica), `ponytail-audit` (qualità di tutta la repo, solo su richiesta) e `ponytail-debt` (elenco delle scorciatoie segnate nel codice). In testa a ognuna la nostra sezione
  "Regole di questo progetto"; `LICENSE` e `PROVENIENZA.md` in `.claude/skills/ponytail/`.
- `AGENTS.md`: nuova sezione breve "Codice essenziale (Ponytail)". La skill è **consigliata** quando si scrive codice, non
  blocca nessuna PR e non toglie nessuno dei passaggi obbligatori.
- Controllo mensile delle skill: Ponytail si aggiunge alle altre in `scripts/aggiorna-skill/`,
  `.claude/skills/versioni.json` e nei due elenchi del workflow `.github/workflows/aggiorna-skill.yml` (unica modifica al
  workflow, una voce in più).
- `docs/skill-agenti.md`, `README.md`, `CLAUDE.md` e `CONTRIBUTING.md` citano la nuova skill.

Resta fuori: il plugin con i suoi programmi, le altre tre skill del progetto, la riscrittura di codice esistente, una
sezione in più nel template della PR.

Dati personali e sicurezza: nessun dato dei soci coinvolto, nessuna dipendenza, nessun programma nuovo da eseguire.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `flusso-contributi`: nuovi requisiti sul codice essenziale con Ponytail e sul suo aggiornamento mensile.

## Impact

`.claude/skills/ponytail*/` (nuove, circa 20 KB di testo), `.claude/skills/versioni.json`, `scripts/aggiorna-skill/`,
`tests/unit/aggiorna-skill-controlli.test.ts`, `.github/workflows/aggiorna-skill.yml`, `AGENTS.md`, `CLAUDE.md`,
`CONTRIBUTING.md`, `README.md`, `docs/skill-agenti.md`. Nessun cambiamento al codice del sito, al peso delle pagine o ai
costi (piano gratuito di Cloudflare non toccato).
