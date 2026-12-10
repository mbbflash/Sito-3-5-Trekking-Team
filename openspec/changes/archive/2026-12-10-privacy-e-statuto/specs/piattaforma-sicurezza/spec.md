## MODIFIED Requirements

### Requirement: Intestazioni della pagina
La risposta su `/` SHALL includere una Content-Security-Policy che limita script, stili, font e immagini alle origini necessarie, senza origini esterne per stili e caratteri, e `X-Frame-Options: DENY`.

#### Scenario: Inserimento in iframe
- **WHEN** un sito terzo prova a incorporare la pagina in un iframe
- **THEN** il browser lo blocca

#### Scenario: Foglio di stile esterno
- **WHEN** la pagina prova a caricare un foglio di stile da un'altra origine
- **THEN** la Content-Security-Policy lo blocca
