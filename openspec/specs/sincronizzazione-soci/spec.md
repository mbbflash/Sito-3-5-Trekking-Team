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

### Requirement: Scadenza della tessera dal foglio
La sincronizzazione SHALL leggere anche la colonna "Data scadenza" del foglio soci (gg/mm/aaaa o data del foglio) e salvarla come scadenza della tessera; il sito MUST NOT scriverla nel foglio. Senza la colonna o con la cella vuota la scadenza resta vuota.

#### Scenario: Scadenza dal Libro Soci
- **WHEN** nel foglio la colonna "Data scadenza" di un socio dice 15/03/2027
- **THEN** dopo la sincronizzazione il sito usa il 15 marzo 2027 come scadenza della tessera

#### Scenario: Foglio senza colonna di scadenza
- **WHEN** il foglio non ha la colonna "Data scadenza"
- **THEN** la scadenza resta vuota e il sito usa provvisoriamente il 31 dicembre dell'anno di quota

### Requirement: Numero di tessera dal foglio
La sincronizzazione SHALL leggere il numero di tessera dalla colonna del foglio soci che inizia con "Tessera n" e salvarlo per il socio; il sito MUST NOT scriverlo nel foglio. Con più righe della stessa persona vale il numero della riga con la quota più recente.

#### Scenario: Rinnovo con nuovo numero
- **WHEN** un socio ha due righe, la tessera 45 del 2025 e la 112 del 2026
- **THEN** il sito mostra la tessera n° 112

### Requirement: Avviso di scadenza mancante
La data di scadenza nel Libro Soci non dovrebbe mai mancare. Quando a uno o più soci attivi manca, il riepilogo della sincronizzazione e l'elenco soci del direttivo SHALL mostrare un avviso con il numero dei soci e il numero di tessera di ciascuno, che invita ad aggiungere la data nel foglio; finché manca, il sito SHALL usare il 31 dicembre dell'anno di quota e SHALL segnarla come provvisoria.

#### Scenario: Due soci senza scadenza
- **WHEN** dopo la sincronizzazione due soci attivi non hanno la data di scadenza nel foglio
- **THEN** l'elenco soci mostra "2 soci senza data di scadenza nel Libro Soci: aggiungila nel foglio" con i loro numeri di tessera, e nella loro riga la scadenza è il 31 dicembre con l'etichetta "provvisoria"

#### Scenario: Colonna mancante
- **WHEN** il foglio non ha proprio la colonna "Data scadenza"
- **THEN** il riepilogo della sincronizzazione dice che la colonna manca e va aggiunta

### Requirement: Disattivazione decisa dal direttivo
Un account disattivato dal pannello SHALL restare disattivato finché un membro del direttivo non lo riattiva, anche se la
persona è nel Libro Soci. La sincronizzazione SHALL continuare ad aggiornare i suoi dati e MUST NOT riattivarlo. Un
account disattivato dalla sincronizzazione SHALL tornare attivo quando la persona ricompare nel foglio.

#### Scenario: Persona disattivata ma ancora nel foglio
- **WHEN** il direttivo disattiva una persona che è nel Libro Soci e parte la sincronizzazione
- **THEN** l'account resta disattivato e la sua quota è quella del foglio

#### Scenario: Riattivazione dal pannello
- **WHEN** il direttivo preme "Riattiva" e poi la persona sparisce e ricompare nel foglio
- **THEN** la sincronizzazione la disattiva e la riattiva da sola

### Requirement: Sessioni chiuse alla disattivazione dal foglio
Quando la sincronizzazione disattiva un account SHALL cancellarne anche le sessioni aperte.

#### Scenario: Socio che torna nel foglio
- **WHEN** un socio esce dal foglio, viene disattivato e poi ci rientra
- **THEN** i dispositivi collegati prima devono fare di nuovo l'accesso

### Requirement: Soci nuovi disattivati non scritti nel foglio
Il sito MUST NOT aggiungere al Libro Soci un socio nuovo che il direttivo ha disattivato. La riga SHALL restare in attesa
e SHALL essere scritta dopo la riattivazione.

#### Scenario: Socio creato e subito disattivato
- **WHEN** il direttivo crea un socio, lo disattiva e parte la sincronizzazione
- **THEN** il foglio non ha una riga nuova e l'account resta disattivato

### Requirement: Email tolte dal pannello
Una riga del foglio con un'email che il direttivo ha tolto dal pannello MUST NOT creare un account. Con lo stesso nome SHALL aggiornare la persona di prima, senza rimettere l'email; con un nome diverso SHALL NOT aggiornare né disattivare nessuno. In tutti e due i casi il riepilogo SHALL indicare la riga e il motivo.

#### Scenario: Email corretta solo nel pannello
- **WHEN** il direttivo cambia l'email di un socio nel pannello, toglie quella vecchia e il foglio ha ancora quella vecchia
- **THEN** dopo la sincronizzazione c'è un solo account, con i dati del foglio, e il riepilogo chiede di correggere la riga

#### Scenario: Stessa email, altro nome
- **WHEN** nel foglio l'email tolta è nella riga di una persona con un altro nome
- **THEN** nessun account viene creato e il riepilogo invita ad aggiungerla dal pannello

### Requirement: Stessa riga per leggere e scrivere
Il telefono approvato SHALL andare nella riga che la sincronizzazione legge per quella persona. Se in quella riga c'è un altro nome il sito MUST NOT scrivere e la modifica SHALL restare aperta con il motivo.

#### Scenario: Email in comune
- **WHEN** due persone hanno la stessa email nel foglio e il direttivo approva il telefono della prima
- **THEN** cambia solo la riga della prima

### Requirement: Riga della domanda approvata
Il numero di tessera di un socio nuovo SHALL andare nella riga delle risposte che corrisponde alla sua domanda per email, data e ora. Se la data è stata cambiata SHALL valere solo una riga senza numero, con la stessa email e lo stesso nome, che non sia di un'altra domanda. Con più righe possibili il sito MUST NOT scrivere e la modifica SHALL restare aperta con il motivo.

#### Scenario: Una domanda rifiutata e una approvata
- **WHEN** ci sono due domande con la stessa email, una rifiutata e una approvata
- **THEN** il numero di tessera va nella riga di quella approvata

#### Scenario: Due righe possibili
- **WHEN** due righe hanno la stessa email e lo stesso nome e nessuna ha la data della domanda
- **THEN** nel foglio non cambia niente e la modifica dice di scrivere il numero a mano

### Requirement: Telefono approvato in attesa del foglio
Un numero di telefono approvato dal direttivo SHALL restare quello del sito finché non è scritto nel foglio soci, anche se nel frattempo la sincronizzazione legge dal foglio il numero vecchio.

#### Scenario: Scrittura nel foglio non riuscita
- **WHEN** il direttivo approva un numero e la scrittura nel foglio non riesce
- **THEN** il sito mostra il numero approvato e lo scrive nel foglio appena possibile

### Requirement: Socio nuovo insieme alla sua riga
La creazione di un socio dal pannello e la riga da scrivere nel foglio soci SHALL avvenire insieme: se una non riesce non avviene nemmeno l'altra.

#### Scenario: Errore durante la creazione
- **WHEN** la riga per il foglio non si salva
- **THEN** il socio non viene creato e il direttivo può riprovare

### Requirement: Soglia di sicurezza sulle disattivazioni
Se una sincronizzazione disattiverebbe più soci del valore più alto tra 5 e il 10% dei soci attivi, il sito MUST NOT
disattivare nessuno in quella sincronizzazione. SHALL comunque creare e aggiornare gli altri account, SHALL scrivere
nel riepilogo quanti soci sarebbero stati disattivati e SHALL registrare l'avviso nel registro errori, senza nomi né
email.

#### Scenario: Foglio letto a metà
- **WHEN** su 20 soci attivi il foglio ne riporta solo 12
- **THEN** nessuno dei 20 viene disattivato e il riepilogo dice che il foglio ne farebbe disattivare 8

#### Scenario: Pochi soci tolti
- **WHEN** su 20 soci attivi il foglio non riporta più 5 soci
- **THEN** quei 5 vengono disattivati come prima

### Requirement: Disattivazione confermata dal direttivo
Il direttivo SHALL poter ripetere la sincronizzazione chiedendo di disattivare comunque, oltre la soglia di sicurezza;
la sincronizzazione oraria MUST NOT farlo.

#### Scenario: Il direttivo conferma
- **WHEN** il foglio è giusto e il direttivo sincronizza con "Disattiva comunque"
- **THEN** i soci che non sono più nel foglio vengono disattivati

### Requirement: Data di disattivazione
Quando un account passa da attivo a non attivo, per la sincronizzazione o dal pannello del direttivo, il sito SHALL
salvarne la data; quando torna attivo la data SHALL essere tolta.

#### Scenario: Socio rimesso nel foglio
- **WHEN** un socio disattivato torna nel foglio
- **THEN** è di nuovo attivo e non ha più una data di disattivazione
