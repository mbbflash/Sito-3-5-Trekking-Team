## ADDED Requirements

### Requirement: Modifiche della partita non salvate
Se la partita ha modifiche non salvate, l'area amministrativa SHALL chiedere conferma prima di tornare all'elenco, di uscire e di aprire la partita ai giocatori. Senza modifiche in sospeso MUST NOT chiedere niente.

#### Scenario: Ritorno all'elenco
- **WHEN** chi conduce cambia una domanda e preme "Tutte le partite" senza aver salvato
- **THEN** il sito chiede conferma e annullando le modifiche restano nel modulo

#### Scenario: Apertura con modifiche in sospeso
- **WHEN** chi conduce cambia una domanda e preme "Apri ai giocatori" senza aver salvato
- **THEN** il sito avvisa che i giocatori troverebbero la versione salvata per ultima

### Requirement: Scritture del quiz nel foglio
"Salva nel foglio" SHALL sostituire le domande della scheda con una scrittura sola: se non riesce, la scheda MUST restare com'era. I risultati di una partita SHALL essere copiati nel foglio una volta sola, e se la copia non riesce SHALL potersi ripetere.

#### Scenario: Il foglio non risponde mentre si salvano le domande
- **WHEN** Google rifiuta la scrittura delle domande
- **THEN** chi conduce legge l'errore e nella scheda ci sono ancora le domande di prima

#### Scenario: Due "Salva i risultati" insieme
- **WHEN** "Salva i risultati" viene premuto due volte di seguito
- **THEN** nel foglio c'è una sola copia dei risultati

### Requirement: Esiti veri sul telefono del giocatore
La pagina del quiz SHALL dire "Meta salvata" solo quando il server ha salvato la meta, e SHALL dire se la Story non è stata creata. Se il primo caricamento non riesce MUST offrire "Riprova". MUST aprirsi anche se il browser blocca la memoria del telefono.

#### Scenario: Meta scritta senza rete
- **WHEN** il giocatore preme "Salva la meta" a connessione chiusa
- **THEN** il pulsante non dice "Meta salvata"

#### Scenario: Primo caricamento non riuscito
- **WHEN** il quiz non si carica e la rete torna
- **THEN** il giocatore entra premendo "Riprova"
