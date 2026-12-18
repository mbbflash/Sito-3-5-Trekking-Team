## ADDED Requirements

### Requirement: Uscita pronta senza rete
Con la funzione "Uscita senza rete" accesa e il service worker attivo, quando il socio apre l'area soci con la rete
il sito SHALL salvare sul dispositivo, per ogni evento a cui ha il posto nei prossimi 7 giorni, pagina pubblicata,
file GPX, prime foto della pagina e lista dello zaino, al massimo ogni 6 ore per evento, e SHALL chiedere
l'archiviazione persistente. La scheda del giorno SHALL dire "Pronta anche senza rete" quando pagina e traccia ci sono.

#### Scenario: Il giorno prima con la rete
- **WHEN** un socio iscritto all'uscita di domani apre la Bacheca con la connessione
- **THEN** pagina dell'evento e traccia GPX finiscono sul telefono e la scheda dice "Pronta anche senza rete"

#### Scenario: In montagna senza segnale
- **WHEN** lo stesso socio, senza rete, apre la pagina dell'evento e preme "Scarica la traccia GPX"
- **THEN** la pagina si apre con l'avviso offline e il file GPX si scarica dalla copia

#### Scenario: Funzione spenta
- **WHEN** il direttivo spegne "Uscita senza rete"
- **THEN** il sito non scarica nulla in anticipo e la scheda non mostra "Pronta anche senza rete"

### Requirement: Tracce GPX sul dispositivo
Il service worker SHALL conservare i file `/tracce/<nome>.gpx` letti con successo in una cache propria di al massimo
30 file, separata da quella delle immagini, e SHALL servirli dalla copia quando c'è.

#### Scenario: Traccia già scaricata
- **WHEN** un file GPX già salvato viene chiesto di nuovo
- **THEN** arriva dalla copia del telefono senza andare in rete

### Requirement: Azioni senza rete inviate da sole
Il sito SHALL tenere, nei dati offline del socio collegato, una coda delle azioni fatte senza rete (nota del diario,
presenze al ritrovo), una sola per ogni cosa toccata, e SHALL inviarle in ordine al ritorno della rete: dal service
worker dove il browser lo consente, altrimenti dalla pagina (ritorno della rete, apertura dell'area soci, ritorno in
primo piano), una sola volta anche con più schede aperte. Errore del server o rete assente SHALL lasciarle in coda.

#### Scenario: Nota scritta in vetta
- **WHEN** un socio senza rete salva una nota del diario e più tardi torna il segnale
- **THEN** la nota parte da sola, compare salvata e l'avviso "In attesa di rete" sparisce

#### Scenario: Due modifiche alla stessa cosa
- **WHEN** offline il direttivo segna un iscritto assente e poi di nuovo presente
- **THEN** al ritorno della rete parte una sola richiesta, con "presente"

#### Scenario: Server momentaneamente in errore
- **WHEN** al ritorno della rete il server risponde 503
- **THEN** l'azione resta in coda e riparte al giro successivo

### Requirement: Stato delle modifiche in attesa
Il sito SHALL mostrare quante modifiche aspettano la rete e avvisare quando sono partite; se il server ne rifiuta una
con un errore 4xx SHALL mostrare quale e perché finché il socio non chiude l'avviso.

#### Scenario: Azione rifiutata
- **WHEN** il server rifiuta un'azione con un errore 4xx
- **THEN** il sito mostra quale modifica non è stata accettata e perché

#### Scenario: Modifiche partite
- **WHEN** tornata la rete partono due modifiche in attesa
- **THEN** il sito avvisa che sono state salvate e il contatore sparisce

## MODIFIED Requirements

### Requirement: Nessun dato personale sul dispositivo
Il service worker SHALL conservare solo risposte che il server ha marcato come pubbliche e conservabili. I dati del pannello direttivo (soci, richieste, iscritti con contatti, proposte), le bozze delle pagine e le richieste diverse da GET SHALL NOT essere conservati sul dispositivo. Fanno eccezione solo i dati offline descritti in "Area soci offline", "Azioni senza rete inviate da sole" e "Nomi delle presenze sul dispositivo".

#### Scenario: Bozza vista dal direttivo
- **WHEN** un membro del direttivo apre l'anteprima di una pagina non pubblicata
- **THEN** la pagina non viene salvata sul dispositivo

#### Scenario: Area soci senza rete
- **WHEN** una persona che non ha fatto l'accesso su quel dispositivo apre l'area soci senza connessione
- **THEN** vede un messaggio che l'area soci richiede la connessione, senza dati personali mostrati da una copia

#### Scenario: Elenco iscritti
- **WHEN** un membro del direttivo apre l'elenco iscritti di un'uscita
- **THEN** l'elenco non viene salvato sul dispositivo e senza rete non è consultabile

### Requirement: Cancellazione dei dati al logout
Al logout, e quando il server risponde che la sessione non è più valida, il sito SHALL cancellare dal dispositivo tutti i dati dell'area soci conservati per l'uso offline, compresi la coda delle azioni non inviate e i nomi delle presenze del giorno. Un altro utente che apre il sito sullo stesso dispositivo SHALL NOT poter vedere i dati del socio precedente. Se la coda contiene azioni non inviate, prima del logout il sito SHALL chiedere conferma dicendo quante sono.

#### Scenario: Telefono condiviso
- **WHEN** un socio esce dall'area soci e un'altra persona apre il sito sullo stesso telefono senza rete
- **THEN** l'area soci mostra solo il messaggio che serve la connessione per accedere

#### Scenario: Sessione scaduta
- **WHEN** il socio riapre l'app con la rete e la sessione risulta scaduta
- **THEN** i dati offline vengono cancellati e compare il modulo di login

#### Scenario: Uscita con modifiche in attesa
- **WHEN** un socio con una nota del diario non ancora inviata preme Esci
- **THEN** il sito avvisa che una modifica non è stata inviata e si perderà, ed esce solo se il socio conferma
