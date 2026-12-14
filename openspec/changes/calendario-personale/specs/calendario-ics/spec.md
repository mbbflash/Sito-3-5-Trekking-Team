## ADDED Requirements

### Requirement: Calendario personale del socio
Un socio attivo SHALL poter creare un link personale `GET /calendario/<codice>.ics` (codice casuale di 32 byte) con le uscite pubblicate a cui è iscritto dagli ultimi 60 giorni in poi, escluse le iscrizioni disdette, nello stesso formato del feed. Codice sconosciuto, socio disattivato o funzione `calendario_personale` spenta SHALL dare 404.

#### Scenario: Socio iscritto a due uscite
- **WHEN** un socio iscritto a due uscite e in lista d'attesa per una terza apre il suo link
- **THEN** il calendario ha tre eventi e il terzo ha il titolo che comincia con "In lista d'attesa: "

#### Scenario: Iscrizione disdetta
- **WHEN** il socio disdice un'iscrizione
- **THEN** quell'uscita sparisce dal suo calendario alla lettura successiva

#### Scenario: Link cambiato
- **WHEN** il socio cambia il link
- **THEN** il vecchio indirizzo risponde 404 e il nuovo funziona
