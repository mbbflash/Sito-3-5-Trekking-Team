## Why

In montagna il segnale manca proprio quando serve: al punto di ritrovo, sul sentiero, in vetta. Oggi il sito tiene
offline l'area soci e le pagine già visitate, ma la traccia GPX non si scarica senza rete, la pagina dell'evento c'è
solo se il socio l'ha aperta prima, e ogni azione (la nota del diario, le presenze segnate dal direttivo al ritrovo)
si ferma con "Serve la connessione". Proposta 3 delle idee del 17 dicembre 2026 ("Sito che funziona offline in
montagna"), scelta da Matteo con la variante che comprende le presenze del direttivo.

## What Changes

- **Uscita pronta senza rete.** Quando il socio apre l'area soci con la rete, il sito scarica da solo, per ogni
  evento a cui ha il posto nei prossimi 7 giorni, la pagina dell'evento, il file GPX della traccia, le prime foto
  della pagina e la lista dello zaino, e chiede al browser di non cancellare lo spazio del sito (archiviazione
  persistente). La scheda "Il giorno dell'uscita" dice "Pronta anche senza rete" e cosa è salvato.
- **Dove sono sul percorso.** Nella pagina dell'evento, sotto la traccia, il pulsante "Dove sono?" usa il GPS del
  telefono (che funziona anche senza segnale) e mostra la traccia disegnata dal file GPX, senza mappe esterne, con il
  proprio punto, e sul profilo altimetrico il segno "Sei qui"; sotto, km fatti, km e metri di salita che mancano e la
  distanza dalla traccia. La posizione non lascia mai il telefono.
- **Se serve aiuto.** Nella scheda del giorno: 112, contatto del giorno, e "Manda la mia posizione" che prepara un
  SMS con le coordinate (parte anche con poco segnale e senza internet), oltre alle coordinate da copiare.
- **Azioni senza rete che partono da sole.** Una coda sul dispositivo raccoglie le azioni fatte offline e le invia
  appena torna la rete: dal service worker con Background Sync dove il browser lo consente (Android), altrimenti
  dalla pagina al ritorno della rete o alla riapertura. Ogni azione ha una chiave (l'ultima vince), l'invio è
  ripetibile senza doppioni e protetto da un lucchetto tra schede e service worker. Azioni ammesse:
  - **la nota del diario** del socio, dal giorno dell'uscita;
  - **le presenze al ritrovo** del direttivo.
  Il sito mostra quante modifiche aspettano la rete, avvisa quando sono partite e, se il server ne rifiuta una,
  dice quale e perché. Chi esce dall'account con modifiche non inviate riceve prima un avviso.
- **Presenze al ritrovo in Bacheca** (direttivo). Il giorno dell'uscita una card "Presenze al ritrovo" elenca i
  nomi degli iscritti con il posto alle uscite di oggi, con l'interruttore "Presente" come nel registro. Funziona
  anche senza rete: sul telefono restano **solo i nomi** (niente telefoni, email o note), solo per le uscite del
  giorno, cancellati al logout e non più usati (e cancellati) dal giorno dopo. "Presenze a posto" resta nel registro
  completo, che serve la rete.
- Un interruttore in "Funzioni del sito": "Uscita senza rete" (acceso di partenza) per scaricamento automatico,
  "Dove sono?", "Se serve aiuto" e card delle presenze. La coda del diario segue l'interruttore del diario.

Resta fuori: mappe a tessere (OpenStreetMap vieta lo scaricamento in blocco e servirebbe un servizio esterno), disdette
e iscrizioni senza rete (una disdetta che arriva ore dopo inganna chi organizza: meglio chiamare il contatto),
gradimento offline (si vota solo dal giorno dopo), condivisione della posizione con il direttivo o tracciamento
continuo, notifiche push.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `pwa`: uscita pronta senza rete, coda delle azioni offline con invio automatico, eccezione per i nomi delle
  presenze del giorno.
- `area-soci`: "Pronta anche senza rete" e "Se serve aiuto" nella scheda del giorno; nota del diario scritta offline.
- `pagine-uscite`: "Dove sono?" nel blocco Traccia GPX.
- `gestione-direttivo`: card "Presenze al ritrovo" in Bacheca, anche senza rete.
- `privacy`: posizione solo sul telefono, nomi delle presenze sul telefono del direttivo, coda delle modifiche.

## Impact

- Worker: nuova rotta `GET /api/admin/presenze-oggi` (solo direttivo, nomi e stato di presenza delle uscite di oggi,
  `cache-control: no-store`). Nessun'altra rotta cambia: diario e presenze usano `PUT /api/mie/:id/diario` e
  `POST /api/admin/iscrizioni/:id/direttivo`, già idempotenti.
- Service worker: cache `tq-tracce` per i GPX (nomi casuali che non cambiano mai), evento `sync` per la coda.
- Frontend: `src/app/pwa/` (coda, preparazione dell'uscita), scheda del giorno, blocco Traccia, Bacheca, menu utente
  (avviso al logout), server finto dell'anteprima. Il codice di "Dove sono?" è caricato solo al primo tocco: il primo
  caricamento della home cresce di poche centinaia di byte.
- **Dati personali**: la posizione GPS è letta solo nel browser e non viene mai inviata (l'SMS lo manda il socio, a
  chi sceglie). I nomi degli iscritti del giorno restano sul telefono del direttivo, che oggi già li vede: senza
  contatti, solo per il giorno, cancellati al logout, e su 401. La coda contiene solo azioni del socio collegato e si
  cancella con il resto dei suoi dati. L'informativa lo dice.
- Nessun cambio a schema del database, login, sessioni, permessi, workflow, `wrangler.jsonc` o dipendenze. Piano
  gratuito: qualche lettura in più all'apertura dell'area soci (una pagina e un GPX per evento, poi dalla cache del
  telefono), nessuna scrittura in più.
