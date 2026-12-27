# menu-direttivo Specification

## Purpose

Come è organizzato il pannello del direttivo: menu a gruppi con le voci più usate davanti, prossima uscita in evidenza, elenchi corti e una pagina Impostazioni unica.

## Requirements

### Requirement: Menu del direttivo a gruppi
Il pannello del direttivo SHALL mostrare in alto i gruppi Uscite, Soci, Sito e Gestione, in quest'ordine, e sotto solo le voci del gruppo che contiene la pagina aperta, evidenziando gruppo e voce anche nelle pagine interne. Entrando nel direttivo SHALL aprirsi Uscite. Gli indirizzi esistenti MUST restare validi.

#### Scenario: Ingresso nel direttivo
- **WHEN** si passa dall'area soci al direttivo
- **THEN** si apre Uscite, con il gruppo "Uscite" evidenziato

#### Scenario: Pagina interna
- **WHEN** è aperta la modifica dei dati di un'uscita
- **THEN** risulta evidenziato il gruppo "Uscite"

### Requirement: Voci dei gruppi
I gruppi SHALL contenere: Uscite (Uscite), Soci (Richieste, Soci e, con l'interruttore "Ricevute" di Funzioni del sito acceso, Ricevute), Sito (Pagine, Bacheca e documenti, Post social), Gestione (Statistiche, Impostazioni, Registro, Foglio soci, Consumi). Il gruppo Soci e la voce Richieste SHALL mostrare il numero di richieste di iscrizione nuove e proposte in attesa, se maggiore di zero.

#### Scenario: Cose in attesa
- **WHEN** ci sono 2 richieste nuove e 1 proposta
- **THEN** il gruppo "Soci" e la voce "Richieste" mostrano 3

#### Scenario: Ricevute accese
- **WHEN** l'interruttore "Ricevute" è acceso e si apre il gruppo Soci
- **THEN** le voci sono Richieste, Soci e Ricevute

#### Scenario: Ricevute spente
- **WHEN** l'interruttore "Ricevute" è spento
- **THEN** il gruppo Soci mostra solo Richieste e Soci

### Requirement: Prossima uscita in evidenza
In cima alla pagina Uscite SHALL comparire la prossima uscita pubblicata non ancora passata, né annullata né rimandata, con titolo, data, iscritti e posti, giorni alla chiusura delle iscrizioni e i pulsanti Iscritti, Pagina e Copertina social. Senza uscite future valide il riquadro MUST NOT comparire.

#### Scenario: Uscita in arrivo
- **WHEN** la prossima uscita è sabato con 12 iscritti su 20 e iscrizioni che chiudono tra 2 giorni
- **THEN** il riquadro mostra titolo, data, "12 iscritti su 20" e "iscrizioni chiuse tra 2 giorni"

#### Scenario: Prossima uscita annullata
- **WHEN** l'uscita di sabato è annullata e quella del sabato dopo è in programma
- **THEN** il riquadro mostra l'uscita del sabato dopo

### Requirement: Elenco uscite compatto
Ogni uscita dell'elenco SHALL mostrare in vista solo i pulsanti Iscritti e Pagina (e Pubblica per le bozze); Modifica dati, Copertina social ed Elimina SHALL stare in un menu "Altro". L'assistente del percorso SHALL aprirsi dal pulsante "Proponi il percorso".

#### Scenario: Azioni di un'uscita
- **WHEN** si apre "Altro" su un'uscita
- **THEN** compaiono Modifica dati, Copertina social ed Elimina

### Requirement: Pagina Impostazioni
Gestione SHALL avere una pagina Impostazioni con Funzioni del sito, Quiz della serata, Decorazioni di stagione, Guida per la prima uscita, Lista dello zaino, Connettore per assistenti AI e Avvisi tecnici, ognuna in una riga chiusa che si apre al tocco. Queste sezioni MUST NOT comparire più in Pagine del sito.

#### Scenario: Aprire un'impostazione
- **WHEN** si tocca "Quiz della serata" in Impostazioni
- **THEN** si apre l'interruttore del quiz, con lo stesso comportamento di prima

#### Scenario: Aprire Avvisi tecnici
- **WHEN** si tocca "Avvisi tecnici" in Impostazioni
- **THEN** si aprono l'elenco delle chiavi con le date e quello degli indirizzi che ricevono gli avvisi

### Requirement: Strumenti dei soci chiusi
Nella pagina Soci, Aggiungi socio a mano ed Email di primo accesso SHALL stare in fondo in un riquadro "Strumenti" chiuso.

#### Scenario: Pagina Soci
- **WHEN** si apre Soci
- **THEN** l'elenco dei soci è in cima e gli strumenti sono chiusi in fondo

### Requirement: Uscite senza doppioni
Nella pagina Uscite del direttivo ogni uscita SHALL comparire una volta sola: la prossima uscita solo nel riquadro in evidenza, le altre nell'elenco. Un'uscita dell'elenco o in evidenza con le presenze da segnare SHALL avere il pulsante "Segna le presenze" al posto di "Iscritti"; il riquadro "Presenze da segnare" SHALL elencare solo le uscite che non sono già nella pagina.

#### Scenario: Prossima uscita di oggi con presenze da segnare
- **WHEN** l'uscita di oggi ha le presenze ancora da segnare
- **THEN** compare solo nel riquadro della prossima uscita, con il pulsante "Segna le presenze"

### Requirement: Elenchi corti
Gli elenchi del direttivo con più di 10 righe (uscite, soci, tabelle delle statistiche, registro) SHALL mostrare le prime 10 righe e un pulsante "Mostra tutto" con il numero totale. Da telefono ogni socio SHALL essere una riga compatta con nome e tessera, con "Dettagli" che apre il resto.

#### Scenario: Molti soci
- **WHEN** l'elenco filtrato ha 25 soci
- **THEN** se ne vedono 10 e il pulsante "Mostra tutto (25 soci)"

### Requirement: Chiavi in scadenza nel menu
Il gruppo Gestione, la voce Impostazioni e la riga "Avvisi tecnici" SHALL mostrare il numero di chiavi del sito scadute o che scadono
entro 30 giorni, se maggiore di zero.

#### Scenario: Chiavi in scadenza
- **WHEN** una chiave dell'elenco scade tra 12 giorni e un'altra è scaduta ieri
- **THEN** il gruppo "Gestione" e la voce "Impostazioni" mostrano 2, e la riga "Avvisi tecnici" dice "2 chiavi in scadenza"
