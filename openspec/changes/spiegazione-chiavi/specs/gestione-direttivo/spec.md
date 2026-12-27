## ADDED Requirements

### Requirement: Spiegazione delle chiavi del sito
Per ogni chiave conosciuta dell'elenco il pannello SHALL scrivere a cosa serve, dove è salvata e cosa succede se scade, con un link ai
passi per rinnovarla. Il pannello MUST NOT mostrare valori di chiavi o di secret.

#### Scenario: Chiave conosciuta
- **WHEN** nell'elenco c'è `GH_BILLING_TOKEN`
- **THEN** sotto si legge che serve a leggere minuti e spesa di Actions, dove è salvata, che se scade si ferma la sezione GitHub Actions
  della scheda Consumi, e c'è il link per rinnovarla

### Requirement: Nota per le chiavi aggiunte a mano
Una chiave che il sito non conosce SHALL avere una nota facoltativa di al massimo 200 caratteri. Il campo MUST dire di non scrivere il
valore della chiave. Le chiavi salvate senza nota restano valide.

#### Scenario: Chiave aggiunta a mano
- **WHEN** il direttivo aggiunge una chiave che il sito non conosce, scrive "Chiave delle mappe" nella nota e salva
- **THEN** riaprendo l'elenco la nota è ancora lì

### Requirement: Gli altri secret del sito
Sotto il modulo il pannello SHALL mostrare in sola lettura, in due sezioni chiuse, le chiavi che non scadono, con le stesse
informazioni delle altre, e le impostazioni salvate come secret, con il nome e che cosa contengono. Il link alla guida completa SHALL
essere visibile senza aprire le sezioni.

#### Scenario: Chiavi di Google
- **WHEN** il direttivo apre "Chiavi senza scadenza"
- **THEN** trova gli account di servizio Google dei fogli e delle email e l'accesso con Google, senza campi da compilare

#### Scenario: Fogli e cartelle
- **WHEN** il direttivo apre "Impostazioni salvate come secret"
- **THEN** legge che cosa indica `FOGLIO_SOCI_ID` e non ne vede il valore

### Requirement: Guida e pannello con gli stessi testi
Le spiegazioni del pannello e le tabelle dei secret nella guida del progetto MUST coincidere: `npm run lint`, che gira su ogni PR anche
di soli documenti, SHALL fallire se una riga manca da una delle due parti o se un testo è diverso, e dire quale.

#### Scenario: Cambia solo la guida
- **WHEN** una PR cambia nella guida dove è salvata una chiave e non il testo del pannello
- **THEN** il controllo è rosso e nomina quella chiave
