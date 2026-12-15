## 1. Database e Worker

- [x] 1.1 Colonne `iscrizioni.assente`, `eventi.presenze_controllate`, `presenze_da`, `promemoria_presenze` in `schema.sql` e migrazione nuova con la conversione dei dati
- [x] 1.2 `uscitaFatta()` e statistiche con `assente`; storico presenze, CSV e copia sui Fogli allineati
- [x] 1.3 `presente` in `POST /api/admin/iscrizioni/:id/direttivo`, nuova `POST /api/admin/eventi/:id/presenze`, `GET /api/admin/presenze-da-segnare`, dati in elenco iscritti
- [x] 1.4 Promemoria email nel giro orario, interruttore `promemoria_presenze`

## 2. Interfaccia

- [x] 2.1 Colonna "Presente" con interruttore, riga grigia, barra Registro presenze con "Tutti presenti" e "Presenze a posto"
- [x] 2.2 Card "Presenze da segnare" e link diretto `?presenze=<id>` nella scheda Uscite
- [x] 2.3 Registro del direttivo, server finto dell'anteprima, README e docs

## 3. Verifica

- [x] 3.1 Test API (conversione dati, regola uscite fatte, rotte, promemoria) ed e2e della finestra
- [x] 3.2 Revisione Impeccable a 390 e 1440 px, chiaro e scuro

## 4. Presenze la mattina dell'uscita (richiesta dopo il primo merge)

- [x] 4.1 La card "Presenze da segnare" mostra anche le uscite di oggi, in cima con "Oggi"; il promemoria email resta dal giorno dopo
- [x] 4.2 Server finto, test API ed e2e, revisione Impeccable a 390 px
