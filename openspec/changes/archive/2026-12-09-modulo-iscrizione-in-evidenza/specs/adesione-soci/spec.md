## ADDED Requirements

### Requirement: Modulo in evidenza
Nella pagina Associazione il modulo d'iscrizione SHALL essere la prima sezione dopo il blocco in alto. I pulsanti "Diventa socio" del menu, della home e della fascia in fondo alle pagine SHALL aprire la pagina Associazione già posizionata sul modulo.

#### Scenario: Pulsante del menu
- **WHEN** un visitatore preme "Diventa socio" nel menu
- **THEN** si apre la pagina Associazione con il modulo d'iscrizione visibile

#### Scenario: Ordine della pagina
- **WHEN** un visitatore apre la pagina Associazione
- **THEN** la prima sezione sotto il blocco in alto è il modulo d'iscrizione, prima di storia e direttivo

### Requirement: Caricamento della ricevuta
Il modulo d'iscrizione SHALL offrire un riquadro per caricare la ricevuta del bonifico toccandolo o trascinandoci un file, SHALL mostrare nome e dimensione del file scelto con la possibilità di toglierlo e SHALL avvisare prima dell'invio se il file non è un PDF, JPG o PNG fino a 5 MB. La ricevuta SHALL restare facoltativa.

#### Scenario: File troppo grande
- **WHEN** il visitatore sceglie una ricevuta di più di 5 MB
- **THEN** il riquadro mostra subito l'avviso e il file non viene tenuto

#### Scenario: Ricevuta scelta
- **WHEN** il visitatore sceglie un PDF valido
- **THEN** il riquadro mostra nome e dimensione del file e il pulsante "Togli"
