## MODIFIED Requirements

### Requirement: Indicazioni per i motori di ricerca
Il sito SHALL pubblicare `/robots.txt` che permette tutte le pagine pubbliche, SHALL escludere `/area`, `/api/` e
`/primo-accesso` e SHALL indicare la mappa del sito con `Sitemap: https://trequintitrekking.it/sitemap.xml`.
Il gruppo `User-agent: *` SHALL dichiarare `Content-Signal: search=yes, ai-input=yes, ai-train=yes`, così i
contenuti pubblici si possono usare per la ricerca, per le risposte degli assistenti AI e per l'addestramento.

#### Scenario: Lettura di robots.txt
- **WHEN** un motore di ricerca chiede `/robots.txt`
- **THEN** riceve un testo con `Disallow: /area`, `Disallow: /api/`, `Disallow: /primo-accesso` e la riga `Sitemap:`

#### Scenario: Crawler di un assistente AI
- **WHEN** GPTBot o ClaudeBot leggono `/robots.txt`
- **THEN** trovano `Content-Signal: search=yes, ai-input=yes, ai-train=yes` e nessuna regola che li escluda dalle pagine pubbliche

## ADDED Requirements

### Requirement: Testo delle pagine per chi non esegue JavaScript
Per home, `/eventi`, `/eventi?vista=archivio`, la pagina pubblicata di un evento e le pagine del sito pubblicate, il
Worker SHALL scrivere dentro `#radice` di `index.html` una versione semplice del contenuto: un solo `<h1>`, i testi dei
blocchi, gli eventi con data e link e una navigazione verso le pagine pubbliche. Area soci, pagine inesistenti,
privacy e statuto non ricevono testo.

#### Scenario: Lettore AI apre la home
- **WHEN** un client che non esegue JavaScript chiede `/`
- **THEN** l'HTML contiene dentro `#radice` il testo della home e l'elenco dei prossimi eventi con i link alle loro pagine

#### Scenario: Pagina di un evento
- **WHEN** un client che non esegue JavaScript chiede `/eventi/<id>` di un evento con pagina pubblicata
- **THEN** l'HTML contiene titolo, data, ritrovo, descrizione e i testi della pagina dell'evento, senza i nomi degli iscritti

#### Scenario: Area soci
- **WHEN** un client chiede `/area`
- **THEN** `#radice` resta vuoto

### Requirement: Testo del server sicuro e nascosto a chi usa l'app
Il testo scritto dal server SHALL contenere solo quello che la pagina pubblica mostra, senza iscritti, nomi dei soci
né bozze, e SHALL essere escapato. Nel browser con JavaScript SHALL restare nascosto finché React non lo sostituisce.

#### Scenario: Testo con codice HTML
- **WHEN** il testo di un blocco contiene `<script>`
- **THEN** nell'HTML compare come testo `&lt;script&gt;` e non come tag

#### Scenario: Visitatore con JavaScript
- **WHEN** un visitatore apre la home in un browser con JavaScript
- **THEN** non vede mai il testo del server, ma solo la pagina dell'app

### Requirement: Indice per gli assistenti AI
Il sito SHALL pubblicare `/llms.txt` in formato Markdown (llmstxt.org) con il nome dell'associazione, una breve
descrizione, i link assoluti alle pagine pubbliche e ai prossimi eventi con pagina pubblicata, e SHALL pubblicare
`/llms-full.txt` con il testo completo di home, pagine del sito pubblicate e prossimi eventi con pagina pubblicata.
Entrambi SHALL escludere area soci, API, bozze e dati dei soci.

#### Scenario: Lettura di llms.txt
- **WHEN** un assistente AI chiede `/llms.txt`
- **THEN** riceve un testo che inizia con `# Tre Quinti Trekking APS` e contiene il link `https://trequintitrekking.it/eventi`

#### Scenario: Pagina in bozza
- **WHEN** il direttivo ha una pagina mai pubblicata
- **THEN** né `/llms.txt` né `/llms-full.txt` la contengono
