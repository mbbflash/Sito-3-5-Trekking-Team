# quiz-serata Specification

## Purpose

Il quiz della serata, da preparare nell'area amministrativa e da giocare ciascuno dal proprio telefono.

## Requirements

### Requirement: Domande caricate dal foglio subito in uso
Dopo "Carica dal foglio" il modulo della partita SHALL mostrare le domande arrivate dal foglio. Se la partita è aperta e non ancora iniziata, la stanza MUST giocare quelle domande; se è già iniziata restano quelle in gioco e chi conduce SHALL leggere che le nuove valgono dopo "Azzera".

#### Scenario: Caricamento a stanza aperta
- **WHEN** chi conduce apre la partita, carica le domande dal foglio e la avvia
- **THEN** i giocatori vedono le domande del foglio

#### Scenario: Salvataggio dopo il caricamento
- **WHEN** chi conduce carica dal foglio e subito dopo salva la partita
- **THEN** restano le domande del foglio

### Requirement: Tempo scaduto nella partita libera
Nella partita libera, quando il tempo di una domanda finisce senza risposta, il telefono SHALL mostrare da solo la risposta giusta e "Prossima tappa".

#### Scenario: Nessuna risposta
- **WHEN** un giocatore in partita libera lascia scadere il tempo
- **THEN** entro pochi secondi può passare alla tappa successiva
