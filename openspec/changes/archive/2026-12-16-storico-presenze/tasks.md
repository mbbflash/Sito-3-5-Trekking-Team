## 1. Server

- [x] 1.1 `src/worker/storico-presenze.ts`: lettura delle schede, abbinamento eventi e soci, anteprima, con test unitari su dati inventati
- [x] 1.2 Rotte del direttivo anteprima e importa, con test API (abbinati, da scegliere, scelta "salta", evento nuovo, import ripetuto senza doppioni, solo direttivo)
- [x] 1.3 Voce nel registro del direttivo con i soli numeri
- [x] 1.4 Km e dislivello del foglio negli eventi abbinati che non li hanno (l'archivio del vecchio sito ne è senza), con test

## 2. Pannello

- [x] 2.1 Riquadro "Importa lo storico delle presenze" nella scheda Foglio soci: link, anteprima per escursione, nomi da scegliere, Importa
- [x] 2.2 Server finto dell'anteprima con dati inventati

## 3. Verifica

- [x] 3.1 `npm run check` e `npm run test:e2e` verdi
- [x] 3.2 Revisione di design con Impeccable della scheda Foglio soci a 390 e 1440 px, chiaro e scuro
- [x] 3.3 README e docs allineati
- [x] 3.4 Dopo la pubblicazione: il direttivo fa l'anteprima con il foglio vero, sceglie i nomi da abbinare e importa
