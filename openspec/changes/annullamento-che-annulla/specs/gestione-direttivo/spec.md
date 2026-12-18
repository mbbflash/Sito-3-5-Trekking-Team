## ADDED Requirements

### Requirement: Annullamento o rinvio inviato dal sito
Con l'uscita in programma e un testo che parla di annullamento o rinvio, la sezione SHALL offrire la casella "segna
anche l'uscita come Annullata" (o Rimandata), spuntata solo col modello "Annullamento". Con la spunta, alla conferma
di "Invia dal sito" il sito SHALL cambiare lo stato, con voce nel registro, e mandare il testo agli iscritti con il
posto; l'email automatica MUST NOT partire per loro e SHALL partire per la lista d'attesa.

#### Scenario: Annullamento dal sito
- **WHEN** il giorno prima di un'uscita in programma con 11 iscritti e 2 in lista d'attesa il direttivo sceglie
  "Annullamento", preme "Annulla l'uscita e invia", mette la spunta e conferma
- **THEN** l'uscita risulta Annullata, gli 11 ricevono solo il testo scritto, i 2 in coda ricevono l'email automatica
  di annullamento e alle 17 non parte nessun promemoria

#### Scenario: Rinvio scritto a mano
- **WHEN** il direttivo sceglie "Informazioni utili" e scrive nell'oggetto "Uscita rimandata per neve"
- **THEN** la sezione avvisa che l'uscita è ancora in programma e offre la casella "Rimandata", non spuntata

#### Scenario: Uscita già annullata
- **WHEN** il direttivo ha già segnato l'uscita come Annullata e poi manda il modello "Annullamento" dal sito
- **THEN** non c'è nessuna casella, parte solo la comunicazione e nel registro non c'è un secondo cambio di stato

### Requirement: Promemoria del cambio di stato
Se l'uscita è in programma e il testo parla di annullamento o di rinvio, la sezione SHALL ricordare che senza
cambiare lo stato la sera prima parte comunque il promemoria, e SHALL offrire il pulsante per segnare l'uscita come
Annullata o Rimandata dal menu dello stato, utile per chi scrive con posta, copia o Telegram. Se la casella resta
vuota, la conferma di "Invia dal sito" SHALL ricordarlo ancora. Frasi come "annullare l'iscrizione" MUST NOT
attivare l'avviso.

#### Scenario: Annullamento scritto senza cambiare lo stato
- **WHEN** il direttivo scrive "l'uscita di domani è annullata", lascia la casella vuota e preme "Invia dal sito"
- **THEN** la conferma dice che l'uscita resta in programma e che il promemoria partirà lo stesso

#### Scenario: Frase normale
- **WHEN** il testo dice "chi non può venire può annullare l'iscrizione dal sito"
- **THEN** la sezione non mostra nessun avviso

## MODIFIED Requirements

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
- **WHEN** il direttivo sceglie il modello Annullamento su un'uscita già segnata come Annullata o Rimandata
- **THEN** la sezione ricorda che il sito ha già avvisato gli iscritti e che questo testo serve solo per aggiungere qualcosa

#### Scenario: Funzione spenta
- **WHEN** il direttivo spegne "Invio dal sito delle comunicazioni ai partecipanti"
- **THEN** il pulsante "Invia dal sito" non c'è e il Worker rifiuta l'invio
