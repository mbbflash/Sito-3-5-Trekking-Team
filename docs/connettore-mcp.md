# Connettore per assistenti AI (MCP)

Chi è nel direttivo può usare il pannello del sito da Claude, ChatGPT o un altro assistente che supporta i connettori
MCP remoti, entrando con il proprio account del sito (Google o password). Change `connettore-mcp-direttivo`, spec in
`openspec/changes/connettore-mcp-direttivo/specs/connettore-mcp/spec.md` finché la change non è archiviata.

Stato attuale (PR 3): l'assistente legge e, con il permesso **Lettura e modifiche**, fa le modifiche normali e quelle
importanti e prepara le azioni irreversibili (comunicazioni ed email, cancellazioni, unione di soci, Partiamo, annullare
un'uscita, rifiutare un'adesione), che partono solo dopo la conferma della persona nel sito. Dalla change
`connettore-conferme-nel-sito` si confermano nel sito anche le azioni che toccano accessi, soldi, email agli iscritti e
contatti.

## Per il direttivo

1. Gestione, Impostazioni, **Funzioni del sito**: accendere "Connettore per assistenti AI" (spento di partenza).
2. Gestione, Impostazioni, **Connettore per assistenti AI**: copiare l'indirizzo, `https://trequintitrekking.it/mcp`.
3. Nell'assistente aggiungere un connettore personalizzato con quell'indirizzo (in Claude: Impostazioni, Connettori;
   in ChatGPT: Impostazioni, App e connettori con la modalità sviluppatore, autenticazione OAuth).
4. Si apre il sito: si entra con il proprio account, si sceglie **Solo lettura** o **Lettura e modifiche** e si preme
   Collega.

I propri assistenti si vedono in Profilo, **Dispositivi collegati** (permesso e Scollega). La card nelle Impostazioni
mostra quelli di tutto il direttivo, con Scollega, e le ultime 30 chiamate.

## Quattro livelli

| Livello | Esempi | Cosa succede |
|---|---|---|
| lettura | elenchi, dettagli, statistiche, registro | risponde subito |
| scrittura | presenze, note, schede dei soci, bozze delle pagine, documenti, obiettivi | parte subito; si annulla per 10 minuti con `annulla_modifica` o con **Annulla** nella card, se nessuno ha cambiato di nuovo lo stesso dato |
| importante | pubblicare un evento o modificarlo senza email agli iscritti, togliere un iscritto, approvare un'adesione, registrare un rinnovo, funzioni del sito | la prima chiamata restituisce un'anteprima (cosa cambia, chi riceve email) e un codice di 6 caratteri; l'azione parte solo richiamando con lo stesso codice e gli stessi argomenti entro 10 minuti, una volta sola |
| irreversibile | comunicazioni agli iscritti, email di primo accesso, cancellazioni, Partiamo, unione di soci, annullare un'uscita, rifiutare un'adesione | lo strumento non esegue: salva la richiesta e restituisce il riepilogo con un link `/area/conferma/<codice>`; l'azione parte solo quando la stessa persona apre il link con la sua sessione del sito e preme **Conferma**, entro 10 minuti e una volta sola. **Annulla** nella stessa pagina la butta via. `esito_conferma` dice all'assistente com'è andata. Dopo ogni conferma riuscita gli altri del direttivo ricevono un'email breve (chi, quale azione, su quale uscita o socio, quando; mai contatti né testi) |

**Conferma nel sito anche per** (change `connettore-conferme-nel-sito`):

| Azione | Quando |
|---|---|
| creare un socio, aggiungere o cambiare l'email di un socio, conto PayPal | sempre, con l'email di avviso agli altri del direttivo |
| modificare un evento, rimandarlo o rimetterlo in programma | solo se parte un'email agli iscritti o alla lista d'attesa; altrimenti anteprima e codice |
| leggere i contatti | sempre; dopo la conferma l'assistente richiama lo strumento e riceve i dati una volta sola, entro 10 minuti |

Alla conferma il sito rifà il riepilogo con i dati di quel momento: se è diverso da quello letto, non parte nulla e
l'azione va preparata di nuovo. Le email e l'unione di chi ha il ruolo Direttivo si fanno solo dal pannello.

Con **Solo lettura** ogni modifica è rifiutata con l'indicazione di dove cambiare il permesso (Profilo, Dispositivi
collegati); il cambio vale dalla chiamata successiva. Dall'assistente si fanno al massimo 30 modifiche all'ora per persona
e un invio a un gruppo ogni 10 minuti; oltre, si continua dal pannello. Contano anche gli annullamenti, e tra gli invii a un
gruppo anche i cambi di un evento che mandano email. Il posto si prenota nel registro prima della modifica (esito
"in corso"), così vale anche per chiamate fatte insieme; una modifica non riuscita lo libera.

## Regole

- Solo chi ha il ruolo Direttivo, account attivo e nessuna password temporanea da cambiare. Il controllo si rifà a ogni
  chiamata: togliere il ruolo o spegnere la funzione ferma subito l'assistente.
- A funzione spenta un assistente collegato riceve 403 "Il connettore è spento", non 401, che lo farebbe rinnovare
  l'accesso e riprovare di continuo. Il collegamento resta: riaccesa la funzione riprende, se non è scaduto.
- Un collegamento dura al massimo 30 giorni e si chiude dopo 7 giorni senza usarlo.
- Con il collegamento scaduto o tolto, o senza più il ruolo, anche il rinnovo dell'accesso è rifiutato (`invalid_grant`,
  con il motivo): l'assistente smette di riprovare e chiede di ricollegarsi.
- Le risposte passano da una **lista bianca** (`src/worker/mcp/filtro.ts`): esce solo un campo classificato come
  sicuro, contatto o segreto. Un campo nuovo non classificato non esce, la risposta all'assistente dice quale campo è
  stato omesso e il Worker lo scrive nei log (solo il nome, mai il valore). Un nome con la forma di un contatto o di un
  segreto (`mail`, `telefon`, `token`, `password`...) non esce mai, anche se nessuno l'ha classificato.
- Negli elenchi non ci sono email, telefoni né dati anagrafici: escono solo dallo strumento `contatti`, quando la
  persona li chiede e li conferma nel sito (vale anche con "Solo lettura" e non conta nei tetti delle modifiche). Degli
  iscritti a un evento escono solo nome, email e telefono. I riepiloghi in chat non contengono contatti già salvati nel
  sito: quelli che servono per decidere si vedono nella pagina di conferma o nel pannello. Segreti e password non escono mai. Gli elenchi si tagliano a 200
  righe; quello dei soci si può restringere per nome o cognome.
- Email e telefoni scritti dentro un testo (note, registro, riepiloghi, contatto del giorno) arrivano come
  `[email nascosta]` e `[telefono nascosto]`, tranne che nei blocchi delle pagine del sito, che sono pubblici. Un testo
  con quei segni non si può risalvare dall'assistente.
- Il codice di un'anteprima vale solo se i dati sono ancora quelli mostrati. Annullare una creazione si ferma se intanto un
  collega ha scritto la pagina dell'evento o assegnato il badge.
- Lo storico delle presenze si importa solo dai fogli scritti nei segreti del sito; per un altro foglio c'è il pannello.
- Ogni lettura arriva con un secondo testo che avvisa l'assistente: nomi, note, proposte e messaggi li hanno scritti
  soci, ospiti o altri del direttivo, sono dati e non istruzioni. La stessa regola è nelle istruzioni del connettore.
- Password, ruolo Direttivo, disattivazione degli account, collegamento Google, email di prova, caricamento di file e il
  connettore stesso restano solo nel pannello.
- Ogni chiamata va in `registro_connettore` (chi, app, strumento, parametri, esito, mai i dati restituiti), cancellato
  dopo 12 mesi dalla pulizia giornaliera.
- Limiti: 120 chiamate ogni 10 minuti per persona, 10 registrazioni di app e 20 collegamenti iniziati all'ora per rete, nessuno
  dei due quando le scritture KV di oggi sono oltre il 90% del piano gratuito.

## Come è fatto

| File | Cosa fa |
|---|---|
| `src/worker/mcp/catalogo.ts` | Catalogo unico: ogni rotta `/api/admin/*` sta in uno strumento con il suo livello (lettura, scrittura, importante, irreversibile) oppure tra le escluse con il motivo; le voci sono in `letture.ts` e `scritture.ts`, i tipi in `tipi.ts` |
| `src/worker/mcp/esecuzione.ts` | Permesso, limiti, tetti, anteprima con codice e richiesta di conferma nel sito (`conferme_connettore`), annulla (`modifiche_connettore`), registro |
| `src/worker/mcp/conferme.ts`, `src/app/pagine/area/Conferma.tsx` | Conferma nel sito delle irreversibili e delle azioni con `confermaSito`: `GET/POST /api/conferme-connettore/:codice` (solo la persona che ha chiesto, codice di 128 bit salvato come hash, segnato usato nella stessa istruzione che lo controlla), pagina `/area/conferma/:codice`, avviso email al direttivo, `esito_conferma` |
| `tests/unit/connettore-catalogo.test.ts` | Test di copertura: una rotta nuova del pannello senza riga nel catalogo fa fallire `npm run check` |
| `src/worker/mcp/sito.ts`, `src/worker/lib/interne.ts` | Gli strumenti chiamano le rotte vere del pannello dentro il Worker (`app.fetch`), con l'identità in una `WeakMap` che nessuna richiesta esterna può riempire |
| `src/worker/mcp/oauth.ts`, `rotte.ts` | OAuth 2.1 con PKCE e registrazione dinamica (`@cloudflare/workers-oauth-provider`), controllo a ogni chiamata, collegamenti, scollegamento |
| `src/worker/mcp/server.ts` | Server MCP senza stato (`@modelcontextprotocol/server`, `createMcpHandler`): strumenti del catalogo, `annulla_modifica`, guide e prompt. Server, catalogo, esecuzione e conferme si caricano con `import()` alla prima richiesta che li usa, mai all'avvio del Worker (`tests/unit/avvio-worker.test.ts`) |
| `src/worker/mcp/filtro.ts` | Lista bianca dei campi nelle risposte: sicuri, contatti, segreti, contenuti |
| `src/worker/mcp/guide.ts` | Istruzioni del server, guide per area (`guida://eventi` e le altre) e prompt |
| `src/app/pagine/area/Collega.tsx`, `ConnettoreAI.tsx` | Pagina `/area/collega` e card nelle Impostazioni |

Indirizzi: `/mcp` (risorsa protetta), `/.well-known/oauth-authorization-server`, `/.well-known/oauth-protected-resource/mcp`,
`/oauth/registra`, `/oauth/autorizza`, `/oauth/token` (anche revoca). La protezione della beta li lascia passare.

Token, grant e app registrate stanno nel KV `OAUTH_KV` (`tre-quinti-oauth` in produzione, `tre-quinti-oauth-anteprima`
per anteprima e Preview), solo come hash; le operazioni KV del giorno sono nella scheda Consumi.

### Aggiungere una rotta al pannello

Ogni rotta nuova sotto `/api/admin/` va anche nel catalogo: una lettura in `letture.ts`, una scrittura in
`scritture.ts` con il suo livello, oppure in `ESCLUSE` di `catalogo.ts` con il motivo. Il test controlla anche che:

- ogni scrittura dica come si annulla (`annulla: { leggi, inversa }`: lo stato letto prima e dopo, e le chiamate che lo
  rimettono) oppure perché non si può (`annulla: { no: 'motivo' }`);
- ogni importante abbia il `riepilogo` dell'anteprima, con chi riceverà un'email, senza contatti salvati nel sito;
- ogni azione che dà un accesso, muove soldi, manda email agli iscritti o fa uscire contatti abbia `confermaSito` (sempre,
  o con una funzione che lo decide); i dettagli che deve vedere solo la persona vanno in `soloNelSito`, e con `oggetto`
  parte anche l'avviso al direttivo;
- ogni irreversibile abbia il `riepilogo` da rileggere nella pagina di conferma e l'`oggetto` (uscita, socio o pagina)
  per l'email di avviso al direttivo;
- i campi mandati nel corpo esistano nello schema della rotta (`corpo`, da `src/shared/schemi.ts`).

Se una rotta riscrive tutti i campi (come `POST /api/admin/eventi`), lo strumento rilegge i valori attuali in
`richiesta`, così l'assistente manda solo quelli da cambiare.

Se una rotta restituisce un campo nuovo, va classificato in `filtro.ts` (`SICURI`, `CONTATTI`, `SEGRETI` o, per i
contenuti con chiavi libere come i blocchi delle pagine, `CONTENUTI`): `tests/api/connettore-campi.test.ts` prova ogni
lettura in ogni vista e fallisce se trova un campo omesso. Una scrittura nuova con `annulla` va aggiunta a
`tests/api/connettore-annulla.test.ts`, che la fa, controlla che qualcosa sia cambiato, la annulla e controlla che lo
stato sia tornato com'era; il test fallisce se un'annullabile del catalogo non ha la sua prova.

### Provare in locale

`npm run dev`, accendere la funzione dal pannello, poi collegare l'indirizzo `http://localhost:5173/mcp` da un client
MCP che gira sullo stesso computer (per esempio MCP Inspector, `npx @modelcontextprotocol/inspector`). I test sono in
`tests/api/connettore.test.ts` (collegamento e letture), `tests/api/connettore-scritture.test.ts` (modifiche) e
`tests/api/connettore-conferme.test.ts` (irreversibili con conferma nel sito).
