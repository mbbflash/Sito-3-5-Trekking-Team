# Design

## Context

`/mcp` è una risorsa protetta della libreria `@cloudflare/workers-oauth-provider`. Il suo `validateToken` controlla prima
il token in KV e poi, in `controllaCollegamento`, l'interruttore, la persona e il collegamento. Ogni motivo di rifiuto
diventa `OAuthError('invalid_token')`, che la libreria trasforma sempre in 401 con l'invito a rinnovare l'accesso.

## Goals / Non-Goals

- Un assistente respinto perché la funzione è spenta non rinnova il token e non riprova subito.
- Nessuna chiamata passa a funzione spenta, e nessun collegamento si perde.
- Non si cambiano gli altri motivi di rifiuto.

## Decisions

1. **403 con codice `access_denied`.** La libreria conserva stato e intestazioni di un codice diverso da `invalid_token` e
   `insufficient_scope`, quindi senza `WWW-Authenticate`. I client ufficiali MCP rinnovano l'accesso su 401, o su 403 solo
   se la risposta porta `insufficient_scope`. È anche la risposta che `/oauth/registra` dà già a funzione spenta.
   Scartati: 503, che invita a riprovare; `invalid_grant` sul rinnovo, che cancellerebbe il collegamento.
2. **Il controllo dell'interruttore passa prima di quello del token**, dentro `validateToken`, e si toglie da
   `controllaCollegamento`, che ha quel solo chiamante. Con l'ordine di prima un token scaduto (dura un'ora) darebbe ancora
   401, un rinnovo e solo dopo il 403. Stando in `validateToken`, la richiesta senza token e le intestazioni CORS restano
   quelle della libreria.
3. **Costo**: a funzione accesa le letture sono le stesse di prima. A funzione spenta resta una lettura D1 e sparisce
   quella in KV, con le due scritture dei rinnovi. Un token inventato costa ora una lettura D1 in più, come già le altre
   rotte pubbliche del connettore. Si resta nel piano gratuito.

Guide lette: `workers-best-practices` (gestione esplicita degli errori, niente stato della richiesta nel modulo).

## Risks / Trade-offs

- Un assistente che tratta il 403 in modo diverso dai client ufficiali potrebbe comunque riprovare. Si controlla nei log
  dopo la pubblicazione.

## Migration Plan

Nessuna migrazione. Per tornare indietro basta ripubblicare la versione precedente.
