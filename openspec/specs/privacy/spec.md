# privacy Specification

## Purpose

Informativa privacy, sintesi dello statuto e pulizia periodica dei dati personali scaduti, perché il sito tratti i dati dei soci e degli ospiti secondo il GDPR.

## Requirements

### Requirement: Informativa privacy pubblica
Il sito SHALL avere una pagina pubblica `/privacy` con l'informativa ai sensi dell'art. 13 GDPR: titolare (Tre Quinti Trekking APS, codice fiscale e contatti), dati trattati per adesione, iscrizione degli ospiti, area soci e proposte, finalità e basi giuridiche, tempi di conservazione, fornitori che trattano i dati, diritti dell'interessato e modo per esercitarli, uso del solo cookie tecnico di sessione.

#### Scenario: Visitatore apre l'informativa
- **WHEN** un visitatore senza login apre `/privacy`
- **THEN** vede l'informativa completa con la data dell'ultimo aggiornamento

#### Scenario: Informativa offline
- **WHEN** l'app installata è senza rete e la pagina è già stata visitata
- **THEN** l'informativa si apre lo stesso, perché è un contenuto fisso della pagina

#### Scenario: Dati anagrafici dell'adesione
- **WHEN** un visitatore legge la sezione sull'adesione dell'informativa
- **THEN** trova l'elenco dei dati anagrafici chiesti dal modulo, a cosa servono (libro soci, RUNTS, assicurazione), che vengono copiati nel foglio Google del direttivo e per quanto restano sul sito

### Requirement: Statuto consultabile
Il sito SHALL avere una pagina pubblica `/statuto` con una sintesi dello scopo dell'associazione e i link ai documenti Google dello statuto e del regolamento escursioni, gli stessi usati dal modulo di tesseramento.

#### Scenario: Apertura dello statuto
- **WHEN** un visitatore preme "Leggi lo statuto" nella pagina `/statuto`
- **THEN** si apre in una nuova scheda il documento Google dello statuto

### Requirement: Caratteri senza servizi terzi
Le pagine del sito MUST caricare i caratteri tipografici solo dall'origine del sito (`/fonts/`) e MUST NOT contattare Google Fonts o altri servizi esterni per stili o caratteri.

#### Scenario: Prima visita
- **WHEN** un visitatore apre la home per la prima volta
- **THEN** il browser non fa richieste a `fonts.googleapis.com` né a `fonts.gstatic.com`

### Requirement: Cancellazione automatica dei dati scaduti
Una volta al giorno il Worker SHALL cancellare le iscrizioni degli ospiti a uscite terminate da più di 12 mesi, le richieste di adesione rifiutate da più di 12 mesi con la loro ricevuta, i solleciti di rinnovo più vecchi di 24 mesi e le righe del registro del direttivo più vecchie di 24 mesi. Le iscrizioni dei soci e i conteggi dei numeri della comunità non vengono toccati.

#### Scenario: Ospite di un'uscita vecchia
- **WHEN** un ospite si è iscritto a un'uscita avvenuta 13 mesi fa
- **THEN** alla pulizia giornaliera la sua iscrizione con nome, email e telefono viene cancellata

#### Scenario: Socio di un'uscita vecchia
- **WHEN** un socio ha partecipato a un'uscita avvenuta 13 mesi fa
- **THEN** la sua iscrizione resta e compare ancora in "Le mie uscite"

#### Scenario: Sollecito vecchio
- **WHEN** un sollecito è stato registrato 25 mesi fa
- **THEN** alla pulizia giornaliera viene cancellato

### Requirement: Svuotamento delle richieste approvate
Una volta al giorno il Worker SHALL svuotare i campi anagrafici (luogo e data di nascita, residenza, codice fiscale, telefono) e cancellare la ricevuta delle richieste approvate da più di 12 mesi. Le richieste non ancora copiate nel foglio Google MUST NOT essere toccate.

#### Scenario: Richiesta approvata da 13 mesi
- **WHEN** una richiesta è stata approvata 13 mesi fa e copiata nel foglio Google
- **THEN** alla pulizia giornaliera luogo e data di nascita, residenza, codice fiscale e telefono diventano vuoti e la ricevuta sparisce da R2, mentre nome, email e tessera restano

#### Scenario: Copia nel foglio mai riuscita
- **WHEN** una richiesta approvata 13 mesi fa ha la copia nel foglio in errore
- **THEN** la pulizia non la modifica

### Requirement: Informativa del quiz
Il quiz della serata SHALL avere una sua informativa privacy, separata da quella del sito, con titolare, dati trattati, base giuridica, luoghi di conservazione, durata di 2 anni, dati tecnici sul dispositivo, fornitori e diritti. L'informativa del sito SHALL rimandare a quella del quiz.

#### Scenario: Visitatore del sito cerca il quiz nell'informativa
- **WHEN** un visitatore apre `/privacy`
- **THEN** trova la voce "Quiz della serata" che rimanda all'informativa del quiz

#### Scenario: Contenuto dell'informativa del quiz
- **WHEN** un giocatore legge l'informativa del quiz
- **THEN** trova nome in gioco (anche un soprannome), avatar, risposte, punteggi e classifica come dati trattati, il database del sito e il foglio Google del quiz come luoghi, il cookie `tq_quiz` e i dati salvati sul telefono

### Requirement: Riferimenti legali nel quiz
Le schermate dei giocatori del quiz SHALL mostrare in fondo il nome dell'associazione, il codice fiscale e un pulsante "Privacy" che apre l'informativa del quiz dentro il quiz, senza richieste ad altri domini.

#### Scenario: Giocatore apre la privacy dal quiz
- **WHEN** un giocatore sulla schermata del codice preme "Privacy"
- **THEN** vede l'informativa del quiz e può chiuderla tornando al punto in cui era

### Requirement: Cancellazione dei risultati del quiz
Una volta al giorno il Worker SHALL cancellare dal database i risultati del quiz salvati da più di 2 anni. Partite e domande non vengono toccate. Il foglio Google del quiz non viene modificato dalla pulizia: lo gestiscono gli organizzatori.

#### Scenario: Risultati di una cena di tre anni fa
- **WHEN** i risultati di una partita sono stati salvati 25 mesi fa
- **THEN** alla pulizia giornaliera vengono cancellati dal database, mentre la partita e le sue domande restano

#### Scenario: Risultati della cena dell'anno scorso
- **WHEN** i risultati sono stati salvati 12 mesi fa
- **THEN** restano nel database

### Requirement: Dati di gestione del direttivo nell'informativa
L'informativa SHALL indicare i dati che il direttivo registra per gestire l'associazione (scadenza della tessera, consegna della tessera cartacea, note interne, solleciti di rinnovo, conferme di presenza, ritrovo e passaggio abituali, registro delle modifiche), che sono visibili solo al direttivo, la loro base giuridica e per quanto restano.

#### Scenario: Dati di gestione del direttivo
- **WHEN** un socio legge l'informativa
- **THEN** trova che il direttivo può registrare note interne, solleciti, conferme di presenza e la consegna della tessera, visibili solo al direttivo, e per quanto tempo restano

### Requirement: Fornitore delle email
L'informativa privacy SHALL indicare Resend tra i fornitori, come servizio che riceve nome ed email del socio solo per recapitare l'email di primo accesso. Una volta al giorno il Worker SHALL cancellare gli inviti usati, annullati, in errore o scaduti creati da più di 12 mesi.

#### Scenario: Lettura dei fornitori
- **WHEN** un visitatore legge la sezione sui fornitori dell'informativa
- **THEN** trova Resend e a cosa serve

#### Scenario: Invito vecchio
- **WHEN** un invito è stato creato 13 mesi fa
- **THEN** alla pulizia giornaliera la sua riga viene cancellata
