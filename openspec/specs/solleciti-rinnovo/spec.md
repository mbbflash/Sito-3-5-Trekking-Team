# solleciti-rinnovo Specification

## Purpose

Permettere al direttivo di vedere chi ha la tessera scaduta o in scadenza, sollecitare il rinnovo per WhatsApp, Telegram o email e ricordare chi è già stato sollecitato e quando.

## Requirements

### Requirement: Stato della tessera
Il sistema SHALL calcolare per ogni socio la scadenza della tessera (la data del Libro Soci oppure, se manca, il 31 dicembre dell'anno di quota) e i giorni che mancano, contati sui giorni di calendario a Roma, e SHALL assegnare uno stato: Scaduta se la scadenza è passata o manca, In scadenza se mancano da 0 a 30 giorni, Attiva negli altri casi.

#### Scenario: Scadenza tra 10 giorni
- **WHEN** la scadenza di un socio è tra 10 giorni
- **THEN** il socio risulta In scadenza con badge arancione e 10 nella colonna dei giorni

#### Scenario: Scadenza passata
- **WHEN** la scadenza di un socio era ieri
- **THEN** il socio risulta Scaduta con badge rosso

### Requirement: Soci da sollecitare
Il sistema SHALL considerare "da sollecitare" un socio attivo In scadenza o Scaduta che non ha solleciti registrati, oppure il cui ultimo sollecito risale a 14 giorni fa o più.

#### Scenario: Sollecitato 5 giorni fa
- **WHEN** un socio scaduto è stato sollecitato 5 giorni fa
- **THEN** non compare nel filtro "Da sollecitare"

#### Scenario: Sollecitato 20 giorni fa
- **WHEN** un socio in scadenza è stato sollecitato 20 giorni fa
- **THEN** compare nel filtro "Da sollecitare"

### Requirement: Messaggio di sollecito già pronto
La scheda del socio SHALL proporre un messaggio con il nome di battesimo, il numero di tessera e la scadenza ("è scaduta il…", "scade oggi", "scade domani" o "scadrà il … (tra N giorni)"), modificabile prima dell'invio. Il pannello dei solleciti SHALL essere aperto di default per i soci In scadenza o Scaduta.

#### Scenario: Tessera che scade domani
- **WHEN** il direttivo apre la scheda di un socio la cui tessera scade domani
- **THEN** il messaggio dice "la tua tessera n° … scade domani"

### Requirement: Canali di invio
La scheda del socio SHALL offrire l'invio con WhatsApp (testo precompilato), Telegram (testo copiato negli appunti e chat aperta), Email (programma di posta con oggetto "Rinnovo tessera Tre Quinti Trekking APS"), "Copia testo" e "Segna come sollecitato" per i solleciti fatti a voce. Ogni canale tranne "Copia testo" SHALL registrare il sollecito.

#### Scenario: Invio con WhatsApp
- **WHEN** il direttivo preme "Invia su WhatsApp"
- **THEN** si apre WhatsApp con il testo e il sollecito viene registrato con canale whatsapp

#### Scenario: Solo copia
- **WHEN** il direttivo preme "Copia testo"
- **THEN** il testo va negli appunti ma il sollecito non viene registrato

### Requirement: Registro condiviso dei solleciti
Il sistema SHALL salvare sul server ogni sollecito con canale, data e membro del direttivo che l'ha fatto, e SHALL mostrare l'ultimo sollecito nella scheda del socio e nella colonna "Solleciti" dell'elenco.

#### Scenario: Ultimo sollecito visibile
- **WHEN** un socio è stato sollecitato via email da un altro membro del direttivo
- **THEN** la scheda mostra "Ultimo sollecito: <data> via Email da <nome>"

### Requirement: Sollecito di gruppo via email
Quando il filtro per stato è In scadenza, Scadute o Da sollecitare, l'elenco soci SHALL mostrare "Sollecita rinnovo via email (N)", che apre il programma di posta con gli indirizzi dei soci filtrati in CCN, senza duplicati, e un testo già pronto. Dopo l'apertura SHALL chiedere conferma dell'invio prima di registrare un sollecito con canale email per ciascun socio.

#### Scenario: Troppi indirizzi per un link
- **WHEN** l'elenco degli indirizzi supera circa 1500 caratteri
- **THEN** il sito copia gli indirizzi negli appunti, apre la posta senza destinatari e invita a incollarli in CCN

#### Scenario: Conferma dell'invio
- **WHEN** il direttivo conferma di aver inviato l'email di gruppo
- **THEN** il sito registra un sollecito con canale email per ciascun socio dell'elenco

### Requirement: Sollecito di gruppo per molti soci
La registrazione del sollecito di gruppo SHALL funzionare con qualunque numero di soci dell'elenco, fino al massimo
accettato di 500.

#### Scenario: 150 soci da sollecitare
- **WHEN** il direttivo conferma l'invio dell'email di gruppo a 150 soci
- **THEN** il sito registra 150 solleciti
