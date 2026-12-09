# adesione-soci Specification

## Purpose
Percorso con cui una persona chiede di diventare socia dal sito e il direttivo la approva, generando le credenziali dell'area soci.

## Requirements

### Requirement: Richiesta di adesione
`POST /api/richiesta` SHALL accettare nome, cognome, email valida, telefono, tipo di tessera (`partecipante` o `sostenitore`), note e consenso privacy obbligatorio, salvando la richiesta con stato `nuova`. Una seconda richiesta con la stessa email ancora in stato `nuova` SHALL essere ignorata rispondendo comunque `ok`.

#### Scenario: Privacy non accettata
- **WHEN** il modulo viene inviato senza consenso privacy
- **THEN** la risposta è un errore e nulla viene salvato

#### Scenario: Bot che compila il campo trappola
- **WHEN** il campo nascosto `sito` è compilato
- **THEN** la risposta è `ok` ma nulla viene salvato

### Requirement: Approvazione o rifiuto
Il direttivo SHALL poter approvare o rifiutare una richiesta. L'approvazione SHALL creare l'utente con quota dell'anno corrente, tessera scelta e `cambio_password = 1`, generare una password temporanea leggibile (formato `xxxx-xxxx-xxxx`, senza caratteri ambigui) e restituirla una sola volta. Se esiste già un utente con la stessa email l'approvazione SHALL fallire.

#### Scenario: Approvazione
- **WHEN** il direttivo approva una richiesta dopo aver incassato la quota
- **THEN** il sistema mostra la password temporanea e offre "Prepara email di benvenuto" (link `mailto:`) e "Copia testo"

### Requirement: Nessun invio email dal server
Il sistema SHALL NOT inviare email dal server; le credenziali SHALL essere comunicate dal direttivo con il proprio client di posta.

#### Scenario: Email di benvenuto
- **WHEN** il direttivo preme "Prepara email di benvenuto"
- **THEN** si apre il client di posta con oggetto e testo già compilati

### Requirement: Modulo in evidenza
Nella pagina Associazione il modulo d'iscrizione SHALL essere la prima sezione dopo il blocco in alto. I pulsanti "Diventa socio" del menu, della home e della fascia in fondo alle pagine SHALL aprire la pagina Associazione già posizionata sul modulo.

#### Scenario: Pulsante del menu
- **WHEN** un visitatore preme "Diventa socio" nel menu
- **THEN** si apre la pagina Associazione con il modulo d'iscrizione visibile

#### Scenario: Ordine della pagina
- **WHEN** un visitatore apre la pagina Associazione
- **THEN** la prima sezione sotto il blocco in alto è il modulo d'iscrizione, prima di storia e direttivo

### Requirement: Caricamento della ricevuta
Il modulo d'iscrizione SHALL offrire un riquadro per caricare la ricevuta del bonifico toccandolo o trascinandoci un file, SHALL mostrare nome e dimensione del file scelto con la possibilità di toglierlo e SHALL avvisare prima dell'invio se il file non è un PDF, JPG o PNG fino a 5 MB. La ricevuta SHALL restare facoltativa.

#### Scenario: File troppo grande
- **WHEN** il visitatore sceglie una ricevuta di più di 5 MB
- **THEN** il riquadro mostra subito l'avviso e il file non viene tenuto

#### Scenario: Ricevuta scelta
- **WHEN** il visitatore sceglie un PDF valido
- **THEN** il riquadro mostra nome e dimensione del file e il pulsante "Togli"
