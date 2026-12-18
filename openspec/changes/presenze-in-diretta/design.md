## Context

- La card "Presenze al ritrovo" (`PresenzeRitrovo` in `src/app/pagine/area/SenzaRete.tsx`, change uscita-senza-rete)
  legge `GET /api/admin/presenze-oggi` (solo id, nome e presenza degli iscritti con il posto alle uscite di oggi),
  ne tiene una copia del giorno sul telefono (`apiDelGiorno`, `aggiornaCopiaDelGiorno`) e manda ogni tocco dalla coda
  senza rete (`src/app/pwa/coda.ts`, chiave `presenza:<iscrizione>`) a `POST /api/admin/iscrizioni/:id/direttivo`.
- Il registro presenze (change registro-presenze) parte da tutti presenti (`iscrizioni.assente = 0`); "Presenze a
  posto" scrive chi ha controllato e, se collegato, il foglio Wrapped.
- C'è già un Durable Object con WebSocket in ibernazione, `PartitaQuiz` (`src/worker/quiz/partita.ts`): il Worker
  controlla ruolo e origine, poi passa la richiesta all'oggetto con intestazioni interne.
- Dopo ogni modifica riuscita sotto `/api/admin/` partono la copia sui fogli della vecchia app (`SENZA_COPIA` in
  `src/worker/index.ts`) e l'allineamento dei fogli delle uscite (`usciteToccate` in `src/worker/fogli-uscite.ts`).
- Ogni Worker Preview delle PR crea i suoi namespace di Durable Object; il limite del piano gratuito è 100 per
  account e il workflow Anteprima cancella le Preview delle PR chiuse (change anteprime-pulite).

## Goals / Non-Goals

**Goals:** chi del direttivo è al ritrovo vede in diretta chi è arrivato e chi c'è con lui; i tocchi fatti
senza rete non si perdono e non sovrascrivono tocchi più nuovi; il registro cambia solo con "Partiamo"; nessun dato
dei soci in più fuori dal database; piano gratuito.

**Non-Goals:** ritardi (Matteo: interessa solo chi c'è e chi no), vista o messaggi per i soci, notifiche push, diretta nel registro completo, posizione dei partecipanti.

## Decisions

1. **Un Durable Object per uscita**, classe `PresenzeUscita`, nome `uscita-<id>`, binding `PRESENZE`, classe SQLite
   (l'unica ammessa nel piano gratuito), migrazione `v2` in `wrangler.jsonc` per produzione e anteprima e binding
   anche nel blocco `previews`. Stato in un'unica chiave `stato`:
   `{ data, arrivi: { [iscrizione]: { arrivato, da, quando } }, partiti }`.
   `da` è il nome di chi ha segnato (membro del direttivo), `quando` l'ora del tocco in millisecondi. Nessun nome di
   iscritti: la card li ha già da `presenze-oggi`. Il Worker passa sempre la data di oggi (`oggiRoma()`): se è
   diversa da quella salvata lo stato riparte da zero. Alla prima scrittura l'oggetto fissa un allarme alle 02:00 UTC
   del giorno dopo (le 3 o le 4 italiane) che cancella tutto e chiude i collegamenti.
   Alternativa scartata: colonne nuove in `iscrizioni`. Servirebbe una migrazione, gli arrivi resterebbero nel
   database oltre il giorno e ogni tocco farebbe ripartire la copia sui fogli.
   Alternativa scartata: riusare la classe del quiz per non occupare un namespace in più. Due cose diverse nella
   stessa classe complicano entrambe, e con la pulizia delle Preview il margine è ampio.

2. **Il WebSocket serve solo a ricevere.** Le modifiche passano da `POST /api/admin/eventi/:id/arrivi`
   (`{ iscrizione, arrivato, quando }`) e `POST /api/admin/eventi/:id/partiamo` (`{ quando }`), che ereditano
   sessione, ruolo, CSRF e limiti degli input, e che la coda senza rete sa già mandare. Il Worker controlla che la
   funzione sia accesa, che l'uscita sia di oggi, pubblicata e non annullata, e che l'iscrizione abbia il posto in
   quell'uscita, poi chiama l'oggetto via RPC (`segna`, `parti`, `stato`). L'oggetto salva e manda a ogni
   collegamento lo stato completo (pochi KB al massimo): nessuna logica di differenze sul telefono, e chi si
   ricollega riceve tutto. `webSocketMessage` ignora tutto; `setWebSocketAutoResponse('ping' -> 'pong')` risponde al
   segnale di vita senza svegliare l'oggetto.

3. **Apertura del WebSocket**: `GET /api/admin/eventi/:id/diretta` con `Upgrade: websocket`. Passa dal controllo del
   ruolo di `/api/admin/*`; in più `Origin` deve essere quella del sito (un WebSocket non ha CORS: senza questo
   controllo una pagina di un altro sito potrebbe aprirlo con i cookie del direttivo). Il Worker passa all'oggetto id
   e nome del membro con intestazioni interne che toglie prima da quelle del browser. Il nome serve per "Con te
   ora": l'oggetto lo legge dagli attachment dei WebSocket aperti, senza doppioni.

4. **Conflitti**: le regole pure sono in `src/shared/diretta.ts` (testate). Per ogni iscritto vince il tocco con
   `quando` più alto; `quando` nel futuro diventa l'ora del server. Dopo "Partiamo" gli arrivi non cambiano più
   (409 con il rimando al registro completo): un tocco senza rete che arriva tardi finisce tra le modifiche rifiutate
   della coda, con il motivo.

5. **Partiamo**: l'oggetto segna `partiti` (solo la prima volta) e restituisce gli arrivi congelati; il Worker poi
   scrive nel registro, in un batch, `assente = 0` per gli arrivati e `assente = 1` per gli altri iscritti con il posto,
   più la voce di registro. Ripetere la chiamata riscrive gli stessi valori: se il database fallisce a metà, il tocco
   resta in coda e il secondo invio completa. "Presenze a posto" non cambia.

6. **Fogli**: gli arrivi non toccano il database, quindi `/api/admin/eventi/:id/arrivi` si aggiunge a `SENZA_COPIA` e
   `usciteToccate` restituisce `null`. "Partiamo" cambia le presenze e segue la regola di oggi.

7. **`presenze-oggi`** con la funzione accesa aggiunge a ogni uscita `diretta` (stato dell'oggetto, senza
   `collegati`), così la card si apre già con gli arrivi e la copia del giorno li conserva per l'uso senza rete.

8. **Il telefono** (`src/app/pagine/area/PresenzeDiretta.tsx`, caricato con `lazy()` solo se la funzione è accesa e
   ci sono uscite oggi). Un hook apre il WebSocket, manda `ping` ogni 25 secondi, si ricollega con attese crescenti
   (1, 2, 5, 10, 20 s) e subito al ritorno della rete o della pagina in primo piano. Ogni stato ricevuto aggiorna la
   cache di React Query e la copia del giorno. A schermo: stato del server, sopra le azioni ancora in coda (chiave
   `arrivo:<iscrizione>`, etichetta "da inviare"), sopra i tocchi appena fatti. "Ci sono tutti" fa vibrare una volta
   per uscita (`navigator.vibrate`, segno in `sessionStorage`). "Partiamo" usa `useConferma` con l'elenco dei non
   arrivati. Il pallino del collegamento ha testo, non solo colore.

9. **Interruttore** `presenze_diretta` in `src/shared/funzioni.ts`, acceso di partenza, che vale con
   `uscita_offline` accesa. Spento: card di oggi, rotte nuove con 404, nessun `diretta` in `presenze-oggi`.

10. **Anteprima con dati finti**: `src/app/anteprima/server.ts` gestisce `arrivi`, `partiamo` e `diretta` in
    memoria; il WebSocket non c'è e la card mostra "Non in diretta" con i dati che ha.

## Risks / Trade-offs

- [Più namespace di Durable Object per anteprima] -> due per Preview invece di uno; con la pulizia delle Preview
  chiuse servono più di 45 PR aperte insieme per arrivare al limite. Documentato in `docs/contributi-e-segreti.md`.
- [Orologi dei telefoni sbagliati] -> l'ora del tocco viene dal telefono; un orologio molto avanti vincerebbe
  sempre. Si limita all'ora del server, quindi al peggio vale come un tocco fatto adesso.
- [Collegamenti lasciati aperti] -> con l'ibernazione non costano tempo di calcolo; l'allarme notturno li chiude.
- [Durable Object non raggiungibile] -> `presenze-oggi` restituisce le uscite senza `diretta` e la card mostra
  "Non in diretta"; i tocchi restano in coda e ripartono.

## Migration Plan

Nessuna migrazione del database. La migrazione `v2` dei Durable Object si applica da sola con la pubblicazione
(produzione) e con l'anteprima. Per tornare indietro basta spegnere "Presenze in diretta".
