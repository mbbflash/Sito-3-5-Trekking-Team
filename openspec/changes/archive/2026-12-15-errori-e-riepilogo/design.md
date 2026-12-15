## Context

Il Worker ha `app.onError` in `src/worker/index.ts` (oggi solo `console.error`) e due cron: orario e notturno. Le
email partono con `inviaEmail` (`src/worker/lib/email.ts`, Gmail API), con il limite condiviso di 400 email in 24 ore
(`inviatiUltime24h`). Gli interruttori del direttivo sono il registro `FUNZIONI` di `src/shared/funzioni.ts` con
`funzioneAccesa(db, chiave)`. Lo stato dei consumi viene da `leggiConsumi` e `leggiConsumiGithub`, quello delle
copie da `statoCopie`.

## Decisions

1. **Tabella** (`schema.sql` e migrazione `0019_errori_sito.sql`):
   ```sql
   CREATE TABLE IF NOT EXISTS errori_sito (
     giorno TEXT NOT NULL,            -- AAAA-MM-GG, ora italiana
     origine TEXT NOT NULL,           -- 'browser' | 'server'
     messaggio TEXT NOT NULL,
     pagina TEXT NOT NULL,
     volte INTEGER NOT NULL DEFAULT 1,
     primo INTEGER NOT NULL,          -- ms
     ultimo INTEGER NOT NULL,
     PRIMARY KEY (giorno, origine, messaggio, pagina)
   );
   ```
   Un `INSERT ... ON CONFLICT DO UPDATE SET volte = volte + 1, ultimo = ?` per ogni errore. Pulizia notturna dopo
   90 giorni.
2. **Pulizia dei testi** (`pulisciErrore` in `src/shared/errori.ts`, usata da browser e Worker): via email
   (`x@y.z` diventa `<email>`), numeri di 6 o più cifre (`<numero>`), parte dopo `?` e `#` degli indirizzi, spazi
   ripetuti; messaggio al massimo 300 caratteri, pagina al massimo 120 e solo percorso.
3. **Browser**: in `main.tsx` ascoltatori `error` e `unhandledrejection`; si ignorano errori di script di altre
   origini (estensioni) e i rumori noti (`ResizeObserver loop`, `Script error.`). Al massimo 5 segnalazioni per
   caricamento, inviate con `fetch(..., { keepalive: true })`. Il frontend non legge l'interruttore: decide il Worker.
4. **`POST /api/errori`** prima del login: interruttore spento, campo vuoto o oltre il limite (30 all'ora per IP con
   `contaInvio`, 300 righe nuove al giorno) rispondono comunque `204`, così il browser non riprova e non si scopre
   nulla. Mai 500.
5. **Errori del Worker**: `app.onError` registra `server` con il messaggio dell'eccezione e il percorso della
   richiesta, in `waitUntil` e senza bloccare la risposta; se anche la registrazione fallisce resta il log.
6. **Avviso**: al giro orario, con l'interruttore acceso, si cercano le righe con `primo` nell'ultima ora il cui
   messaggio (stessa origine) non compare nei 7 giorni precedenti. Se ce ne sono e l'ultimo avviso (impostazione
   `errori:ultimo_avviso`) è di più di 6 ore fa, parte un'email con al massimo 10 voci.
7. **Riepilogo**: il giro orario controlla se in Italia è lunedì e sono le 8 e se `riepilogo:ultimo` non è oggi. Il
   testo è costruito da `datiRiepilogo(env)`, che legge solo numeri e stati tecnici, mai nomi di soci:
   errori (totali per origine e i 10 più frequenti), avvisi agli iscritti e inviti in errore negli ultimi 7 giorni,
   richieste non copiate nel foglio, sincronizzazioni del foglio soci con errore, richieste di adesione in attesa,
   stato delle copie del database, consumi Cloudflare e GitHub se configurati (gli errori di lettura diventano una
   riga "non disponibile"), change OpenSpec aperte (elenco preso al build da `openspec/changes/*/.openspec.yaml`).
8. **Destinatari**: `EMAIL_RIEPILOGO` (indirizzi separati da virgola) se c'è, altrimenti la casella delle risposte
   (`EMAIL_RISPONDI_A` o trequintitrekking@gmail.com). Senza email configurata non parte nulla.
9. **Interruttori**: `errori_sito` (registro e avviso) e `riepilogo_settimanale`, `predefinita: true`. Spento il
   registro, `POST /api/errori` e `onError` non scrivono più nulla e l'avviso non parte; il riepilogo, se acceso,
   riporta comunque le altre voci.

Resta nel piano gratuito di Cloudflare.

## Risks / Trade-offs

- Un errore che si ripete su tante pagine diverse fa tante righe: il tetto di 300 righe nuove al giorno lo ferma.
- Il filtro dei testi non può garantire che nessun dato personale passi in un messaggio d'errore scritto dal codice:
  per questo i testi restano corti, vanno solo alla casella dell'associazione e spariscono dopo 90 giorni.
