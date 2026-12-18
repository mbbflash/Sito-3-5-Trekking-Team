# Connettore per assistenti AI (MCP)

Chi è nel direttivo può usare il pannello del sito da Claude, ChatGPT o un altro assistente che supporta i connettori
MCP remoti, entrando con il proprio account del sito (Google o password). Change `connettore-mcp-direttivo`, spec in
`openspec/changes/connettore-mcp-direttivo/specs/connettore-mcp/spec.md` finché la change non è archiviata.

Stato attuale (PR 1): l'assistente **legge soltanto**. Scritture con "Annulla" e anteprima arrivano con la PR 2, azioni
irreversibili confermate nel sito con la PR 3.

## Per il direttivo

1. Gestione, Impostazioni, **Funzioni del sito**: accendere "Connettore per assistenti AI" (spento di partenza).
2. Gestione, Impostazioni, **Connettore per assistenti AI**: copiare l'indirizzo, `https://trequintitrekking.it/mcp`.
3. Nell'assistente aggiungere un connettore personalizzato con quell'indirizzo (in Claude: Impostazioni, Connettori;
   in ChatGPT: Impostazioni, App e connettori con la modalità sviluppatore, autenticazione OAuth).
4. Si apre il sito: si entra con il proprio account, si sceglie **Solo lettura** o **Lettura e modifiche** e si preme
   Collega.

I propri assistenti si vedono in Profilo, **Dispositivi collegati** (permesso e Scollega). La card nelle Impostazioni
mostra quelli di tutto il direttivo, con Scollega, e le ultime 30 chiamate.

## Regole

- Solo chi ha il ruolo Direttivo, account attivo e nessuna password temporanea da cambiare. Il controllo si rifà a ogni
  chiamata: togliere il ruolo o spegnere la funzione ferma subito l'assistente.
- Un collegamento dura al massimo 30 giorni e si chiude dopo 7 giorni senza usarlo.
- Negli elenchi non ci sono email, telefoni né dati anagrafici: escono solo dallo strumento `contatti`, quando la
  persona li chiede. Segreti e password non escono mai. Gli elenchi si tagliano a 200 righe.
- Password, ruolo Direttivo, disattivazione degli account, collegamento Google, email di prova, caricamento di file e il
  connettore stesso restano solo nel pannello.
- Ogni chiamata va in `registro_connettore` (chi, app, strumento, parametri, esito, mai i dati restituiti), cancellato
  dopo 12 mesi dalla pulizia giornaliera.
- Limiti: 120 chiamate ogni 10 minuti per persona, 10 registrazioni di app all'ora per indirizzo IP, nessuna
  registrazione nuova quando le scritture KV di oggi sono oltre il 90% del piano gratuito.

## Come è fatto

| File | Cosa fa |
|---|---|
| `src/worker/mcp/catalogo.ts` | Catalogo unico: ogni rotta `/api/admin/*` sta in uno strumento con il suo livello (lettura, scrittura, importante, irreversibile) oppure tra le escluse con il motivo |
| `tests/unit/connettore-catalogo.test.ts` | Test di copertura: una rotta nuova del pannello senza riga nel catalogo fa fallire `npm run check` |
| `src/worker/mcp/sito.ts`, `src/worker/lib/interne.ts` | Gli strumenti chiamano le rotte vere del pannello dentro il Worker (`app.fetch`), con l'identità in una `WeakMap` che nessuna richiesta esterna può riempire |
| `src/worker/mcp/oauth.ts`, `rotte.ts` | OAuth 2.1 con PKCE e registrazione dinamica (`@cloudflare/workers-oauth-provider`), controllo a ogni chiamata, collegamenti, scollegamento |
| `src/worker/mcp/server.ts` | Server MCP senza stato (`@modelcontextprotocol/server`, `createMcpHandler`), registro e limite delle chiamate |
| `src/worker/mcp/filtro.ts` | Filtro di contatti e segreti sulle risposte |
| `src/worker/mcp/guide.ts` | Istruzioni del server, guide per area (`guida://eventi` e le altre) e prompt |
| `src/app/pagine/area/Collega.tsx`, `ConnettoreAI.tsx` | Pagina `/area/collega` e card nelle Impostazioni |

Indirizzi: `/mcp` (risorsa protetta), `/.well-known/oauth-authorization-server`, `/.well-known/oauth-protected-resource/mcp`,
`/oauth/registra`, `/oauth/autorizza`, `/oauth/token` (anche revoca). La protezione della beta li lascia passare.

Token, grant e app registrate stanno nel KV `OAUTH_KV` (`tre-quinti-oauth` in produzione, `tre-quinti-oauth-anteprima`
per anteprima e Preview), solo come hash; le operazioni KV del giorno sono nella scheda Consumi.

### Aggiungere una rotta al pannello

Ogni rotta nuova sotto `/api/admin/` va anche in `src/worker/mcp/catalogo.ts`: in uno strumento della sua area (le
letture con `richiesta`, le scritture con il loro livello) oppure in `ESCLUSE` con il motivo. Se restituisce campi con
contatti nuovi, aggiungerli a `CONTATTI` in `filtro.ts`.

### Provare in locale

`npm run dev`, accendere la funzione dal pannello, poi collegare l'indirizzo `http://localhost:5173/mcp` da un client
MCP che gira sullo stesso computer (per esempio MCP Inspector, `npx @modelcontextprotocol/inspector`). I test sono in
`tests/api/connettore.test.ts`.
