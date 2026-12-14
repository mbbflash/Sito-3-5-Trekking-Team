## Context

Le email partono con `inviaEmail` (`src/worker/lib/email.ts`, API Gmail). La change `avvisi-email-iscritti` ha
aggiunto la coda `avvisi_email` con soli riferimenti (iscrizione, uscita, tipo), spedita subito dopo la richiesta da
un middleware e il resto al cron orario, con un limite di 400 email in 24 ore condiviso con gli inviti. La disdetta
del socio cancella la riga di `iscrizioni`, e `avvisi_email` la segue con `ON DELETE CASCADE`. La richiesta di
adesione sta in `richieste`, non in `iscrizioni`.

## Goals / Non-Goals

**Goals:** ogni azione della persona su un'iscrizione o un'adesione lascia una email; l'ospite può liberare il posto
da solo; promemoria automatico il giorno prima; nessun indirizzo conservato più del necessario.

**Non-Goals:** email per le azioni del direttivo sulle iscrizioni, preferenze di ricezione, modifica dell'iscrizione
dell'ospite, inviti calendario veri (METHOD:REQUEST) che si aggiornano da soli.

## Decisions

1. **Conferma, modifica e promemoria nella coda `avvisi_email`**, con i tipi nuovi `iscrizione`, `modifica`,
   `promemoria`. Il testo si compone all'invio dai dati attuali: se nel frattempo la persona disdice, l'avviso si
   salta. Se una `iscrizione` è ancora in coda, una modifica non accoda nulla (l'email partirà già con i dati
   nuovi); due `modifica` in coda diventano una.
2. **Disdetta e adesione in una coda nuova `email_conferme`** (`id, tipo, destinatario, dati, stato, tentativi,
   errore, creato, inviato`), perché non c'è una riga di `iscrizioni` a cui appoggiarsi. `dati` è un JSON con solo
   quello che serve al testo (nome, titolo, data; per l'adesione tessera e causale). Appena l'email parte,
   `destinatario` e `dati` diventano NULL; le righe si cancellano dopo 30 giorni nella pulizia giornaliera.
   Stesse regole degli avvisi contro i doppi invii (riga presa prima della chiamata, 3 tentativi).
   Migrazione per i database esistenti: `migrations/0015_email_conferme.sql` con `CREATE TABLE IF NOT EXISTS`
   e indice su `(stato, id)`, applicata dal workflow.
3. **Invio**: chi accoda alza lo stesso segnale degli avvisi; il middleware spedisce prima `email_conferme` e poi
   `avvisi_email` nello stesso budget di 15 email; il cron orario fa lo stesso con il margine del giro. Il conteggio
   delle 24 ore somma inviti, avvisi e conferme.
4. **Link di disdetta dell'ospite**: valore firmato con `firma()` di `lib/firma.ts` contenente id dell'iscrizione ed
   email, che scade il giorno dopo l'uscita. Il link porta a `/disdici?t=...`, pagina React pubblica: legge con
   `GET /api/ospite/iscrizione?t=` titolo, data e stato e mostra il pulsante "Togli l'iscrizione", che chiama
   `POST /api/ospite/disdici` (stessa origine). Nessuna azione con la sola apertura del link, perché i filtri
   antispam aprono i link delle email. Senza chiave di firma il link non compare.
5. **Disdetta dell'ospite**: cancella la riga come la disdetta del socio, fa subentrare il primo in coda se il posto
   era valido e accoda l'email di conferma della disdetta.
6. **Promemoria**: al giro orario, quando a Roma sono almeno le 17, si accoda un `promemoria` per ogni iscritto
   (non in coda, non disdetto) delle uscite pubblicate e in programma di domani che non l'ha già avuto. Partono
   nello stesso giro e nei successivi; se l'uscita viene annullata il promemoria si salta.
7. **File `.ics`**: allegato all'email di conferma di chi è iscritto e a quella di subentro, generato con `ics()` di
   `lib/ics.ts` sulla sola uscita (stesso UID del feed pubblico, così il calendario non la duplica). Il messaggio
   diventa `multipart/mixed` con la parte `multipart/alternative` dentro.
8. **Testi**: stesso stile degli avvisi, niente trattini lunghi, pochi due punti. Il socio trova sempre il link alle
   sue uscite; l'ospite il link di disdetta.
9. **Interfaccia**: dopo l'iscrizione il messaggio aggiunge "Ti abbiamo mandato un'email di conferma." quando
   l'invio è configurato (`email: true` nella risposta). Il server finto dell'anteprima risponde alle due rotte
   nuove.

10. **Interruttori del direttivo** (regola di Matteo: ogni funzione non essenziale si accende e si spegne). Tre voci
   nel registro comune `src/shared/funzioni.ts` (change `funzioni-attivabili`), accese all'inizio: `email_conferme`
   (conferme di iscrizione, modifica, disdetta e ricevuta dell'adesione), `email_promemoria` (promemoria della sera
   prima), `email_calendario` (file `.ics` allegato). Compaiono da sole nella card "Funzioni del sito" del direttivo e
   il Worker le legge con `funzioneAccesa`. Con un interruttore spento non si accoda nulla di quel tipo; quello che è
   già in coda parte lo stesso. Nessuna migrazione: la tabella `impostazioni` esiste già.

Piano gratuito: nessun servizio nuovo; ogni richiesta resta sotto le 50 sottorichieste (al massimo 15 email più il
token), il cron usa il margine già previsto.

## Risks / Trade-offs

- Il modulo ospite e quello di adesione possono ricevere un indirizzo altrui: la persona riceve una sola email di
  conferma per azione, come succede con qualsiasi modulo di iscrizione; il campo trappola resta.
- Un'uscita con molti iscritti manda i promemoria in più giri orari (15-25 per giro): con 60 iscritti l'ultimo parte
  verso le 20.
- Se l'invio non è configurato le conferme restano in coda e scadono dopo 30 giorni, come gli avvisi.
