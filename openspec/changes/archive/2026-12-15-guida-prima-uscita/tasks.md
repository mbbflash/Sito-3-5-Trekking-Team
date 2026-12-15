## 1. Modello

- [x] 1.1 `src/shared/guida.ts`: versioni, slug, impostazioni di partenza, `leggiGuida`, `versioneDellaGuida`
- [x] 1.2 Contenuti di partenza delle cinque versioni in `pagine-predefinite.ts`, aggiunte a `PAGINE_BASE`
- [x] 1.3 Test unitari della scelta della versione (stagioni, periodo a cavallo del capodanno, modo fisso)

## 2. Worker

- [x] 2.1 `GET /api/pagine/prima-uscita` con la versione scelta; versioni di stagione 404 in pubblico
- [x] 2.2 `GET` e `PUT /api/admin/guida` (solo direttivo), voce nel registro
- [x] 2.3 `meta-pagine` e mappa del sito
- [x] 2.4 Test API dagli scenari della spec

## 3. Interfaccia

- [x] 3.1 Pagina pubblica `/prima-uscita`
- [x] 3.2 Riquadro "Guida per la prima uscita" in "Pagine del sito", versioni fuori dall'elenco generale
- [x] 3.3 Link nella fascia "Cammina con noi" (non nella home di partenza: con la guida spenta resterebbe un link rotto)
- [x] 3.4 Server finto dell'anteprima
- [x] 3.5 Test e2e

## 4. Verifica

- [x] 4.0 Interruttore sì/no "Mostra la guida nel sito" (regola di Matteo: ogni funzione non essenziale si spegne)

- [x] 4.1 Revisione Impeccable (critique + audit) a 390 e 1440 px, tema chiaro e scuro
- [x] 4.2 README e `npm run check`, PR e merge
