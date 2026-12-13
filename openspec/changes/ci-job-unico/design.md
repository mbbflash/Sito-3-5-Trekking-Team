# Design

## Misure (report di GitHub, 1-13 dicembre 2026)

| Workflow | Minuti |
|---|--:|
| CI | 1.466 |
| Anteprima | 246 |
| Registro | 82 |
| README allineato | 79 |
| Pubblica in produzione | 39 |
| Altri (import, quiz) | 41 |
| **Totale** | **~1.954** |

Run tipiche dopo `ci-risparmio-minuti` (13 dicembre sera), minuti fatturati per job arrotondati per eccesso:

- PR di codice: controlli 62 s (2), test 225 s (4), esito 4 s (1) = 7, più anteprima 1 e a volte README 1;
- PR di soli documenti: controlli circa 58 s (1-2), esito (1) = 2-3;
- merge su `main`: controlli 51 s (1), esito (1), registro (1), anteprima (1) = 4.

Con più thread in parallelo ogni merge su `main` costringe le altre PR ad aggiornarsi e rifare la CI: una PR del
13 dicembre ha fatto 5 giri.

## Decisioni

- **Un solo job**. Installazione (checkout, Node, `npm ci`) una volta sola e nessun arrotondamento ripetuto: la PR
  di codice passa da 7 a circa 5 minuti. Si perde il parallelo fra controlli e test, ma da `ci-risparmio-minuti` i
  test partivano comunque dopo i controlli. Il job si chiama "Esito CI", così il nome del controllo da guardare non
  cambia.
- **Ordine**: prima lint e spec (veloci, valgono anche per i documenti), poi tipi e build, poi i test. Un passo
  rosso ferma i successivi; solo gli end-to-end girano anche dopo test API rossi (condizione sul database locale),
  come oggi.
- **Documenti senza tipi e build**: un `.md` o un file in `docs/` o `openspec/` non entra nel codice compilato
  (nessun import di Markdown in `src/`). Lint e spec restano perché Prettier controlla anche i Markdown.
- **Push su `main` quasi vuoto**: il job resta (un minuto) per avere un esito sul commit di `main`; non serve rifare
  i controlli perché il merge porta file già provati, e il workflow di pubblicazione esegue `npm run check` prima di
  pubblicare.
- **Registro di notte**: un minuto al giorno al posto di un minuto per merge (nei giorni di lavoro 10-15 merge). Il
  registro è uno storico, un ritardo di qualche ora non toglie nulla. Resta il pulsante *Run workflow*.
- **Aggiornamento da `main` solo per il codice**: la regola serve perché il commit di `main` sia uguale a quello
  provato. Se `main` ha cambiato solo documenti, il codice provato resta lo stesso; un conflitto sugli stessi file lo
  segnala GitHub rifiutando il merge, e allora si aggiorna come sempre.
- **Scartate**: niente CI sulle PR in bozza (cambierebbe il modo di lavorare degli assistenti, che aprono PR in
  bozza); anteprime solo a richiesta (Matteo le usa per controllare); test end-to-end ridotti (la regola è non
  saltare test).
