## 1. Foto solo dal sito

- [x] 1.1 `urlFoto` e normalizzazione dei blocchi accettano solo foto caricate sul sito, con test API
- [x] 1.2 CSP del sito con `img-src 'self' data: blob:`, con test sull'intestazione

## 2. Informativa e quiz

- [x] 2.1 Informativa del quiz separata (`src/quiz/informativa.ts`) e rimando nell'informativa del sito
- [x] 2.2 Piè di pagina con codice fiscale e informativa del quiz nelle schermate dei giocatori
- [x] 2.3 Pulizia giornaliera dei risultati del quiz più vecchi di 2 anni nel database, con test

## 3. Documentazione e verifica

- [x] 3.1 README e `docs/` se descrivono le regole toccate
- [x] 3.2 `npm run check` e `npm run test:e2e`
- [ ] 3.3 Prima della pubblicazione: query del `design.md` sulla console D1 (Matteo) e foto esterne ricaricate; poi archiviazione
