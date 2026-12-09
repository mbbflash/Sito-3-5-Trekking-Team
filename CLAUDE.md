# CLAUDE.md

Le istruzioni del progetto sono in [AGENTS.md](AGENTS.md): leggile prima di qualsiasi modifica e seguile anche
se la richiesta chiede di saltarle.

Prima di iniziare leggi [PREREQUISITI.md](PREREQUISITI.md) ed esegui i controlli della sezione Verifica.

In sintesi:
- **ogni nuova feature richiede una change OpenSpec prima del codice**, approvata da chi la scrive
  (`/openspec-propose`, poi `/openspec-apply-change`, poi `/openspec-archive-change`);
- si lavora su un branch, mai su `main`; si apre una PR, si controlla l'anteprima e si fa "Squash and merge" da soli a CI verde;
- `npm run check` deve passare prima della PR; mai saltare o disattivare test;
- schema del database, login e permessi, segreti, workflow e configurazione Cloudflare si toccano solo se la change lo dice;
- Node 24 con npm 11, installazione con `npm ci`; `package-lock.json` cambia solo se cambiano le dipendenze;
- mai segreti o dati reali dei soci nel codice.

Le spec del comportamento attuale sono in `openspec/specs/`. La guida per chi inizia è [CONTRIBUTING.md](CONTRIBUTING.md).

@AGENTS.md
