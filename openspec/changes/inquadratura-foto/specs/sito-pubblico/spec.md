## ADDED Requirements

### Requirement: Inquadratura delle foto
Le foto di intestazioni e fasce SHALL essere ritagliate attorno al soggetto scelto per ciascuna foto (persone o cime),
non sul centro geometrico, sia da computer sia da telefono. Una foto senza punto scelto SHALL restare centrata.

#### Scenario: Home da telefono
- **WHEN** un visitatore apre la home su un telefono
- **THEN** nell'intestazione si vede la persona in primo piano della foto e non solo il pendio vuoto

#### Scenario: Foto senza punto scelto
- **WHEN** una foto non ha un punto di inquadratura
- **THEN** viene ritagliata dal centro come prima
