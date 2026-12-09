# Proposal

## Why

Al sito lavoreranno più persone, alcune poco tecniche che scrivono il codice chiedendolo a un assistente AI. Le regole devono stare nella repo e non nella testa di qualcuno: chiunque deve poter proporre una modifica, vederla funzionare e pubblicarla in autonomia, senza passaggi di approvazione che rallentano, ma con controlli automatici che fermano gli errori e con uno storico leggibile di cosa è cambiato.

Oggi la regola in AGENTS.md chiede che ogni proposta OpenSpec sia approvata da un membro del direttivo prima del codice: con più contributor diventa un collo di bottiglia, e Matteo ha deciso (9 dicembre 2026) che non ci devono essere livelli di approvazione per nessuno.

## What Changes

- **Flusso unico via pull request**: ogni modifica a `main` passa da una PR (per avere lo storico), con merge di tipo squash fatto dall'autore stesso appena la CI è verde. Nessuna review o approvazione obbligatoria, nessun CODEOWNERS.
- **Proposte OpenSpec auto-approvate**: la change resta obbligatoria prima del codice, ma la approva chi la scrive. Si toglie da AGENTS.md, README.md e template la richiesta di approvazione del direttivo.
- **Anteprima per ogni PR** su Cloudflare: un Worker separato `tre-quinti-trekking-anteprima`, con database D1 e bucket R2 propri e solo dati finti, riceve una versione per ogni PR con un indirizzo dedicato `pr-<numero>-...workers.dev`, scritto in automatico come commento nella PR.
- **Registro dei cambiamenti** (`REGISTRO.md` sul branch `registro`), rigenerato da una GitHub Action a ogni merge su `main`: per ogni cambiamento il concetto principale (dalla sezione "Cosa cambia" della PR), autore, data e righe aggiunte e tolte.
- **Guardrail per gli assistenti AI** più rigidi in AGENTS.md e CLAUDE.md: spec prima del codice, zone sensibili (schema, login e permessi, segreti, workflow, configurazione Cloudflare) toccabili solo se la change lo dice in modo esplicito, `npm run check` prima di ogni PR, niente segreti nel codice.
- **CONTRIBUTING.md** in italiano semplice con il percorso "chiedi all'AI, apri la PR, guarda l'anteprima, fai il merge" e prompt pronti da copiare.
- **Devcontainer** per aprire la repo in GitHub Codespaces già pronta (Node, dipendenze, database locale).
- **Template di issue e PR** con checklist guidate.
- **Versioni fissate** (Node 24 con npm 11) con controllo in CI del lockfile e **PREREQUISITI.md** che dice a persone e assistenti AI come allinearsi prima di lavorare. Nasce da un lockfile riscritto per errore da npm 10.
- **Politica dei segreti**: solo nei secret di Cloudflare e GitHub, token con permessi minimi, documentata in `docs/contributi-e-segreti.md`.

Resta fuori da questo cambiamento:
- deploy automatico in produzione al merge (resta manuale con `npm run deploy`);
- attivazione della protezione di `main`: sulle repo private del piano gratuito GitHub non la offre e Matteo ha scelto di restare privati senza GitHub Pro, quindi la regola resta scritta; la configurazione consigliata è documentata per il futuro;
- qualsiasi modifica al codice del sito (`src/`), che è in corso nella change `migrazione-stack`.

Impatto su dati personali e sicurezza: l'anteprima usa un database separato con soli dati finti; è vietato copiarci dati dei soci (GDPR). Il token Cloudflare usato dalle anteprime è disponibile solo alle PR aperte da branch della repo, non da fork. Un token Cloudflare non si può limitare a un solo Worker: chi ha accesso in scrittura alla repo potrebbe in teoria usarlo anche sul Worker di produzione, per questo l'accesso in scrittura va dato solo a persone fidate.

## Capabilities

### New Capabilities
- `flusso-contributi`: come si propone, verifica, pubblica e registra una modifica alla repo; anteprime per PR; regole per gli assistenti AI; gestione dei segreti.

### Modified Capabilities

Nessuna.

## Impact

- `AGENTS.md`, `CLAUDE.md`, `README.md`, nuovo `CONTRIBUTING.md`, nuovo `docs/contributi-e-segreti.md`.
- `.github/pull_request_template.md`, nuovi `.github/ISSUE_TEMPLATE/*`, nuovi workflow `.github/workflows/anteprima.yml` e `.github/workflows/registro.yml`.
- `wrangler.jsonc`: nuovo ambiente `anteprima`.
- Nuovo `.devcontainer/devcontainer.json`.
- Nessuna nuova dipendenza npm, nessuna modifica al database di produzione. Il secondo Worker, il secondo database D1 e il secondo bucket R2 restano nel piano gratuito di Cloudflare. Le Action usano i minuti gratuiti di GitHub (2000 al mese per le repo private).
