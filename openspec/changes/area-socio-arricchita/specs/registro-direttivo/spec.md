## MODIFIED Requirements

### Requirement: Registro delle modifiche
Ogni modifica fatta dal direttivo a tessera cartacea, note, solleciti, conferme, note e disdette degli iscritti, stato delle uscite, righe scritte nel foglio statistiche e stato delle richieste sui dati personali SHALL essere registrata con chi, quando, azione e oggetto, nella stessa operazione della modifica. Il registro MUST NOT contenere il testo delle note né il testo delle richieste sui dati personali. La scheda Registro SHALL mostrare le modifiche dalla più recente per data della modifica, 100 per pagina.

#### Scenario: Nota modificata
- **WHEN** un membro del direttivo modifica la nota di un socio
- **THEN** il registro mostra chi, quando e "nota modificata" con il nome del socio, senza il testo della nota

#### Scenario: Richiesta sui dati gestita
- **WHEN** un membro del direttivo segna come gestita la richiesta di cancellazione di un socio
- **THEN** il registro mostra chi, quando e "richiesta sui dati gestita" con il nome del socio e il tipo di richiesta, senza il testo

#### Scenario: Voce importata più vecchia
- **WHEN** il registro ha una modifica di oggi e una voce di un mese fa importata a suo tempo dalla vecchia app
- **THEN** la modifica di oggi resta in cima e la voce importata compare dopo, alla sua data

### Requirement: Notifiche con la campanella
Il pannello direttivo SHALL avere una campanella che al primo clic chiede il permesso delle notifiche. Con le notifiche attive e il sito aperto, anche in background, il sistema SHALL controllare ogni 3 minuti e avvisare di ogni nuova iscrizione a un'uscita (titolo e totale iscritti), nuova richiesta di adesione, nuova proposta di uscita e nuova richiesta sui dati personali (solo il conteggio, senza nomi né testo).

#### Scenario: Nuova iscrizione a un'escursione
- **WHEN** un socio si iscrive a un'uscita mentre un membro del direttivo ha il sito aperto con le notifiche attive
- **THEN** entro 3 minuti arriva una notifica con il titolo dell'uscita e il nuovo totale degli iscritti

#### Scenario: Nuova richiesta sui dati
- **WHEN** un socio invia una richiesta di cancellazione dei suoi dati mentre un membro del direttivo ha le notifiche attive
- **THEN** entro 3 minuti arriva una notifica "1 nuova richiesta sui dati personali"

#### Scenario: Notifiche bloccate
- **WHEN** il browser ha bloccato le notifiche per il sito
- **THEN** la campanella spiega come riattivarle dalle impostazioni del browser

#### Scenario: Socio semplice
- **WHEN** un socio con ruolo `socio` chiama `/api/admin/novita`
- **THEN** la risposta è 403 "Riservato al direttivo."
