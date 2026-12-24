# Provenienza della skill Workers Best Practices

- **Progetto originale**: [cloudflare/skills](https://github.com/cloudflare/skills) di Cloudflare, cartella
  `skills/workers-best-practices/`
- **Licenza**: Apache 2.0, testo completo in [LICENSE](LICENSE). Il progetto non ha un file NOTICE.
- **Versione copiata**: quella scritta in [`../versioni.json`](../versioni.json). Il progetto non ha tag, quindi la
  versione è la data dell'ultimo commit che tocca la cartella, con accanto il commit esatto. La aggiorna il workflow
  mensile "Aggiorna le skill" ([docs/skill-agenti.md](../../../docs/skill-agenti.md)).
  Prima copia: 2026.12.14, commit `26a7b484ceb2a820a38febe110d190e8cefc7913`.
- **Change OpenSpec**: `skill-cloudflare`.

## Cosa abbiamo preso

`SKILL.md`, le guide in `references/` e `LICENSE`. Sono solo testi, letti per intero prima della copia.

## Modifiche fatte da noi

In `SKILL.md`, subito dopo l'intestazione e tra le marcature `<!-- regole del progetto: inizio -->` e
`<!-- regole del progetto: fine -->` (servono all'aggiornamento automatico), abbiamo aggiunto la sezione "Regole di
questo progetto". Il resto è identico all'originale.

## Cosa abbiamo lasciato fuori, e perché

- `references/skill-feedback.md`: spiega come aprire una issue pubblica nella repo di Cloudflare.
- Le altre skill del progetto, il collegamento al server MCP e i file del plugin.

## Come aggiornarla

Lo fa il workflow mensile, che apre una PR da rileggere. A mano: `node scripts/aggiorna-skill/main.ts workers-best-practices`.
