## Why

La revisione completa del codice ha trovato nel quiz modi di perdere il lavoro senza saperlo: le domande cambiate e non
salvate sparivano uscendo dalla partita, e la scheda delle domande del foglio veniva svuotata prima di riscriverla.

## What Changes

- Con modifiche non salvate, "Tutte le partite", "Esci" e "Apri ai giocatori" chiedono conferma; il browser avvisa se si chiude
  la pagina.
- "Salva nel foglio" riscrive la scheda con una scrittura sola: se non riesce, resta quello che c'era.
- "Salva i risultati" premuto due volte copia i risultati nel foglio una volta sola.
- Se la pagina del quiz non si carica compare "Riprova", nell'area amministrativa senza riproporre l'accesso.
- Sul telefono "Meta salvata" compare quando il sito l'ha salvata davvero, e una Story non riuscita si dice.
- Il quiz si apre anche se il browser blocca la memoria del telefono.
- "Azzera" fa ripartire anche il conteggio dei cambi di meta.

## Capabilities

### Modified Capabilities

- `quiz-serata`: modifiche non salvate, scritture nel foglio, esiti sul telefono.

## Impact

`src/quiz/` (area amministrativa, giocatore, proiettore), `src/worker/quiz/foglio.ts` e `rotte.ts`, `src/shared/quiz/partita.ts`.
Nessuna modifica allo schema del database.
