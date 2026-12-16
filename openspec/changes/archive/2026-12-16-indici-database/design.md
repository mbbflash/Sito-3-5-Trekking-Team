## Decisions

- **Indici su espressione e parziali**: le query cercano `lower(email)` e `lower(email_ospite)` con `utente_id IS NULL`; gli indici usano la stessa espressione e la stessa condizione, altrimenti SQLite non li userebbe. Le colonne quasi sempre vuote (`passaggio_id`, `comunicazione_id`) hanno indici parziali, più piccoli.
- **Solo dove serve**: le chiavi esterne con `ON DELETE SET NULL` verso tabelle piccole (autori di registro, pagine, versioni) restano senza indice: la cancellazione di un socio è rara e quelle tabelle hanno poche righe.
- **Una partita aperta**: il codice già chiude le altre partite quando ne apre una, nello stesso blocco di comandi; l'indice unico parziale lo garantisce anche in caso di errore. La migrazione chiude le aperte in più prima di crearlo, così non può fallire sui dati esistenti.

## Risks / Trade-offs

- [Scritture un po' più lente per gli indici in più] → tabelle piccole, scritture rare rispetto alle letture.
