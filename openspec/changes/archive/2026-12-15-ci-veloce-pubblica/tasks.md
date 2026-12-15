# Tasks

## 1. Workflow

- [x] 1.1 `ci.yml`: job "cambiamenti", poi controlli statici, test API ed end-to-end in 3 parti in parallelo, "Esito CI" finale
- [x] 1.2 `ci.yml`: PR di soli documenti con lockfile, lint e spec; push di `main` senza controlli; run vecchie annullate
- [x] 1.3 `produzione.yml`: salta `npm run check` se la PR del commit ha "Esito CI" verde
- [x] 1.4 `registro.yml`: resta a ogni push su `main`

## 2. Test

- [x] 2.1 `tests/api/copia-fogli.test.ts`: test "senza secret" indipendente dalle copie in background dei test precedenti

## 3. Documentazione

- [x] 3.1 AGENTS.md, CLAUDE.md, PREREQUISITI.md, CONTRIBUTING.md: aggiornamento da `main` solo se cambia codice
- [x] 3.2 `README.md`, `docs/architettura.md`, `docs/contributi-e-segreti.md`

## 4. Verifica

- [x] 4.1 `npm run check`, build e test end-to-end in locale (anche con `--shard`)
- [x] 4.2 CI della PR verde, tempi riportati nella PR (fatto: PR unita e pubblicazioni del 14-15 dic 2026)
- [x] 4.3 Prossima pubblicazione: controlli saltati con la PR verde, tempo riportato (fatto: PR unita e pubblicazioni del 14-15 dic 2026)
