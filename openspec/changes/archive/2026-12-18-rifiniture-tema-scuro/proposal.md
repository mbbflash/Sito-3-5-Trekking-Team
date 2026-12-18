# Proposal

## Why

Il terzo check grafico con Impeccable (17 e 18 dicembre 2026, voto 25/40 al design e 13/20 tecnico) ha trovato
difetti del tema scuro e colori estranei alla palette: nel tema scuro "Diventa socio" sparisce nella fascia bordeaux
in fondo a ogni pagina, la scelta attiva dei selettori a segmenti non si distingue, il segnavia diventa rosa, il numero
del passo attivo di "Nuova uscita" e i contatori sono bianco su rosa (2,5:1). In tutti e due i temi la card del quiz in
home è verde bosco, i pulsanti spenti sembrano uno stato e i radio sono del blu di sistema. Matteo ha chiesto di
applicare tutte le correzioni del check (pacchetto A di sette).

## What Changes

- **Segni del marchio.** Nuovi token `--marchio` (fondi pieni bordeaux) e `--segnavia` (segnavia, scudi dei badge,
  grafiche dei blocchi, interruttori accesi): nel tema chiaro sono il bordeaux del logo, nel tema scuro `--segnavia`
  diventa #b3415f, un bordeaux più chiaro che si vede sul fondo scuro. Il rosa resta solo per i testi.
- **Tema scuro.** "Diventa socio" bianco nella fascia bordeaux; nel cartello della prossima uscita il pulsante resta
  bordeaux pieno; scelta attiva dei selettori a segmenti (Area soci/Direttivo, gruppi del direttivo, Post social) in
  bordeaux pieno con testo bianco; numero del passo attivo e contatori bianco su bordeaux; etichetta verde
  ("Pubblicata") con il fondo scuro.
- **Pulsanti spenti** grigi e leggibili (fondo pietra, testo grigio) in tutti e due i temi, invece del bordeaux al 50%.
- **Interruttori sì/no**: binario spento grigio medio (3,7:1), acceso bordeaux, manopola sempre bianca; nel tema scuro
  lo spento non è più chiaro dell'acceso.
- **Card "Quiz della serata"** in home: superficie del sito con titolo bordeaux; il verde bosco resta dentro il quiz.
- **Radio e caselle native** nel colore del sito (`accent-color`).
- `DESIGN.md` aggiornato con i token nuovi e le regole.

## Impact

- CSS: `stili-storici.css`, `stili.css`, `tema-scuro.css`; `componenti/Scudo.tsx` e `componenti/icone-svg.ts`
  (colore dei segni). Nessun cambio di comportamento, di dati o di API.
