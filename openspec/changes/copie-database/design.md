## Context

Il Worker sul piano gratuito ha 10 ms di CPU per invocazione, anche per i cron: costruire un dump SQL di tutte le
tabelle e comprimerlo dentro il Worker rischia di superarli. `wrangler d1 export` usa invece l'API di export di D1,
che produce un file SQL coerente (tabelle, viste, indici e righe) eseguito lato Cloudflare.

## Decisions

- **Export dal workflow GitHub, non dal Worker**. Il workflow ha già il token con i permessi D1 e R2. Esporta con
  `wrangler d1 export tre-quinti-db --remote --output`, comprime con `gzip -9` e carica con
  `wrangler r2 object put tre-quinti-foto/copie-database/tre-quinti-db-AAAA-MM-GG.sql.gz --remote`. Il file resta sul
  runner, che viene distrutto a fine job; niente artifact, niente `cat`, log solo con il peso del file.
- **Stesso bucket delle foto, prefisso diverso**. Un bucket nuovo richiederebbe un binding nuovo in `wrangler.jsonc` e
  un passo manuale; il Worker serve solo `foto/` (rotta `/foto/:nome`) e le ricevute stanno già sotto `ricevute/`,
  mai pubbliche. Il freno automatico di R2 conta anche le copie, che pesano pochi MB.
- **Drive dal Worker, nella pulizia notturna**. Ogni notte (03:30 UTC) il Worker elenca `copie-database/` in R2,
  cancella le copie oltre le 8 più recenti e, se `BACKUP_CARTELLA` è impostato, controlla se l'ultima copia è
  già nella sottocartella `Copie database` del Drive (creata dal sito se manca); se manca la carica con un upload "resumable" (due chiamate), passando i byte così come
  sono, poi mette nel cestino le copie oltre le 8 più recenti. È idempotente: se la domenica fallisce, ci riprova la
  notte dopo. Ambito OAuth `drive` (all'inizio `drive.file`, vedi in fondo).
- **Una cartella "Backup" per tutte le copie del sito**: il segreto `BACKUP_CARTELLA` è l'id di una cartella che
  Matteo crea una volta; il sito crea le sottocartelle (`Copie database`, e la copia del Libro Soci della change che
  scrive i nuovi soci nel foglio). `sottocartellaBackup()` trova o crea la sottocartella ed è riusabile.
- **Cestino invece di cancellazione definitiva** su Drive: il ruolo "Gestore contenuti" dell'account di servizio può
  spostare nel cestino; il Drive condiviso svuota il cestino dopo 30 giorni.
- **Esito su Drive in `impostazioni`** (chiave `copie_database_drive`): quando, file, errore. La scheda Consumi lo
  legge insieme all'elenco R2 senza chiamare Google a ogni apertura.
- **Avviso a 8 giorni**: con una copia settimanale, una copia più vecchia di 8 giorni vuol dire che il workflow non è
  partito (per esempio GitHub disattiva i workflow pianificati dopo 60 giorni senza attività nella repo).

## Risks / Trade-offs

- Il workflow pianificato può partire con qualche decina di minuti di ritardo; la copia su Drive arriva al più la
  notte successiva.
- L'export di D1 blocca per pochi secondi le altre richieste al database: alle 02:30 UTC il sito è fermo.
- Ripristino: è un'operazione a mano (scaricare, decomprimere, `wrangler d1 execute --file` su un database vuoto o
  su quello di produzione dopo averlo svuotato), descritta in `docs/database.md`. Non c'è un pulsante "ripristina"
  di proposito.

## Permesso negato su Drive (14 dicembre)

Alla prima prova vera dei fogli delle uscite Google ha risposto "permesso negato" con l'ambito `drive.file`: con quel
ambito l'app vede solo i file creati da lei e non può usare come destinazione una cartella creata a mano dal direttivo,
come la cartella Backup. Le copie del database e quelle del foglio soci passano quindi all'ambito `drive`
(`AMBITO_DRIVE` in `copie-database.ts`, che sostituisce anche `drive.readonly`). Senza delega di dominio l'account di
servizio vede comunque solo i Drive condivisi di cui è membro e i file condivisi con lui. Con l'ambito più ampio la
pulizia vede anche i file messi a mano nelle sottocartelle: le copie del database si riconoscono dal nome completo
(`tre-quinti-db-AAAA-MM-GG.sql.gz`), quelle del foglio soci dal segno in `appProperties`. Gli errori riportano il motivo
dato da Google e, sul permesso negato, l'email dell'account di servizio.
