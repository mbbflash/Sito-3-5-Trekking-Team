## ADDED Requirements

### Requirement: Email di primo accesso al singolo socio
Il direttivo SHALL poter inviare dall'elenco soci l'email di primo accesso a un socio attivo che non ha ancora un accesso suo ("Mai entrato"). Un nuovo invio SHALL annullare il link precedente. L'elenco SHALL mostrare lo stato dell'ultimo invito del socio (in coda, inviato con la data, usato, errore). Se l'invio email non è configurato, il pulsante SHALL dirlo senza inviare nulla. Per un socio che ha già un accesso suo la richiesta SHALL essere rifiutata.

#### Scenario: Invio a un socio nuovo
- **WHEN** il direttivo preme "Invia email" su un socio arrivato dal foglio soci e mai entrato
- **THEN** il socio riceve l'email con il link e l'elenco mostra "inviata" con la data di oggi

#### Scenario: Reinvio
- **WHEN** il direttivo reinvia l'email a un socio che ha perso la prima
- **THEN** il link della prima email non vale più e vale solo quello nuovo

#### Scenario: Socio che ha già un accesso
- **WHEN** il direttivo chiede l'invito per un socio che entra già con Google
- **THEN** la richiesta viene rifiutata e non parte nessuna email

### Requirement: Email di primo accesso a tutti i soci in regola mai entrati
Il direttivo SHALL poter inviare l'email di primo accesso, con un solo pulsante, a tutti i soci attivi con la quota dell'anno in corso che non hanno ancora un accesso suo, esclusi quelli che hanno già un invito valido in coda o inviato. Prima dell'invio il pannello SHALL mostrare quante email partiranno e chiedere conferma.

#### Scenario: Conferma con il numero
- **WHEN** il direttivo preme il pulsante e ci sono 40 soci in regola mai entrati
- **THEN** vede "Partiranno 40 email" e nessuna email parte finché non conferma

#### Scenario: Doppio clic
- **WHEN** il direttivo conferma l'invio a tutti due volte di seguito
- **THEN** ogni socio riceve una sola email

### Requirement: Limite giornaliero delle email
Il sito MUST inviare al massimo 90 email di primo accesso in 24 ore. Le email oltre il limite SHALL restare in coda e partire da sole nelle ore e nei giorni seguenti, e il pannello SHALL mostrare quante sono in coda. Un invio che fallisce SHALL essere ritentato fino a 3 volte, poi segnato come errore.

#### Scenario: Più soci del limite
- **WHEN** il direttivo conferma l'invio a 150 soci
- **THEN** partono 90 email nelle prime 24 ore, le altre 60 nel giorno seguente, e il pannello mostra la coda che scende
