# sito-pubblico Specification

## Purpose
Parte del sito visibile a chiunque senza login: home, calendario delle uscite, archivio, pagine informative sull'associazione e contatti. Serve a far conoscere il gruppo e a portare nuovi soci.

## Requirements

### Requirement: Applicazione a pagina singola
Il sito SHALL essere servito come una sola pagina HTML (`src/pagina.html`) su `/` e `/index.html`, con navigazione tramite hash (`#home`, `#uscite`, `#associazione`, `#convenzioni`, `#faq`, `#contatti`, `#area`, `#uscita-<id>`). Un hash sconosciuto SHALL mostrare la home; `#associati` SHALL essere un alias di `#associazione`.

#### Scenario: Hash sconosciuto
- **WHEN** un visitatore apre `/#qualcosa`
- **THEN** viene mostrata la home

### Requirement: Home con prossima uscita
La home SHALL mostrare la prossima uscita in programma come "cartello" da sentiero (meta, quando, ritrovo, difficoltà, percorso, posti) con un unico pulsante di azione, seguita dalle uscite successive (fino a 6) in una fila scorrevole, dai numeri della comunità e dall'ultima escursione svolta.

#### Scenario: Nessuna uscita in programma
- **WHEN** non ci sono uscite future
- **THEN** la home mostra un messaggio che invita a seguire il canale Telegram per il programma del mese successivo

### Requirement: Numeri della comunità
L'endpoint pubblico `GET /api/numeri` SHALL restituire il numero di soci attivi, di escursioni passate e di presenze totali alle uscite passate, con cache pubblica di 10 minuti.

#### Scenario: Lettura numeri
- **WHEN** la home viene caricata
- **THEN** i tre valori vengono letti da `/api/numeri` e mostrati in home

### Requirement: Calendario e archivio uscite
La pagina Uscite SHALL elencare le uscite da oggi in poi (`GET /api/eventi`) con data, titolo, tipo, dati tecnici, posti e iscritti, e SHALL offrire una vista archivio delle uscite passate (`GET /api/archivio`, massimo 300) con link alla pagina dell'uscita quando pubblicata.

#### Scenario: Uscita con pagina pubblicata
- **WHEN** un'uscita in archivio ha la pagina pubblicata
- **THEN** il suo titolo è un link a `#uscita-<id>`

### Requirement: Contenuti informativi fissi
Le pagine Associazione, Convenzioni, FAQ e Contatti SHALL usare contenuti definiti come costanti nel codice (`DIRETTIVO`, `CONVENZIONI`, `FAQ`) e SHALL richiedere un nuovo deploy per essere modificate.

#### Scenario: Cambio del direttivo
- **WHEN** cambia la composizione del direttivo
- **THEN** si aggiorna la costante `DIRETTIVO` in `src/pagina.html` e si ripubblica

### Requirement: Immagini di riserva
Se le foto facoltative (`home.jpg`, `associazione.jpg`, `ultima.jpg`) non sono presenti in `public/img/`, il sito SHALL mostrare una grafica di riserva senza errori visibili.

#### Scenario: Foto della home mancante
- **WHEN** `public/img/home.jpg` non esiste
- **THEN** il blocco in alto della home usa la grafica di riserva

### Requirement: Menu principale
Il menu del sito SHALL contenere le voci Uscite, Associazione, Convenzioni, FAQ, Contatti, Area soci, il pulsante "Installa l'app" quando il dispositivo lo permette e il pulsante "Diventa socio". Il logo SHALL portare alla home; il menu SHALL NOT contenere una voce Home separata.

#### Scenario: Ritorno alla home
- **WHEN** un visitatore clicca il logo
- **THEN** viene mostrata la home
