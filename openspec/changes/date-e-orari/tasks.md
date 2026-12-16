## 1. Calendario

- [x] 1.1 A capo normalizzati, righe piegate a 75 byte, VTIMEZONE e SEQUENCE nel .ics
- [x] 1.2 Fine dell'evento entro le 23:59 e mai uguale all'inizio

## 2. Dati dell'uscita

- [x] 2.1 Ora salvata come HH:MM, chilometri e prezzo con la virgola

## 3. Ora e giorno di Roma

- [x] 3.1 Conversione corretta nelle notti del cambio d'ora, anche per la conferma dei subentri
- [x] 3.2 Conferme scadute tolte con un solo comando
- [x] 3.3 Uscite fatte e solleciti col giorno di Roma, anche nell'import della vecchia app

## 4. Verifica

- [x] 4.1 Test unitari (`tests/unit/date-orari.test.ts`)
- [ ] 4.2 Dopo la pubblicazione importare il calendario in Google e Apple, poi archiviare
