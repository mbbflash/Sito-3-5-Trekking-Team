# piattaforma-sicurezza Specification

## Purpose
Regole trasversali di infrastruttura e sicurezza: dove gira l'applicazione, intestazioni HTTP, protezioni sulle API e gestione degli errori.

## Requirements

### Requirement: Infrastruttura
L'applicazione SHALL girare come un singolo Cloudflare Worker con database D1 (binding `DB`), bucket R2 (binding `FOTO`) e interfaccia servita come assets statici con fallback all'applicazione per ogni percorso che non sia `/api/*`, `/foto/*`, `/calendario.ics` o un file esistente. Il deploy SHALL avvenire con `wrangler deploy` solo dopo che controllo dei tipi, lint, test automatici e validazione delle spec sono passati.

#### Scenario: Bucket foto assente
- **WHEN** il binding `FOTO` non è configurato
- **THEN** il caricamento foto risponde con un errore esplicito e il resto del sito funziona

#### Scenario: Test falliti
- **WHEN** un test automatico fallisce su una PR
- **THEN** la PR risulta non pronta e il deploy non va fatto

#### Scenario: API inesistente
- **WHEN** si chiama `/api/qualcosa-che-non-esiste`
- **THEN** la risposta è un JSON 404 e non la pagina dell'applicazione

### Requirement: Intestazioni della pagina
La risposta su `/` SHALL includere una Content-Security-Policy che limita script, stili, font e immagini all'origine del sito (più `data:` e `blob:` per le immagini), senza origini esterne per stili, caratteri e immagini, e `X-Frame-Options: DENY`.

#### Scenario: Inserimento in iframe
- **WHEN** un sito terzo prova a incorporare la pagina in un iframe
- **THEN** il browser lo blocca

#### Scenario: Foglio di stile esterno
- **WHEN** la pagina prova a caricare un foglio di stile da un'altra origine
- **THEN** la Content-Security-Policy lo blocca

#### Scenario: Immagine esterna
- **WHEN** la pagina prova a caricare un'immagine da un'altra origine
- **THEN** la Content-Security-Policy la blocca e il browser non contatta quell'origine

### Requirement: Protezione CSRF
Ogni richiesta API diversa da GET con intestazione `Origin` diversa dall'origine del sito SHALL essere rifiutata con 403. Il cookie di sessione SHALL essere `SameSite=Lax`.

#### Scenario: Richiesta da altro sito
- **WHEN** una pagina esterna invia un POST a `/api/admin/eventi`
- **THEN** la risposta è 403 "Origine non valida"

### Requirement: Accesso ai dati
Tutte le query SHALL usare parametri legati (`prepare().bind()`), tutti gli input SHALL essere tagliati a lunghezze massime, e le risposte API SHALL avere `cache-control: no-store` salvo eccezioni esplicite (`/api/numeri`, `/foto/*`).

#### Scenario: Input troppo lungo
- **WHEN** un campo note supera il limite
- **THEN** viene troncato al limite senza errore

### Requirement: Errori
Un errore non gestito SHALL essere registrato nei log del Worker e restituito al client come 500 "Errore del server." senza dettagli interni.

#### Scenario: Errore del database
- **WHEN** una query fallisce
- **THEN** il client riceve un messaggio generico

### Requirement: Freno sui file in R2
Prima di salvare un file nel bucket R2 (ricevuta del modulo di adesione, ricevuta di rinnovo o foto dell'editor) il Worker SHALL controllare i consumi dell'account e SHALL NOT salvare il file se lo spazio R2 o le operazioni di classe A del mese superano il 90% della quota gratuita. Se i consumi non sono disponibili il salvataggio SHALL procedere. Con il freno attivo la richiesta di adesione e il rinnovo SHALL essere registrati comunque, senza ricevuta.

#### Scenario: Ricevuta con freno attivo
- **WHEN** lo spazio R2 dell'account è oltre il 90% di 10 GB e un visitatore invia il modulo di adesione con la ricevuta
- **THEN** la richiesta è registrata senza ricevuta e la risposta contiene `ricevuta_caricata: false`, così il modulo chiede di mandare la ricevuta per email

#### Scenario: Rinnovo con freno attivo
- **WHEN** il freno R2 è attivo e un socio invia la ricevuta di rinnovo
- **THEN** il rinnovo è registrato senza ricevuta e il Profilo chiede di mandarla per email

#### Scenario: Foto con freno attivo
- **WHEN** le operazioni R2 di classe A del mese sono oltre il 90% di 1 milione e il direttivo carica una foto
- **THEN** la risposta è un errore "Caricamento foto sospeso: quota gratuita di Cloudflare quasi esaurita." e il file non viene salvato

#### Scenario: Consumi non disponibili
- **WHEN** i secret delle analitiche non sono impostati
- **THEN** ricevute e foto vengono salvate come prima

### Requirement: Pubblicazione in produzione
Il Worker di produzione SHALL essere pubblicato solo dal workflow manuale **Pubblica in produzione**, lanciato da chi
gestisce il sito scrivendo `PUBBLICA` come conferma, e SHALL rispondere sul custom domain `beta.trequintitrekking.it`.
Il workflow SHALL aggiornare il database con le migrazioni e SHALL NOT caricarvi `seed.sql` o altri dati finti.

#### Scenario: Conferma mancante
- **WHEN** qualcuno lancia il workflow senza scrivere `PUBBLICA`
- **THEN** il workflow si ferma prima di toccare database e Worker

#### Scenario: Primo avvio protetto
- **WHEN** il secret GitHub `SETUP_CODE_PRODUZIONE` è impostato e il sito viene pubblicato per la prima volta
- **THEN** il Worker ha già il secret `SETUP_CODE` e il primo account del direttivo si crea solo con quel codice

#### Scenario: Anteprima separata
- **WHEN** il workflow dell'anteprima pubblica il Worker `tre-quinti-trekking-anteprima`
- **THEN** l'anteprima resta solo sul suo indirizzo `workers.dev` e non prende `beta.trequintitrekking.it`

### Requirement: Lancio della pubblicazione
La pubblicazione in produzione SHALL partire solo da un lancio manuale del workflow **Pubblica in produzione** con la
conferma `PUBBLICA`, fatto da una persona o da un assistente AI su richiesta esplicita di una persona nella stessa
sessione. Un assistente MUST NOT lanciarla di sua iniziativa o in seguito a un merge, e MUST controllare prima che la
CI di `main` sia verde.

#### Scenario: Richiesta della persona
- **WHEN** la persona che lavora con l'assistente chiede di pubblicare e la CI di `main` è verde
- **THEN** l'assistente lancia il workflow con la conferma `PUBBLICA` e riferisce l'esito della run

#### Scenario: Nessuna richiesta
- **WHEN** l'assistente ha appena fatto il merge di una PR e nessuno gli ha chiesto di pubblicare
- **THEN** l'assistente non lancia il workflow

### Requirement: Avviso a ogni pubblicazione
Dopo ogni pubblicazione riuscita di una versione nuova il workflow SHALL creare una release GitHub `v<versione>` sul commit
pubblicato, così chi segue le release della repo riceve una notifica. Il testo SHALL essere la voce del changelog di
quella versione con il commit pubblicato. Se la release non si crea, il job MUST risultare fallito e SHALL potersi rilanciare da solo.

#### Scenario: Pubblicazione riuscita
- **WHEN** il workflow pubblica la versione `1.19.0`
- **THEN** esiste la release `v1.19.0` che punta a quel commit, con le novità e gli autori scritti nel changelog

#### Scenario: Release non creata
- **WHEN** il sito è pubblicato ma GitHub rifiuta la release
- **THEN** il job della release è rosso e rilanciandolo la release nasce senza ripubblicare il sito

### Requirement: Avviso sito in costruzione
Quando l'avviso è acceso il Worker SHALL mostrare, a ogni pagina aperta dal browser senza il cookie `tq_beta`, la
pagina "Vetta in costruzione" con un pulsante OK e nessun campo da compilare. Il pulsante SHALL lasciare il cookie
`tq_beta` (HttpOnly, Secure, SameSite=Lax, 30 giorni) e riportare alla pagina chiesta, solo se è un indirizzo del sito.
API, file e il dominio del quiz MUST rispondere senza avviso. Finché l'avviso è acceso le risposte del Worker SHALL
avere `x-robots-tag: noindex`.

#### Scenario: Avviso spento
- **WHEN** né il foglio né i secret accendono l'avviso
- **THEN** le pagine e le API rispondono come prima

#### Scenario: Prima visita
- **WHEN** l'avviso è acceso e qualcuno apre una pagina senza il cookie `tq_beta`
- **THEN** il Worker risponde con la pagina "Vetta in costruzione", il pulsante OK e nessun campo per una parola

#### Scenario: Pulsante OK
- **WHEN** l'avviso è acceso e qualcuno preme OK
- **THEN** il Worker lascia il cookie `tq_beta` e riporta alla pagina chiesta, oppure a `/` se l'indirizzo non è del sito

#### Scenario: Visita successiva
- **WHEN** l'avviso è acceso e la richiesta porta il cookie `tq_beta`
- **THEN** la pagina si apre normalmente e la risposta ha `x-robots-tag: noindex`

#### Scenario: API e file
- **WHEN** l'avviso è acceso e il browser chiama un'API o chiede un file senza il cookie `tq_beta`
- **THEN** la risposta è quella di sempre, con `x-robots-tag: noindex` se la dà il Worker

#### Scenario: Invio da un altro sito
- **WHEN** la richiesta del pulsante OK arriva con un'intestazione Origin diversa dal sito
- **THEN** il Worker risponde 403 senza cookie

### Requirement: Interruttore dell'avviso dal foglio soci
L'avviso SHALL seguire la riga `Avviso` (o `Protezione`) della scheda **Sito** del foglio soci, ON/OFF, copiata nel
database dalla sincronizzazione. Un valore che non dice chiaramente OFF MUST valere come ON. Senza la riga l'avviso è
acceso se sul Worker è impostato il secret `BETA_PAROLA` o `BETA_PASSWORD`. La sincronizzazione MUST NOT salvare
parole dal foglio e SHALL cancellare l'impronta `beta_parola` rimasta nel database.

#### Scenario: Interruttore su OFF
- **WHEN** la scheda Sito dice OFF
- **THEN** le pagine si aprono senza avviso, anche con i secret impostati

#### Scenario: Interruttore con un refuso
- **WHEN** la cella dell'interruttore contiene un valore diverso da OFF, NO o 0
- **THEN** l'avviso resta acceso

#### Scenario: Cambio dal foglio
- **WHEN** il direttivo cambia l'interruttore nella scheda Sito
- **THEN** il cambio vale dopo la sincronizzazione successiva (ogni ora, oppure subito con "Sincronizza ora")

#### Scenario: Scheda Sito mancante
- **WHEN** la scheda Sito non esiste o non si legge
- **THEN** resta l'ultimo valore letto e la sincronizzazione dei soci prosegue

### Requirement: Rimando al dominio principale
Le richieste su `www.trequintitrekking.it` o `beta.trequintitrekking.it` SHALL essere rimandate a
`https://trequintitrekking.it` con lo stesso percorso e la stessa query, prima dell'avviso "sito in costruzione" e di
ogni altra rotta: 301 per GET e HEAD, 308 per gli altri metodi, con `cache-control: max-age=86400`. La destinazione
MUST essere il dominio principale fisso, mai un host preso dalla richiesta. Gli altri host SHALL NOT essere rimandati.

#### Scenario: Pagina aperta dalla beta
- **WHEN** qualcuno apre `https://beta.trequintitrekking.it/uscite/12?vista=mese`
- **THEN** riceve 301 verso `https://trequintitrekking.it/uscite/12?vista=mese`

#### Scenario: Indirizzo con www
- **WHEN** qualcuno apre `https://www.trequintitrekking.it/`
- **THEN** riceve 301 verso `https://trequintitrekking.it/`

#### Scenario: Modulo inviato dalla beta
- **WHEN** una pagina rimasta aperta sulla beta invia un POST a `/api/login`
- **THEN** riceve 308 verso lo stesso percorso sul dominio principale, senza che il POST diventi un GET

#### Scenario: Dominio principale e quiz
- **WHEN** qualcuno apre `https://trequintitrekking.it/` o `https://quiz.trequintitrekking.it/`
- **THEN** il Worker risponde senza rimando

### Requirement: Migrazioni alla pubblicazione
Prima del deploy il workflow **Pubblica in produzione** SHALL applicare le migrazioni di `migrations/` non ancora
applicate, prima al database di anteprima e poi a quello di produzione, e SHALL fermarsi senza pubblicare se una
migrazione fallisce.

#### Scenario: Migrazione nuova
- **WHEN** su `main` c'è una migrazione mai applicata e qualcuno lancia la pubblicazione
- **THEN** il workflow la applica una volta al database di anteprima, poi a quello di produzione, e solo dopo pubblica il Worker

#### Scenario: Migrazione che fallisce
- **WHEN** una migrazione dà errore sul database di anteprima o di produzione
- **THEN** il workflow si ferma, la migrazione non risulta applicata e il Worker di produzione resta quello di prima

#### Scenario: Nessuna migrazione nuova
- **WHEN** tutte le migrazioni sono già state applicate
- **THEN** il workflow non esegue SQL sui database e prosegue con il deploy

### Requirement: Contenuto delle ricevute controllato
Il Worker SHALL accettare una ricevuta (adesione o rinnovo) solo se il tipo dichiarato è PDF, JPEG, PNG o WebP, se
non supera 5 MB e se i primi byte del file corrispondono a quel tipo. Una ricevuta SHALL essere servita solo al
direttivo, con `cache-control: private, no-store`.

#### Scenario: File travestito
- **WHEN** un socio carica un file HTML dichiarato come `image/png`
- **THEN** la risposta è un errore 400 "La ricevuta deve essere un PDF, JPG, PNG o WebP fino a 5 MB." e nulla viene salvato

### Requirement: Registro degli errori del sito
Con l'interruttore "Registro e avviso degli errori" acceso, il Worker SHALL registrare gli errori JavaScript segnalati dal browser a `POST /api/errori` e le proprie risposte 500, una riga per giorno, origine, messaggio e pagina con il numero di volte. Messaggio e pagina MUST passare da un filtro che toglie indirizzi email, numeri di 6 o più cifre e la parte degli indirizzi dopo `?` o `#`. Le righe SHALL essere cancellate dopo 90 giorni.

#### Scenario: Errore nel browser
- **WHEN** nella pagina `/eventi` si verifica due volte lo stesso errore JavaScript
- **THEN** il registro ha una riga di origine `browser` con pagina `/eventi` e 2 volte

#### Scenario: Dati personali nel messaggio
- **WHEN** un messaggio d'errore contiene `mario@esempio.it` e il numero `3331234567`
- **THEN** la riga salvata contiene `<email>` e `<numero>` al loro posto

#### Scenario: Errore del Worker
- **WHEN** una rotta del Worker risponde 500 per un'eccezione
- **THEN** il registro ha una riga di origine `server` con il messaggio dell'eccezione e il percorso

### Requirement: Segnalazioni degli errori limitate
`POST /api/errori` SHALL rispondere 204 anche quando non registra nulla, tranne per una richiesta troppo grande (413). Il Worker SHALL registrare al massimo 30 segnalazioni all'ora dalla stessa rete e 200 righe nuove al giorno per ciascuna origine (browser e server), e SHALL NOT registrare nulla con l'interruttore spento.

#### Scenario: Troppe segnalazioni
- **WHEN** dalla stessa rete arrivano 31 segnalazioni nella stessa ora
- **THEN** la trentunesima riceve 204 e non viene registrata

#### Scenario: Interruttore spento
- **WHEN** il direttivo ha spento "Registro e avviso degli errori" e arriva una segnalazione
- **THEN** riceve 204 e il registro resta com'era

#### Scenario: Tetto del browser raggiunto
- **WHEN** oggi ci sono già 200 righe di origine `browser` e il Worker ha un errore nuovo
- **THEN** l'errore del Worker viene registrato

### Requirement: Avviso degli errori nuovi
Con l'interruttore acceso, il giro orario SHALL mandare un'email ai destinatari degli avvisi tecnici quando nell'ultima ora è comparso un errore il cui messaggio non era nel registro nei 7 giorni precedenti, al massimo un avviso ogni 6 ore per ciascuna origine e con al massimo 10 errori, prima quelli del server.

#### Scenario: Errore mai visto
- **WHEN** nell'ultima ora compare un errore del Worker mai visto nella settimana e l'ultimo avviso è di ieri
- **THEN** parte un'email "Errori nuovi sul sito" con il messaggio, l'origine e la pagina

#### Scenario: Errore già noto
- **WHEN** nell'ultima ora si ripete un errore già registrato tre giorni fa
- **THEN** non parte nessun avviso

#### Scenario: Errore del server dopo uno del browser
- **WHEN** un'ora fa è partito un avviso per un errore del browser e ora compare un errore nuovo del Worker
- **THEN** l'avviso parte lo stesso

### Requirement: Riepilogo settimanale
Con l'interruttore "Riepilogo settimanale per email" acceso, il lunedì alle 8 ora italiana il Worker SHALL mandare una volta sola un'email ai destinatari degli avvisi tecnici con lo stato tecnico del sito: errori, email non partite, fogli e sincronizzazioni non riusciti, richieste in attesa, copie del database, consumi e change OpenSpec aperte. Il riepilogo MUST NOT contenere nomi o contatti dei soci.

#### Scenario: Lunedì mattina
- **WHEN** il giro orario gira lunedì alle 8:00 ora italiana
- **THEN** parte un'email "Riepilogo settimanale del sito" e un secondo giro nella stessa giornata non ne manda un'altra

#### Scenario: Destinatario
- **WHEN** l'elenco dei destinatari nel pannello è vuoto e il secret `EMAIL_RIEPILOGO` non è impostato
- **THEN** il riepilogo va alla casella dell'associazione che riceve le risposte dei soci

#### Scenario: Destinatari dal pannello
- **WHEN** nel pannello ci sono due indirizzi
- **THEN** il riepilogo e l'avviso degli errori arrivano a quei due e non agli indirizzi del secret

#### Scenario: Errori del browser nelle email
- **WHEN** il registro ha un errore del browser con un testo qualsiasi
- **THEN** l'avviso e il riepilogo riportano solo il tipo di errore, una spiegazione scelta da un elenco fisso, la sezione
  del sito e quante volte, mai il testo ricevuto

#### Scenario: Errore del browser non riconosciuto
- **WHEN** il registro ha un errore del browser senza un tipo conosciuto e fuori dall'elenco delle spiegazioni
- **THEN** le email lo riportano come "errore non riconosciuto"

### Requirement: Pubblicazione solo da main
I workflow che usano i dati di produzione e si lanciano a mano MUST fermarsi prima di ogni altro passo se non partono
dal branch `main`.

#### Scenario: Branch sbagliato
- **WHEN** qualcuno lancia "Pubblica in produzione" scegliendo un altro branch in *Use workflow from*
- **THEN** il workflow si ferma con un errore e non tocca né database né Worker

### Requirement: Segreti di produzione separati dalle anteprime
I job che usano i dati di produzione SHALL usare l'ambiente GitHub `produzione`. Le anteprime delle PR SHALL usare un
token Cloudflare loro, quando è configurato, e MUST NOT ricevere i secret dell'ambiente `produzione` né la chiave del
database di anteprima. Il token delle anteprime SHALL valere solo per il Worker `tre-quinti-trekking-anteprima`. Il
permesso di scrivere nella repo SHALL valere solo per il job che crea la release.

#### Scenario: Anteprima di una PR
- **WHEN** il workflow dell'anteprima gira su una PR e l'ambiente `produzione` ha la regola "solo main"
- **THEN** la run non vede il token della produzione

#### Scenario: Chiave del database di anteprima
- **WHEN** il workflow dell'anteprima gira su una PR
- **THEN** il job che legge la chiave del database di anteprima non parte

### Requirement: Anteprima mai sui dati di produzione
La CI SHALL fallire se nella configurazione del Worker l'anteprima, o le anteprime delle PR, usano un database o un
bucket della produzione, oppure se l'anteprima prende un dominio.

#### Scenario: Id del database copiato
- **WHEN** una PR mette nell'anteprima l'id del database di produzione
- **THEN** i test falliscono e la PR non si può unire

### Requirement: Indici per le query frequenti
Il database SHALL avere un indice per ogni ricerca fatta a ogni accesso o a ogni giro orario (email in minuscolo, iscrizioni di un socio, ospiti per email, sessioni, avvisi email di un'iscrizione, richieste per email) e per le cancellazioni a cascata delle tabelle che crescono, e MUST NOT avere più di una partita del quiz aperta.

#### Scenario: Accesso con l'email
- **WHEN** il server cerca un utente con `lower(email)`
- **THEN** il piano della query usa l'indice `utenti_email_minuscola`

#### Scenario: Seconda partita aperta
- **WHEN** si prova a salvare una seconda partita del quiz con stato "aperta"
- **THEN** il database la rifiuta

### Requirement: Riepilogo settimanale anche dopo le 8
Se il giro orario delle 8 del lunedì non manda il riepilogo, il Worker SHALL mandarlo con il primo giro successivo dello stesso lunedì; il giorno MUST essere segnato con un solo comando prima dell'invio, così che due giri contemporanei non mandino due email.

#### Scenario: Due giri insieme
- **WHEN** due giri orari del lunedì alle 10 partono insieme e il riepilogo non è ancora partito
- **THEN** parte una sola email

### Requirement: Caricamenti e messaggi d'errore prudenti
Il server SHALL rifiutare foto e tracce oltre 5 MB già dalla dimensione dichiarata e foto i cui primi byte non corrispondono al formato. I testi degli errori salvati MUST NOT contenere telefoni, anche scritti a gruppi o con prefisso, né codici fiscali. Gli errori tecnici di database, rete o librerie MUST NOT essere mostrati al direttivo: restano nel log.

#### Scenario: Pagina web caricata come foto
- **WHEN** il direttivo carica un file HTML dichiarato come JPEG
- **THEN** riceve "Il file non è una foto JPG, PNG o WebP." e nulla viene salvato

#### Scenario: Telefono nel messaggio d'errore
- **WHEN** un errore contiene "+39 333 123 4567"
- **THEN** il registro salva "<numero>" al suo posto

### Requirement: Contatori per rete
I limiti di invii e di tentativi per indirizzo SHALL contare per rete: l'indirizzo intero con IPv4, i primi 64 bit con IPv6. Il contatore della domanda di adesione SHALL aumentare prima di leggere il modulo.

#### Scenario: Indirizzi diversi della stessa connessione
- **WHEN** undici domande di adesione arrivano in un'ora da indirizzi IPv6 diversi della stessa rete /64
- **THEN** l'undicesima riceve 429

### Requirement: Dimensione delle richieste
Il Worker SHALL leggere al massimo 64 KB di JSON per richiesta, 2 MB dopo il controllo del direttivo o degli organizzatori del quiz e 6 MB per i moduli con una ricevuta, contando i byte letti anche quando la dimensione non è dichiarata. Oltre il limite la risposta SHALL essere 413 e nulla viene salvato.

#### Scenario: Modulo troppo grande
- **WHEN** arriva una domanda di adesione con un file di 7 MB
- **THEN** la risposta è 413 con "Quello che hai inviato è troppo grande."

### Requirement: Collegamento in diretta ricontrollato
Prima di mandare lo stato delle presenze, al massimo una volta al minuto, il sito SHALL ricontrollare che ogni collegamento abbia ancora una sessione valida di un membro attivo del direttivo. Chi non ce l'ha SHALL essere scollegato senza ricevere lo stato.

#### Scenario: Ruolo tolto durante il ritrovo
- **WHEN** a una persona collegata viene tolto il ruolo Direttivo e dopo un minuto qualcuno segna un arrivo
- **THEN** il suo collegamento si chiude e l'arrivo non le arriva

### Requirement: Subentri scaduti cercati con un indice
La ricerca dei subentri non confermati in tempo, fatta a ogni lettura degli eventi, SHALL usare l'indice `iscrizioni_conferma` e MUST NOT scrivere nel
database quando non ce n'è nessuno.

#### Scenario: Nessun subentro scaduto
- **WHEN** un visitatore apre gli eventi e nessun subentro è scaduto
- **THEN** il server fa una sola lettura sull'indice e non cancella niente

### Requirement: Elenco dei componenti di ogni versione
Dopo aver creato la release, il workflow di pubblicazione SHALL allegarle uno SBOM in formato CycloneDX, generato dal
lockfile del commit pubblicato. I pacchetti che finiscono nel sito SHALL avere `scope: required`, anche quando npm li
considera strumenti di sviluppo. Un errore nella generazione o nel caricamento MUST NOT far fallire la pubblicazione né
togliere la release, e SHALL lasciare un avviso nella run. Il file MUST NOT essere salvato nella repo.

#### Scenario: Pubblicazione riuscita
- **WHEN** il workflow pubblica la versione `1.19.0`
- **THEN** la release `v1.19.0` ha l'allegato `sbom-tre-quinti-trekking-1.19.0.cdx.json`, che riporta quella versione e quel commit

#### Scenario: Libreria del service worker
- **WHEN** `src/` importa un pacchetto elencato in `devDependencies`, come `workbox-core`
- **THEN** nello SBOM quel pacchetto e quelli da cui dipende hanno `scope: required`

#### Scenario: SBOM non riuscito
- **WHEN** la generazione o il caricamento dello SBOM fallisce
- **THEN** il sito resta pubblicato, la release esiste con le sue note e la run mostra un avviso

#### Scenario: Guasto scoperto prima
- **WHEN** una PR che tocca codice rende impossibile generare lo SBOM
- **THEN** la CI della PR è rossa

### Requirement: Numero di versione controllato prima di pubblicare
La versione pubblicata SHALL essere quella in cima a `CHANGELOG.md`, nella forma `x.y.z`. Prima di installare dipendenze e di
toccare database e Worker, il workflow di pubblicazione MUST fermarsi, spiegando come rimediare, se quella versione è già uscita e
ci sono PR con codice nuovo, se una PR con codice manca dal changelog, se il numero non segue le regole o se manca la
release della versione precedente. Le PR che cambiano solo `*.md`, `docs/` o `openspec/` SHALL NOT richiedere una versione.

#### Scenario: Versione non preparata
- **WHEN** qualcuno lancia la pubblicazione con PR nuove e in cima al changelog c'è ancora la versione già online
- **THEN** il workflow si ferma prima di toccare il sito e dice di lanciare `npm run versione`

#### Scenario: PR unita dopo la preparazione
- **WHEN** una PR con codice arriva su `main` dopo la PR della versione
- **THEN** il workflow si ferma e indica il numero della PR che manca

#### Scenario: Ripubblicazione dello stesso codice
- **WHEN** si pubblica di nuovo senza codice nuovo dall'ultima versione
- **THEN** il sito mantiene lo stesso numero e non nasce una seconda release

### Requirement: Copia del database con i tag delle versioni
La copia settimanale del database SHALL accettare come ultima versione pubblicata sia un tag `vX.Y.Z` sia un tag del formato
precedente con data e commit, e MUST fermarsi con qualsiasi altro nome.

#### Scenario: Ultima release con il formato nuovo
- **WHEN** l'ultima release è `v1.19.0` e il suo commit viene da `main`
- **THEN** la copia parte con gli strumenti di quella versione

### Requirement: File del frontend serviti senza il Worker
I file di `/assets/`, `/img/` e `/fonts/` SHALL essere serviti direttamente da Cloudflare, senza eseguire il Worker, e SHALL avere
`Strict-Transport-Security`, `X-Content-Type-Options` e `Referrer-Policy` uguali a quelle delle risposte del Worker. `/sw.js`,
le pagine e le API SHALL passare dal Worker. Le risposte di `/assets/` MUST NOT avere una cache che faccia ricordare a lungo un
file non trovato.

#### Scenario: File JavaScript del sito
- **WHEN** il browser chiede un file di `/assets/`
- **THEN** lo riceve con le intestazioni di sicurezza e la richiesta non conta tra quelle del Worker

#### Scenario: File chiesto durante una pubblicazione
- **WHEN** il browser chiede un file di `/assets/` che non c'è ancora
- **THEN** riceve 404 e alla richiesta successiva torna a chiederlo al server

### Requirement: Giri orari separati
Il Worker SHALL fare ogni ora due esecuzioni distinte, una per scadenze ed email e una per i fogli Google. L'errore di un passo MUST NOT fermare i passi successivi. In un'esecuzione l'accesso a Google per gli stessi permessi SHALL essere chiesto una volta sola.

#### Scenario: Foglio soci non raggiungibile
- **WHEN** nel giro dei fogli la lettura del foglio soci fallisce
- **THEN** i fogli delle uscite, la copia per la vecchia app e il Wrapped vengono aggiornati lo stesso

#### Scenario: Tanti fogli da aggiornare
- **WHEN** nella stessa ora ci sono sei uscite da aggiornare e trenta email in coda
- **THEN** partono tutte e trenta le email

### Requirement: Log e tracce del Worker
Log e tracce di Cloudflare SHALL essere accesi. Ogni giro programmato SHALL scrivere una riga con i suoi passi, la durata e l'esito di ognuno. I log MUST NOT contenere nomi, contatti o altri dati dei soci.

#### Scenario: Capire cosa rallenta
- **WHEN** chi cura il sito apre i log del giro dei fogli
- **THEN** vede quanto è durato ogni passo e quale non è riuscito

### Requirement: Worker vicino al database
Il Worker SHALL eseguire le richieste nel centro dati più vicino alla regione del database, sia in produzione sia nell'anteprima. I
file statici SHALL continuare a partire dal punto più vicino a chi li chiede.

#### Scenario: Richiesta dall'Italia
- **WHEN** un socio apre l'area soci
- **THEN** le letture del database della stessa risposta non aspettano ognuna un viaggio tra due centri dati lontani

### Requirement: Letture insieme
`/api/me` e le pagine SHALL chiedere insieme le letture che non dipendono l'una dall'altra. Un errore nel testo o nei metadati MUST NOT
impedire alla pagina di aprirsi. Un interruttore "Funzioni del sito" cambiato dal direttivo SHALL valere dalla richiesta successiva.

#### Scenario: Database che non risponde
- **WHEN** qualcuno apre una pagina e le letture del database falliscono
- **THEN** la pagina si apre con titolo e descrizione di base

#### Scenario: Interruttore spento
- **WHEN** il direttivo spegne una funzione
- **THEN** la richiesta successiva la trova spenta

### Requirement: Connettore caricato a richiesta
Il catalogo e il server del connettore per assistenti AI SHALL caricarsi alla prima richiesta che li usa e MUST NOT far parte
dell'avvio del Worker.

#### Scenario: Visitatore su un'istanza nuova
- **WHEN** la prima richiesta di un'istanza è una pagina del sito
- **THEN** gli strumenti del connettore non vengono preparati

### Requirement: Controlli a ogni pubblicazione
Prima di toccare database e Worker di produzione, il workflow **Pubblica in produzione** SHALL eseguire sempre
`npm run check` e MUST fermarsi se fallisce.

#### Scenario: Controlli verdi
- **WHEN** si pubblica un commit di `main` e `npm run check` passa
- **THEN** il workflow prosegue con build, migrazioni e pubblicazione

#### Scenario: Un controllo fallisce
- **WHEN** `npm run check` fallisce sul commit da pubblicare
- **THEN** il workflow si ferma e database e sito restano com'erano

### Requirement: Tipi controllati anche negli script
`npm run typecheck` SHALL controllare anche i file TypeScript di `scripts/`.

#### Scenario: Errore in uno script
- **WHEN** uno script di `scripts/` usa un valore del tipo sbagliato
- **THEN** `npm run check` fallisce

### Requirement: Archivio dei file nell'Unione Europea
In produzione foto, tracce, ricevute, firme e copie del database SHALL essere salvate in un solo bucket R2 con giurisdizione
`eu`, come il database.

#### Scenario: Foto caricata dal direttivo
- **WHEN** il direttivo carica la foto di un'uscita
- **THEN** il file finisce nel bucket con giurisdizione `eu` e il sito lo legge da lì

#### Scenario: Copia settimanale
- **WHEN** il workflow Copia del database salva una copia
- **THEN** la copia finisce nello stesso bucket

### Requirement: Fogli delle uscite a turno nel giro orario
Il giro orario SHALL aggiornare al massimo 6 fogli delle uscite per volta: prima quelli con un cambiamento in coda, poi a
turno al massimo 3 senza cambiamenti, prima i mai creati e poi quelli aggiornati da più tempo.

#### Scenario: Molte uscite in calendario
- **WHEN** in calendario ci sono 20 uscite con il foglio
- **THEN** ogni giro aggiorna quelle cambiate e ne ricontrolla 3 a turno

### Requirement: Pulizia giornaliera con compiti indipendenti
Ogni compito della pulizia giornaliera SHALL finire per conto suo: l'errore di uno MUST NOT fermare né nascondere gli
altri, e SHALL essere scritto nel registro errori del sito.

#### Scenario: Copia del database non raggiungibile
- **WHEN** durante la pulizia Google non risponde per le copie del database
- **THEN** gli altri compiti finiscono, il log riporta i loro esiti e il registro errori segnala la copia

### Requirement: Numero del quiz controllato prima di pubblicare
Il workflow di pubblicazione SHALL fermarsi, prima di toccare database e Worker, se il numero del quiz nel changelog manca
o non segue le regole. Tag e release SHALL restare quelli del sito.

#### Scenario: Numero del quiz mancante
- **WHEN** la versione in cima al changelog ha voci "Quiz:" ma non dice quale quiz esce
- **THEN** il workflow si ferma e indica il numero atteso

### Requirement: Workflow di produzione senza cache in comune
I workflow che usano i segreti di produzione MUST NOT leggere né scrivere la cache delle GitHub Actions.

#### Scenario: Pubblicazione
- **WHEN** parte Pubblica in produzione
- **THEN** le dipendenze si installano dal registro secondo il lockfile e non da una cache scritta da altri workflow

### Requirement: Strumenti della copia settimanale
La copia settimanale del database SHALL usare gli strumenti dell'ultima versione pubblicata e MUST fermarsi se quella
versione non viene da `main`.

#### Scenario: Codice nuovo su main non ancora pubblicato
- **WHEN** parte la copia e `main` contiene modifiche non pubblicate
- **THEN** la copia usa gli strumenti dell'ultima release

### Requirement: Avvisi prima della scadenza delle chiavi
Con l'interruttore acceso, il giro orario SHALL mandare ai destinatari degli avvisi tecnici un'email quando a una chiave mancano 30 giorni o
meno e un'altra quando ne mancano 7 o meno, contando i giorni in ora italiana e solo dalle 8 in poi. Una data cambiata SHALL far
ripartire i due avvisi.

#### Scenario: Un mese prima
- **WHEN** a una chiave mancano 30 giorni e sono le 8 in Italia
- **THEN** parte un'email a ogni destinatario, e i giri successivi non ne mandano altre fino a 7 giorni dalla scadenza

#### Scenario: Una settimana prima
- **WHEN** alla stessa chiave mancano 7 giorni
- **THEN** parte il secondo avviso, una volta sola

#### Scenario: Chiave scritta quando manca poco
- **WHEN** il direttivo aggiunge una chiave che scade tra 5 giorni
- **THEN** parte solo l'avviso dei 7 giorni, non anche quello dei 30

#### Scenario: Chiave rinnovata
- **WHEN** dopo il primo avviso il direttivo scrive una scadenza tra un anno
- **THEN** il secondo avviso della vecchia data non parte e i due avvisi ripartono per la data nuova

### Requirement: Contenuto dell'avviso di scadenza
Le chiavi da avvisare nello stesso giro SHALL stare in una sola email per destinatario, con nome, data, giorni che mancano, link alla
guida di rinnovo e link alla pagina dove scrivere la data nuova. L'email MUST NOT contenere valori di chiavi né dati dei soci.

#### Scenario: Due chiavi con la stessa scadenza
- **WHEN** a due chiavi mancano 30 giorni
- **THEN** ogni destinatario riceve una sola email che le elenca tutte e due

### Requirement: Avviso di scadenza né perso né doppio
Per ogni chiave, scadenza e soglia l'avviso MUST partire una volta sola, anche con due giri insieme. Se l'email non parte per nessun
destinatario, il giro successivo SHALL riprovare.

#### Scenario: Due giri insieme
- **WHEN** due giri partono nello stesso momento con un avviso da mandare
- **THEN** ogni destinatario riceve una sola email

#### Scenario: Giro saltato
- **WHEN** il giorno dei 30 giorni nessun giro è riuscito
- **THEN** l'avviso parte con il primo giro utile dei giorni dopo

#### Scenario: Posta ferma
- **WHEN** l'invio non riesce per nessun destinatario
- **THEN** l'avviso non risulta mandato e il giro successivo riprova

### Requirement: Connessione assente fuori dal registro
Il sito SHALL NOT registrare come errore i messaggi che dicono solo che manca la connessione, del browser o del sito.

#### Scenario: Manca la connessione
- **WHEN** arriva la segnalazione "Serve la connessione a internet per questa operazione."
- **THEN** la risposta è 204, il registro resta com'era e non parte nessun avviso
