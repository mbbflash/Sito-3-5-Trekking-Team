# sincronizzazione-soci Specification

## Purpose

Allineamento automatico tra il foglio soci del direttivo su Google Drive (che comanda) e gli account del sito.

## Requirements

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

### Requirement: Volontari dalla scheda dedicata
Quando il secret `FOGLIO_VOLONTARI_SCHEDA` è impostato, ogni sincronizzazione SHALL leggere quella scheda dello stesso
foglio e SHALL segnare come volontari i soci con la stessa email, togliendo il segno a chi non c'è più. Il sito MUST NOT
scrivere nella scheda dei volontari né creare account da essa.

#### Scenario: Volontario aggiunto nel foglio
- **WHEN** il direttivo aggiunge l'email di un socio nella scheda dei volontari
- **THEN** dopo la sincronizzazione il pannello Soci mostra quel socio come volontario

#### Scenario: Volontario che non è socio
- **WHEN** nella scheda dei volontari c'è un'email che non corrisponde a nessun socio
- **THEN** la riga viene segnalata nel riepilogo e nessun account viene creato

### Requirement: Celle calcolate del foglio
Il sito MUST NOT scrivere in una colonna del foglio soci che nella prima riga di dati contiene una formula. Un
telefono approvato SHALL essere scritto nelle risposte del modulo di iscrizione, nella riga con lo stesso numero di
tessera; un socio nuovo SHALL restare in attesa con una nota finché non compare nel foglio.

#### Scenario: Telefono calcolato da formula
- **WHEN** il direttivo approva un nuovo telefono e la colonna del telefono del foglio soci è una formula
- **THEN** il sito scrive il numero nelle risposte del modulo, nella riga con lo stesso numero di tessera, e non tocca la formula

#### Scenario: Socio nuovo con foglio a formule
- **WHEN** viene approvato un socio nuovo e la colonna email del foglio soci è una formula
- **THEN** il sito non aggiunge righe, la modifica resta aperta con la nota "da completare nel foglio" e si chiude quando il socio compare nel foglio

### Requirement: Righe con la stessa email
Se più righe del foglio soci hanno la stessa email e lo stesso nome e cognome, la sincronizzazione SHALL usare la riga
con la quota più recente senza segnalarla. Se la stessa email compare per persone diverse, SHALL valere la prima riga e
le altre SHALL comparire tra le righe non lette con il motivo.

#### Scenario: Rinnovo con un nuovo numero di tessera
- **WHEN** un socio compare in due righe con la stessa email, tesserato nel 2024 e di nuovo nel 2026
- **THEN** sul sito risulta la quota 2026 e nessuna delle due righe è segnalata

#### Scenario: Email condivisa da due familiari
- **WHEN** due persone diverse hanno la stessa email nel foglio
- **THEN** l'account del sito resta della prima e la seconda riga compare tra quelle non lette, con "email già usata da un'altra persona"
