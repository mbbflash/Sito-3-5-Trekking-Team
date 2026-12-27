# interfaccia Specification

## Purpose

Regole comuni dei controlli dell'interfaccia React (caselle, interruttori) che valgono in tutte le schermate del sito.

## Requirements

### Requirement: Interruttori per le impostazioni sì/no
Le scelte che accendono o spengono un'impostazione o un filtro SHALL apparire come interruttori: caselle native con
`role="switch"`, disegnate come toggle nei colori del tema. Consensi e dichiarazioni, elenchi a scelta multipla,
spunte di lavoro fatto e opzioni dei moduli da confermare MUST restare caselle di spunta.

#### Scenario: Impostazione della pagina uscita
- **WHEN** il direttivo apre l'editor di una pagina uscita
- **THEN** "Visibile sul sito" è un interruttore che un lettore di schermo annuncia come tale, con lo stato acceso o spento

#### Scenario: Ruoli di una persona
- **WHEN** il direttivo guarda l'elenco persone
- **THEN** i ruoli Socio, Direttivo e Volontario sono interruttori e il ruolo che arriva dal foglio soci è un interruttore disattivato

#### Scenario: Consenso privacy
- **WHEN** un visitatore compila l'iscrizione a un'uscita o la domanda di adesione
- **THEN** i consensi e le dichiarazioni restano caselle di spunta obbligatorie

### Requirement: Tabelle a schede da telefono
Le tabelle dell'area soci e del pannello direttivo con più di tre colonne SHALL diventare, su schermi stretti, una
scheda per riga con il nome della colonna davanti a ogni valore, senza scorrere di lato. Le celle vuote MUST NOT
comparire nella scheda.

#### Scenario: Richiesta di iscrizione da telefono
- **WHEN** un membro del direttivo apre le richieste di iscrizione da telefono
- **THEN** ogni richiesta è un riquadro con "Data", "Nome", "Contatti", "Stato" davanti ai valori e i pulsanti "Approva" e "Rifiuta" leggibili su una riga

### Requirement: Passi delle procedure su una riga
Nelle procedure a passi (come "Nuova uscita") il nome del passo in corso SHALL restare su una riga anche da telefono;
gli altri passi MAY mostrare solo il numero.

#### Scenario: Nuova uscita da telefono
- **WHEN** un membro del direttivo apre "Nuova uscita" da telefono
- **THEN** vede "Da dove parti" su una riga accanto al numero 1, e i passi 2, 3 e 4 come numeri

### Requirement: Schede dell'area in una fila
Le schede di navigazione dell'area soci e del pannello direttivo SHALL stare su una sola riga: da telefono la fila
SHALL scorrere di lato e la scheda attiva SHALL essere visibile all'apertura della pagina.

#### Scenario: Direttivo da telefono
- **WHEN** un membro del direttivo apre "Consumi" da telefono
- **THEN** le schede occupano una riga sola e "Consumi", attiva, si vede intera senza scorrere a mano

### Requirement: Azioni distruttive discrete
Nei pulsanti di una riga o di una scheda l'azione che elimina SHALL essere meno in vista delle altre (testo rosso, non
pulsante pieno) e SHALL chiedere conferma.

#### Scenario: Elimina un'uscita
- **WHEN** il direttivo guarda l'elenco delle uscite
- **THEN** "Elimina" è un testo rosso sottolineato in fondo alla riga dei pulsanti e, se premuto, chiede conferma

### Requirement: Titolo principale dell'area
Ogni pagina dell'area soci e del pannello direttivo SHALL avere un solo titolo di primo livello, il saluto al socio.

#### Scenario: Lettore di schermo
- **WHEN** un socio entra nell'area con un lettore di schermo
- **THEN** il titolo di primo livello della pagina è "Ciao" seguito dal suo nome

### Requirement: Pulsanti a pillola
I pulsanti con la classe `btn`, sia `button` sia link, SHALL avere la forma a pillola descritta in `DESIGN.md`, in tutte
le pagine del sito. Il pulsante che invia un modulo dell'area soci SHALL essere alto almeno 44 px.

#### Scenario: Home
- **WHEN** un visitatore apre la home
- **THEN** "Diventa socio" e "Tutte le uscite" hanno gli angoli del tutto arrotondati, come i pulsanti piccoli

### Requirement: Finestre accessibili
Ogni finestra sopra la pagina SHALL avere come nome accessibile il suo titolo, SHALL portare il focus al suo interno
all'apertura e SHALL rimetterlo sull'elemento che l'aveva aperta alla chiusura. Finché è aperta, la pagina sotto MUST
NOT essere raggiungibile con il tasto Tab né dai lettori di schermo, e gli avvisi della pagina SHALL restare visibili e
chiudibili sopra la finestra.

#### Scenario: Editor dell'avatar
- **WHEN** un socio preme "Cambia avatar" con la tastiera
- **THEN** il lettore di schermo annuncia la finestra "Il tuo escursionista", il focus è dentro la finestra e, chiusa la
  finestra, torna su "Cambia avatar"

#### Scenario: Tab dentro la finestra
- **WHEN** una finestra è aperta e chi usa la tastiera preme Tab più volte
- **THEN** il focus passa solo tra i comandi della finestra e mai sui link della pagina sotto

#### Scenario: Errore con una finestra aperta
- **WHEN** un'azione dentro una finestra non riesce e compare un avviso
- **THEN** l'avviso si vede sopra la finestra e si chiude con la sua X

### Requirement: Profilo leggibile da computer
Il profilo del socio SHALL usare due colonne sugli schermi larghi almeno 900 px e una colonna sugli schermi più
stretti.

#### Scenario: Computer
- **WHEN** un socio apre il profilo da un computer a 1440 px
- **THEN** le schede stanno su due colonne affiancate

### Requirement: Storico delle versioni senza equivoci
Nello storico delle versioni la versione uguale a quella online SHALL NOT essere ripristinabile e SHALL dirlo sul
pulsante; il confronto SHALL chiamare le due righe di un testo cambiato "In questa versione" e "Online ora" (oppure
"Nella bozza" se la pagina non è mai stata pubblicata).

#### Scenario: Versione già online
- **WHEN** il direttivo apre lo storico di una pagina pubblicata e guarda l'ultima versione
- **THEN** il pulsante dice "È la versione online" ed è spento

### Requirement: Titolo della scheda per ogni pagina
Ogni pagina SHALL dare alla scheda del browser il titolo "Nome della pagina | Tre Quinti Trekking" (la home
"Tre Quinti Trekking | Escursioni e trekking in compagnia", uguale a quello mandato dal Worker), con il titolo dell'evento o della pagina appena arrivano i dati.

#### Scenario: Apertura di un evento
- **WHEN** un visitatore apre la pagina di un evento
- **THEN** la scheda del browser mostra il titolo dell'evento seguito da "| Tre Quinti Trekking"

### Requirement: Salto al contenuto e focus dopo la navigazione
Il primo elemento raggiungibile con il tasto Tab SHALL essere il link "Vai al contenuto", visibile solo quando ha il
focus, che porta il focus al contenuto principale. Dopo ogni cambio di pagina il focus SHALL andare al contenuto
principale senza far scorrere la pagina.

#### Scenario: Tastiera
- **WHEN** un visitatore apre la home e preme Tab
- **THEN** compare "Vai al contenuto" e con Invio il focus passa al contenuto, saltando il menu

#### Scenario: Cambio di pagina
- **WHEN** un visitatore passa da una pagina all'altra dal menu
- **THEN** il focus è sul contenuto principale della nuova pagina

### Requirement: Pagina ferma con una finestra aperta
Finché una finestra copre la pagina la pagina sotto MUST NOT scorrere, né con la rotella né col dito, mentre il
contenuto della finestra SHALL restare scorrevole. Alla chiusura la pagina SHALL trovarsi dove era e, da computer, il
contenuto MUST NOT spostarsi di lato quando sparisce la barra di scorrimento. Menu a tendina e menu da telefono non
bloccano la pagina.

#### Scenario: Finestra aperta dopo aver scorso
- **WHEN** un socio scorre a metà pagina, apre una finestra e prova a scorrere la pagina
- **THEN** la pagina resta ferma e, chiusa la finestra, è ancora a metà

#### Scenario: Finestra più lunga dello schermo
- **WHEN** il contenuto di una finestra è più lungo dello schermo del telefono
- **THEN** il socio lo scorre fino in fondo senza che si muova la pagina dietro

#### Scenario: Finestre annidate
- **WHEN** sopra una finestra se ne apre un'altra e si chiude solo quella sopra
- **THEN** la pagina resta ferma finché non si chiude anche la prima

#### Scenario: Senza salto di lato
- **WHEN** da computer, con la barra di scorrimento visibile, il direttivo apre l'elenco iscritti di un'uscita
- **THEN** il contenuto della pagina dietro non si sposta di lato

#### Scenario: Menu del profilo
- **WHEN** un socio apre il menu del profilo
- **THEN** la pagina continua a scorrere

### Requirement: Conferma delle azioni irreversibili
Ogni azione che non si può annullare (invio di email, cancellazioni, unioni, perdita di scelte salvate) SHALL
chiedere conferma con una finestra del sito, mai con `confirm()` del browser. La finestra SHALL dire cosa succede,
SHALL avere un pulsante con il verbo dell'azione e SHALL aprirsi con il focus su "Annulla"; Esc e il clic fuori
SHALL valere come Annulla.

#### Scenario: Invio per sbaglio
- **WHEN** il direttivo preme "Togli" su un'iscrizione e poi Invio
- **THEN** la finestra si chiude con Annulla e l'iscrizione resta

### Requirement: Conferma rafforzata per le azioni più pesanti
Per le email a un gruppo di persone, l'eliminazione di un'uscita con iscritti o di una pagina del sito e l'unione di
due persone il pulsante della conferma SHALL restare spento finché non si spunta "Ho controllato e so che non si può
annullare".

#### Scenario: Livello forte
- **WHEN** il direttivo vuole eliminare un'uscita con 8 iscritti
- **THEN** la finestra dice che si cancellano anche le 8 iscrizioni e "Elimina l'uscita" si accende solo dopo la spunta

#### Scenario: Modifica che manda email
- **WHEN** il direttivo salva un'uscita pubblicata con 12 iscritti dopo averne cambiato l'ora
- **THEN** prima di salvare una finestra dice che 12 persone riceveranno un'email e chiede la spunta

#### Scenario: Primo invio dell'email di accesso
- **WHEN** il direttivo preme "Invia email primo accesso" per un socio appena creato
- **THEN** una finestra chiede conferma indicando a chi parte l'email

#### Scenario: Rimettere i doppioni scartati
- **WHEN** il direttivo preme "Rimetti" sulle coppie segnate come "Non è un doppione"
- **THEN** una finestra avvisa che tutte quelle scelte si perdono

### Requirement: Esc con finestre una sopra l'altra
Con più finestre aperte una sopra l'altra Esc SHALL chiudere solo quella in cima.

#### Scenario: Conferma sopra gli iscritti
- **WHEN** il direttivo apre la conferma per togliere un'iscrizione dalla finestra Iscritti e preme Esc
- **THEN** si chiude solo la conferma e la finestra Iscritti resta aperta

### Requirement: Errore di una schermata
Quando una schermata non riesce ad aprirsi il sito SHALL mostrare, dentro il layout, una pagina in italiano con "Ricarica la pagina" e "Torna alla home". Se l'errore è un file della versione precedente del sito non più disponibile, la pagina SHALL ricaricarsi da sola, al massimo una volta ogni 30 secondi.

#### Scenario: Versione nuova pubblicata
- **WHEN** una scheda aperta da prima della pubblicazione apre una pagina caricata a parte che non esiste più
- **THEN** la pagina si ricarica una volta con la versione nuova

### Requirement: Nuovi tentativi solo dove servono
Le letture delle API SHALL essere ritentate solo per gli errori del server (5xx) con la rete presente, al massimo due volte; un 401, 403 o 404 MUST essere mostrato subito.

#### Scenario: Pagina inesistente
- **WHEN** si apre l'indirizzo di una pagina che non esiste
- **THEN** compare subito "Pagina non trovata", senza attese

### Requirement: Scorrimento al cambio di pagina
Al cambio di pagina il sito SHALL portare la vista in cima, tranne quando l'indirizzo ha un'ancora o si torna indietro o avanti con il browser; lo scorrimento in cima MUST avvenire prima di quelli voluti dalla pagina nuova.

#### Scenario: Ancora
- **WHEN** un link porta a `/area/profilo#rinnovo`
- **THEN** la vista resta sul riquadro del rinnovo

### Requirement: Date dei registri nel giorno di Roma
Le date e ore salvate in UTC mostrate come giorno (registri, idee, solleciti, foto, avvisi) SHALL essere convertite nel giorno di Roma.

#### Scenario: Avviso dopo mezzanotte
- **WHEN** un avviso è stato scritto alle 00:30 ora di Roma
- **THEN** compare con la data di quel giorno, non del precedente

### Requirement: Uscita senza rete
Premendo "Esci" quando il sito non risponde (senza rete o per un errore) il sito SHALL cancellare comunque i dati del socio dal
dispositivo e SHALL avvisare che l'accesso sul sito non è ancora chiuso. SHALL chiuderlo appena torna la rete o alla prima
apertura, anche a pagina chiusa nel frattempo, prima di mostrare l'area soci. Un nuovo accesso riuscito SHALL annullare la
chiusura in sospeso.

#### Scenario: Esci offline
- **WHEN** il socio preme Esci senza connessione
- **THEN** compare l'avviso e, al ritorno della rete, la sessione si chiude anche sul server

#### Scenario: Pagina chiusa prima del ritorno della rete
- **WHEN** il socio preme Esci senza connessione, chiude la pagina e più tardi qualcuno riapre il sito con la rete
- **THEN** la sessione si chiude e compare il modulo di accesso

### Requirement: Segni del marchio nel tema scuro
Nel tema scuro il segnavia delle schede e del cartello, gli scudi dei badge e le grafiche dei blocchi SHALL usare un
bordeaux (`--segnavia`) e SHALL NOT usare il rosa riservato ai testi.

#### Scenario: Scheda di un'uscita al buio
- **WHEN** un visitatore con il tema scuro apre l'elenco degli eventi
- **THEN** il segnavia sul bordo di ogni scheda è bordeaux e bianco

### Requirement: Pulsanti leggibili in ogni tema
Ogni pulsante principale SHALL avere una forma riconoscibile rispetto al fondo su cui sta, in tema chiaro e scuro: sulle
fasce bordeaux il pulsante SHALL essere bianco con testo bordeaux. Un pulsante spento SHALL essere grigio e SHALL NOT
essere un bordeaux sbiadito.

#### Scenario: Fascia "Cammina con noi" al buio
- **WHEN** un visitatore con il tema scuro arriva in fondo alla home
- **THEN** "Diventa socio" è un pulsante bianco con il testo bordeaux

#### Scenario: Pulsante spento
- **WHEN** nel direttivo un pulsante non si può ancora usare
- **THEN** è grigio con il testo grigio, in tema chiaro e scuro

### Requirement: Scelta attiva visibile nei selettori
Nei selettori a segmenti (Area soci e Direttivo, gruppi del direttivo, tipi di post) la scelta attiva SHALL essere
distinguibile dalle altre anche nel tema scuro, con fondo bordeaux pieno e testo bianco. Testi bianchi su fondo
colorato (numeri dei passi, contatori) SHALL avere un contrasto di almeno 4,5:1.

#### Scenario: Gruppi del direttivo al buio
- **WHEN** un membro del direttivo con il tema scuro apre il gruppo Soci
- **THEN** "Soci" ha il fondo bordeaux e il testo bianco, gli altri gruppi no

### Requirement: Un solo colore forte nella home
La card "Quiz della serata" nella home SHALL usare le superfici del sito con il titolo bordeaux; il verde bosco del quiz
SHALL restare dentro il quiz. Radio e caselle native SHALL usare il colore del sito.

#### Scenario: Quiz aperto
- **WHEN** il quiz della serata è aperto e un visitatore apre la home
- **THEN** la card del quiz è chiara (scura nel tema scuro) con il titolo bordeaux, senza verde

### Requirement: Etichette con un colore per significato

Le etichette del sito (`.tag`) SHALL usare cinque famiglie di colore secondo il significato, uguali in tutte le
pagine: dato (senza fondo), informazione (rosa tenue), attenzione (ocra), positivo (verde lichene) ed errore (rosso).
I fondi verde e rosso MUST venire dalle variabili del tema.

#### Scenario: Dati di un evento neutri

- **WHEN** un visitatore guarda la scheda di un evento con km, dislivello e prezzo
- **THEN** quelle etichette non hanno fondo colorato e "posti liberi" è verde

#### Scenario: Lista d'attesa come avviso

- **WHEN** un socio è in lista d'attesa o deve confermare il posto entro una scadenza
- **THEN** l'etichetta è ocra, mentre "sei iscritto" e "posto confermato" sono verdi

#### Scenario: Errore nel tema scuro

- **WHEN** un'uscita è annullata e il tema è scuro
- **THEN** l'etichetta "Annullata" ha il fondo rosso scuro del tema e il testo resta leggibile (almeno 4,5:1)

### Requirement: Campi riconoscibili e comodi

Campi, menu a tendina e aree di testo SHALL avere un bordo con contrasto di almeno 3:1 sul loro fondo in tutti e due
i temi e SHALL essere alti almeno 44 px. Caselle e radio SHALL misurare almeno 22 px.

#### Scenario: Modulo nel tema chiaro

- **WHEN** un visitatore apre il modulo di adesione
- **THEN** il bordo di ogni campo si distingue dal fondo bianco (almeno 3:1)

### Requirement: Pulsanti piccoli comodi al tocco

Il pulsante piccolo SHALL essere alto almeno 44 px sui dispositivi a tocco. Nelle righe di filtri SHALL avere la
stessa altezza dei menu a tendina accanto. Profilo e menu ☰ SHALL essere bersagli di almeno 44 px al tocco.

#### Scenario: Filtri dei soci

- **WHEN** un membro del direttivo apre l'elenco dei soci
- **THEN** "Reset filtri" ed "Esporta CSV" sono alti come i menu a tendina dei filtri

### Requirement: Righe che si aprono con un segno

Ogni riga che si apre (`details`) SHALL mostrare un segno che indica che si apre: il triangolo di sistema o la
freccina disegnata del sito, che gira quando la riga è aperta.

#### Scenario: Zaino del giorno dell'uscita

- **WHEN** un socio guarda "Il tuo zaino" nella bacheca
- **THEN** a destra c'è la freccina che indica che la riga si apre

### Requirement: Titoli e righe con misure fisse

Nell'area soci e direttivo i titoli delle schede SHALL avere tutti la stessa misura. Il testo lungo (paragrafi delle
schede, domande frequenti, privacy e statuto) SHALL stare in una colonna di lettura e non superare circa 80 caratteri
per riga.

#### Scenario: Schede del direttivo

- **WHEN** un membro del direttivo apre Pagine del sito
- **THEN** "Pagine del sito" e "Menu del sito" hanno la stessa misura dei titoli delle altre schede dell'area

#### Scenario: Domande frequenti da computer

- **WHEN** un visitatore apre le domande frequenti su uno schermo largo
- **THEN** le risposte stanno in una colonna e non occupano tutta la larghezza

### Requirement: Indice della privacy

L'informativa privacy SHALL avere in testa un indice delle sezioni; ogni voce SHALL portare alla sua sezione.

#### Scenario: Salto a una sezione

- **WHEN** un visitatore tocca "I tuoi diritti" nell'indice
- **THEN** la pagina scorre fino alla sezione "I tuoi diritti"

### Requirement: Numeri con il punto delle migliaia

Metri e chilometri mostrati nel sito SHALL avere il punto delle migliaia anche sotto 10.000.

#### Scenario: Dislivello di un evento

- **WHEN** un evento ha 1250 metri di dislivello
- **THEN** la scheda mostra "1.250 m D+"

### Requirement: Avvisi nella pagina

Gli esiti e gli errori che non appartengono a un modulo SHALL comparire come avviso dentro la pagina, con la grafica
del sito, e SHALL restare finché la persona non lo chiude. Il sito SHALL NOT usare `alert()` del browser.

#### Scenario: Errore di rete nel direttivo

- **WHEN** un'azione del direttivo non riesce
- **THEN** in basso nella pagina compare un avviso con il motivo e un pulsante "Chiudi l'avviso"

#### Scenario: Chiusura dell'avviso

- **WHEN** la persona preme "Chiudi l'avviso"
- **THEN** l'avviso sparisce

### Requirement: Conteggi scritti al singolare e al plurale

I conteggi mostrati nel sito SHALL usare il singolare quando il numero è 1 ("1 posto libero", "1 riga del foglio non
letta") e il plurale negli altri casi.

#### Scenario: Un solo posto

- **WHEN** a un evento resta un posto
- **THEN** la scheda mostra "1 posto libero"

### Requirement: Storia del tuo anno con frecce

Nella storia animata del tuo anno le zone che portano alla schermata precedente e successiva SHALL mostrare una freccia
visibile; sulla prima schermata la freccia indietro SHALL NOT comparire.

#### Scenario: Prima schermata

- **WHEN** un socio apre la storia del suo anno
- **THEN** a destra vede la freccia per andare avanti e a sinistra nessuna freccia

### Requirement: Animazioni che si fermano

Le animazioni che segnalano qualcosa "in diretta" SHALL fermarsi dopo pochi secondi e SHALL NOT partire con "riduci
movimento" attivo.

#### Scenario: Presenze in diretta

- **WHEN** la card delle presenze è in diretta da più di quindici secondi
- **THEN** il pallino è fermo

### Requirement: Pagina non trovata con strade per tornare

Un indirizzo che non porta a nessuna pagina SHALL mostrare il titolo "Pagina non trovata", una frase che spiega cosa
può essere successo e due collegamenti: ai prossimi eventi e alla home.

#### Scenario: Indirizzo sbagliato

- **WHEN** un visitatore apre un indirizzo che non esiste
- **THEN** vede "Pagina non trovata" con i pulsanti "Vedi i prossimi eventi" e "Torna alla home"

### Requirement: Fila di schede scorrevole anche col mouse

Una fila di schede che scorre di lato SHALL offrire, con un puntatore preciso, due pulsanti "Schede precedenti" e
"Schede successive" da almeno 44 px che la fanno scorrere di una scheda; al tocco i pulsanti SHALL NOT comparire.

#### Scenario: Uscite successive col mouse

- **WHEN** un visitatore al computer preme "Schede successive" sotto le prossime uscite
- **THEN** la fila scorre di una scheda

### Requirement: Avviso della pagina evento senza rimandi

L'avviso in cima alla pagina di un evento SHALL dire lo stato dell'iscrizione di chi guarda (iscritto, in lista
d'attesa con la posizione, data di apertura delle iscrizioni) e SHALL NOT rimandare a un pulsante in fondo alla pagina.

#### Scenario: Iscrizioni non ancora aperte

- **WHEN** un socio apre la pagina di un evento con le iscrizioni che aprono più avanti
- **THEN** l'avviso dice "Le iscrizioni aprono" seguito da giorno, data e ora

### Requirement: Riempimento automatico dei moduli
I campi che chiedono dati della persona che compila (nome, email, telefono, password nuova) SHALL dire al browser che
dato contengono, così il telefono propone quelli salvati. I campi con dati di un'altra persona o con codici MUST NOT
ricevere proposte.

#### Scenario: Ospite che si iscrive
- **WHEN** un ospite apre il modulo di iscrizione a un evento dal telefono
- **THEN** il telefono propone nome, email e numero salvati

#### Scenario: Contatto di emergenza
- **WHEN** un socio compila il contatto di emergenza nel profilo
- **THEN** il browser non propone il suo stesso nome e numero

### Requirement: Menu a tendina sopra a tutto
I menu a tendina del sito (account, "Altro" dell'editor, "Azioni" dell'elenco soci) SHALL aprirsi come popover dal loro
pulsante dove il browser lo permette: sopra a ogni altro elemento e sotto al pulsante, chiusi da un tocco fuori o da Esc,
con il focus che torna sul pulsante. SHALL essere elenchi di link e pulsanti senza `role="menu"`; senza `popover` SHALL
funzionare come prima.

#### Scenario: Esc chiude il menu dell'account
- **WHEN** un socio apre il menu dell'account e preme Esc
- **THEN** il menu si chiude e il focus torna sul pulsante dell'account

#### Scenario: Menu Azioni fuori dalla tabella
- **WHEN** il direttivo apre "Azioni" su una riga dell'elenco soci
- **THEN** il menu compare sotto al pulsante, sopra alla tabella, e si chiude toccando fuori

### Requirement: Scelta della sezione come navigazione
La scelta tra "Area soci" e "Direttivo" in cima all'area riservata SHALL essere una navigazione (`<nav>` chiamata
"Sezione") di due link, con `aria-current="page"` su quello della pagina aperta, e non un gruppo di schede.

#### Scenario: Link attivo
- **WHEN** un membro del direttivo apre il pannello del direttivo
- **THEN** nella navigazione "Sezione" il link "Direttivo" ha `aria-current="page"` e "Area soci" no

### Requirement: Interruttori con l'attributo switch
Le caselle sì/no disegnate come interruttore SHALL avere sia `role="switch"` sia l'attributo HTML `switch`, e SHALL
avere lo stesso aspetto in tutti i browser, senza polyfill.

#### Scenario: Interruttore nelle impostazioni
- **WHEN** il direttivo apre le impostazioni del sito
- **THEN** ogni interruttore è una casella con `role="switch"` e `switch`, disegnata come prima

### Requirement: Righe di titoli e paragrafi equilibrate
I titoli `h1`-`h3` SHALL usare `text-wrap: balance` e paragrafi, voci di elenco, citazioni e didascalie
`text-wrap: pretty`, dove il browser li conosce.

#### Scenario: Paragrafo con l'ultima parola sola
- **WHEN** un paragrafo finirebbe con una parola sola sull'ultima riga in un browser che conosce `text-wrap: pretty`
- **THEN** il browser porta giù anche la parola prima

### Requirement: Esiti ed errori annunciati
Gli esiti e gli errori mostrati nei moduli SHALL essere letti dai lettori di schermo quando compaiono, una volta sola:
gli errori subito, gli esiti alla prima pausa.

#### Scenario: Modulo rifiutato
- **WHEN** chi usa un lettore di schermo invia un modulo e il server risponde con un errore
- **THEN** il motivo viene letto senza doverlo cercare nella pagina

### Requirement: Errori sempre in italiano
Quando un'operazione non riesce il sito SHALL mostrare il messaggio del server o uno scritto dal sito, e MUST NOT mostrare il testo tecnico del browser.

#### Scenario: Richiesta interrotta
- **WHEN** il browser interrompe una richiesta con un suo errore, come "Failed to fetch"
- **THEN** la persona legge un messaggio in italiano
