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
