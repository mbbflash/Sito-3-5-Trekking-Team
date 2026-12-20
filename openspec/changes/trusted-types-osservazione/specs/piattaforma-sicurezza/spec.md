## ADDED Requirements

### Requirement: Trusted Types in osservazione
Le pagine del sito SHALL avere l'intestazione `Content-Security-Policy-Report-Only: require-trusted-types-for 'script'`.
Ogni scrittura di HTML o di indirizzi di script del frontend SHALL passare dalla politica `tq`, che ammette script solo
dal sito e da Turnstile. Le violazioni SHALL finire nel registro degli errori senza il testo scritto.

#### Scenario: Pagina del sito
- **WHEN** il browser chiede `/eventi`
- **THEN** la risposta ha l'intestazione di osservazione e la Content-Security-Policy resta quella di prima

#### Scenario: Scrittura senza la politica
- **WHEN** un punto del frontend scrive HTML con una stringa semplice in un browser con Trusted Types
- **THEN** la scrittura avviene e il registro degli errori riceve "Trusted Types" con il tipo di scrittura e il file
