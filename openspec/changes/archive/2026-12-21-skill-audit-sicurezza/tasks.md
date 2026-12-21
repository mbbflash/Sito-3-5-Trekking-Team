# Tasks

## 1. Lettura e copia

- [x] 1.1 Leggere per intero le guide e gli script che si copiano; fermarsi e riferire se c'è qualcosa di sospetto
- [x] 1.2 Copiare i file dell'elenco chiuso in `.claude/skills/security-audit/`, con `LICENSE` e `PROVENIENZA.md`
- [x] 1.3 Sezione "Regole di questo progetto" in `SKILL.md`, tra le marcature
- [x] 1.4 Voci in `.gitignore`

## 2. Aggiornamento mensile

- [x] 2.1 `scripts/aggiorna-skill/`: versione per data del commit, elenco chiuso dei file, merge a chi cura la repo
- [x] 2.2 `tests/unit/aggiorna-skill.test.ts`
- [x] 2.3 Voce in `.github/workflows/aggiorna-skill.yml` e in `.claude/skills/versioni.json`

## 3. Regole e documenti

- [x] 3.1 `AGENTS.md`, `CLAUDE.md` e template della PR
- [x] 3.2 `docs/skill-agenti.md` e `README.md`

## 4. Verifica

- [x] 4.1 Provare la revisione di una modifica su questa stessa PR, con i file fuori dalla repo
- [x] 4.2 Provare lo script di aggiornamento in una copia della repo
- [x] 4.3 `npm run check` verde
- [x] 4.4 Archiviare la change nella stessa PR
