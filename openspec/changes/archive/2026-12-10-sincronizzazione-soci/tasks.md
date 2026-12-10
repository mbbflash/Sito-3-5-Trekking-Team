# Tasks

## 1. Decisioni

- [x] 1.1 Matteo conferma la fonte di verità: comanda il foglio, le modifiche dal sito solo dopo approvazione
- [x] 1.2 Titoli delle colonne del foglio soci verificati (copia con dati fittizi del Libro Soci e delle risposte del modulo)
- [x] 1.3 Colonne calcolate da formule: mai scritte; telefono nelle risposte del modulo, socio nuovo in attesa della tessera
- [x] 1.4 Scheda Foglio soci anche nel pannello Direttivo del sito attuale
- [x] 1.5 Rinnovi sulla stessa email: vale la riga con la quota più recente; email condivise segnalate

## 2. Schema

- [x] 2.1 Tabelle `sincronizzazioni`, `modifiche_foglio` in `schema.sql`, con le istruzioni per produzione e anteprima

## 3. Worker

- [x] 3.1 Token Google in comune tra `foglio.ts` e il nuovo `soci-foglio.ts`
- [x] 3.2 Lettura e riconoscimento colonne, abbinamento per email, crea/aggiorna/disattiva, riepilogo
- [x] 3.3 Proposte di modifica dal sito, approvazione o rifiuto del direttivo, scrittura nel foglio solo se approvate, nuovo tentativo se la scrittura fallisce
- [x] 3.4 Cron orario in `wrangler.jsonc` e gestore `scheduled`

- [x] 3.6 Scheda dei volontari in sola lettura (`FOGLIO_VOLONTARI_SCHEDA`), tabella `volontari`, segno nel pannello Soci

## 4. Interfaccia

- [x] 4.1 Pannello del direttivo React: "Sincronizza ora", riepilogo, modifiche da approvare; Profilo che mostra la modifica in attesa

## 5. Test

- [x] 5.1 Test in `tests/api/` con Sheets API finta: colonne, righe scartate, doppioni, disattivazione, direttivo mai disattivato, coda
- [x] 5.2 Test delle rotte: approvazione adesione crea la riga da scrivere, profilo crea la proposta, approva e rifiuta

## 6. Documentazione e attivazione

- [x] 6.1 `docs/foglio-soci.md` e `LEGGIMI.md`: secret, condivisione del foglio, cosa succede a ogni campo
- [x] 6.2 Matteo imposta `FOGLIO_SOCI_ID`, `FOGLIO_SOCI_SCHEDA` ("Libro Soci") e `FOGLIO_VOLONTARI_SCHEDA` ("Libro Volontari") e condivide il foglio; prima sincronizzazione controllata dal pannello — (chiuso il 10 dicembre 2026: prima sincronizzazione fatta il 9 dicembre)
