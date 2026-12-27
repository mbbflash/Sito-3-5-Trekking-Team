# ricevute Specification

## Purpose

Le ricevute di donazione e di quota emesse dal direttivo, con il loro PDF.

## Requirements

### Requirement: Motivo dell'errore nelle ricevute
Quando il server rifiuta una ricevuta il pannello SHALL mostrare il suo motivo; "Serve la connessione" SHALL comparire solo se il server non risponde.

#### Scenario: Codice fiscale sbagliato
- **WHEN** il direttivo chiede l'anteprima con un codice fiscale sbagliato
- **THEN** sotto il campo legge che il codice fiscale non è valido

### Requirement: Nomi stranieri nei PDF
Una lettera con un segno che il carattere del PDF non ha SHALL essere scritta senza il segno, mai come punto interrogativo.

#### Scenario: Nome polacco
- **WHEN** si emette una ricevuta a nome "Łukasz"
- **THEN** nel PDF si legge "Lukasz"

### Requirement: Voce Ricevute con interruttore
Il sito SHALL avere l'interruttore `ricevute` in Funzioni del sito, spento finché il direttivo non lo cambia. Con
l'interruttore acceso il direttivo SHALL trovare la pagina Ricevute in `/area/direttivo/ricevute`. Con l'interruttore
spento le rotte `/api/admin/ricevute*` MUST rispondere 404 e la pagina MUST NOT comparire. Chi non è del direttivo
MUST NOT raggiungere le rotte né la pagina.

#### Scenario: Interruttore mai toccato
- **WHEN** il direttivo non ha mai cambiato l'interruttore "Ricevute"
- **THEN** l'interruttore vale spento e `/api/admin/ricevute` risponde 404

#### Scenario: Socio senza permessi
- **WHEN** un socio senza ruolo direttivo chiama `/api/admin/ricevute` con l'interruttore acceso
- **THEN** riceve 403 e nessun dato

### Requirement: Emissione manuale
Una ricevuta SHALL nascere solo da una persona del direttivo che preme "Emetti" dopo l'anteprima del PDF; il sito MUST
NOT emetterne da solo. L'anteprima MUST NOT consumare numeri né scrivere nel registro.

#### Scenario: Anteprima
- **WHEN** il direttivo guarda l'anteprima e poi chiude senza emettere
- **THEN** nessun numero viene usato e il registro non cambia

### Requirement: Numero progressivo per serie e anno
Il numero SHALL essere assegnato all'emissione: il successivo della serie per l'anno della data di emissione (fuso di
Roma), a partire da 1. La serie `D` è delle erogazioni liberali, la serie `A` delle quote; il numero si scrive
`NN/AA-D` o `NN/AA-A` con almeno due cifre. Due ricevute MUST NOT avere lo stesso numero nella stessa serie e anno,
anche se emesse nello stesso istante.

#### Scenario: Prima donazione dell'anno
- **WHEN** il 22 gennaio 2027 si emette la prima ricevuta di donazione del 2027
- **THEN** la ricevuta ha numero `01/27-D`

#### Scenario: Serie separate
- **WHEN** nel 2027 ci sono già le ricevute 01/27-D e 01/27-A e si emette una quota
- **THEN** la nuova ricevuta ha numero `02/27-A`

### Requirement: Persona della ricevuta
Il modulo SHALL permettere di scegliere un socio cercandolo per nome, oppure di scrivere a mano nome e cognome di chi
non è socio. Scelto un socio, il sito SHALL proporre nome, cognome e numero di tessera dal database e codice fiscale e
indirizzo letti in quel momento dalla riga del Libro Soci con quel numero di tessera. Tutti i campi restano
correggibili; se il Libro Soci non è collegato o la riga non si trova, restano vuoti con un avviso.

#### Scenario: Socio dal Libro Soci
- **WHEN** il direttivo sceglie un socio con tessera 123 presente nel Libro Soci
- **THEN** il modulo propone nome, cognome, tessera 123, codice fiscale e indirizzo della sua riga

#### Scenario: Donatore che non è socio
- **WHEN** il direttivo scrive a mano nome, cognome e codice fiscale di chi non è socio
- **THEN** può emettere la ricevuta di donazione senza scegliere un socio

### Requirement: Codice fiscale controllato
Il codice fiscale, quando scritto, MUST superare il controllo di formato e del carattere di controllo. Per una
donazione con mezzo tracciabile (bonifico, carta, assegno) il codice fiscale MUST essere presente.

#### Scenario: Codice fiscale mancante
- **WHEN** si prova a emettere una ricevuta di donazione con bonifico senza codice fiscale
- **THEN** il sito rifiuta e indica il campo da completare

#### Scenario: Codice fiscale sbagliato
- **WHEN** il codice fiscale ha il carattere di controllo errato
- **THEN** il sito rifiuta l'emissione con "Il codice fiscale non è valido"

### Requirement: Dati dell'ente sulle ricevute
Ogni ricevuta SHALL riportare numero e data di emissione e i dati dell'ente: "Tre Quinti Trekking APS", associazione
di promozione sociale ed ente del Terzo settore, sede, codice fiscale 92073950468, iscrizione al RUNTS sezione APS
repertorio n. 131120, e in fondo l'esenzione dal bollo ai sensi dell'art. 82, comma 5, D.Lgs. 117/2017. Ogni ricevuta
MUST NOT richiamare l'art. 148 del TUIR.

#### Scenario: Intestazione
- **WHEN** si scarica una ricevuta di qualsiasi tipo
- **THEN** riporta il codice fiscale 92073950468, il repertorio RUNTS 131120 e l'esenzione dal bollo, e non cita l'art. 148 del TUIR

### Requirement: Dichiarazione di erogazione liberale
La ricevuta di donazione SHALL avere il titolo "Ricevuta per erogazione liberale", nome, cognome, codice fiscale e
indirizzo (se scritto) di chi dona, importo in cifre e in lettere, data del versamento, mezzo di pagamento, la
dichiarazione del legale rappresentante di aver ricevuto la somma "a titolo di erogazione liberale, senza alcuna
controprestazione", la destinazione alle attività statutarie (art. 8 D.Lgs. 117/2017) e la firma del presidente e
legale rappresentante.

#### Scenario: Donazione con bonifico
- **WHEN** si emette una ricevuta di 50 € ricevuti con bonifico il 15/01/2027
- **THEN** il PDF riporta "€ 50,00", "cinquanta/00 euro", "15/01/2027", "Bonifico bancario" e "senza alcuna controprestazione"

### Requirement: Agevolazioni dell'art. 83
Con mezzo tracciabile la ricevuta di donazione SHALL spiegare le agevolazioni dell'art. 83 D.Lgs. 117/2017: per le
persone fisiche, in alternativa, detrazione del 30% fino a 30.000 € l'anno o deduzione nel limite del 10% del reddito
complessivo; per enti e società deduzione nel limite del 10%; riporto dell'eccedenza fino al quarto periodo
d'imposta; invito a conservare la prova del pagamento. MUST NOT indicare percentuali diverse dal 30%.

#### Scenario: Riquadro delle agevolazioni
- **WHEN** si emette una ricevuta di donazione con bonifico
- **THEN** il PDF ha il riquadro dell'art. 83 con 30%, 30.000 € e 10% e non cita il 35%

### Requirement: Donazione in contanti
Con mezzo "contanti" la ricevuta di donazione SHALL dire che l'erogazione ricevuta in contanti non dà diritto alle
detrazioni e deduzioni dell'art. 83 D.Lgs. 117/2017 e MUST NOT spiegare le agevolazioni. Il codice fiscale per i
contanti è facoltativo.

#### Scenario: Donazione in contanti
- **WHEN** si emette una ricevuta di donazione di 20 € in contanti
- **THEN** il PDF dice che non dà diritto alle agevolazioni e non contiene "30%"

### Requirement: Contenuto della ricevuta di quota
La ricevuta di quota SHALL avere il titolo "Ricevuta quota associativa", nome, cognome, codice fiscale se presente e
numero di tessera del socio, importo in cifre e in lettere, anno sociale, tipo di tessera, data e mezzo del pagamento,
la data della delibera delle quote se impostata e la firma del presidente.

#### Scenario: Quota di un partecipante
- **WHEN** si emette la ricevuta della quota 2026/27 di un socio partecipante
- **THEN** il PDF riporta "€ 15,00", "quindici/00 euro", "2026/27" e "socio partecipante"

### Requirement: Quota non detraibile
La ricevuta di quota SHALL dire che la quota non è un'erogazione liberale e non dà diritto a detrazioni o deduzioni,
e che le quote non concorrono a formare il reddito dell'associazione (art. 79, comma 6, D.Lgs. 117/2017).

#### Scenario: Avviso sulla quota
- **WHEN** si scarica una ricevuta di quota
- **THEN** il PDF dice "non dà diritto a detrazioni o deduzioni" e cita l'art. 79, comma 6

### Requirement: Importo proposto e quota per più soci
L'importo della quota SHALL essere proposto in base al tipo di tessera (15 € partecipante, 10 € sostenitore) e
restare modificabile. Una quota pagata per più soci SHALL elencare nome e numero di tessera di ognuno sotto lo stesso
importo.

#### Scenario: Quota di una famiglia
- **WHEN** un solo bonifico di 30 € paga la quota di due soci e il direttivo li indica entrambi
- **THEN** la ricevuta elenca i due soci con il loro numero di tessera e l'importo di 30 €

### Requirement: Aspetto del PDF
Il PDF SHALL essere un foglio A4 con in alto una fascia fotografica con il logo bianco e sotto, su fondo bianco, il
titolo in bordeaux con numero e data in testo scuro; caratteri Barlow e Barlow Semi Condensed incorporati nel file. Il
titolo, il numero e tutti i dati MUST stare su fondo chiaro, così che una stampa in bianco e nero resti leggibile. Il
testo del PDF SHALL essere selezionabile.

#### Scenario: Stampa in bianco e nero
- **WHEN** la ricevuta si stampa in scala di grigi
- **THEN** titolo, numero, dati e testi restano leggibili perché nessuno di loro sta sopra la foto

### Requirement: Firma del presidente privata
Dalla pagina Ricevute il direttivo SHALL poter impostare nome del presidente e legale rappresentante e immagine della
sua firma (PNG o JPG fino a 1 MB). L'immagine SHALL stare in uno spazio privato, leggibile solo dalle rotte del
direttivo, e MUST NOT stare nella repository né nell'anteprima con dati finti. Senza firma impostata il PDF SHALL
lasciare lo spazio per la firma a mano.

#### Scenario: Firma non impostata
- **WHEN** non c'è nessuna firma impostata e si emette una ricevuta
- **THEN** il PDF ha la riga della firma vuota con il nome del presidente sotto

### Requirement: Firma ricordata da ogni ricevuta
Ogni ricevuta SHALL ricordare nome e firma del presidente in uso alla sua emissione, così che cambiando presidente o
firma le ricevute già emesse restino uguali.

#### Scenario: Cambio di presidente
- **WHEN** il direttivo imposta un nuovo presidente e una nuova firma e poi riscarica una ricevuta dell'anno prima
- **THEN** quella ricevuta mostra ancora nome e firma del presidente di allora

### Requirement: Registro delle ricevute
La pagina Ricevute SHALL elencare le ricevute di un anno scelto, dalla più recente, con numero, tipo, nome, importo,
data di emissione, chi l'ha emessa e stato. Da ogni riga SHALL potersi riscaricare il PDF, identico a quello emesso,
data di emissione compresa.

#### Scenario: Nuovo download
- **WHEN** il direttivo riscarica dopo un mese la ricevuta 01/27-D
- **THEN** il PDF ha la stessa data di emissione, gli stessi dati e la stessa firma del primo

### Requirement: Annullamento
Una ricevuta emessa MUST NOT essere cancellata né modificata dal direttivo. Il direttivo SHALL poterla annullare con
un motivo (fino a 200 caratteri) dopo una conferma; il numero resta usato, l'elenco la mostra come annullata e il PDF
riscaricato porta la scritta "ANNULLATA". Per correggere un errore si annulla e se ne emette una nuova.

#### Scenario: Ricevuta sbagliata
- **WHEN** il direttivo annulla la 03/27-D con motivo "importo sbagliato" ed emette la ricevuta giusta
- **THEN** la 03/27-D resta nell'elenco come annullata e la nuova ha numero 04/27-D

### Requirement: Ricevute nel registro del direttivo
Ogni emissione e ogni annullamento SHALL finire nel Registro del direttivo con chi l'ha fatto, numero e tipo della
ricevuta. Il registro MUST NOT riportare codice fiscale, indirizzo o importo.

#### Scenario: Emissione registrata
- **WHEN** si emette la 01/27-A
- **THEN** il Registro ha la voce "Ricevuta 01/27-A emessa" con il nome di chi l'ha emessa e nessun codice fiscale

### Requirement: Conservazione delle ricevute
Il sito SHALL conservare i dati di una ricevuta per 10 anni dalla data di emissione e poi cancellarli con la pulizia
giornaliera; un'immagine di firma non più usata da nessuna ricevuta né impostata come attuale SHALL essere cancellata
anch'essa. Il PDF MUST NOT essere salvato: si rigenera dai dati.

#### Scenario: Ricevuta di 10 anni fa
- **WHEN** una ricevuta è stata emessa più di 10 anni fa
- **THEN** alla pulizia giornaliera la ricevuta sparisce dal database

### Requirement: Prepara ricevuta da un rinnovo
Nell'elenco dei rinnovi un rinnovo registrato SHALL avere il pulsante "Prepara ricevuta", visibile con l'interruttore
acceso, che apre il modulo della quota con socio, tipo di tessera e importo già scelti. L'emissione resta manuale.

#### Scenario: Rinnovo registrato
- **WHEN** il direttivo preme "Prepara ricevuta" su un rinnovo registrato di un sostenitore
- **THEN** si apre il modulo della quota con quel socio, tessera sostenitore e 10 €, senza emettere nulla

### Requirement: Ricevute e connettore per assistenti AI
Il connettore per assistenti AI SHALL poter leggere l'elenco delle ricevute di un anno con numero, tipo, nome,
importo, data e stato, senza codice fiscale né indirizzo. Emissione, annullamento, PDF, lettura dal Libro Soci e firma
MUST NOT passare dal connettore.

#### Scenario: Elenco dal connettore
- **WHEN** un assistente collegato chiede le ricevute del 2027
- **THEN** riceve numeri, nomi e importi e nessun codice fiscale
