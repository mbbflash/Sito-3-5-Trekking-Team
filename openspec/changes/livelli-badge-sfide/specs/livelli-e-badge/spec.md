## Purpose

Gioco tra soci che premia la partecipazione alle uscite: livelli, badge, sfide dell'anno, passaporto dei mesi e un
obiettivo comune del gruppo, senza classifiche né confronti tra soci.

## ADDED Requirements

### Requirement: Punti e livelli
Il sito SHALL calcolare per ogni socio i punti dalle sue uscite fatte (stessa regola delle uscite fatte del direttivo):
10 punti per ogni escursione, 5 per ogni evento di altro tipo, 3 in più quando il socio ha messo a disposizione
l'auto con almeno un posto, 5 in più per la prima uscita fatta in ciascuna stagione di ogni anno solare, più i punti
assegnati dal direttivo. Il livello SHALL dipendere solo dai punti con queste soglie: Fondovalle 0, Mulattiera 20,
Bosco 60, Alpeggio 140, Rifugio 280, Forcella 450, Cresta 700, Vetta 1000; oltre la Vetta una stella ogni 250 punti.
La difficoltà o la velocità non SHALL dare punti. Il livello non SHALL mai scendere, perché i punti non si perdono.

#### Scenario: Socio con 23 escursioni
- **WHEN** un socio ha 23 escursioni fatte, 2 eventi, 4 volte l'auto con posti e uscite in tre stagioni di un anno
- **THEN** ha 230 + 10 + 12 + 15 = 267 punti, livello Alpeggio, e vede quante escursioni mancano al Rifugio

#### Scenario: Assente
- **WHEN** il direttivo ha segnato un socio come assente a un'uscita
- **THEN** quell'uscita non conta per punti, badge e sfide

#### Scenario: Oltre la Vetta
- **WHEN** un socio ha 1.520 punti
- **THEN** è al livello Vetta con due stelle

### Requirement: Badge
Il sito SHALL mostrare al socio una collezione di badge calcolati dalle sue uscite fatte, divisi in famiglie, con fino
a tre gradi. Per ogni badge non ancora preso SHALL mostrare cosa serve e quanto manca. I tre badge a sorpresa
(uscita il 1° gennaio, uscite in tre settimane di fila, ritrovo prima delle 7) SHALL comparire solo una volta presi.
Per ogni badge preso SHALL mostrare la data dell'uscita con cui è stato preso. Gli otto traguardi esistenti SHALL
restare raggiunti per chi li aveva, come badge della famiglia corrispondente.

#### Scenario: Badge a gradi
- **WHEN** un socio ha 27 uscite fatte
- **THEN** il badge Habitué è al secondo grado (25) e indica "ancora 23" per il terzo (50)

#### Scenario: Badge a sorpresa non preso
- **WHEN** un socio non è mai uscito il 1° gennaio
- **THEN** il badge Capodanno non compare in nessuna forma

### Requirement: Sfide dell'anno e passaporto
Il sito SHALL mostrare le sfide dell'anno solare in corso, calcolate solo sulle uscite fatte in quell'anno, ognuna con
l'anno scritto sul badge e una barra di avanzamento: 6, 12 e 20 uscite; quattro stagioni; 5.000 m di salita; uscite in
10 mesi diversi; passaporto pieno (uscite in tutti i 12 mesi). Il passaporto SHALL avere un timbro per ogni mese
dell'anno in cui il socio ha almeno un'uscita fatta, con il titolo e la data dell'uscita. Le sfide completate negli
anni passati SHALL restare nella collezione con il loro anno.

#### Scenario: Nuovo anno
- **WHEN** arriva il 1° gennaio
- **THEN** sfide e passaporto ripartono da zero, e le sfide completate l'anno prima restano visibili con quell'anno

### Requirement: Obiettivo di gruppo
`GET /api/gruppo` SHALL restituire per l'anno in corso solo totali: metri di salita e presenze di tutte le uscite fatte,
l'obiettivo in metri scelto dal direttivo e, per ogni mese dell'anno, presenze fatte e obiettivo del mese se
impostato. Non SHALL contenere nomi né dati di singoli soci. Il socio SHALL vedere la barra del gruppo e il proprio
contributo, calcolato nel suo browser. Quando un mese con obiettivo è finito e le presenze l'hanno raggiunto, ogni socio
con un'uscita fatta in quel mese SHALL avere il badge del mese.

#### Scenario: Sfida del mese riuscita
- **WHEN** l'obiettivo di gennaio è 60 presenze, il gruppo ne fa 64 e un socio è uscito a gennaio
- **THEN** dal 1° febbraio quel socio ha il badge "Gennaio insieme" con l'anno

#### Scenario: Nessuna classifica
- **WHEN** un socio guarda livelli, badge o obiettivo di gruppo
- **THEN** non vede in nessun punto numeri, livelli o badge di un altro socio

### Requirement: Badge speciali e punti nell'area del socio
`GET /api/mie/riconoscimenti` SHALL restituire al socio collegato tutti i badge speciali e i punti che il direttivo gli
ha assegnato, con nome, descrizione e icona del badge, punti, motivo, data e nome di chi l'ha assegnato. Il socio SHALL
vederli in "I miei eventi" insieme agli altri badge, e i punti SHALL contare per il livello. Un'assegnazione tolta dal
direttivo SHALL sparire dall'area del socio.

#### Scenario: Punti per aver aiutato
- **WHEN** il direttivo dà 20 punti a un socio con motivo "Ha accompagnato il gruppo come apripista"
- **THEN** il socio vede la voce con motivo e data e i suoi punti crescono di 20

### Requirement: Badge nuovo
Quando il socio apre "I miei eventi" o la Bacheca e ha un badge preso dopo la sua ultima visita, il sito SHALL aprire
una finestra con il badge, il motivo e i pulsanti Condividi e Chiudi; con più badge nuovi SHALL mostrarli uno dopo
l'altro. Condividi SHALL preparare un'immagine del badge nel browser. Alla prima visita dopo l'attivazione della
funzione il sito NON SHALL aprire la finestra per i badge già presi in passato.

#### Scenario: Prima visita
- **WHEN** un socio con 9 badge apre "I miei eventi" per la prima volta dopo il rilascio
- **THEN** vede la collezione senza finestre

#### Scenario: Badge preso dopo un'uscita
- **WHEN** il socio torna dopo un'uscita che gli fa prendere Quattro stagioni
- **THEN** si apre la finestra di Quattro stagioni una volta sola

### Requirement: Dove compare il gioco
"I miei eventi" SHALL mostrare livello, badge, passaporto e sfide al posto della card Traguardi. La Bacheca SHALL mostrare
una riga con il prossimo obiettivo più vicino e la barra del gruppo. La pagina di un evento futuro a cui il socio è
iscritto SHALL mostrare una nota quando quell'uscita, se fatta, gli farebbe prendere un badge di presenze. "Il tuo anno
con 3/5" SHALL mostrare le sfide completate e i timbri di quell'anno.

#### Scenario: Nota nella pagina dell'evento
- **WHEN** un socio con 24 uscite fatte è iscritto a un'uscita futura
- **THEN** la pagina dell'uscita dice "Con questa arrivi a 25 uscite"

### Requirement: Interruttore del gioco
La funzione "Livelli, badge e sfide" SHALL essere nella card "Funzioni del sito", accesa di partenza. Spenta, SHALL
nascondere livelli, badge, sfide, passaporto, finestre e note, e "I miei eventi" SHALL tornare a mostrare i traguardi
di prima; le assegnazioni del direttivo SHALL restare salvate.

#### Scenario: Gioco spento
- **WHEN** il direttivo spegne "Livelli, badge e sfide"
- **THEN** nessun socio vede livelli o badge e in "I miei eventi" tornano i Traguardi
