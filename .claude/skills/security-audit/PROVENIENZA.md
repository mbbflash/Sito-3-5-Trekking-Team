# Provenienza della skill Security Audit

- **Progetto originale**: [security-audit-skill](https://github.com/cloudflare/security-audit-skill) di Cloudflare,
  cartella `skills/security-audit/`
- **Licenza**: MIT, testo completo in [LICENSE](LICENSE).
- **Versione copiata**: quella scritta in [`../versioni.json`](../versioni.json). Il progetto non ha tag, quindi la
  versione è la data del commit, con accanto il commit esatto. La aggiorna il workflow mensile "Aggiorna le skill"
  ([docs/skill-agenti.md](../../../docs/skill-agenti.md)).
  Prima copia: 2026.12.17, commit `ff8913ca900023b4b50b7d0db54fb9c321d7d29f`.
- **Change OpenSpec**: `skill-audit-sicurezza`.

## Cosa abbiamo preso

Le guide `*.md`, i diciotto script `*.cjs` che dividono i file, preparano i pacchetti e controllano i risultati, gli schemi
`report-schema.json` e `diff-review/review-schema.json`, e `LICENSE`. Guide e script sono stati letti per intero prima
della copia. Usano solo Node, senza pacchetti da installare.

- `deps/scan-deps.cjs` è l'unico che contatta internet (OSV e registri dei pacchetti), solo con `--yes`.
- `delegate/run-agents.cjs` avvia altri agenti da riga di comando, solo con `--yes`.

## Modifiche fatte da noi

In `SKILL.md`, subito dopo l'intestazione e tra le marcature `<!-- regole del progetto: inizio -->` e
`<!-- regole del progetto: fine -->` (servono all'aggiornamento automatico), abbiamo aggiunto la sezione "Regole di
questo progetto". Dice quando si usa la skill, che i risultati stanno fuori dalla repo pubblica e cosa richiede
l'approvazione della persona. Tutto il resto è identico all'originale.

## Cosa abbiamo lasciato fuori, e perché

- `*.test.cjs`: servono agli autori per sviluppare la skill.
- `examples/` e gli esempi di pipeline: la revisione non gira nella nostra CI. Alcune guide li citano ancora.
- `delegate/omp-*`: servono solo a chi usa Oh My Pi.
- Fuori dalla cartella della skill, `bench/` e `containers/`.

## Come aggiornarla

Lo fa il workflow mensile, che apre una PR da rileggere. Il merge lo decide sempre chi cura la repo, perché gli
assistenti eseguono questi script. A mano: `node scripts/aggiorna-skill/main.ts security-audit`.
