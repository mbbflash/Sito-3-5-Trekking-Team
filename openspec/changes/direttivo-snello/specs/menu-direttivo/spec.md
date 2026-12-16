## ADDED Requirements

### Requirement: Menu del direttivo a gruppi
Il pannello del direttivo SHALL mostrare in alto i gruppi Uscite, Soci, Sito e Gestione, in quest'ordine, e sotto solo le voci del gruppo che contiene la pagina aperta, evidenziando gruppo e voce anche nelle pagine interne. Entrando nel direttivo SHALL aprirsi Uscite. Gli indirizzi esistenti MUST restare validi.

#### Scenario: Ingresso nel direttivo
- **WHEN** si passa dall'area soci al direttivo
- **THEN** si apre Uscite, con il gruppo "Uscite" evidenziato

#### Scenario: Pagina interna
- **WHEN** è aperta la modifica dei dati di un'uscita
- **THEN** risulta evidenziato il gruppo "Uscite"

### Requirement: Voci dei gruppi
I gruppi SHALL contenere: Uscite (Uscite), Soci (Richieste, Soci), Sito (Pagine, Bacheca e documenti), Gestione (Statistiche, Impostazioni, Registro, Foglio soci, Consumi). Il gruppo Soci e la voce Richieste SHALL mostrare il numero di richieste di iscrizione nuove e proposte in attesa, se maggiore di zero.

#### Scenario: Cose in attesa
- **WHEN** ci sono 2 richieste nuove e 1 proposta
- **THEN** il gruppo "Soci" e la voce "Richieste" mostrano 3

### Requirement: Prossima uscita in evidenza
In cima alla pagina Uscite SHALL comparire la prossima uscita pubblicata non ancora passata, con titolo, data, iscritti e posti, giorni alla chiusura delle iscrizioni e i pulsanti Iscritti, Pagina e Copertina social. Senza uscite future il riquadro MUST NOT comparire.

#### Scenario: Uscita in arrivo
- **WHEN** la prossima uscita è sabato con 12 iscritti su 20 e iscrizioni che chiudono tra 2 giorni
- **THEN** il riquadro mostra titolo, data, "12 iscritti su 20" e "iscrizioni chiuse tra 2 giorni"

### Requirement: Elenco uscite compatto
Ogni uscita dell'elenco SHALL mostrare in vista solo i pulsanti Iscritti e Pagina (e Pubblica per le bozze); Modifica dati, Copertina social ed Elimina SHALL stare in un menu "Altro". L'assistente del percorso SHALL aprirsi dal pulsante "Proponi il percorso".

#### Scenario: Azioni di un'uscita
- **WHEN** si apre "Altro" su un'uscita
- **THEN** compaiono Modifica dati, Copertina social ed Elimina

### Requirement: Pagina Impostazioni
Gestione SHALL avere una pagina Impostazioni con Funzioni del sito, Quiz della serata, Guida per la prima uscita, Lista dello zaino ed Email di primo accesso, ognuna in una riga chiusa che si apre al tocco. Queste sezioni MUST NOT comparire più in Pagine del sito e in Soci.

#### Scenario: Aprire un'impostazione
- **WHEN** si tocca "Quiz della serata" in Impostazioni
- **THEN** si apre l'interruttore del quiz, con lo stesso comportamento di prima

### Requirement: Strumenti dei soci chiusi
Nella pagina Soci, Aggiungi socio a mano e Unisci due righe SHALL stare in fondo in un riquadro "Strumenti" chiuso.

#### Scenario: Pagina Soci
- **WHEN** si apre Soci
- **THEN** l'elenco dei soci è in cima e gli strumenti sono chiusi in fondo
