## MODIFIED Requirements

### Requirement: Comunicazioni ai partecipanti
L'elenco iscritti SHALL offrire: copia delle email in CCN senza duplicati, apertura del programma di posta con gli indirizzi in CCN, oggetto e testo, invio dal sito, condivisione del testo su Telegram e i modelli di testo "Annullamento" e "Informazioni utili", modificabili prima di copiarli o inviarli. Gli iscritti in coda e disdetti SHALL essere esclusi.

#### Scenario: Copia email in CCN
- **WHEN** il direttivo preme "Copia email in CCN" su un'uscita con 20 iscritti di cui 2 con la stessa email
- **THEN** negli appunti ci sono 19 indirizzi separati da virgola

#### Scenario: Troppi indirizzi per un link
- **WHEN** l'elenco degli indirizzi supera circa 1500 caratteri
- **THEN** il sito copia gli indirizzi negli appunti, apre la posta senza destinatari e invita a incollarli in CCN

## ADDED Requirements

### Requirement: Invio dal sito delle comunicazioni
La sezione Comunicazioni SHALL spiegare la differenza tra "Apri in posta" (parte dal programma di posta di chi lo usa) e "Invia dal sito" (un'email a ciascuno da "3/5 Trekking Team", risposte alla casella dell'associazione). "Invia dal sito" SHALL chiedere conferma con la finestra di livello forte, con numero e nomi dei destinatari, oggetto, testo e quando partono le email, e SHALL esserci solo con la funzione omonima accesa.

#### Scenario: Invio dal sito
- **WHEN** il direttivo sceglie "Informazioni utili", preme "Invia dal sito" su un'uscita con 12 iscritti e 3 in lista d'attesa, mette la spunta e conferma
- **THEN** partono 12 email con l'oggetto e il testo scritti, da "3/5 Trekking Team", e la comunicazione compare nell'elenco delle inviate

#### Scenario: Ripensamento
- **WHEN** il direttivo preme "Invia dal sito" e poi Annulla
- **THEN** non parte nessuna email e non viene salvato niente

#### Scenario: Doppio clic
- **WHEN** la stessa comunicazione per la stessa uscita viene inviata di nuovo entro 10 minuti
- **THEN** il sito non la rispedisce e dice che è appena partita

#### Scenario: Limite delle 24 ore
- **WHEN** restano 10 email nel limite di oggi e gli iscritti sono 25
- **THEN** la conferma dice che 10 email partono adesso e le altre 15 appena il limite lo permette

#### Scenario: Annullamento già automatico
- **WHEN** il direttivo sceglie il modello Annullamento
- **THEN** la sezione ricorda che segnando l'uscita come Annullata il sito manda già l'email di annullamento

#### Scenario: Funzione spenta
- **WHEN** il direttivo spegne "Invio dal sito delle comunicazioni ai partecipanti"
- **THEN** il pulsante "Invia dal sito" non c'è e il Worker rifiuta l'invio

### Requirement: Storico delle comunicazioni inviate
La sezione SHALL elencare le comunicazioni inviate dal sito per l'uscita con data, oggetto, chi le ha inviate e quante email sono partite, in coda o non riuscite.

#### Scenario: Elenco
- **WHEN** il direttivo riapre gli iscritti di un'uscita a cui ha mandato "Informazioni utili" a 12 persone
- **THEN** vede la comunicazione con data, oggetto, il suo nome e "12 inviate"
