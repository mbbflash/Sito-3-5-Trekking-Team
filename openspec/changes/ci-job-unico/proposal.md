# Proposal

## Why

Il 13 dicembre 2026 il report dei consumi di GitHub mostra circa 1.950 dei 2.000 minuti di Actions del mese già
usati (repo privata sul piano gratuito, budget a 0 $). Finiti i minuti, Actions si ferma fino al 1° gennaio: CI,
anteprime e Pubblica in produzione. La change `ci-risparmio-minuti` (PR 83, stesso giorno) ha già tolto i test dal
push di `main` e dalle PR di soli documenti, ma ogni giro costa ancora parecchio perché ogni job paga almeno un
minuto intero e rifà installazione e avvio. Matteo sceglie di ridurre ancora i workflow invece di passare a GitHub
Pro o accettare lo stop.

## What Changes

- **CI in un solo job**, "Esito CI", che fa tutto in fila: lockfile, lint e spec sempre; tipi, build, peso del
  bundle, test API ed end-to-end solo se la PR tocca codice. Stessi controlli e stessi test di oggi, nessuno saltato
  quando il codice cambia.
- **PR di soli documenti** (`*.md`, `docs/`, `openspec/`): solo lockfile, lint (ESLint e Prettier) e spec, niente
  tipi e build, che non possono cambiare.
- **Push su `main`**: la CI non rifà nulla, registra solo l'esito verde (un minuto). La pubblicazione rilancia
  comunque `npm run check`.
- **Registro**: si rigenera una volta al giorno di notte (e a richiesta) invece che a ogni merge.
- **Merge in autonomia**: prima del merge si aggiorna il branch da `main` e si rilancia la CI solo se `main` ha
  cambiato codice; se ha cambiato solo documenti non serve (lo squash li unisce da solo, e GitHub rifiuta il merge se
  c'è un conflitto). AGENTS.md ricorda che ogni push su una PR di codice costa minuti: si fa push dopo i controlli
  in locale, accorpando le correzioni.

Stima per giro: PR di codice da 7 a circa 5 minuti di CI, PR di soli documenti da 2 a 1, merge da 4 a 2
(CI e anteprima di `main`), meno giri ripetuti per gli aggiornamenti da `main`.

Fuori dalla modifica: anteprima, README allineato e Pubblica in produzione restano come sono.

Impatto: tocca `.github/workflows/ci.yml` e `registro.yml` (zona sensibile), più AGENTS.md, CLAUDE.md,
PREREQUISITI.md, CONTRIBUTING.md, README.md e `docs/`. Nessuna dipendenza nuova, nessun test tolto. Su una PR di
codice l'attesa resta di circa 5-6 minuti.

## Capabilities

### Modified Capabilities

- `flusso-contributi`: CI in un solo job, registro giornaliero, aggiornamento da `main` solo se cambia codice.
