# Tasks

## 1. Script

- [x] 1.1 `scripts/sbom/regole.ts` (parti pure) e `scripts/sbom/main.ts`, comando `npm run sbom`
- [x] 1.2 Test in `tests/unit/sbom.test.ts`

## 2. Workflow

- [x] 2.1 `produzione.yml`: generazione e caricamento dopo la release, senza bloccare
- [x] 2.2 `ci.yml`: prova del comando sulle PR che toccano codice

## 3. Documenti

- [x] 3.1 `README.md`, `LEGGIMI.md`, `docs/contributi-e-segreti.md`

## 4. Verifica

- [x] 4.1 Confronto con lo SBOM fatto a mano il 25 dicembre 2026 e controllo con lo schema CycloneDX
- [x] 4.2 `npm run check` verde
- [ ] 4.3 Alla prima pubblicazione, controllare che il file sia allegato alla release (poi archiviare la change)
