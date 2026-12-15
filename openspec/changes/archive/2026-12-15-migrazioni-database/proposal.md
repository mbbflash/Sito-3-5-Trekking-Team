## Why

Oggi ogni cambio di schema (colonne nuove, tabelle ricreate) richiede che Matteo copi a mano l'SQL scritto nella
change e lo lanci nella console D1, su anteprima e su produzione, prima di pubblicare. È facile dimenticarlo o
lanciarlo due volte, e una PR come la 78 resta bloccata finché qualcuno non lo fa. Matteo vuole che lo faccia il
workflow di pubblicazione, da solo, una volta sola per database.

## What Changes

- Nuova cartella `migrations/` con le migrazioni D1 di wrangler (`wrangler d1 migrations apply`): file numerati,
  ognuno applicato una sola volta per database e registrato nella tabella `d1_migrations`.
- Baseline: `0000_schema_iniziale.sql` è lo schema già presente in produzione (lo `schema.sql` dell'ultima
  pubblicazione, tutto `CREATE ... IF NOT EXISTS`). Sui database esistenti rilanciarlo non cambia nulla; su un
  database nuovo lo crea da zero.
- `0001_persone_email_ruoli.sql` contiene l'SQL della change persone-email-ruoli (PR 81, già su `main`, mai lanciato).
- Il workflow **Pubblica in produzione** applica le migrazioni non ancora applicate prima al database di anteprima
  e poi a quello di produzione, dopo i controlli e prima del deploy; se una fallisce si ferma e non pubblica.
  Non applica più `schema.sql`.
- Il workflow **Anteprima**, sui push su `main`, applica le migrazioni al database di anteprima al posto di
  `schema.sql` (dati finti come prima, solo se il database è vuoto).
- Un test confronta lo schema ottenuto dalle migrazioni con `schema.sql` (tabelle, colonne, indici, vincoli): se
  qualcuno cambia `schema.sql` senza scrivere la migrazione, o il contrario, la CI è rossa.
- Documentazione (AGENTS.md, README, LEGGIMI, docs, template della PR): d'ora in poi un cambio di schema si scrive in
  `schema.sql` **e** in un file nuovo di `migrations/`, non più come SQL da lanciare a mano.

Fuori da questa change: l'SQL della change strumenti-direttivo, che diventa `0002_strumenti_direttivo.sql` nella sua
PR 78 (la scrive quel lavoro, il test di questa change lo controlla); migrazioni "all'indietro" (si torna indietro con
Time Travel di D1); migrazioni applicate alle anteprime delle singole PR (il database di anteprima è condiviso: si
migra solo da `main`).

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `piattaforma-sicurezza`: il requisito "Pubblicazione in produzione" non applica più `schema.sql`; nuovo requisito
  "Migrazioni alla pubblicazione" (prima anteprima, poi produzione, stop se una fallisce).
- `flusso-contributi`: nuovi requisiti "Migrazioni del database" (file in `migrations/`, controllo in CI) e
  "Migrazioni dell'anteprima" (solo da `main`).

## Impact

- **Zone sensibili previste da questa change**: workflow `.github/workflows/produzione.yml` e `anteprima.yml`
  (passo del database); schema del database solo come migrazioni, senza cambiare `schema.sql`. `wrangler.jsonc` non
  cambia: wrangler usa già la cartella `migrations/` e la tabella `d1_migrations` come predefinite.
- **Database**: nessun cambio di schema nuovo. La prima pubblicazione crea la tabella `d1_migrations` e applica
  `0000` (nessun effetto) e `0001` (l'SQL di persone-email-ruoli) su anteprima e produzione.
- **Token Cloudflare**: serve il permesso **Account > D1 > Edit**, che il token ha già perché oggi i workflow lanciano
  `wrangler d1 execute --remote`. Se mancasse, il workflow si ferma sul passo delle migrazioni senza pubblicare.
- Nessuna dipendenza nuova, nessun costo: poche query D1 per pubblicazione, nel piano gratuito.
