## ADDED Requirements

### Requirement: Cancellazione automatica dei dati del profilo
Una volta al giorno il Worker SHALL cancellare il contatto di emergenza delle persone non più attive (disattivate dalla sincronizzazione del foglio soci) e le richieste sui dati personali gestite da più di 24 mesi.

#### Scenario: Socio uscito dall'associazione
- **WHEN** la sincronizzazione del foglio soci disattiva una persona che aveva un contatto di emergenza
- **THEN** alla pulizia giornaliera nome e telefono del contatto di emergenza vengono cancellati

#### Scenario: Richiesta sui dati vecchia
- **WHEN** una richiesta sui dati personali è stata segnata come gestita 25 mesi fa
- **THEN** alla pulizia giornaliera viene cancellata

### Requirement: Scarico dei propri dati
Nel Profilo "Scarica i miei dati" SHALL scaricare un file JSON (`tre-quinti-miei-dati-<AAAA-MM-GG>.json`) con i dati che il sito conserva sul socio collegato e che il socio ha fornito o generato: anagrafica e tessera, email di accesso, account esterni collegati, preferenze, avatar, contatto di emergenza, iscrizioni, proposte, richieste di adesione con le sue email, richieste di modifica al foglio e richieste sui dati personali. La risposta SHALL essere riservata al socio collegato.

#### Scenario: Scarico
- **WHEN** il socio preme "Scarica i miei dati"
- **THEN** scarica un file JSON con la sua anagrafica, le sue iscrizioni e le sue preferenze

#### Scenario: Senza login
- **WHEN** qualcuno chiama `GET /api/profilo/dati` senza sessione
- **THEN** la risposta è 401

### Requirement: Dati esclusi dallo scarico
Il file dei propri dati MUST NOT contenere impronta e sale della password, dati di altre persone né i dati di gestione del direttivo (note interne, nota e conferma sugli iscritti, tessera cartacea, solleciti, registro). Il Profilo SHALL spiegare che questi dati si chiedono con una richiesta sui dati personali.

#### Scenario: Nota interna del direttivo
- **WHEN** il direttivo ha scritto una nota interna sul socio
- **THEN** il file scaricato non contiene la nota né la sua esistenza

### Requirement: Richieste sui dati personali
Nel Profilo il socio SHALL poter inviare al direttivo una richiesta sui propri dati scegliendo il tipo ("Cancellazione", "Correzione", "Copia completa", "Altro") con un testo facoltativo di al massimo 1000 caratteri, e SHALL vedere le sue richieste ancora da gestire con la data. Una nuova richiesta di un tipo che ha già una richiesta da gestire SHALL essere rifiutata.

#### Scenario: Richiesta di cancellazione
- **WHEN** il socio sceglie "Cancellazione" e invia
- **THEN** il Profilo mostra "Richiesta inviata il <data>" e il direttivo la vede nella scheda Richieste

#### Scenario: Richiesta doppia
- **WHEN** il socio invia una seconda richiesta di cancellazione mentre la prima è ancora da gestire
- **THEN** la risposta è "Hai già una richiesta di questo tipo in attesa."

### Requirement: Dati del profilo nell'informativa
L'informativa SHALL indicare i dati facoltativi del Profilo (avatar disegnato, preferenze per le auto, zona di partenza, contatto di emergenza), le auto salvate con i compagni di viaggio e la scelta di non comparire, a cosa servono, chi li vede, che il contatto di emergenza è un dato di un'altra persona da avvisare, che non vanno nei Fogli Google e quando si cancellano; e SHALL indicare che i diritti si esercitano anche dal Profilo, con lo scarico dei dati e le richieste.

#### Scenario: Socio che legge l'informativa
- **WHEN** un socio legge la sezione sull'area soci dell'informativa
- **THEN** trova il contatto di emergenza, chi lo vede e che si cancella quando non è più socio

### Requirement: Dati del profilo fuori dai Fogli Google
Avatar, preferenze per le auto, zona di partenza, contatto di emergenza e richieste sui dati personali MUST NOT essere copiati nel foglio soci né nelle schede `Sito_*` del foglio della vecchia app, e la sincronizzazione del foglio soci MUST NOT modificarli.

#### Scenario: Copia sui Fogli Google
- **WHEN** parte la copia oraria nelle schede `Sito_*`
- **THEN** nessuna scheda contiene il contatto di emergenza o la zona di partenza dei soci
