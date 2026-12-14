## ADDED Requirements

### Requirement: Verifica anti-robot nell'informativa
L'informativa SHALL dire che i moduli di adesione e di iscrizione alle uscite usano Cloudflare Turnstile per distinguere le persone dai programmi automatici, che Turnstile legge dal browser dati tecnici come l'indirizzo IP senza cookie di profilazione, e che il sito conta gli invii per indirizzo IP per un'ora.

#### Scenario: Lettura dell'informativa
- **WHEN** un visitatore apre `/privacy`
- **THEN** trova la verifica anti-robot di Cloudflare Turnstile tra i servizi di Cloudflare e il limite di invii per indirizzo
