## MODIFIED Requirements

### Requirement: Calendario e archivio uscite
La pagina Uscite SHALL elencare le uscite da oggi in poi (`GET /api/eventi`) con data, titolo, tipo, dati tecnici, posti, iscritti e numero di persone in lista d'attesa, e SHALL offrire una vista archivio delle uscite passate (`GET /api/archivio`, massimo 300) con link alla pagina dell'uscita quando pubblicata. Un'uscita piena SHALL mostrare "Completa" con il numero di persone in coda e, se la lista è attiva per tutti e l'uscita è aperta ai non soci, il pulsante "Mettiti in lista d'attesa".

#### Scenario: Uscita con pagina pubblicata
- **WHEN** un'uscita in archivio ha la pagina pubblicata
- **THEN** il suo titolo è un link a `/uscite/<id>`

#### Scenario: Uscita piena
- **WHEN** un'uscita aperta ai non soci con lista "Per tutti" ha tutti i posti occupati e 3 persone in coda
- **THEN** la scheda mostra "Completa, 3 in lista d'attesa" e il pulsante "Mettiti in lista d'attesa"

### Requirement: Numeri della comunità
L'endpoint pubblico `GET /api/numeri` SHALL restituire il numero di soci attivi, di escursioni passate e di presenze totali alle uscite passate, con cache pubblica di 10 minuti, e l'anno da cui partono escursioni (`uscite_dal`) e presenze (`presenze_dal`). La home SHALL indicare quegli anni nelle etichette dei numeri. Le persone rimaste in lista d'attesa SHALL NOT contare tra le presenze.

#### Scenario: Lettura numeri
- **WHEN** la home viene caricata
- **THEN** i tre valori vengono letti da `/api/numeri` e mostrati in home

#### Scenario: Escursioni e presenze da anni diversi
- **WHEN** la prima escursione passata è del 2023 e la prima presenza registrata è in un'uscita del 2025
- **THEN** la home mostra "escursioni in archivio dal 2023" e "presenze alle uscite dal 2025"

#### Scenario: Nessuna uscita passata
- **WHEN** non ci sono escursioni passate
- **THEN** `uscite_dal` e `presenze_dal` sono `null` e le etichette non hanno "dal"

#### Scenario: Coda esclusa dalle presenze
- **WHEN** un'uscita passata aveva 10 iscritti e 2 persone rimaste in coda
- **THEN** le presenze di quell'uscita contano 10
