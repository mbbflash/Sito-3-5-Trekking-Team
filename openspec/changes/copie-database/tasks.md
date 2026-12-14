## 1. Copia su R2

- [x] 1.1 Workflow `copia-database.yml`: domenica 02:30 UTC e manuale, export, gzip, upload in `copie-database/`, nessun contenuto nei log
- [x] 1.2 Pulizia notturna: in R2 restano le ultime 8 copie

## 2. Copia su Drive

- [x] 2.1 `BACKUP_CARTELLA` in `segreti.d.ts`, sottocartella `Copie database` creata se manca; senza segreto la copia su Drive è spenta
- [x] 2.2 Upload resumable dell'ultima copia se manca, cestino oltre le 8 più recenti, esito in `impostazioni`
- [x] 2.3 Test API con R2 e Google finti

## 3. Scheda Consumi e privacy

- [x] 3.1 `GET /api/admin/copie-database` (solo direttivo) e riquadro "Copie del database" con avviso oltre 8 giorni
- [x] 3.2 Server finto dell'anteprima
- [x] 3.3 Riga sulle copie di sicurezza nell'informativa
- [x] 3.4 Revisione Impeccable (critique + audit) della scheda Consumi a 390 e 1440 px, tema chiaro e scuro

## 4. Documentazione e verifica

- [x] 4.1 `docs/database.md` (Time Travel 7 giorni, copie, ripristino), LEGGIMI, README, `docs/contributi-e-segreti.md`
- [ ] 4.2 `npm run check`, PR e merge
- [ ] 4.3 Dopo la pubblicazione: Matteo crea la cartella "Copie database" nel Drive condiviso e il segreto, lancia il workflow a mano e controlla la scheda Consumi il giorno dopo

## Permesso Drive (14 dicembre)

- [x] Ambito `drive` al posto di `drive.file`/`drive.readonly`; motivo di Google ed email dell'account di servizio negli errori
