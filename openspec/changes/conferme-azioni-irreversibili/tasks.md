## 1. Componente

- [x] 1.1 `src/app/componenti/Conferma.tsx`: `ConfermaProvider`, `useConferma()`, livelli normale e forte, focus su Annulla
- [x] 1.2 `Modale`: Esc solo per la finestra in cima
- [x] 1.3 Fornitore in `main.tsx` e nel quiz, stili della finestra anche nel quiz se mancano

## 2. Sostituzione dei confirm()

- [x] 2.1 Area soci e direttivo (`src/app/pagine/area/*`, `src/app/aics/Aics.tsx`), livello forte dove previsto
- [x] 2.2 Quiz (`src/quiz/admin/Admin.tsx`)
- [x] 2.3 Nessun `confirm(` rimasto in `src/app` e `src/quiz` (regola di lint no-restricted-globals)

## 3. Conferme nuove

- [x] 3.1 Modifica di un'uscita pubblicata con data, ora o ritrovo cambiati e iscritti: numero di persone e spunta
- [x] 3.2 Primo invio dell'email di primo accesso (socio appena creato ed elenco soci)
- [x] 3.3 "Rimetti" dei doppioni scartati

## 4. Test e documentazione

- [x] 4.1 Helper e2e per la finestra di conferma, test adattati e scenari della spec
- [x] 4.2 Revisione di design con Impeccable (390 e 1440 px, chiaro e scuro)
- [x] 4.3 README o `docs/` se descrivono le conferme; `DESIGN.md` con la regola della finestra di conferma
