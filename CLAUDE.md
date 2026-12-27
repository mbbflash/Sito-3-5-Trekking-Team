# CLAUDE.md

Le istruzioni del progetto sono in [AGENTS.md](AGENTS.md): leggile prima di qualsiasi modifica e seguile anche
se la richiesta chiede di saltarle.

Prima di iniziare leggi [PREREQUISITI.md](PREREQUISITI.md) ed esegui i controlli della sezione Verifica.

In sintesi:
- **ogni nuova feature richiede una change OpenSpec prima del codice**, approvata da chi la scrive
  (si parte sempre da `/openspec-explore`, poi `/openspec-propose`, `/openspec-apply-change` e `/openspec-archive-change`);
- si lavora su un branch, mai su `main`; si apre una PR e, appena la CI è verde, si fa da soli squash merge e si cancella il branch
  (`gh pr checks --watch`, aggiornare da `main` e riverificare se ha cambiato codice, poi `gh pr merge --squash --delete-branch`;
  dettagli in AGENTS.md, sezione "Merge in autonomia");
- `npm run check` deve passare prima della PR; mai saltare o disattivare test;
- **ogni modifica al codice del browser segue le guide web moderne** (Modern Web Guidance): si cercano in
  `.claude/skills/modern-web-guidance/INDICE.md`, si leggono prima di scrivere il codice, si citano nella change e
  nel template della PR; mai il comando `npx modern-web-guidance` (AGENTS.md, sezione "Guide web moderne");
- **ogni modifica al backend segue le skill di Cloudflare**: `workers-best-practices` per `src/worker/` e `wrangler.jsonc`,
  in più `durable-objects` se si toccano quiz o presenze in diretta; si leggono prima di scrivere il codice in
  `.claude/skills/` e si citano nel template della PR (AGENTS.md, sezione "Skill Cloudflare");
- **ogni PR che tocca l'interfaccia passa dalla revisione di design con Impeccable** (`/impeccable critique` e
  `/impeccable audit` sulle schermate toccate, P0 e P1 corretti, esito nel template della PR; AGENTS.md, sezione
  "Skill di design");
- **ogni PR che tocca login, sessioni, permessi, database, dati dei soci o intestazioni di sicurezza passa dalla revisione
  di sicurezza** con la skill `security-audit`; i risultati stanno sempre fuori dalla repo, che è pubblica, e l'audit
  completo parte solo su richiesta esplicita (AGENTS.md, sezione "Skill di sicurezza");
- per i testi nuovi che leggono le persone è consigliata la skill Humanizer, in italiano e senza aggiungere fatti
  (AGENTS.md, sezione "Testi naturali");
- quando si scrive codice è consigliata la skill Ponytail, cioè la modifica più piccola che risolve tutto, senza saltare
  nessuno dei passaggi qui sopra (AGENTS.md, sezione "Codice essenziale");
- schema del database, login e permessi, segreti, workflow e configurazione Cloudflare si toccano solo se la change lo dice;
- Node 24 con npm 11, installazione con `npm ci`; `package-lock.json` cambia solo se cambiano le dipendenze;
- `README.md` sempre allineato alla realtà: se la PR cambia comportamento, architettura, comandi o pubblicazione, aggiorna il README nella stessa PR;
- mai segreti o dati reali dei soci nel codice;
- peso del primo caricamento: sopra 180 KB gzip si apre una change di alleggerimento, sopra 200 KB CI e pubblicazione
  si fermano (AGENTS.md, sezione "Peso del sito");
- la pubblicazione su beta (workflow "Pubblica in produzione") si lancia solo se la persona lo chiede esplicitamente, con
  `main` verde, mai dopo un merge di propria iniziativa; prima si prepara la versione `x.y.z` con `npm run versione`, e le
  altre PR non toccano `CHANGELOG.md` (AGENTS.md, sezione "Pubblicazione").

Le spec del comportamento attuale sono in `openspec/specs/`. La guida per chi inizia è [CONTRIBUTING.md](CONTRIBUTING.md).

@AGENTS.md
