## ADDED Requirements

### Requirement: Pagina Sostienici
Il sito SHALL avere una pagina di base `sostienici` con titolo "Sostienici", pubblica su `/sostienici` solo quando
l'interruttore `donazioni` di "Funzioni del sito" è acceso. L'interruttore SHALL valere spento finché il direttivo
non lo cambia.

#### Scenario: Interruttore acceso
- **WHEN** il direttivo accende "Donazioni" e un visitatore apre `/sostienici`
- **THEN** vede la pagina con le agevolazioni fiscali, le loro condizioni e il riquadro per il bonifico

#### Scenario: Interruttore spento
- **WHEN** l'interruttore "Donazioni" è spento e un visitatore apre `/sostienici`
- **THEN** vede "Pagina non trovata", l'API `/api/pagine/sostienici` risponde 404 e la mappa del sito non elenca la pagina

#### Scenario: Interruttore mai toccato
- **WHEN** il direttivo non ha mai cambiato l'interruttore "Donazioni"
- **THEN** l'interruttore vale spento

### Requirement: Testo fiscale di partenza
Il contenuto di partenza della pagina SHALL dire che le erogazioni liberali in denaro all'associazione, APS iscritta al
RUNTS, danno diritto a scelta alla detrazione IRPEF del 30% fino a 30.000 € l'anno oppure alla deduzione nel limite del
10% del reddito complessivo dichiarato (art. 83 del D.Lgs. 117/2017). SHALL dire anche che servono un pagamento
tracciabile, che contanti e quota associativa non danno diritto alle agevolazioni e come chiedere la ricevuta.

#### Scenario: Pagina mai modificata
- **WHEN** il direttivo non ha mai pubblicato la pagina Sostienici e l'interruttore è acceso
- **THEN** il visitatore legge detrazione del 30% o deduzione del 10%, le condizioni e come chiedere la ricevuta

### Requirement: Riquadro per donare
Il blocco `donazione` SHALL mostrare l'intestatario "Tre Quinti Trekking APS", l'IBAN dell'associazione (lo stesso
della quota associativa) con un pulsante per copiarlo e la causale con un pulsante per copiarla. L'IBAN MUST NOT
essere modificabile dall'editor; causale (fino a 120 caratteri) e nota (fino a 300 caratteri) sì.

#### Scenario: Copiare l'IBAN
- **WHEN** un visitatore preme "Copia IBAN"
- **THEN** l'IBAN senza spazi finisce negli appunti e il pulsante conferma la copia

#### Scenario: IBAN mandato dall'editor
- **WHEN** una richiesta di salvataggio della pagina contiene un campo `iban` nel blocco `donazione`
- **THEN** il campo viene scartato e la pagina mostra sempre l'IBAN dell'associazione

### Requirement: Link nel piè di pagina
Quando l'interruttore `donazioni` è acceso, il piè di pagina del sito SHALL mostrare il link "Sostienici" verso
`/sostienici` accanto a Privacy e Statuto; quando è spento il link MUST NOT comparire.

#### Scenario: Link visibile
- **WHEN** l'interruttore è acceso
- **THEN** ogni pagina del sito ha nel piè di pagina il link "Sostienici"
