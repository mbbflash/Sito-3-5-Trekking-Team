## Context

Tre workflow usano i secret della produzione (`produzione.yml`, `copia-database.yml`, `importa-vecchio-sito.yml`) e
uno quelli delle anteprime (`anteprima.yml`), ma oggi sono gli stessi repository secret. Per le PR dello stesso
repository GitHub passa i secret al workflow scritto nella PR stessa.

## Goals / Non-Goals

**Goals:**
- Il token della produzione non deve mai arrivare a una run nata da una PR.
- Pubblicare solo codice di `main` provato così com'è.
- Un errore di configurazione dell'anteprima si deve fermare in CI.

**Non-Goals:**
- Isolare del tutto le anteprime su un altro account Cloudflare (scelta di Matteo, descritta nella guida).
- Spostare la copia del database in un bucket nuovo.

## Decisions

- **GitHub Environment `produzione`** sui job che toccano i dati veri. Un job che nomina l'ambiente vede i suoi secret;
  con la regola "solo dal branch main" nessuna run di una PR può usarli, anche se la PR cambia il workflow. Finché
  Matteo non sposta i secret, l'ambiente si crea da solo alla prima run e i repository secret restano visibili: nessuna
  rottura nel frattempo.
- **`CLOUDFLARE_API_TOKEN_ANTEPRIMA || CLOUDFLARE_API_TOKEN`** nell'anteprima: funziona oggi e passa al token separato
  appena c'è. I permessi dei token Cloudflare non si limitano a un solo database D1, quindi il token separato non
  isola del tutto; lo diciamo nella guida.
- **Test in Vitest invece di un passo del workflow** per l'anteprima separata: gira in `npm run check` in locale e in
  CI, e non si salta cambiando solo il workflow dell'anteprima. Il `wrangler.jsonc` arriva al test come binding, con un
  lettore JSONC minimo (commenti e virgole finali fuori dalle stringhe).
- **Salto dei controlli con albero identico**: si confronta l'albero dei file dell'ultimo commit della PR con quello del
  commit da pubblicare (API `git/commits`). Se `main` ha preso documenti dopo la PR gli alberi differiscono e si
  rifanno i controlli: qualche minuto in più, mai codice non provato. Serve anche "Test API" verde, che le PR di soli
  documenti non hanno: così anche un cambio in `openspec/` (che entra nel bundle come elenco delle change, voce B33)
  passa dai controlli prima di essere pubblicato.
- **Release in un job separato** con `contents: write`; il job di pubblicazione ha solo lettura.
- **Action fissate al commit** (`@<sha> # v4`) della versione già usata, senza aggiornamenti: stesso comportamento.

## Risks / Trade-offs

- [La regola dell'ambiente va messa a mano] → passi nella guida; il test e il controllo del branch valgono già da subito.
- [Le action fissate non ricevono più gli aggiornamenti di sicurezza da sole] → si aggiornano con una PR quando serve.

## Migration Plan

1. Unire la PR: tutto continua a funzionare con i secret attuali.
2. Matteo: regola "solo main" sull'ambiente `produzione`, secret di produzione spostati lì, secondo token come
   `CLOUDFLARE_API_TOKEN_ANTEPRIMA`, repository secret `CLOUDFLARE_API_TOKEN` cancellato.
3. Provare una PR (anteprima) e una pubblicazione.
