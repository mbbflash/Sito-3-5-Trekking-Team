## ADDED Requirements

### Requirement: Il tuo calendario
La scheda "I miei eventi" SHALL mostrare, se la funzione `calendario_personale` è accesa, la card "Il tuo calendario": senza link offre "Crea il mio calendario"; con il link offre "Google Calendar", "Apple e Outlook" (indirizzo `webcal://`), "Copia link", "Cambia link" (con conferma, il vecchio smette di funzionare) e "Disattiva".

#### Scenario: Primo uso
- **WHEN** il socio preme "Crea il mio calendario"
- **THEN** compaiono i pulsanti per aggiungerlo e copiarlo

#### Scenario: Funzione spenta
- **WHEN** il direttivo spegne la funzione
- **THEN** la card non compare
