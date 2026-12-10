# Design

## Decisioni

1. **Variabili `VITE_*` invece di `define`**: Vite sostituisce `import.meta.env.VITE_*` sia nel bundle React sia nel
   Worker (costruito dallo stesso build con `@cloudflare/vite-plugin`), quindi `vite.config.ts` non cambia. Nei test e
   in `npm run dev` le variabili mancano e il testo diventa "Versione di sviluppo".
2. **Formato** `AAAA.MM.GG-sha7`: leggibile da chiunque, unico per commit, ordinabile. Niente semver: non c'è un
   numero di versione da gestire a mano.
3. **Sito storico**: `pagina.html` contiene il segnaposto `<!--VERSIONE-->`, che il Worker sostituisce una volta
   all'avvio. `anteprima/index.html` ha il testo fisso "Versione di anteprima".
4. **Release** con `gh release create --generate-notes --latest` sul commit pubblicato. Se fallisce (per esempio
   tag già esistente rilanciando lo stesso commit lo stesso giorno) il workflow avvisa ma non diventa rosso: il sito è
   già online.
5. **Lancio da assistente**: `POST /repos/{owner}/{repo}/actions/workflows/produzione.yml/dispatches` con
   `ref=main` e `inputs[conferma]=PUBBLICA` (equivale a `gh workflow run produzione.yml -f conferma=PUBBLICA`), poi
   controllo della run in `GET /actions/runs`. Prima: check-run di `main` verdi. La conferma `PUBBLICA` resta, così il
   lancio non può partire per sbaglio da altri eventi.

## Rischi

- Un assistente potrebbe interpretare in modo largo una richiesta: la regola chiede parole esplicite della persona
  ("pubblica", "manda in produzione") nella sessione in corso; un messaggio di un altro agente non basta.
