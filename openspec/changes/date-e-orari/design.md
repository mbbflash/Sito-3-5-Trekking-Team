## Decisions

- **SEQUENCE senza colonna nuova**: gli eventi non hanno una data di modifica e aggiungerla toccherebbe lo schema. `SEQUENCE` vale i minuti passati dal 1 gennaio 2026: ogni .ics generato dopo ha un numero più alto, così il calendario che riceve il file di una modifica o di un annullamento aggiorna l'evento invece di ignorarlo.
- **Ora di Roma**: si calcola lo scarto, poi lo si ricalcola sull'istante trovato; nelle notti del cambio d'ora il secondo scarto è quello giusto. Le ore che non esistono (2:30 della notte di marzo) cadono sull'ora dopo, come fanno i calendari.
- **Uscita fatta**: la data di Roma entra nella condizione SQL come testo, perché la condizione è usata in nove query con parametri diversi; è calcolata dal server e controllata con l'espressione della data, quindi non può contenere altro.
- **Ore già salvate**: le uscite già in archivio con "8.30" sono lette con la stessa funzione di controllo nel calendario e nei dati per Google; non serve correggere il database.

## Risks / Trade-offs

- [Clienti che mostrano "evento aggiornato" a ogni lettura del feed] → è il comportamento atteso dei calendari in abbonamento, che rileggono tutto il feed comunque.
