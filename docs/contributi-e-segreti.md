# Contributi, anteprime e segreti

Guida per chi amministra la repo e l'account Cloudflare. Per chi contribuisce basta [CONTRIBUTING.md](../CONTRIBUTING.md).

## Principi

- Ogni modifica arriva su `main` da una PR, unita con **squash merge** dall'autore stesso a CI verde.
- **Nessuna review o approvazione obbligatoria**, nessun CODEOWNERS. Le PR servono per lo storico.
- La change OpenSpec resta obbligatoria per le nuove feature, ma la approva chi la scrive.
- Gli errori li fermano i controlli automatici (CI) e l'anteprima, non una persona.

## Impostazioni GitHub (da fare una volta)

Le fa il proprietario della repo da **Settings**. Non si possono applicare dal codice.

**Settings > General > Pull Requests**
- Lasciare attivo solo **Allow squash merging**, con messaggio predefinito "Pull request title and description".
- Disattivare **Allow merge commits** e **Allow rebase merging**, così ogni PR è un solo commit e il registro resta pulito.
- Attivare **Automatically delete head branches**.
- Attivare **Allow auto-merge** (servirà solo se un giorno si attiva la protezione di `main`).

**Settings > Actions > General**
- *Workflow permissions*: **Read repository contents and packages permissions** (i workflow chiedono da soli
  i permessi in più che servono).
- *Fork pull request workflows*: lasciare l'approvazione richiesta per i contributor esterni.

**Collaboratori (Settings > Collaborators)**
- Ruolo **Write** per chi contribuisce: basta per creare branch, aprire PR e fare merge. **Admin** solo a chi gestisce la repo.
- L'accesso in scrittura permette anche di usare il token Cloudflare delle anteprime (vedi sotto): va dato solo a persone di fiducia.

### Protezione di `main`

Dal 13 dicembre 2026 la repo è **pubblica** (Actions gratuito), quindi GitHub permette la protezione dei branch.
Finché non viene attivata, la regola "solo PR con CI verde" è quella scritta in AGENTS.md e CONTRIBUTING.md.

La configurazione consigliata è
(Settings > Branches > Add rule su `main`, oppure Settings > Rules):
- **Require a pull request before merging**, con **Required approvals: 0** e senza "Require review from Code Owners";
- **Require status checks to pass**: `Esito CI`, che è verde solo se nessun altro controllo della CI è rosso (i test saltati sulle PR di soli documenti contano come ok);
- **Do not allow bypassing** disattivato, così gli amministratori possono intervenire in emergenza;
- nessuna regola sui commit firmati o sulla storia lineare (lo squash la rende già lineare).

### Sicurezza della repo pubblica

Su una repo pubblica GitHub offre gratis questi controlli. Si attivano da
[Settings > Advanced Security](https://github.com/mbbflash/Sito-3-5-Trekking-Team/settings/security_analysis)
(change `repo-pubblica`):
- **Private vulnerability reporting**: abilita il pulsante "Report a vulnerability" citato in [SECURITY.md](../SECURITY.md).
- **Dependabot alerts** e **Dependabot security updates**: avvisano se una dipendenza ha una falla nota e aprono
  da soli la PR che la aggiorna (la PR va trattata come le altre: CI verde, poi merge).
- **Secret Protection**: **Secret scanning** e **Push protection**, che blocca un push contenente un token o una
  chiave riconosciuti.

Per la protezione di `main` vedi la sezione sopra.

**Elenco dei componenti (SBOM).** Ogni release ha in allegato `sbom-tre-quinti-trekking-<versione>.cdx.json`, in formato
CycloneDX, con tutti i pacchetti del lockfile di quella versione (change `sbom-release`). Serve a capire se una versione
pubblicata contiene una libreria con una falla nota. I pacchetti che finiscono nel sito hanno `scope: required`, gli
strumenti di sviluppo `optional`. Il file si può dare a uno strumento che cerca le vulnerabilità, per esempio
OWASP Dependency-Track. Se una pubblicazione mostra l'avviso "SBOM non allegato", si rifà dal commit pubblicato:

```bash
git fetch --tags && git checkout v<versione>
npm run sbom -- <versione> sbom-tre-quinti-trekking-<versione>.cdx.json
gh release upload v<versione> sbom-tre-quinti-trekking-<versione>.cdx.json
```

**Storia di git.** La storia non si riscrive: le copie resterebbero comunque (GitHub conserva i commit delle PR,
cloni e cache) e si romperebbero link delle PR, release e registro. Nella storia restano gli autori dei commit con
le loro email e il codice del vecchio quiz (progetto Firebase e script Google): se non servono più, conviene spegnere
il deploy dello script Google e il progetto Firebase dalle rispettive console. Per non mostrare la propria email
nei commit futuri: [Settings > Emails](https://github.com/settings/emails) > **Keep my email addresses private**.

## Anteprime delle PR su Cloudflare

Il workflow `.github/workflows/anteprima.yml` pubblica ogni PR come Worker Preview `pr-<numero>` del Worker
**`tre-quinti-trekking-anteprima`**, separato dalla produzione, con database e foto propri (change
`anteprima-worker-previews`).

- Su ogni PR: indirizzo fisso `https://pr-<numero>-tre-quinti-trekking-anteprima.<tuo-sottodominio>.workers.dev`,
  scritto in un commento nella PR e aggiornato a ogni push. Ogni Preview ha i suoi Durable Object (quiz e presenze in
  diretta); database
  e bucket sono quelli dell'anteprima (blocco `previews` di `env.anteprima` in `wrangler.jsonc`).
- Ogni Preview occupa due namespace di Durable Object (quiz e presenze in diretta, change `presenze-in-diretta`) e il
  piano gratuito ne ammette 100 per account; Cloudflare non
  cancella da solo le Preview vecchie (arrivati a 100 l'anteprima fallisce con l'errore 10067). Per questo il workflow
  cancella l'anteprima di una PR quando la PR si chiude, e prima di ogni anteprima toglie quelle delle PR già chiuse
  (`scripts/pulisci-anteprime.mjs`, change `anteprime-pulite`). Per cancellarle il token delle anteprime
  deve avere il ruolo Admin sul Worker di anteprima.
- Le Preview non hanno i secret del Worker di anteprima (`SETUP_CODE`, Google): sull'anteprima di una PR si entra con
  email e password degli account di prova.
- Su `main` (e con *Run workflow* manuale): aggiorna la versione principale dell'anteprima, che fa anche da sito di prova di `main`.
- Finché non è configurato, il job finisce verde con un avviso e non blocca niente.
- PR da fork: niente anteprima, GitHub non passa i segreti.

Tutte le PR condividono il database di anteprima. Contiene **solo dati finti**: non copiarci mai il database
di produzione o dati dei soci. Se una PR cambia lo schema, la sua migrazione in `migrations/` viene applicata qui da sola al merge su `main`: fino ad
allora l'anteprima della PR gira sullo schema vecchio.

### Configurazione (una volta)

1. Database e bucket di anteprima:
   ```bash
   npx wrangler d1 create tre-quinti-db-anteprima
   npx wrangler r2 bucket create tre-quinti-foto-anteprima
   ```
   (Si possono creare anche dalla dashboard: Storage & Databases > D1 > Create, e R2 > Create bucket.)
2. Copiare il `database_id` in `wrangler.jsonc`, sezione `env.anteprima`, e aprire una PR. L'id non è un segreto.
   Fatto il 9 dicembre 2026.
3. Schema e dati finti: non serve fare niente a mano. A ogni push su `main` il workflow Anteprima applica
   le migrazioni nuove di `migrations/` e, se il database è vuoto, carica `seed.sql`.
4. Token Cloudflare della produzione: dashboard > My Profile > API Tokens > **Create Token** > modello **Edit Cloudflare Workers**.
   Aggiungere il permesso **Account > D1 > Edit** (serve per le migrazioni).
   In *Account Resources* scegliere solo l'account dell'associazione, in *Zone Resources* nessuna zona
   (oppure "All zones from an account" se il modello lo richiede), e impostare una scadenza (per esempio 12 mesi).
5. Segreti GitHub: `CLOUDFLARE_ACCOUNT_ID`, l'id dell'account (dashboard > Workers & Pages, colonna a destra), in
   Settings > Secrets and variables > Actions > **New repository secret**; i token come nelle due sezioni qui sotto.
6. Lanciare una volta il workflow **Anteprima** da Actions > Anteprima > *Run workflow* su `main`: crea il Worker (la
   prima volta serve una chiave che possa crearlo, vedi [chiavi delle anteprime](#chiavi-delle-anteprime-change-chiave-anteprime-limitata)).
7. Codice del primo avvio per l'anteprima, diverso da quello di produzione:
   ```bash
   npx wrangler secret put SETUP_CODE --env anteprima
   ```
   Senza terminale: Cloudflare > Workers & Pages > `tre-quinti-trekking-anteprima` > Settings > Variables and Secrets >
   *Add*, tipo **Secret**, nome `SETUP_CODE`.
   Poi aprire l'anteprima, Area soci > Primo avvio, e creare un account di prova.

### Token separati per anteprime e produzione (change pubblicazione-protetta)

Le anteprime girano con il codice della PR, che si unisce senza revisione: non devono avere in mano il token che
pubblica la produzione. I workflow sono già pronti; restano due passi da fare una volta su GitHub.

1. Settings > Environments: aprire **produzione** (lo crea da solo la prima pubblicazione; altrimenti *New
   environment* con quel nome). In *Deployment branches and tags* scegliere *Selected branches and tags* e aggiungere
   `main`. In *Environment secrets* aggiungere `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` e
   `SETUP_CODE_PRODUZIONE`. Li usano Pubblica in produzione e Copia del database.
2. Cancellare il repository secret `CLOUDFLARE_API_TOKEN` (resta solo nell'ambiente) e creare le due chiavi delle
   anteprime come qui sotto.

### Chiavi delle anteprime (change chiave-anteprime-limitata)

Le anteprime usano due chiavi, tutte e due da creare in
[Account API tokens](https://dash.cloudflare.com/?to=/:account/api-tokens) con una scadenza (per esempio 12 mesi).

| Secret | Dove | Ambito e permesso | Chi la usa |
|---|---|---|---|
| `CLOUDFLARE_API_TOKEN_ANTEPRIMA` | repository secret | *Specified Workers*, solo `tre-quinti-trekking-anteprima`, ruolo **Admin** | anteprime delle PR, loro cancellazione, versione principale dell'anteprima |
| `CLOUDFLARE_API_TOKEN_D1` | ambiente GitHub `anteprima` | *Entire Account*, solo **D1 Edit** (Cloudflare non permette di scegliere un database) | job `database`, solo su `main` |

L'ambiente `anteprima` si crea in Settings > Environments, con *Selected branches and tags* e solo `main`. Senza
`CLOUDFLARE_API_TOKEN_D1` il job `database` è rosso e l'anteprima di `main` non si aggiorna.

- **Sostituire una chiave**: crearne una nuova, aggiornare il secret, controllare che riesca un'anteprima di una PR (o un
  giro su `main` per la chiave del database), poi revocare quella vecchia.
- **Se il Worker di anteprima va ricreato**: una chiave legata a un Worker non può crearlo. Serve per una volta una chiave
  con il ruolo Workers **Admin** su tutto l'account; poi se ne crea una nuova legata al Worker appena nato.

Il test `tests/unit/anteprima-separata.test.ts` ferma in CI una PR che, anche per sbaglio, fa puntare l'anteprima al
database o al bucket di produzione.

## Registro dei cambiamenti

Il workflow `.github/workflows/registro.yml` rigenera
[REGISTRO.md](https://github.com/mbbflash/Sito-3-5-Trekking-Team/blob/registro/REGISTRO.md) sul branch `registro`
a ogni push su `main` (e con *Run workflow*). Per ogni commit di `main`, dal più recente:
data, titolo, autore, PR, concetto principale (la sezione **"Cosa cambia"** della PR), righe aggiunte e tolte e
file toccati. `package-lock.json` non viene contato perché gonfierebbe i numeri.

Sta su un branch a parte perché nessuna PR lo deve modificare (niente conflitti) e perché continua a funzionare
anche se un giorno `main` verrà protetto. Non va modificato a mano: viene riscritto ogni volta.

Il registro elenca ogni PR unita. Per sapere cosa è andato online, in quale versione e chi l'ha fatto c'è
[CHANGELOG.md](../CHANGELOG.md), che si prepara con `npm run versione` prima di pubblicare (AGENTS.md, sezione
"Pubblicazione", change `versioni-semantiche`).

## Segreti

**Regola**: i segreti stanno solo in due posti, i secret del Worker su Cloudflare e i secret di GitHub Actions. Qui c'è
l'elenco completo, con uso, posto e rinnovo; chi aggiunge o toglie un secret aggiorna queste tabelle nella stessa PR.

I valori non sono scritti da nessuna parte. Anche le **date di scadenza** e gli **ID** di account, fogli e cartelle
stanno fuori dalla repo, che è pubblica, nel documento privato di chi cura il sito.

### Chiavi che scadono

Tutte e sei smettono di funzionare da sole alla data scelta quando si creano. Vanno rinnovate una settimana prima.
Nomi e spiegazioni si leggono anche nel pannello, che li tiene nel database: questa tabella e le due che seguono non sono
collegate al pannello. Chi aggiunge, toglie o cambia un secret aggiorna qui e poi la voce in Avvisi tecnici (change
`spiegazioni-nel-database`).
Il sito manda un'email un mese e una settimana prima della data scritta in **Gestione > Impostazioni > Avvisi tecnici**, agli
indirizzi scritti lì: dopo ogni rinnovo va cambiata la data, altrimenti l'avviso della volta dopo non parte.

| Secret | A cosa serve | Dove è salvato | Cosa succede se scade | Rinnovo |
|---|---|---|---|---|
| `CLOUDFLARE_API_TOKEN` | Token di Cloudflare per pubblicare il sito, con le migrazioni e la copia settimanale del database di produzione | GitHub, ambiente `produzione` | Si fermano i workflow Pubblica in produzione e Copia del database; il sito resta online | [Cloudflare](#rinnovare-un-token-cloudflare) |
| `CLOUDFLARE_API_TOKEN_ANTEPRIMA` | Token di Cloudflare per pubblicare e cancellare le anteprime delle PR | GitHub, repository secret | Si fermano le anteprime | [Cloudflare](#rinnovare-un-token-cloudflare) |
| `CLOUDFLARE_API_TOKEN_D1` | Token di Cloudflare per le migrazioni e i dati finti del database di anteprima | GitHub, ambiente `anteprima` | Il job `database` su `main` è rosso e l'anteprima di `main` non si aggiorna | [Cloudflare](#rinnovare-un-token-cloudflare) |
| `CF_ANALYTICS_TOKEN` | Token di Cloudflare per leggere i consumi ([costi-cloudflare.md](costi-cloudflare.md)); può essere senza scadenza | Cloudflare, Worker di produzione | Si fermano la scheda Consumi e il freno automatico su ricevute e foto | [Cloudflare](#rinnovare-un-token-cloudflare) |
| `GH_SKILL_TOKEN` | Token di GitHub per aprire le PR mensili delle skill ([skill-agenti.md](skill-agenti.md#il-token-del-workflow)) | GitHub, ambiente `skill` | Si ferma il workflow Aggiorna le skill | [GitHub](#rinnovare-un-token-github) |
| `GH_BILLING_TOKEN` | Token di GitHub per leggere minuti e spesa di Actions ([costi-github.md](costi-github.md)) | Cloudflare, Worker di produzione | Si ferma la sezione GitHub Actions della scheda Consumi | [GitHub](#rinnovare-un-token-github) |

### Chiavi senza scadenza

Durano finché qualcuno non le cambia. Si cambiano se finiscono nel posto sbagliato o se lascia il progetto chi le ha viste.

| Secret | A cosa serve | Dove è salvato | Cosa succede se manca o è sbagliata | Rinnovo |
|---|---|---|---|---|
| `GOOGLE_SA_EMAIL`, `GOOGLE_SA_KEY` | Account di servizio che legge e scrive fogli e Drive | Cloudflare, Worker di produzione | Si fermano foglio soci, fogli delle uscite, Wrapped, quiz e copie nel Drive; i dati restano nel sito | [Google](#rinnovare-la-chiave-di-un-account-di-servizio-google) |
| `GMAIL_SA_EMAIL`, `GMAIL_SA_KEY` | Account di servizio che spedisce le email ([email.md](email.md)) e scrive il [calendario del direttivo](calendario-direttivo.md) | Cloudflare, Worker di produzione | Non parte nessuna email, restano in coda; il calendario del direttivo non si aggiorna | [Google](#rinnovare-la-chiave-di-un-account-di-servizio-google) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Pulsante "Continua con Google" ([LEGGIMI.md](../LEGGIMI.md#accesso-con-google-change-accesso-google)) | Cloudflare, Worker di produzione | Si ferma l'accesso con Google; restano le password | [client Google](#rinnovare-il-client-secret-di-google) |
| `SESSION_SECRET` | Firma di cookie temporanei e link nelle email; senza si usa `GOOGLE_CLIENT_SECRET` | Cloudflare, Worker di produzione | Se cambia, scadono i link già spediti nelle email | Una frase lunga a caso, generata dal gestore password |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Controllo anti-robot dei moduli pubblici ([anti-robot.md](anti-robot.md)) | Cloudflare, Worker di produzione | Se ne manca una il controllo si spegne; se la secret è sbagliata i moduli rifiutano tutti | [Turnstile](#rinnovare-la-secret-key-di-turnstile) |
| `SETUP_CODE_PRODUZIONE` | Codice del primo avvio, copiato nel `SETUP_CODE` del Worker a ogni pubblicazione | GitHub, ambiente `produzione` | Non succede niente, con il direttivo già creato; la pubblicazione lascia un avviso | Una frase lunga a caso, poi una pubblicazione |
| `SETUP_CODE` | Codice del primo avvio, letto dal sito | Cloudflare, Worker di produzione e, facoltativo, di anteprima | Non succede niente, con il direttivo già creato | In produzione lo scrive la pubblicazione |

### Impostazioni salvate come secret

Non sono chiavi e non si rinnovano. Si cambiano solo se cambia il foglio, la cartella o la casella. Stanno tutte nel
Worker di produzione, tranne `CLOUDFLARE_ACCOUNT_ID` che sta su GitHub.

| Secret | Cosa contiene |
|---|---|
| `CLOUDFLARE_ACCOUNT_ID` | ID dell'account Cloudflare; sta sia nell'ambiente `produzione` sia tra i repository secrets, per le anteprime |
| `CF_ACCOUNT_ID` | ID dell'account Cloudflare, per la scheda Consumi |
| `GH_BILLING_UTENTE` | Account GitHub proprietario della repo, per la scheda Consumi |
| `FOGLIO_SOCI_ID`, `FOGLIO_SOCI_SCHEDA`, `FOGLIO_VOLONTARI_SCHEDA` | Foglio soci e nomi delle sue schede ([foglio-soci.md](foglio-soci.md)) |
| `FOGLIO_ISCRIZIONI_ID`, `FOGLIO_ISCRIZIONI_GID` | Foglio delle domande di adesione e la sua scheda ([foglio-iscrizioni.md](foglio-iscrizioni.md)) |
| `FOGLIO_STATISTICHE_ID` | Foglio "Tre Quinti Wrapped", condiviso in modifica con l'account di servizio |
| `FOGLIO_SCHEDE_ID` | Foglio delle schede tecniche, condiviso in sola lettura |
| `FOGLIO_DIRETTIVO_ID` | Foglio della vecchia app del direttivo, condiviso in modifica: copia nelle schede `Sito_*` e importazione una tantum |
| `QUIZ_FOGLIO_ID` | Foglio delle domande del quiz ([quiz/LEGGIMI.md](quiz/LEGGIMI.md)) |
| `FOGLI_USCITE_CARTELLA` | Cartella del Drive condiviso con un foglio degli iscritti per uscita ([fogli-uscite.md](fogli-uscite.md)) |
| `BACKUP_CARTELLA` | Cartella "Backup" del Drive condiviso, per le copie del [database](database.md#copie-settimanali-del-database) e del [foglio soci](foglio-soci.md#copie-di-sicurezza-prima-di-ogni-scrittura); senza, il sito non scrive nel foglio soci |
| `GMAIL_UTENTE` | Casella da cui partono le email e gli inviti in calendario; senza, non ne parte nessuno |
| `EMAIL_MITTENTE`, `EMAIL_RISPONDI_A`, `EMAIL_RIEPILOGO` | Facoltativi: mittente, casella delle risposte, destinatari degli avvisi tecnici finché non si scrivono nel pannello |
| `BETA_PAROLA`, `BETA_PASSWORD` | Vecchi: accendono solo l'avviso "sito in costruzione" se la scheda Sito del foglio soci non dice nulla; si possono cancellare |

La variabile `AMBIENTE` (`produzione` o `anteprima`) sta in `wrangler.jsonc` perché non è un segreto; lega le firme al loro
ambiente (change `login-robusto`).

### Dove si cambia un secret

- **Worker di produzione**: [impostazioni del Worker](https://dash.cloudflare.com/?to=/:account/workers/services/view/tre-quinti-trekking/production/settings)
  > Variables and Secrets > matita accanto al nome > valore nuovo > **Deploy**. Vale subito, senza pubblicare il sito.
  Da terminale `npx wrangler secret put NOME` (con `--env anteprima` per l'anteprima).
- **Ambienti di GitHub**: [Settings > Environments](https://github.com/mbbflash/Sito-3-5-Trekking-Team/settings/environments)
  > nome dell'ambiente > Environment secrets.
- **Repository secrets di GitHub**: [Settings > Secrets and variables > Actions](https://github.com/mbbflash/Sito-3-5-Trekking-Team/settings/secrets/actions).

### Rinnovare un token Cloudflare

1. Aprire [Account API tokens](https://dash.cloudflare.com/?to=/:account/api-tokens); se il token non è lì è tra i
   [token personali](https://dash.cloudflare.com/profile/api-tokens) di chi l'ha creato.
2. Creare un token nuovo con gli stessi permessi di quello vecchio e una scadenza di 12 mesi. I permessi sono in
   [Permessi minimi](#permessi-minimi).
3. Copiare il valore, che si vede una volta sola, nel secret (vedi [Dove si cambia un secret](#dove-si-cambia-un-secret)).
4. Provarlo: per la produzione il workflow Copia del database, per le anteprime una PR, per `CLOUDFLARE_API_TOKEN_D1` il
   workflow Anteprima lanciato su `main`, per `CF_ANALYTICS_TOKEN` la scheda Consumi.
5. Solo dopo cancellare il token vecchio e scrivere la data nuova in Gestione > Impostazioni > Avvisi tecnici e nel documento
   privato.

Il pulsante **Roll** cambia il valore e tiene i permessi, ma quello vecchio smette subito di valere
([documentazione](https://developers.cloudflare.com/fundamentals/api/how-to/roll-token/)): va bene se un token è finito
nel posto sbagliato.

### Rinnovare un token GitHub

1. Dall'account che possiede la repo aprire [Fine-grained tokens](https://github.com/settings/personal-access-tokens).
2. Creare un token nuovo con gli stessi permessi (vedi [Permessi minimi](#permessi-minimi)) e una scadenza di un anno.
   Un token già scaduto non si riattiva.
3. Aggiornare il secret, poi provarlo: `GH_SKILL_TOKEN` con Actions > Aggiorna le skill > *Run workflow*,
   `GH_BILLING_TOKEN` con la scheda Consumi.
4. Cancellare il token vecchio e scrivere la data nuova in Gestione > Impostazioni > Avvisi tecnici e nel documento privato.

### Rinnovare la chiave di un account di servizio Google

1. Aprire [Account di servizio](https://console.cloud.google.com/iam-admin/serviceaccounts) nel progetto
   `sito-tre-quinti` e scegliere l'account dei fogli o quello delle email.
2. **Chiavi > Aggiungi chiave > Crea nuova chiave > JSON**.
3. Copiare `private_key` nel secret `GOOGLE_SA_KEY` o `GMAIL_SA_KEY`. L'email dell'account non cambia, quindi
   condivisioni dei fogli e delega restano valide.
4. Provarla dall'area del direttivo: per i fogli **Foglio soci** > *Sincronizza ora*, per la posta **Soci** > *Invia
   email di prova*.
5. Nella stessa pagina **disattivare** la chiave vecchia, controllare che tutto funzioni ancora, poi eliminarla. Cancellare
   anche il file JSON scaricato.

### Rinnovare il client secret di Google

1. Controllare che sul Worker ci sia `SESSION_SECRET`: senza, cambiare il client secret fa scadere i link già spediti.
2. Aprire [Google Auth Platform > Client](https://console.cloud.google.com/auth/clients), scegliere il client del sito e
   premere **Add secret**. Se ne possono avere al massimo due, e il valore si vede solo alla creazione
   ([documentazione](https://support.google.com/cloud/answer/15549257)).
3. Aggiornare `GOOGLE_CLIENT_SECRET` sul Worker e provare "Continua con Google" in una finestra anonima.
4. Disattivare il secret vecchio, riprovare, poi eliminarlo.

### Rinnovare la secret key di Turnstile

1. Aprire [Turnstile](https://dash.cloudflare.com/?to=/:account/turnstile) > `Moduli sito` > Settings > **Rotate Secret Key**.
2. Aggiornare `TURNSTILE_SECRET_KEY` sul Worker entro due ore, finché valgono sia la chiave vecchia sia la nuova
   ([documentazione](https://developers.cloudflare.com/turnstile/troubleshooting/rotate-secret-key/)).
3. Provare un'iscrizione da ospite. La Site Key non cambia.

In locale i valori di prova vanno in `.dev.vars`, che git ignora. Mai segreti in codice, `wrangler.jsonc`,
devcontainer, commit, issue, PR o chat con l'AI.

### Permessi minimi

- Token Cloudflare delle anteprime come in [chiavi delle anteprime](#chiavi-delle-anteprime-change-chiave-anteprime-limitata).
- Token Cloudflare della produzione solo con i permessi Workers e D1 sull'account dell'associazione, più Workers Routes e DNS sulla sola
  zona `trequintitrekking.it` (servono ai custom domain del sito: radice, `www`, `beta`, `quiz`), con scadenza.
- Token della scheda Consumi (`CF_ANALYTICS_TOKEN`) solo con Account Analytics Read sull'account dell'associazione.
- Token GitHub della scheda Consumi (`GH_BILLING_TOKEN`) fine-grained, con il solo permesso utente Plan: Read e nessuna repository privata.
- Token GitHub delle skill (`GH_SKILL_TOKEN`) fine-grained, solo su questa repo, con Contents e Pull requests in scrittura e niente Workflows.
- L'accesso Write alla repo va solo a persone fidate.
- Chi contribuisce non ha bisogno di un account Cloudflare: lavora con l'anteprima. L'accesso a Cloudflare
  (con ruolo minimo, per esempio *Workers Admin* solo se deve pubblicare) va solo a chi fa i deploy.

### Se un segreto finisce nel posto sbagliato

1. Considerarlo compromesso (la repo è pubblica): revocarlo e crearne uno nuovo (Cloudflare > API Tokens >
   Roll, oppure `wrangler secret put` con un valore nuovo).
2. Aggiornare il secret su GitHub o Cloudflare.
3. Chiudere la PR o togliere il valore con un nuovo commit; la storia di git lo conserva comunque, per questo il punto 1 è obbligatorio.

### Quando qualcuno lascia il progetto

Prima togliergli gli accessi (repo, Cloudflare, Google Cloud, Drive condiviso e
ruolo Direttivo sul sito), poi cambiare tutte le chiavi che ha potuto vedere, non solo quelle di Cloudflare.

| Cosa aveva | Cosa cambiare |
|---|---|
| Accesso in scrittura alla repo | `CLOUDFLARE_API_TOKEN_ANTEPRIMA` e `GH_SKILL_TOKEN`; `CLOUDFLARE_API_TOKEN_D1`; se l'ambiente `produzione` non era limitato a `main` anche `CLOUDFLARE_API_TOKEN` e `SETUP_CODE_PRODUZIONE` |
| Accesso a Cloudflare | tutto quello sopra, `CLOUDFLARE_API_TOKEN`, `SETUP_CODE`, `SESSION_SECRET`, `GOOGLE_CLIENT_SECRET`, `TURNSTILE_SECRET_KEY`, `CF_ANALYTICS_TOKEN`, `GH_BILLING_TOKEN` e le chiavi degli account di servizio Google (fogli e `GMAIL_SA_KEY`) |
| Accesso a Google Cloud | `GOOGLE_CLIENT_SECRET` e le chiavi degli account di servizio |

Cambiare `SESSION_SECRET` fa scadere i link già spediti nelle email. I token creati dal suo account personale smettono
di funzionare quando li cancella: vanno rifatti da chi resta.
