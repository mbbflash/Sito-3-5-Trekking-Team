# Tasks

## 1. Configurazione e workflow

- [x] 1.1 `wrangler.jsonc`: blocco `previews` in `env.anteprima` con D1, R2 e binding `PARTITE`
- [x] 1.2 `anteprima.yml`: `wrangler preview --name pr-<numero>` al posto di `versions upload`, indirizzo dal resoconto JSON con il testo come riserva

## 2. Documentazione

- [x] 2.1 `docs/contributi-e-segreti.md`, `README.md`, `docs/punti-aperti.md`

## 3. Verifica

- [x] 3.1 `npm run check` in locale e build di anteprima con il blocco `previews` nel file generato
- [ ] 3.2 Anteprima di questa PR: commento con il link e sito che si apre
- [ ] 3.3 Dopo il merge: push su `main` con `wrangler deploy` verde
