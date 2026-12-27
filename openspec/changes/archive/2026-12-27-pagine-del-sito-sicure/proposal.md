## Why

Nell'editor delle pagine del sito un salvataggio ripetuto dopo una risposta persa sembra un conflitto con un'altra persona,
mentre "Scarta le modifiche" e "Torna al contenuto originale" cancellano senza avviso il lavoro salvato intanto da un altro.
Le pagine degli eventi hanno già questi controlli. Nel tema scuro diversi pulsanti dell'editor sono bianchi su bianco.

## What Changes

- Lo stesso salvataggio o la stessa pubblicazione ripetuti vanno a buon fine, senza doppioni nello storico e nel registro.
- "Scarta" e "Torna al contenuto originale" si fermano se la bozza è cambiata nel frattempo, anche dal connettore.
- Dopo "Togli la pagina dal sito" l'editor mostra subito "Bozza"; dopo la prima pubblicazione compare la voce per toglierla.
- Tema scuro: barra dei formati, scelte, icone, avvisi di errore e testo evidenziato di nuovo leggibili.
- Nuovi indirizzi riservati e testi di partenza delle FAQ e della guida allineati ai livelli e alla pagina Eventi di oggi.

Fuori: le pagine già pubblicate dal direttivo, che non cambiano.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `pagine-sito`: bozza e pubblicazione, indirizzi riservati.
- `pagine-uscite`: stato dell'editor dopo aver tolto la pagina dal sito.
- `sito-pubblico`: tema scuro.

## Impact

- `src/worker/rotte/pagine.ts` e `storico.ts`, connettore, editor, fogli di stile, anteprima, test.
- Nessun dato personale e nessun permesso cambiato.
