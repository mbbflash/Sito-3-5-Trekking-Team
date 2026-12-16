## Why

La revisione del codice (voci A8, M27, M28, M29, B31, B33) ha trovato punti deboli nel modo in cui il sito arriva in
produzione:

- le anteprime delle PR girano con il codice e il `wrangler.jsonc` della PR e con lo stesso token Cloudflare della
  produzione; le PR si uniscono senza revisione, quindi un errore o una dipendenza malevola arriverebbero ai dati veri;
- "Pubblica in produzione" accetta qualunque branch scelto in *Use workflow from*;
- i controlli si saltano se la PR del commit era verde, anche quando `main` contiene codice di altre PR mai provato
  insieme o quando la PR era di soli documenti (che non esegue i test);
- `npm run deploy` pubblica senza migrazioni, senza controllo del peso e senza versione;
- il job di produzione ha il permesso di scrittura sulla repo per tutta la durata, "Importa vecchio sito" non
  controlla il branch e le action non sono fissate a una versione precisa.

## What Changes

- Ambiente GitHub `produzione` per i job che usano i dati veri (pubblicazione, copia del database, importazione del
  vecchio sito); le anteprime usano `CLOUDFLARE_API_TOKEN_ANTEPRIMA`, con `CLOUDFLARE_API_TOKEN` come riserva finché
  Matteo non sposta i secret (passi in `docs/contributi-e-segreti.md`).
- Test `tests/unit/anteprima-separata.test.ts`: la CI fallisce se l'anteprima punta a database o bucket di produzione
  o prende un dominio.
- Pubblicazione e importazione si fermano se non partono da `main`.
- I controlli si saltano solo se la PR ha "Esito CI" e "Test API" verdi e il suo ultimo commit ha esattamente gli
  stessi file del commit da pubblicare.
- Tolto `npm run deploy`: si pubblica solo dal workflow.
- La release ha un job suo, l'unico con permesso di scrittura; le action sono fissate al commit della versione usata.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `piattaforma-sicurezza`: controlli prima della pubblicazione, pubblicazione solo da `main`, segreti di produzione
  separati dalle anteprime, anteprima mai sui dati di produzione, action fissate.

## Impact

- `.github/workflows/produzione.yml`, `anteprima.yml`, `copia-database.yml`, `importa-vecchio-sito.yml` e gli altri
  workflow (solo il pin delle action).
- `package.json` (tolto lo script `deploy`), `vitest.config.ts` e `tests/env.d.ts` (binding del test), test nuovo.
- Documentazione: `README.md`, `AGENTS.md`, `LEGGIMI.md`, `docs/architettura.md`, `docs/contributi-e-segreti.md`.
- Da fare a mano su GitHub (Matteo): regola "solo main" sull'ambiente `produzione`, secret spostati lì, secondo token.
- Non incluso: la copia del database in un bucket R2 dedicato (B32) richiede un bucket nuovo; il sito serve solo il
  prefisso `foto/`, quindi oggi la copia non è raggiungibile dall'esterno.
