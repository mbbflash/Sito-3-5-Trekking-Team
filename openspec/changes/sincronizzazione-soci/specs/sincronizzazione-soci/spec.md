## ADDED Requirements

### Requirement: Sincronizzazione dal foglio soci
Quando i secret `FOGLIO_SOCI_ID`, `FOGLIO_SOCI_SCHEDA`, `GOOGLE_SA_EMAIL` e `GOOGLE_SA_KEY` sono impostati, il Worker
SHALL leggere ogni ora, e quando il direttivo lo chiede, la scheda dei soci con l'account di servizio e SHALL
allineare il database: per ogni riga valida crea l'utente con quell'email se manca, altrimenti aggiorna nome, cognome,
telefono, tessera e quota. Le colonne non previste MUST NOT essere salvate.

#### Scenario: Socio nuovo nel foglio
- **WHEN** nel foglio c'è una riga con un'email che il sito non conosce
- **THEN** dopo la sincronizzazione esiste un utente attivo con ruolo `socio` e senza password utilizzabile

#### Scenario: Dati cambiati nel foglio
- **WHEN** il direttivo cambia la quota di un socio nel foglio
- **THEN** dopo la sincronizzazione il sito mostra la quota nuova

#### Scenario: Riga non valida
- **WHEN** una riga ha un'email non valida
- **THEN** la riga viene saltata e il riepilogo indica il suo numero e il motivo, senza riportarne i dati

### Requirement: Soci tolti dal foglio
Un utente con ruolo `socio` la cui email non compare più nel foglio SHALL essere disattivato, non cancellato. Un utente
del direttivo MUST NOT essere disattivato dalla sincronizzazione.

#### Scenario: Riga cancellata
- **WHEN** la riga di un socio sparisce dal foglio
- **THEN** il socio non può più entrare, ma le sue iscrizioni passate restano

### Requirement: Scrittura dal sito al foglio solo dopo approvazione
Ogni modifica fatta sul sito ai dati che comanda il foglio SHALL diventare una proposta che il direttivo approva o
rifiuta, e MUST essere scritta nel foglio solo dopo l'approvazione. L'approvazione di una richiesta di adesione vale come
approvazione della riga nuova. Il sito MUST NOT cancellare righe del foglio. Se la scrittura di una modifica approvata
fallisce, SHALL essere ritentata prima della lettura successiva.

#### Scenario: Telefono cambiato dal Profilo
- **WHEN** un socio cambia il telefono dal Profilo
- **THEN** il foglio non cambia finché il direttivo non approva la modifica, e il socio vede che è in attesa

#### Scenario: Modifica rifiutata
- **WHEN** il direttivo rifiuta la modifica
- **THEN** il foglio resta com'era e la sincronizzazione successiva riporta sul sito il valore del foglio

#### Scenario: Approvazione sul sito
- **WHEN** il direttivo approva una richiesta di adesione
- **THEN** il foglio soci ha una riga nuova con nome, cognome, email, telefono e tessera

### Requirement: Riepilogo della sincronizzazione
Il pannello del direttivo SHALL mostrare l'ora dell'ultima sincronizzazione e quanti soci sono stati creati,
aggiornati, disattivati e scartati.

#### Scenario: Controllo dopo una modifica
- **WHEN** il direttivo preme "Sincronizza ora"
- **THEN** vede subito il riepilogo aggiornato

### Requirement: Attivazione degli account creati dal foglio
Un socio creato dalla sincronizzazione SHALL poter entrare la prima volta con un link di attivazione monouso, generato
dal direttivo nel pannello e valido 7 giorni, che gli fa scegliere la password; oppure con l'accesso Google quando è
disponibile. Il token del link MUST essere salvato solo come hash.

#### Scenario: Link valido
- **WHEN** il socio apre il link entro 7 giorni e sceglie una password
- **THEN** il socio entra e il link non funziona più

#### Scenario: Link scaduto
- **WHEN** il socio apre il link dopo 7 giorni
- **THEN** il sito gli dice di chiedere un link nuovo al direttivo
