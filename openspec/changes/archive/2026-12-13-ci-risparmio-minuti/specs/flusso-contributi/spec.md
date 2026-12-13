## MODIFIED Requirements

### Requirement: Anteprima per ogni pull request
Per ogni PR da un branch della repo che cambia codice (non solo `*.md`, `docs/` o `openspec/`), un workflow SHALL
pubblicare la PR come versione del Worker `tre-quinti-trekking-anteprima`, con D1 e R2 separati dalla produzione e
solo dati finti, all'indirizzo stabile `pr-<numero>-tre-quinti-trekking-anteprima.<sottodominio>.workers.dev`, e
SHALL scrivere o aggiornare nella PR un commento con l'indirizzo.

#### Scenario: Nuovo push su una PR
- **WHEN** un contributor fa push su una PR aperta che cambia codice
- **THEN** l'anteprima si aggiorna allo stesso indirizzo e il commento nella PR riporta il link

#### Scenario: PR di soli documenti
- **WHEN** una PR cambia solo file `*.md`, `docs/` o `openspec/`
- **THEN** nessuna anteprima viene pubblicata, perché il sito non cambia

#### Scenario: Anteprima non ancora configurata
- **WHEN** mancano i secret Cloudflare o l'id del database di anteprima
- **THEN** il job termina senza errore con un avviso che spiega cosa configurare

#### Scenario: PR da fork
- **WHEN** la PR arriva da un fork
- **THEN** nessuna anteprima viene pubblicata e nessun secret viene esposto

## REMOVED Requirements

### Requirement: CI veloce e in parallelo
**Reason**: con la repo privata ogni job paga almeno un minuto e sei job per run consumavano i minuti gratuiti di
Actions; sostituito da "CI leggera sui minuti di Actions".
**Migration**: nessuna azione per chi contribuisce; il controllo da guardare resta "Esito CI".

## ADDED Requirements

### Requirement: CI leggera sui minuti di Actions
La CI SHALL eseguire i controlli statici (tipi, lint, spec, build) su ogni PR e su ogni push di `main`, e i test API
e end-to-end in un solo job dopo i controlli, solo sulle PR che cambiano codice (non solo `*.md`, `docs/` o
`openspec/`). Quando il codice cambia nessun test SHALL essere saltato. Un push nuovo su una PR SHALL annullare la run
precedente della stessa PR.

#### Scenario: PR di codice tutta verde
- **WHEN** una PR che cambia codice passa i controlli statici, i test API e i test end-to-end
- **THEN** il job "Esito CI" è verde e l'autore può fare il merge

#### Scenario: Controlli statici rossi
- **WHEN** i controlli statici di una PR falliscono
- **THEN** i test non partono e "Esito CI" è rosso

#### Scenario: Test API rossi
- **WHEN** un test API fallisce
- **THEN** i test end-to-end girano comunque e "Esito CI" è rosso

#### Scenario: PR di soli documenti
- **WHEN** una PR cambia solo file `*.md`, `docs/` o `openspec/`
- **THEN** girano solo i controlli statici, i test risultano saltati e "Esito CI" è verde se i controlli lo sono

#### Scenario: Merge su main
- **WHEN** una PR viene unita su `main`
- **THEN** sul nuovo commit di `main` girano solo i controlli statici e "Esito CI"

### Requirement: Esito CI come controllo unico
Un job finale "Esito CI" SHALL comparire su ogni run della CI, SHALL essere rosso se un job è rosso o annullato e verde
altrimenti (i test saltati su una PR di soli documenti contano come ok), e SHALL essere l'unico controllo da richiedere
nella protezione di `main`.

#### Scenario: Esito sempre presente
- **WHEN** su una PR i test vengono saltati perché cambiano solo documenti
- **THEN** il controllo "Esito CI" compare comunque e nessun controllo risulta mancante
