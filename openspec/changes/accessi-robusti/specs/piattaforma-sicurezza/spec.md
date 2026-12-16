## MODIFIED Requirements

### Requirement: Protezione CSRF
Ogni richiesta API diversa da GET con intestazione `Origin` diversa dall'origine del sito SHALL essere rifiutata con 403. Senza `Origin`, una richiesta SHALL essere rifiutata con 403 se il browser la segna con `Sec-Fetch-Site` diverso da `same-origin` o `none`. Il cookie di sessione SHALL essere `SameSite=Lax`.

#### Scenario: Richiesta da altro sito
- **WHEN** una pagina esterna invia un POST a `/api/admin/eventi`
- **THEN** la risposta è 403 "Origine non valida"

#### Scenario: Richiesta senza Origin da altro sito
- **WHEN** arriva un POST senza `Origin` con `Sec-Fetch-Site: cross-site`
- **THEN** la risposta è 403 "Origine non valida"

## ADDED Requirements

### Requirement: Risposte di errore di Turnstile
Una risposta 4xx o 429 del servizio Turnstile SHALL valere come verifica rifiutata; solo un errore di rete o una risposta 5xx SHALL far passare l'invio come servizio non raggiungibile.

#### Scenario: Turnstile risponde 429
- **WHEN** la verifica Turnstile di un modulo pubblico riceve 429
- **THEN** l'invio viene rifiutato con il messaggio della verifica anti-robot
