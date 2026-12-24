# Giro orario più leggero e tracce accese

## Why

Ogni ora il Worker fa tutto in una sola esecuzione: legge il foglio soci, aggiorna i fogli delle uscite, riscrive per intero la copia
per la vecchia app e manda le email in coda. Usa molto più tempo di calcolo dei 10 ms previsti dal piano gratuito. Finora Cloudflare
non l'ha interrotto, ma può farlo quando vuole. Oggi inoltre si sa quanto dura l'intero giro e non quale passaggio pesa.

## What Changes

- Il giro diventa due esecuzioni: in punto scadenze ed email, ai 20 i fogli Google.
- I passi dei fogli vanno uno dopo l'altro e riusano lo stesso accesso a Google, invece di firmarne uno per passo.
- La copia per la vecchia app si riscrive solo se i dati sono cambiati, e comunque una volta al giorno.
- Senza cambiamenti in coda si ricontrollano 3 fogli delle uscite per giro invece di 6.
- Le date dei fogli usano un formattatore solo, invece di crearne uno per riga.
- Tracce di Cloudflare accese; ogni giro scrive nei log una riga con passi, durata ed esito.

## Capabilities

### Modified Capabilities

- `piattaforma-sicurezza`: giri programmati separati, log a passi e tracce
- `registro-direttivo`: quando si riscrive la copia sui Fogli

## Impact

- `wrangler.jsonc` (zona sensibile): un cron in più in produzione, tre in tutto, e tracce accese. L'anteprima resta con due.
  Il piano gratuito concede 5 cron per account, quindi non ne restano altri.
- `src/worker/giri.ts` nuovo, `index.ts`, `foglio.ts`, `copia-fogli.ts`, `fogli-uscite.ts`, `src/shared/apertura.ts`
- Testo della scheda "Copia sui Fogli della vecchia app"
- Nessuna modifica al database e nessuna dipendenza nuova
