## Why

Il workflow di pubblicazione aveva un passo per saltare i controlli quando la PR li aveva già superati. Da quando ogni
pubblicazione passa dalla PR "Versione x.y.z", che contiene solo documenti, la condizione non è mai vera: il passo è codice
che non serve. Inoltre il controllo dei tipi non guardava gli script, e quello della versione gira proprio pubblicando.

## What Changes

- Workflow `.github/workflows/produzione.yml`: via il passo "Controlli già verdi nella PR?" e i due permessi di lettura che usava
  solo lui (`pull-requests`, `checks`). `npm run check` gira a ogni pubblicazione, come già succede.
- `tsconfig.node.json` comprende `scripts/`, quindi `npm run typecheck` trova anche lì gli errori.

## Capabilities

### Modified Capabilities

- `piattaforma-sicurezza`: controlli prima della pubblicazione.

## Impact

Un workflow, una configurazione e una riga di `docs/architettura.md`. Il sito non cambia.
