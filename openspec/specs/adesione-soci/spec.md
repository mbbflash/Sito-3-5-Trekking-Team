# adesione-soci Specification

## Purpose
Percorso con cui una persona chiede di diventare socia dal sito e il direttivo la approva, generando le credenziali dell'area soci.

## Requirements

### Requirement: Richiesta di adesione
`POST /api/richiesta` SHALL accettare nome, cognome, email valida, telefono, tipo di tessera (`partecipante` o `sostenitore`), note e consenso privacy obbligatorio, salvando la richiesta con stato `nuova`. Nome e cognome SHALL contenere solo lettere, spazi, punti, apostrofi e trattini.

#### Scenario: Privacy non accettata
- **WHEN** il modulo viene inviato senza consenso privacy
- **THEN** la risposta è un errore e nulla viene salvato

#### Scenario: Bot che compila il campo trappola
- **WHEN** il campo nascosto `sito` è compilato
- **THEN** la risposta è `ok` ma nulla viene salvato

#### Scenario: Nome con un indirizzo web
- **WHEN** nel nome c'è un indirizzo web
- **THEN** la risposta è un errore sul campo nome e nulla viene salvato

### Requirement: Approvazione o rifiuto
Il direttivo SHALL poter approvare o rifiutare una richiesta. L'approvazione SHALL creare l'utente con quota dell'anno corrente e tessera scelta. Per una richiesta senza account Google SHALL impostare `cambio_password = 1` e restituire una sola volta una password temporanea leggibile (formato `xxxx-xxxx-xxxx`, senza caratteri ambigui). Se esiste già un utente con la stessa email l'approvazione SHALL fallire.

#### Scenario: Approvazione
- **WHEN** il direttivo approva una richiesta dopo aver incassato la quota
- **THEN** il sistema mostra la password temporanea e offre "Prepara email di benvenuto" (link `mailto:`) e "Copia testo"

### Requirement: Modulo in evidenza
Nella pagina Associazione il modulo d'iscrizione SHALL essere la prima sezione dopo il blocco in alto. I pulsanti "Diventa socio" del menu, della home e della fascia in fondo alle pagine SHALL aprire la pagina Associazione già posizionata sul modulo.

#### Scenario: Pulsante del menu
- **WHEN** un visitatore preme "Diventa socio" nel menu
- **THEN** si apre la pagina Associazione con il modulo d'iscrizione visibile

#### Scenario: Ordine della pagina
- **WHEN** un visitatore apre la pagina Associazione
- **THEN** la prima sezione sotto il blocco in alto è il modulo d'iscrizione, prima di storia e direttivo

### Requirement: Caricamento della ricevuta
Il modulo d'iscrizione SHALL offrire un riquadro per caricare la ricevuta del pagamento toccandolo o trascinandoci un file, SHALL mostrare nome e dimensione del file scelto con la possibilità di toglierlo e SHALL avvisare prima dell'invio se il file non è un PDF, JPG, PNG o WebP fino a 5 MB. La ricevuta SHALL restare facoltativa.

#### Scenario: File troppo grande
- **WHEN** il visitatore sceglie una ricevuta di più di 5 MB
- **THEN** il riquadro mostra subito l'avviso e il file non viene tenuto

#### Scenario: Ricevuta scelta
- **WHEN** il visitatore sceglie un PDF valido
- **THEN** il riquadro mostra nome e dimensione del file e il pulsante "Togli"

#### Scenario: Screenshot WebP
- **WHEN** il visitatore sceglie uno screenshot in formato WebP di 300 KB
- **THEN** il file viene accettato e salvato con la richiesta

### Requirement: Adesione con Google
Il modulo di adesione SHALL offrire "Continua con Google", che dopo la conferma su Google SHALL precompilare nome, cognome ed email (non modificabile) e SHALL associare alla richiesta l'account Google. Tutti gli altri campi e il consenso privacy SHALL restare obbligatori come nel modulo normale. Una persona entrata con Google che non è socia SHALL NOT accedere all'area soci finché la richiesta non è approvata.

#### Scenario: Non socio entra con Google dal login
- **WHEN** una persona che non è socia usa "Continua con Google" nella pagina di login
- **THEN** vede che non risulta socia e il modulo di adesione già precompilato

#### Scenario: Richiesta in attesa
- **WHEN** una persona con richiesta ancora da approvare riprova ad entrare con Google
- **THEN** vede che la richiesta è in attesa di approvazione del direttivo

### Requirement: Approvazione con Google
Per una richiesta avviata con Google l'approvazione SHALL collegare l'account Google al nuovo socio e SHALL NOT generare una password temporanea. Se l'account Google è già collegato a un altro socio l'approvazione SHALL fallire.

#### Scenario: Approvazione di una richiesta con Google
- **WHEN** il direttivo approva una richiesta avviata con Google
- **THEN** non viene mostrata nessuna password e l'email di benvenuto preparata invita a entrare con "Continua con Google"

### Requirement: Informativa e statuto dal modulo di adesione
Nel modulo di adesione le parole "informativa privacy" e "statuto" SHALL essere link alle pagine `/privacy` e `/statuto`, che si aprono senza perdere i dati già scritti nel modulo.

#### Scenario: Lettura dell'informativa dal modulo
- **WHEN** chi compila il modulo di adesione tocca "informativa privacy"
- **THEN** l'informativa si apre senza perdere i dati già scritti nel modulo

### Requirement: Scadenza dei dati anagrafici sul sito
I dati anagrafici di una richiesta di adesione SHALL restare sul sito al massimo 12 mesi dopo l'approvazione o il rifiuto, secondo la cancellazione automatica descritta nella capability `privacy`.

#### Scenario: Richiesta rifiutata da 13 mesi
- **WHEN** una richiesta è stata rifiutata 13 mesi fa
- **THEN** alla pulizia giornaliera la richiesta e la sua ricevuta vengono cancellate

### Requirement: Email di primo accesso dall'approvazione
Dopo l'approvazione di una richiesta senza account Google, il pannello SHALL offrire "Invia email primo accesso" accanto alla password temporanea, a "Prepara email di benvenuto" e a "Copia testo". Il server SHALL inviare email ai soci solo quando il direttivo lo chiede.

#### Scenario: Invio dall'approvazione
- **WHEN** il direttivo approva una richiesta e preme "Invia email primo accesso"
- **THEN** il nuovo socio riceve il link per scegliere password o Google, senza password in chiaro nell'email

### Requirement: Pagamento con PayPal nel modulo di adesione
Quando il direttivo ha attivato il pagamento con PayPal, il modulo di adesione SHALL chiedere "Come paghi?" con le
scelte Bonifico e PayPal; con PayPal SHALL mostrare il pulsante "Paga con PayPal" che apre il link paypal.me
dell'associazione con l'importo della tessera scelta e l'invito a scegliere "Amici e familiari" e a scrivere la
causale nella nota. La richiesta SHALL salvare il modo di pagamento scelto. Con PayPal non attivo il modulo SHALL
mostrare solo il bonifico e salvare `bonifico`.

#### Scenario: PayPal attivo
- **WHEN** PayPal è attivo con il nome `TreQuintiProva` e il visitatore sceglie tessera sostenitore e PayPal
- **THEN** il pulsante "Paga con PayPal" apre `https://paypal.me/TreQuintiProva/10EUR`

#### Scenario: PayPal spento
- **WHEN** il direttivo ha spento il pagamento con PayPal
- **THEN** il modulo non mostra né la domanda "Come paghi?" né il pulsante PayPal

### Requirement: Email di ricevuta della richiesta di adesione
Quando arriva una richiesta di adesione nuova il sito SHALL mandare a chi l'ha compilata un'email con tessera
scelta, intestatario, IBAN e causale del bonifico, se la ricevuta è arrivata e cosa succede dopo. Alla stessa casella
SHALL partire al massimo un'email di ricevuta in 24 ore.

#### Scenario: Richiesta con ricevuta
- **WHEN** una persona manda la richiesta di adesione con la ricevuta del bonifico
- **THEN** riceve un'email che conferma la richiesta, la tessera scelta e che la ricevuta è arrivata

### Requirement: Dati di Google nei campi vuoti
Quando arrivano i dati dell'account Google, il modulo di adesione SHALL riempire nome e cognome solo se sono ancora vuoti e SHALL impostare l'email di Google, senza perdere quello che si è già scritto negli altri campi.

#### Scenario: Campi già compilati
- **WHEN** i dati di Google arrivano dopo che il visitatore ha scritto il telefono
- **THEN** il telefono resta e l'email diventa quella di Google

### Requirement: Account Google mostrato nel modulo
Il modulo SHALL mostrare l'indirizzo dell'account Google che sta usando, con "Non sono io, compilo a mano", che svuota i dati presi da Google e rende di nuovo libera l'email. Il server SHALL collegare l'account Google alla domanda solo se il modulo lo dichiara e se l'email è quella verificata da Google; con un'email diversa SHALL rispondere con un errore.

#### Scenario: Computer condiviso
- **WHEN** una persona compila il modulo a mano su un computer dove un'altra aveva scelto il suo account Google
- **THEN** la domanda tiene l'email scritta e nessun account Google è collegato

#### Scenario: Non sono io
- **WHEN** chi compila preme "Non sono io, compilo a mano"
- **THEN** l'email presa da Google sparisce, il campo si può scrivere e il modulo offre di nuovo "Compila con Google"

### Requirement: Domande ripetute con la stessa email
Una domanda con la stessa email di un'altra ancora da guardare SHALL essere una domanda nuova; la prima MUST NOT cambiare. Lo stesso modulo rimandato senza ricevuta SHALL NOT creare righe. La risposta SHALL essere la stessa in tutti i casi e `ricevuta_caricata` SHALL dire solo se il file appena mandato è stato salvato.

#### Scenario: Ricevuta mandata dopo
- **WHEN** chi ha mandato la domanda senza ricevuta la rimanda con la ricevuta
- **THEN** il direttivo vede due domande con l'etichetta "email ripetuta", la seconda con la ricevuta

#### Scenario: Doppio invio
- **WHEN** lo stesso modulo senza ricevuta arriva due volte
- **THEN** resta una sola domanda e le due risposte sono uguali

### Requirement: Codice fiscale controllato subito
Il modulo di adesione SHALL verificare formato e carattere di controllo del codice fiscale al passaggio dei dati personali, prima delle dichiarazioni e del pagamento.

#### Scenario: Una lettera sbagliata
- **WHEN** una persona scrive un codice fiscale con l'ultima lettera sbagliata e preme "Avanti"
- **THEN** resta sui dati personali e legge che il codice fiscale non è valido

### Requirement: Dati del bonifico sempre presenti
Dopo una richiesta di adesione accettata la conferma MUST mostrare intestatario, IBAN e causale anche se il contenuto della risposta del server non si legge.

#### Scenario: Risposta rovinata
- **WHEN** la richiesta è salvata ma la risposta arriva senza dati leggibili
- **THEN** la conferma mostra IBAN e causale con il nome del richiedente
