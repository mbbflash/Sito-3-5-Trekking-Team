## 1. PR 1: fondamenta (Cloudflare e dipendenze)

- [x] 1.1 Creare i namespace KV `tre-quinti-oauth` (produzione) e `tre-quinti-oauth-anteprima` (anteprima e Preview), con l'ok di Matteo
- [x] 1.2 Binding `OAUTH_KV` in `wrangler.jsonc` per produzione, `env.anteprima` e `previews`; `npm run cf-typegen`
- [x] 1.3 Aggiungere `@cloudflare/workers-oauth-provider` e `@modelcontextprotocol/server` con `npm install` (Node 24, npm 11) e controllare la dimensione del Worker nel build
- [x] 1.4 Voci KV nella scheda Consumi (`src/worker/consumi.ts`, tipi, anteprima): letture, scritture, cancellazioni, elenchi di oggi e spazio; test con risposta GraphQL finta
- [x] 1.5 Freno: con le scritture KV al 90% il connettore rifiuta nuove registrazioni di client
- [x] 1.6 Funzione `connettore_mcp` in `src/shared/funzioni.ts`, spenta di partenza

## 2. PR 1: database

- [x] 2.1 Tabelle `registro_connettore`, `collegamenti_connettore`, `conferme_connettore` e `modifiche_connettore` in `schema.sql` e migrazione nuova in `migrations/` (numero successivo all'ultimo di `main`)
- [x] 2.2 Pulizia giornaliera: registro oltre 12 mesi, conferme e modifiche scadute, collegamenti non più validi

## 3. PR 1: richieste interne

- [x] 3.1 `src/worker/lib/interne.ts` con la `WeakMap<Request, number>` e `src/worker/mcp/sito.ts` con la funzione che chiama una rotta del pannello con `app.fetch`
- [x] 3.2 `sessioneCorrente` (quindi `richiediLogin` e `direttivo(c)`) riconosce le richieste interne; protezione della beta e rimando al dominio principale non le fermano
- [x] 3.3 Test: una richiesta esterna non entra mai nella mappa, una richiesta interna di un socio non passa le rotte del direttivo

## 4. PR 1: OAuth e collegamento

- [x] 4.1 `src/worker/mcp/oauth.ts`: server di autorizzazione e risorsa per origine, scope `direttivo`, durate dei token, registrazione dinamica con limite per IP
- [x] 4.2 Rotte `/.well-known/*`, `/oauth/token` (anche revoca), `/oauth/registra`, `/oauth/autorizza` prima della protezione della beta e del login
- [x] 4.3 `POST /api/collega` (conferma con permesso "Solo lettura" o "Lettura e modifiche", oppure annulla), solo direttivo attivo senza cambio password in sospeso, funzione accesa
- [x] 4.4 Pagina `/area/collega` caricata a parte, con ritorno dopo l'accesso Google o password
- [x] 4.5 Controllo a ogni chiamata: utente attivo, ruolo direttivo, funzione accesa, collegamento sotto i 30 giorni, permesso del collegamento
- [x] 4.6 `/api/collegamenti` (propri: elenco, permesso, scollega) e `/api/admin/collegamenti` (tutto il direttivo); righe in "Dispositivi collegati" con permesso e Scollega
- [x] 4.7 Test API: registrazione, autorizzazione con PKCE, token, rifiuto di socio, funzione spenta, ruolo tolto, collegamento scaduto, scollegamento

## 5. PR 1: server MCP, catalogo e letture

- [x] 5.1 `src/worker/mcp/catalogo.ts` con tutte le rotte `/api/admin/*` classificate (lettura, scrittura, importante, irreversibile, esclusa)
- [x] 5.2 Test di copertura: ogni rotta del direttivo è nel catalogo, ogni voce esiste, nomi unici, letture senza effetti, accessi esclusi
- [x] 5.3 Filtro dei contatti sul risultato, taglio a 200 righe, strumento `contatti`
- [x] 5.4 `src/worker/mcp/server.ts` con `createMcpHandler` senza stato, import dinamico solo per `/mcp`, annotazioni MCP dal livello
- [x] 5.5 Registro di ogni chiamata e limite di 120 chiamate ogni 10 minuti per persona
- [x] 5.6 `src/worker/mcp/guide.ts`: istruzioni del server, risorsa guida per area (testo breve più strumenti dal catalogo), prompt ricorrenti
- [x] 5.7 Test API delle letture per area: stessi dati del pannello, nessun contatto negli elenchi, registro scritto

## 6. PR 1: interfaccia, informativa e documentazione

- [x] 6.1 Card "Connettore per assistenti AI" nelle Impostazioni del direttivo: indirizzo, istruzioni per Claude e ChatGPT, collegamenti attivi con "Scollega", ultime chiamate (caricata a parte)
- [x] 6.2 Rotte finte in `src/app/anteprima/server.ts` per card, pagina di collegamento e dispositivi
- [x] 6.3 Paragrafo nell'informativa in `src/app/dati.ts`
- [x] 6.4 `docs/connettore-mcp.md`, `README.md`, riga in AGENTS.md sul catalogo del connettore per ogni rotta nuova
- [x] 6.5 Revisione Impeccable (critique e audit, 390 e 1440 px, chiaro e scuro) di card, pagina di collegamento e dispositivi
- [x] 6.6 `npm run check`, `npm run test:e2e`, peso del primo caricamento invariato, PR e merge a CI verde
- [ ] 6.7 Prova sull'anteprima con Claude e ChatGPT, misura della CPU con `wrangler tail`

## 7. PR 2: scritture normali e importanti

- [x] 7.1 Strumenti di livello `scrittura` con `annulla.leggi` e `annulla.inversa` (o `annulla: { no: motivo }`), input con schemi tipati e `corpo` che rimanda allo schema della rotta; il test di copertura controlla che ogni scrittura dichiari l'annulla, ogni importante il riepilogo e che i campi mandati esistano nello schema della rotta
- [x] 7.2 `annulla_modifica` e pulsante "Annulla" nelle ultime chiamate della card, valido 10 minuti, rifiutato se il dato è cambiato
- [x] 7.3 Strumenti di livello `importante` con anteprima e codice (impronta dei parametri, 10 minuti, uso singolo)
- [x] 7.4 Tetti: 30 modifiche all'ora e un invio di gruppo ogni 10 minuti per persona, con invito a continuare dal sito
- [x] 7.5 Test API per area: lo strumento produce lo stesso risultato del pannello (dati, registro delle modifiche, errori); annulla, anteprima, permesso "Solo lettura" e tetti
- [ ] 7.6 Guide aggiornate, revisione Impeccable della card con "Annulla", `npm run check`, PR e merge a CI verde, prova sull'anteprima

## 8. PR 3: azioni irreversibili con conferma nel sito

- [x] 8.1 Richieste di conferma nel sito: salvataggio di persona, strumento, parametri e riepilogo, codice casuale salvato come hash, scadenza 10 minuti, uso singolo
- [x] 8.2 Riepiloghi per comunicazioni ed email, cancellazioni, Partiamo, unione di soci, annullamento di un'uscita, rifiuto di un'adesione
- [x] 8.3 `GET/POST /api/conferme-connettore/:codice` (conferma e annulla) e pagina `/area/conferma/:codice` caricata a parte, con ritorno dopo l'accesso
- [x] 8.4 Strumento `esito_conferma`; avviso email agli altri del direttivo dopo ogni conferma; rotte finte in `src/app/anteprima/server.ts`
- [x] 8.5 Test: niente effetti senza il tocco nel sito, link di un'altra persona, scaduto, già usato, annullato, funzione spenta, chiamata senza sessione
- [ ] 8.6 Revisione Impeccable della pagina di conferma, guide aggiornate, `npm run check`, `npm run test:e2e`, PR e merge a CI verde, prova sull'anteprima

## 9. Chiusura

- [ ] 9.1 Dopo "pubblica" e la prova di Matteo in produzione, archiviare la change
