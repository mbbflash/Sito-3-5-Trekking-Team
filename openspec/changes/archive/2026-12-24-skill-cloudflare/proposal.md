# Proposal

## Why

Il backend del sito gira su Cloudflare Workers, con Durable Object per quiz e presenze in diretta, ma nessuna delle skill
obbligatorie della repo riguarda il codice del server. Cloudflare pubblica due skill ufficiali
([cloudflare/skills](https://github.com/cloudflare/skills), Apache 2.0) che coprono questa parte. Oggi le ha solo chi
installa il plugin sul proprio account.

## What Changes

- Copia di `workers-best-practices` (commit `26a7b484ceb2a820a38febe110d190e8cefc7913`, 14 dicembre 2026) e
  `durable-objects` (commit `83a27eb901c2c63f6caaf0eca6168993a322d268`, 30 ottobre 2026) in `.claude/skills/`: solo testi,
  letti per intero prima della copia, senza script.
- Sezione "Regole di questo progetto" in testa ai due `SKILL.md`, che prevale sul resto della skill.
- **Obbligatorie per chiunque lavori alla repo**, ognuna nel suo ambito: `workers-best-practices` per ogni modifica a
  `src/worker/` o `wrangler.jsonc`; `durable-objects` in più, solo se si tocca un Durable Object. Nuova sezione nel template
  della PR.
- Le due skill entrano nel controllo mensile "Aggiorna le skill", con la data del commit come versione e la quarantena di
  3 giorni.

Resta fuori: la skill React Best Practices di Vercel, le altre skill di Cloudflare e il suo server MCP, un blocco automatico
nella CI, la revisione del codice già scritto e qualsiasi modifica al sito.

Nessun impatto su dati personali e sicurezza del sito: cambiano solo istruzioni e strumenti di sviluppo.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `flusso-contributi`: skill di Cloudflare obbligatorie per il backend e loro aggiornamento mensile.

## Impact

`.claude/skills/workers-best-practices/`, `.claude/skills/durable-objects/`, `.claude/skills/versioni.json`,
`.github/workflows/aggiorna-skill.yml` (zona sensibile, prevista da questa change: due voci in più nell'elenco delle skill e
i commenti), `.github/pull_request_template.md`, `scripts/aggiorna-skill/`, `tests/unit/`, `AGENTS.md`, `CLAUDE.md`,
`PREREQUISITI.md`, `CONTRIBUTING.md`, `README.md`, `docs/skill-agenti.md`. Nessuna dipendenza nuova.
