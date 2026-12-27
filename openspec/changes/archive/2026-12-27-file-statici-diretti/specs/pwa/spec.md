## ADDED Requirements

### Requirement: File salvati per l'uso senza rete
Il service worker SHALL salvare all'installazione i file delle pagine che funzionano anche senza rete e SHALL NOT salvare quelli
che servono solo con la rete (editor delle pagine, Nuova uscita, statistiche, foglio soci, social, consumi e ricevute del direttivo,
quiz della serata). Una pagina salvata MUST NOT dipendere da un file non salvato, e la CI SHALL controllarlo.

#### Scenario: Presenze senza segnale
- **WHEN** un membro del direttivo, senza rete, apre dall'app la scheda dell'uscita per segnare le presenze
- **THEN** la pagina si apre dai file salvati

#### Scenario: Editor con la rete
- **WHEN** un membro del direttivo apre l'editor di una pagina con la connessione attiva
- **THEN** i file dell'editor si scaricano in quel momento
