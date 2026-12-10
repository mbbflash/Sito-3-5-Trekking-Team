## ADDED Requirements

### Requirement: Intestazioni di sicurezza su ogni risposta
Ogni risposta del Worker (pagine, API, file serviti dal Worker, errori) SHALL includere
`Strict-Transport-Security: max-age=31536000`, `X-Content-Type-Options: nosniff` e
`Referrer-Policy: strict-origin-when-cross-origin`.

#### Scenario: Risposta di un'API
- **WHEN** un browser chiama `GET /api/eventi`
- **THEN** la risposta ha le tre intestazioni

#### Scenario: Pagina dell'applicazione
- **WHEN** un browser apre `/`
- **THEN** la risposta ha le tre intestazioni oltre a Content-Security-Policy e `X-Frame-Options: DENY`
