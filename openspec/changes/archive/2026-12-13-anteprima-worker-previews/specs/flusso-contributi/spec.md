## MODIFIED Requirements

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
