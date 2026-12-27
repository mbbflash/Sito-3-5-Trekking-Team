## ADDED Requirements

### Requirement: Rinnovo solo con il collegamento in ordine
`/oauth/token` SHALL rilasciare o rinnovare un token solo se il collegamento esiste, ha meno di 30 giorni e la persona è
attiva, nel direttivo e senza password temporanea. Altrimenti SHALL rispondere `invalid_grant` con il motivo e SHALL
revocare l'autorizzazione, così l'assistente chiede di ricollegarsi invece di riprovare.

#### Scenario: Collegamento oltre i 30 giorni
- **WHEN** un assistente collegato 31 giorni fa chiede di rinnovare l'accesso
- **THEN** riceve `invalid_grant` con scritto che il collegamento è scaduto, e l'autorizzazione è revocata

#### Scenario: Collegamento tolto
- **WHEN** il collegamento è stato tolto dal sito e l'assistente chiede di rinnovare l'accesso
- **THEN** riceve `invalid_grant` con scritto che il collegamento è stato tolto

#### Scenario: Persona uscita dal direttivo
- **WHEN** alla persona collegata è stato tolto il ruolo Direttivo e il suo assistente chiede di rinnovare l'accesso
- **THEN** riceve `invalid_grant` con scritto che il connettore è riservato al direttivo

#### Scenario: Collegamento in ordine
- **WHEN** un assistente con il collegamento in ordine rinnova l'accesso
- **THEN** riceve un token nuovo che funziona
