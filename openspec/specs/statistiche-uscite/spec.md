# statistiche-uscite Specification

## Purpose

Mostrare al direttivo le presenze alle escursioni lette dal foglio Tre Quinti Wrapped, con totali, grafico e classifica, e aggiungere al foglio le uscite fatte sul sito che ancora mancano.

## Requirements

### Requirement: Uscite rimandate o annullate escluse dalle statistiche
Il sistema SHALL escludere dalle statistiche, dalla scrittura nel foglio e dal controllo del foglio le uscite del sito
con stato Rimandata o Annullata e le righe del foglio con "rimandata" o "annullata" nel nome dell'escursione.

#### Scenario: Riga annullata nel foglio statistiche
- **WHEN** una riga del foglio ha "Pania [ANNULLATA]" come nome escursione
- **THEN** la riga non compare tra le differenze del controllo del foglio

#### Scenario: Uscita annullata sul sito
- **WHEN** un'escursione del sito è annullata e aveva iscritti
- **THEN** non conta in nessun totale e il sito non scrive righe nel foglio

### Requirement: Riepilogo e grafici
La scheda Statistiche SHALL permettere di scegliere un anno o tutti gli anni e di cercare per escursionista o uscita, e SHALL mostrare uscite, presenze, escursionisti, media per uscita, km, dislivello e ore totali, un grafico delle presenze per uscita, la classifica degli escursionisti ordinabile e l'elenco delle uscite.

#### Scenario: Cambio anno
- **WHEN** il direttivo sceglie il 2025
- **THEN** totali, grafico, classifica ed elenco mostrano solo le presenze del 2025

### Requirement: Curriculum del socio con presenze vere
La scheda del socio SHALL mostrare le escursioni fatte dal socio secondo il database (iscrizione valida, non assente,
uscita passata non rimandata né annullata) con ore, km e dislivello totali presi dagli eventi.

#### Scenario: Socio con presenze
- **WHEN** il direttivo apre la scheda di un socio con 8 escursioni fatte, 4 delle quali importate dallo storico
- **THEN** il curriculum mostra 8 escursioni con la somma di ore, km e dislivello

### Requirement: Gradimento delle uscite
Nella scheda Statistiche il direttivo SHALL vedere, per ogni uscita degli ultimi 12 mesi con almeno un voto, la media
dei voti con un decimale, il numero di voti e le note non vuote. Il riquadro SHALL NOT mostrare chi ha votato né la
data dei singoli voti, e SHALL NOT fare classifiche tra soci o accompagnatori.

#### Scenario: Media e note senza nomi
- **WHEN** tre soci votano 5, 4 e 4 un'uscita e uno scrive una nota
- **THEN** il direttivo vede media 4,3, tre voti e la nota, e la risposta del server non contiene nomi né identificativi dei soci

### Requirement: Statistiche dal database
La scheda Statistiche SHALL calcolare uscite, presenze, escursionisti, medie, km, dislivello, ore, grafico, classifica
ed elenco dalle presenze dei soci salvate sul sito alle escursioni passate, comprese quelle importate dallo storico.
Gli ospiti non soci MUST NOT contare. La scheda SHALL funzionare anche senza il foglio Wrapped configurato.

#### Scenario: Presenza segnata sul sito
- **WHEN** il direttivo preme "Presenze a posto" su un'escursione con 12 soci presenti e 2 ospiti
- **THEN** le statistiche contano subito 12 presenze per quell'uscita, senza aspettare il foglio

#### Scenario: Foglio non configurato
- **WHEN** `FOGLIO_STATISTICHE_ID` non è impostato
- **THEN** totali, grafico e classifica si vedono lo stesso e il controllo del foglio dice cosa manca

### Requirement: Funzione Foglio Wrapped collegato al sito
La scrittura automatica e il controllo del foglio SHALL dipendere dall'interruttore "Foglio Wrapped collegato al sito"
in Funzioni del sito, spento finché il direttivo non lo accende, e dalla configurazione di `FOGLIO_STATISTICHE_ID`.

#### Scenario: Interruttore spento
- **WHEN** l'interruttore è spento e il direttivo preme "Presenze a posto"
- **THEN** le presenze si salvano sul sito e il foglio non cambia

### Requirement: Scrittura automatica nel foglio Wrapped
Con la funzione accesa, quando il direttivo preme "Presenze a posto" su un'escursione passata non rimandata né annullata
il sistema SHALL aggiungere in fondo alla scheda `DatiEscursioniAAAA` dell'anno una riga per ogni socio presente, nel
formato delle righe a mano (Socio, nome maiuscolo con formula, Data, Nome escursione, Ore, Km, Dislivello), con titolo,
ore, km e dislivello dell'evento e la grafia del nome già usata nel foglio. Gli ospiti non soci MUST NOT essere scritti.

#### Scenario: Presenze a posto
- **WHEN** il direttivo preme "Presenze a posto" su un'escursione con 14 soci presenti, 1 assente e 1 ospite
- **THEN** il foglio ha 14 righe nuove con la data dell'uscita e il pannello dice "14 righe scritte nel foglio Wrapped"

#### Scenario: Persona già nel foglio
- **WHEN** un socio "mario rossi" compare già nel foglio come "Mario Rossi" con un'altra data
- **THEN** la riga nuova usa "Mario Rossi"

#### Scenario: Ore mancanti
- **WHEN** l'escursione non ha le ore di cammino e il direttivo preme "Presenze a posto"
- **THEN** il pannello chiede le ore, le salva nell'evento e poi scrive le righe

### Requirement: Foglio scritto senza doppioni né cancellazioni
Un socio che nel foglio ha già una riga con la data dell'uscita MUST NOT essere scritto di nuovo. Il sistema MUST NOT
cancellare né modificare righe già presenti nel foglio, né toccare la scheda Totali. Il registro del direttivo SHALL
riportare uscita e numero di righe scritte, senza nomi.

#### Scenario: Presenze a posto ripremuto
- **WHEN** il direttivo aggiunge un presente dimenticato e ripreme "Presenze a posto"
- **THEN** il foglio riceve solo la riga di quella persona

### Requirement: Scheda dell'anno e nuovi tentativi
Se la scheda dell'anno dell'uscita manca, il sistema SHALL crearla con la stessa intestazione delle altre. Se la
scrittura non riesce, le presenze SHALL restare salvate sul sito, il pannello SHALL dirlo e il giro orario SHALL
riprovare finché riesce.

#### Scenario: Prima uscita dell'anno
- **WHEN** l'uscita è del 2027 e il foglio non ha la scheda DatiEscursioni2027
- **THEN** il sito crea la scheda con l'intestazione Socio, Data, NomeEscursione, Ore, Km, Dislivello e ci scrive le righe

#### Scenario: Google non risponde
- **WHEN** il foglio non è raggiungibile al momento di "Presenze a posto"
- **THEN** il pannello dice che il foglio si aggiornerà da solo e il giro orario scrive le righe appena Google risponde

### Requirement: Controllo del foglio Wrapped
Con la funzione accesa il sistema SHALL confrontare, una volta al giorno e all'apertura di Statistiche (al massimo ogni
15 minuti), le schede `DatiEscursioniAAAA` con le presenze dei soci sul sito alle escursioni passate degli stessi anni,
per data e nome. Se trova differenze il pannello SHALL mostrare l'avviso "Foglio Wrapped modificato a mano" con il
numero di differenze e l'elenco per uscita.

#### Scenario: Riga aggiunta a mano
- **WHEN** qualcuno scrive nel foglio una riga per un socio a un'uscita del 16 marzo a cui sul sito non risulta
- **THEN** il giorno dopo il pannello mostra l'avviso con quella differenza

#### Scenario: Righe scritte dal sito
- **WHEN** il foglio contiene solo le righe scritte dal sito
- **THEN** non c'è nessun avviso

### Requirement: Tipi di differenza
Le differenze SHALL essere di tre tipi: presenza nel foglio che sul sito manca; presenza del sito che nel foglio manca;
ore, km o dislivello del foglio diversi da quelli dell'evento o mancanti nell'evento. Il confronto dei nomi SHALL
ignorare maiuscole, accenti e ordine delle parole.

#### Scenario: Ore solo nel foglio
- **WHEN** il foglio ha 5 ore per un'uscita che sul sito non ha le ore di cammino
- **THEN** tra le differenze compare "ore mancanti sul sito" per quell'uscita

### Requirement: Differenze applicate con conferma
Per ogni differenza il direttivo SHALL poter scegliere un'azione, con una conferma: per una presenza solo nel foglio
"Porta sul sito", abbinando evento e socio come nell'importazione dello storico; per una presenza solo sul sito "Scrivi
nel foglio" oppure "Segna assente sul sito"; per ore, km o dislivello diversi "Aggiorna l'evento" con i valori del
foglio. Il sistema MUST NOT cambiare sito o foglio senza una di queste scelte.

#### Scenario: Correzione dei km
- **WHEN** il foglio dice 12 km per un'uscita che sul sito ne ha 10 e il direttivo sceglie "Aggiorna l'evento"
- **THEN** l'evento ha 12 km e la differenza sparisce

#### Scenario: Nome dubbio
- **WHEN** una presenza solo nel foglio ha un nome con due soci possibili
- **THEN** "Porta sul sito" chiede quale socio scegliere prima di salvare

### Requirement: Differenze ignorate
Ogni differenza SHALL avere "Ignora sempre", che la toglie dall'avviso anche nei controlli successivi. Il registro del
direttivo SHALL riportare quante differenze sono state applicate o ignorate, senza nomi.

#### Scenario: Ospite scritto a mano
- **WHEN** il foglio ha un nome che non corrisponde a nessun socio e il direttivo sceglie "Ignora sempre"
- **THEN** quella riga non compare più tra le differenze

### Requirement: Differenze salvate insieme
Le scelte sulle differenze del foglio Wrapped che cambiano il sito SHALL valere tutte o nessuna, anche quando sono centinaia.

#### Scenario: Salvataggio che non riesce
- **WHEN** il database rifiuta una delle scelte
- **THEN** il direttivo vede un errore, sul sito non cambia niente e può ripetere le stesse scelte

### Requirement: Scelte da rifare conservate
Quando alcune scelte sulle differenze del foglio Wrapped non si possono applicare, il pannello SHALL tenerle selezionate, così "Applica" si può premere di nuovo.

#### Scenario: Una applicata e una saltata
- **WHEN** di due scelte una si applica e l'altra no
- **THEN** resta in elenco solo la seconda, con la sua scelta
