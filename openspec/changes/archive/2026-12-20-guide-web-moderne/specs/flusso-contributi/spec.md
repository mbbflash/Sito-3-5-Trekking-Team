## ADDED Requirements

### Requirement: Guide web moderne per il codice del browser
La repo SHALL includere le guide Modern Web Guidance in `.claude/skills/modern-web-guidance/`, con un indice per
cercarle, il testo della licenza e una nota di provenienza. Ogni modifica che cambia codice eseguito nel browser
(`src/app/`, `src/quiz/`, le pagine HTML, `public/manifest.webmanifest`) MUST passare dalla consultazione delle guide
pertinenti prima di scrivere il codice, salvo i refusi, e SHALL riportarne l'esito nel modello della PR.

#### Scenario: Change che tocca il frontend
- **WHEN** un assistente AI prepara una change che cambia un componente in `src/app/`
- **THEN** cerca nell'indice le guide pertinenti, le legge, le cita in `design.md` della change, scrive il codice seguendole e nella sezione "Guide web moderne" della PR elenca le guide usate

#### Scenario: Nessuna guida pertinente
- **WHEN** la ricerca nell'indice non trova guide legate alla modifica
- **THEN** la sezione della PR lo dice in una riga e il lavoro prosegue

#### Scenario: PR senza codice del browser
- **WHEN** una PR cambia solo il Worker, i test delle API o la documentazione
- **THEN** la consultazione non serve e la sezione della PR lo dice in una riga

### Requirement: Precedenze e supporto dei browser per le guide web moderne
`DESIGN.md` MUST prevalere sulle guide web moderne per la grafica e `AGENTS.md` per sicurezza, dipendenze e zone
sensibili. Le funzioni del browser non ancora "Baseline Widely available" SHALL essere usate solo con l'alternativa
indicata dalla guida o come miglioramento progressivo.

#### Scenario: Funzione non ancora disponibile in tutti i browser
- **WHEN** una guida propone una funzione che non è "Baseline Widely available"
- **THEN** l'assistente la usa solo con l'alternativa indicata dalla guida o come miglioramento progressivo, e una libreria di supporto (polyfill) entra solo con una change che aggiunge la dipendenza

#### Scenario: Guida in contrasto con DESIGN.md
- **WHEN** una guida suggerisce un aspetto grafico che `DESIGN.md` esclude
- **THEN** l'assistente segue `DESIGN.md` e lo segnala alla persona

### Requirement: Guide web moderne senza codice eseguibile né telemetria
La skill delle guide web moderne MUST NOT contenere script eseguibili, hook o comandi che scaricano codice o mandano
dati a terzi. Gli assistenti MUST NOT usare il comando `npx modern-web-guidance` sulla repo e SHALL cercare e leggere
le guide dai file della cartella.

#### Scenario: Ricerca di una guida
- **WHEN** un assistente cerca come fare un elemento dell'interfaccia, per esempio una finestra di conferma
- **THEN** cerca nell'`INDICE.md` della skill e apre il file della guida in `guides/`, senza lanciare comandi esterni

#### Scenario: Aggiornamento delle guide
- **WHEN** qualcuno aggiorna le guide da una versione nuova del progetto originale
- **THEN** ricopia solo `guides/`, rigenera `INDICE.md`, aggiorna versione e data in `PROVENIENZA.md`, rilegge le differenze e lascia fuori script, dati di ricerca e telemetria
