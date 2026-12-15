## Why

L'area socio ha già riepilogo, otto traguardi e "Il tuo anno con 3/5", ma niente che faccia venire voglia di tornare
alla prossima uscita. Il direttivo vuole incentivare la partecipazione con un gioco no profit tra amici: livelli,
una collezione di badge, sfide che ripartono ogni anno e un obiettivo comune, senza classifiche che mettano in
imbarazzo chi cammina meno. Lo storico vero arriva dall'importazione del foglio Wrapped (change storico-presenze),
quindi i numeri ci sono. Proposta grafica vista e approvata da Matteo il 15 dicembre 2026.

## What Changes

- **Livelli**: otto livelli a quota crescente (Fondovalle, Mulattiera, Bosco, Alpeggio, Rifugio, Forcella, Cresta,
  Vetta) e poi una stella ogni 250 punti. Punti uguali per tutti: escursione fatta 10, evento fatto 5, auto messa a
  disposizione con posti +3, prima uscita in una stagione nuova dell'anno +5, più i punti dati dal direttivo. Il
  livello non scende mai.
- **Badge**: una collezione per sempre, in famiglie (presenze, chilometri, salita, stagioni e calendario, strada
  condivisa, fedeltà, difficoltà) con fino a tre gradi segnati dalle bande del segnavia, più tre badge a sorpresa che
  si vedono solo una volta presi. Assorbono gli otto traguardi di oggi, che restano raggiunti.
- **Sfide dell'anno**: sfide con l'anno scritto sopra (6, 12, 20 uscite; quattro stagioni; 5.000 m di salita; uscite
  in 10 mesi diversi; passaporto pieno) e un **passaporto** con un timbro per ogni mese in cui il socio è uscito. Ogni
  gennaio si riparte; le sfide degli anni passati restano nella collezione e compaiono in "Il tuo anno con 3/5".
- **Obiettivo di gruppo** al posto della classifica: metri di salita fatti insieme nell'anno contro un obiettivo
  scelto dal direttivo, e una sfida del mese (presenze del gruppo nel mese). Si vedono solo i totali e il proprio
  contributo; se la sfida del mese riesce, i presenti di quel mese prendono il badge del mese.
- **Badge speciali e punti dal direttivo**: il direttivo crea badge speciali (nome, descrizione, icona) e li assegna a
  un socio, oppure gli dà dei punti, sempre con un motivo. Tutto è visibile al socio nella sua area con motivo e data.
  Si può togliere un'assegnazione con conferma; resta traccia nel registro.
- **Badge nuovo**: alla prima visita dopo che un badge è stato preso si apre una finestra con il badge, da chiudere o
  condividere come immagine.
- **Dove compare**: "I miei eventi" (livello, badge, passaporto e sfide al posto della card Traguardi), Bacheca
  (prossimo obiettivo e barra del gruppo), home pubblica (barra del gruppo senza nomi), pagina dell'evento (una nota se
  quell'uscita fa prendere un badge), "Il tuo anno con 3/5" (sfide completate e timbri).
- Due interruttori in "Funzioni del sito": "Livelli, badge e sfide" e "Obiettivo di gruppo in home", accesi di
  partenza.

## Capabilities

### New Capabilities

- `livelli-e-badge`: livelli, punti, badge, sfide dell'anno, passaporto, obiettivo di gruppo, badge speciali e punti
  assegnati dal direttivo, finestra del badge nuovo.

### Modified Capabilities

- `sito-pubblico`: barra dell'obiettivo di gruppo nella home, solo totali.
- `gestione-direttivo`: creazione e assegnazione di badge speciali e punti, obiettivi del gruppo.

## Impact

- Database: migrazione nuova (primo numero libero al merge) con le tabelle `badge_speciali` e `riconoscimenti`;
  obiettivi del gruppo nella tabella `impostazioni` già esistente. `schema.sql` aggiornato.
- Worker: rotte del socio `GET /api/mie/riconoscimenti`, pubblica `GET /api/gruppo` (solo totali, cache 10 minuti),
  del direttivo per badge speciali, assegnazioni e obiettivi; voci di registro.
- Codice condiviso: `src/shared/gioco.ts` (calcolo puro di punti, livello, badge e sfide, testato in
  `tests/unit/gioco.test.ts`); `src/shared/traguardi.ts` resta per i numeri del riepilogo.
- Frontend: `src/app/pagine/area/` (I miei eventi, Bacheca, scheda del socio del direttivo, Il tuo anno), home,
  pagina dell'evento, server finto dell'anteprima. Nuove regole grafiche dei badge in `DESIGN.md`.
- Nessun cambio a login, permessi, workflow o configurazione Cloudflare. Nessuna dipendenza nuova. Resta nel piano
  gratuito: i calcoli si fanno nel browser, il server somma solo i totali del gruppo.
- Privacy: nessun socio vede livello, badge o numeri di un altro socio; il direttivo vede solo le assegnazioni che
  ha fatto lui e i totali del gruppo. Nella home pubblica solo numeri aggregati.
