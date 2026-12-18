## 1. PR 1: fondamenta (Cloudflare e dipendenze)

- [ ] 1.1 Creare i namespace KV `tre-quinti-oauth` (produzione) e `tre-quinti-oauth-anteprima` (anteprima e Preview), con l'ok di Matteo
- [ ] 1.2 Binding `OAUTH_KV` in `wrangler.jsonc` per produzione, `env.anteprima` e `previews`; `npm run cf-typegen`
- [ ] 1.3 Aggiungere `@cloudflare/workers-oauth-provider` e `@modelcontextprotocol/server` con `npm install` (Node 24, npm 11) e controllare la dimensione del Worker nel build
- [ ] 1.4 Funzione `connettore_mcp` in `src/shared/funzioni.ts`, spenta di partenza

## 2. PR 1: database

- [ ] 2.1 Tabelle `registro_connettore` e `conferme_connettore` in `schema.sql` e migrazione nuova in `migrations/` (numero successivo all'ultimo di `main`)
- [ ] 2.2 Pulizia giornaliera: registro oltre 12 mesi e conferme scadute

## 3. PR 1: richieste interne

- [ ] 3.1 `src/worker/mcp/interne.ts` con la `WeakMap<Request, Utente>` e la funzione che chiama una rotta del pannello con `app.fetch`
- [ ] 3.2 `richiediLogin`, protezione della beta e rimando al dominio principale riconoscono le richieste interne
- [ ] 3.3 Test: una richiesta esterna non entra mai nella mappa, una richiesta interna di un socio non passa le rotte del direttivo

## 4. PR 1: OAuth e collegamento

- [ ] 4.1 `src/worker/mcp/oauth.ts`: server di autorizzazione e risorsa per origine, scope `direttivo`, durate dei token, registrazione dinamica con limite per IP
- [ ] 4.2 Rotte `/.well-known/*`, `/oauth/token`, `/oauth/registra`, `/oauth/revoca`, `/oauth/autorizza` prima della protezione della beta e del login
- [ ] 4.3 `POST /api/collega` (conferma o annulla), solo direttivo attivo senza cambio password in sospeso, funzione accesa
- [ ] 4.4 Pagina `/area/collega` caricata a parte, con ritorno dopo l'accesso Google o password
- [ ] 4.5 Controllo a ogni chiamata: utente attivo, ruolo direttivo, funzione accesa, collegamento sotto i 30 giorni
- [ ] 4.6 `GET/DELETE /api/collegamenti` (propri) e `/api/admin/collegamenti` (tutto il direttivo); riga in "Dispositivi collegati"
- [ ] 4.7 Test API: registrazione, autorizzazione con PKCE, token, rifiuto di socio, funzione spenta, ruolo tolto, collegamento scaduto, scollegamento

## 5. PR 1: server MCP, catalogo e letture

- [ ] 5.1 `src/worker/mcp/catalogo.ts` con tutte le rotte `/api/admin/*` classificate (lettura, scrittura, irreversibile, esclusa); schemi Zod condivisi spostati in `src/shared/schemi.ts` dove mancano
- [ ] 5.2 Test di copertura: ogni rotta del direttivo è nel catalogo, ogni voce esiste, ogni strumento ha descrizione e area
- [ ] 5.3 Filtro dei contatti sul risultato, taglio a 200 righe, strumento `contatti`
- [ ] 5.4 `src/worker/mcp/server.ts` con `createMcpHandler` senza stato, import dinamico solo per `/mcp`, annotazioni MCP dalla natura
- [ ] 5.5 Registro di ogni chiamata e limite di 120 chiamate ogni 10 minuti per persona
- [ ] 5.6 `src/worker/mcp/guide.ts`: istruzioni del server, risorsa guida per area (testo breve più strumenti dal catalogo), prompt ricorrenti
- [ ] 5.7 Test API delle letture per area: stessi dati del pannello, nessun contatto negli elenchi, registro scritto

## 6. PR 1: interfaccia, informativa e documentazione

- [ ] 6.1 Card "Connettore per assistenti AI" nelle Impostazioni del direttivo: indirizzo, istruzioni per Claude e ChatGPT, collegamenti attivi con "Scollega", ultime chiamate (caricata a parte)
- [ ] 6.2 Rotte finte in `src/app/anteprima/server.ts` per card, pagina di collegamento e dispositivi
- [ ] 6.3 Paragrafo nell'informativa in `src/app/dati.ts`
- [ ] 6.4 `docs/connettore-mcp.md`, `README.md`, riga in AGENTS.md sul catalogo del connettore per ogni rotta nuova
- [ ] 6.5 Revisione Impeccable (critique e audit, 390 e 1440 px, chiaro e scuro) di card, pagina di collegamento e dispositivi
- [ ] 6.6 `npm run check`, `npm run test:e2e`, peso del primo caricamento invariato, PR e merge a CI verde
- [ ] 6.7 Prova sull'anteprima con Claude e ChatGPT, misura della CPU con `wrangler tail`

## 7. PR 2: scritture

- [ ] 7.1 Registrare come strumenti le voci con natura `scrittura`, con annotazioni e descrizioni
- [ ] 7.2 Test API per area: lo strumento produce lo stesso risultato del pannello (dati, registro delle modifiche, errori)
- [ ] 7.3 Guide aggiornate, `npm run check`, PR e merge a CI verde, prova sull'anteprima

## 8. PR 3: azioni irreversibili con conferma nel sito

- [ ] 8.1 Richieste di conferma: salvataggio di persona, strumento, parametri e riepilogo, codice casuale salvato come hash, scadenza 10 minuti, uso singolo
- [ ] 8.2 Riepiloghi per comunicazioni ed email, cancellazioni, Partiamo, unione di soci, annullamento di un'uscita, rifiuto di un'adesione
- [ ] 8.3 `GET/POST /api/conferme-connettore/:codice` (conferma e annulla) e pagina `/area/conferma/:codice` caricata a parte, con ritorno dopo l'accesso
- [ ] 8.4 Strumento `esito_conferma`; rotte finte in `src/app/anteprima/server.ts`
- [ ] 8.5 Test: niente effetti senza il tocco nel sito, link di un'altra persona, scaduto, già usato, annullato, funzione spenta, chiamata senza sessione
- [ ] 8.6 Revisione Impeccable della pagina di conferma, guide aggiornate, `npm run check`, `npm run test:e2e`, PR e merge a CI verde, prova sull'anteprima

## 9. Chiusura

- [ ] 9.1 Dopo "pubblica" e la prova di Matteo in produzione, archiviare la change
