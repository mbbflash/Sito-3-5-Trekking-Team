# Design

## Decisioni

1. **Posizione dichiarata e non automatica.** Il database è uno solo, nella regione EEUR; interrogato risponde da Francoforte, quindi
   `placement.region` vale `aws:eu-central-1`. La posizione automatica (`mode: smart`) ha bisogno di traffico costante da più luoghi,
   che il sito non ha. Le letture in fila passano da un viaggio ciascuna a pochi millisecondi. Chi chiede una pagina paga un solo
   viaggio in più, dal suo punto di ingresso a Francoforte. I file statici non passano dal Worker (change `file-statici-diretti`).
   I giri programmati non seguono la posizione.
2. **Niente memoria di un minuto per titoli e testi delle pagine.** Con le letture insieme e il database vicino il guadagno sarebbe di
   pochi millisecondi, in cambio di titoli vecchi dopo una modifica del direttivo.
3. **Pagine senza testo.** Area soci, `/conferma-posto` e `/disdici` non chiedono il testo per chi non esegue JavaScript, come prima.
   Una pagina che non esiste fa qualche lettura in più di prima, perché lo si scopre insieme al resto.
4. **Connettore a richiesta.** `index.ts` e `mcp/rotte.ts` importano server, catalogo, esecuzione e conferme con `import()`. La prima
   chiamata a `/mcp` di un'istanza paga la preparazione, le altre richieste no. Un test controlla che nessuno rimetta l'import normale.
5. **Interruttori.** `funzioneAccesa` legge tutti gli interruttori a ogni chiamata. Chi ne guarda più di uno usa `leggiFunzioni` una volta.
   Nessuna memoria tra richieste diverse: un interruttore spento vale subito.

## Rischi

- Se Cloudflare sposta il database, la posizione dichiarata resta indietro: si vede dalle tracce (`served_by_colo` di D1).
- L'indirizzo di chi visita serve ai limiti dei moduli: `cf-connecting-ip` resta quello di chi visita, e si ricontrolla dopo la
  pubblicazione.

## Skill e guide

`workers-best-practices` (`configuration.md` per la posizione vicino al database, `runtime-patterns.md` per lo stato tra richieste).
Guide web moderne: non servono, non cambia codice del browser.
