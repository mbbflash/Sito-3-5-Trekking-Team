# Design

## Decisioni

1. **Indice parziale** su `conferma_entro`, solo per le righe che ce l'hanno (quasi sempre nessuna). SQLite sceglierebbe comunque l'indice
   sugli eventi; il `+` davanti a `evento_id` lo evita, e un test controlla il piano. Prima una lettura e poi, se serve, la
   cancellazione, così una pagina aperta non chiede una scrittura.
2. **`AsyncLocalStorage`** per il segnale delle email. Le funzioni che accodano un avviso ricevono solo il database e sono chiamate da una trentina di
   punti; passare un parametro ovunque sarebbe più fragile. È già disponibile con la data di compatibilità in uso. I tipi sono dichiarati in
   `src/worker/async-hooks.d.ts`, per i due soli metodi usati, senza aggiungere `@types/node`.
3. **Cache API** (`caches.default`) come per le foto, con chiave il solo percorso. La cache davanti al Worker (`cache` in `wrangler.jsonc`) farebbe
   contare anche i file statici come richieste. Cinque minuti sono il ritardo massimo con cui un evento tolto sparisce da lì. Le pagine
   e l'elenco degli eventi restano in tempo reale.
4. **Un comando per tipo di scelta** con `json_each`, in un solo `batch()`. Fino a 500 scelte diventano al massimo 7 comandi, dentro le 50
   query per richiesta del piano gratuito. L'evento nuovo si ritrova con data e nome nello stesso batch.

## Skill e guide

`workers-best-practices`, `references/runtime-patterns.md` (stato tra richieste, lavoro dopo la risposta). Guide web moderne: non servono, non
cambia codice del browser.
