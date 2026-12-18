## Why

Il pannello del direttivo è cresciuto fino a più di cento azioni divise in tante schede: per sapere chi non ha
ancora rinnovato, quanti posti restano a un'uscita, segnare le presenze o preparare la prossima uscita bisogna
sapere dove cercare. Con un connettore MCP chi è nel direttivo può fare le stesse cose in linguaggio naturale da
Claude, ChatGPT o un altro assistente compatibile, anche dal telefono, con lo stesso accesso di oggi. Proposta
accettata da Matteo il 18 dicembre 2026, che ha chiesto di avere subito tutto il pannello, scritture comprese, e la
documentazione dentro il connettore.

## What Changes

- **Connettore per il direttivo.** Il Worker espone un server MCP remoto all'indirizzo `/mcp` del sito. Chi è nel
  direttivo lo aggiunge al proprio assistente, entra con l'account del sito (Google o password, come oggi) e conferma
  il collegamento in una pagina del sito che dice cosa potrà fare.
- **Tutto il pannello del direttivo.** Gli strumenti del connettore coprono le azioni del pannello: eventi e pagine
  delle uscite, iscritti e lista d'attesa, presenze e Partiamo, soci, tessere, quote e rinnovi, richieste di adesione,
  solleciti, comunicazioni e avvisi, statistiche, registro, idee e badge. Ogni strumento usa dentro il Worker la stessa
  rotta del pannello con la stessa persona: stessi controlli, stesso registro delle modifiche, stesse copie sui fogli.
- **Restano solo dal sito** le azioni sugli accessi (password, ruolo Direttivo, disattivazione, collegamento Google),
  i dispositivi collegati e l'interruttore del connettore stesso (scelta da confermare con Matteo).
- **Protezioni sulle scritture.** Ogni strumento dichiara se legge soltanto o se modifica, e se la modifica è
  irreversibile. Le azioni irreversibili (email e comunicazioni agli iscritti, cancellazioni, Partiamo, unione di due
  soci, annullamento di un'uscita) l'assistente le prepara soltanto: risponde con un riepilogo e un link al sito, e
  l'azione parte solo quando la persona lo apre con il suo accesso e preme "Conferma". Il link vale per lei sola, 10
  minuti, una volta. Scelta di Matteo: l'assistente non può confermare da solo.
- **Contatti solo su richiesta.** Elenchi di soci e iscritti senza email, telefoni e contatti di emergenza; per
  averli c'è uno strumento apposito, che compare nel registro.
- **Documentazione dentro il connettore.** Istruzioni generali per l'assistente, una guida per ogni area del
  pannello come risorsa da leggere e alcuni prompt pronti (controllo quote, preparare la prossima uscita, riepilogo
  dopo un'uscita).
- **Accesso vero e revocabile.** OAuth 2.1 con PKCE e registrazione dinamica dei client. Ogni chiamata ricontrolla che
  la persona sia attiva, nel direttivo e che la funzione sia accesa; un collegamento dura al massimo 30 giorni, come
  la sessione del direttivo, e si scollega dal Profilo o dalla card del direttivo.
- **Registro di ogni chiamata.** Chi, con quale app, quale strumento, con quali parametri ed esito; mai i dati
  restituiti. Visibile al direttivo, cancellato dopo 12 mesi.
- **Interruttore "Connettore per assistenti AI"** in "Funzioni del sito", spento di partenza.
- **Card "Connettore per assistenti AI"** nelle Impostazioni del direttivo: indirizzo da copiare, istruzioni per
  Claude e ChatGPT, collegamenti attivi di tutto il direttivo con "Scollega", ultime chiamate.

Il lavoro arriva in tre PR in sequenza, tutte dentro questa change: 1) collegamento, interruttore, registro,
documentazione e strumenti in lettura; 2) scritture normali; 3) azioni irreversibili con la conferma nel sito.

Resta fuori: accesso dei soci o dei volontari; azioni sugli accessi (sopra); quiz della serata, che ha la sua area;
registrazione dei client tramite documento di metadati (CIMD), che richiede un flag di compatibilità sul Worker e
si può aggiungere dopo; notifiche dal sito verso l'assistente.

Dati personali (GDPR): il direttivo vede già questi dati nel pannello, ma con il connettore i dati richiesti passano
dall'assistente scelto da chi si collega (Anthropic per Claude, OpenAI per ChatGPT) e restano nella sua
conversazione. Per questo i contatti si danno solo su richiesta, l'informativa privacy lo dice e la guida chiede di
disattivare l'uso delle conversazioni per l'addestramento. Sicurezza: una seconda porta d'ingresso al pannello,
protetta da OAuth con token brevi salvati solo come hash, controllo del ruolo a ogni chiamata, conferma nel sito per
l'irreversibile, accessi esclusi, limite di chiamate per persona e di registrazioni per IP.

## Capabilities

### New Capabilities
- `connettore-mcp`: server MCP remoto del direttivo: collegamento OAuth, strumenti con le stesse regole del pannello,
  conferma nel sito per l'irreversibile, contatti su richiesta, documentazione, registro delle chiamate, scollegamento, interruttore.

### Modified Capabilities
- `privacy`: l'informativa dice che il direttivo può usare il pannello tramite un assistente AI collegato, quali
  fornitori ricevono i dati e come si limitano.

## Impact

- Codice nuovo: `src/worker/mcp/` (server MCP, catalogo degli strumenti, OAuth, conferme, registro, guide), le pagine
  di collegamento e di conferma e la card del direttivo in `src/app/pagine/area/`, caricate a parte.
- Codice toccato: `src/worker/index.ts` (rotte `/mcp`, `/oauth/*`, `/.well-known/*`), il controllo del login in
  `src/worker/rotte/autenticazione.ts` e la protezione della beta (riconoscono le chiamate interne del connettore),
  `src/shared/funzioni.ts`, `src/shared/tipi.ts`, `src/app/dati.ts` (informativa), `Dispositivi.tsx`,
  `src/app/anteprima/server.ts`, pulizia giornaliera.
- Dipendenze nuove (zona sensibile, previste da questa change): `@cloudflare/workers-oauth-provider` e
  `@modelcontextprotocol/server` (SDK ufficiale MCP v2). Solo lato Worker: il peso del primo caricamento non cambia.
- Configurazione Cloudflare (zona sensibile, prevista da questa change): namespace KV `OAUTH_KV` per produzione e uno
  per anteprima e Preview in `wrangler.jsonc`. Nessun Durable Object nuovo.
- Database: tabelle `registro_connettore` e `conferme_connettore` in `schema.sql` e una migrazione nuova in
  `migrations/` (numero da ricontrollare prima del merge).
- Login e permessi (zona sensibile, prevista da questa change): nuova via d'accesso al pannello per il ruolo
  direttivo.
- Documentazione: `docs/connettore-mcp.md`, `README.md`.
