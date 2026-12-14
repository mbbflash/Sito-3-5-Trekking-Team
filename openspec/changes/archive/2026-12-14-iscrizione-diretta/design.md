## Context

Il pulsante "Iscriviti" della pagina di un'uscita puntava a `/area`, che apre la Bacheca. L'accesso con Google torna sempre su `/area` (rotta del Worker), quindi anche un indirizzo più preciso si perdeva dopo il login.

## Goals / Non-Goals

**Goals:** dal pulsante al modulo di iscrizione in un passo, per soci e direttivo, con password o Google.
**Non-Goals:** cambiare il flusso OAuth del Worker o aggiungere un parametro di ritorno lato server (zona sensibile, non serve).

## Decisions

- **Indirizzo con parametro**: `/area/uscite?iscrivi=ID`. La scheda Uscite, quando ha uscite e iscrizioni caricate, apre il modulo e toglie il parametro dall'indirizzo, così tornare indietro non lo riapre.
- **Ritorno dopo Google nel browser**: il pulsante "Continua con Google" del login salva in `sessionStorage` la pagina dell'area soci aperta, con l'ora; l'Area, al ritorno su `/area`, la riapre se è stata salvata da meno di 10 minuti e inizia con `/area/`. Niente indirizzi esterni possibili.
- **Chi è entrato non è un ospite**: sulle pagine pubbliche il modulo ospite compare solo a chi non ha fatto l'accesso.
- **Data italiana**: le query degli elenchi ricevono `oggiRoma()` come parametro al posto di `date('now')`, che in SQLite è UTC.
