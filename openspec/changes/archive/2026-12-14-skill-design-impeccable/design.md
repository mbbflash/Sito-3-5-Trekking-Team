# Design

## Dove sta

`.claude/skills/impeccable/`, accanto alle skill OpenSpec. Claude Code la carica da solo; gli altri assistenti (Codex,
Cursor...) la usano leggendo `SKILL.md` quando AGENTS.md lo indica. Non la duplichiamo in `.agents/skills/` per non
avere due copie da tenere allineate.

## Cosa copiamo

La cartella `.claude/skills/impeccable/` che `npx impeccable install` genera per Claude Code, presa dal commit
`8bffc9d` del 13 dicembre 2026. Di questa teniamo solo il testo: `SKILL.md` e `reference/` (45 file markdown, circa
500 KB). I file di `reference/` restano identici all'originale così un aggiornamento si confronta con un diff.

Lasciamo fuori:
- `scripts/impeccable`: lanciatore che cerca o scarica dalle release GitHub un binario `impeccable` e lo esegue; serve
  per il rilevatore automatico, gli screenshot e la telemetria della scelta di direzione. Codice eseguibile esterno, non
  verificabile riga per riga, che in una repo pubblica e con contributori non tecnici non vogliamo.
- `scripts/live-browser*.js` e `modern-screenshot.umd.js`: modalità live che si inietta nel sito in locale.
- hook in `.claude/settings.json` (lanciano il binario a ogni Edit/Write e a fine turno) e sottoagenti in
  `.claude/agents/`.

La skill prevede già il caso senza lanciatore ("Launcher unavailable"): legge `DESIGN.md` e il codice e continua.

## Precedenza di DESIGN.md

La sezione "Regole di questo progetto" è la prima cosa dopo l'intestazione di `SKILL.md` e dichiara di prevalere sul
resto. Impeccable stesso dice "The brief wins" e "Refinement preserves": le nostre regole lo rendono esplicito
(sempre rifinitura, mai nuovo mondo visivo, `init`/`document`/`extract` solo su richiesta).

## Licenza

Apache 2.0 è compatibile con la licenza MIT della repo per file distribuiti insieme: teniamo il testo della licenza
nella cartella della skill, indichiamo il copyright e dichiariamo in `PROVENIENZA.md` la modifica fatta a `SKILL.md`
(art. 4 della licenza). I due file derivati da un progetto MIT (`ios.md`, `android.md`) sono citati con la loro fonte.
