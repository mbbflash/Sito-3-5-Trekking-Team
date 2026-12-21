# Proposal

## Why

I testi scritti con un assistente AI si riconoscono subito (trattini lunghi, "non solo... ma anche", elenchi di tre
aggettivi, frasi a effetto in chiusura) e a chi legge sembrano freddi o poco sinceri. Il sito parla a soci e curiosi,
quindi i testi nuovi devono sembrare scritti da una persona del gruppo.
[Humanizer](https://github.com/blader/humanizer) è una skill (licenza MIT) che insegna all'assistente a riconoscere
queste abitudini e a riscrivere senza cambiare il significato. È pensata solo per l'inglese, quindi va adattata.

## What Changes

- Nuova skill di progetto in `.claude/skills/humanizer/`: `SKILL.md` originale con in testa una nostra sezione "Regole
  di questo progetto" (italiano, regole di stile del progetto, precedenze), `LICENSE` e `PROVENIENZA.md`.
- `AGENTS.md`: nuova sezione breve "Testi naturali (Humanizer)". La skill è **consigliata** per i testi nuovi o
  riscritti che leggono le persone (pagine, messaggi, email, "Cosa cambia" delle PR, documenti) e si usa su richiesta per
  il resto. Non blocca nessuna PR.
- Controllo mensile delle skill: Humanizer si aggiunge a OpenSpec, Impeccable e Modern Web Guidance in
  `scripts/aggiorna-skill/`, `.claude/skills/versioni.json` e nell'elenco del workflow
  `.github/workflows/aggiorna-skill.yml` (unica modifica al workflow, una voce in più).
- `docs/skill-agenti.md`, `README.md`, `CLAUDE.md` e `CONTRIBUTING.md` citano la nuova skill.

Resta fuori: la riscrittura dei testi già presenti nel sito, un controllo automatico in CI, una sezione in più nel
template della PR, una funzione del sito che riscrive testi.

Dati personali e sicurezza: nessun dato dei soci coinvolto. La skill è un solo file di testo; non si copia lo script
Python dell'originale (serve solo ai suoi autori) e non si aggiungono dipendenze.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `flusso-contributi`: nuovo requisito sui testi naturali con Humanizer; il controllo mensile delle skill comprende
  anche Humanizer.

## Impact

`.claude/skills/humanizer/` (nuova, circa 25 KB di testo), `.claude/skills/versioni.json`, `scripts/aggiorna-skill/`,
`tests/unit/aggiorna-skill.test.ts`, `.github/workflows/aggiorna-skill.yml`, `AGENTS.md`, `CLAUDE.md`,
`CONTRIBUTING.md`, `README.md`, `docs/skill-agenti.md`. Nessun cambiamento al codice del sito, al peso delle pagine o ai
costi (piano gratuito di Cloudflare non toccato).
