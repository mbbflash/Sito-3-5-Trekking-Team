# Provenienza della skill Humanizer

- **Progetto originale**: [Humanizer](https://github.com/blader/humanizer) di Siqi Chen
- **Licenza**: MIT, testo completo in [LICENSE](LICENSE). Copyright 2025 Siqi Chen.
- **Versione copiata**: quella scritta in [`../versioni.json`](../versioni.json) (tag `v<versione>` del progetto
  originale), aggiornata dal workflow mensile "Aggiorna le skill" ([docs/skill-agenti.md](../../../docs/skill-agenti.md)).
  Prima copia: 5.0.0, commit `a7d8ee075f06e624024beac0d4485b179a5e16ab` (13 dicembre 2026).
- **Change OpenSpec**: `skill-humanizer`.

## Cosa abbiamo preso

`SKILL.md` e `LICENSE`. È tutta la skill, un solo file di testo senza comandi da eseguire.

## Modifiche fatte da noi

In `SKILL.md`, subito dopo l'intestazione e tra le marcature `<!-- regole del progetto: inizio -->` e
`<!-- regole del progetto: fine -->` (servono all'aggiornamento automatico), abbiamo aggiunto la sezione "Regole di
questo progetto". Serve perché l'originale è pensato solo per l'inglese; contiene le parole spia italiane, le nostre
regole di stile e il divieto di aggiungere fatti. Il resto del file è identico all'originale.

## Cosa abbiamo lasciato fuori, e perché

- `scripts/validate-package.py` e `tests/`: servono agli autori per controllare il loro pacchetto.
- `skills/humanizer/SKILL.md`: copia identica del file principale.
- I file per i marketplace degli assistenti (`.claude-plugin/`, `.codex-plugin/`, `.cursor-plugin/`, `agents/`,
  `package.json`) e le immagini.

## Come aggiornarla

Lo fa il workflow mensile, che apre una PR da rileggere; procedura e regole per il merge in
[docs/skill-agenti.md](../../../docs/skill-agenti.md). A mano: `node scripts/aggiorna-skill/main.ts humanizer`. Se
l'originale cambia la numerazione degli schemi (§1, §2...), vanno corretti i rimandi nella nostra sezione.
