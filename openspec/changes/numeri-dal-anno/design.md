## Context

Il blocco "Numeri" della home (`BlocchiSito.tsx`) legge `/api/numeri`. Verifica sui dati di produzione del 20 dic 2026:
71 escursioni passate non annullate, dalla più vecchia dell'11 marzo 2023; 452 presenze, tutte in uscite tra il
12 gennaio 2025 e il 21 novembre 2026. Le uscite 2023-2024 vengono dall'archivio del vecchio sito e non hanno iscritti.

## Decisions

- **Anno calcolato, non scritto fisso.** La stessa query di `/api/numeri` calcola `MIN(substr(data, 1, 4))` con gli stessi
  filtri dei conteggi, così l'anno resta giusto se si importano uscite più vecchie o se cambia il registro. Costo
  trascurabile: due sottoquery in più nella stessa chiamata, che ha già cache pubblica di 10 minuti.
- **Due anni distinti.** Escursioni e presenze partono da anni diversi: un solo "negli ultimi 2 anni" sarebbe sbagliato
  per le escursioni.
- **Testo.** "escursioni in archivio dal 2023" e "presenze alle uscite dal 2025": brevi, senza parentesi. Il frontend
  aggiunge " dal AAAA" solo se l'anno è di quattro cifre.
- **Campi facoltativi nel tipo** (`uscite_dal?`), così una risposta in cache del service worker senza i campi mostra le
  etichette senza anno invece di "dal undefined".

## Guide web moderne

- `visual-design/improve-text-layout-and-legibility` e `visual-design/typography`: `text-wrap: balance` sulle etichette
  brevi dei numeri, che con l'anno vanno su due righe nelle colonne da 160 px; è Baseline e dove manca il testo va a capo
  normalmente.

## Risks / Trade-offs

- Etichette più lunghe: su telefono vanno su due righe. Controllato con Impeccable e con il test e2e di impaginazione.
