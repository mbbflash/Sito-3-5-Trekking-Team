# flusso-contributi Specification

## Purpose

Regole con cui chiunque, persona o assistente AI, propone, verifica, pubblica e registra una modifica alla repo, senza livelli di approvazione e con controlli automatici.

## Requirements

### Requirement: Modifiche solo tramite pull request
Ogni modifica a `main` SHALL arrivare da una pull request unita con squash merge, così che ogni PR diventi un solo commit con il titolo della PR. Nessuna PR SHALL richiedere review o approvazione di altre persone: l'autore SHALL poter fare il merge da solo appena i controlli della CI sono verdi. La repo SHALL NOT contenere un file CODEOWNERS che renda obbligatoria una review.

#### Scenario: Merge in autonomia
- **WHEN** un contributor apre una PR e la CI è verde
- **THEN** può fare il merge da solo, senza attendere nessuno

#### Scenario: CI rossa
- **WHEN** uno dei controlli della CI fallisce
- **THEN** la PR non va unita finché il problema non è corretto

### Requirement: Merge fatto dall'autore
Chi apre una PR, persona o assistente AI, SHALL farne il merge senza attendere nessuno appena la CI è verde, dopo
aver aggiornato il branch da `main` e riverificato se `main` ha cambiato codice (file diversi da `*.md`, `docs/` e
`openspec/`), e SHALL cancellare il branch dopo il merge. AGENTS.md, CLAUDE.md, CONTRIBUTING.md e PREREQUISITI.md
SHALL riportare la procedura con i comandi `gh`.

#### Scenario: Assistente AI con CI verde
- **WHEN** un assistente AI ha aperto una PR e tutti i controlli sono verdi
- **THEN** fa squash merge e cancella il branch, salvo che la persona gli abbia chiesto di aspettare

#### Scenario: Main cambiato mentre la PR era aperta
- **WHEN** i controlli sono verdi ma `main` ha ricevuto commit che cambiano codice
- **THEN** l'autore unisce `main` nel branch, rilancia `npm run check`, fa push e fa il merge solo quando la nuova CI è verde

#### Scenario: Main cambiato solo nei documenti
- **WHEN** i controlli sono verdi e `main` ha ricevuto solo commit di file `*.md`, `docs/` o `openspec/`
- **THEN** l'autore fa il merge senza aggiornare il branch, e lo aggiorna solo se GitHub segnala un conflitto

### Requirement: Proposta OpenSpec auto-approvata
Ogni nuova feature o modifica di comportamento SHALL avere una change OpenSpec prima del codice, creata con
`/openspec-propose` dopo la fase di explore. La change SHALL essere considerata approvata dal suo autore e SHALL NOT
richiedere l'approvazione del direttivo o di altri.

#### Scenario: Nuova funzione proposta da un contributor
- **WHEN** un contributor vuole aggiungere una funzione
- **THEN** parte da explore, poi crea la change, la valida con `npm run spec:validate` e procede con il codice senza attendere approvazioni

### Requirement: Anteprima per ogni pull request
Per ogni PR da un branch della repo che cambia codice (non solo `*.md`, `docs/` o `openspec/`), un workflow SHALL
pubblicare la PR come Worker Preview `pr-<numero>` del Worker `tre-quinti-trekking-anteprima`, con D1 e R2 separati
dalla produzione e solo dati finti, all'indirizzo stabile
`pr-<numero>-tre-quinti-trekking-anteprima.<sottodominio>.workers.dev`, e SHALL scrivere o aggiornare nella PR un
commento con l'indirizzo. L'anteprima SHALL funzionare anche se il Worker contiene Durable Object.

#### Scenario: Nuovo push su una PR
- **WHEN** un contributor fa push su una PR aperta che cambia codice
- **THEN** l'anteprima si aggiorna allo stesso indirizzo e il commento nella PR riporta il link

#### Scenario: Worker con Durable Object
- **WHEN** il Worker contiene un Durable Object (per esempio le partite del quiz)
- **THEN** l'anteprima della PR ha comunque il suo indirizzo, con un Durable Object separato da quello delle altre PR

#### Scenario: PR di soli documenti
- **WHEN** una PR cambia solo file `*.md`, `docs/` o `openspec/`
- **THEN** nessuna anteprima viene pubblicata, perché il sito non cambia

#### Scenario: Anteprima non ancora configurata
- **WHEN** mancano i secret Cloudflare o l'id del database di anteprima
- **THEN** il job termina senza errore con un avviso che spiega cosa configurare

#### Scenario: PR da fork
- **WHEN** la PR arriva da un fork
- **THEN** nessuna anteprima viene pubblicata e nessun secret viene esposto

### Requirement: Registro dei cambiamenti
A ogni push su `main` un workflow SHALL rigenerare `REGISTRO.md` sul branch `registro` con, per ogni commit di `main` dal più recente: data, titolo, autore, numero della PR se presente, concetto principale preso dalla sezione "Cosa cambia" della PR, righe aggiunte e tolte e file toccati, escluso `package-lock.json`, più il totale complessivo.

#### Scenario: Merge di una PR
- **WHEN** una PR viene unita in `main`
- **THEN** entro pochi minuti `REGISTRO.md` sul branch `registro` contiene una voce per quella PR con le righe aggiunte e tolte

### Requirement: Guardrail per gli assistenti AI
AGENTS.md SHALL elencare le regole che un assistente AI MUST seguire: lavorare su un branch, scrivere la change OpenSpec prima del codice, non modificare schema del database, login, permessi, segreti, workflow GitHub o configurazione Cloudflare se la change non lo dice esplicitamente, eseguire `npm run check` prima di aprire una PR, non committare mai segreti, non fare push diretti su `main`.

#### Scenario: Richiesta che tocca una zona sensibile
- **WHEN** un contributor chiede all'assistente una modifica che cambia lo schema del database senza una change che lo preveda
- **THEN** l'assistente si ferma, lo spiega e propone prima la change

### Requirement: Segreti
I segreti SHALL stare solo nei secret di Cloudflare (`wrangler secret put`) e di GitHub Actions, mai nel codice, nei file di configurazione o nel devcontainer. Il token Cloudflare usato dalla CI SHALL avere solo i permessi necessari alle anteprime.

#### Scenario: Segreto incollato nel codice
- **WHEN** una PR contiene un token o una password
- **THEN** la PR va chiusa, il segreto va considerato compromesso e ruotato subito

### Requirement: Ambiente pronto all'uso
La repo SHALL includere una configurazione devcontainer che apra in GitHub Codespaces un ambiente con Node 22, dipendenze installate e database locale pronto, senza installare nulla sul proprio computer.

#### Scenario: Primo avvio in Codespaces
- **WHEN** un contributor apre la repo in Codespaces
- **THEN** può lanciare `npm run dev` senza altri passaggi

### Requirement: Versioni e lockfile allineati
Il progetto SHALL fissare Node.js 24 e npm 11 in `.nvmrc`, nel campo `engines` di `package.json`, nella CI e nel devcontainer, con `engine-strict=true` in `.npmrc` così che versioni diverse fermino l'installazione. La CI SHALL ricalcolare `package-lock.json` con npm 11 e fallire se non coincide con quello della PR. `PREREQUISITI.md` SHALL descrivere versioni, installazione, regole sul lockfile e controlli da eseguire a inizio sessione, e AGENTS.md, CLAUDE.md e CONTRIBUTING.md SHALL rimandarvi.

#### Scenario: Lockfile riscritto da un npm diverso
- **WHEN** una PR contiene un `package-lock.json` scritto da npm 10
- **THEN** il controllo "Lockfile coerente" della CI fallisce e indica come correggere

#### Scenario: Versione di npm sbagliata in locale
- **WHEN** un contributor lancia `npm ci` con npm 10
- **THEN** npm si ferma con un errore di versione invece di installare

### Requirement: README allineato alla realtà
`README.md` SHALL descrivere lo stato attuale del sito: stack, ambienti e indirizzi, struttura, comandi e pubblicazione. Ogni PR che cambia uno di questi aspetti SHALL aggiornare il README nella stessa PR. Un workflow SHALL lasciare un avviso non bloccante nella PR quando cambiano gli `scripts` di `package.json`, `wrangler.jsonc`, i workflow, `.nvmrc` o `schema.sql` senza modifiche a `README.md`.

#### Scenario: Nuovo comando senza README
- **WHEN** una PR aggiunge uno script in `package.json` e non tocca `README.md`
- **THEN** nella PR compare un commento che chiede di verificare e aggiornare il README

#### Scenario: README aggiornato dopo l'avviso
- **WHEN** l'autore aggiorna `README.md` nella stessa PR
- **THEN** il commento viene aggiornato per dire che il controllo è a posto

### Requirement: Dati di prova con date relative
I dati di prova in `seed.sql` SHALL contenere almeno un'uscita futura con iscrizioni aperte qualunque sia il giorno in
cui vengono caricati, calcolando le date dal giorno del caricamento. I test SHALL NOT dipendere da date fisse che
scadono.

#### Scenario: Database locale creato oggi
- **WHEN** qualcuno esegue `npm run db:local` in un giorno qualsiasi
- **THEN** il database ha la "Cena di fine anno" nei prossimi cinque giorni con le iscrizioni aperte

#### Scenario: Test dell'iscrizione dell'ospite
- **WHEN** girano i test end-to-end
- **THEN** il test dell'iscrizione alla cena viene eseguito, senza essere saltato

### Requirement: Esito CI come controllo unico
Un job finale "Esito CI" SHALL comparire su ogni run della CI, SHALL essere rosso se un job è rosso o annullato e verde
altrimenti (i job saltati su una PR di soli documenti o sul push di `main` contano come ok), e SHALL essere l'unico
controllo da richiedere nella protezione di `main`.

#### Scenario: Esito sempre presente
- **WHEN** su una PR i test vengono saltati perché cambiano solo documenti
- **THEN** il controllo "Esito CI" compare comunque e nessun controllo risulta mancante

### Requirement: Skill di design per gli assistenti AI
La repo SHALL includere una sola skill di design per gli assistenti AI, Impeccable, in `.claude/skills/impeccable/`,
con il testo della sua licenza e una nota di provenienza, e AGENTS.md SHALL dire quando usarla. La skill MUST far
prevalere `DESIGN.md` sulle proprie indicazioni e MUST lavorare solo come rifinitura dell'identità attuale.

#### Scenario: Revisione grafica di una pagina
- **WHEN** una persona chiede all'assistente di rivedere la grafica di una pagina
- **THEN** l'assistente usa la skill (`critique` o `audit`), legge `DESIGN.md` e restituisce un elenco di miglioramenti senza modificare il codice

#### Scenario: Consiglio della skill in contrasto con DESIGN.md
- **WHEN** la skill suggerisce qualcosa che `DESIGN.md` esclude, per esempio una modalità scura o un'animazione d'ingresso
- **THEN** l'assistente segue `DESIGN.md` e lo segnala alla persona

### Requirement: Skill di design senza codice eseguibile
La skill di design MUST NOT contenere script eseguibili o hook che partono da soli. Ogni modifica grafica proposta con
la skill SHALL seguire le stesse regole delle altre modifiche (change OpenSpec, branch, PR).

#### Scenario: Ritocco grafico approvato
- **WHEN** la persona approva uno dei miglioramenti proposti
- **THEN** l'assistente apre una change OpenSpec, lavora su un branch e porta la PR al merge con `npm run check` verde

#### Scenario: Aggiornamento della skill
- **WHEN** qualcuno aggiorna la skill da una versione nuova del progetto originale
- **THEN** ricopia solo `SKILL.md` e `reference/`, rimette la sezione "Regole di questo progetto" e lascia fuori script e hook

### Requirement: Revisione di design obbligatoria per l'interfaccia
Ogni PR che cambia file dell'interfaccia (`src/app/`, `src/quiz/`, `index.html`, `quiz.html`, `anteprima.html`,
`public/img/`) MUST includere una revisione con `critique` e `audit` della skill Impeccable sulle schermate toccate,
salvo le correzioni di refusi, e SHALL riportarne l'esito nel modello della PR.

#### Scenario: PR che tocca l'interfaccia
- **WHEN** un assistente AI prepara una PR che cambia un file in `src/app/`
- **THEN** prima della PR fa `critique` e `audit` di Impeccable sulle schermate toccate, da telefono e da computer, in tema chiaro e scuro, corregge i problemi P0 e P1 legati alla modifica e riporta l'esito nella sezione "Revisione di design (Impeccable)" della PR

#### Scenario: PR senza interfaccia
- **WHEN** una PR cambia solo il Worker, i test delle API o la documentazione
- **THEN** la revisione con Impeccable non serve e la sezione della PR lo dice in una riga

### Requirement: Explore prima di ogni change
Ogni change OpenSpec SHALL partire da una fase di explore (`/openspec-explore`), in cui si ragiona sull'idea, si
leggono il codice e le spec coinvolte e si confrontano le alternative senza creare file né scrivere codice.
README.md, AGENTS.md e CONTRIBUTING.md SHALL descrivere explore come primo passo del flusso.

#### Scenario: Assistente AI che riceve una richiesta nuova
- **WHEN** una persona chiede a un assistente AI una nuova funzione
- **THEN** l'assistente avvia prima `/openspec-explore`, chiarisce l'idea con la persona e solo dopo scrive la change con `/openspec-propose`

#### Scenario: Richiesta già chiara
- **WHEN** la persona descrive una modifica piccola e già precisa
- **THEN** l'explore può essere breve ma non si salta, e la change si crea solo dopo

### Requirement: CI veloce in parallelo
Su ogni PR la CI SHALL eseguire in parallelo, dopo un controllo dei file cambiati, i controlli statici, i test API e i
test end-to-end divisi in più parti. Sulle PR di soli documenti (`*.md`, `docs/`, `openspec/`) SHALL eseguire solo
lockfile, lint e spec. Quando il codice cambia nessun test SHALL essere saltato. Sul push di `main` SHALL NOT rifare
controlli o test, e un push nuovo su una PR SHALL annullare la run precedente della stessa PR.

#### Scenario: PR di codice tutta verde
- **WHEN** una PR che cambia codice passa controlli statici, test API e tutte le parti dei test end-to-end
- **THEN** "Esito CI" è verde e l'autore può fare il merge

#### Scenario: Una parte rossa
- **WHEN** fallisce un controllo statico, un test API o una parte dei test end-to-end
- **THEN** gli altri job finiscono comunque e "Esito CI" è rosso

#### Scenario: PR di soli documenti
- **WHEN** una PR cambia solo file `*.md`, `docs/` o `openspec/`
- **THEN** girano solo lockfile, lint e spec, i test risultano saltati e "Esito CI" è verde se quei controlli lo sono

#### Scenario: Merge su main
- **WHEN** una PR viene unita su `main`
- **THEN** sul nuovo commit di `main` compare "Esito CI" verde senza rifare controlli e test

### Requirement: Migrazioni del database
Ogni cambio di schema SHALL essere scritto sia in `schema.sql` sia in un file nuovo di `migrations/`, numerato
`NNNN_nome.sql` in sequenza, senza SQL da lanciare a mano. Una migrazione già su `main` SHALL NOT essere modificata.
La CI SHALL verificare che le migrazioni applicate in ordine diano lo stesso schema di `schema.sql`.

#### Scenario: Schema cambiato senza migrazione
- **WHEN** una PR aggiunge una colonna in `schema.sql` senza un file in `migrations/`
- **THEN** il test delle migrazioni fallisce e la CI è rossa

#### Scenario: Database nuovo
- **WHEN** si applicano le migrazioni a un database D1 vuoto
- **THEN** si ottiene lo schema completo descritto da `schema.sql`

### Requirement: Migrazioni dell'anteprima
Il workflow Anteprima SHALL applicare le migrazioni non ancora applicate al database di anteprima a ogni push su
`main`, e SHALL NOT applicarle dalle PR, perché il database di anteprima è condiviso. Le migrazioni SHALL usare una chiave
dedicata al database, letta da un ambiente GitHub limitato a `main`.

#### Scenario: Merge di una migrazione
- **WHEN** una PR con una migrazione nuova viene unita a `main`
- **THEN** il workflow Anteprima la applica una volta al database di anteprima, senza intervento a mano

#### Scenario: PR con una migrazione
- **WHEN** una PR aggiunge una migrazione
- **THEN** l'anteprima della PR non la applica e il database di anteprima resta com'era fino al merge

#### Scenario: Chiave del database mancante
- **WHEN** il workflow gira su `main` e la chiave del database di anteprima non è configurata
- **THEN** il job fallisce dicendo quale chiave manca e la versione principale dell'anteprima non viene aggiornata

### Requirement: Repo pubblica
AGENTS.md e CONTRIBUTING.md SHALL avvisare che la repo è pubblica: PR, issue, commenti, messaggi di commit e log
delle Actions sono visibili a chiunque, e lì MUST NOT comparire dati dei soci (nomi, email, telefoni, righe dei
fogli), segreti o dettagli interni del direttivo.

#### Scenario: Una PR cita un socio
- **WHEN** un contributor o un assistente AI scrive una PR o un commento su un problema legato a un socio
- **THEN** descrive il caso in modo generico, senza nome, email, telefono o numero di riga del foglio

### Requirement: Segnalazioni di sicurezza
La repo SHALL contenere un `SECURITY.md` che spieghi come segnalare una vulnerabilità in privato dalla scheda
Security, senza aprire una issue pubblica. `docs/contributi-e-segreti.md` SHALL elencare le impostazioni di
sicurezza di GitHub da attivare (secret scanning con push protection, avvisi Dependabot, segnalazione privata delle
vulnerabilità, protezione di `main`).

#### Scenario: Qualcuno trova una falla
- **WHEN** una persona esterna scopre un problema di sicurezza nel sito
- **THEN** trova in `SECURITY.md` come segnalarlo in privato dalla scheda Security della repo

### Requirement: Licenza del codice
Il codice SHALL essere distribuito con licenza MIT (file `LICENSE`). Foto, logo, marchio e testi dell'associazione
SHALL restare con tutti i diritti riservati, e la sezione "Licenza" di `README.md` SHALL dirlo in modo esplicito.
`LICENSE` SHALL contenere solo il testo MIT standard, così GitHub la riconosce e la mostra come "MIT license".

#### Scenario: Qualcuno riusa il codice
- **WHEN** una persona copia il codice del sito per un altro progetto
- **THEN** può farlo mantenendo l'avviso di copyright MIT, ma non può usare foto, logo o testi dell'associazione

### Requirement: Test che provano davvero
Un test che controlla un rifiuto (401, 400, 403) MUST prima dimostrare che senza il motivo del rifiuto l'azione riesce, o controllare il testo dell'errore atteso. I test SHALL applicare lo schema come fa wrangler, svuotare tutte le tabelle tra un test e l'altro e confrontare migrazioni e `schema.sql` anche su vincoli CHECK, indici e trigger. Ogni rotta del Worker SHALL essere chiamata da almeno un test.

#### Scenario: Indice parziale dimenticato in una migrazione
- **WHEN** `schema.sql` ha un indice con `WHERE` e la migrazione lo crea senza
- **THEN** il test delle migrazioni fallisce

#### Scenario: Punto e virgola in un testo dello schema
- **WHEN** `schema.sql` contiene un valore predefinito con un punto e virgola
- **THEN** i test applicano l'istruzione intera

### Requirement: Commenti fedeli al codice
Un commento MUST NOT promettere un controllo, un limite o una garanzia che il codice non dà; chi cambia il comportamento SHALL aggiornare nella stessa PR i commenti che lo descrivono.

#### Scenario: Limite non atomico
- **WHEN** un limite di tentativi legge e scrive con due comandi separati
- **THEN** il commento dice che richieste in parallelo possono superarlo

### Requirement: Impaginazione sorvegliata dai test
I test end-to-end SHALL fare il giro di tutte le schermate dell'anteprima con dati finti (pagine pubbliche, una pagina
evento, area soci, ogni voce del direttivo, editor di una pagina e di un'uscita) a 390 e 1440 px, con le sezioni
chiuse aperte, e MUST fallire se trovano testo a capo lettera per lettera, una griglia con una cella bassa e larga
accanto a una cella alta e stretta, o una pagina più larga dello schermo. Una schermata nuova SHALL essere aggiunta
all'elenco del test nella stessa PR.

#### Scenario: Colonna schiacciata
- **WHEN** una PR mette un elemento in una griglia a due colonne e l'elenco delle pagine finisce nella colonna stretta
- **THEN** il test dell'impaginazione fallisce indicando schermata, larghezza ed elemento, e la CI è rossa

#### Scenario: Impaginazione corretta
- **WHEN** tutte le schermate si impaginano come previsto
- **THEN** il test passa senza segnalazioni

#### Scenario: Schermata nuova
- **WHEN** una PR aggiunge una rotta in `src/app/main.tsx`
- **THEN** la stessa PR aggiunge la schermata all'elenco del test dell'impaginazione

### Requirement: Schermate toccate dalla revisione di design
Le schermate toccate su cui si fa la revisione di design SHALL essere tutte quelle che mostrano un file cambiato dalla
PR (componente o foglio di stile), anche quando la modifica sembra solo testo; per un foglio di stile comune, quelle
che usano le classi cambiate.

#### Scenario: Modifica che sembra solo testo
- **WHEN** una PR aggiunge una riga di testo a un componente che compare in una schermata del direttivo
- **THEN** quella schermata è tra le schermate toccate e si guarda a 390 e 1440 px, in tema chiaro e scuro, come le altre

### Requirement: Permessi provati su tutte le rotte
La CI SHALL avere un test che chiama ogni rotta `/api/*` del Worker: senza sessione ogni rotta che non sta nell'elenco esplicito delle rotte pubbliche MUST rispondere 401, e da socio ogni rotta `/api/admin/*` e `/api/quiz/admin/*` MUST rispondere 403. Una rotta pubblica nuova si aggiunge all'elenco nella stessa PR.

#### Scenario: Rotta nuova senza protezione
- **WHEN** una PR aggiunge una rotta `/api/...` che risponde senza sessione e non è nell'elenco delle pubbliche
- **THEN** il test dei permessi fallisce e la CI è rossa

#### Scenario: Rotta del direttivo aperta ai soci
- **WHEN** una rotta `/api/admin/...` risponde a un socio senza 403
- **THEN** il test dei permessi fallisce

### Requirement: File dell'interfaccia di lunghezza gestibile
Nessun file di `src/app` e `src/quiz` SHALL superare 1.100 righe, escluso il server finto dell'anteprima. Una schermata
che si avvicina al limite SHALL essere divisa in una cartella con un file per scheda o per passo, invece di alzare il
limite.

#### Scenario: Schermata troppo lunga
- **WHEN** una modifica porta un file dell'interfaccia oltre 1.100 righe
- **THEN** i test falliscono e indicano il file

#### Scenario: Pannello del direttivo diviso
- **WHEN** si apre il pannello del direttivo dopo la divisione in `direttivo/`
- **THEN** le schede si vedono e funzionano come prima, e si scaricano ancora in un solo pezzo a parte

### Requirement: Fogli di stile senza regole morte
La grafica del sito SHALL stare in un solo foglio, `src/app/stili.css`, insieme a Tailwind; il tema scuro, l'editor
delle pagine e le schermate caricate a parte MAY avere un foglio loro. Ogni classe e ogni id usati nei selettori dei
fogli di `src/app` e `src/quiz` MUST comparire nel codice, oppure cominciare con un prefisso che il codice compone a
runtime. I test SHALL fallire indicando foglio, riga e selettore quando trovano una regola morta.

#### Scenario: Classe non più usata
- **WHEN** una PR toglie da un componente l'ultima `className` che usava una classe e lascia la sua regola nel foglio
- **THEN** i test falliscono e indicano la regola da togliere

#### Scenario: Classe composta a runtime
- **WHEN** un componente scrive `` `riq-${stile}` `` e il foglio ha la regola `.riq-attenzione`
- **THEN** la regola è considerata viva e i test passano

#### Scenario: Unione senza cambiamenti visibili
- **WHEN** si apre una qualsiasi schermata dell'anteprima dopo l'unione dei fogli
- **THEN** ogni elemento ha gli stessi stili calcolati di prima, in tema chiaro e scuro, da telefono e da computer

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

### Requirement: Revisione delle PR delle skill con pro e contro
La PR di aggiornamento di una skill SHALL riportare le note di rilascio ufficiali e i file aggiunti, cambiati e tolti, e
chi la rivede MUST compilare la sezione "Pro e contro" prima del merge. Una versione maggiore MUST essere unita solo con
la decisione di chi cura la repo; una versione minore può unirla anche un assistente AI a CI verde.

#### Scenario: Revisione di una versione minore
- **WHEN** un assistente AI rivede la PR che porta OpenSpec dalla 2.3.0 alla 2.4.1
- **THEN** legge diff e note di rilascio, scrive cosa migliora e cosa può cambiare per noi nella sezione "Pro e contro", controlla i campanelli d'allarme e, se è tutto pulito e la CI è verde, fa il merge

#### Scenario: Campanello d'allarme
- **WHEN** il diff aggiunge un'istruzione che chiede di scaricare ed eseguire un programma
- **THEN** la PR resta aperta e chi rivede avvisa chi cura la repo

### Requirement: Aggiornamento delle skill senza codice eseguito né telemetria
Il workflow di aggiornamento MUST NOT eseguire gli script di installazione dei pacchetti né il codice delle skill di
Modern Web Guidance e Impeccable, MUST tenere spenta la telemetria e MUST fermarsi se nelle cartelle copiate arriva un
file che non è testo markdown.

#### Scenario: File inatteso nel pacchetto
- **WHEN** la nuova versione di Modern Web Guidance contiene uno script dentro `guides/`
- **THEN** il workflow si ferma con un errore che lo dice e non apre la PR

#### Scenario: Secret mancante
- **WHEN** il secret `GH_SKILL_TOKEN` non è impostato
- **THEN** il workflow si ferma con un errore che spiega come crearlo

### Requirement: Revisione di sicurezza delle PR sensibili
Una PR che tocca login, sessioni, permessi, database, dati dei soci o intestazioni di sicurezza SHALL passare, prima
di essere unita, dalla revisione di una modifica della skill `security-audit`. I difetti introdotti dalla PR MUST essere
corretti prima del merge.

#### Scenario: PR che cambia i permessi
- **WHEN** una PR modifica chi può vedere le schede dei soci
- **THEN** l'autore esegue la revisione in sola lettura, corregge i difetti introdotti e segna nel template che è stata fatta

#### Scenario: PR che cambia solo un testo
- **WHEN** una PR corregge un testo di una pagina pubblica
- **THEN** la revisione di sicurezza non è richiesta

### Requirement: Risultati di sicurezza fuori dalla repo pubblica
Rapporti, baseline, modello di minaccia e file di contesto della skill `security-audit` MUST stare fuori dalla repo. PR,
commit, issue e commenti MUST NOT descrivere una falla non ancora corretta e pubblicata.

#### Scenario: Falla già presente nel sito
- **WHEN** la revisione di una PR trova una falla che era già in `main`
- **THEN** l'assistente la riferisce solo alla persona con cui lavora e nella PR non ne scrive

### Requirement: Audit completo solo su richiesta
Un audit completo SHALL partire solo se una persona lo chiede in modo esplicito e approva numero di agenti, tempo e costo
stimati. MUST NOT essere eseguito contro il sito online né in una sessione con segreti di produzione. L'invio di dati sui
pacchetti a servizi esterni MUST avere un'approvazione propria.

#### Scenario: Richiesta di audit
- **WHEN** una persona chiede l'audit di tutta la repo
- **THEN** l'assistente mostra la stima e aspetta il sì prima di avviare gli agenti

### Requirement: Aggiornamento della skill di sicurezza
Il workflow mensile delle skill SHALL controllare anche `security-audit`, usando la data del commit come versione e la
quarantena di 3 giorni. SHALL copiare solo i tipi di file previsti, script compresi, senza eseguirli, e MUST fermarsi se
ne arriva uno non previsto. Il merge MUST essere deciso da chi cura la repo.

#### Scenario: Script cambiato nella versione nuova
- **WHEN** la versione nuova cambia uno script
- **THEN** la PR lo elenca e dice che il merge lo decide chi cura la repo

#### Scenario: File non previsto
- **WHEN** nella cartella della skill compare un file eseguibile di un altro tipo
- **THEN** il workflow si ferma con un errore e non apre la PR

### Requirement: Skill di Cloudflare per il backend
La repo SHALL includere le skill `workers-best-practices` e `durable-objects` di Cloudflare in `.claude/skills/`, con una
sezione "Regole di questo progetto", la licenza e una nota di provenienza, senza script. Ogni modifica al codice in
`src/worker/` o a `wrangler.jsonc` MUST passare dalla lettura di `workers-best-practices` prima di scrivere il codice, e ogni
modifica a un Durable Object MUST passare anche da `durable-objects`, salvo i refusi. L'esito SHALL stare nel modello della PR.

#### Scenario: Modifica a una rotta del Worker
- **WHEN** un assistente AI cambia una rotta in `src/worker/`
- **THEN** prima legge le parti pertinenti di `workers-best-practices`, poi scrive il codice e nella sezione "Skill Cloudflare (backend)" della PR indica le guide usate

#### Scenario: Modifica al quiz o alle presenze in diretta
- **WHEN** una modifica tocca `PartitaQuiz` o `PresenzeUscita`
- **THEN** l'assistente legge anche `durable-objects`

#### Scenario: PR senza backend
- **WHEN** una PR cambia solo pagine, test o documenti
- **THEN** le due skill non servono e la sezione della PR lo dice

#### Scenario: Collaboratore senza plugin
- **WHEN** una persona senza il plugin Cloudflare, o con un assistente diverso da Claude Code, scarica la repo
- **THEN** trova le due skill già pronte in `.claude/skills/`, senza installare niente

#### Scenario: Consiglio in contrasto con le regole della repo
- **WHEN** una skill di Cloudflare consiglia di cambiare `wrangler.jsonc`, di aggiungere un servizio o di pubblicare da riga di comando
- **THEN** prevale `AGENTS.md` e la modifica si fa solo se una change la prevede

### Requirement: Aggiornamento delle skill di Cloudflare
Il workflow mensile delle skill SHALL controllare anche `workers-best-practices` e `durable-objects`, usando la data del
commit come versione e la quarantena di 3 giorni. SHALL copiare solo `SKILL.md`, le guide in `references/` e la licenza,
tenendo la sezione "Regole di questo progetto", e MUST fermarsi se arriva un file non previsto.

#### Scenario: Guida cambiata
- **WHEN** un commit di più di 3 giorni fa cambia una guida di `durable-objects`
- **THEN** il workflow apre una PR solo per quella skill, con il commit copiato e la data prima della quale non va unita

#### Scenario: Script inatteso
- **WHEN** nella cartella di una delle due skill compare uno script
- **THEN** il workflow si ferma con un errore e non apre la PR

### Requirement: Changelog delle versioni
`CHANGELOG.md` SHALL elencare tutte le versioni pubblicate, dalla più recente, con data, una riga di riassunto e le modifiche
divise in Novità, Correzioni e miglioramenti e Dietro le quinte. Ogni modifica SHALL avere la PR, o il commit se è precedente
alle PR, e il nome GitHub di chi l'ha creata, ricavato dalla PR. Il changelog MUST NOT contenere nomi veri, email, dati dei
soci o dettagli sulle falle di sicurezza corrette.

#### Scenario: Chi ha fatto una funzione
- **WHEN** qualcuno cerca nel changelog una funzione del sito
- **THEN** legge in che versione è uscita, quando, il link alla PR e il nome GitHub di chi l'ha creata

### Requirement: Versioni nel README
Il README SHALL riportare una riga per ogni versione, uguale al changelog, con data, riassunto e autori: le ultime 5 in
vista e le altre in un riquadro chiuso.

#### Scenario: README non aggiornato
- **WHEN** le versioni nel README non coincidono con il changelog
- **THEN** `npm run check` fallisce

### Requirement: Preparazione di una versione
Il comando `npm run versione` SHALL raccogliere le PR con codice unite dall'ultima versione pubblicata e scriverle nel
changelog con titolo e autore. Quando ogni voce è in un gruppo e c'è il riassunto SHALL assegnare il numero: il secondo
sale se c'è almeno una novità, altrimenti sale il terzo. Il primo SHALL salire solo su richiesta esplicita. Le PR normali
MUST NOT toccare il changelog, così non vanno in conflitto tra loro.

#### Scenario: Solo correzioni
- **WHEN** l'ultima versione è la 1.18.3 e le PR nuove sono tutte correzioni
- **THEN** la versione preparata è la 1.18.4

#### Scenario: Almeno una novità
- **WHEN** l'ultima versione è la 1.18.3 e una delle PR nuove è una novità
- **THEN** la versione preparata è la 1.19.0

#### Scenario: PR arrivata nel frattempo
- **WHEN** il comando viene rilanciato dopo il merge di un'altra PR e la versione preparata non è ancora uscita
- **THEN** la PR si aggiunge alla stessa versione e il numero viene ricalcolato

### Requirement: Codice essenziale con Ponytail
La repo SHALL includere `ponytail`, `ponytail-review`, `ponytail-audit` e `ponytail-debt` in `.claude/skills/`, con le nostre
regole, licenza e provenienza, senza hook né script. Gli assistenti AI SHOULD usarle quando scrivono codice e MUST NOT
usarle per saltare passaggi richiesti da `AGENTS.md`. L'uso delle skill MUST NOT essere una condizione per il merge.

#### Scenario: Funzione nuova
- **WHEN** un assistente AI scrive il codice di una change approvata
- **THEN** riusa quello che c'è già nella repo, aggiunge il minimo che serve e alla fine dice cosa ha lasciato fuori

#### Scenario: Contrasto con le regole della repo
- **WHEN** la skill suggerisce di non scrivere un test o di saltare una revisione che `AGENTS.md` richiede
- **THEN** prevale `AGENTS.md`

#### Scenario: Codice esistente più lungo del necessario
- **WHEN** l'assistente nota codice funzionante che si potrebbe accorciare
- **THEN** lo propone alla persona come modifica a parte e non lo cambia da solo

### Requirement: Audit di qualità solo su richiesta
`ponytail-audit` MUST partire solo su richiesta esplicita di una persona. Il suo rapporto MUST restare fuori dalla repo e
MUST NOT sostituire l'audit di sicurezza di `security-audit`.

#### Scenario: Richiesta di audit di qualità
- **WHEN** una persona chiede `/ponytail-audit`
- **THEN** l'assistente legge la repo senza cambiarla e riporta i risultati solo nella chat con la persona

### Requirement: Aggiornamento di Ponytail
Il workflow mensile delle skill SHALL controllare anche Ponytail, usando i tag come versione e la quarantena di 3 giorni.
SHALL aprire una sola PR per le quattro skill, copiando solo i `SKILL.md` e la licenza e tenendo le sezioni "Regole di questo
progetto", e MUST fermarsi se in una delle quattro cartelle arriva un altro file.

#### Scenario: Versione nuova di Ponytail
- **WHEN** il controllo mensile trova una versione di Ponytail più nuova di quella installata e uscita da almeno 3 giorni
- **THEN** apre una PR sola con i file cambiati, l'elenco delle skill lasciate fuori e la data prima della quale non va unita

#### Scenario: Script inatteso in Ponytail
- **WHEN** nella cartella di una delle quattro skill compare uno script
- **THEN** il workflow si ferma con un errore e non apre la PR

### Requirement: Controllo mensile delle skill per gli assistenti
Un workflow SHALL confrontare una volta al mese (il primo venerdì, oltre che a mano) OpenSpec, Impeccable e Modern Web Guidance con l'ultima versione ufficiale
uscita da almeno 3 giorni e, se è più nuova, SHALL aprire o aggiornare una sola PR per skill con i soli file di testo
delle skill (e, per OpenSpec, `package.json` e lockfile). La PR MUST NOT unirsi da sola.

#### Scenario: Versione nuova di una skill
- **WHEN** il controllo del primo venerdì del mese trova Impeccable alla 4.13.19, uscita da più di 3 giorni, e nella repo c'è la 4.13.8
- **THEN** apre una PR che aggiorna `reference/` e `SKILL.md` tenendo la sezione "Regole di questo progetto", con le versioni e l'elenco dei file cambiati, e la CI parte come sulle altre PR

#### Scenario: Esce un'altra versione prima del merge
- **WHEN** c'è già una PR aperta per quella skill ed esce una versione ancora più nuova
- **THEN** il workflow aggiorna la stessa PR invece di aprirne un'altra

#### Scenario: Versione appena uscita
- **WHEN** l'ultima versione è uscita da meno di 3 giorni
- **THEN** il workflow propone la più nuova tra quelle uscite da almeno 3 giorni, oppure nulla

#### Scenario: Nessuna novità
- **WHEN** tutte le skill sono all'ultima versione
- **THEN** il workflow non apre nulla

### Requirement: Peso del sito sorvegliato
Ogni PR che tocca codice SHALL misurare il primo caricamento del frontend. Sopra 180 KB gzip la CI SHALL lasciare
nella PR un commento con il peso della PR e quello di `main`, senza bloccare, e chi ha aperto la PR SHALL aprire una
change di alleggerimento in quella PR o nella successiva. Sopra 200 KB la CI SHALL essere rossa. Il workflow
"Pubblica in produzione" SHALL fare lo stesso controllo prima di applicare le migrazioni e SHALL fermarsi sopra 200 KB.

#### Scenario: PR sopra la soglia
- **WHEN** una PR porta il primo caricamento a 185 KB
- **THEN** la PR riceve il commento "Peso del sito" con 185 KB e il peso di main, e i controlli restano verdi

#### Scenario: PR tornata sotto
- **WHEN** la stessa PR riceve un commit che riporta il peso a 175 KB
- **THEN** il commento si aggiorna dicendo che il peso è tornato sotto la soglia

#### Scenario: PR oltre il limite
- **WHEN** una PR porta il primo caricamento a 205 KB
- **THEN** il controllo "Tipi, lint, spec e build" fallisce e la PR non si può unire

#### Scenario: Pubblicazione troppo pesante
- **WHEN** qualcuno lancia "Pubblica in produzione" e main supera 200 KB
- **THEN** il workflow si ferma prima delle migrazioni e il sito online resta quello di prima

### Requirement: Numero di versione del quiz
Il quiz SHALL avere un numero `x.y.z` suo, scritto in `CHANGELOG.md` nella versione del sito che lo porta online e ricavato dalle
sole voci che iniziano con "Quiz:": il secondo sale con almeno una novità del quiz, altrimenti sale il terzo, il primo solo su
richiesta esplicita. Una versione senza voci del quiz MUST NOT cambiarne il numero.

#### Scenario: Cambia solo il sito
- **WHEN** il quiz è alla 0.1.8 e la versione nuova del sito non ha voci "Quiz:"
- **THEN** il quiz resta alla 0.1.8 con la sua data

#### Scenario: Novità nel quiz
- **WHEN** il quiz è alla 0.1.8 e una voce "Quiz:" è tra le novità
- **THEN** la versione preparata porta il quiz 0.2.0

#### Scenario: Novità solo del sito
- **WHEN** la versione ha una novità del sito e una correzione del quiz
- **THEN** sale il secondo numero del sito e il terzo del quiz

### Requirement: Voci del quiz nel changelog e nel README
`npm run versione` SHALL mettere il prefisso "Quiz:" alle PR nuove che toccano i file del quiz. Il README SHALL riportare la
versione attuale del quiz e l'elenco di quelle precedenti, uguale al changelog.

#### Scenario: PR sul quiz
- **WHEN** una PR nuova cambia un file in `src/quiz/`
- **THEN** la sua voce nel changelog preparato inizia con "Quiz:"

### Requirement: Azioni esterne dei workflow fissate
Ogni azione esterna usata in `.github/workflows/` SHALL essere fissata all'impronta completa del commit, con accanto un
commento che dice la versione. Un aggiornamento SHALL usare versioni uscite da almeno 3 giorni e SHALL passare da una
change, perché i workflow sono una zona sensibile.

#### Scenario: Azione aggiornata
- **WHEN** una PR porta un'azione a una versione nuova
- **THEN** la riga `uses:` contiene l'impronta di 40 caratteri del commit e il commento con la versione, per esempio `# v7.0.1`

#### Scenario: Etichetta al posto dell'impronta
- **WHEN** una riga `uses:` di un'azione esterna indica un'etichetta o un branch, come `@v7` o `@main`
- **THEN** la PR va corretta prima del merge

### Requirement: Programmi esterni lontani dalle chiavi
Il workflow di aggiornamento delle skill SHALL eseguire i programmi esterni in un passaggio senza segreti. Il passaggio che
ha il token MUST girare su un'altra macchina, MUST NOT installare o eseguire codice esterno e MUST rifiutare file fuori
dall'elenco previsto per la skill, dipendenze estranee e chiavi sconosciute nell'intestazione dei `SKILL.md`.

#### Scenario: File inatteso dal primo passaggio
- **WHEN** il lavoro preparato contiene un file fuori dall'elenco, per esempio un workflow
- **THEN** il secondo passaggio si ferma con un errore e la PR non si apre

#### Scenario: Permesso nuovo in una skill
- **WHEN** la versione nuova di una skill aggiunge `hooks` o un permesso in `allowed-tools`
- **THEN** l'aggiornamento si ferma e lo dice

### Requirement: Testi esterni come dati nella PR
Nella PR di aggiornamento di una skill le note di rilascio e ogni altro testo del progetto originale SHALL stare in fondo,
in blocchi che non possono imitare le nostre sezioni. La PR SHALL elencare script e pacchetti npm cambiati e, per le skill
copiate da una repo git, la data prima della quale MUST NOT essere unita.

#### Scenario: Nota di rilascio con caselle già spuntate
- **WHEN** una nota di rilascio contiene titoli e caselle uguali ai nostri
- **THEN** nella PR si vede come testo semplice dentro il suo blocco

### Requirement: Chiavi da cambiare quando un collaboratore lascia
La guida SHALL elencare, secondo gli accessi che la persona aveva, tutte le chiavi da cambiare quando lascia il progetto.

#### Scenario: Collaboratore con accesso in scrittura
- **WHEN** lascia una persona che poteva scrivere sulla repo
- **THEN** la guida indica anche `GH_SKILL_TOKEN`, oltre alle chiavi di Cloudflare
