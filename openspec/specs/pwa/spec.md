# pwa Specification

## Purpose

Permettere di installare il sito come app sul telefono o sul computer e di consultarne i contenuti pubblici anche senza connessione, senza mai conservare dati personali sul dispositivo.

## Requirements

### Requirement: Installabilità
Il sito SHALL fornire un manifest dell'applicazione con nome "Tre Quinti Trekking", nome breve "3/5 Trekking", icone da 192 e 512 pixel e una icona maskable, colore del tema #730b2d, sfondo bianco, apertura a schermo intero (`standalone`) e pagina iniziale sulla home. La pagina SHALL includere i metadati necessari per l'aggiunta alla schermata Home su iPhone (icona e titolo).

#### Scenario: Installazione da Android o computer
- **WHEN** un utente apre il sito con un browser che supporta l'installazione
- **THEN** il browser offre l'installazione e l'app installata si apre a schermo intero sulla home con l'icona del logo

#### Scenario: Aggiunta su iPhone
- **WHEN** un utente su iPhone usa "Aggiungi alla schermata Home"
- **THEN** l'icona è quella del logo e l'app si apre senza la barra di Safari

### Requirement: Pulsante di installazione
Quando il browser segnala che l'app può essere installata, il sito SHALL mostrare nel menu un pulsante "Installa l'app" che avvia l'installazione; il pulsante SHALL NOT comparire se l'app è già installata o il browser non lo consente. Le FAQ SHALL spiegare come aggiungere l'app su iPhone.

#### Scenario: App già installata
- **WHEN** il sito è aperto dall'app installata
- **THEN** il pulsante "Installa l'app" non compare

### Requirement: Consultazione offline dei contenuti pubblici
Dopo almeno una visita con connessione, il sito SHALL aprirsi anche senza rete e SHALL mostrare l'ultima copia disponibile di home, calendario delle uscite, archivio, numeri della comunità, pagine pubblicate delle uscite già visitate, pagine informative e immagini già scaricate. Quando la rete è disponibile SHALL essere sempre mostrata la versione aggiornata dal server.

#### Scenario: Senza segnale al punto di ritrovo
- **WHEN** un utente che ha aperto il calendario il giorno prima lo riapre senza connessione
- **THEN** vede le uscite con data, ritrovo e orario dell'ultima copia disponibile

#### Scenario: Rete disponibile
- **WHEN** un utente apre il calendario con la connessione attiva
- **THEN** vede i dati appena letti dal server, non la copia offline

### Requirement: Avviso di dati offline
Quando una schermata mostra dati presi dalla copia offline, il sito SHALL mostrare un avviso ben visibile che indica che si è offline e che i dati potrebbero non essere aggiornati. Le azioni che richiedono la rete (login, iscrizioni, moduli, area soci) SHALL mostrare un messaggio chiaro invece di un errore generico.

#### Scenario: Tentativo di iscrizione offline
- **WHEN** un utente senza rete prova a inviare il modulo di adesione
- **THEN** vede un messaggio che spiega che serve la connessione e il modulo resta compilato

### Requirement: Nessun dato personale sul dispositivo
Il service worker SHALL conservare solo risposte che il server ha esplicitamente marcato come pubbliche e conservabili. Le risposte delle API dell'area soci e del direttivo, le bozze delle pagine, le richieste diverse da GET e qualsiasi risposta che dipende dal login SHALL NOT essere conservate offline.

#### Scenario: Bozza vista dal direttivo
- **WHEN** un membro del direttivo apre l'anteprima di una pagina non pubblicata
- **THEN** la pagina non viene salvata nella copia offline

#### Scenario: Area soci senza rete
- **WHEN** un socio apre l'area soci senza connessione
- **THEN** vede un messaggio che l'area soci richiede la connessione, senza dati personali mostrati da una copia

### Requirement: Aggiornamento della versione
Quando è disponibile una nuova versione del sito, l'app SHALL mostrare l'avviso "Nuova versione disponibile" con un pulsante che la attiva e ricarica la pagina. Senza azione dell'utente la nuova versione SHALL essere attivata alla successiva apertura dell'app.

#### Scenario: Deploy durante l'uso
- **WHEN** il direttivo pubblica una nuova versione mentre un socio ha l'app aperta
- **THEN** il socio vede l'avviso e premendo "Aggiorna" ottiene la nuova versione
