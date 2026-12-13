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

### Requirement: Registro dei cambiamenti
Una volta al giorno, di notte, e su richiesta manuale un workflow SHALL rigenerare `REGISTRO.md` sul branch `registro`
con, per ogni commit di `main` dal più recente: data, titolo, autore, numero della PR se presente, concetto principale
preso dalla sezione "Cosa cambia" della PR, righe aggiunte e tolte e file toccati, escluso `package-lock.json`, più il
totale complessivo. Il workflow SHALL NOT partire a ogni push su `main`.

#### Scenario: Merge di una PR
- **WHEN** una PR viene unita in `main`
- **THEN** entro la notte successiva `REGISTRO.md` sul branch `registro` contiene una voce per quella PR con le righe aggiunte e tolte

#### Scenario: Registro subito
- **WHEN** qualcuno lancia a mano il workflow Registro
- **THEN** `REGISTRO.md` si aggiorna subito con tutti i commit di `main`

### Requirement: CI leggera sui minuti di Actions
La CI SHALL girare in un solo job. Su ogni PR SHALL controllare lockfile, lint e spec; sulle PR che cambiano codice
(non solo `*.md`, `docs/` o `openspec/`) SHALL eseguire anche tipi, build, peso del bundle, test API e test
end-to-end, in fila nella stessa macchina. Quando il codice cambia nessun test SHALL essere saltato. Sul push di
`main` la CI SHALL NOT rifare controlli o test. Un push nuovo su una PR SHALL annullare la run precedente della
stessa PR.

#### Scenario: PR di codice tutta verde
- **WHEN** una PR che cambia codice passa i controlli statici, i test API e i test end-to-end
- **THEN** il job "Esito CI" è verde e l'autore può fare il merge

#### Scenario: Controlli statici rossi
- **WHEN** lint, spec, tipi o build di una PR falliscono
- **THEN** i test non partono e "Esito CI" è rosso

#### Scenario: Test API rossi
- **WHEN** un test API fallisce
- **THEN** i test end-to-end girano comunque e "Esito CI" è rosso

#### Scenario: PR di soli documenti
- **WHEN** una PR cambia solo file `*.md`, `docs/` o `openspec/`
- **THEN** girano solo lockfile, lint e spec, e "Esito CI" è verde se sono verdi

#### Scenario: Merge su main
- **WHEN** una PR viene unita su `main`
- **THEN** sul nuovo commit di `main` compare "Esito CI" verde senza rifare controlli e test

### Requirement: Esito CI come controllo unico
Il job "Esito CI" SHALL comparire su ogni run della CI, SHALL essere rosso se un controllo o un test è rosso e verde
altrimenti (i passi saltati su una PR di soli documenti contano come ok), e SHALL essere l'unico controllo da
richiedere nella protezione di `main`.

#### Scenario: Esito sempre presente
- **WHEN** su una PR i test vengono saltati perché cambiano solo documenti
- **THEN** il controllo "Esito CI" compare comunque e nessun controllo risulta mancante
