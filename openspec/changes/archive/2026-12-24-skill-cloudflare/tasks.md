# Tasks

## 1. Lettura e copia

- [x] 1.1 Leggere per intero le due skill; fermarsi e riferire se c'è qualcosa di sospetto
- [x] 1.2 Copiare i file in `.claude/skills/`, con `LICENSE`, `PROVENIENZA.md` e voci in `versioni.json`
- [x] 1.3 Sezione "Regole di questo progetto" nei due `SKILL.md`

## 2. Aggiornamento mensile

- [x] 2.1 `scripts/aggiorna-skill/`: funzione comune per le skill senza tag ed elenco chiuso dei file
- [x] 2.2 Test in `tests/unit/`
- [x] 2.3 Voci in `.github/workflows/aggiorna-skill.yml`

## 3. Regole e documenti

- [x] 3.1 `AGENTS.md`, `CLAUDE.md`, `PREREQUISITI.md`, `CONTRIBUTING.md` e template della PR
- [x] 3.2 `docs/skill-agenti.md` e `README.md`

## 4. Verifica

- [x] 4.1 Provare lo script di aggiornamento in una copia della repo, partendo da un commit più vecchio
- [x] 4.2 `npm run check` verde
- [x] 4.3 Archiviare la change nella stessa PR
