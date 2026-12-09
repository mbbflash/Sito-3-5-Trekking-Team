# Collegare il sito al foglio Google delle iscrizioni

Guida per chi gestisce Google e Cloudflare (change `modulo-iscrizione-integrato`). Si fa **una volta sola**, in circa 15 minuti.
Finché non è fatta, il modulo d'iscrizione del sito funziona lo stesso: le richieste restano nel sito, segnate
"da copiare", e si copiano nel foglio con il pulsante **Copia nel foglio** appena il collegamento è pronto.

## Cosa fa il sito

Ogni richiesta inviata dal sito viene aggiunta come **riga nuova** nella scheda delle risposte del foglio
"3 - Modulo Iscrizione Tre Quinti Trekking APS (Risposte)", **solo nelle colonne F–W** (da "Informazioni cronologiche"
a "Sei Maggiorenne?"), con gli stessi testi del modulo Google. Le colonne A–E del direttivo (numero, metodo di pagamento,
pagamento ricevuto, tessera consegnata, bonifici AICS) non vengono toccate.

Prima di scrivere il sito controlla l'intestazione: se una colonna è stata spostata o rinominata non scrive nulla e
segna la richiesta con l'errore "intestazione del foglio cambiata". In quel caso basta rimettere le colonne come prima
(o aggiornare `INTESTAZIONE_ATTESA` in `src/worker/foglio.ts` con una change).

## 1. Creare l'account di servizio Google (gratis)

1. Accedi a <https://console.cloud.google.com/> con l'account **trequintitrekking@gmail.com**.
2. In alto, **Seleziona un progetto → Nuovo progetto**, nome `sito-tre-quinti`, **Crea**.
3. Menu ☰ → **API e servizi → Libreria**, cerca **Google Sheets API** → **Abilita**.
4. Menu ☰ → **IAM e amministrazione → Account di servizio → Crea account di servizio**.
   Nome `sito-iscrizioni`, **Crea e continua**, nessun ruolo, **Fine**.
5. Apri l'account appena creato → scheda **Chiavi → Aggiungi chiave → Crea nuova chiave → JSON → Crea**.
   Si scarica un file `.json`: contiene la chiave privata. **Non mandarlo per email o in chat, non caricarlo su GitHub.**
6. Copia l'**email dell'account di servizio** (finisce con `@sito-tre-quinti.iam.gserviceaccount.com`).

## 2. Condividere il foglio con l'account di servizio

Nel foglio delle iscrizioni: **Condividi** → incolla l'email dell'account di servizio → ruolo **Editor** →
togli la spunta "Invia notifica" → **Condividi**. L'account può aprire solo questo foglio.

## 3. Impostare i segreti su Cloudflare

Servono quattro valori, tutti come **segreti** (mai in `wrangler.jsonc` né nei commit):

| Segreto | Dove si trova |
|---|---|
| `GOOGLE_SA_EMAIL` | campo `client_email` del file JSON |
| `GOOGLE_SA_KEY` | campo `private_key` del file JSON (tutto, da `-----BEGIN PRIVATE KEY-----` a `-----END PRIVATE KEY-----`) |
| `FOGLIO_ISCRIZIONI_ID` | nell'indirizzo del foglio, la parte tra `/d/` e `/edit` |
| `FOGLIO_ISCRIZIONI_GID` | nell'indirizzo della scheda delle risposte, il numero dopo `#gid=` |

```bash
npx wrangler secret put GOOGLE_SA_EMAIL
npx wrangler secret put GOOGLE_SA_KEY
npx wrangler secret put FOGLIO_ISCRIZIONI_ID
npx wrangler secret put FOGLIO_ISCRIZIONI_GID
```

Ogni comando chiede il valore: incollalo e premi Invio. Per `GOOGLE_SA_KEY` si può incollare la chiave così com'è
nel file JSON, anche con i `\n`.

**Anteprime delle PR**: non collegarle al foglio vero. Se si vuole provare, si usa una **copia** del foglio con dati finti
e gli stessi comandi con `--env anteprima`.

Dopo aver impostato i segreti, cancella il file JSON dal computer (se serve una chiave nuova la si crea di nuovo).

## 4. Provare

1. Sul sito compila il modulo d'iscrizione con dati di prova (per esempio il codice fiscale d'esempio
   `RSSMRA85T10A562S`) e una tua email.
2. Nel foglio deve comparire una riga nuova con le colonne F–W compilate. Poi cancella la riga di prova.
3. Nel pannello **Richieste** la richiesta di prova risulta "nel foglio ✓"; rifiutala.

## Periodo di prova e chiusura del modulo Google

Per qualche settimana possono restare attivi sia il modulo del sito sia il modulo Google: il pannello segnala con
"email ripetuta" chi li usa entrambi. Quando le righe arrivano giuste, nel modulo Google: **Risposte → Accetta risposte**
(disattiva) con un messaggio che rimanda al sito.

## Dati personali

I dati anagrafici e le ricevute restano sul sito al massimo **12 mesi** dopo l'approvazione o il rifiuto. Ogni notte
(3:30 UTC) il Worker cancella le richieste rifiutate da più di 12 mesi e, in quelle approvate da più di 12 mesi, toglie
anagrafica, telefono e ricevuta; i dati restano nel foglio, che è il registro del direttivo. Una richiesta approvata la
cui copia nel foglio non è riuscita non viene toccata finché la copia non va a buon fine (pulsante "Riprova"). Le ricevute non hanno mai un indirizzo
pubblico: le apre solo il direttivo dal pannello.
