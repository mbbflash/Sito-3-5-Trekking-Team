## Why

Matteo, già iscritto alla prossima uscita, in home vede ancora "Vedi e iscriviti" nel cartello in alto. L'elenco
degli eventi e la pagina dell'evento invece dicono già "sei iscritto" e "Modifica" (change `iscrizioni-rifiniture`):
il cartello della home era rimasto indietro.

## What Changes

- Nel cartello "Prossimo evento" della home, chi ha fatto l'accesso ed è iscritto vede la riga "Tu: sei iscritto"
  (o la posizione in lista d'attesa) e il pulsante "Modifica iscrizione", che apre il modulo dell'area soci.
- Chi ha fatto l'accesso e non è iscritto vede "Iscriviti", che apre direttamente il modulo dell'area soci.
- Chi non ha fatto l'accesso vede come prima "Vedi e iscriviti" (o "Iscriviti" per le uscite aperte a tutti), che
  porta al calendario.

## Capabilities

### New Capabilities

### Modified Capabilities
- `iscrizioni-uscite`: stato dell'iscrizione anche nel cartello della home.

## Impact

- `src/app/componenti/Uscite.tsx` (`Cartello`). Nessuna API nuova: usa `/api/mie`, già letta da elenco e pagina.
- Test: `tests/e2e/area-soci.spec.ts`.
