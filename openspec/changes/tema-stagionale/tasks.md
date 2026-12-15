## 1. Calendario e API

- [x] 1.1 `src/shared/stagioni.ts`: ricorrenze, priorità, Pasqua e Carnevale calcolati, `stagioneDelGiorno`, validazione
- [x] 1.2 Interruttore `stagioni` in `src/shared/funzioni.ts`
- [x] 1.3 `stagione` in `/api/impostazioni`; `GET`/`PUT /api/admin/impostazioni/stagioni`
- [x] 1.4 Server finto dell'anteprima

## 2. Decorazioni

- [x] 2.1 `Stagione.tsx` nella testata, caricamento a parte, stop a 30 s, `?stagione=` per l'anteprima
- [x] 2.2 Natale, Capodanno, inverno
- [x] 2.3 Carnevale, Pasqua, primavera, estate, San Lorenzo, autunno, Giornata della montagna, festone

## 3. Aspetto e direttivo

- [x] 3.1 `src/app/aspetto.ts` e voci nel menu utente (decorazioni, animazioni, testo grande)
- [x] 3.2 Card "Decorazioni di stagione" nella scheda Pagine del sito

## 4. Verifica

- [x] 4.1 Test unitari del calendario e test API
- [x] 4.2 Test e2e: decorazione e scelte del menu
- [x] 4.3 `npm run check`, `npm run bundle:check`, README
- [x] 4.4 Revisione Impeccable (critique e audit) a 390 e 1440 px, chiaro e scuro
