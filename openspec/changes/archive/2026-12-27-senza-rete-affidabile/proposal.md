# Proposal

## Why

In montagna il segnale è spesso debole, non assente. In quel caso il sito poteva perdere l'ultima modifica fatta dal telefono,
restare in attesa anche con i dati già salvati e, dove andata e ritorno usano lo stesso sentiero, sbagliare i km che mancano.

## What Changes

- Una modifica fatta mentre la precedente è in viaggio resta in coda e parte subito dopo.
- Se la rete non risponde entro 4 secondi e sul telefono c'è una copia, i dati pubblici e quelli dell'area soci arrivano dalla
  copia, con l'avviso. La risposta in ritardo aggiorna la copia.
- "Dove sono?" segue il verso del cammino. Dove la traccia passa due volte lo dice e offre l'altro km.

Resta fuori: i dati del direttivo, che continuano a richiedere la rete.

Dati personali e sicurezza: nessun dato in più sul telefono; la posizione e i km letti restano in memoria e non partono mai.
Piano gratuito: nessuna richiesta in più.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `pwa`: coda delle azioni, copia con la rete lenta.
- `pagine-uscite`: "Dove sono?" con due passaggi.

## Impact

`src/app/pwa/` (`coda.ts`, `sw.ts`, `area-offline.ts`), `src/shared/posizione.ts`, `src/app/componenti/DoveSono.tsx`,
`src/app/componenti/Layout.tsx`.
