# calendario-direttivo Specification

## Purpose

Descrive come le uscite pubblicate finiscono nel Google Calendar del direttivo, con l'invito agli indirizzi scritti nel
pannello, e come l'evento segue modifiche, annullamenti ed errori di Google.

## Requirements

### Requirement: Evento in calendario a ogni uscita pubblicata
Quando un'uscita da oggi in poi è pubblicata, il sito SHALL creare un solo evento nel Google Calendar indicato nel pannello, a nome dell'utente Workspace che spedisce le email, e SHALL invitare gli indirizzi scritti nel pannello. Il titolo SHALL essere `<nome dell'uscita> - 3/5 Trekking`; orari, ritrovo, descrizione e link SHALL essere quelli del file `.ics` dell'uscita. Una bozza SHALL NOT creare eventi. I soci e gli iscritti SHALL NOT essere invitati né comparire nell'evento.

#### Scenario: Uscita pubblicata
- **WHEN** il direttivo pubblica l'uscita "Monte Prana" con ritrovo alle 08:30
- **THEN** in calendario compare "Monte Prana - 3/5 Trekking" dalle 08:30 alle 16:30 e ogni indirizzo dell'elenco riceve l'invito

#### Scenario: Uscita senza ora
- **WHEN** l'uscita pubblicata non ha un'ora di ritrovo
- **THEN** l'evento dura tutto il giorno

#### Scenario: Bozza
- **WHEN** il direttivo salva un'uscita come bozza
- **THEN** nessun evento viene creato

### Requirement: Evento sempre allineato all'uscita
Se un'uscita già in calendario cambia, il sito SHALL aggiornare lo stesso evento, conservando le risposte degli invitati. Google SHALL avvisare gli invitati se cambiano titolo, data, ora, ritrovo, stato o invitati, e SHALL NOT farlo per le altre modifiche. Un'uscita annullata, eliminata o tornata bozza SHALL sparire dal calendario; se torna in programma l'evento SHALL ricomparire. Una rimandata SHALL restare con il titolo che inizia con "Rimandata: " e stato provvisorio.

#### Scenario: Cambia il ritrovo
- **WHEN** il direttivo cambia il ritrovo di un'uscita già in calendario
- **THEN** cambia lo stesso evento, gli invitati sono avvisati e chi aveva risposto Sì resta Sì

#### Scenario: Cambia la descrizione
- **WHEN** cambia solo la descrizione
- **THEN** l'evento si aggiorna senza email agli invitati

#### Scenario: Uscita annullata
- **WHEN** il direttivo segna l'uscita come annullata
- **THEN** l'evento sparisce dal calendario e gli invitati sono avvisati

#### Scenario: Uscita eliminata
- **WHEN** il direttivo elimina l'uscita dal sito
- **THEN** l'evento sparisce dal calendario

### Requirement: Errori di Google senza conseguenze
Un errore di Google Calendar SHALL NOT impedire né rallentare il salvataggio di un'uscita. Il sito SHALL riprovare dopo la modifica successiva del direttivo e comunque a ogni giro orario, senza creare doppioni anche se una risposta di Google si è persa. Il pannello e il riepilogo settimanale SHALL dire quando ci sono uscite non allineate.

#### Scenario: Permesso del calendario mancante
- **WHEN** la delega in Google Workspace non ha ancora il permesso per il calendario
- **THEN** il pannello lo dice e le email del sito continuano a partire

#### Scenario: Google non risponde
- **WHEN** Google risponde con un errore mentre il direttivo pubblica un'uscita
- **THEN** l'uscita è pubblicata, il pannello mostra l'errore e l'evento si crea al giro seguente

#### Scenario: Risposta persa
- **WHEN** Google ha creato l'evento ma il sito non ha ricevuto la risposta
- **THEN** al tentativo seguente il sito aggiorna quell'evento e non ne crea un altro

### Requirement: Calendario e invitati dal pannello
In Gestione, Impostazioni il direttivo SHALL poter leggere e cambiare l'ID del calendario e gli indirizzi da invitare, al massimo 20, vedendo quante uscite future sono in calendario e l'ultimo errore di Google. Senza ID del calendario il sito SHALL NOT creare eventi. Le rotte SHALL essere riservate al direttivo ed escluse dal connettore per assistenti AI.

#### Scenario: Indirizzo non valido
- **WHEN** uno degli indirizzi non è valido
- **THEN** il pannello dice quale e non salva nulla

#### Scenario: Socio
- **WHEN** un socio che non è nel direttivo prova a leggere o cambiare queste impostazioni
- **THEN** la richiesta è rifiutata

### Requirement: Eventi futuri adeguati alle impostazioni
Quando cambiano indirizzi o ID del calendario, gli eventi delle uscite future SHALL adeguarsi: chi è aggiunto SHALL ricevere l'invito, chi è tolto SHALL NOT restare invitato, e con un ID nuovo gli eventi SHALL passare al calendario nuovo senza restare nel vecchio. Chi è stato invitato a mano dal calendario SHALL restare.

#### Scenario: Indirizzo aggiunto
- **WHEN** il direttivo aggiunge un indirizzo e salva
- **THEN** quell'indirizzo è invitato alle uscite future già in calendario e gli altri conservano la loro risposta

#### Scenario: Calendario cambiato
- **WHEN** il direttivo scrive l'ID di un altro calendario
- **THEN** le uscite future compaiono in quello nuovo e spariscono dal vecchio

### Requirement: Interruttore degli inviti in calendario
Le Funzioni del sito SHALL avere l'interruttore "Inviti in calendario al direttivo", acceso di partenza. Spento, il sito SHALL NOT creare, cambiare o togliere eventi e quelli già creati restano; riacceso, SHALL riallinearli.

#### Scenario: Spento
- **WHEN** l'interruttore è spento e il direttivo pubblica un'uscita
- **THEN** nessuna richiesta parte verso Google Calendar
