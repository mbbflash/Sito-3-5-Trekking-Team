## Context

Le quattro schermate erano file unici con molte funzioni di primo livello. `main.tsx` le carica con import dinamici
(`schede()`, `direttivo()`, `NuovaUscita`), così il primo caricamento della home resta leggero.

## Goals / Non-Goals

**Goals:** file più corti, una scheda per file, nessun cambiamento di comportamento o di aspetto.

**Non-Goals:** riscrivere o semplificare i componenti; cambiare come si caricano i pezzi del sito.

## Decisions

1. **Spostamento meccanico.** Ogni funzione di primo livello va nel file della sua scheda con il suo commento; gli
   import si ricalcolano per file; le funzioni usate da più schede vanno in `comuni.tsx` o si importano dal file che le
   definisce. Un controllo riga per riga conferma che il corpo dei file nuovi coincide con quello vecchio, a parte
   `export` e qualche a capo di Prettier.
2. **File di raccolta.** I quattro file originali riesportano quello che esportavano prima, con il commento di
   testata. Così gli indirizzi degli import non cambiano e il bundler mette tutto nello stesso pezzo di prima.
3. **Limite a 1.100 righe.** Il file più lungo dell'interfaccia dopo la divisione ha circa 1.000 righe (l'editor dei
   blocchi). Il limite ferma la prossima crescita senza costringere a dividere oggi altri file. Il server finto
   dell'anteprima è escluso: è un elenco di dati di prova.

## Risks / Trade-offs

- Un errore nello spostamento romperebbe una schermata → tipi, lint, test end-to-end e confronto delle schermate
  dell'anteprima prima e dopo, pixel per pixel, a 390 e 1440 px in tema chiaro e scuro.
