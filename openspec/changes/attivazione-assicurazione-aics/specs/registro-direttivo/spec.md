## ADDED Requirements

### Requirement: Voci AICS nel registro
La copia dei dati di un socio per AICS, il segno "fatto su AICS" e il suo annullamento SHALL essere registrati con chi, quando, azione e nome del socio, nella stessa operazione della modifica. Queste voci MUST NOT contenere codice fiscale, data e luogo di nascita, indirizzo o altri dati anagrafici.

#### Scenario: Socio segnato su AICS
- **WHEN** un membro del direttivo preme "Fatto su AICS" per una richiesta
- **THEN** il registro mostra chi, quando e "fatto su AICS" con nome e cognome del socio, senza codice fiscale
