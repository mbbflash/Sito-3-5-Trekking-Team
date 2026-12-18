## 1. Dati

- [x] 1.1 `src/shared/anno.ts`: mesi dell'anno (eventi fatti per mese) e paragone Everest, con test unitari
- [x] 1.2 Rotta `GET /api/mie/anno-gruppo` in `src/worker/gioco.ts` con test in `tests/api/` dagli scenari
- [x] 1.3 La stessa rotta nel server finto `src/app/anteprima/server.ts`

## 2. Disegno delle schermate

- [x] 2.1 `src/app/componenti/storia-anno.ts`: elenco delle schermate (con `privata`) e disegno di ogni fotogramma su
      canvas 1080 × 1920, colori e caratteri di `copertine.ts`
- [x] 2.2 Testi accessibili di ogni schermata

## 3. Storia e video

- [x] 3.1 `StoriaAnno.tsx` caricato a parte: schermo intero, barre, tocco, tastiera, pausa, Esc, movimento ridotto
- [x] 3.2 Pulsante "Guarda il tuo anno" in `TuoAnno.tsx` al posto di "Crea l'immagine da condividere"
- [x] 3.3 Registrazione video con `MediaRecorder` (MP4, poi WebM), avanzamento, scarica e condividi; riserva immagine
- [x] 3.4 Test e2e: apertura della storia, avanti/indietro, chiusura, schermata finale

## 4. Chiusura

- [x] 4.1 `npm run check`, `npm run test:e2e`, `npm run bundle:check` (primo caricamento invariato)
- [x] 4.2 Revisione Impeccable (critique + audit) a 390 e 1440 px, chiaro e scuro
- [x] 4.3 README e docs se descrivono la scheda dell'anno
