# Tasks

## 1. Workflow

- [x] 1.1 `ci.yml`: un solo job "Esito CI"; lockfile, lint e spec sempre; tipi, build, bundle, test API ed end-to-end solo se la PR tocca codice
- [x] 1.2 `ci.yml`: sul push di `main` nessun controllo, solo l'esito
- [x] 1.3 `registro.yml`: una volta al giorno di notte e a richiesta, non più a ogni push

## 2. Documentazione

- [x] 2.1 AGENTS.md, CLAUDE.md, PREREQUISITI.md, CONTRIBUTING.md: aggiornamento da `main` solo se cambia codice, push dopo i controlli in locale
- [x] 2.2 `README.md`, `docs/architettura.md`, `docs/contributi-e-segreti.md`

## 3. Verifica

- [x] 3.1 `npm run check` e test end-to-end in locale
- [ ] 3.2 CI della PR verde in un solo job, minuti riportati nella PR
- [ ] 3.3 Dopo il merge: push su `main` con il solo esito, nessun Registro partito
