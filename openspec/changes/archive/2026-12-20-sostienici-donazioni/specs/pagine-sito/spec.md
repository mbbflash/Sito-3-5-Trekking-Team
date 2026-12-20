## MODIFIED Requirements

### Requirement: Blocchi del sito
Oltre ai blocchi delle pagine delle uscite, le pagine del sito SHALL ammettere i blocchi `intestazione`, `fascia`,
`punti`, `affiancati`, `persone`, `domande`, `convenzioni`, `contatti`, `invito`, `automatico` (prossima uscita,
uscite successive, ultima escursione, numeri della comunità) e `donazione` (intestatario, IBAN e causale per donare,
change sostienici-donazioni). I blocchi automatici SHALL mostrare i dati attuali del database.

#### Scenario: Prossima uscita automatica
- **WHEN** la home contiene il blocco automatico "prossima uscita" e il direttivo pubblica una nuova uscita più vicina
- **THEN** la home mostra la nuova uscita senza che nessuno modifichi la pagina

#### Scenario: Membro del direttivo senza foto
- **WHEN** una persona del blocco "Persone" non ha la foto
- **THEN** la scheda mostra le iniziali del nome

#### Scenario: Blocco donazione in un'altra pagina
- **WHEN** il direttivo aggiunge il blocco "Donazione" alla pagina Associazione e la pubblica
- **THEN** la pagina Associazione mostra intestatario, IBAN e causale con i pulsanti per copiarli
