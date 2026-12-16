## Decisions

- **Menu**: `DIRETTIVO` diventa un elenco di gruppi; gruppo attivo ricavato dalla voce attiva. I gruppi riusano lo stile dell'interruttore a pillole, le voci le schede `.schede` (DESIGN.md, nessun colore nuovo). `/area/direttivo` mostra Uscite; Richieste passa a `/area/direttivo/richieste`, e il vecchio indirizzo resta servito da Uscite (nessun link rotto: chi aveva Richieste nei preferiti finisce su Uscite, con Richieste a un tocco).
- **Numerino**: stesse query `['admin','richieste']` e `['admin','proposte']` delle pagine (cache condivisa).
- **Prossima uscita**: ricavata dalla query `['admin','eventi']` già caricata (prima uscita pubblicata con data ≥ oggi); nessuna API nuova.
- **"Altro"**: `<details>` nativo con i pulsanti dentro, accessibile da tastiera, chiuso cliccando fuori.
- **Impostazioni**: i componenti esistenti (`FunzioniSito`, `InterruttoreQuiz`, `GuidaVersioni`, `ListaZaino`, email di primo accesso) si spostano senza cambiarne la logica, ognuno in un `<details>`; pagina caricata con `lazy` come le altre di Gestione.

## Risks / Trade-offs

- Chi è abituato a trovare le impostazioni in "Pagine del sito" non le trova più lì → in fondo a Pagine resta una riga "Le impostazioni ora sono in Gestione › Impostazioni" con il link, per qualche settimana.
