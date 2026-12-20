## Why

Le finestre del sito (componente `Modale`, foto ingrandita, anteprima e storico dell'editor) sono `div` con
`role="dialog"` e un blocco del focus scritto a mano: il tasto Tab può finire sulla pagina sotto e i lettori di schermo
la leggono ancora. Alcuni moduli (iscrizione degli ospiti, profilo, primo account del direttivo) non dicono al
browser che dati chiedono, quindi il telefono non propone nome, email e telefono salvati. Sono le proposte 1 e 3 del
documento "Proposte di ammodernamento con le guide web moderne", scelte da Matteo.

## What Changes

- Le finestre diventano `<dialog>` aperti con `showModal()`: il browser rende inerte la pagina sotto, tiene il focus
  dentro, gestisce Esc e le mette sopra a tutto. Tolti il controllo a mano di Esc e la pila delle finestre.
- Il `<dialog>` copre tutto lo schermo e fa da velo: dentro resta il riquadro `.modale` di oggi, così grafica, classi del
  quiz e regole CSS esistenti (conferma sopra le altre finestre) non cambiano.
- Gli avvisi della pagina (errori dopo un'azione) si spostano dentro la finestra in cima quando ce n'è una aperta,
  perché fuori sarebbero coperti e non cliccabili.
- `autocomplete` (e correzione automatica spenta sui codici) nei campi di: iscrizione degli ospiti, telefono del profilo,
  primo account del direttivo. Il contatto di emergenza ha `autocomplete="off"`: il browser proporrebbe il numero del
  socio stesso.

## Capabilities

### New Capabilities

### Modified Capabilities

- `interfaccia`: "Finestre accessibili" chiede che la pagina sotto non si possa raggiungere con la tastiera né dai
  lettori di schermo; nuovo requisito sul riempimento automatico dei moduli.

## Impact

- `src/app/componenti/Pagina.tsx` (`Modale`), nuovo `src/app/componenti/finestra.ts` e `finestra.css`,
  `Blocchi.tsx` (foto ingrandita), `editor/EditorBlocchi.tsx` e `editor/storico.tsx`, `Avvisi.tsx`.
- Moduli: `Uscite.tsx`, `area/Area.tsx`, `area/schede/Profilo.tsx`.
- Quiz: usa `Modale` tramite la conferma, eredita il cambiamento.
- Nessuna dipendenza nuova, niente polyfill: `<dialog>` e `showModal()` sono Baseline da marzo 2022 (iPhone da iOS 15.4).
