## ADDED Requirements

### Requirement: Stato AICS delle richieste partecipanti
Nel pannello Richieste del direttivo ogni richiesta approvata con tessera `partecipante` e codice fiscale presente SHALL mostrare lo stato AICS: "da fare" finché non è segnata, altrimenti "fatto" con la data. Le richieste `sostenitore`, nuove, rifiutate o senza dati anagrafici SHALL NOT mostrare stato né pulsanti AICS.

#### Scenario: Partecipante approvato
- **WHEN** il direttivo apre Richieste e c'è una richiesta partecipante approvata non ancora segnata
- **THEN** la riga mostra "AICS: da fare" con i pulsanti "Compila AICS" e "Fatto su AICS"

#### Scenario: Sostenitore approvato
- **WHEN** una richiesta sostenitore è approvata
- **THEN** la riga non mostra nulla che riguardi AICS

#### Scenario: Dati anagrafici cancellati
- **WHEN** i dati anagrafici di una richiesta sono stati tolti dalla pulizia dei 12 mesi
- **THEN** la riga non offre più "Compila AICS" ma mostra lo stato se era stata segnata

### Requirement: Dati nel formato del modulo AICS
"Compila AICS" SHALL copiare negli appunti i dati della richiesta nel formato del modulo Nuovo socio di AICS: sesso e codice catastale del luogo di nascita ricavati dal codice fiscale, data di nascita `gg/mm/aaaa`, cellulare con sole cifre senza `+39`, e i valori fissi qualifica sociale "Socio", attività sociale "TURISMO - Escursionismo turistico - T0005" e "Da stampare" spuntato. Gli altri campi SHALL essere quelli scritti nella richiesta.

#### Scenario: Socia nata a Lucca
- **WHEN** il direttivo preme "Compila AICS" per una socia con codice fiscale che indica giorno di nascita 41 e codice catastale E715
- **THEN** i dati copiati hanno sesso F, giorno di nascita 01 e luogo di nascita E715

#### Scenario: Telefono con prefisso
- **WHEN** il telefono della richiesta è `+39 377 123 4567`
- **THEN** il cellulare copiato è `3771234567`

### Requirement: Controllo della data di nascita
Se la data di nascita scritta nella richiesta non coincide con quella del codice fiscale, "Compila AICS" SHALL mostrare un avviso con le due date e copiare solo se il direttivo conferma.

#### Scenario: Data che non torna
- **WHEN** la data di nascita della richiesta è diversa da quella del codice fiscale
- **THEN** il sito mostra un avviso con le due date e copia solo se il direttivo conferma

### Requirement: Segnalibro per il portale AICS
Il pannello del direttivo SHALL offrire una pagina con il segnalibro "Compila AICS" da trascinare nella barra dei preferiti e le istruzioni. Premuto sulla pagina Nuovo socio del portale AICS, il segnalibro SHALL leggere i dati copiati dal sito, compilare campi e tendine aspettando quelle che si ricaricano, evidenziare i campi che non ha potuto compilare, mostrare un riepilogo e poi svuotare gli appunti.

#### Scenario: Compilazione riuscita
- **WHEN** il direttivo ha premuto "Compila AICS" e preme il segnalibro sulla pagina Nuovo socio
- **THEN** tutti i campi sono compilati, il riepilogo dice di controllare il codice fiscale duplicato e premere Conferma, e nessun socio è stato salvato

#### Scenario: Comune non trovato
- **WHEN** il comune di residenza della richiesta non corrisponde a nessuna voce della tendina AICS
- **THEN** la tendina resta vuota ed evidenziata e il riepilogo la elenca tra i campi da completare a mano

### Requirement: Limiti del segnalibro
Il segnalibro MUST NOT premere Conferma né altri pulsanti che salvano e MUST NOT scaricare codice da altri indirizzi. SHALL fermarsi con un messaggio, senza modificare nulla, se la pagina non è il modulo Nuovo socio di AICS, se il campo Cognome è già compilato o se gli appunti non contengono dati del sito.

#### Scenario: Pagina sbagliata
- **WHEN** il segnalibro viene premuto su una pagina che non è il modulo Nuovo socio di AICS
- **THEN** compare un messaggio e la pagina non viene modificata

#### Scenario: Scheda già compilata
- **WHEN** il segnalibro viene premuto sulla scheda di un socio esistente o su un modulo con il cognome già scritto
- **THEN** compare un messaggio e nessun campo viene cambiato

### Requirement: Segnare fatto su AICS
"Fatto su AICS" SHALL salvare nella richiesta la data e chi l'ha segnata, dopo una conferma. Il direttivo SHALL poter annullare il segno se premuto per errore. La rotta SHALL essere riservata al direttivo e controllare l'origine.

#### Scenario: Segnata
- **WHEN** il direttivo preme "Fatto su AICS" e conferma
- **THEN** la riga mostra "AICS: fatto" con la data di oggi e i pulsanti spariscono

#### Scenario: Non direttivo
- **WHEN** un socio senza ruolo direttivo chiama la rotta
- **THEN** riceve un errore 403 e nulla cambia
