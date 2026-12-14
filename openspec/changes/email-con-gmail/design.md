# Design

## Token

`tokenGoogle` di `src/worker/foglio.ts` accetta due opzioni: `scope` (predefinito quello dei fogli) e `sub`, l'utente
Workspace da impersonare. Il JWT firmato RS256 con la chiave PKCS#8 dell'account di servizio porta `sub` solo per
Gmail. Il token vale un'ora: `src/worker/lib/email.ts` lo tiene in memoria per l'isolate fino a 5 minuti prima della
scadenza, così un giro della coda fa una sola richiesta a `oauth2.googleapis.com`.

Configurazione letta dai secret:

| Secret | Obbligatorio | Uso |
|---|---|---|
| `GMAIL_UTENTE` | sì, accende l'invio | utente Workspace da cui partono le email (`sub` del JWT) |
| `GMAIL_SA_EMAIL`, `GMAIL_SA_KEY` | no | account di servizio dedicato; se mancano si usano `GOOGLE_SA_EMAIL` e `GOOGLE_SA_KEY` |
| `EMAIL_MITTENTE` | no | intestazione From; predefinito `Tre Quinti Trekking <GMAIL_UTENTE>` |
| `EMAIL_RISPONDI_A` | no | Reply-To; predefinito `trequintitrekking@gmail.com` |

`emailConfigurata` è vera solo con `GMAIL_UTENTE` e una coppia email e chiave dell'account di servizio. Non basta la
coppia dei fogli, già presente in produzione: altrimenti il pannello direbbe "configurato" prima della delega.

## Messaggio

`POST https://gmail.googleapis.com/gmail/v1/users/me/messages/send` con `{ raw }`, dove `raw` è il messaggio MIME in
base64url:

- `multipart/alternative` con parte `text/plain` e parte `text/html`, entrambe UTF-8 in base64 a righe di 76;
- `Subject` e nome del mittente codificati RFC 2047 (`=?UTF-8?B?...?=`) perché contengono accenti e apostrofi;
- `To`, `From`, `Reply-To`, `Date`, `Message-ID` sul dominio del mittente, `MIME-Version`;
- intestazioni ripulite da `\r` e `\n`, per non permettere di aggiungerne altre.

Gmail accetta come From l'indirizzo dell'utente o un suo alias "Invia messaggi come"; con un indirizzo diverso lo
sostituirebbe con quello principale. Per questo il predefinito è l'indirizzo di `GMAIL_UTENTE`.

## Esiti ed errori

- 2xx: inviata.
- Token rifiutato (delega mancante, chiave sbagliata, utente inesistente): codice `token-<stato>`, `riprova` vera,
  così il giro si ferma e l'invito torna in coda; dopo 3 tentativi resta "non partita".
- 429 o 5xx dall'API: `riprova` vera, il resto della coda aspetta il giro successivo.
- Altri 4xx: codice `http-<stato>`, ritento normale fino a 3 volte.

Gmail non ha una chiave di idempotenza come Resend. Il doppio invio resta evitato come prima: la riga passa a
`inviato` prima della chiamata e due esecuzioni insieme non prendono lo stesso invito. Una risposta persa dopo un
invio riuscito può portare, al ritento, a una seconda email con un link nuovo; il primo link smette di valere.

## Limiti

- `LIMITE_24H` 400 (Workspace: 2.000 al giorno per utente, 500 in prova; anche le email scritte a mano da quella
  casella contano).
- `PER_GIRO` 25 e pausa di 600 ms tra due email: l'API Gmail accetta circa 2 invii al secondo per utente (250 unità
  al secondo, 100 per invio) e il piano gratuito dei Workers 50 sottorichieste per esecuzione.

## Test

`tests/api/inviti.test.ts` simula con un `fetch` finto il token di Google (controlla `sub`, scope e firma del JWT
con la chiave pubblica di prova) e l'API Gmail (decodifica il MIME e verifica destinatario, mittente, risposte,
oggetto e link). Test nuovi: token rifiutato, account di servizio dedicato che prevale, niente invio senza
`GMAIL_UTENTE`.
