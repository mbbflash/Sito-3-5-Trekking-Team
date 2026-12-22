# Design

## Cosa chiude ogni azione

| Azione | Dispositivi | Google | Inviti | Assistenti AI | Link del calendario | Password |
|---|---|---|---|---|---|---|
| Nuova password (direttivo) | tutti | toglie | annulla | toglie | nuovo | temporanea |
| Rimuovi Google (direttivo) | tutti | toglie | annulla | toglie | resta | temporanea |
| Disattiva (pannello o foglio) | tutti | resta | annulla | toglie | già fermo | resta |
| Ruolo Direttivo dato o tolto | tutti | resta | resta | toglie | resta | resta |
| Email secondaria tolta | tutti | quello con quell'email | annulla | toglie | resta | nuova se era temporanea |
| Email principale cambiata | resta | resta | annulla | resta | resta | resta |
| Primo accesso | tutti | resta | annulla gli altri | toglie | resta | scelta |
| Cambio password (Profilo) | altri | a scelta | annulla | toglie | a scelta | nuova |
| Esci dagli altri dispositivi | altri | a scelta | resta | toglie | resta | resta |
| Scollega Google (Profilo) | altri | toglie | annulla | resta | resta | resta |

`chiudiAccessi()` restituisce istruzioni D1 da mettere nella batch della modifica. Per gli assistenti basta togliere la
riga di `collegamenti_connettore`, riletta a ogni chiamata; quando la persona ricollega la stessa app, la libreria OAuth
revoca i permessi di prima (`revokeExistingGrants`).

## Google non torna da solo

Il collegamento automatico per email è comodo la prima volta, ma dopo una rimozione voluta la annullerebbe.
`utenti.google_auto` passa a 0 quando si toglie un account Google e torna a 1 collegandolo dal Profilo o con un invito.
Alternativa scartata: ricordare gli account tolti, che lascerebbe dati di account non più collegati.

## Ricontrollo al momento di scrivere

`batchSe(db, condizione, istruzioni)` mette come prima istruzione una lettura che va in errore se la condizione è falsa. In
D1 un errore annulla tutto il batch, quindi o cambia tutto o niente. Lo usano login, primo accesso, cambio password,
collegamento di Google e modifica del socio. Alternativa scartata: `WHERE` su ogni istruzione, facile da dimenticare.

La modifica del socio scrive solo i campi arrivati.

## Interfaccia

Guide web moderne: `forms` e `accessibility` (fieldset con legend, caselle native con etichetta cliccabile, niente invio
automatico). Le scelte stanno nel modulo della password e nella finestra di conferma che c'è già; stile `scelta-unione`
esistente.

## Effetti al rilascio

Nessuno viene fatto uscire dalla pubblicazione. Gli assistenti già collegati restano.
