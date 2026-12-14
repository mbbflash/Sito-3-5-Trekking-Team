## 1. Pulsante Iscriviti

- [x] 1.1 `linkIscrizione(id)` e pulsanti di pagina dell'uscita, elenco e vista mese verso `/area/uscite?iscrivi=ID`
- [x] 1.2 Chi è entrato non riceve il modulo ospite
- [x] 1.3 La scheda Uscite apre il modulo dal parametro `iscrivi` e poi lo toglie
- [x] 1.4 Ritorno alla pagina chiesta dopo l'accesso con Google (`sessionStorage`, 10 minuti)

## 2. Server

- [x] 2.1 Elenchi delle uscite con la data italiana
- [x] 2.2 Ospiti rifiutati sulle uscite passate

## 3. Verifica

- [x] 3.1 Test API: direttivo senza ruolo Socio né quota si iscrive; ospite su uscita passata
- [x] 3.2 Test e2e: dal pulsante della pagina dell'uscita al modulo aperto, con l'accesso in mezzo
- [x] 3.3 Revisione Impeccable (critique + audit) a 390 e 1440 px, tema chiaro e scuro
- [x] 3.4 `npm run check`, PR e merge
