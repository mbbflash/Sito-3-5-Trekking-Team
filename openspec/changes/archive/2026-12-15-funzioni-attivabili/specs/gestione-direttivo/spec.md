## ADDED Requirements

### Requirement: Interruttori delle funzioni del sito
Le funzioni non essenziali del sito SHALL essere elencate in un unico registro con chiave, nome, descrizione e valore predefinito. Il direttivo SHALL poterle accendere e spegnere dalla card "Funzioni del sito" della scheda Pagine del sito (`PUT /api/admin/impostazioni/funzioni`); `GET /api/impostazioni` SHALL restituire per ognuna se è accesa, con il predefinito finché il direttivo non la cambia.

#### Scenario: Funzione mai toccata
- **WHEN** il direttivo non ha mai cambiato l'interruttore di una funzione
- **THEN** `/api/impostazioni` la riporta con il suo valore predefinito

#### Scenario: Il direttivo spegne una funzione
- **WHEN** il direttivo spegne "Calendario, Maps e Condividi nella pagina dell'evento"
- **THEN** entro un minuto le pagine degli eventi non mostrano più quei pulsanti

#### Scenario: Socio senza permessi
- **WHEN** un socio che non è del direttivo prova a cambiare un interruttore
- **THEN** riceve 403

#### Scenario: Funzione sconosciuta
- **WHEN** arriva una chiave che non è nel registro
- **THEN** la richiesta è rifiutata con 400 e nulla viene salvato
