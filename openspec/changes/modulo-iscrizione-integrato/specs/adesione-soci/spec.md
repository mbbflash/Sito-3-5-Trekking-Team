## MODIFIED Requirements

### Requirement: Richiesta di adesione
`POST /api/richiesta` SHALL accettare le stesse domande del modulo di iscrizione dell'associazione (dati anagrafici, residenza, codice fiscale, contatti, tessera, dichiarazioni, consensi e conferma del bonifico) più una ricevuta facoltativa; tutte le domande SHALL essere obbligatorie. La richiesta SHALL essere salvata con stato `nuova`; una seconda richiesta con la stessa email ancora `nuova` SHALL essere ignorata rispondendo comunque `ok`. Nome e cognome SHALL contenere solo lettere, spazi, punti, apostrofi e trattini.

#### Scenario: Privacy non accettata
- **WHEN** il modulo viene inviato senza accettare statuto, regolamento e trattamento dei dati
- **THEN** la risposta è un errore e nulla viene salvato

#### Scenario: Bot che compila il campo trappola
- **WHEN** il campo nascosto `sito` è compilato
- **THEN** la risposta è `ok` ma nulla viene salvato

#### Scenario: Riepilogo e pagamento
- **WHEN** la richiesta è stata salvata
- **THEN** il visitatore vede il riepilogo, l'IBAN dell'associazione e la causale "Partecipante - Nome Cognome" o "Sostenitore - Nome Cognome" pronta da copiare

#### Scenario: Nome con un indirizzo web
- **WHEN** nel nome c'è un indirizzo web
- **THEN** la risposta è un errore sul campo nome e nulla viene salvato

## ADDED Requirements

### Requirement: Controlli sui dati anagrafici
Il sistema SHALL rifiutare una richiesta con codice fiscale di formato non valido, CAP diverso da 5 cifre, provincia diversa da 2 lettere o data di nascita di un minorenne, indicando il campo da correggere.

#### Scenario: Codice fiscale non valido
- **WHEN** il codice fiscale non ha 16 caratteri nel formato previsto
- **THEN** la risposta è un errore che indica il campo da correggere

#### Scenario: Minorenne
- **WHEN** la data di nascita indica meno di 18 anni
- **THEN** la richiesta è rifiutata con l'invito a contattare l'associazione via email
