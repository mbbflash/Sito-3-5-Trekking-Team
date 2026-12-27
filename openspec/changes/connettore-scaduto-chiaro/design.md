# Design

## Context

`controllaCollegamento` gira a ogni chiamata a `/mcp`. Il rinnovo del token lo fa invece la libreria
`@cloudflare/workers-oauth-provider`, che conosce solo la scadenza dopo 7 giorni senza uso: ogni rinnovo la sposta in
avanti, quindi un assistente che ritenta tiene in vita da solo un collegamento già finito.

## Goals / Non-Goals

- Un collegamento finito non riceve token nuovi e l'assistente sa che deve ricollegarsi.
- Un collegamento in ordine continua a rinnovarsi come prima.
- Non si cambia il comportamento a funzione spenta.

## Decisions

1. **`tokenExchangeCallback` della libreria**, che richiama `controllaCollegamento` e lancia `invalid_grant` con il motivo.
   È il punto previsto dalla libreria, che a quell'errore revoca da sola autorizzazione e token. Un errore passeggero del
   database resta un 500 e non revoca nulla.
   Scartati: 403 su `/mcp`, che fermerebbe i tentativi ma non farebbe comparire la richiesta di ricollegarsi; revoca
   dentro `validateToken`, che metterebbe una scrittura in una lettura e lascerebbe riuscire un rinnovo in più; una
   scadenza fissa a 30 giorni nella libreria, che non coprirebbe il ruolo tolto.
2. **Il controllo vale anche al primo rilascio**, senza distinguere il tipo di richiesta: la riga del collegamento è già
   scritta quando l'assistente riceve il codice. Chi perde il ruolo in quei pochi secondi non ottiene il token.
3. **L'autorizzazione revocata non torna valida** se la persona rientra nel direttivo: si ricollega. È già così quando il
   ruolo si toglie dal pannello, che cancella i collegamenti.
4. **Costo**: una lettura D1 e al massimo una scrittura (ultimo uso) per rinnovo, circa uno all'ora per assistente attivo.
   Si resta nel piano gratuito.

Guide lette: `workers-best-practices` (gestione esplicita degli errori, niente stato della richiesta nel modulo).

## Risks / Trade-offs

- "Ultimo uso" nei Dispositivi collegati si aggiorna anche al collegamento e ai rinnovi, non solo alle chiamate.

## Migration Plan

Nessuna migrazione. Le autorizzazioni già finite si revocano al primo rinnovo. Per tornare indietro basta ripubblicare la
versione precedente.
