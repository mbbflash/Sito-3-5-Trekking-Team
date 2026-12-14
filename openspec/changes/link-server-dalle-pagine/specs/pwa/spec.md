## ADDED Requirements

### Requirement: Navigazioni verso le API senza copia offline
Il service worker SHALL lasciare andare in rete, senza passare dalla copia offline, le navigazioni del browser verso
`/api/...` (per esempio l'avvio dell'accesso con Google), così i rimandi del server arrivano al browser invariati.

#### Scenario: Accesso con Google dall'app installata
- **WHEN** un utente con il service worker attivo apre `/api/auth/google?scopo=adesione`
- **THEN** il browser segue il rimando del server
