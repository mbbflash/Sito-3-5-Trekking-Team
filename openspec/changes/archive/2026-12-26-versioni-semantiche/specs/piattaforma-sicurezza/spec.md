## ADDED Requirements

### Requirement: Numero di versione controllato prima di pubblicare
La versione pubblicata SHALL essere quella in cima a `CHANGELOG.md`, nella forma `x.y.z`. Prima di installare dipendenze e di
toccare database e Worker, il workflow di pubblicazione MUST fermarsi, spiegando come rimediare, se quella versione è già uscita e
ci sono PR con codice nuovo, se una PR con codice manca dal changelog, se il numero non segue le regole o se manca la
release della versione precedente. Le PR che cambiano solo `*.md`, `docs/` o `openspec/` SHALL NOT richiedere una versione.

#### Scenario: Versione non preparata
- **WHEN** qualcuno lancia la pubblicazione con PR nuove e in cima al changelog c'è ancora la versione già online
- **THEN** il workflow si ferma prima di toccare il sito e dice di lanciare `npm run versione`

#### Scenario: PR unita dopo la preparazione
- **WHEN** una PR con codice arriva su `main` dopo la PR della versione
- **THEN** il workflow si ferma e indica il numero della PR che manca

#### Scenario: Ripubblicazione dello stesso codice
- **WHEN** si pubblica di nuovo senza codice nuovo dall'ultima versione
- **THEN** il sito mantiene lo stesso numero e non nasce una seconda release

### Requirement: Copia del database con i tag delle versioni
La copia settimanale del database SHALL accettare come ultima versione pubblicata sia un tag `vX.Y.Z` sia un tag del formato
precedente con data e commit, e MUST fermarsi con qualsiasi altro nome.

#### Scenario: Ultima release con il formato nuovo
- **WHEN** l'ultima release è `v1.19.0` e il suo commit viene da `main`
- **THEN** la copia parte con gli strumenti di quella versione

## MODIFIED Requirements

### Requirement: Avviso a ogni pubblicazione
Dopo ogni pubblicazione riuscita di una versione nuova il workflow SHALL creare una release GitHub `v<versione>` sul commit
pubblicato, così chi segue le release della repo riceve una notifica. Il testo SHALL essere la voce del changelog di
quella versione con il commit pubblicato. Se la release non si crea, il job MUST risultare fallito e SHALL potersi rilanciare da solo.

#### Scenario: Pubblicazione riuscita
- **WHEN** il workflow pubblica la versione `1.19.0`
- **THEN** esiste la release `v1.19.0` che punta a quel commit, con le novità e gli autori scritti nel changelog

#### Scenario: Release non creata
- **WHEN** il sito è pubblicato ma GitHub rifiuta la release
- **THEN** il job della release è rosso e rilanciandolo la release nasce senza ripubblicare il sito

### Requirement: Elenco dei componenti di ogni versione
Dopo aver creato la release, il workflow di pubblicazione SHALL allegarle uno SBOM in formato CycloneDX, generato dal
lockfile del commit pubblicato. I pacchetti che finiscono nel sito SHALL avere `scope: required`, anche quando npm li
considera strumenti di sviluppo. Un errore nella generazione o nel caricamento MUST NOT far fallire la pubblicazione né
togliere la release, e SHALL lasciare un avviso nella run. Il file MUST NOT essere salvato nella repo.

#### Scenario: Pubblicazione riuscita
- **WHEN** il workflow pubblica la versione `1.19.0`
- **THEN** la release `v1.19.0` ha l'allegato `sbom-tre-quinti-trekking-1.19.0.cdx.json`, che riporta quella versione e quel commit

#### Scenario: Libreria del service worker
- **WHEN** `src/` importa un pacchetto elencato in `devDependencies`, come `workbox-core`
- **THEN** nello SBOM quel pacchetto e quelli da cui dipende hanno `scope: required`

#### Scenario: SBOM non riuscito
- **WHEN** la generazione o il caricamento dello SBOM fallisce
- **THEN** il sito resta pubblicato, la release esiste con le sue note e la run mostra un avviso

#### Scenario: Guasto scoperto prima
- **WHEN** una PR che tocca codice rende impossibile generare lo SBOM
- **THEN** la CI della PR è rossa
