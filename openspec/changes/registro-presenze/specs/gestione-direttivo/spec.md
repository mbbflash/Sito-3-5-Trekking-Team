## RENAMED Requirements

- FROM: `### Requirement: Conferma e nota del direttivo sugli iscritti`
- TO: `### Requirement: Presenze e nota del direttivo sugli iscritti`

## MODIFIED Requirements

### Requirement: Iscritti a un'uscita
Il direttivo SHALL poter vedere gli iscritti di un'uscita (soci e ospiti, con contatti, auto, posti, note, uscite fatte e, per i soci, stato della tessera), eliminare singole iscrizioni e scaricare l'elenco in CSV (separatore `;`, BOM UTF-8) con le colonne Presente, Nota direttivo e Stato.

#### Scenario: Esportazione
- **WHEN** il direttivo preme "Scarica CSV"
- **THEN** scarica `iscritti-<data>.csv` apribile in Excel, con presenze e note del direttivo

### Requirement: Presenze e nota del direttivo sugli iscritti
Dal giorno dell'uscita in poi ogni iscritto valido (non in coda, non disdetto) SHALL avere un interruttore "Presente", acceso finché il direttivo non lo spegne; un assente resta in elenco con la riga attenuata e l'etichetta "assente". Prima di quel giorno il sistema SHALL rifiutare di segnare presenze. Il direttivo SHALL poter scrivere una nota su ogni iscritto. Presenze e note SHALL essere condivise nel direttivo, finire nel registro con chi e quando e SHALL NOT essere mostrate al socio.

#### Scenario: Conferma condivisa
- **WHEN** il giorno dopo l'uscita un membro del direttivo spegne "Presente" su un iscritto
- **THEN** la riga diventa grigia con l'etichetta "assente", il conteggio scende di uno e gli altri membri del direttivo lo vedono assente alla prossima apertura, con chi e quando nel registro

#### Scenario: Uscita non ancora fatta
- **WHEN** il direttivo apre gli iscritti di un'uscita di domani
- **THEN** non vede la colonna Presente né la barra del registro presenze

#### Scenario: Dati salvati prima del registro presenze
- **WHEN** un'uscita passata aveva 3 iscritti confermati su 10 con la vecchia spunta "Confermato"
- **THEN** dopo l'aggiornamento risultano 3 presenti e 7 assenti, l'uscita risulta controllata e nessun conteggio di uscite fatte cambia

### Requirement: Uscite fatte di ogni iscritto
L'elenco iscritti SHALL mostrare accanto a ogni iscritto il numero di uscite fatte: uscite passate, non rimandate né annullate, senza coda né disdetta e senza essere stato segnato assente. Per gli ospiti il conteggio SHALL usare l'email sulle iscrizioni ancora conservate.

#### Scenario: Doppia iscrizione alla stessa uscita
- **WHEN** un ospite risulta iscritto due volte alla stessa uscita con la stessa email
- **THEN** quell'uscita conta una volta sola

#### Scenario: Assente
- **WHEN** il direttivo segna assente un socio in un'uscita passata
- **THEN** quell'uscita non conta più tra le sue uscite fatte, né per il direttivo né nella sua area soci

## ADDED Requirements

### Requirement: Barra del registro presenze
Dal giorno dell'uscita, sopra l'elenco iscritti SHALL esserci il numero di presenti sugli iscritti validi, il pulsante "Tutti presenti", che dopo conferma riporta presenti tutti gli assenti, e il pulsante "Presenze a posto", che registra chi ha controllato e quando e lo mostra al suo posto. Le presenze SHALL restare modificabili anche dopo.

#### Scenario: C'erano tutti
- **WHEN** il direttivo apre il registro di un'uscita di ieri e preme "Presenze a posto" senza spegnere nulla
- **THEN** tutti gli iscritti validi risultano presenti e la barra dice chi ha segnato le presenze e quando

#### Scenario: Tutti presenti dopo un errore
- **WHEN** il direttivo ha segnato per sbaglio tre assenti e preme "Tutti presenti" confermando
- **THEN** i tre tornano presenti

### Requirement: Promemoria delle presenze al direttivo
Con la funzione `promemoria_presenze` accesa e l'email configurata, dalle 9 (ora italiana) del giorno dopo un'uscita pubblicata, non rimandata né annullata, con almeno un iscritto valido e presenze non ancora a posto, il sistema SHALL mandare a ogni membro attivo del direttivo una sola email con titolo, data e numero di iscritti delle uscite da controllare e il link al registro presenze. L'email SHALL NOT contenere nomi di soci o ospiti. Ogni uscita SHALL avere il promemoria una volta sola.

#### Scenario: Mattina dopo l'uscita
- **WHEN** domenica c'è stata un'uscita con 14 iscritti e lunedì alle 9 nessuno ha ancora premuto "Presenze a posto"
- **THEN** ogni membro attivo del direttivo riceve un'email "Chi c'era?" con il link al registro di quell'uscita, e alle 10 non ne parte un'altra

#### Scenario: Già controllata
- **WHEN** un membro del direttivo ha premuto "Presenze a posto" la sera stessa dell'uscita
- **THEN** la mattina dopo non parte nessun promemoria e l'uscita non compare in "Presenze da segnare"

#### Scenario: Link dall'email
- **WHEN** un membro del direttivo apre il link dell'email
- **THEN** dopo l'accesso vede la scheda Uscite con la finestra degli iscritti di quell'uscita già aperta

### Requirement: Presenze da segnare
Con la funzione `promemoria_presenze` accesa, la scheda Uscite del direttivo SHALL mostrare la card "Presenze da segnare" con le uscite di oggi, dalla mattina, e degli ultimi 14 giorni nelle condizioni del promemoria, quelle di oggi in cima con "Oggi", ciascuna con il pulsante "Segna le presenze" che apre il registro. Con la funzione spenta non partono promemoria e la card SHALL NOT comparire; il registro presenze resta.

#### Scenario: Uscita in attesa
- **WHEN** un'uscita di tre giorni fa non ha ancora le presenze a posto
- **THEN** compare nella card e "Segna le presenze" apre la sua finestra iscritti

#### Scenario: Al punto di ritrovo
- **WHEN** la mattina dell'uscita un membro del direttivo apre la scheda Uscite dal telefono
- **THEN** l'uscita del giorno compare in cima alla card con "Oggi" e "Segna le presenze" apre il registro; se preme "Presenze a posto" il giorno dopo non parte il promemoria

#### Scenario: Funzione spenta
- **WHEN** il direttivo spegne "Promemoria presenze dopo l'uscita" nelle Funzioni del sito
- **THEN** non partono email e la card "Presenze da segnare" non compare, mentre il registro presenze resta
