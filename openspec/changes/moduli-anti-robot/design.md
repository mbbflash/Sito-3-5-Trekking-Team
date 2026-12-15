## Context

I moduli pubblici sono `POST /api/richiesta` (`src/worker/iscrizione.ts`, multipart con la ricevuta) e
`POST /api/eventi/:id/ospite` (`src/worker/rotte/pubbliche.ts`, JSON). Il frontend è in
`src/app/componenti/ModuloAdesione.tsx` (tre passaggi) e `FormOspite` in `src/app/componenti/Uscite.tsx`. Il limite
tentativi del login usa la tabella `tentativi_login (chiave, conteggio, dal)` con finestra di 15 minuti.

## Decisions

1. **Turnstile solo con entrambi i secret.** `TURNSTILE_SITE_KEY` (pubblica, ma tenuta come secret per non legarla al
   codice) e `TURNSTILE_SECRET_KEY`. `/api/me` restituisce `turnstile: <site key> | null`, che il frontend già legge
   con `useMe()`: nessuna rotta nuova.
2. **Widget caricato solo quando serve.** Il componente `AntiRobot` aggiunge lo script
   `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit` la prima volta che un modulo lo mostra
   (all'ultimo passaggio dell'adesione, all'apertura del modulo ospite), con `appearance: 'interaction-only'`,
   `language: 'it'`, `theme: 'auto'`. Il token arriva nel campo `cf-turnstile-response` del modulo. Se l'invio
   fallisce il widget si azzera, perché un token vale una volta sola.
3. **Ordine dei controlli sul server**: origine, lettura, campo trappola, limite per IP, controllo dei campi,
   Turnstile, salvataggio. I campi si controllano prima di Turnstile così un errore di battitura non consuma il token.
4. **Se `siteverify` non risponde** (rete o errore 5xx) la richiesta passa e il Worker scrive nel log
   "Turnstile non raggiungibile": meglio una richiesta in più da guardare che perdere un'iscrizione vera. Un token
   mancante o rifiutato invece blocca con 403 "Verifica anti-robot non riuscita".
5. **Limite per IP con un solo comando SQL.** `contaInvio(env, chiave, massimo, finestra)` fa un
   `INSERT ... ON CONFLICT DO UPDATE ... RETURNING conteggio`, che azzera il contatore quando la finestra è passata.
   Chiavi `adesione|<ip>` e `ospite|<ip>` (IP da `cf-connecting-ip`), finestra di un'ora, 10 e 20 invii. Si contano
   tutti gli invii che superano il campo trappola, anche quelli con errori nei campi.
6. **Pulizia**: la pulizia giornaliera cancella le righe di `tentativi_login` ferme da più di un'ora (la finestra più
   lunga), non più da 15 minuti.
7. **CSP**: `script-src` e `frame-src` con `https://challenges.cloudflare.com`; `frame-src` oggi non c'è e ricade su
   `default-src 'self'`, quindi si aggiunge `frame-src 'self' https://challenges.cloudflare.com`.

Nessuna modifica allo schema del database. Resta nel piano gratuito di Cloudflare.

## Risks / Trade-offs

- Più persone dietro lo stesso indirizzo (per esempio un ufficio) condividono il limite: 20 iscrizioni all'ora sono
  comunque molte per un'associazione.
- Con i secret impostati, chi blocca gli script di terzi non riesce a inviare i moduli: il messaggio d'errore invita a
  scrivere all'email dell'associazione.
- I test e2e girano senza secret: il widget si prova con i test API (fetch finto) e a mano sull'anteprima.
