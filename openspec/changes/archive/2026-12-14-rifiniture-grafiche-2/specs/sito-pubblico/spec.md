## ADDED Requirements

### Requirement: Numeri della comunità senza riempitivi
Il blocco dei numeri della comunità SHALL comparire solo se mostra almeno un numero della comunità (escursioni, soci o
presenze da 10 in su) oltre agli anni di attività.

#### Scenario: Pochi dati
- **WHEN** escursioni, soci e presenze sono tutti sotto 10
- **THEN** la home non mostra il blocco dei numeri, nemmeno con i soli anni

### Requirement: Invito a diventare socio
La voce "Diventa socio" del menu e la fascia "Cammina con noi tutto l'anno" SHALL NOT comparire a chi è entrato ed è in
regola con la quota dell'anno in corso.

#### Scenario: Socio in regola
- **WHEN** un socio con la quota dell'anno pagata è entrato e apre la home
- **THEN** il menu non mostra "Diventa socio" e in fondo alla pagina non c'è la fascia con l'invito
