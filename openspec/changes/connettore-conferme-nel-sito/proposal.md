# Proposal

## Why

Il connettore per assistenti AI chiede due tipi di consenso: un codice in chat per le azioni importanti e un link nel sito
per quelle irreversibili. Il link è il consenso più forte, perché lo può premere solo la persona. Alcune azioni che oggi
stanno tra le importanti hanno effetti fuori dal sito, che non si riportano indietro correggendo un dato: un accesso
dato, un pagamento sul conto sbagliato, un'email partita, un contatto uscito. Anche per queste serve il link.

## What Changes

- Conferma nel sito, come le irreversibili, per: creare un socio, aggiungere o cambiare l'email di un socio, cambiare il
  conto PayPal, leggere i contatti.
- Conferma nel sito per modificare un evento, rimandarlo o rimetterlo in programma quando parte un'email agli iscritti o
  alla lista d'attesa. Se non parte nessuna email resta il codice in chat.
- Email e unione di chi ha il ruolo Direttivo si fanno solo dal pannello.
- Il riepilogo dell'unione dice ruoli e stato delle due persone; la pagina di conferma mostra anche le email.
- I contatti già salvati nel sito non compaiono più nei riepiloghi in chat, solo nella pagina di conferma o nel pannello.
- Dei contatti degli iscritti l'assistente riceve nome, email e telefono, cioè quello che dice il riepilogo.
- Se i dati cambiano tra il riepilogo e la conferma, l'azione non parte e va preparata di nuovo.
- Gli altri del direttivo ricevono l'email di avviso anche per i cambi di accessi e del conto PayPal.

Tutte le altre azioni importanti (pubblicare un evento, approvare un'adesione, registrare un rinnovo, avvisi, menu,
funzioni del sito...) restano con l'anteprima e il codice, e quelle di tutti i giorni partono subito come oggi.

**Zone sensibili**: schema del database (colonna nuova con la sua migrazione), permessi del connettore, dati dei soci.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `connettore-mcp`: conferma nel sito per accessi, soldi, email e contatti; accessi del direttivo esclusi; riepiloghi
  senza contatti; riepilogo ricontrollato alla conferma.

## Impact

`src/worker/mcp/` (tipi, esecuzione, conferme, letture, scritture, guide), `schema.sql`,
`migrations/0034_conferme_da_ritirare.sql`, pagine `/area/conferma/:codice` e `/area/collega`, server finto
dell'anteprima, `docs/connettore-mcp.md`, `docs/api.md`, `docs/database.md`, `README.md`. Nessuna dipendenza nuova, piano
gratuito non toccato.
