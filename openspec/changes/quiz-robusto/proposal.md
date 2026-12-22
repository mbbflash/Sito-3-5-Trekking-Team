# Proposal

## Why

Il quiz della serata si gioca da molti telefoni insieme, spesso tutti sulla rete del locale. Limiti e controlli diventano più
adatti a una sala piena e a una serata intera.

## What Changes

- Lo stesso telefono resta lo stesso anche se rimette il codice o se il codice cambia; una rete può portare al massimo 150
  telefoni nuovi all'ora con lo stesso codice.
- I codici sbagliati ammessi da una rete passano da 30 a 300 ogni 15 minuti, così gli errori di uno non fermano la sala.
- La regia ricontrolla chi la usa: chi esce, viene disattivato o non è più direttivo o organizzatore la perde entro 30 secondi.
- Cambiare il codice a partita aperta fa uscire subito giocatori e proiettore; con il codice nuovo ognuno ritrova il suo
  giocatore.
- Una partita chiusa non accetta più niente e i suoi dati si cancellano sempre alla data prevista.
- Tetti a connessioni, messaggi, dimensione dei messaggi e cambi della meta.
- Due nomi che si leggono uguali contano come lo stesso nome.
- Salvare una partita non ancora iniziata non riammette più chi era stato tolto.

Piano gratuito: nessuna dipendenza o tabella in più; meno scritture nel Durable Object.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `quiz-serata`: accesso, regia, chiusura, limiti e nomi.

## Impact

`src/worker/quiz/`, `src/shared/quiz/`, `src/quiz/connessione.ts`, `Giocatore.tsx`, `Schermo.tsx`, `admin/Admin.tsx`; test e
documenti. I cookie del quiz dati prima non valgono più: a serata in corso si rimette il codice.
