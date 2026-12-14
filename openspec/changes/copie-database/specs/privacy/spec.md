## ADDED Requirements

### Requirement: Copie di sicurezza nell'informativa
L'informativa SHALL indicare che ogni settimana il sito fa una copia di sicurezza completa del database, dove viene
conservata (archivio privato su Cloudflare e Drive condiviso dell'associazione, aperto solo al direttivo) e che ogni
copia viene cancellata dopo 8 settimane, così un dato cancellato dal sito sparisce anche dalle copie entro due mesi.

#### Scenario: Lettura dell'informativa
- **WHEN** un socio legge la parte sui dati di gestione dell'informativa
- **THEN** trova la copia settimanale, dove sta e che dura 8 settimane
