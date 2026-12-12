# Design

## Chi può ricevere l'invito

"Senza un accesso suo" = socio attivo con `cambio_password = 1` e nessun account Google collegato: è l'etichetta
"Mai entrato" della change `accessi-soci-direttivo` (comprende chi ha una password temporanea mai cambiata).

- Singolo socio: qualsiasi socio attivo "Mai entrato", anche con quota scaduta (decide il direttivo).
- Tutti: soci attivi "Mai entrato" con `quota_anno >= anno corrente` (la stessa regola di "in regola" del
  pannello), esclusi quelli con un invito `in_coda` o `inviato` non scaduto.
- Email condivise: restano escluse come oggi, perché la sincronizzazione crea un solo account per email.

## Tabella `inviti`

Una riga per invito. Stati: `in_coda` → `inviato` → `usato`; oppure `annullato` (sostituito da un invito nuovo, o il
socio ha ottenuto un accesso in altro modo) ed `errore` (3 tentativi falliti).

- Il token (32 byte casuali, base64url) nasce **al momento dell'invio**, finisce solo nell'email e nel database
  resta solo il suo SHA-256 (`token_hash`). Chi legge il database non può usare i link.
- `scade` = invio + 7 giorni. `origine` = indirizzo del sito da cui il direttivo ha chiesto l'invio (serve al cron,
  che non ha una richiesta da cui ricavarlo); solo origini `https://` o `http://localhost`.
- Un invito nuovo per lo stesso socio mette `annullato` su quelli `in_coda` o `inviato`.
- `errore` contiene solo il codice tecnico della risposta di Resend, mai indirizzi o nomi.

## Invio e limite giornaliero

- Funzione `inviaCoda(env, max)`: conta gli inviti con `inviato` nelle ultime 24 ore; se sono meno di 90 prende i
  più vecchi `in_coda` fino al margine, genera il token, chiama Resend e aggiorna la riga. Ricontrolla prima di
  ogni invio che il socio sia ancora attivo e "Mai entrato"; se no, annulla l'invito.
- Al massimo 25 email per esecuzione (`PER_GIRO`), con una pausa di 600 ms tra due invii: il piano gratuito dei
  Workers ammette 50 sottorichieste per esecuzione e Resend poche richieste al secondo. Un 429 o un errore 5xx
  ferma il giro; il resto aspetta il cron successivo.
- Chiamata subito dopo i due pulsanti (dentro `waitUntil` per il pulsante "a tutti", per non far aspettare il
  browser) e a ogni cron orario, accanto alla sincronizzazione.
- Resend: `POST https://api.resend.com/emails` con `Authorization: Bearer RESEND_API_KEY`, header
  `Idempotency-Key: invito-<id>` (Resend non spedisce due volte la stessa email se una richiesta viene ripetuta),
  testo semplice + HTML minimale, `reply_to` alla casella dell'associazione (`trequintitrekking@gmail.com`, o il
  secret `EMAIL_RISPONDI_A`). Errore → `tentativi + 1`, la riga
  resta `in_coda` fino al terzo tentativo, poi `errore`.
- Due cron sovrapposti: l'aggiornamento della riga usa `WHERE id = ? AND stato = 'in_coda'` e si invia solo se ha
  cambiato una riga (la riga passa prima a `inviato` con il token, poi parte la chiamata; se la chiamata fallisce
  torna `in_coda`).

## Testo dell'email

Oggetto "Il tuo accesso all'area soci di Tre Quinti Trekking". Saluto con il nome, cosa si trova nell'area soci,
pulsante/link "Crea il tuo accesso", scadenza ("il link vale 7 giorni e si può usare una volta sola"), "se non sei
socio o non ti aspettavi questa email, ignorala". Nessun altro dato personale. Grafica come `DESIGN.md` (bordeaux
#730B2D), senza immagini esterne.

## Pagina `/primo-accesso`

- Il token sta nella query (`/primo-accesso?t=<token>`), non nel frammento: durante la prova la pagina "Vetta in
  costruzione" riporta dopo la parola segreta a percorso e query, mentre un frammento andrebbe perso. La pagina toglie
  subito il token dall'indirizzo (resta solo in memoria) e il Referer verso altri siti porta solo l'origine
  (`strict-origin-when-cross-origin`). Il token può comparire nei log del Worker: vale 7 giorni, una volta sola, e i
  log li vede solo chi amministra l'account Cloudflare.
- La pagina manda il token a `POST /api/primo-accesso/verifica` → `{ nome, email }` se valido, altrimenti un codice
  (`scaduto`, `usato`, `non-valido`, `ha-gia-accesso`) con un testo chiaro e il link per entrare o per chiedere un
  nuovo invito al direttivo. La verifica imposta il cookie firmato `tq_invito` (15 minuti, `HttpOnly`) con l'id
  dell'invito, usato solo dal flusso Google.
- **Password**: `POST /api/primo-accesso` con token e password (≥ 10 caratteri). In un batch: hash nuovo,
  `ha_password = 1`, `cambio_password = 0`, invito `usato`, sessioni vecchie chiuse; poi `creaSessione(…, 'password')`.
- **Google**: link a `/api/auth/google?scopo=invito`. Al ritorno, se `tq_invito` è valido e l'invito è ancora
  usabile, l'account Google viene collegato a quel socio anche se l'email Google è diversa (il link nell'email prova
  che la casella è sua, come "Collega Google" dal Profilo). Se quell'account Google è già collegato a un altro socio:
  esito `google-gia-usato`, invito ancora valido. Poi come oggi: `cambio_password = 0`, `ha_password = 0`, invito
  `usato`, sessione `google`.
- Limiti: verifica e uso del token rispettano il limite tentativi già usato dal login (per IP); il token da 256 bit
  non è indovinabile.

## API del direttivo

- `POST /api/admin/soci/:id/invito` → `{ ok, stato }` (`inviato` o `in_coda` se il limite del giorno è finito).
  409 se il socio ha già un accesso; 503 "Invio email non configurato" senza `RESEND_API_KEY`.
- `GET /api/admin/inviti/tutti` → `{ quanti, oggi, configurato }` per la conferma.
- `POST /api/admin/inviti/tutti` → mette in coda e risponde `{ in_coda }`.
- `GET /api/admin/soci` aggiunge per ogni socio `invito_stato` (con `scaduto` calcolato) e `invito_data` dell'ultimo
  invito; l'elenco resta un array.
- `GET /api/admin/inviti` → `{ configurato, in_coda, inviati_24h, errori, limite, da_invitare }`.
- Approvazione di una richiesta e aggiunta a mano restituiscono anche l'`id` del socio, per il pulsante nel riquadro
  delle credenziali.

## Interfaccia del pannello

- Colonna "Accesso": per i "Mai entrato" pulsante piccolo "Invia email" / "Reinvia" e sotto lo stato ("in coda",
  "inviata il 12/12", "errore").
- Sopra la tabella, vicino ai conteggi: "Invia a tutti i soci in regola mai entrati (N)". Conferma con il numero e,
  se N supera il margine del giorno, la frase "ne partono X oggi, le altre nei prossimi giorni".
- Dopo l'approvazione di una richiesta senza Google: pulsante "Invia email primo accesso" accanto a quelli esistenti.

## Pulizia

La pulizia giornaliera cancella gli inviti `usato`, `annullato`, `errore` o scaduti creati da più di 12 mesi.

## Test

- API (`tests/api/`): invio singolo con `fetch` di Resend finto (corpo, header, idempotenza), 503 senza chiave,
  409 per chi ha già un accesso, reinvio che annulla il precedente, coda oltre il limite, verifica e uso del token
  (scaduto, usato, socio disattivato, socio che nel frattempo è entrato con Google), password corta, collegamento
  Google con email diversa e con account già usato.
- e2e: pulsante nel pannello (anteprima/locale senza Resend reale) e pagina `/primo-accesso` con un token creato dal
  test.
