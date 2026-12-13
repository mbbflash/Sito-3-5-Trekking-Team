# Tasks

## 1. Workflow

- [x] 1.1 `ci.yml`: controlli con rilevamento "codice o solo documenti", test API ed end-to-end in un solo job dopo i controlli, "Esito CI" che accetta i test saltati
- [x] 1.2 `ci.yml`: niente test sul push di `main`, concurrency con annullamento sulle PR
- [x] 1.3 `anteprima.yml`: niente anteprima per soli documenti
- [x] 1.4 `readme.yml`: parte solo se cambiano i file che controlla

## 2. Documentazione

- [x] 2.1 `README.md`, `docs/architettura.md`, `docs/contributi-e-segreti.md`

## 3. Verifica

- [x] 3.1 `npm run check` in locale
- [x] 3.2 CI della PR verde con il job di test e tempi riportati nella PR
- [x] 3.3 Dopo il merge: push su `main` con soli controlli e "Esito CI" verde
- [x] 3.4 Prima PR di soli documenti (l'archiviazione di questa change): test saltati, "Esito CI" verde, nessuna anteprima
