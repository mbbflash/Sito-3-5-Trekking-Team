# Tre Quinti Trekking – app web

Sito pubblico (calendario uscite, iscrizione alle uscite aperte, richiesta di adesione) + area soci con login + pannello direttivo.
Gira su Cloudflare Workers con database D1 (gratuito per questi volumi).

## Pubblicazione (dalla dashboard, senza terminale)
Il sito vero è su **https://beta.trequintitrekking.it** (change `pubblicazione-beta`). Si pubblica solo dal workflow
manuale **Pubblica in produzione** su GitHub: nessun merge pubblica da solo.

Preparazione già fatta a dicembre 2026, da rifare solo se si ricrea tutto da zero: database D1 `tre-quinti-db`
(id in `wrangler.jsonc`), bucket R2 `tre-quinti-foto`, token Cloudflare usato da GitHub con i permessi
**Zone > Workers Routes > Edit**, **Zone > DNS > Edit** e **Account > Workers R2 Storage > Edit**, secret GitHub
`SETUP_CODE_PRODUZIONE` e primo account del direttivo creato da `/area` ("Primo avvio").

A ogni pubblicazione: GitHub > **Actions > Pubblica in produzione > Run workflow**, scrivi `PUBBLICA` e conferma. Il workflow esegue i
controlli, applica le migrazioni nuove del database (cartella `migrations/`, prima anteprima e poi produzione, mai dati
finti), pubblica e imposta `SETUP_CODE`. Nessun SQL da lanciare a mano nella console D1.
In alternativa chiedi a un assistente AI che lavora sulla repo di pubblicare: lo lancia lui, solo su tua richiesta.
Alla fine il piè di pagina mostra la nuova versione (per esempio "Versione 2026.12.09-a1b2c3d, aggiornato il 9
dicembre 2026") e su GitHub compare una release con l'elenco delle modifiche.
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
precedente e *Rollback*. Per spegnere la beta: Settings > Domains & Routes, togli `beta.trequintitrekking.it`.

Chi usa il terminale può fare gli stessi passi con `npx wrangler` (`d1 create`, `r2 bucket create`, `secret put`) e
`npm run deploy`, ma solo con il via di chi gestisce il sito.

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
   `https://beta.trequintitrekking.it/api/auth/google/callback`,
   `https://tre-quinti-trekking-anteprima.matteo-19a.workers.dev/api/auth/google/callback` e
   `http://localhost:5173/api/auth/google/callback`. Con il dominio definitivo si aggiunge anche il suo indirizzo.
   Il client secret si vede solo alla creazione: scaricare il JSON e conservarlo nel gestore password dell'associazione.
3. **Cloudflare** > Workers & Pages > `tre-quinti-trekking` (e poi `tre-quinti-trekking-anteprima`) > Settings >
   Variables and Secrets > *Add*, tipo **Secret**: `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET`. Facoltativo
   `SESSION_SECRET` (una frase lunga a caso) per firmare i cookie temporanei del login; senza si usa il client secret.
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
`npx wrangler d1 export tre-quinti-db --remote --output=backup.sql`

Il Worker fa ogni notte la pulizia dei dati personali scaduti (`triggers.crons` in `wrangler.jsonc`, vedi
[docs/foglio-iscrizioni.md](docs/foglio-iscrizioni.md#dati-personali)).

## Dominio trequintitrekking.it
Il dominio oggi punta a Google Sites. Per spostarlo:
1. Aggiungi trequintitrekking.it a Cloudflare (piano gratuito) e cambia i nameserver dal registrar dove l'hai comprato.
2. Prima di cambiare, ricopia in Cloudflare i record DNS esistenti (soprattutto quelli MX se usi email sul dominio).
3. Workers → tre-quinti-trekking → Settings → Domains & Routes → aggiungi trequintitrekking.it e www.trequintitrekking.it.
4. In Google Sites rimuovi il dominio personalizzato dal sito vecchio.

## Contenuti fissi
Direttivo, convenzioni, FAQ, informativa privacy e sintesi dello statuto sono in `src/app/dati.ts` (costanti DIRETTIVO, CONVENZIONI, FAQ, INFORMATIVA, ...): si modificano lì con una PR e si ripubblica con il workflow **Pubblica in produzione**.

## Pagine delle uscite
Area soci → ⚙ Gestisci uscite → **Crea pagina** su un'uscita.
- **Editor grafico**: la pagina si modifica direttamente com'è: clic su un testo per scriverci (barra in alto: grassetto, corsivo, sottolineato, evidenziatore, testo bordeaux, elenco, link, allineamento e dimensione del testo); clic sul quadratino accanto a un titolo per scegliere un'icona; blocchi "Riquadro" (informazione, attenzione, consiglio) e "Grafica" (montagne, sentiero, bosco, segnavia), clic su "Cambia foto", "+" tra due blocchi per aggiungerne uno, maniglia ⠿ per trascinarli, ⧉ per duplicare, ✕ per eliminare.
- La pagina parte già dal **modello** (stesso schema delle pagine del vecchio sito: foto, dati tecnici, difficoltà, necessario, percorso, auto e ritrovi, com'è andata).
- Difficoltà, km e dislivello si prendono dai dati dell'uscita; durata e quote si scrivono nel blocco "Dati tecnici".
- **Riusa una pagina già fatta**: copia testi e foto di un'uscita precedente (utile per i percorsi che si ripetono).
- Le foto si caricano dal telefono o dal PC e vengono rimpicciolite in automatico (max 1600 px).
- Spunta "Pubblicata" e salva: la pagina compare nel calendario e nell'archivio.
