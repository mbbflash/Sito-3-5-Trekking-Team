# Tasks

## 1. Decisioni

- [x] 1.1 Matteo conferma la fonte di verità: comanda il foglio, le modifiche dal sito solo dopo approvazione
- [ ] 1.2 Titoli delle colonne del foglio soci verificati (solo intestazione, nessun dato in chat)

## 2. Schema

- [ ] 2.1 Tabelle `attivazioni`, `sincronizzazioni`, `modifiche_foglio` in `schema.sql`, con le istruzioni per produzione e anteprima

## 3. Worker

- [ ] 3.1 Token Google in comune tra `foglio.ts` e il nuovo `soci-foglio.ts`
- [ ] 3.2 Lettura e riconoscimento colonne, abbinamento per email, crea/aggiorna/disattiva, riepilogo
- [ ] 3.3 Proposte di modifica dal sito, approvazione o rifiuto del direttivo, scrittura nel foglio solo se approvate, nuovo tentativo se la scrittura fallisce
- [ ] 3.4 Cron orario in `wrangler.jsonc` e gestore `scheduled`
- [ ] 3.5 Link di attivazione: creazione dal pannello, pagina di attivazione, scadenza e monouso

## 4. Interfaccia

- [ ] 4.1 Pannello del direttivo: "Sincronizza ora", riepilogo, modifiche da approvare, link di attivazione (React e sito storico)

## 5. Test

- [ ] 5.1 Test in `tests/api/` con Sheets API finta: colonne, righe scartate, doppioni, disattivazione, direttivo mai disattivato, coda
- [ ] 5.2 Test del link di attivazione (scaduto, già usato, valido)

## 6. Documentazione e attivazione

- [ ] 6.1 `docs/foglio-soci.md` e `LEGGIMI.md`: secret, condivisione del foglio, cosa succede a ogni campo
- [ ] 6.2 Matteo imposta `FOGLIO_SOCI_ID` e `FOGLIO_SOCI_SCHEDA` e condivide il foglio; prima sincronizzazione controllata dal pannello
