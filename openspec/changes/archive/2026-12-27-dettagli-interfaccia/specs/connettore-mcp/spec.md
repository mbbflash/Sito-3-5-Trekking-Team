## ADDED Requirements

### Requirement: Ricerca nell'elenco dei soci
Lo strumento `soci_elenco` SHALL accettare un testo da cercare in nome e cognome, senza distinguere maiuscole e accenti, applicato prima del taglio a 200 righe.

#### Scenario: Persona oltre la riga 200
- **WHEN** l'assistente cerca per cognome un socio che nell'elenco intero cadrebbe oltre la riga 200
- **THEN** la risposta lo contiene
