# Tasks

## 1. Comando

- [x] 1.1 `scripts/versione/regole.ts` (parti pure) e `scripts/versione/main.ts`, comando `npm run versione`
- [x] 1.2 Test in `tests/unit/changelog.test.ts` e `tests/unit/versione.test.ts` con il formato nuovo

## 2. Storia

- [x] 2.1 `CHANGELOG.md` con le 53 pubblicazioni dal 9 dicembre 2026
- [x] 2.2 Versioni nel `README.md`, le ultime 5 in vista

## 3. Workflow

- [x] 3.1 `produzione.yml`: versione dal changelog, controllo iniziale, release con il testo del changelog
- [x] 3.2 `copia-database.yml`: accetta anche i tag `vX.Y.Z`

## 4. Documenti

- [x] 4.1 `README.md`, `AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md`, `LEGGIMI.md`, `docs/contributi-e-segreti.md`

## 5. Verifica

- [x] 5.1 `npm run check` verde e prova del comando nei casi degli scenari
- [ ] 5.2 Via libera della persona su numeri e testi, prima del merge
- [ ] 5.3 Alla prima pubblicazione, controllare piè di pagina, release e SBOM (poi archiviare la change)
