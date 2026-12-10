# Spec Delta

## MODIFIED Requirements

### Requirement: Nessun dato personale sul dispositivo
Il service worker SHALL conservare solo risposte che il server ha esplicitamente marcato come pubbliche e conservabili. I dati del pannello direttivo (soci, richieste, iscritti con contatti, proposte), le bozze delle pagine e le richieste diverse da GET SHALL NOT essere conservati sul dispositivo. Fanno eccezione solo i dati dell'area soci del socio collegato, alle condizioni del requisito "Area soci offline".

#### Scenario: Bozza vista dal direttivo
- **WHEN** un membro del direttivo apre l'anteprima di una pagina non pubblicata
- **THEN** la pagina non viene salvata sul dispositivo

#### Scenario: Area soci senza rete
- **WHEN** una persona che non ha fatto l'accesso su quel dispositivo apre l'area soci senza connessione
- **THEN** vede un messaggio che l'area soci richiede la connessione, senza dati personali mostrati da una copia

#### Scenario: Elenco iscritti
- **WHEN** un membro del direttivo apre l'elenco iscritti di un'uscita
- **THEN** l'elenco non viene salvato sul dispositivo e senza rete non è consultabile

## ADDED Requirements

### Requirement: Area soci offline
Per il socio collegato, il sito SHALL conservare sul dispositivo l'ultima copia di profilo, bacheca avvisi, documenti, elenco delle uscite e "Le mie uscite" (con ritrovo, orario e indicazione auto), e SHALL mostrarla senza rete con l'avviso di dati offline. Le azioni che modificano dati SHALL restare disattivate senza rete con un messaggio che spiega che serve la connessione.

#### Scenario: Controllo del ritrovo in montagna
- **WHEN** un socio iscritto a un'uscita apre "Le mie uscite" senza segnale
- **THEN** vede ritrovo e orario dell'uscita dall'ultima copia, con l'avviso offline

#### Scenario: Iscrizione senza rete
- **WHEN** un socio senza rete preme "Iscriviti"
- **THEN** il pulsante è disattivato e un messaggio spiega che serve la connessione

### Requirement: Cancellazione dei dati al logout
Al logout, e quando il server risponde che la sessione non è più valida, il sito SHALL cancellare dal dispositivo tutti i dati dell'area soci conservati per l'uso offline. Un altro utente che apre il sito sullo stesso dispositivo SHALL NOT poter vedere i dati del socio precedente.

#### Scenario: Telefono condiviso
- **WHEN** un socio esce dall'area soci e un'altra persona apre il sito sullo stesso telefono senza rete
- **THEN** l'area soci mostra solo il messaggio che serve la connessione per accedere

#### Scenario: Sessione scaduta
- **WHEN** il socio riapre l'app con la rete e la sessione risulta scaduta
- **THEN** i dati offline vengono cancellati e compare il modulo di login
