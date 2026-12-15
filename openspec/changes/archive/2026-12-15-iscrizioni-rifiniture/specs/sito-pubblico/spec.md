## MODIFIED Requirements

### Requirement: Invito a diventare socio
La voce "Diventa socio" del menu, la fascia "Cammina con noi tutto l'anno" e l'invito "Non sei ancora socio?" della pagina di un'uscita SHALL NOT comparire a chi ha fatto l'accesso, anche se la quota dell'anno in corso non è pagata: la quota da rinnovare è segnalata in area soci e nel menu del profilo.

#### Scenario: Socio in regola
- **WHEN** un socio con la quota dell'anno pagata è entrato e apre la home
- **THEN** il menu non mostra "Diventa socio" e in fondo alla pagina non c'è la fascia con l'invito

#### Scenario: Direttivo senza quota dell'anno
- **WHEN** un membro del direttivo senza quota dell'anno è entrato e apre la pagina di un'uscita
- **THEN** non vede "Diventa socio", la fascia con l'invito né "Non sei ancora socio?"
