## 1. Foto solo dal sito

- [ ] 1.1 `urlFoto` e normalizzazione dei blocchi accettano solo foto caricate sul sito, con test API
- [ ] 1.2 CSP del sito con `img-src 'self' data: blob:`, con test sull'intestazione

## 2. Informativa e quiz

- [ ] 2.1 Sezione "Quiz della serata" e cookie del quiz nell'informativa (`src/app/dati.ts`)
- [ ] 2.2 Piè di pagina con codice fiscale e pannello Privacy nelle schermate dei giocatori
- [ ] 2.3 Pulizia giornaliera dei risultati del quiz più vecchi di 12 mesi, con test

## 3. Documentazione e verifica

- [ ] 3.1 README e `docs/` se descrivono le regole toccate
- [ ] 3.2 `npm run check` e `npm run test:e2e`
- [ ] 3.3 Prima della pubblicazione: query del `design.md` sulla console D1 (Matteo) e foto esterne ricaricate; poi archiviazione
