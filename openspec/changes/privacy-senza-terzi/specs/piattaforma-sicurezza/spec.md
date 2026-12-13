## MODIFIED Requirements

### Requirement: Intestazioni della pagina
La risposta su `/` SHALL includere una Content-Security-Policy che limita script, stili, font e immagini all'origine del sito (più `data:` e `blob:` per le immagini), senza origini esterne per stili, caratteri e immagini, e `X-Frame-Options: DENY`.

#### Scenario: Inserimento in iframe
- **WHEN** un sito terzo prova a incorporare la pagina in un iframe
- **THEN** il browser lo blocca

#### Scenario: Foglio di stile esterno
- **WHEN** la pagina prova a caricare un foglio di stile da un'altra origine
- **THEN** la Content-Security-Policy lo blocca

#### Scenario: Immagine esterna
- **WHEN** la pagina prova a caricare un'immagine da un'altra origine
- **THEN** la Content-Security-Policy la blocca e il browser non contatta quell'origine
