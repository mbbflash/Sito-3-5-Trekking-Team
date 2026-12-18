# Proposal

## Why

La PR 198 (pannello del direttivo più snello) ha aggiunto in Sito > Pagine una riga di testo che rimanda a Gestione ›
Impostazioni. La riga è finita dentro una griglia a due colonne, ha preso la colonna larga e ha spinto l'elenco "Pagine
del sito" nella colonna da 320 px: testo a capo lettera per lettera e pulsanti compressi, in tutti i browser sopra i
900 px. La revisione con Impeccable era stata fatta, ma su Uscite, Impostazioni e Soci: Pagine del sito non era tra le
schermate guardate perché la modifica sembrava solo una riga di testo. La PR 219 ha corretto il difetto con un test
mirato. Matteo chiede di evitare che succeda di nuovo.

## What Changes

- **Schermate toccate, definizione precisa**: per la revisione di design sono tutte le schermate che mostrano un file
  cambiato dalla PR (componente o foglio di stile), anche se la modifica sembra solo testo; per un foglio di stile
  comune, le schermate che usano le classi cambiate. AGENTS.md, CONTRIBUTING.md e il modello della PR lo dicono.
- **Controllo automatico dell'impaginazione** in un test e2e nuovo (`tests/e2e/impaginazione.spec.ts`): fa il giro
  di tutte le schermate dell'anteprima con dati finti (pagine pubbliche, una pagina evento, area soci, ogni voce del
  direttivo, editor di una pagina e di un'uscita) a 390 e 1440 px, con le sezioni chiuse aperte, e fallisce se trova:
  testo a capo lettera per lettera (colonna schiacciata), una griglia con una cella bassa e larga accanto a una cella
  alta e stretta (il caso della PR 198), oppure una pagina più larga dello schermo. Gira nella CI esistente come gli
  altri test e2e, senza toccare i workflow.
- Il server dell'anteprima usato dai test passa in un file comune (`tests/e2e/anteprima-server.ts`), così i due file
  di test condividono un solo build.

Resta fuori: Firefox e Safari (la CI usa solo Chromium; i difetti di griglia non dipendono dal browser); i controlli
di colore, contrasto e gusto, che restano a Impeccable; le finestre e gli stati che si aprono solo con un clic
(finestre di conferma, menu); nessun cambio al codice del sito.

## Capabilities

### Modified Capabilities

- `flusso-contributi`: definizione delle schermate toccate dalla revisione di design; nuovo controllo automatico
  dell'impaginazione nei test e2e.

## Impact

- `tests/e2e/impaginazione.spec.ts` (nuovo), `tests/e2e/anteprima-server.ts` (nuovo), `tests/e2e/anteprima.spec.ts`
  (usa il server comune).
- `AGENTS.md`, `CONTRIBUTING.md`, `.github/pull_request_template.md`, `README.md`.
- CI: circa un minuto in più di test e2e, diviso tra i tre gruppi paralleli. Nessuna dipendenza nuova.
