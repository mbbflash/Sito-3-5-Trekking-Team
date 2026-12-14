## Why

Oggi l'unica rete di sicurezza del database è Time Travel di D1, che sul piano gratuito torna indietro di **7 giorni**
([documentazione Cloudflare](https://developers.cloudflare.com/d1/reference/time-travel/)); `docs/database.md` diceva
30 per errore. Un errore scoperto dopo una settimana, una cancellazione sbagliata o un problema dell'account non si
recuperano; resta solo l'export a mano da terminale, che nessuno fa con regolarità. Con il passaggio a
`trequintitrekking.it` il database contiene i dati veri di tutti i soci e lo storico delle uscite.

Explore: proposta 3 del documento "Proposte di miglioramento e nuove funzioni del sito" (14 dicembre 2026). Matteo ha
scelto di tenere le copie **sia nell'archivio R2 sia nel Drive condiviso "Condiviso 3/5"**, le ultime 8 in ciascuno.

## What Changes

- Nuovo workflow **Copia del database** (`.github/workflows/copia-database.yml`): ogni domenica alle 02:30 UTC, e a
  mano da Actions, esporta il database di produzione con `wrangler d1 export` e salva il file compresso nel bucket R2
  privato `tre-quinti-foto` sotto `copie-database/`, che il sito non serve mai al pubblico (le foto stanno sotto
  `foto/`). Il contenuto non compare mai nei log e non diventa un artifact, perché la repo è pubblica.
- La pulizia notturna del Worker tiene in R2 le ultime 8 copie e copia l'ultima nella cartella del Drive condiviso
  "Backup" indicata dal nuovo segreto facoltativo `BACKUP_CARTELLA`, nella sottocartella `Copie database` creata dal
  sito, tenendo anche lì le ultime 8 (le più vecchie vanno
  nel cestino del Drive). Senza il segreto la copia su Drive è spenta, quella su R2 resta.
- Scheda **Consumi** del direttivo: nuovo riquadro "Copie del database" con l'ultima copia su R2 e su Drive, la data,
  il peso e un avviso se l'ultima copia ha più di 8 giorni.
- Informativa privacy: una riga sulle copie di sicurezza e sulla loro durata (8 settimane).
- Documentazione: `docs/database.md` (7 giorni di Time Travel, copie settimanali, come si ripristina), LEGGIMI,
  README, `docs/contributi-e-segreti.md`.

## Capabilities

### New Capabilities

### Modified Capabilities
- `piattaforma-sicurezza`: copia settimanale del database su R2 e Drive.
- `gestione-direttivo`: riquadro "Copie del database" nella scheda Consumi.
- `privacy`: copie di sicurezza nell'informativa e loro durata.

## Impact

- **Zona sensibile prevista da questa change**: nuovo workflow in `.github/workflows/` che usa il segreto esistente
  `CLOUDFLARE_API_TOKEN` (ha già i permessi D1 e R2 usati da Pubblica in produzione e Importa vecchio sito) e legge il
  database di produzione in sola lettura. Nessuna modifica a `wrangler.jsonc`: si riusa il cron giornaliero esistente.
- Worker: `src/worker/copie-database.ts` (nuovo), pulizia notturna in `src/worker/index.ts`, rotta
  `GET /api/admin/copie-database` in `src/worker/rotte/direttivo.ts`, segreto in `src/worker/segreti.d.ts`.
- Frontend: `src/app/pagine/area/Consumi.tsx`, testo privacy in `src/app/dati.ts`, server finto dell'anteprima.
- Nessun cambio allo schema: l'esito dell'ultima copia su Drive va nella tabella `impostazioni` esistente.
- Costi: una copia compressa pesa pochi MB, 8 copie restano ben sotto i 10 GB gratuiti di R2; una scrittura R2 e
  qualche chiamata a Google a settimana; minuti di Actions gratuiti (repo pubblica). La copia su Drive passa il file
  così com'è, senza rielaborarlo, per restare nei 10 ms di CPU del piano gratuito.
- Dati personali: le copie contengono tutti i dati del database. R2 è privato; nel Drive condiviso le vedono solo i
  membri, cioè il direttivo e l'account di servizio. Le copie spariscono dopo 8 settimane (Drive: dopo altri 30 giorni
  nel cestino).
