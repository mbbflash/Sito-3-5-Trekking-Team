## MODIFIED Requirements

### Requirement: Uscita senza rete
Premendo "Esci" quando il sito non risponde (senza rete o per un errore) il sito SHALL cancellare comunque i dati del socio dal
dispositivo e SHALL avvisare che l'accesso sul sito non è ancora chiuso. SHALL chiuderlo appena torna la rete o alla prima
apertura, anche a pagina chiusa nel frattempo, prima di mostrare l'area soci. Un nuovo accesso riuscito SHALL annullare la
chiusura in sospeso.

#### Scenario: Esci offline
- **WHEN** il socio preme Esci senza connessione
- **THEN** compare l'avviso e, al ritorno della rete, la sessione si chiude anche sul server

#### Scenario: Pagina chiusa prima del ritorno della rete
- **WHEN** il socio preme Esci senza connessione, chiude la pagina e più tardi qualcuno riapre il sito con la rete
- **THEN** la sessione si chiude e compare il modulo di accesso
