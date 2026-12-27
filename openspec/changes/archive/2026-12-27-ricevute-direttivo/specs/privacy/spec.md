## ADDED Requirements

### Requirement: Ricevute emesse nell'informativa
L'informativa SHALL dire che, quando qualcuno chiede una ricevuta di donazione o di quota, il direttivo conserva i dati
stampati sulla ricevuta (nome, codice fiscale, indirizzo se indicato, importo, data e mezzo del pagamento) per 10 anni
dall'emissione come documento contabile, visibili solo al direttivo, con base giuridica nell'obbligo di legge.
"Scarica i miei dati" SHALL elencare le ricevute intestate al socio con numero, tipo, importo, data di emissione e
stato.

#### Scenario: Informativa
- **WHEN** un visitatore legge l'informativa privacy
- **THEN** trova che i dati delle ricevute restano 10 anni e li vede solo il direttivo

#### Scenario: Dati scaricati dal socio
- **WHEN** un socio a cui è stata emessa la ricevuta 01/27-A scarica i suoi dati
- **THEN** il file contiene quella ricevuta con numero, tipo, importo, data e stato
