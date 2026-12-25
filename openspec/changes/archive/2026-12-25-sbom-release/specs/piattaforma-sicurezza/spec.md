## ADDED Requirements

### Requirement: Elenco dei componenti di ogni versione
Dopo aver creato la release, il workflow di pubblicazione SHALL allegarle uno SBOM in formato CycloneDX, generato dal
lockfile del commit pubblicato. I pacchetti che finiscono nel sito SHALL avere `scope: required`, anche quando npm li
considera strumenti di sviluppo. Un errore nella generazione o nel caricamento MUST NOT far fallire la pubblicazione né
togliere la release, e SHALL lasciare un avviso nella run. Il file MUST NOT essere salvato nella repo.

#### Scenario: Pubblicazione riuscita
- **WHEN** il workflow pubblica la versione `2026.12.09-a1b2c3d`
- **THEN** la release `v2026.12.09-a1b2c3d` ha l'allegato `sbom-tre-quinti-trekking-2026.12.09-a1b2c3d.cdx.json`, che riporta quella versione e quel commit

#### Scenario: Libreria del service worker
- **WHEN** `src/` importa un pacchetto elencato in `devDependencies`, come `workbox-core`
- **THEN** nello SBOM quel pacchetto e quelli da cui dipende hanno `scope: required`

#### Scenario: SBOM non riuscito
- **WHEN** la generazione o il caricamento dello SBOM fallisce
- **THEN** il sito resta pubblicato, la release esiste con le sue note e la run mostra un avviso

#### Scenario: Guasto scoperto prima
- **WHEN** una PR che tocca codice rende impossibile generare lo SBOM
- **THEN** la CI della PR è rossa
