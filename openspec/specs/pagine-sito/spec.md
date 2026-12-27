# pagine-sito Specification

## Purpose

Pagine fisse del sito (Home, Associazione, Convenzioni, FAQ, Contatti e simili) fatte a blocchi e modificabili dal direttivo con bozza, pubblicazione e storico.

## Requirements

### Requirement: Pagine del sito a blocchi
Le pagine Home, Associazione, Convenzioni, FAQ e Contatti SHALL essere pagine a blocchi con un indirizzo (`home`,
`associazione`, `convenzioni`, `faq`, `contatti`) salvate nella tabella `pagine`, con una bozza e una versione
pubblicata separate. Se una pagina di base non ha ancora una versione pubblicata nel database, il sito SHALL mostrare
i blocchi predefiniti costruiti dal contenuto attuale nel codice. Le pagine di base MUST NOT poter essere eliminate.

#### Scenario: Pagina mai modificata
- **WHEN** un visitatore apre `/faq` e nel database non c'è la pagina `faq`
- **THEN** vede le stesse domande e risposte di prima della change

#### Scenario: Eliminare una pagina di base
- **WHEN** il direttivo prova a eliminare la pagina `home`
- **THEN** la risposta è "Questa pagina non si può eliminare." e la pagina resta

### Requirement: Bozza e pubblicazione
Le modifiche SHALL essere salvate nella bozza e MUST NOT essere visibili ai visitatori finché il direttivo non preme
"Pubblica". "Scarta le modifiche" SHALL riportare la bozza all'ultima versione pubblicata. `GET /api/pagine/:slug`
SHALL restituire solo la versione pubblicata e SHALL rispondere 404 per pagine mai pubblicate o inesistenti.

#### Scenario: Modifica non ancora pubblicata
- **WHEN** il direttivo cambia il titolo della pagina Convenzioni senza pubblicare
- **THEN** i visitatori vedono ancora il titolo precedente e il pannello mostra "Modifiche non pubblicate"

#### Scenario: Pubblicazione
- **WHEN** il direttivo preme "Pubblica"
- **THEN** entro un minuto i visitatori vedono la nuova versione

### Requirement: Anteprima prima di pubblicare
Il direttivo SHALL poter vedere la bozza esattamente come la vedrà il visitatore, al telefono e al computer, con una
fascia "Anteprima: non ancora pubblicata". Prima della pubblicazione il sito SHALL mostrare un riepilogo dei blocchi
aggiunti, modificati e tolti e i controlli: foto senza descrizione, testi di esempio rimasti (avvisi, non bloccano),
pulsanti senza link e titoli vuoti (errori, bloccano).

#### Scenario: Foto senza descrizione
- **WHEN** il direttivo pubblica una pagina con una foto senza descrizione
- **THEN** il riepilogo avvisa "1 foto senza descrizione" e permette di pubblicare lo stesso

#### Scenario: Pulsante senza link
- **WHEN** la bozza ha un pulsante senza link
- **THEN** "Pubblica" è disattivato e il controllo porta al pulsante da sistemare

### Requirement: Pagine nuove
Il direttivo SHALL poter creare una pagina con titolo e indirizzo, sceglierne la posizione nel menu o tenerla fuori
dal menu, ed eliminarla. L'indirizzo SHALL essere di 2-40 lettere minuscole, cifre e trattini e MUST NOT essere uno
degli indirizzi riservati del sito (tra cui `api`, `area`, `uscite`, `foto`, `privacy`, `statuto`, `quiz`, `disdici`,
`conferma-posto`, `mcp` e le pagine di base). Una pagina nuova SHALL essere visibile su `/<indirizzo>` solo dopo la prima
pubblicazione.

#### Scenario: Indirizzo riservato
- **WHEN** il direttivo crea una pagina con indirizzo `area`
- **THEN** la risposta è "Questo indirizzo è già usato dal sito."

#### Scenario: Pagina nel menu
- **WHEN** il direttivo pubblica la pagina "Corso base" con "Mostra nel menu"
- **THEN** la voce "Corso base" compare nel menu principale dopo le voci fisse

### Requirement: Blocchi del sito
Oltre ai blocchi delle pagine delle uscite, le pagine del sito SHALL ammettere i blocchi `intestazione`, `fascia`,
`punti`, `affiancati`, `persone`, `domande`, `convenzioni`, `contatti`, `invito`, `automatico` (prossima uscita,
uscite successive, ultima escursione, numeri della comunità) e `donazione` (intestatario, IBAN e causale per donare,
change sostienici-donazioni). I blocchi automatici SHALL mostrare i dati attuali del database.

#### Scenario: Prossima uscita automatica
- **WHEN** la home contiene il blocco automatico "prossima uscita" e il direttivo pubblica una nuova uscita più vicina
- **THEN** la home mostra la nuova uscita senza che nessuno modifichi la pagina

#### Scenario: Membro del direttivo senza foto
- **WHEN** una persona del blocco "Persone" non ha la foto
- **THEN** la scheda mostra le iniziali del nome

#### Scenario: Blocco donazione in un'altra pagina
- **WHEN** il direttivo aggiunge il blocco "Donazione" alla pagina Associazione e la pubblica
- **THEN** la pagina Associazione mostra intestatario, IBAN e causale con i pulsanti per copiarli

### Requirement: Contenuto sicuro dei blocchi del sito
Il server SHALL scartare tipi di blocco sconosciuti, limitare lunghezze e numero di elementi, accettare foto solo da
`/foto/` o `/img/` del sito e link solo `https://`, `mailto:`, `tel:` o percorsi del sito. Il testo SHALL essere
sempre escapato prima di diventare HTML.

#### Scenario: Video incorporato
- **WHEN** il client invia un blocco con un indirizzo di un video di un altro sito da incorporare
- **THEN** il blocco viene scartato al salvataggio

#### Scenario: Link javascript in un blocco contatti
- **WHEN** un blocco contatti ha il link `javascript:alert(1)`
- **THEN** il link salvato è vuoto

### Requirement: Modifica riservata al direttivo
Le rotte di modifica delle pagine SHALL stare sotto `/api/admin/` e SHALL richiedere il ruolo `direttivo`. Salvare
una bozza SHALL richiedere la versione letta e SHALL rispondere 409 "Qualcun altro ha modificato questa pagina" se
nel frattempo è cambiata. Creazione, pubblicazione ed eliminazione di una pagina SHALL essere scritte nel registro
del direttivo.

#### Scenario: Socio semplice
- **WHEN** un socio con ruolo `socio` chiama `PUT /api/admin/pagine-sito/faq/bozza`
- **THEN** la risposta è 403 "Riservato al direttivo."

#### Scenario: Due persone sulla stessa pagina
- **WHEN** due membri del direttivo hanno aperto la stessa pagina e il secondo salva dopo il primo
- **THEN** il secondo vede "Qualcun altro ha modificato questa pagina" con la scelta di ricaricare, senza sovrascrivere

#### Scenario: Registro
- **WHEN** un membro del direttivo pubblica la pagina Contatti
- **THEN** il registro mostra chi, quando e "pagina pubblicata" con il titolo della pagina

### Requirement: Storico delle versioni
Ogni pubblicazione di una pagina del sito o della pagina di un'uscita SHALL salvare una versione con titolo, blocchi,
autore, data e nota facoltativa, nella stessa operazione della pubblicazione. Alla prima pubblicazione di una pagina
di base SHALL essere salvato prima il contenuto predefinito come versione "Contenuto originale del sito". Lo storico
SHALL essere visibile solo al direttivo, dalla più recente.

#### Scenario: Pubblicazione con nota
- **WHEN** un membro del direttivo pubblica la pagina Associazione con la nota "Nuovo direttivo"
- **THEN** lo storico mostra in cima la versione con il suo nome, la data e la nota "Nuovo direttivo"

#### Scenario: Socio semplice
- **WHEN** un socio con ruolo `socio` chiama `GET /api/admin/pagine-sito/associazione/versioni`
- **THEN** la risposta è 403 "Riservato al direttivo."

### Requirement: Confronto e ripristino
Il direttivo SHALL poter vedere l'anteprima di una versione e il confronto con la versione pubblicata, con i blocchi
aggiunti, tolti, spostati e cambiati evidenziati. "Ripristina" SHALL copiare i blocchi della versione nella bozza
senza pubblicarli e senza cancellare le versioni successive, e SHALL essere scritto nel registro del direttivo.

#### Scenario: Ripristino dopo un errore
- **WHEN** un membro del direttivo ripristina la versione di ieri della pagina FAQ
- **THEN** la bozza contiene le FAQ di ieri, i visitatori vedono ancora la versione pubblicata e il registro mostra
  "versione ripristinata"

#### Scenario: Confronto
- **WHEN** il direttivo confronta una versione in cui una domanda era diversa
- **THEN** quella domanda è segnata come cambiata con il testo prima e dopo

### Requirement: Avviso di modifica in corso
Aprendo una pagina che un altro membro del direttivo ha salvato negli ultimi 5 minuti, l'editor SHALL mostrare chi
la sta modificando e da quanto, senza impedire di continuare.

#### Scenario: Due persone sulla stessa pagina
- **WHEN** Mattia ha salvato la bozza della home 2 minuti fa e Matteo apre la home nell'editor
- **THEN** Matteo vede "Mattia sta modificando questa pagina (2 minuti fa)"

### Requirement: Conservazione delle versioni
La pulizia giornaliera SHALL cancellare le versioni più vecchie di 24 mesi tenendo sempre le ultime 10 di ogni
pagina. Le versioni di un'uscita o di una pagina eliminata SHALL essere cancellate con lei.

#### Scenario: Pagina modificata di rado
- **WHEN** una pagina ha solo 4 versioni, tutte più vecchie di 24 mesi
- **THEN** la pulizia non le cancella

### Requirement: Salvataggi dell'editor in fila
Nell'editor delle pagine il salvataggio automatico e quello di Pubblica SHALL partire uno dopo l'altro, così che due salvataggi insieme non diano un falso avviso di modifica da parte di qualcun altro. Ctrl+Z e Ctrl+Y in un campo fuori dalla tela MUST NOT annullare o ripetere le modifiche ai blocchi.

#### Scenario: Pubblica durante l'autosalvataggio
- **WHEN** il direttivo preme Pubblica mentre parte il salvataggio automatico
- **THEN** i salvataggi vanno in fila e non compare l'avviso di conflitto

### Requirement: Pulsanti dei blocchi verso il server
I pulsanti dei blocchi che puntano a `/foto`, `/api`, `/quiz` o a un file SHALL aprire l'indirizzo con una navigazione completa, come i link nel testo.

#### Scenario: Pulsante verso il quiz
- **WHEN** un visitatore tocca un pulsante di un blocco che porta a `/quiz`
- **THEN** si apre il quiz e non "Pagina non trovata"

### Requirement: Bozza di un altro al sicuro
Salvare, pubblicare, scartare e tornare al contenuto originale MUST NOT coprire una bozza salvata intanto da un'altra persona.
Lo stesso salvataggio o la stessa pubblicazione ripetuti SHALL andare a buon fine senza doppioni nello storico.

#### Scenario: Risposta persa
- **WHEN** un salvataggio arriva al server ma la risposta si perde, e l'editor riprova
- **THEN** il secondo tentativo risponde "salvato" e non compare l'avviso di un'altra persona

#### Scenario: Scarta sul lavoro di un altro
- **WHEN** una persona scarta le modifiche dopo che un'altra ha salvato la bozza
- **THEN** la bozza resta e compare l'avviso di ricaricare la pagina
