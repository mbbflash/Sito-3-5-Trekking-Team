# Proposal

## Why

La skill Humanizer, aggiunta il 21 dicembre 2026 come consigliata, non serve più. Tenerla vorrebbe dire continuare a
rileggere le sue versioni nuove ogni mese e far seguire agli assistenti AI istruzioni che non vogliamo più.

## What Changes

- Tolta la cartella `.claude/skills/humanizer/`, comprese le nostre regole per l'italiano che erano scritte lì dentro.
- `AGENTS.md`: tolta la sezione "Testi naturali (Humanizer)". `CLAUDE.md`, `CONTRIBUTING.md`, `README.md` e
  `docs/skill-agenti.md` non la citano più.
- Controllo mensile delle skill: Humanizer esce da `scripts/aggiorna-skill/`, `.claude/skills/versioni.json` e dai due
  elenchi del workflow `.github/workflows/aggiorna-skill.yml` (unica modifica al workflow, una voce in meno).

Resta fuori: i testi del sito, le altre skill e le change archiviate, che sono lo storico.

Dati personali e sicurezza: nessun dato dei soci coinvolto, nessuna dipendenza, nessun permesso cambiato.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `flusso-contributi`: tolto il requisito sui testi naturali con Humanizer; il controllo mensile non la guarda più.

## Impact

`.claude/skills/humanizer/` (tolta), `.claude/skills/versioni.json`, `scripts/aggiorna-skill/`,
`tests/unit/aggiorna-skill-controlli.test.ts`, `.github/workflows/aggiorna-skill.yml`, `AGENTS.md`, `CLAUDE.md`,
`CONTRIBUTING.md`, `README.md`, `docs/skill-agenti.md`. Nessun cambiamento al codice del sito, al peso delle pagine o ai
costi (piano gratuito di Cloudflare non toccato).
