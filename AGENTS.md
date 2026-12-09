# Istruzioni per agenti e sviluppatori

Questo file vale per chiunque modifichi la repo, persone o agenti AI (Claude Code, Codex, Cursor e simili).
`CLAUDE.md` rimanda qui.

## Regola obbligatoria: ogni nuova feature passa da OpenSpec

Il progetto usa [OpenSpec](https://github.com/Fission-AI/OpenSpec) (spec-driven development).
**Nessuna nuova feature, modifica di comportamento, cambio di API o di schema del database
può essere implementata senza una change OpenSpec approvata.**

Flusso obbligatorio:

1. **Proposta**. Crea la change con `/openspec-propose "descrizione"` (skill in `.claude/skills/`
   e `.agents/skills/`) oppure con `npx openspec new change <nome>`. Si ottiene
   `openspec/changes/<nome>/` con `proposal.md`, `design.md`, `tasks.md` e le delta spec in `specs/`.
2. **Revisione**. La proposta va fatta leggere e approvare da un membro del direttivo
   prima di scrivere codice. Un agente si ferma dopo la proposta e aspetta il via libera.
3. **Validazione**. `npm run spec:validate` deve passare (gira anche in CI su ogni PR).
4. **Implementazione**. Con `/openspec-apply-change`, seguendo `tasks.md` e spuntando i task.
5. **Archiviazione**. A lavoro finito e verificato, `/openspec-archive-change` (oppure
   `npx openspec archive <nome>`) porta le delta spec in `openspec/specs/` e sposta la change
   in `openspec/changes/archive/`.

Sono esenti solo: correzioni di refusi, aggiornamenti di dipendenze senza cambi di comportamento,
bugfix che riportano il codice a quanto già scritto in `openspec/specs/`. In caso di dubbio, si apre una change.

Le spec in `openspec/specs/` descrivono il comportamento **attuale** del sito e sono la fonte di verità.
Si scrivono in italiano; titoli strutturali (`## Requirements`, `### Requirement:`, `#### Scenario:`)
e parole chiave `SHALL`/`MUST` restano in inglese.

## Regole del progetto

- TypeScript strict per tutto il codice nuovo (`src/worker/`, `tests/`). Il codice storico (`src/index.js`, `src/pagina.html`) resta JavaScript finché non viene sostituito dalle fasi della change `migrazione-stack`.
- Ogni rotta portata in Hono deve avere test in `tests/api/` scritti dagli scenari delle spec e verdi prima e dopo il porting.
- Restare nel piano gratuito di Cloudflare (Workers, D1, R2). Se una feature lo supera, va detto nella proposta.
- Niente framework o dipendenze nuove senza una change OpenSpec che lo motivi.
- Ogni modifica a `src/pagina.html` va riportata in `anteprima/index.html` (copia con dati finti).
- Ogni deploy che modifica `src/pagina.html` o `public/sw.js` deve cambiare `VERSIONE` in `public/sw.js`, altrimenti chi ha l'app installata non riceve l'avviso di aggiornamento.
- Modifiche allo schema: aggiornare `schema.sql` **e** scrivere nella change l'`ALTER TABLE` per il database già in produzione.
- Grafica: seguire `DESIGN.md` (bordeaux #730B2D, Barlow, niente emoji come icone).
- Sicurezza: query sempre con `prepare().bind()`, input sempre limitati con `testo()`, output sempre escapato con `esc()`.
- Mai committare segreti: `SETUP_CODE` e simili vanno con `wrangler secret put`; i valori locali in `.dev.vars` (ignorato da git).
- Aggiornare `README.md` e `docs/` quando cambia un comportamento documentato.

## Comandi utili

```bash
npm install              # dipendenze (per aggiungerne una: npx npm@11 install <pacchetto>, npm 10 ha un bug)
npm run db:local         # database D1 locale con schema e seed
npm run dev              # sito in locale su http://localhost:5173 (Vite + Worker)
npm run check            # tipi, lint, test API e spec: deve passare prima di ogni PR
npm run test:e2e         # test end-to-end con Playwright
npm run spec:list        # change aperte
npm run spec:validate    # valida spec e change (strict)
npx openspec show <nome> # mostra una change o una spec
npm run deploy           # pubblica su Cloudflare
```
