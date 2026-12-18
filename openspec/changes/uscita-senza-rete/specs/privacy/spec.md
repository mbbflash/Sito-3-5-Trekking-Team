## ADDED Requirements

### Requirement: Uscita senza rete nell'informativa
L'informativa SHALL spiegare che la posizione usata da "Dove sono?" e da "Manda la mia posizione" è letta solo sul
telefono e non arriva al sito, che il sito salva sul telefono del socio le pagine e le tracce delle uscite a cui è
iscritto e la coda delle modifiche fatte senza rete, e che sul telefono del direttivo restano per il solo giorno
dell'uscita i nomi degli iscritti per segnare le presenze, tutto cancellato all'uscita dall'account.

#### Scenario: Visitatore legge l'informativa
- **WHEN** un visitatore apre `/privacy`
- **THEN** trova come vengono trattate posizione, copie offline delle uscite e presenze del giorno
