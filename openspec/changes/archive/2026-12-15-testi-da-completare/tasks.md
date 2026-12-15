## 1. Passo 4 della nuova uscita

- [x] 1.1 Campi per scrivere ogni testo da completare, con stato "da completare"/"fatto", che aggiornano `lavoro.pagina`
- [x] 1.2 Anteprima disegnata blocco per blocco, con i blocchi da completare evidenziati ("Da completare")
- [x] 1.3 In modifica di un'uscita salvata, voci dell'avviso come link all'editor su quel blocco (`?blocco=N`)

## 2. Editor della pagina

- [x] 2.1 `EditorBlocchi`: blocco scelto all'apertura da `?blocco=N`
- [x] 2.2 Blocchi da completare segnati (etichetta e bordo tratteggiato) e messaggio iniziale con il conteggio

## 3. Verifica

- [x] 3.1 Test e2e: scrivere la descrizione al passo 4 fa scendere il conteggio; l'editor segna i blocchi
- [x] 3.2 Revisione Impeccable (critique + audit) a 390 e 1440 px, tema chiaro e scuro
- [x] 3.3 `npm run check`, README se serve, PR e merge (PR unita)
