## 1. Database

- [x] 1.1 Tabella `fogli_da_allineare` e trigger su `iscrizioni`, `utenti`, `eventi` in `schema.sql` e nella migrazione `0031_fogli_da_allineare.sql`

## 2. Worker

- [x] 2.1 `prendiDaAllineare` con presa atomica e finestra, `allineaCoda`
- [x] 2.2 Middleware dopo ogni richiesta che scrive al posto di `usciteToccate`
- [x] 2.3 Giro orario: prima la coda, poi a turno con quel che resta delle 6 uscite
- [x] 2.4 Importazione dello storico presenze: righe salvate contate con `RETURNING`, non con `meta.changes` (che conta anche i trigger)

## 3. Test e documenti

- [x] 3.1 Test dei trigger (cosa segna e cosa no), della presa, della modifica del direttivo che tocca una sola uscita, della coda senza configurazione
- [x] 3.2 `docs/fogli-uscite.md` e `docs/database.md`
- [ ] 3.3 Dopo la pubblicazione: la migrazione è applicata e i log del giro orario mostrano i fogli aggiornati
