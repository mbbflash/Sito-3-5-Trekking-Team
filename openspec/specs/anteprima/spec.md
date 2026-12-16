# anteprima Specification

## Purpose

Fornire una versione dimostrativa del sito con dati finti, sempre allineata al codice di produzione, da mostrare al direttivo e da usare per provare le modifiche senza backend.

## Requirements

### Requirement: Anteprima generata dal codice
Il progetto SHALL produrre con un comando di build una versione dimostrativa del sito che usa lo stesso codice dell'interfaccia di produzione e un server finto in memoria con dati di esempio. L'anteprima SHALL funzionare senza Worker, database o connessione al backend e SHALL NOT salvare nulla in modo permanente.

#### Scenario: Nuova schermata
- **WHEN** viene aggiunta o modificata una schermata del sito
- **THEN** la modifica compare anche nell'anteprima al build successivo senza lavoro aggiuntivo

#### Scenario: Ricarica
- **WHEN** si ricarica l'anteprima dopo aver creato un'uscita di prova
- **THEN** i dati tornano quelli di esempio iniziali

### Requirement: Accesso dimostrativo
L'anteprima SHALL mostrare un avviso permanente che si tratta di dati di esempio e SHALL offrire un account del direttivo dimostrativo (`demo@trequinti.it` / `sentieri`) per esplorare area soci e pannello.

#### Scenario: Login dimostrativo
- **WHEN** si accede all'area soci dell'anteprima con l'account dimostrativo
- **THEN** si vedono area soci e pannello direttivo con dati di esempio

### Requirement: Nessun service worker nell'anteprima
L'anteprima SHALL NOT registrare il service worker, per non interferire con la PWA di produzione.

#### Scenario: Apertura dell'anteprima
- **WHEN** si apre l'anteprima
- **THEN** nessun service worker viene registrato

### Requirement: Server finto allineato alle API
Ogni API `/api/...` del Worker SHALL avere una risposta nel server finto dell'anteprima, salvo quelle escluse con un
motivo scritto (oggi il quiz della serata). Un test SHALL fallire, con l'elenco delle API mancanti, quando una manca.

#### Scenario: API nuova dimenticata
- **WHEN** una PR aggiunge una rotta `/api/...` al Worker senza la risposta finta
- **THEN** `npm run check` fallisce e nomina la rotta da aggiungere a `src/app/anteprima/server.ts`

### Requirement: Anteprime delle PR chiuse cancellate
Il workflow Anteprima SHALL cancellare la Worker Preview `pr-<numero>` di una PR quando la PR viene chiusa e, prima di pubblicare l'anteprima di una PR, SHALL cancellare le Preview delle PR non più aperte, così da non superare il limite di namespace di Durable Object del piano gratuito. Un errore della pulizia MUST NOT impedire la pubblicazione dell'anteprima.

#### Scenario: PR unita
- **WHEN** una PR viene unita o chiusa
- **THEN** la sua anteprima `pr-<numero>` viene cancellata da Cloudflare

#### Scenario: Anteprime vecchie
- **WHEN** parte l'anteprima di una PR e su Cloudflare restano le anteprime di PR già chiuse
- **THEN** quelle anteprime vengono cancellate prima di pubblicare, e le anteprime delle PR aperte restano

#### Scenario: Pulizia non riuscita
- **WHEN** l'API di Cloudflare rifiuta la cancellazione
- **THEN** il motivo compare nel log e l'anteprima della PR viene pubblicata lo stesso
