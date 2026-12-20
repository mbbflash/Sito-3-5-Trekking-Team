# Tasks

## 1. Script

- [x] 1.1 `scripts/aggiorna-skill/testo.ts`: versioni e quarantena, indice delle guide, innesto delle regole, controlli sui file
- [x] 1.2 `scripts/aggiorna-skill/main.ts`: aggiornamento di Modern Web Guidance, Impeccable e OpenSpec, testo della PR con note di rilascio, file cambiati e "Pro e contro"
- [x] 1.3 `tests/unit/aggiorna-skill.test.ts`
- [x] 1.4 `.claude/skills/versioni.json` e marcature in `.claude/skills/impeccable/SKILL.md`; `INDICE.md` rigenerato con lo script
- [x] 1.5 Prova in locale dei tre aggiornamenti in una copia della repo

## 2. Workflow

- [x] 2.1 `.github/workflows/aggiorna-skill.yml` il primo venerdì del mese la sera e a mano, con il secret `GH_SKILL_TOKEN`

## 3. Documentazione

- [x] 3.1 `docs/skill-agenti.md` con la tabella delle tre skill, il token e la revisione della PR
- [x] 3.2 `AGENTS.md` (sezione e regola di revisione con "Pro e contro"), `README.md`, `docs/contributi-e-segreti.md`, le due `PROVENIENZA.md`

## 4. Verifica

- [x] 4.1 `npm run check` verde
- [x] 4.2 Archiviare la change nella stessa PR
