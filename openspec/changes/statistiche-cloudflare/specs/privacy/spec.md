## ADDED Requirements

### Requirement: Statistiche di visita senza cookie
L'informativa SHALL dire che il sito usa Cloudflare Web Analytics per statistiche di visita aggregate e anonime
(pagine viste, provenienza, tipo di dispositivo), senza cookie e senza dati salvati sul dispositivo, e SHALL NOT
dire che il sito non usa statistiche di terzi.

#### Scenario: Lettura dell'informativa
- **WHEN** un visitatore apre `/privacy`
- **THEN** trova le statistiche anonime di Cloudflare Web Analytics, senza cookie, tra i fornitori e nella parte sui cookie
