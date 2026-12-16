## 1. Database

- [x] 1.1 Colonna `disattivato` in `schema.sql` e migrazione `0027_utenti_disattivato.sql`

## 2. Worker

- [x] 2.1 Soglia di sicurezza e opzione `forzaDisattivazioni` in `sincronizzaSoci`, con errore nel riepilogo e avviso nel registro errori
- [x] 2.2 `{ forza: true }` nella rotta `POST /api/admin/foglio-soci/sincronizza`
- [x] 2.3 `disattivato` impostato e azzerato dalla sincronizzazione, dal pannello Soci e dall'unione dei doppioni
- [x] 2.4 Pulizia notturna del contatto di emergenza dopo 30 giorni dalla disattivazione

## 3. Test e documentazione

- [x] 3.1 Test della soglia, della forzatura, della riattivazione e della pulizia dopo 30 giorni
- [x] 3.2 `docs/foglio-soci.md`, `docs/database.md`, `docs/api.md`
- [ ] 3.3 Dopo la pubblicazione, controllare che la sincronizzazione oraria vada come prima, poi archiviare la change
