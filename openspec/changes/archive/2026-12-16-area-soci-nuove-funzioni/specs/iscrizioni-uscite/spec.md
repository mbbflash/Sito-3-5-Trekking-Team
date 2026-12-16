## ADDED Requirements

### Requirement: Promemoria secondo la preferenza del socio
Il promemoria della sera prima MUST NOT essere accodato per i soci che l'hanno spento nel Profilo. Gli ospiti e i
soci che non hanno cambiato la preferenza SHALL continuare a riceverlo. Le altre email agli iscritti (conferme,
modifiche, disdette, subentri, annullamenti, rimandi, cambi e comunicazioni) MUST NOT dipendere da questa preferenza.

#### Scenario: Socio senza promemoria
- **WHEN** alle 17 del giorno prima si accodano i promemoria e un socio iscritto li ha spenti
- **THEN** il promemoria parte per gli altri iscritti e non per lui

### Requirement: Riepilogo settimanale Nuovi eventi
Con la funzione "Riepilogo Nuovi eventi" accesa, il lunedì dalle 9 (ora italiana) il sito SHALL accodare una sola
volta a settimana un'email "Nuovi eventi" per ogni socio attivo che l'ha chiesta, con data, titolo, difficoltà e link
degli eventi pubblicati in programma (non annullati né rimandati) non ancora annunciati. Se non ci sono eventi nuovi
MUST NOT partire nessuna email. Dopo l'invio gli eventi SHALL risultare annunciati.

#### Scenario: Settimana con novità
- **WHEN** è lunedì dopo le 9, ci sono due eventi nuovi e tre soci hanno chiesto il riepilogo
- **THEN** si accodano tre email con i due eventi, e il lunedì dopo quei due eventi non ci sono più

#### Scenario: Settimana senza novità
- **WHEN** è lunedì e non ci sono eventi nuovi
- **THEN** non parte nessuna email

#### Scenario: Come smettere
- **WHEN** un socio legge il riepilogo
- **THEN** in fondo trova il link al Profilo per spegnerlo, e l'email parte con il limite giornaliero condiviso

#### Scenario: Bozza
- **WHEN** un evento è ancora in bozza il lunedì
- **THEN** non compare nel riepilogo e comparirà nel primo lunedì dopo la pubblicazione
