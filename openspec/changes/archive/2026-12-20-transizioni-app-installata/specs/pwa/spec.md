## ADDED Requirements

### Requirement: Passaggio tra le pagine nell'app installata

Quando il sito è aperto dall'app installata, il passaggio da una pagina all'altra SHALL avvenire con una dissolvenza
breve (circa 0,2 secondi) con la testata ferma. La dissolvenza SHALL NOT comparire nel sito aperto dal browser, con
"riduci movimento" attivo, con "Animazioni: no" o nei browser che non la supportano: lì il cambio di pagina SHALL
restare immediato. L'app installata SHALL offrire le stesse funzioni del sito aperto dal browser.

#### Scenario: App installata

- **WHEN** un socio apre il sito dall'icona dell'app installata e passa dalla home a Eventi
- **THEN** la home sfuma nella pagina Eventi e la testata resta ferma

#### Scenario: Browser normale

- **WHEN** un utente apre il sito dal browser e passa dalla home a Eventi
- **THEN** la pagina Eventi compare subito, senza dissolvenza

#### Scenario: Animazioni spente

- **WHEN** un socio con "Animazioni: no" o "riduci movimento" attivo usa l'app installata
- **THEN** il cambio di pagina è immediato
