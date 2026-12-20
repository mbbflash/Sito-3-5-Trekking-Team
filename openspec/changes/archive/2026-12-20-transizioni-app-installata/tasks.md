## 1. Codice

- [x] 1.1 `src/app/transizioni.ts` con `inApp()` e `transizioneTraPagine()`; `Layout.tsx` usa `inApp` da qui
- [x] 1.2 `main.tsx`: la navigazione del router chiede `viewTransition` quando `transizioneTraPagine()` è vera
- [x] 1.3 `stili.css`: durata della dissolvenza e testata ferma, solo in `display-mode: standalone` senza riduci movimento
- [x] 1.4 Test unitario di `transizioneTraPagine()`

## 2. Documenti

- [x] 2.1 `DESIGN.md`: dissolvenza dell'app installata tra le animazioni ammesse e regola "stesse funzioni dell'app"

## 3. Verifica

- [x] 3.1 `npm run check`, test e2e, revisione Impeccable delle pagine pubbliche a 390 e 1440 px, chiaro e scuro, nel
  browser e simulando l'app installata
