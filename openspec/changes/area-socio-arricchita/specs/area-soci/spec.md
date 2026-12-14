## MODIFIED Requirements

### Requirement: Profilo
Il socio SHALL poter aggiornare il proprio telefono, cambiare o impostare la password e vedere i propri metodi di accesso (password, Google con l'email dell'account collegato), con "Collega Google" e "Scollega". Il Profilo SHALL avere anche le sezioni Avatar, Per le uscite, Contatto di emergenza e I miei dati. Nome, email, ruolo, tessera e quota SHALL essere modificabili solo dal direttivo.

#### Scenario: Cambio telefono
- **WHEN** il socio salva un nuovo numero
- **THEN** il numero è visibile al direttivo negli elenchi iscritti

#### Scenario: Metodi di accesso
- **WHEN** un socio con password e Google apre il Profilo
- **THEN** vede entrambi i metodi, con l'email dell'account Google collegato e il pulsante "Scollega"

#### Scenario: Sezioni del Profilo
- **WHEN** un socio apre il Profilo
- **THEN** vede, oltre ai suoi dati e ai metodi di accesso, le sezioni Avatar, Per le uscite, Contatto di emergenza e I miei dati

## ADDED Requirements

### Requirement: Avatar da escursionista
Nel Profilo "Cambia avatar" SHALL aprire un editor con le stesse scelte dell'avatar del quiz (viso, capelli, cappello, vestiti, zaino e accessori, sfondo), un'anteprima, "A caso", "Salva" e "Togli avatar". Il server SHALL salvare solo il codice dell'avatar ricostruito dai valori ammessi e MUST NOT accettare immagini. L'editor SHALL seguire lo stile del sito, senza animazioni.

#### Scenario: Scelta dell'avatar
- **WHEN** il socio sceglie capelli e cappello nell'editor e preme "Salva"
- **THEN** il pulsante profilo della barra e la testata dell'area mostrano il nuovo avatar

#### Scenario: Togli avatar
- **WHEN** il socio preme "Togli avatar"
- **THEN** al posto dell'avatar tornano le sue iniziali

#### Scenario: Codice non valido
- **WHEN** arriva a `POST /api/profilo/avatar` un codice con valori inesistenti o troppo lungo
- **THEN** il server salva un avatar con i valori ammessi più vicini, mai il testo ricevuto così com'è

### Requirement: Dove compare l'avatar
L'avatar SHALL comparire nel pulsante profilo della barra, nella testata dell'area soci e nel Profilo; senza avatar SHALL comparire un cerchio con le iniziali di nome e cognome. L'avatar di un socio SHALL essere restituito solo al socio stesso e al direttivo, e MUST NOT comparire nelle pagine pubbliche né nelle risposte destinate ad altri soci.

#### Scenario: Nessun avatar
- **WHEN** un socio che non ha mai scelto un avatar apre l'area soci
- **THEN** il pulsante profilo mostra le iniziali di nome e cognome

#### Scenario: Altri soci
- **WHEN** un socio apre la pagina di un'uscita a cui è iscritto anche un altro socio con l'avatar
- **THEN** l'avatar dell'altro socio non compare e non è nella risposta del server

### Requirement: Preferenze per le auto
Nella sezione "Per le uscite" del Profilo il socio SHALL poter indicare "Di solito vengo con la mia auto" con i posti liberi (da 0 a 8) e "Parto da" (zona o comune, al massimo 60 caratteri). Le preferenze SHALL essere salvate subito sul sito, anche con il foglio soci collegato, perché il foglio non le contiene.

#### Scenario: Salvataggio con il foglio soci collegato
- **WHEN** il foglio soci è collegato e il socio salva "Di solito vengo con la mia auto" con 3 posti
- **THEN** la preferenza vale subito, senza approvazione del direttivo

#### Scenario: Zona troppo lunga
- **WHEN** il socio scrive in "Parto da" un testo di 100 caratteri
- **THEN** vengono salvati i primi 60

### Requirement: Contatto di emergenza
Nella sezione "Contatto di emergenza" del Profilo il socio SHALL poter indicare, se vuole, nome (al massimo 80 caratteri) e telefono (al massimo 30) di una persona da avvisare durante un'uscita, e SHALL poterli cancellare. Il nome senza telefono SHALL essere rifiutato. Il Profilo SHALL spiegare che il dato è facoltativo, chi lo vede e che è bene avvisare la persona indicata. Il contatto SHALL essere salvato subito, anche con il foglio soci collegato.

#### Scenario: Salvataggio
- **WHEN** il socio scrive nome e telefono di un familiare e preme "Salva"
- **THEN** il contatto compare al direttivo nell'elenco iscritti delle uscite a cui il socio è iscritto

#### Scenario: Solo il nome
- **WHEN** il socio scrive un nome e lascia vuoto il telefono
- **THEN** la risposta è "Scrivi anche il telefono del contatto di emergenza."

#### Scenario: Cancellazione dal socio
- **WHEN** il socio svuota nome e telefono e salva
- **THEN** il contatto non esiste più né sul sito né negli elenchi del direttivo

### Requirement: Chi vede il contatto di emergenza
Il contatto di emergenza di un socio SHALL essere restituito solo al socio stesso e al direttivo, e MUST NOT comparire nelle risposte destinate ad altri soci o al pubblico.

#### Scenario: Un altro socio
- **WHEN** un socio chiama le API del Profilo
- **THEN** riceve solo il proprio contatto di emergenza, mai quello di altri soci
