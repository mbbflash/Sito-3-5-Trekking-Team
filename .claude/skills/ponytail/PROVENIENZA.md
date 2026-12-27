# Provenienza della skill Ponytail

- **Progetto originale**: [Ponytail](https://github.com/DietrichGebert/ponytail) di Dietrich Gebert, cartella `skills/`
- **Licenza**: MIT, testo completo in [LICENSE](LICENSE). Copyright 2026 DietrichGebert. Vale per le quattro cartelle.
- **Versione copiata**: quella scritta in [`../versioni.json`](../versioni.json) (tag `v<versione>` del progetto
  originale), aggiornata dal workflow mensile "Aggiorna le skill" ([docs/skill-agenti.md](../../../docs/skill-agenti.md)).
  Prima copia: 5.4.0, commit `4b36f09c2754e7663f93afe1ee8b79b684e59356` (12 dicembre 2026).
- **Change OpenSpec**: `skill-ponytail`.

## Cosa abbiamo preso

Il `SKILL.md` di `ponytail` (qui), [`ponytail-review`](../ponytail-review/SKILL.md),
[`ponytail-audit`](../ponytail-audit/SKILL.md) e [`ponytail-debt`](../ponytail-debt/SKILL.md), più `LICENSE`. Sono solo
testi, letti per intero prima della copia. Le quattro skill hanno una versione sola e si aggiornano insieme.

## Modifiche fatte da noi

In ogni `SKILL.md`, subito dopo l'intestazione e tra le marcature `<!-- regole del progetto: inizio -->` e
`<!-- regole del progetto: fine -->` (servono all'aggiornamento automatico), abbiamo aggiunto la sezione "Regole di
questo progetto". Il resto è identico all'originale.

## Cosa abbiamo lasciato fuori, e perché

- `hooks/`, `scripts/` e i file dei plugin: programmi che partono da soli a ogni sessione e a ogni messaggio, scrivono
  file nella cartella personale di chi lavora e possono mandare dati a un indirizzo web se lo si configura.
- `ponytail-task-to-pr`: apre PR, pubblica commenti e avvia fino a dieci revisioni di altri agenti; il nostro percorso
  per le PR è in `AGENTS.md`.
- `ponytail-gain` e `ponytail-help`: mostrano i risultati pubblicati dall'autore e le istruzioni del plugin.

## Come aggiornarla

Lo fa il workflow mensile, che apre una PR da rileggere; procedura e regole per il merge in
[docs/skill-agenti.md](../../../docs/skill-agenti.md). A mano: `node scripts/aggiorna-skill/main.ts ponytail`.
