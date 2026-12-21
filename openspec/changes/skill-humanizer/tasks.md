# Tasks

## 1. Skill

- [ ] 1.1 Copiare `SKILL.md` e `LICENSE` dal tag `v5.0.0` in `.claude/skills/humanizer/`, controllando che non ci siano altri file
- [ ] 1.2 Scrivere la sezione "Regole di questo progetto" in testa a `SKILL.md`
- [ ] 1.3 Scrivere `PROVENIENZA.md` (fonte, commit, licenza, cosa è escluso, come si aggiorna)
- [ ] 1.4 Provare la skill su un testo di esempio inventato in italiano e correggere le regole se serve

## 2. Controllo mensile

- [ ] 2.1 `versioni.json`, `scripts/aggiorna-skill/main.ts` e test unitari
- [ ] 2.2 `.github/workflows/aggiorna-skill.yml`: voce `humanizer` nell'elenco delle skill

## 3. Regole e documentazione

- [ ] 3.1 `AGENTS.md`: sezione "Testi naturali (Humanizer)" e tabella delle skill in `docs/skill-agenti.md`
- [ ] 3.2 `CLAUDE.md`, `CONTRIBUTING.md` e `README.md` (cartelle, licenze, documenti)

## 4. Verifica

- [ ] 4.1 Riallineare il branch a `main`, `npm run check` verde
- [ ] 4.2 Archiviare la change nella stessa PR
