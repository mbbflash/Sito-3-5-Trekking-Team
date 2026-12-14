## Context

`VistaPagina` mette un gestore `onClick` su tutta la pagina: i link scritti nei testi (`[parole](/pagina)`) vengono
aperti con `navigate()` di React Router invece di ricaricare il sito. Il controllo era solo "inizia con `/`", quindi
prendeva anche i link verso il server. Il blocco `adesione` mostra `ModuloAdesione` dentro la stessa pagina, con il
pulsante `<a href="/api/auth/google?scopo=adesione">`: il clic finiva al router, che mostra `NonTrovata`.

Il service worker (`src/app/pwa/sw.ts`) esclude già `/api/` dalla regola delle pagine, ma la regola delle API
(`apiConCopia`) prende ogni GET verso `/api/`, navigazioni comprese.

## Goals / Non-Goals

**Goals:** ogni link verso il server fa una navigazione completa; l'accesso con Google parte dal Worker da qualunque
pagina.

**Non-Goals:** cambiare il percorso OAuth, il modulo di adesione o il comportamento dei link verso le pagine dell'app.

## Decisions

- Funzione `paginaDellApp(href)` in `BlocchiSito.tsx`: vero solo per indirizzi dello stesso sito che non iniziano con
  `/api/`, `/foto/`, `/quiz` e non finiscono con un'estensione. È la stessa regola che il service worker usa per le
  pagine (`paginaDelSito`), più il quiz, che ha una sua pagina servita dal Worker. Alternativa scartata: fermare la
  propagazione del clic solo nel pulsante Google; lascerebbe aperto il problema per altri link (per esempio
  `/calendario.ics` scritto in una pagina).
- Nel service worker la regola delle API vale solo per le richieste che non sono navigazioni
  (`request.mode !== 'navigate'`): una navigazione verso `/api/` non ha regole e va in rete come senza service worker.
  Prima il rimando funzionava comunque (risposta `opaqueredirect`), ma passava da `apiConCopia`, che non serve a nulla
  per un rimando.

## Risks / Trade-offs

- Un link scritto in una pagina verso un indirizzo con estensione che fosse una pagina dell'app non esiste oggi: le
  pagine dell'app non hanno estensioni. Nessun rischio pratico.
- Le navigazioni verso `/api/` senza rete mostrano l'errore del browser invece del JSON "Serve la connessione": sono
  link di accesso, che senza rete non potrebbero comunque funzionare.

## Migration Plan

Nessuna migrazione: basta la pubblicazione. Il nuovo `sw.js` arriva con l'avviso "Nuova versione disponibile"; il
problema del clic invece si risolve appena la pagina carica il nuovo codice.
