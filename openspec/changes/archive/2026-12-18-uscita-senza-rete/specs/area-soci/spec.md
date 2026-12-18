## ADDED Requirements

### Requirement: Se serve aiuto nella scheda del giorno
Con la funzione "Uscita senza rete" accesa, la scheda "Il giorno dell'uscita" SHALL avere la sezione "Se serve aiuto"
con la chiamata al 112 e "Manda la mia posizione", che legge il GPS e apre un SMS con coordinate e link a Maps,
indirizzato al contatto del giorno se ha un numero, lasciando a schermo le coordinate da copiare. La posizione SHALL NOT
essere inviata al sito e tutto SHALL funzionare senza internet.

#### Scenario: Socio in difficoltà senza rete dati
- **WHEN** un socio senza internet preme "Manda la mia posizione" e il contatto del giorno è "Marco 333 1234567"
- **THEN** si apre un SMS a 3331234567 con le sue coordinate e il link a Maps, e il sito non riceve nulla

#### Scenario: GPS negato
- **WHEN** il socio nega l'accesso alla posizione
- **THEN** il sito spiega come consentirlo e lascia comunque il 112 e il contatto del giorno

### Requirement: Diario scritto senza rete
Con il diario acceso, senza rete il socio SHALL poter salvare la nota del diario di un'uscita del giorno o passata:
la nota SHALL comparire subito con l'indicazione "Si salva quando torna la rete" ed essere inviata dalla coda delle
azioni senza rete.

#### Scenario: Nota in vetta
- **WHEN** un socio senza segnale scrive "Vista fino al mare" nel diario dell'uscita di oggi
- **THEN** la nota compare sotto l'uscita con "Si salva quando torna la rete" e parte al ritorno del segnale
