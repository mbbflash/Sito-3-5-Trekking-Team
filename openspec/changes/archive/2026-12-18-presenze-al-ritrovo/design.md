## Context

Change `registro-presenze` (archiviata): il registro si apre dal giorno dell'uscita, la card e il promemoria usano le stesse condizioni (`DA_CONTROLLARE`: uscita pubblicata, normale, con iscritti, presenze non a posto, tra 14 giorni fa e ieri).

## Decisions

- La rotta della card passa come limite superiore domani invece di oggi: stessa condizione, le uscite di oggi entrano. Il promemoria continua a passare oggi, quindi parte sempre dal giorno dopo.
- Le uscite di oggi sono in cima (ordine per data decrescente) con l'etichetta "Oggi" nei colori di accento delle etichette di stato, e "Al punto di ritrovo" al posto della data.
- Nessun nuovo interruttore: vale `promemoria_presenze`, come la card.

## Risks / Trade-offs

- Un'uscita di oggi annullata all'ultimo resta fuori dalla card (stato non normale), come prima.
