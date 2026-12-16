## Why

La revisione completa del codice del 16 dicembre 2026 ha trovato alcuni punti deboli negli accessi. Il più serio:
tutti i valori firmati (cookie dell'accesso Google, invito, quiz, link di cancellazione) usano la stessa chiave
senza dire a cosa servono, quindi il cookie nato per collegare Google vale anche come "accesso Google recente" e
permette, a chi ha rubato una sessione, di impostare una password e tenersi l'account. Altri punti: il limite ai
tentativi di login si aggira con richieste in parallelo o cambiando IP, un membro del direttivo si può disattivare
mandando `attivo: false`, "Unisci" sposta le sessioni dell'altra riga e perde rinnovi e diario, e le azioni del
direttivo sugli accessi non lasciano traccia nel registro. Matteo ha chiesto di correggere tutto ("falli tutti").

## What Changes

- **Valori firmati con scopo**: `firma()` e `verifica()` chiedono lo scopo (`oauth`, `recente`, `adesione`,
  `invito`, `disdici`, `quiz`), che sta dentro il contenuto firmato; un valore si accetta solo per il suo scopo.
  I link di cancellazione già spediti e i cookie del quiz senza scopo restano validi fino alla loro scadenza.
- **Collegare Google** chiede una sessione nata da al massimo 15 minuti e non vale con la password temporanea;
  altrimenti si torna al Profilo con il messaggio "esci e rientra, poi riprova".
- **Password temporanea**: non fa vedere al direttivo le pagine nascoste.
- **Login**: ogni tentativo si conta prima di provare la password con un solo comando (niente richieste in
  parallelo oltre il limite); oltre a IP+email (8 ogni 15 minuti, IPv6 raggruppati per /64) c'è un limite di 30
  tentativi l'ora per la sola email. Password oltre 200 caratteri rifiutate prima dell'hash (login, cambio, setup).
- **Cookie doppi**: due cookie con lo stesso nome nella richiesta valgono come nessuno (difesa dai cookie impostati
  da un sottodominio).
- **CSRF**: senza intestazione Origin si rifiuta una richiesta che il browser segna come `Sec-Fetch-Site`
  diverso da `same-origin` o `none`.
- **Turnstile**: un 4xx o 429 del servizio vale come verifica rifiutata, non come servizio irraggiungibile.
- **Primo avvio**: codice confrontato a tempo costante, un solo direttivo anche con due richieste insieme.
- **Direttivo**: nessuno si disattiva da solo, qualunque valore "falso" arrivi; deve restare almeno un membro del
  direttivo attivo; la disattivazione chiude sempre le sessioni.
- **Unisci**: le sessioni dell'altra riga si chiudono invece di passare alla riga unita; diario, voti alle idee,
  scheda, solleciti e rinnovi passano alla persona unita invece di sparire.
- **Registro**: nuova password, Google tolto, ruolo Direttivo dato o tolto, disattivazione o riattivazione e
  unione finiscono nel registro (azione `account`), con il nome del socio e mai la password.
- **Password temporanee** estratte in modo uniforme (prima alcune lettere uscivano più spesso).

## Capabilities

### Modified Capabilities

- `autenticazione`: limite tentativi, valori firmati con scopo, collegamento Google, cookie doppi, lunghezza
  massima della password, primo avvio.
- `piattaforma-sicurezza`: protezione CSRF senza Origin, risposte di errore di Turnstile.
- `gestione-direttivo`: almeno un direttivo attivo, unione di due righe.
- `registro-direttivo`: modifiche agli accessi nel registro.

## Impact

- Zone sensibili previste da questa change: login, sessioni, password, ruoli e permessi; intestazioni e controlli
  CSRF. Nessuna modifica allo schema del database, nessuna dipendenza nuova.
- Chi è a metà di un accesso con Google nel momento della pubblicazione deve ricominciarlo (i cookie durano 10-15
  minuti).
- La voce `account` del registro compare con il suo nome tecnico finché la scheda Registro non le dà un'etichetta
  (gruppo di correzioni dell'interfaccia).
