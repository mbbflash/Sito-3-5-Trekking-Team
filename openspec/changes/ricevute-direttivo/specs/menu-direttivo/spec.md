## MODIFIED Requirements

### Requirement: Voci dei gruppi
I gruppi SHALL contenere: Uscite (Uscite), Soci (Richieste, Soci e, con l'interruttore "Ricevute" di Funzioni del sito acceso, Ricevute), Sito (Pagine, Bacheca e documenti, Post social), Gestione (Statistiche, Impostazioni, Registro, Foglio soci, Consumi). Il gruppo Soci e la voce Richieste SHALL mostrare il numero di richieste di iscrizione nuove e proposte in attesa, se maggiore di zero.

#### Scenario: Cose in attesa
- **WHEN** ci sono 2 richieste nuove e 1 proposta
- **THEN** il gruppo "Soci" e la voce "Richieste" mostrano 3

#### Scenario: Ricevute accese
- **WHEN** l'interruttore "Ricevute" è acceso e si apre il gruppo Soci
- **THEN** le voci sono Richieste, Soci e Ricevute

#### Scenario: Ricevute spente
- **WHEN** l'interruttore "Ricevute" è spento
- **THEN** il gruppo Soci mostra solo Richieste e Soci
