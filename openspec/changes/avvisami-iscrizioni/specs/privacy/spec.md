## ADDED Requirements

### Requirement: Richieste di avviso all'apertura
L'informativa SHALL dire che "Avvisami" salva solo quale socio ha chiesto l'avviso per quale uscita, per mandare
un'email all'apertura delle iscrizioni. La pulizia giornaliera SHALL cancellare le richieste delle uscite passate e lo
scarico dei propri dati SHALL elencarle.

#### Scenario: Cancellazione dopo l'uscita
- **WHEN** la pulizia giornaliera gira il giorno dopo un'uscita
- **THEN** le richieste di avviso di quell'uscita non ci sono più
