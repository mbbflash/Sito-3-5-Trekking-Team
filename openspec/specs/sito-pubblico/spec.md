# sito-pubblico Specification

## Purpose
Parte del sito visibile a chiunque senza login: home, calendario delle uscite, archivio, pagine informative sull'associazione e contatti. Serve a far conoscere il gruppo e a portare nuovi soci.

## Requirements

### Requirement: Applicazione a pagina singola
Il sito SHALL essere un'applicazione a pagina singola con indirizzi a percorso: `/`, `/eventi` (con le viste scelte da `?vista=`, compreso l'archivio), `/eventi/<id>`, `/associazione`, `/convenzioni`, `/faq`, `/contatti`, `/privacy`, `/statuto` e `/area` con le sue sottosezioni. Ogni percorso sconosciuto che non sia un'API o un file SHALL mostrare "Pagina non trovata" con il link alla home.

#### Scenario: Hash sconosciuto
- **WHEN** un visitatore apre `/#qualcosa` oppure un vecchio link come `/#uscite`
- **THEN** viene mostrata la home

#### Scenario: Percorso inesistente
- **WHEN** un visitatore apre `/pagina-che-non-esiste`
- **THEN** vede "Pagina non trovata" con il link alla home

#### Scenario: Ricarica su una sottopagina
- **WHEN** un utente ricarica il browser su `/eventi`
- **THEN** il server restituisce l'applicazione e viene mostrato il calendario

### Requirement: Home con prossima uscita
La home SHALL mostrare la prossima uscita in programma come "cartello" da sentiero (meta, quando, ritrovo, difficoltà, percorso, posti) con un unico pulsante di azione, seguita dalle uscite successive (fino a 6) in una fila scorrevole, dai numeri della comunità e dall'ultima escursione svolta.

#### Scenario: Nessuna uscita in programma
- **WHEN** non ci sono uscite future
- **THEN** la home mostra un messaggio che invita a seguire il canale Telegram per il programma del mese successivo

### Requirement: Numeri della comunità
L'endpoint pubblico `GET /api/numeri` SHALL restituire il numero di soci attivi, di escursioni passate e di presenze totali alle uscite passate, con cache pubblica di 10 minuti, e l'anno da cui partono escursioni (`uscite_dal`) e presenze (`presenze_dal`). La home SHALL indicare quegli anni nelle etichette dei numeri.

#### Scenario: Lettura numeri
- **WHEN** la home viene caricata
- **THEN** i tre valori vengono letti da `/api/numeri` e mostrati in home

#### Scenario: Escursioni e presenze da anni diversi
- **WHEN** la prima escursione passata è del 2023 e la prima presenza registrata è in un'uscita del 2025
- **THEN** la home mostra "escursioni in archivio dal 2023" e "presenze alle uscite dal 2025"

#### Scenario: Nessuna uscita passata
- **WHEN** non ci sono escursioni passate
- **THEN** `uscite_dal` e `presenze_dal` sono `null` e le etichette non hanno "dal"

### Requirement: Calendario e archivio uscite
La pagina Eventi SHALL elencare gli eventi da oggi in poi (`GET /api/eventi`) con data, titolo, tipo, dati tecnici, posti e iscritti, e SHALL offrire una vista archivio degli eventi passati (`GET /api/archivio`, massimo 300) con link alla pagina dell'evento quando pubblicata. Il titolo della pagina SHALL essere "I nostri eventi" e l'elenco SHALL chiamarsi "Prossimi eventi".

#### Scenario: Uscita con pagina pubblicata
- **WHEN** un evento in archivio ha la pagina pubblicata
- **THEN** il suo titolo è un link a `/eventi/<id>`

### Requirement: Contenuti informativi fissi
Le pagine Privacy e Statuto SHALL usare contenuti costanti nel codice e SHALL richiedere un nuovo deploy per
essere modificate. Home, Associazione, Convenzioni, FAQ e Contatti SHALL essere pagine a blocchi modificabili dal
direttivo (spec `pagine-sito`), che partono dal contenuto oggi nel codice. La pagina Associazione SHALL mostrare
nome, ruolo e foto di ogni membro del direttivo e, se la foto manca o non si carica, le iniziali del nome.

#### Scenario: Cambio del direttivo
- **WHEN** cambia la composizione del direttivo
- **THEN** un membro del direttivo aggiorna il blocco "Persone" della pagina Associazione, carica l'eventuale foto e
  pubblica, senza nuovo deploy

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
Sul computer il menu del sito SHALL contenere le voci Eventi, Associazione, Convenzioni, FAQ, Contatti, il pulsante "Installa l'app" quando il dispositivo lo permette, il pulsante "Diventa socio" e, ultima a destra, la voce Area soci. Il logo SHALL portare alla home; il menu da computer SHALL NOT contenere una voce Home separata. Da telefono il menu SHALL seguire il requisito "Menu da telefono".

#### Scenario: Ritorno alla home
- **WHEN** un visitatore clicca il logo
- **THEN** viene mostrata la home

#### Scenario: Voce Eventi
- **WHEN** un visitatore clicca la voce Eventi del menu
- **THEN** arriva su `/eventi`

#### Scenario: Computer
- **WHEN** un visitatore apre il sito da un computer
- **THEN** il menu è quello in alto di sempre e la barra in basso non c'è

### Requirement: Nessuna conversione dei vecchi indirizzi
I vecchi indirizzi con hash (`/#uscite`, `/#uscita-<id>`, ...) e quelli provvisori della beta (`/nuovo/...`) SHALL NOT essere convertiti nei nuovi percorsi: il sito non era ancora pubblico quando li ha cambiati.

#### Scenario: Vecchio link a una pagina uscita
- **WHEN** un visitatore apre `/#uscita-12`
- **THEN** viene mostrata la home, non la pagina dell'uscita

#### Scenario: Indirizzo provvisorio della beta
- **WHEN** un visitatore apre `/nuovo/uscite`
- **THEN** vede "Pagina non trovata" con il link alla home

### Requirement: Versione nel piè di pagina
Il piè di pagina del sito SHALL mostrare il numero della versione pubblicata, nella forma `x.y.z`, e la data di pubblicazione, per
esempio "Versione 1.19.0, aggiornato il 9 gennaio 2027". Fuori dalla produzione SHALL mostrare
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

#### Scenario: Editor e testo evidenziato nel tema scuro
- **WHEN** il direttivo modifica una pagina con il tema scuro
- **THEN** i pulsanti dei formati, le scelte e gli avvisi restano sopra 4,5:1 di contrasto, come il testo evidenziato nella pagina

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
La voce "Diventa socio" del menu, la fascia "Cammina con noi tutto l'anno" e l'invito "Non sei ancora socio?" della pagina di un'uscita SHALL NOT comparire a chi ha fatto l'accesso, anche se la quota dell'anno in corso non è pagata: la quota da rinnovare è segnalata in area soci e nel menu del profilo.

#### Scenario: Socio in regola
- **WHEN** un socio con la quota dell'anno pagata è entrato e apre la home
- **THEN** il menu non mostra "Diventa socio" e in fondo alla pagina non c'è la fascia con l'invito

#### Scenario: Direttivo senza quota dell'anno
- **WHEN** un membro del direttivo senza quota dell'anno è entrato e apre la pagina di un'uscita
- **THEN** non vede "Diventa socio", la fascia con l'invito né "Non sei ancora socio?"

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
Il sito SHALL pubblicare `/robots.txt` che permette tutte le pagine pubbliche, SHALL escludere `/area`, `/api/` e
`/primo-accesso` e SHALL indicare la mappa del sito con `Sitemap: https://trequintitrekking.it/sitemap.xml`.
Il gruppo `User-agent: *` SHALL dichiarare `Content-Signal: search=yes, ai-input=yes, ai-train=yes`, così i
contenuti pubblici si possono usare per la ricerca, per le risposte degli assistenti AI e per l'addestramento.

#### Scenario: Lettura di robots.txt
- **WHEN** un motore di ricerca chiede `/robots.txt`
- **THEN** riceve un testo con `Disallow: /area`, `Disallow: /api/`, `Disallow: /primo-accesso` e la riga `Sitemap:`

#### Scenario: Crawler di un assistente AI
- **WHEN** GPTBot o ClaudeBot leggono `/robots.txt`
- **THEN** trovano `Content-Signal: search=yes, ai-input=yes, ai-train=yes` e nessuna regola che li escluda dalle pagine pubbliche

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

### Requirement: Pagine nuove nel sito
Il sito SHALL mostrare su `/<indirizzo>` le pagine nuove pubblicate dal direttivo e SHALL aggiungere al menu
principale, dopo le voci fisse, quelle con "Mostra nel menu", nell'ordine scelto. Un indirizzo che non è una pagina
nota né una pagina nuova pubblicata SHALL mostrare "Pagina non trovata".

#### Scenario: Pagina nuova pubblicata
- **WHEN** un visitatore apre `/corso-base` dopo la pubblicazione della pagina
- **THEN** vede la pagina con menu e piè di pagina del sito

#### Scenario: Pagina nuova in bozza
- **WHEN** un visitatore apre l'indirizzo di una pagina mai pubblicata
- **THEN** vede "Pagina non trovata"

### Requirement: Rimando dai vecchi indirizzi delle uscite
Il server SHALL rispondere alle richieste `GET` e `HEAD` su `/uscite` e su ogni percorso sotto `/uscite/` con un rimando permanente (301) allo stesso percorso sotto `/eventi`, mantenendo la query. Il frontend SHALL portare a `/eventi` anche chi apre `/uscite` senza passare dal server. `eventi` SHALL essere un indirizzo riservato che le pagine nuove dell'editor non possono usare.

#### Scenario: Vecchio link al calendario
- **WHEN** qualcuno apre `/uscite?vista=archivio`
- **THEN** riceve 301 verso `/eventi?vista=archivio`

#### Scenario: Vecchio link a un'uscita
- **WHEN** qualcuno apre `/uscite/12`
- **THEN** riceve 301 verso `/eventi/12`

#### Scenario: Pagina nuova con indirizzo eventi
- **WHEN** il direttivo prova a creare una pagina con indirizzo `eventi`
- **THEN** l'editor lo rifiuta perché l'indirizzo è già del sito

### Requirement: Area soci scaricata a parte
Le pagine pubbliche SHALL NOT scaricare al primo caricamento il codice dell'area soci, del pannello del direttivo,
della pagina di primo accesso e del modulo "Diventa socio": questi pezzi SHALL essere scaricati solo quando servono.
Il primo caricamento del frontend SHALL restare sotto i 200 KB gzip (`npm run bundle:check`), con una soglia di
attenzione a 180 KB. Dopo la prima visita i pezzi scaricati a parte SHALL restare disponibili senza rete come il
resto dell'app.

#### Scenario: Visitatore sulla home
- **WHEN** un visitatore apre la home senza essere entrato nell'area soci
- **THEN** il browser non scarica i file dell'area soci né del pannello del direttivo

#### Scenario: Socio che entra nell'area
- **WHEN** un socio apre "Area soci"
- **THEN** l'area si scarica e funziona come prima, anche aprendo direttamente un indirizzo come `/area/profilo`

#### Scenario: Pagina con il modulo Diventa socio
- **WHEN** un visitatore apre la pagina che contiene il modulo "Diventa socio"
- **THEN** il modulo compare dopo un breve caricamento e funziona come prima

### Requirement: Titolo e anteprima dei link per ogni pagina
Il Worker SHALL scrivere in `index.html`, per ogni indirizzo pubblico, titolo e descrizione della pagina, l'indirizzo
canonico su `https://trequintitrekking.it` e i dati per l'anteprima dei link (`og:title`, `og:description`,
`og:image`, `og:url`, `twitter:card`). La foto SHALL essere la prima della pagina o dell'evento, altrimenti quella
della home. Area soci e primo accesso SHALL avere `noindex`.

#### Scenario: Evento condiviso su WhatsApp
- **WHEN** qualcuno incolla il link di un evento con pagina pubblicata
- **THEN** l'anteprima mostra titolo e data dell'evento, una descrizione con difficoltà e chilometri e la foto della sua intestazione

#### Scenario: Pagina del sito
- **WHEN** un motore di ricerca apre `/associazione`
- **THEN** il titolo è "Associazione | Tre Quinti Trekking" e il canonico è `https://trequintitrekking.it/associazione`

#### Scenario: Area soci
- **WHEN** un motore di ricerca apre `/area`
- **THEN** la pagina ha `<meta name="robots" content="noindex">`

#### Scenario: Anteprima di una PR
- **WHEN** la pagina è aperta da un indirizzo diverso da `trequintitrekking.it`
- **THEN** canonico e anteprima usano l'indirizzo da cui è stata aperta

### Requirement: Pagine che non esistono
Un indirizzo del frontend che non corrisponde a nessuna pagina (pagina sconosciuta, evento inesistente, in bozza o
senza pagina pubblicata) SHALL rispondere con stato 404, sempre con l'applicazione che mostra "Pagina non trovata".
Se il database non risponde il Worker SHALL mandare l'applicazione senza metadati con stato 200.

#### Scenario: Indirizzo inesistente
- **WHEN** qualcuno apre `/pagina-che-non-esiste`
- **THEN** riceve stato 404 e vede "Pagina non trovata" con il link alla home

#### Scenario: Evento in bozza
- **WHEN** qualcuno apre `/eventi/<id>` di un evento in bozza o senza pagina pubblicata
- **THEN** riceve stato 404

### Requirement: Dati strutturati per i motori di ricerca
La pagina di un evento SHALL contenere i dati schema.org `Event` (nome, inizio con il fuso di Roma, stato, luogo di
ritrovo, foto, quota in euro, posti esauriti) e la home i dati `SportsOrganization` dell'associazione, in un blocco
`application/ld+json` dove `<` è scritto `<`.

#### Scenario: Evento annullato
- **WHEN** un motore di ricerca apre la pagina di un evento annullato
- **THEN** i dati strutturati hanno `eventStatus` `https://schema.org/EventCancelled`

#### Scenario: Ora d'estate
- **WHEN** un evento è il 12 luglio 2027 alle 08:00
- **THEN** l'inizio nei dati strutturati è `2027-07-12T08:00:00+02:00`

### Requirement: Mappa del sito
Il sito SHALL pubblicare `/sitemap.xml` con home, eventi, archivio, pagine del sito pubblicate, privacy, statuto e le
pagine pubblicate degli eventi non in bozza, con gli indirizzi su `https://trequintitrekking.it`.

#### Scenario: Lettura della mappa
- **WHEN** un motore di ricerca chiede `/sitemap.xml`
- **THEN** riceve un XML con `https://trequintitrekking.it/eventi` e le pagine pubblicate, senza pagine in bozza né l'area soci

### Requirement: Condividere la pagina dell'evento
Se la funzione `evento_strumenti` è accesa (change `funzioni-attivabili`), la pagina di un evento (`/eventi/<id>`) SHALL offrire un pulsante "Condividi" che usa la condivisione del dispositivo (`navigator.share`) oppure, dove non esiste, copia il link della pagina e lo conferma con "Link copiato".

#### Scenario: Condivisione senza condivisione di sistema
- **WHEN** il browser non ha `navigator.share` e il visitatore preme "Condividi"
- **THEN** il link della pagina finisce negli appunti e il pulsante dice "Link copiato"

### Requirement: Calendario e ritrovo nella pagina dell'evento
Con la stessa funzione accesa, per un evento futuro né annullato né rimandato la pagina SHALL offrire "Aggiungi al calendario", con la scelta tra Google Calendar (link precompilato, fuso `Europe/Rome`) e il file `.ics` del solo evento, e, se il ritrovo è scritto, "Ritrovo su Maps", che apre Google Maps sulla ricerca del ritrovo. I link esterni SHALL aprirsi in una scheda nuova.

#### Scenario: Evento futuro con ritrovo
- **WHEN** un visitatore apre la pagina di un evento futuro con ritrovo "Piazzale Don Baroni"
- **THEN** vede "Aggiungi al calendario", "Ritrovo su Maps" con link a `https://www.google.com/maps/search/?api=1&query=Piazzale%20Don%20Baroni` e "Condividi"

#### Scenario: Scelta del calendario
- **WHEN** il visitatore preme "Aggiungi al calendario"
- **THEN** sceglie tra "Google Calendar" e "Apple, Outlook e altri (.ics)", che scarica `/eventi/<id>.ics`

#### Scenario: Evento passato o annullato
- **WHEN** l'evento è passato o annullato
- **THEN** la pagina mostra solo "Condividi"

#### Scenario: Evento rimandato
- **WHEN** l'evento è rimandato e la nuova data non c'è ancora
- **THEN** la pagina mostra solo "Condividi", senza la vecchia data da salvare nel calendario

#### Scenario: Funzione spenta
- **WHEN** il direttivo spegne la funzione `evento_strumenti`
- **THEN** la pagina dell'evento non mostra nessuno dei tre pulsanti

### Requirement: Pezzi di singole pagine scaricati a parte
Gli stili dell'editor, il catalogo di livelli e badge, il blocco Traccia GPX, il disegno dell'avatar e i testi di
informativa privacy e statuto SHALL NOT far parte del primo caricamento e SHALL essere scaricati solo nelle pagine
che li usano.

#### Scenario: Socio con avatar
- **WHEN** un socio con avatar apre il sito
- **THEN** nel menu utente compaiono per un attimo le sue iniziali e poi l'avatar, senza che il disegno sia nel primo caricamento

#### Scenario: Pagina con traccia GPX
- **WHEN** un visitatore apre un evento la cui pagina contiene il blocco Traccia GPX
- **THEN** numeri del percorso e profilo altimetrico compaiono come prima, scaricati solo in quella pagina

### Requirement: Foto del sito in WebP
Le foto grandi di `public/img/` che hanno una copia WebP (home, associazione, ultima uscita) SHALL essere mostrate
nella versione WebP, anche quando la pagina salvata nomina il JPEG. Il JPEG SHALL restare disponibile allo stesso
indirizzo per l'anteprima dei link e per le pagine che lo nominano.

#### Scenario: Home dal telefono
- **WHEN** un visitatore apre la home
- **THEN** la foto principale arriva come `/img/home.webp`, mentre l'anteprima del link condiviso usa `/img/home.jpg`

### Requirement: Archivio eventi in cache
`GET /api/archivio` SHALL rispondere con `cache-control: public, max-age=300`, perché gli eventi passati cambiano di
rado. `GET /api/eventi` e la pagina dell'evento SHALL restare senza cache, perché mostrano posti e iscritti aggiornati.

#### Scenario: Archivio riaperto
- **WHEN** un visitatore riapre l'archivio entro 5 minuti
- **THEN** il browser usa la copia che ha già, senza chiedere di nuovo al server

#### Scenario: Iscrizione appena fatta
- **WHEN** un socio si iscrive a un evento e torna all'elenco degli eventi
- **THEN** vede subito il numero di iscritti aggiornato

### Requirement: Decorazioni di stagione
La testata bordeaux delle pagine SHALL mostrare la decorazione della ricorrenza del giorno (ora di Roma), se l'interruttore "Decorazioni di stagione" è acceso e chi visita non le ha spente. `GET /api/impostazioni` SHALL restituire `stagione` con la chiave della decorazione del giorno oppure `null`. L'indirizzo con `?stagione=<chiave>` SHALL mostrare quella decorazione per la visita, per l'anteprima.

#### Scenario: Natale
- **WHEN** qualcuno apre il sito il 20 dicembre con le impostazioni predefinite
- **THEN** la testata mostra le lucine lungo il crinale e la stella sulla vetta, e `/api/impostazioni` riporta `stagione: "natale"`

#### Scenario: Ricorrenza più specifica
- **WHEN** è il 31 dicembre
- **THEN** si vede Capodanno e non Natale

#### Scenario: Interruttore spento
- **WHEN** il direttivo spegne "Decorazioni di stagione"
- **THEN** `/api/impostazioni` riporta `stagione: null` e nessuna decorazione si scarica

### Requirement: Decorazioni leggere e discrete
La decorazione SHALL stare attorno al profilo delle montagne senza coprire testi, foto o pulsanti, SHALL essere ignorata dai lettori di schermo e SHALL scaricarsi a parte, solo quando serve. Le animazioni SHALL fermarsi dopo 30 secondi e non SHALL partire con "riduci movimento".

#### Scenario: Riduci movimento
- **WHEN** il dispositivo chiede di ridurre il movimento
- **THEN** la decorazione si vede ferma

#### Scenario: Fuori dal periodo
- **WHEN** nessuna ricorrenza è attiva
- **THEN** non si scarica nessuna decorazione

### Requirement: Aspetto del sito per ognuno
Il menu utente SHALL offrire, accanto al tema chiaro e scuro, tre scelte salvate sul dispositivo e valide anche senza accesso: decorazioni di stagione sì o no, animazioni sì o no, testo più grande. Con animazioni spente il sito SHALL non animare nulla; con il testo grande la dimensione di base SHALL crescere.

#### Scenario: Spegnere le decorazioni
- **WHEN** un visitatore sceglie "Decorazioni di stagione: no"
- **THEN** non vede più decorazioni su quel dispositivo, anche dopo aver ricaricato

#### Scenario: Testo grande
- **WHEN** un visitatore sceglie "Testo grande"
- **THEN** i testi del sito diventano più grandi su quel dispositivo

### Requirement: Filtri nella pagina Eventi
Con la funzione `filtri_eventi` accesa, la pagina Eventi SHALL mostrare sopra i prossimi eventi e sopra l'archivio filtri per titolo, tipo, difficoltà, dislivello, posti liberi (solo prossimi) e "solo mete nuove per me" (solo per chi è entrato). I filtri SHALL stare nell'indirizzo, SHALL essere calcolati nel browser e SHALL dire quanti eventi restano. La vista Mese SHALL restare senza filtri.

#### Scenario: Filtro per difficoltà
- **WHEN** un visitatore sceglie la difficoltà "Facile" nell'archivio
- **THEN** restano solo le uscite con difficoltà "Facile" e l'indirizzo contiene `diff=Facile`

#### Scenario: Link filtrato condiviso
- **WHEN** qualcuno apre `/eventi?tipo=escursione&posti=1`
- **THEN** vede solo le escursioni in programma con posti liberi o senza limite di posti

#### Scenario: Mete nuove
- **WHEN** un socio entrato sceglie "solo mete nuove per me"
- **THEN** spariscono gli eventi il cui titolo, senza maiuscole, accenti e punteggiatura, coincide con quello di un'uscita passata a cui era iscritto senza disdire

#### Scenario: Nessun risultato
- **WHEN** i filtri non lasciano nessun evento
- **THEN** la pagina dice "Nessun evento con questi filtri" e offre "Togli i filtri"

#### Scenario: Funzione spenta
- **WHEN** il direttivo spegne `filtri_eventi`
- **THEN** la barra non compare e i filtri nell'indirizzo sono ignorati

### Requirement: Foto della testata subito
La foto grande in alto nelle pagine SHALL essere un'immagine a priorità alta, mai caricata in ritardo, nella misura
adatta allo schermo: le foto del sito con copie più piccole SHALL offrirle al browser. Il velo e il testo chiaro SHALL
comparire solo a foto caricata e, se la foto manca, SHALL restare la grafica bordeaux.

#### Scenario: Home dal telefono
- **WHEN** un visitatore apre la home da un telefono largo 412 px
- **THEN** il browser scarica subito la copia da 1200 px della foto e non quella da 1600

#### Scenario: Foto che non si carica
- **WHEN** la foto della testata non arriva
- **THEN** la testata resta bordeaux con il testo leggibile

### Requirement: Avvio senza lampo bianco
Le pagine d'ingresso SHALL dichiarare `color-scheme` chiaro e scuro e, finché lo script non ha scelto il tema, il sito
SHALL avere il fondo scuro se il dispositivo è in modalità scura, senza script in linea.

#### Scenario: Telefono scuro
- **WHEN** un visitatore con il telefono in modalità scura apre il sito e il JavaScript non è ancora partito
- **THEN** il fondo della pagina è già scuro

### Requirement: Caratteri di riserva della stessa larghezza
Mentre scaricano i caratteri Barlow, il testo SHALL usare un carattere di riserva ridotto con `size-adjust` alla stessa
larghezza di Barlow, così le righe vanno a capo negli stessi punti. Barlow normale e Barlow Semi Condensed grassetto
SHALL essere precaricati.

#### Scenario: Barlow non ancora arrivato
- **WHEN** Barlow non è ancora disponibile su un dispositivo con Arial
- **THEN** i paragrafi hanno le stesse righe che avranno con Barlow

### Requirement: Testo delle pagine per chi non esegue JavaScript
Per home, `/eventi`, `/eventi?vista=archivio`, la pagina pubblicata di un evento e le pagine del sito pubblicate, il
Worker SHALL scrivere dentro `#radice` di `index.html` una versione semplice del contenuto: un solo `<h1>`, i testi dei
blocchi, gli eventi con data e link e una navigazione verso le pagine pubbliche. Area soci, pagine inesistenti,
privacy e statuto non ricevono testo.

#### Scenario: Lettore AI apre la home
- **WHEN** un client che non esegue JavaScript chiede `/`
- **THEN** l'HTML contiene dentro `#radice` il testo della home e l'elenco dei prossimi eventi con i link alle loro pagine

#### Scenario: Pagina di un evento
- **WHEN** un client che non esegue JavaScript chiede `/eventi/<id>` di un evento con pagina pubblicata
- **THEN** l'HTML contiene titolo, data, ritrovo, descrizione e i testi della pagina dell'evento, senza i nomi degli iscritti

#### Scenario: Area soci
- **WHEN** un client chiede `/area`
- **THEN** `#radice` resta vuoto

### Requirement: Testo del server sicuro e nascosto a chi usa l'app
Il testo scritto dal server SHALL contenere solo quello che la pagina pubblica mostra, senza iscritti, nomi dei soci
né bozze, e SHALL essere escapato. Nel browser con JavaScript SHALL restare nascosto finché React non lo sostituisce.

#### Scenario: Testo con codice HTML
- **WHEN** il testo di un blocco contiene `<script>`
- **THEN** nell'HTML compare come testo `&lt;script&gt;` e non come tag

#### Scenario: Visitatore con JavaScript
- **WHEN** un visitatore apre la home in un browser con JavaScript
- **THEN** non vede mai il testo del server, ma solo la pagina dell'app

### Requirement: Indice per gli assistenti AI
Il sito SHALL pubblicare `/llms.txt` in formato Markdown (llmstxt.org) con il nome dell'associazione, una breve
descrizione, i link assoluti alle pagine pubbliche e ai prossimi eventi con pagina pubblicata, e SHALL pubblicare
`/llms-full.txt` con il testo completo di home, pagine del sito pubblicate e prossimi eventi con pagina pubblicata.
Entrambi SHALL escludere area soci, API, bozze e dati dei soci.

#### Scenario: Lettura di llms.txt
- **WHEN** un assistente AI chiede `/llms.txt`
- **THEN** riceve un testo che inizia con `# Tre Quinti Trekking APS` e contiene il link `https://trequintitrekking.it/eventi`

#### Scenario: Pagina in bozza
- **WHEN** il direttivo ha una pagina mai pubblicata
- **THEN** né `/llms.txt` né `/llms-full.txt` la contengono

### Requirement: Testo per gli assistenti AI in cache
`/llms-full.txt` SHALL restare in cache al massimo 5 minuti, la stessa risposta per qualunque parametro dell'indirizzo. Pagine del sito ed
elenco degli eventi MUST NOT passare da questa cache.

#### Scenario: Pagina corretta dal direttivo
- **WHEN** il direttivo corregge una pagina pubblicata
- **THEN** chi apre la pagina vede subito il testo nuovo e `/llms-full.txt` lo contiene entro 5 minuti

### Requirement: Ordine del filtro per difficoltà
Il filtro per difficoltà SHALL elencare Facile, Medio-Facile, Medio, Medio+, Medio-Difficile e Difficile in quest'ordine, poi le
altre voci in ordine alfabetico.

#### Scenario: Voci del sito
- **WHEN** gli eventi hanno difficoltà "Difficile", "Medio" e "Facile"
- **THEN** il filtro le elenca come Facile, Medio, Difficile

### Requirement: Home con un'uscita annullata o rimandata
Il cartello della home SHALL mostrare il primo evento in programma, saltando quelli annullati o rimandati. Per ogni
evento saltato SHALL comparire sopra il cartello una striscia con titolo, data, stato e link ai dettagli; a chi era
iscritto SHALL dire cosa succede alla sua iscrizione. La fila degli eventi successivi SHALL NOT ripetere gli eventi
già in cima e SHALL contare come "in programma" solo gli eventi né annullati né rimandati.

#### Scenario: Prossima uscita annullata
- **WHEN** l'uscita di sabato è annullata e quella del sabato dopo è in programma
- **THEN** il cartello mostra l'uscita del sabato dopo e sopra c'è la striscia "<uscita> di sab 19 dic è annullata"

#### Scenario: Socio iscritto all'uscita annullata
- **WHEN** un socio iscritto all'uscita annullata apre la home
- **THEN** la striscia aggiunge "La tua iscrizione è annullata, non devi fare nulla"

### Requirement: Cartello senza eventi in programma
Se tutti gli eventi futuri sono annullati o rimandati, il cartello SHALL mostrare il primo con lo stato in evidenza,
senza posti liberi, apertura delle iscrizioni o pulsante d'iscrizione, e SHALL offrire "Guarda gli altri eventi".

#### Scenario: Unica uscita rimandata
- **WHEN** l'unico evento futuro è rimandato
- **THEN** il cartello dice "Rimandata", non mostra i posti e il pulsante è "Guarda gli altri eventi"

### Requirement: Uscite annullate o rimandate riconoscibili
Nelle card degli eventi un'uscita annullata o rimandata SHALL avere la data in grigio e lo stato sotto il titolo,
con icona e testo, e SHALL NOT mostrare posti liberi né "iscrizioni entro"; una rimandata SHALL mostrare la data
barrata e "nuova data da definire". Nella vista Mese il titolo SHALL essere barrato, con lo stato in testo per gli
screen reader. Il filtro "con posti liberi" SHALL NOT mostrare uscite ferme.

#### Scenario: Card di un'uscita annullata
- **WHEN** un visitatore apre la pagina Eventi e un'uscita con 9 posti liberi è annullata
- **THEN** la sua card dice "Annullata" sotto il titolo e non mostra né "9 posti liberi" né "iscrizioni entro"

#### Scenario: Iscritto a un'uscita rimandata
- **WHEN** un socio iscritto guarda nella pagina Eventi un'uscita rimandata
- **THEN** la card dice che la sua iscrizione resta valida per la nuova data

### Requirement: Pagina di un'uscita annullata o rimandata
La pagina di un evento annullato o rimandato SHALL mostrare lo stato nella testata al posto del ritrovo e un avviso
che dice cosa succede alle iscrizioni, con il link agli altri eventi.

#### Scenario: Pagina di un'uscita annullata
- **WHEN** un visitatore apre la pagina di un'uscita annullata
- **THEN** la testata dice "Annullata" e l'avviso "Questa uscita è annullata" porta agli altri eventi

### Requirement: Menu da telefono
Su uno schermo largo al massimo 760 px, sia nel sito aperto dal browser sia nell'app installata, il menu SHALL essere
una barra fissa in basso con cinque voci con icona ed etichetta: Home, Eventi, Area soci, Associazione e Altro, al
posto del pulsante ☰. La voce della pagina aperta SHALL avere `aria-current="page"` ed essere evidenziata non solo dal
colore. Nessun contenuto, avviso o pulsante della pagina SHALL restare coperto dalla barra.

#### Scenario: Barra in basso da telefono
- **WHEN** un visitatore apre il sito da telefono
- **THEN** vede in fondo allo schermo la barra con Home, Eventi, Area soci, Associazione e Altro, e nessun pulsante ☰ in alto

#### Scenario: Pagina attiva da telefono
- **WHEN** un socio è in una pagina dell'area soci da telefono
- **THEN** la voce Area soci della barra ha `aria-current="page"` ed è evidenziata

### Requirement: Pannello Altro
La voce Altro della barra da telefono SHALL aprire dal basso un pannello a elenco con Convenzioni, FAQ, Quiz (se
acceso), Contatti, le pagine aggiunte al menu dal direttivo, "Diventa socio" per chi non ha fatto l'accesso e
"Installa l'app" quando il dispositivo lo permette, così da telefono si raggiungono le stesse pagine del computer.
Il pannello SHALL chiudersi toccando fuori, con Esc o il gesto indietro e cambiando pagina.

#### Scenario: Da Altro a FAQ
- **WHEN** un visitatore da telefono tocca Altro e poi FAQ
- **THEN** il pannello mostra Convenzioni, FAQ, Contatti e "Diventa socio", e il tocco su FAQ porta a `/faq` chiudendo il pannello

#### Scenario: Chiusura con un tocco fuori
- **WHEN** un visitatore apre Altro e tocca la pagina fuori dal pannello
- **THEN** il pannello si chiude e la pagina resta quella di prima
