## ADDED Requirements

### Requirement: Pulsante del feed nella pagina Eventi
La pagina Eventi SHALL offrire, accanto alle schede delle viste, il pulsante "Importa in Google, Apple, Outlook" che
porta a `/calendario.ics`, con un suggerimento che dice che scarica un file con tutte le uscite da importare nel
proprio calendario.

#### Scenario: Visitatore nella pagina Eventi
- **WHEN** un visitatore apre `/eventi`
- **THEN** vede il pulsante "Importa in Google, Apple, Outlook" con link a `/calendario.ics`
