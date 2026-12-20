# Provenienza della skill Impeccable

- **Progetto originale**: [Impeccable](https://github.com/pbakaus/impeccable) di Paul Bakaus, sito <https://impeccable.style>
- **Licenza**: Apache License 2.0, testo completo in [LICENSE](LICENSE). Copyright 2025 Paul Bakaus.
- **Versione copiata**: quella scritta in [`../versioni.json`](../versioni.json) (tag `skill-v<versione>` del progetto
  originale), aggiornata dal workflow mensile "Aggiorna le skill" (change `skill-aggiornate`,
  [docs/skill-agenti.md](../../../docs/skill-agenti.md)). Prima copia: skill 4.13.8, commit
  `8bffc9d223d0f884d443320bd5276353df083354` (13 dicembre 2026), cartella `.claude/skills/impeccable/` del progetto
  originale (la versione che `npx impeccable install` genera per Claude Code).
- **Change OpenSpec**: `skill-design-impeccable`.

## Cosa abbiamo preso

Solo le istruzioni in testo: `SKILL.md` e la cartella `reference/`, senza modifiche ai file di `reference/`.

## Cosa abbiamo lasciato fuori, e perché

- `scripts/`: il programma `impeccable` scarica ed esegue un binario dalle release GitHub del progetto, e il resto sono
  script per la modalità live nel browser. In una repo pubblica non vogliamo codice eseguibile esterno che parte da solo.
- `.claude/settings.json` del progetto originale: aggiunge hook che lanciano quel programma a ogni modifica e a fine sessione.
- `.claude/agents/`: sottoagenti facoltativi, la skill funziona anche senza (ha le versioni ridotte in `reference/degraded/`).

Senza `scripts/` la skill usa la sua strada prevista "Launcher unavailable": legge direttamente `DESIGN.md` e il codice.
Per questo i comandi `live`, `generate`, `pin`, `hooks`, `doctor` e lo screenshot `shot` non sono disponibili.

## Modifiche fatte da noi

In `SKILL.md` abbiamo aggiunto subito dopo l'intestazione, tra le marcature `<!-- regole del progetto: inizio -->` e
`<!-- regole del progetto: fine -->` (servono all'aggiornamento automatico), la sezione "Regole di questo progetto", che fa prevalere
`DESIGN.md` e `AGENTS.md` della repo sulle indicazioni generiche della skill. Il resto del file è quello originale.

## Terze parti incluse nell'originale

`reference/ios.md` e `reference/android.md` derivano da
[platform-design-skills](https://github.com/ehmo/platform-design-skills) di ehmo, licenza MIT (come indicato nel
`NOTICE.md` del progetto originale).

## Come aggiornarla

Lo fa il workflow mensile "Aggiorna le skill", che apre una PR da rileggere: copia `SKILL.md` e `reference/` dal
tag nuovo, rimette la sezione tra le marcature e lascia fuori `scripts/`. Procedura, controlli e regole per il merge in
[docs/skill-agenti.md](../../../docs/skill-agenti.md). A mano: `node scripts/aggiorna-skill/main.ts impeccable`.
Repo pubblica: niente script nuovi senza una change.
