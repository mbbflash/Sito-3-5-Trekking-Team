# sito-pubblico Specification

## Purpose
Parte del sito visibile a chiunque senza login: home, calendario delle uscite, archivio, pagine informative sull'associazione e contatti. Serve a far conoscere il gruppo e a portare nuovi soci.

## Requirements

### Requirement: Applicazione a pagina singola
Il sito SHALL essere un'applicazione a pagina singola con indirizzi a percorso: `/`, `/uscite` (con le viste scelte da `?vista=`, compreso l'archivio), `/uscite/<id>`, `/associazione`, `/convenzioni`, `/faq`, `/contatti`, `/privacy`, `/statuto` e `/area` con le sue sottosezioni. Ogni percorso sconosciuto che non sia un'API o un file SHALL mostrare "Pagina non trovata" con il link alla home.

#### Scenario: Hash sconosciuto
- **WHEN** un visitatore apre `/#qualcosa` oppure un vecchio link come `/#uscite`
- **THEN** viene mostrata la home

#### Scenario: Percorso inesistente
- **WHEN** un visitatore apre `/pagina-che-non-esiste`
- **THEN** vede "Pagina non trovata" con il link alla home

#### Scenario: Ricarica su una sottopagina
- **WHEN** un utente ricarica il browser su `/uscite`
- **THEN** il server restituisce l'applicazione e viene mostrato il calendario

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
- **THEN** il suo titolo è un link a `/uscite/<id>`

### Requirement: Contenuti informativi fissi
Le pagine Associazione, Convenzioni, FAQ, Contatti, Privacy e Statuto SHALL usare contenuti definiti come costanti nel codice (`DIRETTIVO`, `CONVENZIONI`, `FAQ`, testo dell'informativa e sintesi dello statuto) e SHALL richiedere un nuovo deploy per essere modificate. Ogni membro del direttivo SHALL avere nome, ruolo e, se disponibile, una foto in `public/img/direttivo/`; la pagina Associazione SHALL mostrare la foto e, se manca o non si carica, le iniziali del nome.

#### Scenario: Cambio del direttivo
- **WHEN** cambia la composizione del direttivo
- **THEN** si aggiorna la costante `DIRETTIVO` in `src/app/dati.ts`, si aggiunge l'eventuale foto in `public/img/direttivo/` e si ripubblica

#### Scenario: Membro senza foto
- **WHEN** un membro del direttivo non ha una foto, o il file non si carica
- **THEN** la sua card mostra le iniziali del nome, senza immagini rotte

#### Scenario: Link nel piè di pagina
- **WHEN** un visitatore scorre fino in fondo a qualsiasi pagina
- **THEN** trova i link "Privacy" e "Statuto" accanto ai dati legali dell'associazione

### Requirement: Immagini di riserva
Se le foto facoltative (`home.jpg`, `associazione.jpg`, `ultima.jpg`) non sono presenti in `public/img/`, il sito SHALL mostrare una grafica di riserva senza errori visibili.

#### Scenario: Foto della home mancante
- **WHEN** `public/img/home.jpg` non esiste
- **THEN** il blocco in alto della home usa la grafica di riserva

### Requirement: Menu principale
Il menu del sito SHALL contenere le voci Uscite, Associazione, Convenzioni, FAQ, Contatti, il pulsante "Installa l'app" quando il dispositivo lo permette, il pulsante "Diventa socio" e, ultima a destra, la voce Area soci. Il logo SHALL portare alla home; il menu SHALL NOT contenere una voce Home separata.

#### Scenario: Ritorno alla home
- **WHEN** un visitatore clicca il logo
- **THEN** viene mostrata la home

### Requirement: Nessuna conversione dei vecchi indirizzi
I vecchi indirizzi con hash (`/#uscite`, `/#uscita-<id>`, ...) e quelli provvisori della beta (`/nuovo/...`) SHALL NOT essere convertiti nei nuovi percorsi: il sito non era ancora pubblico quando li ha cambiati.

#### Scenario: Vecchio link a una pagina uscita
- **WHEN** un visitatore apre `/#uscita-12`
- **THEN** viene mostrata la home, non la pagina dell'uscita

#### Scenario: Indirizzo provvisorio della beta
- **WHEN** un visitatore apre `/nuovo/uscite`
- **THEN** vede "Pagina non trovata" con il link alla home

### Requirement: Versione nel piè di pagina
Il piè di pagina del sito, storico e nuovo, SHALL mostrare la versione pubblicata e la data di pubblicazione, per
esempio "Versione 2026.12.09-a1b2c3d, aggiornato il 9 dicembre 2026". Fuori dalla produzione SHALL mostrare
"Versione di sviluppo" oppure, nelle anteprime con dati di esempio, "Versione di anteprima".

#### Scenario: Sito pubblicato
- **WHEN** qualcuno apre il sito pubblicato dal workflow
- **THEN** in fondo alla pagina legge versione e data dell'ultima pubblicazione

#### Scenario: Sviluppo
- **WHEN** il sito gira con `npm run dev` o nei test
- **THEN** il piè di pagina mostra "Versione di sviluppo"

### Requirement: Fasce fotografiche
La home SHALL avere due fasce fotografiche a tutta larghezza tra le sezioni, e le pagine Uscite, Convenzioni, FAQ
e Contatti SHALL avere in alto un'intestazione con foto e titolo, come nel vecchio sito. Se una foto manca, la
pagina SHALL mostrare la grafica di riserva senza errori visibili.

#### Scenario: Home da computer
- **WHEN** un visitatore apre la home su uno schermo largo
- **THEN** vede la foto grande in alto e, scorrendo, due fasce fotografiche tra le sezioni

#### Scenario: Intestazione di una pagina
- **WHEN** un visitatore apre Convenzioni
- **THEN** in alto vede il titolo della pagina sopra una foto con la velatura scura

#### Scenario: Foto mancante
- **WHEN** il file di una fascia non esiste in `public/img/`
- **THEN** la fascia o l'intestazione usa la grafica di riserva e la console non mostra errori dell'applicazione

### Requirement: Peso delle foto
Le foto delle fasce SHALL essere file statici in `public/img/` in due larghezze (800 e 1600 px), scelte dal browser
in base allo schermo; le fasce sotto la piega SHALL essere caricate solo quando servono.

#### Scenario: Home da telefono
- **WHEN** un visitatore apre la home su un telefono
- **THEN** il browser scarica le fasce nella versione a 800 px e solo quando ci si avvicina scorrendo

### Requirement: Inquadratura delle foto
Le foto di intestazioni e fasce SHALL essere ritagliate attorno al soggetto scelto per ciascuna foto (persone o cime),
non sul centro geometrico, sia da computer sia da telefono. Una foto senza punto scelto SHALL restare centrata.

#### Scenario: Home da telefono
- **WHEN** un visitatore apre la home su un telefono
- **THEN** nell'intestazione si vede la persona in primo piano della foto e non solo il pendio vuoto

#### Scenario: Foto senza punto scelto
- **WHEN** una foto non ha un punto di inquadratura
- **THEN** viene ritagliata dal centro come prima

### Requirement: Pulsante profilo nella barra
All'estremità destra della barra, accanto ad Area soci, SHALL esserci un pulsante tondo stile immagine di profilo, visibile su ogni pagina e anche da telefono a menu chiuso. Mostra le iniziali del socio se ha fatto l'accesso, la sagoma di una persona altrimenti, e apre un piccolo menu: nome, email, stato della quota, "Profilo" ed "Esci" per chi è entrato; "Accedi" per chi non lo è.

#### Scenario: Visitatore senza accesso
- **WHEN** un visitatore che non ha fatto l'accesso apre il pulsante tondo
- **THEN** vede "Accedi", che porta alla pagina di accesso dell'area soci

#### Scenario: Socio che ha fatto l'accesso
- **WHEN** un socio entrato apre il pulsante tondo, che mostra le sue iniziali
- **THEN** vede nome, email, stato della quota, "Profilo" ed "Esci"; "Esci" chiude la sessione e riporta alla pagina di accesso

### Requirement: Tema chiaro e scuro
Il sito SHALL offrire un pulsante per scegliere il tema Chiaro, Scuro o Automatico (che segue l'impostazione del dispositivo, predefinito). La scelta SHALL essere ricordata sul dispositivo e SHALL valere per sito pubblico, area soci e pannello direttivo, mantenendo i colori del marchio di `DESIGN.md` con un contrasto leggibile.

#### Scenario: Tema automatico
- **WHEN** il dispositivo è impostato in modalità scura e il visitatore non ha scelto un tema
- **THEN** il sito si apre con il tema scuro

#### Scenario: Blocco in alto nel tema scuro
- **WHEN** il sito è in tema scuro
- **THEN** il profilo delle montagne in fondo al blocco in alto ha il colore della pagina, senza fasce bianche, e testi ed etichette restano sopra 4,5:1 di contrasto

### Requirement: Scorciatoie da tastiera
Fuori da un campo di testo il tasto "/" SHALL portare il cursore nella casella di ricerca della pagina o scheda aperta, se ce n'è una, e il tasto Esc SHALL chiudere la finestra aperta.

#### Scenario: Scorciatoia di ricerca
- **WHEN** il direttivo è nella scheda Soci e preme "/"
- **THEN** il cursore va nella casella di ricerca dei soci

### Requirement: Numeri della comunità senza riempitivi
Il blocco dei numeri della comunità SHALL comparire solo se mostra almeno un numero della comunità (escursioni, soci o
presenze da 10 in su) oltre agli anni di attività.

#### Scenario: Pochi dati
- **WHEN** escursioni, soci e presenze sono tutti sotto 10
- **THEN** la home non mostra il blocco dei numeri, nemmeno con i soli anni

### Requirement: Invito a diventare socio
La voce "Diventa socio" del menu e la fascia "Cammina con noi tutto l'anno" SHALL NOT comparire a chi è entrato ed è in
regola con la quota dell'anno in corso.

#### Scenario: Socio in regola
- **WHEN** un socio con la quota dell'anno pagata è entrato e apre la home
- **THEN** il menu non mostra "Diventa socio" e in fondo alla pagina non c'è la fascia con l'invito

### Requirement: Vecchi indirizzi di Google Sites
Gli indirizzi del vecchio sito su Google Sites che non esistono nel sito nuovo SHALL rimandare con 301 alla pagina
nuova più vicina: `/home-page` alla home, `/prossima-escursione` e `/cena-fine-anno` a `/eventi`, l'archivio e le sue
sottopagine a `/eventi?vista=archivio`, le sottopagine di `/associazione` a `/associazione`. Il dominio del quiz SHALL
NOT applicarli e l'editor SHALL NOT accettarli come indirizzo di una pagina nuova.

#### Scenario: Link alla vecchia home
- **WHEN** qualcuno apre `/home-page` da un vecchio link
- **THEN** riceve 301 verso `/`

#### Scenario: Pagina dell'archivio di Google Sites
- **WHEN** qualcuno apre `/archivio-escursioni/monte-corchia`
- **THEN** riceve 301 verso `/eventi?vista=archivio`

#### Scenario: Sottopagina dell'associazione
- **WHEN** qualcuno apre `/associazione/comitato-direttivo` da un preferito
- **THEN** riceve 301 verso `/associazione`

#### Scenario: Indirizzo uguale nei due siti
- **WHEN** qualcuno apre `/associazione`, `/convenzioni`, `/contatti` o `/faq`
- **THEN** vede la pagina del sito nuovo senza rimando

#### Scenario: Pagina nuova con un vecchio indirizzo
- **WHEN** il direttivo prova a creare una pagina nuova con indirizzo `home-page`
- **THEN** l'indirizzo non è accettato

### Requirement: Indicazioni per i motori di ricerca
Il sito SHALL pubblicare `/robots.txt` che permette tutte le pagine pubbliche e SHALL escludere `/area`, `/api/` e
`/primo-accesso`.

#### Scenario: Lettura di robots.txt
- **WHEN** un motore di ricerca chiede `/robots.txt`
- **THEN** riceve un testo con `Disallow: /area`, `Disallow: /api/` e `Disallow: /primo-accesso`

### Requirement: Link delle pagine verso il server
Nelle pagine del sito i link verso altre pagine dell'app SHALL aprirsi senza ricaricare il sito. I link verso
indirizzi serviti dal server (`/api/...`, `/foto/...`, `/quiz` e i file con estensione come `/calendario.ics`) SHALL
invece fare una navigazione completa, così il server risponde come se l'indirizzo fosse aperto direttamente.

#### Scenario: Compila con Google nel modulo di adesione
- **WHEN** un visitatore apre `/associazione#adesione` e tocca "Compila con Google"
- **THEN** il browser carica `/api/auth/google?scopo=adesione` dal server, che lo porta su Google
- **AND** non compare "Pagina non trovata"

#### Scenario: Link di testo verso un'altra pagina
- **WHEN** un visitatore tocca in una pagina un link di testo verso `/faq`
- **THEN** la pagina FAQ si apre senza ricaricare il sito
