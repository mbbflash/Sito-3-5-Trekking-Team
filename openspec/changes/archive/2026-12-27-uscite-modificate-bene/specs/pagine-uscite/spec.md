## MODIFIED Requirements

### Requirement: Pagina allineata alle box
Salvando le modifiche ai dati di un'uscita, nella pagina SHALL cambiare solo ciò che nasce dalle box modificate; il resto,
compresi i testi scritti a mano nelle stesse sezioni, MUST restare invariato. Se la pagina è online la nuova versione SHALL
entrare nello storico.

#### Scenario: Modifica dei dati
- **WHEN** si cambia il rientro previsto da Modifica dati
- **THEN** la sezione "Auto e punti di ritrovo" della pagina riporta il nuovo orario e le altre sezioni non cambiano

#### Scenario: Ritrovo scritto a mano
- **WHEN** nella sezione "Auto e punti di ritrovo" c'è una riga aggiunta a mano e si cambia l'ora del ritrovo
- **THEN** cambia solo la riga del ritrovo principale e quella scritta a mano resta

#### Scenario: Solo il titolo
- **WHEN** si salva un'uscita cambiando solo il titolo
- **THEN** la pagina resta identica

### Requirement: Link automatici interi
Un indirizzo https scritto nel testo SHALL diventare un link intero anche se contiene `__`, `==`, `^^` o parentesi; i segni di
formattazione e la punteggiatura subito dopo l'indirizzo SHALL restare fuori dal link. Un indirizzo lungo accorciato a
schermo MUST NOT spezzare un carattere speciale.

#### Scenario: Indirizzo con trattini bassi doppi
- **WHEN** il testo contiene `https://esempio.it/a__b__c`
- **THEN** la pagina mostra un link a quell'indirizzo, senza sottolineato dentro

#### Scenario: Indirizzo a fine frase
- **WHEN** il testo contiene `Vedi https://esempio.it/a.`
- **THEN** il link porta a `https://esempio.it/a` e il punto resta nel testo

### Requirement: Box del percorso nella nuova uscita
Il percorso "Nuova uscita" SHALL avere, per le escursioni, le box Località di partenza, Partenza a piedi, Rientro previsto e Link della traccia, e la pagina SHALL nascere con "Descrizione del percorso", "Auto e punti di ritrovo" e il pulsante della traccia già compilati, senza segnaposto «…». Il link della traccia MUST essere http o https; un link http SHALL diventare https.

#### Scenario: Pagina completa
- **WHEN** si crea un'escursione con ritrovo, ora, località di partenza, partenza a piedi e rientro
- **THEN** la pagina non ha testi da completare e "Auto e punti di ritrovo" riporta ritrovo con link alla mappa, partenza e rientro
