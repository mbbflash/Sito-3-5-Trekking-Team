## MODIFIED Requirements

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

### Requirement: Esito CI come controllo unico
Un job finale "Esito CI" SHALL comparire su ogni run della CI, SHALL essere rosso se un job è rosso o annullato e verde
altrimenti (i job saltati su una PR di soli documenti o sul push di `main` contano come ok), e SHALL essere l'unico
controllo da richiedere nella protezione di `main`.

#### Scenario: Esito sempre presente
- **WHEN** su una PR i test vengono saltati perché cambiano solo documenti
- **THEN** il controllo "Esito CI" compare comunque e nessun controllo risulta mancante

## REMOVED Requirements

### Requirement: CI leggera sui minuti di Actions
**Reason**: la repo è diventata pubblica e Actions è gratuito senza limite di minuti; conta la velocità. Sostituito
da "CI veloce in parallelo".
**Migration**: nessuna azione per chi contribuisce; il controllo da guardare resta "Esito CI".

## ADDED Requirements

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
