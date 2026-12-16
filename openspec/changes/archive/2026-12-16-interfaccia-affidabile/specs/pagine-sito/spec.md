## ADDED Requirements

### Requirement: Salvataggi dell'editor in fila
Nell'editor delle pagine il salvataggio automatico e quello di Pubblica SHALL partire uno dopo l'altro, così che due salvataggi insieme non diano un falso avviso di modifica da parte di qualcun altro. Ctrl+Z e Ctrl+Y in un campo fuori dalla tela MUST NOT annullare o ripetere le modifiche ai blocchi.

#### Scenario: Pubblica durante l'autosalvataggio
- **WHEN** il direttivo preme Pubblica mentre parte il salvataggio automatico
- **THEN** i salvataggi vanno in fila e non compare l'avviso di conflitto

### Requirement: Pulsanti dei blocchi verso il server
I pulsanti dei blocchi che puntano a `/foto`, `/api`, `/quiz` o a un file SHALL aprire l'indirizzo con una navigazione completa, come i link nel testo.

#### Scenario: Pulsante verso il quiz
- **WHEN** un visitatore tocca un pulsante di un blocco che porta a `/quiz`
- **THEN** si apre il quiz e non "Pagina non trovata"
