# Spec Delta

## MODIFIED Requirements

### Requirement: Pubblicazione
Una pagina SHALL essere visibile al pubblico (`GET /api/eventi/:id/pagina`) solo se `pagina_pubblicata = 1`; una bozza SHALL essere visibile solo al direttivo e restituire 404 agli altri.

#### Scenario: Bozza
- **WHEN** un visitatore apre `/uscite/<id>` di una pagina non pubblicata
- **THEN** vede "Pagina non trovata"
