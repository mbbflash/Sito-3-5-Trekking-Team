# Tasks

## 1. Regole e documentazione

- [x] 1.1 Riscrivere `AGENTS.md`: flusso via PR senza approvazioni, proposta auto-approvata, guardrail per gli assistenti AI; aggiornare `CLAUDE.md`
- [x] 1.2 Scrivere `CONTRIBUTING.md` in italiano semplice con prompt pronti da copiare
- [x] 1.3 Scrivere `docs/contributi-e-segreti.md` con impostazioni GitHub consigliate, configurazione anteprime e politica dei segreti
- [x] 1.4 Aggiornare `README.md` (sezione "Come si lavora", link a CONTRIBUTING e registro)

## 2. GitHub

- [x] 2.1 Aggiornare `.github/pull_request_template.md` con checklist guidata e sezione "Cosa cambia" usata dal registro
- [x] 2.2 Aggiungere `.github/ISSUE_TEMPLATE/` (idea, problema, config)
- [x] 2.3 Workflow `registro.yml` che rigenera `REGISTRO.md` sul branch `registro`
- [x] 2.4 Verificare dopo il primo merge che il branch `registro` venga creato con le voci delle PR — (chiuso il 10 dicembre 2026: il branch `registro` si aggiorna a ogni merge)

## 3. Anteprime Cloudflare

- [x] 3.1 Ambiente `anteprima` in `wrangler.jsonc` con D1 e R2 separati
- [x] 3.2 Workflow `anteprima.yml` (deploy su `main`, alias `pr-<numero>` sulle PR, commento con il link, salto con avviso se non configurato)
- [x] 3.3 Id del database di anteprima in `wrangler.jsonc`; il workflow applica schema e seed su `main` (seed solo a database vuoto)
- [x] 3.4 L'amministratore crea R2, token (Workers + D1 Edit) e secret; verificare che una PR riceva il commento con un link funzionante — (chiuso il 10 dicembre 2026: le PR ricevono il commento con l'anteprima)

## 4. Ambiente

- [x] 4.1 Aggiungere `.devcontainer/devcontainer.json`
- [x] 4.2 Aprire la repo in Codespaces e verificare che `npm run dev` parta senza altri passaggi — (chiuso il 10 dicembre 2026: non verificato, chiuso su decisione di Matteo)

## 5. Versioni e prerequisiti

- [x] 5.1 Fissare Node 24 e npm 11 in `.nvmrc`, `engines`, `.npmrc` (`engine-strict`), CI, anteprima e devcontainer, e rigenerare il lockfile con npm 11
- [x] 5.2 Controllo "Lockfile coerente" in `ci.yml`
- [x] 5.3 Scrivere `PREREQUISITI.md` e collegarlo da AGENTS.md, CLAUDE.md, CONTRIBUTING.md e README.md

- [x] 5.4 Procedura "Merge in autonomia" con comandi `gh` in AGENTS.md, CLAUDE.md, CONTRIBUTING.md e PREREQUISITI.md
- [x] 5.5 README riallineato allo stato attuale, regola in AGENTS/CLAUDE/CONTRIBUTING/PREREQUISITI e template, workflow `readme.yml` con avviso

## 6. Verifica

- [x] 6.1 `npm run check` verde
