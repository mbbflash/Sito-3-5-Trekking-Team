# Design

## Dove

Nel riquadro "Email di primo accesso" di Direttivo > Soci, che già dice se l'invio è configurato: chi controlla le
email va lì. Il modulo resta visibile anche senza configurazione, con il pulsante disattivato, come "Invia a tutti".

## Rotta

`POST /api/admin/email-prova` con corpo `{ "a": "indirizzo" }`.

- Senza configurazione: 503 con il messaggio già usato dagli inviti.
- Indirizzo non valido: 400.
- Più di 10 prove in 15 minuti dallo stesso membro del direttivo: 429. Il conteggio usa `tentativi_login` con la
  chiave `email-prova|<id>` e le funzioni `puoProvare`/`registraFallimento` già esistenti (ogni prova conta, riuscita
  o no).
- Altrimenti invio immediato con `inviaEmail` e risposta `200` con `EsitoEmailProva`:
  `{ ok: true }` oppure `{ ok: false, codice, dettaglio, suggerimento }`. Un invio non riuscito non è un errore
  HTTP del sito: la richiesta è andata a buon fine e l'esito descrive cosa ha detto Google.

## Dettaglio dell'errore

- `ErroreTokenGoogle` conserva, oltre allo stato HTTP, i campi `error` ed `error_description` della risposta di
  `oauth2.googleapis.com/token` (testo di Google, senza segreti; tagliato a 300 caratteri).
- `inviaEmail` aggiunge un `dettaglio` facoltativo all'esito non riuscito: per il token il testo sopra, per Gmail
  `error.message` della risposta JSON. Gli inviti continuano a salvare solo il `codice`, come oggi.
- Suggerimenti in base al codice:
  - `token-401` o `token-400` con `unauthorized_client`: delega a livello di dominio mancante o con scope diverso da
    `gmail.send`, oppure ID client sbagliato nell'admin Workspace.
  - `token-400` con `invalid_grant`: `GMAIL_UTENTE` inesistente nel Workspace o chiave dell'account di servizio
    revocata.
  - `http-400` / `http-403`: API Gmail non attiva nel progetto Google Cloud, mittente non autorizzato
    (`EMAIL_MITTENTE` deve essere l'utente o un suo alias) o Gmail non attivo per l'utente.
  - `rete`: Google non raggiungibile, riprovare.

## Testo dell'email

Breve, testo e HTML con lo stesso stile delle altre: dice che è una prova partita dal pannello del direttivo, con
data e ora di Roma, e che non serve rispondere. Non contiene il nome di chi l'ha mandata.

## Chiave non leggibile (dopo la prima prova sulla beta)

Sulla beta la prova rispondeva "Codice: rete" anche se Google non era mai stato chiamato: `inviaEmail` metteva sotto
`rete` ogni eccezione diversa da `ErroreTokenGoogle`, compresa la lettura della chiave (`atob` o `importKey`).
Ora `derDaChiave` in `src/worker/foglio.ts` legge il secret e lancia `ErroreChiaveGoogle` con un motivo in italiano
(mai il contenuto della chiave); `inviaEmail` lo riporta con il codice `chiave`. Il secret può essere la sola
`private_key`, anche tra virgolette o con i `\n` come testo, oppure l'intero file JSON (se ne prende `private_key`).
Vale anche per `GOOGLE_SA_KEY` dei fogli, che usa la stessa funzione; il solo base64 senza le righe BEGIN/END resta
accettato come prima.
