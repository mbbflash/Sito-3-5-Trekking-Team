## MODIFIED Requirements

### Requirement: Numeri della comunità
L'endpoint pubblico `GET /api/numeri` SHALL restituire il numero di soci attivi, di escursioni passate e di presenze totali alle uscite passate, con cache pubblica di 10 minuti, e l'anno da cui partono escursioni (`uscite_dal`) e presenze (`presenze_dal`). La home SHALL indicare quegli anni nelle etichette dei numeri.

#### Scenario: Lettura numeri
- **WHEN** la home viene caricata
- **THEN** i tre valori vengono letti da `/api/numeri` e mostrati in home

#### Scenario: Escursioni e presenze da anni diversi
- **WHEN** la prima escursione passata è del 2023 e la prima presenza registrata è in un'uscita del 2025
- **THEN** la home mostra "escursioni in archivio dal 2023" e "presenze alle uscite dal 2025"

#### Scenario: Nessuna uscita passata
- **WHEN** non ci sono escursioni passate
- **THEN** `uscite_dal` e `presenze_dal` sono `null` e le etichette non hanno "dal"
