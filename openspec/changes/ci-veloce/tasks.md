# Tasks

## 1. Workflow

- [x] 1.1 Dividere i controlli in "Tipi, lint, spec e build" e "Test API" in `ci.yml`
- [x] 1.2 Test end-to-end in matrice su 3 parti con `--shard`, `fail-fast: false`
- [x] 1.3 Chromium headless in cache con chiave sulla versione di Playwright
- [x] 1.4 Job finale "Esito CI"

## 2. Test indipendenti dall'ordine

- [x] 2.1 Il test PWA "area soci offline" crea la sua uscita futura invece di contare su quelle create da altri test

## 3. Documentazione

- [x] 3.1 `docs/architettura.md` e `docs/contributi-e-segreti.md` (controllo obbligatorio "Esito CI")

## 4. Verifica

- [x] 4.1 `npm run check` e `npm run spec:validate`
- [x] 4.2 Tempi misurati sulla CI della PR e riportati nella PR
