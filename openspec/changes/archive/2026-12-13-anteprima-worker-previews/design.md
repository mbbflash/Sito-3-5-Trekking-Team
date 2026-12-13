# Design

## Perché le Worker Previews

Alternative valutate:

1. **Togliere il Durable Object dall'anteprima**: il quiz non funzionerebbe più nelle anteprime. Scartata.
2. **Spostare il Durable Object in un Worker a parte** (`script_name`): l'anteprima tornerebbe a "non implementare"
   un Durable Object, ma serve un secondo Worker da pubblicare e tenere allineato. Troppo per un'anteprima.
3. **Un Worker per PR** (`tre-quinti-trekking-pr-<numero>`): da cancellare a mano o con un altro workflow alla
   chiusura della PR; il piano gratuito ha un limite di Worker per account.
4. **Worker Previews** (scelta): stesso Worker, una Preview per PR con indirizzo stabile, Durable Object separato per
   Preview, pulizia automatica oltre 100 Preview. Un solo comando al posto di `versions upload`.

## Configurazione

Le Preview leggono i binding solo dal blocco `previews` (non ereditano quelli dell'ambiente). Il blocco sta in
`env.anteprima` di `wrangler.jsonc`, quindi `CLOUDFLARE_ENV=anteprima vite build` lo copia nel file
`dist/tre_quinti_trekking/wrangler.json` che wrangler usa (verificato in locale). Il binding `PARTITE` va dichiarato,
altrimenti il codice che usa `env.PARTITE` riceve un errore 1101. La migrazione `v1` del Durable Object resta quella
dell'ambiente.

## Indirizzo nel commento

`wrangler preview` scrive nel file `WRANGLER_OUTPUT_FILE_PATH` una riga JSON `{"type":"preview", "preview_urls": [...]}`.
Il workflow prende il primo indirizzo `workers.dev` (aggiungendo `https://` se manca); se il file non c'è, cerca
`https://pr-<numero>-...workers.dev` nel testo stampato. Se non trova nulla il commento rimanda al log, come oggi.

## Rischi

- Worker Previews è in open beta: se il comando fallisce il job dell'anteprima diventa rosso come succedeva prima con
  `versions upload`. La prova vera è l'anteprima di questa stessa PR, che usa già il workflow nuovo.
- Il token `CLOUDFLARE_API_TOKEN` deve poter modificare i Worker (permesso già presente per `versions upload`).
