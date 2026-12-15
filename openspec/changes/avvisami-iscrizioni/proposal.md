## Why

Per le uscite più richieste i posti finiscono in poche ore e chi non guarda il sito al momento giusto resta fuori.
Oggi un'uscita è aperta alle iscrizioni appena il direttivo la pubblica: non esiste un'ora di apertura annunciata, e
quindi nemmeno un modo per farsi avvisare. Proposta 6 ("Avvisami quando aprono") della pagina "Migliorie per l'area
soci", scelta da Matteo il 15 dicembre 2026.

## What Changes

- Campo nuovo e facoltativo "Iscrizioni aperte dal" (giorno e ora, ora italiana) nel passo "Iscrizioni" del
  percorso dell'uscita. Vuoto = come oggi, aperte subito.
- Prima di quell'ora il sito **rifiuta le iscrizioni** di soci e ospiti con "Le iscrizioni aprono …", e al posto di
  "Iscriviti" mostra "Iscrizioni dal giovedì 18 dicembre alle 20:00" nell'elenco pubblico, nell'area soci e nella
  pagina dell'evento. La scadenza resta com'è.
- Per i soci entrati, accanto all'avviso, il pulsante "Avvisami" (e "Non avvisarmi più" per toglierlo). Il giro
  orario manda **una sola email** nell'ora prima dell'apertura ("aprono oggi alle 20:00", con il link per iscriversi),
  così il ritardo del giro orario non fa arrivare tardi chi l'ha chiesta. Se il giro è saltato, l'email parte appena
  possibile dopo l'apertura dicendo che sono aperte.
- Se il direttivo sposta più avanti l'apertura dopo che le email sono partite, chi aveva chiesto l'avviso lo riceve
  di nuovo per la nuova ora.
- Interruttore "Avvisami all'apertura delle iscrizioni" in "Funzioni del sito" (acceso di partenza). Spento, il
  pulsante sparisce e non partono email; l'ora di apertura continua a valere.
- Resta fuori: avvisi per altri eventi (nuovi eventi in calendario, posti liberati: c'è già la lista d'attesa),
  notifiche push, avviso agli ospiti non soci.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `iscrizioni-uscite`: ora di apertura delle iscrizioni e avviso via email.
- `gestione-direttivo`: campo "Iscrizioni aperte dal" nel percorso dell'uscita.
- `privacy`: richieste di avviso nell'informativa, nello scarico dei propri dati e nella pulizia.

## Impact

- **Schema del database** (zona sensibile, prevista da questa change): colonna `eventi.iscrizioni_dal` e tabella
  `avvisami` in `schema.sql`, migrazione nuova col primo numero libero su `main` al merge.
- Worker: controllo dell'apertura in `POST /api/eventi/:id/iscrivi` e `POST /api/eventi/:id/ospite`, campo in
  `/api/eventi` e nel salvataggio del pannello, rotte `GET /api/mie/avvisami`, `POST`/`DELETE
  /api/eventi/:id/avvisami`, invio nel giro orario dentro `emailNelGiro` e nel limite di 400 email in 24 ore, pulizia
  giornaliera, scarico dei propri dati.
- Frontend: elenco pubblico, area soci, pagina dell'evento, cartello in home, percorso dell'uscita, server finto.
- **Dati personali**: per ogni richiesta solo socio ed evento, cancellati il giorno dopo l'uscita. L'email va
  all'indirizzo del socio già noto. Nessun cambio a login, permessi, workflow o Cloudflare. Nessuna dipendenza. Piano
  gratuito: una riga per richiesta; le email passano dai limiti già esistenti (al massimo 30 per giro, 50
  sottorichieste per esecuzione, 400 in 24 ore).
