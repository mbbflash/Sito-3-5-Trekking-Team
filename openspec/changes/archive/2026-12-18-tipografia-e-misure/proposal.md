# Proposal

## Why

Il terzo check grafico con Impeccable (17 e 18 dicembre 2026) ha trovato una tipografia senza regole fisse: nella
stessa schermata dell'area i titoli delle schede sono a 18, 20 e 37 px (h3 senza misura, h2 alla misura dei titoli di
pagina); le domande frequenti e i testi delle schede arrivano a 150-170 caratteri per riga; la privacy non ha un indice
e i titoli delle sezioni sono quasi come il testo; i numeri sotto 10.000 escono senza punto ("5250 m") perché
l'italiano di sistema non li raggruppa; il "sei qui" del profilo dei livelli da telefono è di 8 px; nelle sfide nome e
regola stanno sulla stessa riga. Matteo ha chiesto di applicare tutte le correzioni del check (pacchetto D di sette).

## What Changes

- **Titoli delle schede dell'area**: una sola misura, 22 px (`--fs-xl`), per h2 e h3.
- **Righe leggibili**: testo delle schede dell'area al massimo 75 caratteri per riga, domande frequenti in una colonna di
  46rem, privacy e statuto in 42rem.
- **Privacy**: indice in testa con i titoli delle sezioni, che scorre alla sezione; titoli di sezione a 22 px.
- **Numeri**: `migliaia()` in `src/shared/formatta.ts` (punto delle migliaia sempre); usata per il dislivello delle
  schede, il curriculum del socio, la nuova uscita, l'editor, il testo alternativo del tuo anno; le statistiche, la
  mappa "Dove sono" e il profilo altimetrico raggruppano sempre.
- **Traguardi**: "sei qui" leggibile da telefono (circa 12 px), nome della sfida sopra la regola; fondo della card
  dell'obiettivo di gruppo da `--marchio` invece del bordeaux scritto a mano.
- `DESIGN.md`: regole di tipografia, larghezze e numeri.

## Impact

- CSS: `stili.css`, `stili-storici.css`.
- Codice: `shared/formatta.ts` (nuova funzione), `shared/traguardi.ts` (riusa quella), `Legali.tsx` (indice),
  `Uscite.tsx`, `DoveSono.tsx`, `Traccia.tsx`, `Statistiche.tsx`, `SociDirettivo.tsx`, `NuovaUscita.tsx`,
  `editor/pannelli.tsx`, `TuoAnno.tsx`. Nessuna API o dato cambia.
