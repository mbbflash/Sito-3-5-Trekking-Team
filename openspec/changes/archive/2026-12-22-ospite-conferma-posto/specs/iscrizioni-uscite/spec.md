## ADDED Requirements

### Requirement: Conferma del posto dell'ospite
Con le email di conferma accese e configurate, l'iscrizione di un ospite SHALL tenere il posto ma restare da confermare. Il sito SHALL mandare all'indirizzo indicato un'email con i dati dell'uscita, la scadenza e i pulsanti "Conferma il posto" e "Cancella iscrizione", senza nome, note o altri testi scritti nel modulo. Il link SHALL aprire `/conferma-posto`, dove serve il pulsante; aprire il link SHALL NOT confermare.

#### Scenario: Ospite che conferma
- **WHEN** l'ospite apre il link e preme "Conferma il posto"
- **THEN** il posto è suo e riceve l'email con le scelte fatte e il file per il calendario

#### Scenario: Email spente
- **WHEN** le email di conferma sono spente o non configurate
- **THEN** l'ospite è iscritto subito e il modulo dice "Iscrizione ricevuta"

### Requirement: Riepilogo dopo la conferma
Quando l'ospite conferma, il sito SHALL mandargli il riepilogo con le scelte fatte. Le note SHALL restare solo al direttivo.

#### Scenario: Ospite con una nota
- **WHEN** un ospite che ha scritto una nota conferma il posto
- **THEN** il riepilogo ha data, ritrovo e scelta del ritrovo, e la nota si vede solo nell'elenco del direttivo

### Requirement: Posto non confermato in tempo
L'ospite SHALL avere 48 ore da quando l'email è partita. Passato il tempo, il giro orario SHALL togliere l'iscrizione e passare il posto al primo in lista d'attesa. SHALL NOT togliere niente a meno di due giorni dall'uscita, né quando le email non possono partire. Un ospite in lista d'attesa SHALL subentrare solo dopo aver confermato.

#### Scenario: Tempo scaduto
- **WHEN** sono passate 48 ore senza conferma e l'uscita è tra due settimane
- **THEN** il posto passa al primo in lista d'attesa

#### Scenario: Uscita vicina
- **WHEN** il tempo scade il giorno prima dell'uscita
- **THEN** l'iscrizione resta e decide il direttivo

### Requirement: Avvisi solo a indirizzi confermati
Promemoria, avvisi di annullamento, rinvio, cambio e subentro e le comunicazioni del direttivo SHALL NOT partire verso un ospite che non ha confermato.

#### Scenario: Promemoria
- **WHEN** alle 17 del giorno prima un ospite non ha ancora confermato
- **THEN** non riceve il promemoria

### Requirement: Stessa risposta per chi è già iscritto
Con le email accese il modulo dell'ospite SHALL rispondere "Controlla l'email" sia a chi è nuovo sia a chi è già iscritto. Chi è già iscritto SHALL ricevere un'altra copia dell'email, al massimo due in 24 ore; la copia SHALL NOT allungare le 48 ore.

#### Scenario: Seconda iscrizione
- **WHEN** arriva un'iscrizione con un indirizzo già iscritto a quell'uscita
- **THEN** la risposta è la stessa di una nuova e l'uscita ha una sola iscrizione

## MODIFIED Requirements

### Requirement: Iscrizione ospite
Per le uscite con `aperto_non_soci = 1` chiunque SHALL potersi iscrivere con nome, email, telefono, note e consenso privacy (`POST /api/eventi/:id/ospite`). La stessa email SHALL NOT potersi iscrivere due volte alla stessa uscita. Il nome SHALL contenere solo lettere, spazi, punti, apostrofi e trattini. Valgono scadenza, posti e campo trappola anti-spam. Il consenso SHALL rimandare con un link a `/privacy` e i dati dell'ospite SHALL essere cancellati 12 mesi dopo l'uscita.

#### Scenario: Uscita riservata
- **WHEN** un ospite prova a iscriversi a un'uscita solo soci
- **THEN** la risposta è 403 "Questa uscita è riservata ai soci."

#### Scenario: Scadenza dei dati dell'ospite
- **WHEN** sono passati più di 12 mesi dall'uscita
- **THEN** l'iscrizione dell'ospite non esiste più

### Requirement: Email di conferma dell'iscrizione
Quando un socio o un ospite si iscrive a un'uscita il sito SHALL mandargli un'email con titolo, data, ora, ritrovo e
le scelte fatte. Se è iscritto l'email SHALL avere in allegato un file `.ics` dell'uscita; se è in lista d'attesa
SHALL indicare la posizione in coda e nessun allegato. Se la persona disdice prima che l'email parta, l'email
SHALL NOT partire. All'ospite che deve ancora confermare il posto SHALL andare prima l'email descritta in "Conferma del posto dell'ospite".

#### Scenario: Socio iscritto
- **WHEN** un socio si iscrive a un'uscita con posti liberi
- **THEN** riceve un'email "Sei iscritto" con data, ritrovo, il file `.ics` e il link alle sue uscite

#### Scenario: Ospite in lista d'attesa
- **WHEN** un ospite conferma l'iscrizione a un'uscita piena con lista d'attesa aperta a tutti
- **THEN** riceve un'email con la sua posizione in coda e il link per togliere l'iscrizione

### Requirement: Ospite non iscritto due volte
L'iscrizione dell'ospite MUST controllare nella stessa istruzione SQL che la sua email (senza distinguere maiuscole e minuscole) non sia già iscritta all'uscita. SHALL valere come la stessa email anche la stessa casella scritta con una parte dopo il "+" o, su Gmail, con i punti in posti diversi. Un'iscrizione segnata come disdetta SHALL NOT impedirne una nuova.

#### Scenario: Doppio invio
- **WHEN** lo stesso modulo ospite viene inviato due volte nello stesso momento
- **THEN** l'uscita ha una sola iscrizione con quell'email
