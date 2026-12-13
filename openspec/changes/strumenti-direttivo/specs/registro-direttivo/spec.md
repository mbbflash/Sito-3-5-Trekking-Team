## ADDED Requirements

### Requirement: Registro delle modifiche
Ogni modifica fatta dal direttivo a tessera cartacea, note, solleciti, conferme, note e disdette degli iscritti, stato delle uscite e righe scritte nel foglio statistiche SHALL essere registrata con chi, quando, azione e oggetto, nella stessa operazione della modifica. Il registro MUST NOT contenere il testo delle note. La scheda Registro SHALL mostrare le modifiche dalla più recente, 100 per pagina.

#### Scenario: Nota modificata
- **WHEN** un membro del direttivo modifica la nota di un socio
- **THEN** il registro mostra chi, quando e "nota modificata" con il nome del socio, senza il testo della nota

### Requirement: Notifiche con la campanella
Il pannello direttivo SHALL avere una campanella che al primo clic chiede il permesso delle notifiche. Con le notifiche attive e il sito aperto, anche in background, il sistema SHALL controllare ogni 3 minuti e avvisare di ogni nuova iscrizione a un'uscita (titolo e totale iscritti), nuova richiesta di adesione e nuova proposta di uscita.

#### Scenario: Nuova iscrizione a un'escursione
- **WHEN** un socio si iscrive a un'uscita mentre un membro del direttivo ha il sito aperto con le notifiche attive
- **THEN** entro 3 minuti arriva una notifica con il titolo dell'uscita e il nuovo totale degli iscritti

#### Scenario: Notifiche bloccate
- **WHEN** il browser ha bloccato le notifiche per il sito
- **THEN** la campanella spiega come riattivarle dalle impostazioni del browser

#### Scenario: Socio semplice
- **WHEN** un socio con ruolo `socio` chiama `/api/admin/novita`
- **THEN** la risposta è 403 "Riservato al direttivo."

### Requirement: Novità alla riapertura
Alla riapertura del pannello con le notifiche attive il sistema SHALL avvisare di quanto è arrivato dall'ultimo controllo. Sul dispositivo SHALL restare solo l'istante dell'ultimo controllo, cancellato all'uscita dall'account.

#### Scenario: Iscrizioni arrivate a sito chiuso
- **WHEN** il direttivo riapre il sito dopo una notte in cui sono arrivate 3 iscrizioni
- **THEN** riceve un avviso con le 3 novità
