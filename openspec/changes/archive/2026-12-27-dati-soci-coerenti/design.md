## Context

Il progetto ha già `batchSe` (`src/worker/lib/batch.ts`): più istruzioni in una transazione, solo se una condizione è vera
in quel momento.

## Decisions

- Approvazione delle richieste e comunicazioni usano `batchSe`; se la condizione non vale più la risposta è 409.
- `accodaNuovoSocio` restituisce l'istruzione, così entra nello stesso batch dell'account.
- Il controllo sul telefono approvato sta dentro l'UPDATE della sincronizzazione, perché l'approvazione può arrivare
  mentre si legge il foglio.
- L'id della comunicazione nel batch è `MAX(id)`: la chiave è AUTOINCREMENT e il batch è una transazione.
- Le protezioni tolte coprivano tabelle create ormai da settimane. L'anteprima di una PR con una migrazione nuova può
  dare errore finché la PR non è unita; è già così per le altre tabelle.

Skill Cloudflare: `workers-best-practices`. Resta nel piano gratuito.
