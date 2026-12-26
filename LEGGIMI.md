# Tre Quinti Trekking – app web

Sito pubblico (calendario uscite, iscrizione alle uscite aperte, richiesta di adesione) + area soci con login + pannello direttivo.
Gira su Cloudflare Workers con database D1 (gratuito per questi volumi).

## Pubblicazione (dalla dashboard, senza terminale)
Il sito vero è su **https://trequintitrekking.it** (change `dominio-principale`; prima era su
`beta.trequintitrekking.it`, che ora rimanda lì come `www.`). Si pubblica solo dal workflow manuale
**Pubblica in produzione** su GitHub: nessun merge pubblica da solo.

Preparazione già fatta a dicembre 2026, da rifare solo se si ricrea tutto da zero: database D1 `tre-quinti-db`
(id in `wrangler.jsonc`), bucket R2 `tre-quinti-foto` con giurisdizione UE, token Cloudflare usato da GitHub con i permessi
**Zone > Workers Routes > Edit**, **Zone > DNS > Edit** e **Account > Workers R2 Storage > Edit**, secret GitHub
`SETUP_CODE_PRODUZIONE` e primo account del direttivo creato da `/area` ("Primo avvio").

Prima di pubblicare va preparata la versione, cioè il numero e l'elenco delle novità in [CHANGELOG.md](CHANGELOG.md). Lo fa
un assistente AI quando gli chiedi di pubblicare (comando `npm run versione`, change `versioni-semantiche`). Se manca, il
workflow si ferma all'inizio e il sito resta com'è.

A ogni pubblicazione: GitHub > **Actions > Pubblica in produzione > Run workflow**, scrivi `PUBBLICA` e conferma. Il workflow esegue i
controlli, applica le migrazioni nuove del database (cartella `migrations/`, prima anteprima e poi produzione, mai dati
finti), pubblica e imposta `SETUP_CODE`. Nessun SQL da lanciare a mano nella console D1.
In alternativa chiedi a un assistente AI che lavora sulla repo di pubblicare: lo lancia lui, solo su tua richiesta.
Alla fine il piè di pagina mostra la nuova versione (per esempio "Versione 1.19.0, aggiornato il 9
gennaio 2027") e su GitHub compare una release con le novità, chi le ha fatte
e, in allegato, l'elenco dei componenti software di quella versione (file `sbom-...cdx.json`, utile per la sicurezza).
Il quiz ha un numero suo in fondo alla sua pagina (per esempio "Quiz 0.2.0"), che cambia solo quando cambia il quiz.
Per ricevere l'avviso a ogni pubblicazione: nella pagina della repo **Watch > Custom > Releases > Apply** (ognuno
dal proprio account GitHub; l'avviso arriva per email o nell'app, secondo le impostazioni di notifica).

Avviso "sito in costruzione" della beta (change `beta-avviso-costruzione`), finché il sito è in prova. Chi apre il
sito vede la pagina "Vetta in costruzione" con il pulsante **OK, entra**: niente parola segreta, il pulsante porta alla
pagina chiesta e il browser non rivede l'avviso per 30 giorni.
1. Nel **foglio soci** la scheda chiamata esattamente `Sito` ha in A1 `Avviso` (va bene anche il vecchio `Protezione`)
   e in B1 `ON`, oppure `OFF` per togliere l'avviso. Qualunque valore diverso da OFF, NO o 0 vale come ON. La riga
   `Parola segreta` non serve più e si può cancellare.
2. Il sito rilegge la scheda a ogni sincronizzazione del foglio, cioè ogni ora; per avere subito il cambio:
   Area soci > Direttivo > Soci > **Sincronizza ora**.
3. Se la scheda manca o non si legge resta l'ultimo valore letto. Prima della prima lettura l'avviso è acceso se sul
   Worker c'è il secret `BETA_PAROLA` o `BETA_PASSWORD` (Cloudflare > **Workers & Pages** > `tre-quinti-trekking` >
   **Settings > Variables and Secrets**); il loro valore non conta più. Con la riga `Avviso` nel foglio si possono
   cancellare, come `BETA_UTENTE`.
4. L'avviso compare solo alle pagine aperte dal browser: API, file e il quiz su `quiz.trequintitrekking.it` non lo
   mostrano.

Tornare indietro: Cloudflare > Workers & Pages > `tre-quinti-trekking` > **Deployments**, scegli la versione
precedente e *Rollback*. Il rimando da `beta.` si toglie da Settings > Domains & Routes, togliendo
`beta.trequintitrekking.it`.

Chi usa il terminale può fare gli stessi passi con `npx wrangler` (`d1 create`, `r2 bucket create`, `secret put`),
ma solo con il via di chi gestisce il sito. La pubblicazione passa sempre dal workflow **Pubblica in produzione**, che
applica le migrazioni, controlla il peso e scrive la versione: non c'è più un `npm run deploy` (change
pubblicazione-protetta).

## Flusso delle credenziali
Richiesta dal sito → **⚙ Richieste** → *Approva* (dopo aver incassato la quota) → l'app genera una password temporanea,
mostrata una sola volta, e prepara l'email di benvenuto con il pulsante "✉ Prepara email". Al primo accesso il socio deve sceglierne una sua.
Se la richiesta è stata fatta con Google non serve nessuna password: l'account Google è già collegato e l'email di
benvenuto invita a entrare con "Continua con Google".
Password dimenticata: **⚙ Soci** → *Nuova password* (funziona anche per chi entra solo con Google).
Account Google compromesso o telefono perso: **⚙ Soci** → *Rimuovi Google*; le sessioni del socio si chiudono e, se non
aveva una password, compare una password temporanea da consegnargli.
Soci iscritti di persona: **⚙ Soci** → *Aggiungi socio a mano*.

## Accesso con Google (change `accesso-google`)
Il pulsante "Continua con Google" compare nel login e nel modulo di adesione solo quando
il Worker ha i secret di Google. Tutto dalla dashboard, con l'account Google **dell'associazione**:

1. **Google Cloud** (console.cloud.google.com, progetto `sito-tre-quinti`) > API e servizi > **Google Auth Platform**
   > Inizia: nome app "Tre Quinti Trekking", email di assistenza dell'associazione, pubblico **Esterno**.
   In *Branding* il dominio `trequintitrekking.it`; in *Pubblico* premi **Pubblica app** (si usano solo nome ed
   email, Google non chiede verifiche).
2. *Client* > **Crea client** > Applicazione web. URI di reindirizzamento autorizzati:
   `https://trequintitrekking.it/api/auth/google/callback`,
   `https://beta.trequintitrekking.it/api/auth/google/callback` (si può togliere qualche settimana dopo il passaggio al
   dominio principale), `https://quiz.trequintitrekking.it/api/auth/google/callback`,
   `https://tre-quinti-trekking-anteprima.matteo-19a.workers.dev/api/auth/google/callback` e
   `http://localhost:5173/api/auth/google/callback`.
   Il client secret si vede solo alla creazione: scaricare il JSON e conservarlo nel gestore password dell'associazione.
3. **Cloudflare** > Workers & Pages > `tre-quinti-trekking` (e poi `tre-quinti-trekking-anteprima`) > Settings >
   Variables and Secrets > *Add*, tipo **Secret**: `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET`. Consigliato
   `SESSION_SECRET` (una frase lunga a caso) per firmare i cookie temporanei del login e i link delle email; senza si
   usa il client secret, che dopo l'arrivo di `SESSION_SECRET` resta valido per le firme già fatte fino al 31 gennaio
   2027 (change `firme-con-chiave-propria`).
4. **Database**: le tabelle e le colonne dell'accesso con Google sono già su anteprima e produzione (dicembre 2026);
   le istruzioni SQL sono nella change archiviata `openspec/changes/archive/2026-12-10-accesso-google/`.

Per spegnere l'accesso con Google basta cancellare `GOOGLE_CLIENT_ID`: il pulsante sparisce e restano le password.
Prove su iPhone e Android fatte a dicembre 2026.

## App installabile (PWA)
Il sito si può installare sul telefono (pulsante "Installa l'app" nel menu, su iPhone Condividi > Aggiungi alla schermata Home) e mostra calendario e pagine delle uscite anche senza rete.
- Il service worker lo prepara il build da solo: a ogni
  pubblicazione che cambia qualcosa chi ha il sito aperto vede "Nuova versione disponibile", senza nulla da fare a mano.
- Se il service worker desse problemi, sostituisci il contenuto di `src/app/pwa/sw.ts` con questo e ripubblica; si disattiva e svuota le cache su tutti i dispositivi (la riga con `__WB_MANIFEST` serve al build):
  ```ts
  export {};
  declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: unknown };
  void self.__WB_MANIFEST;
  self.addEventListener('install', () => void self.skipWaiting());
  self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.map((n) => caches.delete(n)))).then(() => self.registration.unregister())));
  ```

## Calendario
`/calendario.ics` è un feed: incollandolo in Google Calendar ("Da URL") o sull'iPhone le uscite si aggiornano da sole.

## Sicurezza inclusa
Password cifrate (PBKDF2), cookie HttpOnly/Secure, blocco dopo 8 tentativi errati, cambio password obbligatorio, campo anti-spam nei moduli.

## Import del vecchio sito
Archivio escursioni e foto di trequintitrekking.it (change `import-vecchio-sito`): 70 uscite passate con la loro
pagina e foto, più tutte le altre immagini delle pagine in R2 come `/foto/vs-pagina-...`. **Importato sulla beta il
10 dicembre 2026**; le foto originali restano sul branch `claude/foto-vecchio-sito`. I passi servono solo per rifarlo.
1. GitHub > **Actions > Importa vecchio sito > Run workflow**, scrivi `IMPORTA`. Si può rilanciare: nessun doppione.
   Un assistente AI lo lancia solo se glielo chiedi.
2. Prova in locale (chi usa il terminale): prendi le foto con
   `git fetch origin claude/foto-vecchio-sito && git checkout FETCH_HEAD -- import/vecchio-sito/foto`, poi
   `node scripts/importa-archivio.ts --local` e `npm run dev`.
Per togliere tutto: `DELETE FROM eventi WHERE pagina LIKE '%/foto/vs-%'` dalla console D1 e i file `foto/vs-*` da R2.

## Backup
Ogni domenica il workflow **Copia del database** fa da solo una copia completa del database in R2 e la pulizia
notturna la porta anche nel Drive condiviso (segreto `BACKUP_CARTELLA`, sottocartella "Copie database"); si tengono le ultime 8. Passi,
stato nella scheda Consumi e ripristino in [docs/database.md](docs/database.md#copie-settimanali-del-database).
Copia a mano: `npx wrangler d1 export tre-quinti-db --remote --output=backup.sql`.

Il Worker fa ogni notte la pulizia dei dati personali scaduti (`triggers.crons` in `wrangler.jsonc`, vedi
[docs/foglio-iscrizioni.md](docs/foglio-iscrizioni.md#dati-personali)).

## Dominio trequintitrekking.it
Change `dominio-principale`. Il sito nuovo risponde su `trequintitrekking.it`; `www.` e `beta.` rimandano lì con la
stessa pagina; il vecchio Google Sites resta consultabile su `old.trequintitrekking.it`. La zona DNS è su Cloudflare
e ospita anche la posta di Google Workspace: i record **MX**, **TXT** (SPF), `google._domainkey` (DKIM) e `_dmarc` non
si toccano mai. Prima del passaggio la radice aveva un record A verso `62.149.128.151` (inoltro di Aruba verso www) e
`www` un CNAME verso `ghs.googlehosted.com` (Google Sites), entrambi con TTL 300; `*` e `ftp` erano CNAME verso
`www` rimasti da Aruba.

**1. Preparazione (nessun effetto sul sito)**
1. Cloudflare > `trequintitrekking.it` > **DNS > Records > Add record**: tipo `CNAME`, nome `old`, destinazione
   `ghs.googlehosted.com`, **Proxy status spento** (nuvola grigia, "DNS only").
2. Google Sites, il vecchio sito > ingranaggio **Impostazioni > Domini personalizzati > Avvia configurazione**:
   `old.trequintitrekking.it`. Un sito accetta fino a cinque domini, quindi `www` continua a funzionare. Se Google
   chiede di verificare il dominio, segui le istruzioni a schermo (record TXT nel DNS di Cloudflare). Prima di
   andare avanti controlla che `https://old.trequintitrekking.it` apra il vecchio sito (di solito pochi minuti, a
   volte qualche ora).
3. Google Cloud > progetto del sito > **Google Auth Platform > Client** > il client web > **URI di reindirizzamento
   autorizzati**: aggiungi `https://trequintitrekking.it/api/auth/google/callback` e salva, lasciando gli altri.
4. Il merge della change `dominio-principale` in `main` (non pubblica nulla).

**2. Il passaggio (pochi minuti, il sito è irraggiungibile per meno di un minuto)**
1. Foglio soci, scheda `Sito`: B1 su `OFF` per togliere l'avviso "Vetta in costruzione" (scelta del 14 dicembre
   2026), poi Area soci > Direttivo > Soci > **Sincronizza ora**.
2. Cloudflare > DNS > Records: cancella **solo** questi quattro record, in quest'ordine: `CNAME` `*` e `CNAME` `ftp`
   (avanzi di Aruba che puntano a www: senza www resterebbero appesi, e il `*` farebbe girare www su sé stesso),
   poi `CNAME` `www` e il record `A` di `trequintitrekking.it` (62.149.128.151). Cloudflare non collega un dominio al
   Worker se l'host ha già un record. Tutto il resto (MX, TXT, SRV, `google._domainkey`, `_dmarc`, i CNAME
   `qlv7kuwrcz3m`, `old`, `admin`, `autoconfig`, `_domainconnect`) resta com'è.
3. Subito dopo: GitHub > Actions > **Pubblica in produzione** > Run workflow, `PUBBLICA` (o "pubblica" all'assistente
   AI). Il workflow collega `trequintitrekking.it` e `www.trequintitrekking.it` al Worker e crea da solo i loro
   record DNS e certificati. Se fallisse con "Hostname already has externally managed DNS records", uno dei due
   record del punto 2 è rimasto: cancellalo e rilancia.
4. Google Sites > Impostazioni > Domini personalizzati: togli `www.trequintitrekking.it` (resta `old.`).

**3. Prove**
- `https://trequintitrekking.it` apre il sito nuovo, senza avviso; `www.` e `beta.` rimandano alla stessa pagina sul
  dominio principale; `/home-page` e `/archivio-escursioni` portano a home e archivio delle uscite.
- Login con email e password e con **Continua con Google** sul dominio principale; il quiz su `quiz.` come prima.
- `https://old.trequintitrekking.it` apre il vecchio sito.
- Per qualche minuto alcuni vedono ancora il vecchio sito su `www`: è la cache DNS (5 minuti).

**Da sapere**
- Chi era entrato sulla beta rifà il login una volta: i cookie valgono per un solo indirizzo.
- Chi aveva installato l'app dalla beta la toglie e la reinstalla da `trequintitrekking.it`; il service worker della
  beta si cancella da solo alla prima apertura.
- I rimandi restano nella cache del browser un giorno, non per sempre.

**Tornare indietro**
- Problema nel codice: Cloudflare > Workers & Pages > `tre-quinti-trekking` > **Deployments** > versione precedente >
  *Rollback*; i domini restano collegati.
- Ritorno a Google Sites: Workers & Pages > `tre-quinti-trekking` > Settings > **Domains & Routes**, togli
  `trequintitrekking.it` e `www.trequintitrekking.it`; poi ricrea in DNS il record `A` della radice verso
  `62.149.128.151`, il `CNAME` `www` verso `ghs.googlehosted.com` e i `CNAME` `*` e `ftp` verso
  `www.trequintitrekking.it` (tutti DNS only) e rimetti `www.trequintitrekking.it`
  nei domini personalizzati del Google Sites. Togli anche le due voci da `routes` in `wrangler.jsonc`, altrimenti la
  pubblicazione successiva prova a ricollegarli.

## Google e anteprime dei link
Ogni pagina pubblica ha il suo titolo e la sua anteprima quando la si condivide su WhatsApp o Telegram: per un evento
titolo, data, difficoltà e la foto dell'intestazione. La mappa del sito è su `https://trequintitrekking.it/sitemap.xml`
e si aggiorna da sola con le pagine e gli eventi pubblicati.

**Collegare Google Search Console** (una volta sola, gratis)
1. Apri [search.google.com/search-console](https://search.google.com/search-console) con l'account Google
   dell'associazione e scegli **Aggiungi proprietà** > **Dominio** > `trequintitrekking.it`.
2. Google mostra un record `TXT`: in Cloudflare > DNS aggiungi un record `TXT` sulla radice (`@`) con quel valore,
   poi torna su Search Console e premi **Verifica**.
3. Menu **Sitemap**: scrivi `sitemap.xml` e premi **Invia**.

Dopo qualche giorno Search Console mostra le pagine trovate, le ricerche da cui arrivano le persone ed eventuali
problemi. Le vecchie pagine di Google Sites rimandano già a quelle nuove. Per vedere l'anteprima di un link dopo una
modifica, WhatsApp e Telegram possono tenere quella vecchia per qualche ora.

## Pagine del sito
Area soci → Direttivo → **Pagine del sito**: Home, Associazione, Convenzioni, Domande frequenti, Contatti e le pagine
nuove, con lo stato (Pubblicata, Modifiche non pubblicate, Bozza), chi l'ha toccata per ultimo e quando.
- **Modifica** apre l'editor: la pagina si vede com'è sul sito. Clic su un testo per scriverci; clic su un blocco per
  vederne le impostazioni a destra (foto, elenchi di persone, domande, convenzioni, contatti, pulsanti). Da telefono le
  impostazioni si aprono dal basso col pulsante **Modifica** sul blocco.
- **Aggiungi un blocco** (a sinistra, o "+" tra due blocchi): testo, foto, galleria, punti con icona, riquadro,
  pulsante, intestazione con foto, fascia fotografica, persone, domande, convenzioni, contatti, invito a diventare socio
  e i blocchi che **si aggiornano da soli** (prossima uscita, uscite successive, ultima uscita, numeri).
- Le modifiche si salvano da sole nella **bozza** dopo qualche secondo ("Bozza salvata alle…"); i visitatori vedono
  sempre l'ultima versione pubblicata. **Annulla** e **Ripeti** (anche Ctrl+Z e Ctrl+Y) tornano indietro di un passo.
- **Telefono / Computer** cambia la larghezza della pagina; **Anteprima** la mostra come la vedranno i visitatori.
- **Pubblica** mostra cosa cambia e i controlli: un pulsante senza link o un titolo vuoto vanno sistemati prima
  ("Vai al blocco"), le foto senza descrizione e i testi di esempio sono solo avvisi. Il sito si aggiorna entro un minuto.
- **Altro**: "Scarta le modifiche" (torna alla versione pubblicata) e, per le pagine di base, "Torna al contenuto
  originale".
- **Storico**: ogni pubblicazione resta salvata con chi l'ha fatta, quando e la nota facoltativa scritta nella finestra
  Pubblica. Scegliendo una versione si vedono le **differenze** con quella online (testi prima e dopo, blocchi
  aggiunti, tolti, spostati) o la **pagina intera**. **Ripristina questa versione** la rimette nella bozza: il sito
  cambia solo dopo Pubblica. Le versioni restano 24 mesi, e le ultime 10 di ogni pagina sempre.
- Se un altro del direttivo ha salvato la pagina negli ultimi 5 minuti, in alto compare "Mattia sta modificando
  questa pagina (2 minuti fa)": si può continuare, ma conviene sentirsi.
- **Nuova pagina**: titolo, indirizzo (trequintitrekking.it/indirizzo) e se mostrarla nel menu, dopo le voci fisse; le
  frecce nel riquadro "Menu del sito" ne cambiano l'ordine. Le pagine nuove si possono eliminare, quelle di base no.
- Se due persone modificano la stessa pagina, la seconda che salva vede l'avviso "Qualcun altro ha modificato questa
  pagina" con **Ricarica**. Senza rete la bozza resta sul dispositivo e si salva al ritorno della connessione.
- Privacy e Statuto sono testi legali: restano in `src/app/dati.ts` e si cambiano con una PR.

## Pagine delle uscite
Direttivo → Uscite e pagine → **Crea pagina** (o **Modifica pagina**) su un'uscita: stesso editor delle pagine del sito.
- La pagina parte già dal **modello** (stesso schema delle pagine del vecchio sito: foto, dati tecnici, difficoltà, necessario, percorso, auto e ritrovi, com'è andata).
- Difficoltà, km e dislivello si prendono dai dati dell'uscita; durata e quote si scrivono nel blocco "Dati tecnici".
- **Altro → Riusa una pagina già fatta**: copia testi e foto di un'uscita precedente (utile per i percorsi che si ripetono).
- Le foto si caricano dal telefono o dal PC e vengono rimpicciolite in automatico (max 1600 px).
- **Pubblica** mette la pagina nel calendario e nell'archivio; dopo, le modifiche restano in bozza finché non si
  ripubblica. **Altro → Togli la pagina dal sito** la nasconde ai visitatori senza perderla.
- **Storico** funziona come per le pagine del sito: ogni pubblicazione resta salvata e si può rimettere nella bozza.
