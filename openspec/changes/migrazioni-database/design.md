## Context

Lo schema vive in `schema.sql`, scritto in forma idempotente e applicato da tutti i workflow a ogni giro. Funziona per
le tabelle nuove, non per colonne nuove o tabelle da ricreare: quelle richiedono SQL a mano. Wrangler ha già un
meccanismo di migrazioni per D1 (`wrangler d1 migrations apply`) che tiene traccia di cosa è stato applicato.

## Goals / Non-Goals

**Goals:** nessun SQL a mano; ogni migrazione applicata una volta sola per database; anteprima prima della
produzione; CI che si accorge se `schema.sql` e migrazioni divergono.

**Non-Goals:** migrazioni all'indietro, migrazioni sulle anteprime delle singole PR, cambi allo schema attuale.

## Decisions

### Migrazioni di wrangler, cartella predefinita

`migrations/NNNN_nome.sql`, applicate con `npx wrangler d1 migrations apply <db> --remote --force` (`--env
anteprima` per l'anteprima). Wrangler crea la tabella `d1_migrations`, applica in ordine solo i file non ancora
registrati e registra ognuno nello stesso invio delle sue istruzioni: se un'istruzione fallisce la migrazione non
viene registrata e il comando si ferma. Nessuna dipendenza nuova (wrangler c'è già), `wrangler.jsonc` invariato.

### Baseline: lo schema già in produzione come migrazione 0000

`0000_schema_iniziale.sql` è `schema.sql` com'era all'ultima pubblicazione (commit `beff6b1`, uguale a quello di
`47a1b5e` pubblicato il 13/12), solo `CREATE ... IF NOT EXISTS`. Sui database esistenti non cambia nulla, quindi non
serve marcarlo a mano come già applicato; su un database vuoto lo crea. Le vecchie modifiche lanciate a mano in
passato sono già dentro questo schema e non vengono rieseguite.

Alternativa scartata: inserire a mano le righe in `d1_migrations` su produzione e anteprima. È proprio l'SQL a mano
che si vuole evitare.

### 0001: persone-email-ruoli

L'SQL di `openspec/changes/persone-email-ruoli/design.md` senza modifiche. Contiene istruzioni non rilanciabili
(`ALTER TABLE ... ADD COLUMN`, ricreazione di `accessi_esterni`, `UPDATE` di `socio`): proprio per questo passano dalle
migrazioni, che le eseguono una volta sola. `email_utenti` usa `IF NOT EXISTS` perché sul database di anteprima esiste
già (creata dal giro di `schema.sql` dopo il merge della PR 81).

### Workflow

- **Pubblica in produzione**: dopo `npm run check`, migrazioni su `tre-quinti-db-anteprima`, poi su `tre-quinti-db`,
  poi build e deploy. Se l'anteprima fallisce la produzione non viene toccata. Il passo `schema.sql` sparisce.
- **Anteprima** (solo push su `main` e lancio manuale): migrazioni sul database di anteprima, poi `seed.sql` se è
  vuoto. Le anteprime delle PR non migrano: il database è condiviso e una migrazione non ancora su `main` potrebbe
  cambiare. Una PR che cambia lo schema mostra quindi l'anteprima completa solo dopo il merge.
- `schema.sql` resta la fotografia completa dello schema per test, `npm run db:local` e lettura.

### Controllo in CI

Test in `tests/unit/migrazioni.test.ts`: applica in ordine i file di `migrations/` a un secondo database D1 di test
(`DB_MIGRAZIONI`) e confronta con il database creato da `schema.sql`: tabelle, colonne (tipo, obbligatorietà,
predefinito, chiave), indici con le loro colonne e unicità, chiavi esterne. L'ordine delle colonne non conta (le
colonne aggiunte con `ALTER` vanno in fondo). Controlla anche che i nomi dei file siano `NNNN_nome.sql` in sequenza.

## Risks / Trade-offs

- [Produzione diversa dallo schema atteso perché un vecchio SQL a mano non era stato lanciato] → la migrazione fallisce
  e il workflow si ferma prima del deploy; si corregge con una migrazione nuova.
- [Migrazione sbagliata già applicata] → non si modifica un file già applicato: se ne scrive uno nuovo. Per tornare
  indietro c'è Time Travel di D1 (dashboard > D1 > database > Time Travel, ultimi 30 giorni nel piano gratuito).
- [Durante la migrazione il database può rispondere più lentamente] → migrazioni piccole, nella pubblicazione manuale.

## Migration Plan

1. Merge di questa PR: il workflow Anteprima su `main` applica `0000` e `0001` al database di anteprima.
2. Alla prossima pubblicazione chiesta da Matteo: stesse migrazioni su anteprima (già fatte, nessun effetto) e produzione.
3. La PR 78 aggiunge `0002_strumenti_direttivo.sql` e non deve più aspettare SQL a mano.
