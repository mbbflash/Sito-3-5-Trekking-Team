## ADDED Requirements

### Requirement: Restrizioni aggiuntive della pagina
La Content-Security-Policy della pagina SHALL includere anche `base-uri 'self'`, `form-action 'self'`, `object-src 'none'` e `frame-ancestors 'none'`.

#### Scenario: Modulo inserito da un attacco
- **WHEN** un testo inserito nella pagina prova a mandare un modulo a un'altra origine o a cambiare l'indirizzo base
- **THEN** la Content-Security-Policy lo blocca

#### Scenario: Plugin del browser
- **WHEN** la pagina prova a caricare un oggetto `<object>` o `<embed>`
- **THEN** la Content-Security-Policy lo blocca
