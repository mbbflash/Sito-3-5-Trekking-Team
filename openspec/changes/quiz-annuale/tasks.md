## 1. Worker

- [x] 1.1 Dominio `quiz.beta.trequintitrekking.it` in `wrangler.jsonc` e secret `QUIZ_PASSWORD` in `segreti.d.ts`
- [x] 1.2 Rotte del quiz (`src/worker/rotte/quiz.ts`): accesso, uscita, pagina, file protetti, 404 sul dominio del quiz
- [x] 1.3 Protezione beta spenta sul dominio del quiz
- [x] 1.4 Test API dagli scenari di `quiz-serata` e della protezione beta

## 2. Pagine

- [x] 2.1 `quiz.html`, `quiz-accesso.html` e `src/quiz/quiz.css` nel build (`vite.config.ts`), schermata `src/quiz/accesso.ts`
- [x] 2.2 Gioco in `public/quiz-file/quiz.js` con grafica del sito, Firebase e qrcodejs in `public/quiz-file/vendor/`
- [x] 2.3 Ora del server Firebase per tempi e punti; QR con la password nel frammento
- [x] 2.4 Regole Firebase e Apps Script in `docs/quiz/`

## 3. Documentazione e verifica

- [x] 3.1 README e `docs/quiz/LEGGIMI.md` (passi dalla dashboard per Matteo)
- [x] 3.2 `npm run check` e `npm run test:e2e`
- [ ] 3.3 Dopo la pubblicazione: prova su `quiz.beta.trequintitrekking.it` con più telefoni (Matteo), poi archiviazione
