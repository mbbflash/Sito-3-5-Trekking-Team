## ADDED Requirements

### Requirement: Nuova uscita a passi
Il pannello SHALL creare una nuova uscita con un percorso di 4 passi (Da dove parti, Quando e dove, Iscrizioni,
Pagina e anteprima) con barra di avanzamento, pulsanti Indietro e Avanti ed errori mostrati sotto il campo.
*Modifica dati* SHALL usare gli stessi passi.

#### Scenario: Data passata
- **WHEN** nel secondo passo si sceglie una data già passata
- **THEN** sotto il campo compare "La data è già passata" e Avanti non porta al passo successivo

### Requirement: Punto di partenza della nuova uscita
Il primo passo SHALL permettere di partire da una scheda tecnica del foglio (se configurato), da un'uscita già fatta
o da zero. Partendo da un'uscita già fatta SHALL essere copiati titolo, tipo, ritrovo, dati tecnici, posti e pagina,
ma non data, scadenza e iscrizioni.

#### Scenario: Partenza da una scheda tecnica
- **WHEN** il direttivo sceglie la scheda "Il Giro del Diavolo" nel primo passo
- **THEN** nel secondo passo titolo, difficoltà, dislivello e ritrovo sono già compilati con i dati della scheda

#### Scenario: Rifare un'uscita
- **WHEN** il direttivo sceglie "Rifai" su un'uscita dell'anno scorso
- **THEN** il nuovo percorso ha i suoi dati e la sua pagina, con la data vuota e nessun iscritto

### Requirement: Uscita in bozza
Un'uscita SHALL poter essere salvata come bozza (`eventi.bozza = 1`). Una bozza SHALL essere visibile solo nel
pannello del direttivo con l'etichetta "Bozza" e MUST NOT comparire in home, calendario, archivio, pagina pubblica,
calendario ICS, numeri della comunità, statistiche e assistente, né accettare iscrizioni. Un'uscita pubblicata con
iscritti MUST NOT tornare bozza.

#### Scenario: Bozza nascosta
- **WHEN** il direttivo salva un'uscita come bozza
- **THEN** `GET /api/eventi` e il calendario ICS non la contengono e il pannello la mostra con l'etichetta "Bozza"

#### Scenario: Iscrizione a una bozza
- **WHEN** qualcuno invia un'iscrizione all'id di un'uscita in bozza
- **THEN** la risposta è 404 come per un'uscita inesistente

#### Scenario: Pubblicazione della bozza
- **WHEN** il direttivo preme "Pubblica" su una bozza
- **THEN** l'uscita compare nel calendario e accetta iscrizioni

### Requirement: Ripresa del lavoro interrotto
Il percorso SHALL salvare i campi sul dispositivo a ogni passo e, se viene chiuso prima della fine, SHALL proporre
alla riapertura di riprendere o ricominciare. I dati salvati sul dispositivo SHALL essere cancellati alla
pubblicazione, al salvataggio come bozza e all'uscita dall'account.

#### Scenario: Finestra chiusa per sbaglio
- **WHEN** il direttivo chiude il browser al terzo passo e poi riapre "Nuova uscita"
- **THEN** il sito chiede "Riprendi l'uscita che stavi preparando?" e riparte dal terzo passo con i campi compilati
