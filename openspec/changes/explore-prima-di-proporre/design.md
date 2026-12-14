# Design

## Decisioni

- **Si usa la skill esistente**. `openspec-explore` è già installata in `.claude/skills/` e `.agents/skills/`
  insieme alle altre skill OpenSpec: non serve aggiungere niente. Chi non usa Claude Code legge
  `.agents/skills/openspec-explore/SKILL.md`.
- **Explore non scrive file**. È una fase di ragionamento: leggere codice e spec, fare domande, confrontare strade
  diverse. La change si crea solo dopo, con `/openspec-propose`, quando l'idea è chiara. Se la richiesta è già
  chiarissima l'explore può essere breve, ma non si salta.
- **Nessun controllo in CI**: explore non lascia tracce verificabili. La regola sta nelle guide e nelle regole per
  gli assistenti AI, come la revisione di design.

## Piano gratuito Cloudflare

Nessun impatto: cambiano solo documenti.
