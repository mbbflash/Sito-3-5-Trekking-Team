## Context

Account Cloudflare dell'associazione su piano Free: due Worker (`tre-quinti-trekking` e
`tre-quinti-trekking-anteprima`), due database D1, due bucket R2. I limiti gratuiti valgono per l'intero account,
quindi anteprima e produzione consumano la stessa quota. Fonti verificate il 9 dicembre 2026 sulla documentazione
Cloudflare (pricing di Workers, D1 e R2, Budget alerts, Spend management, GraphQL Analytics API).

| Risorsa | Quota gratuita | Oltre la quota |
|---|---|---|
| Richieste Workers | 100.000 al giorno (asset statici esclusi e illimitati) | errore, nessun addebito |
| D1 righe lette | 5 milioni al giorno (azzeramento 00:00 UTC) | errore, nessun addebito |
| D1 righe scritte | 100.000 al giorno | errore, nessun addebito |
| D1 spazio | 5 GB totali | scritture rifiutate |
| R2 spazio | 10 GB-mese | $0,0185 per GB-mese |
| R2 classe A (scritture, elenchi) | 1 milione al mese | $4,50 per milione |
| R2 classe B (letture) | 10 milioni al mese | $0,36 per milione |

## Goals / Non-Goals

**Goals:** nessun addebito a sorpresa; vedere dal pannello quanto manca ai limiti; privilegi minimi sul token.

**Non-Goals:** sostituire i Budget alert di Cloudflare (sono loro l'allarme vero, anche se il sito è giù);
statistiche di traffico per i visitatori.

## Decisions

### GraphQL Analytics API con token in sola lettura
Una sola richiesta POST a `https://api.cloudflare.com/client/v4/graphql` con i dataset `workersInvocationsAdaptive`
(somma `requests` di oggi), `d1AnalyticsAdaptiveGroups` (somme `rowsRead` e `rowsWritten` di oggi),
`d1StorageAdaptiveGroups` (massimo `databaseSizeBytes` per database, ultimo giorno), `r2StorageAdaptiveGroups`
(massimo `payloadSize` + `metadataSize` per bucket, ultimo giorno) e `r2OperationsAdaptiveGroups` (somma `requests`
per `actionType` dall'inizio del mese UTC, divise in classe A e B con l'elenco della pagina dei prezzi R2).
Il token ha il solo permesso **Account Analytics Read**, con Account Resources limitato all'account
dell'associazione e nessuna zona. Alternativa scartata: contare le operazioni nel Worker (conta solo le sue, non
quelle dell'anteprima o della dashboard, e costa scritture D1).

### Cache di 15 minuti
La risposta calcolata si salva nella Cache API (`caches.default`) con una chiave interna. Così la scheda e il freno
interrogano Cloudflare al massimo 4 volte l'ora. I dati di Cloudflare hanno comunque qualche minuto di ritardo.

### Freno al 90% con fallimento aperto
Prima di ogni `FOTO.put` il Worker legge i consumi (dalla cache). Se spazio R2 o classe A del mese sono oltre il 90%
non salva il file. Se i consumi non sono disponibili (secret mancanti, API in errore) il caricamento procede: un
guasto delle analitiche non deve bloccare le adesioni, e l'allarme vero restano i Budget alert. Il 90% lascia margine
al ritardo dei dati.

### Solo nel nuovo frontend
La scheda va solo nel pannello React (`/nuovo/area/direttivo/consumi`): il direttivo lavora lì e il pannello storico
sarà sostituito. La rotta API è comunque disponibile.

## Risks / Trade-offs

- Il nome dei campi GraphQL può cambiare: la rotta restituisce `errore` leggibile e la scheda lo mostra, senza
  rompere il pannello.
- Il token legge le analitiche dell'intero account (anche nomi degli oggetti R2): è accettabile perché è in sola
  lettura e resta nei secret.
- Il freno non protegge dalle letture (classe B): con 10 milioni al mese il margine è ampio per un sito di questa
  dimensione e le foto hanno già cache di un anno nel browser.
