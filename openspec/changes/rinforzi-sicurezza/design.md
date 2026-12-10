# Design

## Intestazioni
Middleware Hono registrato per primo (`app.use('*')`): dopo `next()` imposta le tre intestazioni sulla risposta,
anche su quelle della protezione beta e sugli errori. I file esclusi da `run_worker_first` (`/img/`, `/fonts/`,
`/manifest.webmanifest`) li serve Cloudflare senza passare dal Worker: non contengono dati e non hanno bisogno di
queste intestazioni. `max-age` di un anno senza `includeSubDomains` e senza `preload`, per non vincolare gli altri
sottodomini di `trequintitrekking.it` (il sito su Google Sites resta).

## Hash dei token
`hashToken(token)` in `src/worker/lib/sessione.ts`: SHA-256 con `crypto.subtle.digest`, in esadecimale. Si usa in
ogni query su `sessioni` con il token del cookie: utente corrente, controllo del direttivo in `comuni.ts`, logout,
cambio password (chiusura delle altre sessioni) e creazione della sessione. Il token resta di 32 byte casuali, quindi
basta un hash veloce senza salt.

Le sessioni già nel database hanno il token in chiaro e non corrispondono più a nessun hash: decadono da sole
(la pulizia delle sessioni scadute le toglie entro 30 giorni). Non serve SQL.

## Pulizia tentativi
In `pulisciDatiScaduti` (cron delle 3:30): `DELETE FROM tentativi_login WHERE dal < ?` con ora meno 15 minuti.
Il conteggio cancellato si aggiunge al risultato registrato nel log.

## CSV
Funzione `cellaCsv` in `src/shared/csv.ts` (con test unitario), usata dall'elenco iscritti in `Direttivo.tsx` al
posto della funzione locale `cella`.
