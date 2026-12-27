## Context

`inviaEmail` dice già se un errore è momentaneo (`riprova`: rete, token, 401, 429, 5xx). Le code lo usavano solo per
fermare il giro.

## Decisions

- `spedisciCoda` riceve le righe e quattro funzioni (prendi, invia, riuscita, fallita). Ogni coda tiene le sue query.
- `riprova` lascia la riga in coda; il contatore `tentativi` sale comunque, perché serve all'ordine di lettura.
- Ordine `tentativi, id`: una riga che fallisce sempre finisce in fondo. Alternativa scartata: un limite di tempo, che
  richiede una regola diversa per ogni coda e perde email in un guasto lungo.
- Dopo le conferme si provano comunque gli avvisi: con Gmail fermo costa una o due chiamate in più, dentro le 50.
- Gli avvisi non più validi (evento passato o annullato) si saltano già prima dell'invio.

Skill Cloudflare: `workers-best-practices` (limiti della piattaforma, promesse sempre attese). Nessuna migrazione.

## Risks

Con la configurazione sbagliata la coda cresce finché non si corregge; il pannello mostra quante email sono in coda.
