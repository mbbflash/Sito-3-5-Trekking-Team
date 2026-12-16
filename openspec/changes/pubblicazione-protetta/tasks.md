## 1. Workflow

- [x] 1.1 Ambiente `produzione` su pubblicazione, copia del database e importazione del vecchio sito
- [x] 1.2 Token delle anteprime `CLOUDFLARE_API_TOKEN_ANTEPRIMA` con riserva sul token attuale
- [x] 1.3 Pubblicazione e importazione solo da `main`
- [x] 1.4 Controlli saltati solo con "Esito CI" e "Test API" verdi e file identici
- [x] 1.5 Release in un job separato con permesso di scrittura, action fissate al commit

## 2. Codice e test

- [x] 2.1 Test `anteprima-separata` sul `wrangler.jsonc`
- [x] 2.2 Tolto `npm run deploy`

## 3. Documentazione

- [x] 3.1 README, AGENTS, LEGGIMI, architettura e guida ai segreti

## 4. Dopo il merge

- [ ] 4.1 Matteo configura l'ambiente `produzione` e il token delle anteprime (docs/contributi-e-segreti.md)
- [ ] 4.2 Verificare un'anteprima e una pubblicazione, poi archiviare la change
