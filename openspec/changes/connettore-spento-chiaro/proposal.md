# Il connettore spento lo dice chiaramente

## Why

Quando la funzione "Connettore per assistenti AI" è spenta, `/mcp` risponde 401 "token non valido" anche a un assistente
con il collegamento in ordine. Per il protocollo quel codice vuol dire "rinnova l'accesso e riprova": l'assistente ottiene
un token nuovo, viene respinto di nuovo e ricomincia a ogni conversazione. Sono circa 8 richieste a tentativo e due
scritture KV per ogni rinnovo, su 1.000 gratuite al giorno.

## What Changes

- A connettore spento `/mcp` risponde 403 "Il connettore è spento nelle Funzioni del sito." a chi presenta un token,
  senza guardare se il token è valido. È lo stesso codice che danno già la registrazione delle app e la pagina di
  collegamento.
- Il collegamento resta salvato: riaccendendo la funzione l'assistente riprende senza ricollegarsi, finché il
  collegamento non è scaduto.

Resta fuori:
- la risposta a chi chiama senza token, che resta 401 con l'indirizzo per collegarsi;
- gli altri rifiuti (ruolo tolto, collegamento tolto o scaduto, password temporanea), che restano 401;
- `/oauth/token`, che continua a rinnovare i collegamenti anche a funzione spenta;
- interruttore, durata dei collegamenti, permessi e strumenti.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `connettore-mcp`: risposta agli assistenti già collegati quando la funzione è spenta.

## Impact

- `src/worker/mcp/oauth.ts`, `tests/api/connettore.test.ts`, `docs/connettore-mcp.md`.
- Sicurezza: tocca il controllo degli accessi del connettore. A funzione spenta nessuna chiamata passa, come prima;
  cambia solo il codice del rifiuto. Che la funzione sia spenta si vede già dalla registrazione delle app.
- Dati personali (GDPR): nessun impatto.
- Database, dipendenze e configurazione: nessuna modifica.
