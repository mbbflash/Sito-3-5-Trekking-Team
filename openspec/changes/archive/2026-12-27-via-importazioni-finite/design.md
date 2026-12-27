## Context

I permessi del direttivo si decidono una volta sola in `src/worker/index.ts`, prima di ogni rotta `/api/admin/*`; il
controllo dell'origine vale per tutte le `/api/*`.

## Decisions

- Si tolgono solo i controlli che si trovano dopo quelli in cima, mai quelli in cima. I test sui permessi restano uguali.
- In Hono `/percorso/*` comprende anche `/percorso`: un middleware basta per ricevute e organizzatori del quiz.
- `modo di pagamento` entra nell'INSERT della richiesta: la colonna c'è ovunque dalla migrazione 0014.
- `import/privato/` resta in `.gitignore`, per chi ha ancora la cartella sul suo computer.

Skill Cloudflare: `workers-best-practices`. Guide web moderne: nessuna pertinente, si toglie soltanto.
