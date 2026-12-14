# Proposal

## Why

Chi lavora sul sito con un assistente AI chiede spesso ritocchi grafici ("rendila più ordinata", "sistema il
telefono"). Senza una guida l'assistente tende a soluzioni generiche e prova a rifare lo stile. Matteo ha scelto di
adottare una sola skill di design, [Impeccable](https://github.com/pbakaus/impeccable) (licenza Apache 2.0), preferita a
taste-skill e ui-ux-pro-max, per avere comandi chiari di revisione (`critique`, `audit`) e rifinitura (`polish`,
`layout`, `typeset`, `adapt`...) che lavorano sopra il nostro `DESIGN.md` invece di sostituirlo.

## What Changes

- Nuova skill di progetto in `.claude/skills/impeccable/`: solo `SKILL.md` e `reference/` del progetto originale
  (versione 4.13.8), con `LICENSE` (Apache 2.0) e `PROVENIENZA.md` (origine, commit, cosa è stato escluso e perché).
- In testa a `SKILL.md` una sezione "Regole di questo progetto": `DESIGN.md` prevale, solo rifinitura e mai redesign,
  niente `PRODUCT.md` o riscrittura di `DESIGN.md` senza richiesta esplicita, le regole di `AGENTS.md` restano valide.
- **Esclusi** gli script (`scripts/`, che scaricano ed eseguono un binario esterno), gli hook di `.claude/settings.json`
  e i sottoagenti: in una repo pubblica niente codice esterno che parte da solo.
- `AGENTS.md`: nuova sezione "Skill di design (Impeccable)" che dice quando usarla e con quali limiti; `README.md` e
  `DESIGN.md` la citano.

Resta fuori: qualsiasi modifica alla grafica o al comportamento del sito; l'audit del sito con Impeccable (lo si farà
quando saranno finite le feature in lavorazione, con una change propria per i miglioramenti); nessuna dipendenza nuova
in `package.json`, nessun workflow toccato, nessun costo.

## Capabilities

### Modified Capabilities

- `flusso-contributi`: aggiunto il requisito sulla skill di design per gli assistenti AI.

Impatto: `.claude/skills/impeccable/`, `AGENTS.md`, `README.md`, `DESIGN.md`. Nessun cambiamento al codice del sito.
