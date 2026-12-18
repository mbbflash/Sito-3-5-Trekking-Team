## Context

- `src/app/pwa/dati-soci.ts` tiene in IndexedDB (`tq-soci`, archivio `copie`) l'ultima risposta delle chiamate
  `apiSocio` del socio collegato; `cancellaDatiSoci()` cancella tutto il database al logout, su 401 e a sessione
  scaduta.
- Il service worker (`src/app/pwa/sw.ts`, Workbox) salva in `tq-dati` le risposte API marcate `X-Offline: si`, tra
  cui `GET /api/eventi/:id/pagina` delle pagine pubblicate. `/tracce/*.gpx` oggi va solo in rete.
- Il blocco `traccia` ha numeri e profilo (`[km, quota]`, al massimo 300 punti) ma non le coordinate: quelle sono
  solo nel file GPX. `src/app/gpx.ts` legge un GPX nel browser.
- Presenze: `POST /api/admin/iscrizioni/:id/direttivo` con `{presente}` imposta `assente` (idempotente, voce di
  registro solo se cambia). Diario: `PUT /api/mie/:id/diario` fa un upsert.
- Peso del primo caricamento prima del lavoro: 168,4 KB gzip; la pagina dell'evento (`Uscita.tsx`, `Traccia.tsx`) è
  nel blocco principale, l'area soci è caricata a parte.

## Goals / Non-Goals

**Goals:** in montagna senza segnale il socio ha tutto quello che serve dell'uscita e sa dove si trova sul percorso;
le azioni fatte senza rete partono da sole al ritorno del segnale, una volta sola; nessun dato personale in più resta
sul dispositivo oltre a quanto deciso; peso del primo caricamento quasi invariato.

**Non-Goals:** mappe a tessere, navigazione turn-by-turn, condivisione della posizione con il sito, iscrizioni o
disdette offline, notifiche push.

## Decisions

1. **Preparazione dell'uscita** (`src/app/pwa/prepara-uscita.ts`). Dalla Bacheca, con la rete, con il service worker
   attivo e la funzione `uscita_offline` accesa, per ogni iscrizione con il posto (stessa regola della scheda del
   giorno) con data tra oggi e +7 giorni: `fetch('/api/eventi/<id>/pagina')` (il service worker la salva da sé), poi
   per ogni blocco `traccia` `fetch(<file>)` e per le prime 6 foto `/foto/...` della pagina `fetch()`; infine
   `apiSocio('/api/zaino')`. Una volta per evento ogni 6 ore (`sessionStorage` non basta tra riaperture: si usa
   l'ora del salvataggio in `localStorage`, chiave `pronta:<id>`, senza dati personali). Lo stato "pronta" si legge
   da `caches.match()` (pagina e tracce presenti). `navigator.storage.persist()` si chiede una volta.
   Alternativa scartata: prefetch nel service worker su messaggio; il browser può fermarlo a metà e lo stato si
   mostra più facilmente dalla pagina.
2. **Tracce nel service worker**: rotta `/tracce/*.gpx` `CacheFirst` in una cache propria `tq-tracce` (massimo 30
   file), separata da `tq-statici` perché le foto non le spingano fuori. I nomi sono UUID: un file non cambia mai.
3. **Dove sono?** Funzioni pure in `src/shared/posizione.ts` (testate): chilometri cumulati, punto più vicino della
   traccia (distanza dal segmento, non solo dai vertici), km fatti, salita e discesa mancanti dal profilo con la
   stessa soglia anti-rumore di `traccia.ts`, proiezione equirettangolare con correzione `cos(lat)` per il disegno,
   barra della scala "tonda". Il componente `DoveSono.tsx` è importato con `import()` al primo tocco: legge il GPX
   (dalla cache del service worker se offline), avvia `watchPosition` con alta precisione e lo ferma all'uscita
   dalla pagina o con "Smetti". La mappa è un SVG: traccia, partenza, arrivo, cerchio della precisione, punto
   pulsante (fermo con `prefers-reduced-motion`), nord in alto, scala. Oltre 200 m dalla traccia il testo dice
   "Sei a 350 m dalla traccia". Il profilo altimetrico riceve il km e mostra "Sei qui".
4. **Se serve aiuto** nella scheda del giorno: `tel:112` (numero unico di emergenza, anche per il soccorso in
   montagna), contatto del giorno se c'è, "Manda la mia posizione": `getCurrentPosition` e poi un link
   `sms:<numero del contatto>?&body=...` (forma accettata da Android e iPhone) con coordinate a 5 decimali e link a
   Maps; senza numero l'SMS si apre senza destinatario. Le coordinate restano anche a schermo con "Copia".
5. **Coda delle azioni** (`src/app/pwa/coda.ts`, usata da pagina e service worker, senza DOM). Archivio `coda` nello
   stesso database `tq-soci` (versione 2), così `cancellaDatiSoci()` la cancella insieme al resto. Voce:
   `{chiave, utente, metodo, url, corpo, descrizione, creata, errore?}` con `chiave` come chiave primaria
   (`diario:<evento>`, `presenza:<iscrizione>`): una nuova azione sulla stessa cosa sostituisce la precedente.
   `invia()` prende il lucchetto `navigator.locks` `tq-coda` (dove manca, procede senza: le rotte sono idempotenti),
   manda le voci in ordine di `creata` con `credentials: same-origin` e decide con `esito(stato)`:
   2xx inviata e tolta; 401 sessione finita, si cancellano tutti i dati come oggi; altri 4xx rifiutata, resta con
   `errore` finché il socio non la chiude; 5xx, 408, 429 e rete assente si ferma e riprova dopo.
   Dopo ogni giro un `BroadcastChannel('tq-coda')` avvisa le pagine (contatori, avviso, dati da ricaricare).
   Inneschi: evento `online`, apertura dell'area soci, ritorno della pagina in primo piano, e
   `registration.sync.register('tq-coda')` dove esiste (il service worker risponde a `sync` con `invia()`).
   Le richieste del service worker portano `Origin` e `Sec-Fetch-Site: same-origin`, quindi passano il controllo CSRF.
6. **Diario offline**: senza rete (o con errore di rete) la finestra del diario accoda la nota, aggiorna subito la
   copia di `/api/mie` e la cache di React Query, e scrive "Si salva quando torna la rete".
7. **Presenze al ritrovo**: `GET /api/admin/presenze-oggi` (direttivo) restituisce le uscite di oggi (Roma) non
   annullate né rimandate né bozze con `[{id, titolo, ora, ritrovo, iscritti: [{id, nome, presente}]}]`, solo
   iscrizioni con il posto, ordinate per nome; con `uscita_offline` spenta restituisce `[]`. La copia sta in
   `tq-soci` con il giorno del salvataggio: letta solo se è di oggi, cancellata altrimenti. Ogni tocco aggiorna la
   copia e accoda `presenza:<iscrizione>`. "Apri il registro" porta a `/area/direttivo/uscite?presenze=<id>`.
8. **Interruttore** `uscita_offline` in `src/shared/funzioni.ts`, acceso di partenza.
9. **Logout**: `useEsci` conta la coda; se non è vuota chiede conferma con la finestra del sito ("Hai 2 modifiche
   non ancora inviate. Se esci si perdono.").

Nessuna migrazione del database. Piano gratuito: per evento una lettura della pagina e una del GPX (R2) al massimo
ogni 6 ore per socio iscritto, poi dal telefono; gli invii della coda sono le stesse scritture che si farebbero online.

## Risks / Trade-offs

- **Coda e 401**: se la sessione scade mentre il socio è senza rete, le azioni in coda si perdono insieme agli altri
  dati del dispositivo. È la regola di privacy già in vigore; le sessioni durano settimane, il caso è raro.
- **Ultima scrittura vince**: due membri del direttivo che segnano lo stesso iscritto offline in modo diverso: vale
  l'ultimo invio. Accettabile: il registro completo mostra lo stato vero e "Presenze a posto" resta online.
- **iPhone senza Background Sync**: l'invio parte alla riapertura o al ritorno della rete con il sito aperto; il
  numero di modifiche in attesa resta visibile.
- **GPS impreciso nei boschi**: si mostra il cerchio della precisione e oltre 100 m di incertezza un testo lo dice.
- **Spazio del telefono**: le tracce sono pochi KB-MB; la cache `tq-tracce` ha un tetto di 30 file.
