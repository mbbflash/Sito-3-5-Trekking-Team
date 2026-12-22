## ADDED Requirements

### Requirement: Email di accesso e conto PayPal nel registro
Il registro SHALL avere una voce quando il direttivo aggiunge, toglie o rende principale un'email di un socio, senza
l'indirizzo, e quando cambia o toglie il conto PayPal.

#### Scenario: Conto PayPal cambiato
- **WHEN** un membro del direttivo cambia il nome paypal.me
- **THEN** il registro dice chi l'ha cambiato, quando e il nome nuovo

### Requirement: Autore conservato nell'unione
Unendo due righe della stessa persona, quello che la riga cancellata aveva fatto nel direttivo SHALL restare a nome della
persona unita.

#### Scenario: Unione di un membro del direttivo
- **WHEN** si unisce la riga di un membro del direttivo a un'altra
- **THEN** le sue voci del registro mostrano ancora il suo nome
