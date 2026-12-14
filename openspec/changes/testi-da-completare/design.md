## Context

La regola "testo da completare" esiste già (`daCompletare` in `editor-util.ts`): un blocco testo o riquadro che
contiene "…". Il modello delle escursioni lascia i puntini in "Descrizione del percorso" e in "Auto e punti di
ritrovo" anche quando ritrovo e ora sono noti (partenza, rientro). Il passo 4 li conta ma non offre un modo di
scriverli.

## Goals / Non-Goals

**Goals:** chi crea un'uscita completa i testi senza uscire dalla procedura; chi apre l'editor vede subito cosa manca.
**Non-Goals:** cambiare il modello della pagina, bloccare la pubblicazione, aggiungere domande ai passi 1-3.

## Decisions

- **Campi nel passo 4**: per ogni blocco da completare un'area di testo con il nome del blocco come etichetta, che
  modifica `lavoro.pagina` (salvata sul dispositivo come il resto). L'elenco dei campi si fissa quando si entra nel
  passo, così un campo non sparisce mentre si scrive; accanto a ogni campo lo stato "da completare" o "fatto".
  Il testo usa le stesse convenzioni dell'editor (righe con "- " per gli elenchi, `**grassetto**`).
- **Anteprima evidenziata**: i blocchi si disegnano uno per uno con lo stesso componente `Blocchi`; quelli da
  completare stanno in un contenitore con bordo tratteggiato color accento e l'etichetta "Da completare".
- **Uscita già salvata**: la pagina vive nella bozza sul server e la modifica l'editor; le voci diventano link a
  `/area/direttivo/uscite/:id/pagina?blocco=N` (N = posizione del blocco, da 0).
- **Editor**: `EditorBlocchi` riceve `sceltoIniziale` (posizione) e sceglie e mostra quel blocco all'apertura; la
  classe `da-completare` sull'etichetta del blocco e un bordo tratteggiato segnano i testi di esempio; il messaggio
  iniziale diventa "N testi da completare, segnati in arancione: cliccaci sopra per scrivere".

## Risks / Trade-offs

- Un testo vero che contiene "…" resta segnato: è già così oggi, e basta togliere i puntini.
- Disegnare l'anteprima blocco per blocco può cambiare di poco gli spazi tra i blocchi: si verifica a 390 e 1440 px.
