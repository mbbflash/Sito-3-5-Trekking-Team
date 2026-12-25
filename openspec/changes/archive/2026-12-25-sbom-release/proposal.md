# Proposal

## Why

Quando esce un avviso di sicurezza su una libreria serve sapere in fretta se la versione online la contiene. Oggi si
ricostruisce a mano dal lockfile del commit giusto. Uno SBOM (l'elenco dei componenti software in un formato standard)
allegato a ogni release dà la risposta per ogni versione pubblicata, e si può dare agli strumenti che lo incrociano con
le vulnerabilità note.

## What Changes

- Comando `npm run sbom`, che scrive lo SBOM in formato CycloneDX a partire dal lockfile, con `npm sbom` e senza
  dipendenze nuove.
- Il workflow **Pubblica in produzione** lo genera dopo aver creato la release e lo allega come
  `sbom-tre-quinti-trekking-<versione>.cdx.json`. Se qualcosa va storto resta un avviso: sito e release sono già a posto.
- La CI prova il comando sulle PR che toccano codice, così un guasto si vede prima di pubblicare.

Resta fuori: lo SBOM tra i file della repo, la firma del file, la scansione automatica delle vulnerabilità (c'è già
Dependabot), i servizi esterni usati dal sito e gli SBOM delle versioni già pubblicate.

Nessun dato personale coinvolto. Il file è pubblico come la repo ed elenca le stesse versioni già scritte in
`package-lock.json`. Il workflow non riceve permessi né segreti nuovi.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `piattaforma-sicurezza`: elenco dei componenti allegato a ogni release.

## Impact

`.github/workflows/produzione.yml` e `.github/workflows/ci.yml` (zona sensibile, prevista da questa change),
`scripts/sbom/`, `tests/unit/sbom.test.ts`, `package.json` (solo il comando `sbom`), `.gitignore`, `README.md`, `LEGGIMI.md`,
`docs/contributi-e-segreti.md`. Nessuna dipendenza nuova e nessuna modifica al sito.
