## 1. Server e service worker

- [x] 1.1 Interruttore `uscita_offline` in `src/shared/funzioni.ts`
- [x] 1.2 `GET /api/admin/presenze-oggi` (solo nomi, no-store, vuoto a funzione spenta) e test API dagli scenari
- [x] 1.3 Service worker: cache `tq-tracce` per `/tracce/*.gpx`, evento `sync` per la coda

## 2. Coda delle azioni senza rete

- [x] 2.1 `src/app/pwa/coda.ts`: archivio `coda` in `tq-soci` (versione 2), accoda, conteggio, invio con lucchetto,
  esiti, BroadcastChannel, Background Sync dove c'è; test unitari degli esiti
- [x] 2.2 Inneschi dell'invio (online, apertura area soci, primo piano) e indicatore "modifiche in attesa" con avvisi
- [x] 2.3 Diario offline con aggiornamento della copia di `/api/mie`
- [x] 2.4 Avviso al logout con modifiche non inviate

## 3. Uscita pronta e aiuto

- [x] 3.1 `src/app/pwa/prepara-uscita.ts` (pagina, GPX, foto, zaino, storage persistente, stato "pronta")
- [x] 3.2 Scheda del giorno: "Pronta anche senza rete" e "Se serve aiuto" (112, contatto, SMS con posizione, copia)

## 4. Dove sono?

- [x] 4.1 `src/shared/posizione.ts` (km cumulati, punto più vicino sul segmento, salita mancante, proiezione, scala)
  e test unitari
- [x] 4.2 `DoveSono.tsx` caricato al primo tocco: mappa SVG, punto e precisione, testi, "Sei qui" sul profilo

## 5. Presenze al ritrovo

- [x] 5.1 Card "Presenze al ritrovo" in Bacheca per il direttivo con copia del giorno e coda

## 6. Chiusura

- [x] 6.1 Informativa privacy, server finto dell'anteprima, `docs/api.md`
- [x] 6.2 Test e2e (presenze offline che partono al ritorno della rete, diario offline)
- [x] 6.3 Revisione di design con Impeccable (390 e 1440 px, chiaro e scuro)
- [x] 6.4 README, peso del primo caricamento, `npm run check`, PR
