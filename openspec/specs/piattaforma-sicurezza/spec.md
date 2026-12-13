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
Prima di salvare un file nel bucket R2 (ricevuta del modulo di adesione o foto dell'editor) il Worker SHALL controllare i consumi dell'account e SHALL NOT salvare il file se lo spazio R2 o le operazioni di classe A del mese superano il 90% della quota gratuita. Se i consumi non sono disponibili il salvataggio SHALL procedere. Con il freno attivo la richiesta di adesione SHALL essere registrata comunque, senza ricevuta.

#### Scenario: Ricevuta con freno attivo
- **WHEN** lo spazio R2 dell'account è oltre il 90% di 10 GB e un visitatore invia il modulo di adesione con la ricevuta
- **THEN** la richiesta è registrata senza ricevuta e la risposta contiene `ricevuta_caricata: false`, così il modulo chiede di mandare la ricevuta per email

#### Scenario: Foto con freno attivo
- **WHEN** le operazioni R2 di classe A del mese sono oltre il 90% di 1 milione e il direttivo carica una foto
- **THEN** la risposta è un errore "Caricamento foto sospeso: quota gratuita di Cloudflare quasi esaurita." e il file non viene salvato

#### Scenario: Consumi non disponibili
- **WHEN** i secret delle analitiche non sono impostati
- **THEN** ricevute e foto vengono salvate come prima

### Requirement: Pubblicazione in produzione
Il Worker di produzione SHALL essere pubblicato solo dal workflow manuale **Pubblica in produzione**, lanciato da chi
gestisce il sito scrivendo `PUBBLICA` come conferma, e SHALL rispondere sul custom domain `beta.trequintitrekking.it`.
Il workflow SHALL applicare `schema.sql` al database di produzione e SHALL NOT caricarvi `seed.sql` o altri dati finti.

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
Dopo ogni pubblicazione riuscita il workflow SHALL creare una release GitHub `v<versione>` sul commit pubblicato, con
le note generate dai commit, così chi segue le release della repo riceve una notifica.

#### Scenario: Pubblicazione riuscita
- **WHEN** il workflow pubblica la versione `2026.12.09-a1b2c3d`
- **THEN** esiste la release `v2026.12.09-a1b2c3d` che punta a quel commit

### Requirement: Parola segreta durante la beta
Quando la protezione è accesa il Worker SHALL mostrare, al posto di ogni pagina, la pagina "Vetta in costruzione"
con un campo per la parola segreta, e SHALL rispondere 401 senza contenuti ad API e file, tranne `/img/`, `/fonts/`,
`/manifest.webmanifest` e il dominio del quiz. La parola giusta SHALL lasciare un cookie firmato (HMAC, HttpOnly,
Secure, SameSite=Lax) valido 30 giorni, che MUST scadere quando la parola cambia. Il confronto MUST essere in tempo
costante e i tentativi limitati per IP.

#### Scenario: Protezione spenta
- **WHEN** né il foglio né i secret accendono la protezione
- **THEN** le pagine e le API rispondono come prima, senza chiedere la parola

#### Scenario: Visita senza sblocco
- **WHEN** la protezione è attiva e qualcuno apre una pagina senza il cookie di sblocco
- **THEN** il Worker risponde 401 con la pagina "Vetta in costruzione" e il campo della parola segreta, senza contenuti del sito

#### Scenario: API senza sblocco
- **WHEN** la protezione è attiva e qualcuno chiama un'API o chiede il calendario senza il cookie di sblocco
- **THEN** il Worker risponde 401 senza contenuti

#### Scenario: Parola sbagliata
- **WHEN** la protezione è attiva e qualcuno invia una parola sbagliata
- **THEN** il Worker risponde 401 con la pagina e un messaggio d'errore, senza cookie

#### Scenario: Troppi tentativi
- **WHEN** dallo stesso indirizzo IP arrivano più di 30 parole sbagliate in 15 minuti
- **THEN** il Worker risponde 429 e non controlla la parola finché la finestra non è passata

#### Scenario: Parola giusta
- **WHEN** la protezione è attiva e qualcuno invia la parola giusta, anche con maiuscole o spazi ai lati
- **THEN** il Worker lascia il cookie di sblocco e riporta alla pagina richiesta, solo se è un indirizzo del sito

#### Scenario: Sito sbloccato
- **WHEN** la protezione è attiva e la richiesta porta un cookie di sblocco valido
- **THEN** la richiesta prosegue normalmente e la risposta ha `x-robots-tag: noindex`

#### Scenario: Parola cambiata
- **WHEN** la parola segreta viene cambiata
- **THEN** i cookie di sblocco dati con la parola precedente non valgono più

#### Scenario: Invio da un altro sito
- **WHEN** la parola arriva con un'intestazione Origin diversa dal sito
- **THEN** il Worker risponde 403 senza cookie

#### Scenario: Risorse libere
- **WHEN** la protezione è attiva e il browser chiede `/manifest.webmanifest`, un file in `/img/` o in `/fonts/`
- **THEN** il file viene servito senza sblocco

### Requirement: Interruttore e parola dal foglio soci
La protezione SHALL seguire la riga `Protezione` (ON/OFF) della scheda **Sito** del foglio soci e la parola la riga
`Parola segreta`. La sincronizzazione le copia nel database, della parola solo l'impronta SHA-256. Un interruttore che
non dice chiaramente OFF MUST valere come ON. Senza valori dal foglio vale il secret `BETA_PAROLA`, oppure
`BETA_PASSWORD`, e la protezione è accesa se uno dei due è impostato. I valori MUST NOT comparire nel codice.

#### Scenario: Interruttore su OFF
- **WHEN** la scheda Sito dice OFF
- **THEN** le pagine e le API rispondono senza chiedere la parola, anche con i secret impostati

#### Scenario: Interruttore con un refuso
- **WHEN** la cella dell'interruttore contiene un valore diverso da OFF, NO o 0
- **THEN** la protezione resta accesa

#### Scenario: Cambio dal foglio
- **WHEN** il direttivo cambia interruttore o parola nella scheda Sito
- **THEN** il cambio vale dopo la sincronizzazione successiva (ogni ora, oppure subito con "Sincronizza ora")

#### Scenario: Scheda Sito mancante
- **WHEN** la scheda Sito non esiste o non si legge
- **THEN** restano gli ultimi valori letti e la sincronizzazione dei soci prosegue
