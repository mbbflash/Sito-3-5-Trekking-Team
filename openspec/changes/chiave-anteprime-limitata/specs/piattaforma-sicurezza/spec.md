# Spec Delta

## MODIFIED Requirements

### Requirement: Segreti di produzione separati dalle anteprime
I job che usano i dati di produzione SHALL usare l'ambiente GitHub `produzione`. Le anteprime delle PR SHALL usare un
token Cloudflare loro, quando è configurato, e MUST NOT ricevere i secret dell'ambiente `produzione` né la chiave del
database di anteprima. Il token delle anteprime SHALL valere solo per il Worker `tre-quinti-trekking-anteprima`. Il
permesso di scrivere nella repo SHALL valere solo per il job che crea la release.

#### Scenario: Anteprima di una PR
- **WHEN** il workflow dell'anteprima gira su una PR e l'ambiente `produzione` ha la regola "solo main"
- **THEN** la run non vede il token della produzione

#### Scenario: Chiave del database di anteprima
- **WHEN** il workflow dell'anteprima gira su una PR
- **THEN** il job che legge la chiave del database di anteprima non parte
