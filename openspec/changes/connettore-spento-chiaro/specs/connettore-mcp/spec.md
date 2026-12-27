## ADDED Requirements

### Requirement: Rifiuto a connettore spento
Con la funzione "Connettore per assistenti AI" spenta, `/mcp` SHALL rispondere 403 a ogni richiesta che presenta un token,
valido o no, con un testo che dice che il connettore è spento e senza invitare a rinnovare l'accesso. Il collegamento
SHALL restare salvato: riaccesa la funzione, l'assistente SHALL poter riprendere senza ricollegarsi, se il collegamento
non è scaduto nel frattempo.

#### Scenario: Assistente collegato e funzione spenta
- **WHEN** la funzione è spenta e un assistente con il collegamento in ordine chiama `/mcp`
- **THEN** riceve 403 con la scritta che il connettore è spento, senza l'intestazione che chiede un nuovo accesso

#### Scenario: Token scaduto e funzione spenta
- **WHEN** la funzione è spenta e un assistente chiama `/mcp` con un token scaduto o sconosciuto
- **THEN** riceve lo stesso 403, e non un 401 che lo porterebbe a rinnovare il token

#### Scenario: Funzione riaccesa
- **WHEN** la funzione viene spenta e poi riaccesa
- **THEN** l'assistente collegato prima torna a funzionare con lo stesso collegamento
