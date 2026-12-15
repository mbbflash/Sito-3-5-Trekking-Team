## Why

Nella finestra Iscritti la sezione "Comunicazioni ai partecipanti" prepara un testo (modelli Annullamento e
Informazioni utili) ma lo spedisce solo a mano: "Apri in posta" apre il programma di posta di chi è al computer con
gli indirizzi in CCN, oppure si copiano gli indirizzi. Ora che il sito manda email con Gmail (coda `avvisi_email`,
limite di 400 in 24 ore, mittente "3/5 Trekking Team", risposte a trequintitrekking@gmail.com) può spedirle lui.
Matteo vuole tenere entrambe le strade, con la differenza ben spiegata, e una conferma chiara prima dell'invio.

Explore: richiesta di Matteo del 15 dicembre 2026 con la schermata della sezione.

## What Changes

- Nella sezione "Comunicazioni ai partecipanti" un nuovo pulsante **"Invia dal sito"** accanto a "Apri in posta",
  con una riga che spiega la differenza:
  - *Apri in posta*: si apre il tuo programma di posta con gli indirizzi in CCN; parte dal tuo indirizzo, puoi
    aggiungere allegati e lo invii tu.
  - *Invia dal sito*: il sito manda un'email a ciascun partecipante da "3/5 Trekking Team"; le risposte arrivano a
    trequintitrekking@gmail.com e qui resta traccia dell'invio.
- Prima dell'invio una **finestra di conferma di livello forte** (change `conferme-azioni-irreversibili`):
  numero e nomi dei destinatari, oggetto modificabile, anteprima del testo, quando partono (subito o in parte entro
  un'ora se sono tanti o se il limite di oggi è vicino) e la spunta "Ho controllato e so che non si può annullare".
- Destinatari: gli stessi di "Copia email in CCN" (iscritti, niente lista d'attesa né disdetti), un'email per
  indirizzo anche se due iscrizioni lo condividono. Soci e ospiti.
- Con il modello **Annullamento** un avviso ricorda che segnando l'uscita come Annullata il sito manda già da solo
  l'email di annullamento, per non scriverla due volte.
- Sotto i pulsanti, l'elenco delle comunicazioni inviate dal sito per quell'uscita: quando, oggetto, chi l'ha
  mandata, quante partite, in coda o non riuscite.
- Le email partono con la coda degli avvisi: le prime subito, le altre mentre la finestra resta aperta e comunque
  entro il giro orario, dentro il limite comune di 400 in 24 ore. La stessa comunicazione (stessa uscita, stesso
  testo) non riparte se è stata inviata negli ultimi 10 minuti.
- Interruttore **"Invio dal sito delle comunicazioni ai partecipanti"** nelle Funzioni del sito (acceso di
  predefinito): spento, il pulsante sparisce e restano CCN, posta e Telegram. Se le email non sono configurate il
  pulsante è spento e lo dice.

Fuori: allegati, invio alla lista d'attesa o ai disdetti, comunicazioni a tutti i soci (non legate a un'uscita),
programmare l'invio a un'ora, risposte lette dal sito.

## Capabilities

### New Capabilities

### Modified Capabilities
- `gestione-direttivo`: "Comunicazioni ai partecipanti" con l'invio dal sito, conferma e storico.
- `privacy`: testo delle comunicazioni conservato 30 giorni.

## Impact

- Schema: tabella `comunicazioni` e colonna `avvisi_email.comunicazione_id` in `schema.sql` e in una migrazione
  nuova `migrations/NNNN_comunicazioni.sql` (primo numero libero su `main` al momento del merge, oggi 0016).
- Worker: `POST /api/admin/eventi/:id/comunicazioni`, `GET` dello storico, `POST .../comunicazioni/continua`;
  `src/worker/avvisi.ts` (tipo `comunicazione`), `src/worker/lib/email.ts` (testo e HTML), pulizia giornaliera.
- Frontend: `IscrittiDirettivo.tsx` (sezione Comunicazioni), registro `src/shared/funzioni.ts`, server finto
  dell'anteprima.
- Dati personali: nessun indirizzo copiato (si leggono all'invio come per gli altri avvisi); si salvano oggetto,
  testo e chi ha inviato, cancellati dopo 30 giorni. Riga nell'informativa privacy.
- Sicurezza: rotte solo per il direttivo, testo limitato con `testo()`, HTML dell'email con il testo escapato,
  intestazioni senza a capo (già in `messaggioMime`).
- Piano gratuito: nessun servizio nuovo; ogni richiesta resta sotto le 50 sottorichieste (15 email per volta).
