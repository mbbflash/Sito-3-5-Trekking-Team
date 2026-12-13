# Stato della change migrazioni-database

Aggiornato il 13/12/2026.

- Fatto: migrazioni `0000_schema_iniziale` (baseline, nessun effetto sui database esistenti) e
  `0001_persone_email_ruoli`; workflow Pubblica in produzione (anteprima poi produzione) e Anteprima (solo da `main`);
  test `tests/unit/migrazioni.test.ts`; documentazione. Provato in locale su un database con lo schema vecchio e dati
  (dati conservati, `socio = 0` per il direttivo senza quota) e su un database vuoto.
- Resta: merge a CI verde; controllo nel log del workflow Anteprima su `main`; prima pubblicazione solo su richiesta
  di Matteo, poi archiviazione.
- PR 78 (strumenti-direttivo): deve aggiungere `migrations/0002_strumenti_direttivo.sql` con l'SQL della sua proposta;
  il test la confronta con `schema.sql`. Dopo il merge di questa change la PR 78 non aspetta più SQL a mano.
