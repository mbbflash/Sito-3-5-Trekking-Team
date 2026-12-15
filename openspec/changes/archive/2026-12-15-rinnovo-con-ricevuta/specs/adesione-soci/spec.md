## MODIFIED Requirements

### Requirement: Caricamento della ricevuta
Il modulo d'iscrizione SHALL offrire un riquadro per caricare la ricevuta del pagamento toccandolo o trascinandoci un file, SHALL mostrare nome e dimensione del file scelto con la possibilità di toglierlo e SHALL avvisare prima dell'invio se il file non è un PDF, JPG, PNG o WebP fino a 5 MB. La ricevuta SHALL restare facoltativa.

#### Scenario: File troppo grande
- **WHEN** il visitatore sceglie una ricevuta di più di 5 MB
- **THEN** il riquadro mostra subito l'avviso e il file non viene tenuto

#### Scenario: Ricevuta scelta
- **WHEN** il visitatore sceglie un PDF valido
- **THEN** il riquadro mostra nome e dimensione del file e il pulsante "Togli"

#### Scenario: Screenshot WebP
- **WHEN** il visitatore sceglie uno screenshot in formato WebP di 300 KB
- **THEN** il file viene accettato e salvato con la richiesta

## ADDED Requirements

### Requirement: Pagamento con PayPal nel modulo di adesione
Quando il direttivo ha attivato il pagamento con PayPal, il modulo di adesione SHALL chiedere "Come paghi?" con le
scelte Bonifico e PayPal; con PayPal SHALL mostrare il pulsante "Paga con PayPal" che apre il link paypal.me
dell'associazione con l'importo della tessera scelta e l'invito a scegliere "Amici e familiari" e a scrivere la
causale nella nota. La richiesta SHALL salvare il modo di pagamento scelto. Con PayPal non attivo il modulo SHALL
mostrare solo il bonifico e salvare `bonifico`.

#### Scenario: PayPal attivo
- **WHEN** PayPal è attivo con il nome `TreQuintiProva` e il visitatore sceglie tessera sostenitore e PayPal
- **THEN** il pulsante "Paga con PayPal" apre `https://paypal.me/TreQuintiProva/10EUR`

#### Scenario: PayPal spento
- **WHEN** il direttivo ha spento il pagamento con PayPal
- **THEN** il modulo non mostra né la domanda "Come paghi?" né il pulsante PayPal
