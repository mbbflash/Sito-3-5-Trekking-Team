# pwa Specification

## Purpose

Permettere di installare il sito come app sul telefono o sul computer e di consultarne i contenuti pubblici anche senza connessione, senza mai conservare dati personali sul dispositivo.

## Requirements

### Requirement: Installabilità
Il sito SHALL fornire un manifest dell'applicazione con nome "Tre Quinti Trekking", nome breve "3/5 Trekking", icone da 192 e 512 pixel e una icona maskable, colore del tema #730b2d, sfondo bianco, apertura a schermo intero (`standalone`) e pagina iniziale sulla home. La pagina SHALL includere i metadati necessari per l'aggiunta alla schermata Home su iPhone (icona e titolo).

#### Scenario: Installazione da Android o computer
- **WHEN** un utente apre il sito con un browser che supporta l'installazione
- **THEN** il browser offre l'installazione e l'app installata si apre a schermo intero sulla home con l'icona del logo

#### Scenario: Aggiunta su iPhone
- **WHEN** un utente su iPhone usa "Aggiungi alla schermata Home"
- **THEN** l'icona è quella del logo e l'app si apre senza la barra di Safari

### Requirement: Pulsante di installazione
Quando il browser segnala che l'app può essere installata, il sito SHALL mostrare nel menu un pulsante "Installa l'app" che avvia l'installazione; il pulsante SHALL NOT comparire se l'app è già installata o il browser non lo consente. Le FAQ SHALL spiegare come aggiungere l'app su iPhone.

#### Scenario: App già installata
- **WHEN** il sito è aperto dall'app installata
- **THEN** il pulsante "Installa l'app" non compare

### Requirement: Consultazione offline dei contenuti pubblici
Dopo almeno una visita con connessione, il sito SHALL aprirsi anche senza rete e SHALL mostrare l'ultima copia disponibile di home, calendario delle uscite, archivio, numeri della comunità, pagine pubblicate delle uscite già visitate, pagine informative e immagini già scaricate. Quando la rete è disponibile SHALL essere sempre mostrata la versione aggiornata dal server.

#### Scenario: Senza segnale al punto di ritrovo
- **WHEN** un utente che ha aperto il calendario il giorno prima lo riapre senza connessione
- **THEN** vede le uscite con data, ritrovo e orario dell'ultima copia disponibile

#### Scenario: Rete disponibile
- **WHEN** un utente apre il calendario con la connessione attiva
- **THEN** vede i dati appena letti dal server, non la copia offline

### Requirement: Avviso di dati offline
Quando una schermata mostra dati presi dalla copia offline, il sito SHALL mostrare un avviso ben visibile che indica che si è offline e che i dati potrebbero non essere aggiornati. Le azioni che richiedono la rete (login, iscrizioni, moduli, area soci) SHALL mostrare un messaggio chiaro invece di un errore generico.

#### Scenario: Tentativo di iscrizione offline
- **WHEN** un utente senza rete prova a inviare il modulo di adesione
- **THEN** vede un messaggio che spiega che serve la connessione e il modulo resta compilato

### Requirement: Nessun dato personale sul dispositivo
Il service worker SHALL conservare solo risposte che il server ha marcato come pubbliche e conservabili. I dati del pannello direttivo (soci, richieste, iscritti con contatti, proposte), le bozze delle pagine e le richieste diverse da GET SHALL NOT essere conservati sul dispositivo. Fanno eccezione solo i dati offline descritti in "Area soci offline", "Azioni senza rete inviate da sole" e "Nomi delle presenze sul dispositivo".

#### Scenario: Bozza vista dal direttivo
- **WHEN** un membro del direttivo apre l'anteprima di una pagina non pubblicata
- **THEN** la pagina non viene salvata sul dispositivo

#### Scenario: Area soci senza rete
- **WHEN** una persona che non ha fatto l'accesso su quel dispositivo apre l'area soci senza connessione
- **THEN** vede un messaggio che l'area soci richiede la connessione, senza dati personali mostrati da una copia

#### Scenario: Elenco iscritti
- **WHEN** un membro del direttivo apre l'elenco iscritti di un'uscita
- **THEN** l'elenco non viene salvato sul dispositivo e senza rete non è consultabile

### Requirement: Aggiornamento della versione
Quando è disponibile una nuova versione del sito, l'app SHALL mostrare l'avviso "Nuova versione disponibile" con un pulsante che la attiva e ricarica la pagina. Senza azione dell'utente la nuova versione SHALL essere attivata alla successiva apertura dell'app.

#### Scenario: Deploy durante l'uso
- **WHEN** il direttivo pubblica una nuova versione mentre un socio ha l'app aperta
- **THEN** il socio vede l'avviso e premendo "Aggiorna" ottiene la nuova versione

### Requirement: Area soci offline
Per il socio collegato, il sito SHALL conservare sul dispositivo l'ultima copia di profilo, bacheca avvisi, documenti, elenco delle uscite e "Le mie uscite" (con ritrovo, orario e indicazione auto), e SHALL mostrarla senza rete con l'avviso di dati offline. Le azioni che modificano dati SHALL restare disattivate senza rete con un messaggio che spiega che serve la connessione.

#### Scenario: Controllo del ritrovo in montagna
- **WHEN** un socio iscritto a un'uscita apre "Le mie uscite" senza segnale
- **THEN** vede ritrovo e orario dell'uscita dall'ultima copia, con l'avviso offline

#### Scenario: Iscrizione senza rete
- **WHEN** un socio senza rete preme "Iscriviti"
- **THEN** il pulsante è disattivato e un messaggio spiega che serve la connessione

### Requirement: Cancellazione dei dati al logout
Al logout, dall'area soci o dalla gestione del quiz, il sito SHALL cancellare dal dispositivo tutti i dati legati alla persona,
compresi la coda delle azioni non inviate, i nomi delle presenze del giorno e i testi in preparazione. Un altro utente che apre
il sito sullo stesso dispositivo SHALL NOT poter vedere i dati del socio precedente. Se ci sono azioni non inviate o testi in
preparazione, prima del logout il sito SHALL chiedere conferma dicendo quanti sono.

#### Scenario: Telefono condiviso
- **WHEN** un socio esce dall'area soci e un'altra persona apre il sito sullo stesso telefono senza rete
- **THEN** l'area soci mostra solo il messaggio che serve la connessione per accedere

#### Scenario: Sessione scaduta
- **WHEN** il socio riapre l'app con la rete e la sessione risulta scaduta
- **THEN** i dati offline vengono cancellati e compare il modulo di login

#### Scenario: Uscita con modifiche in attesa
- **WHEN** un socio con una nota del diario non ancora inviata preme Esci
- **THEN** il sito avvisa che una modifica non è stata inviata e si perderà, ed esce solo se il socio conferma

#### Scenario: Uscita dalla gestione del quiz
- **WHEN** una persona del direttivo preme "Esci" nella gestione del quiz aperta sul sito
- **THEN** dal dispositivo spariscono gli stessi dati che toglie "Esci" dell'area soci

### Requirement: App aperta o installata dalla beta
Su `beta.trequintitrekking.it` l'indirizzo `/sw.js` SHALL restituire, senza rimando, un service worker che si attiva
subito, svuota le cache del sito, si cancella e porta le schede aperte sulla stessa pagina del dominio principale.
Così chi aveva aperto o installato la beta non resta con una copia vecchia del sito.

#### Scenario: Aggiornamento del service worker della beta
- **WHEN** il browser controlla gli aggiornamenti di `https://beta.trequintitrekking.it/sw.js`
- **THEN** riceve con stato 200 uno script JavaScript che cancella le cache e la propria registrazione

#### Scenario: Service worker del dominio principale
- **WHEN** il browser chiede `https://trequintitrekking.it/sw.js`
- **THEN** riceve il service worker normale del sito

### Requirement: Navigazioni verso le API senza copia offline
Il service worker SHALL lasciare andare in rete, senza passare dalla copia offline, le navigazioni del browser verso
`/api/...` (per esempio l'avvio dell'accesso con Google), così i rimandi del server arrivano al browser invariati.

#### Scenario: Accesso con Google dall'app installata
- **WHEN** un utente con il service worker attivo apre `/api/auth/google?scopo=adesione`
- **THEN** il browser segue il rimando del server

### Requirement: Aggiornamento attivato da un'altra scheda
Se la versione nuova del sito viene attivata premendo "Aggiorna" in un'altra scheda, le altre schede SHALL continuare a mostrare l'avviso e il loro "Aggiorna" SHALL ricaricare la pagina.

#### Scenario: Due schede
- **WHEN** il socio preme "Aggiorna" nella prima di due schede aperte
- **THEN** nella seconda "Aggiorna" ricarica la pagina con la versione nuova

### Requirement: Copia offline e errori passeggeri
Il service worker SHALL togliere la copia offline di una risposta solo quando il server risponde con successo senza permetterne la copia o con 404; un errore 5xx MUST NOT cancellarla.

#### Scenario: Server momentaneamente in errore
- **WHEN** il calendario risponde 503 per un attimo
- **THEN** la copia offline del calendario resta disponibile

### Requirement: Notifica con il sito aperto
Il clic su una notifica SHALL portare la scheda del sito già aperta alla pagina della notifica.

#### Scenario: Scheda aperta su un'altra pagina
- **WHEN** il direttivo tocca una notifica mentre il sito è aperto sulla home
- **THEN** la scheda passa in primo piano e apre la pagina della notifica

### Requirement: Uscita pronta senza rete
Con la funzione "Uscita senza rete" accesa e il service worker attivo, quando il socio apre l'area soci con la rete
il sito SHALL salvare sul dispositivo, per ogni evento a cui ha il posto nei prossimi 7 giorni, pagina pubblicata,
file GPX, prime foto della pagina e lista dello zaino, al massimo ogni 6 ore per evento, e SHALL chiedere
l'archiviazione persistente. La scheda del giorno SHALL dire "Pronta anche senza rete" quando pagina e traccia ci sono.

#### Scenario: Il giorno prima con la rete
- **WHEN** un socio iscritto all'uscita di domani apre la Bacheca con la connessione
- **THEN** pagina dell'evento e traccia GPX finiscono sul telefono e la scheda dice "Pronta anche senza rete"

#### Scenario: In montagna senza segnale
- **WHEN** lo stesso socio, senza rete, apre la pagina dell'evento e preme "Scarica la traccia GPX"
- **THEN** la pagina si apre con l'avviso offline e il file GPX si scarica dalla copia

#### Scenario: Funzione spenta
- **WHEN** il direttivo spegne "Uscita senza rete"
- **THEN** il sito non scarica nulla in anticipo e la scheda non mostra "Pronta anche senza rete"

### Requirement: Tracce GPX sul dispositivo
Il service worker SHALL conservare i file `/tracce/<nome>.gpx` letti con successo in una cache propria di al massimo
30 file, separata da quella delle immagini, e SHALL servirli dalla copia quando c'è.

#### Scenario: Traccia già scaricata
- **WHEN** un file GPX già salvato viene chiesto di nuovo
- **THEN** arriva dalla copia del telefono senza andare in rete

### Requirement: Azioni senza rete inviate da sole
Il sito SHALL tenere, nei dati offline del socio collegato, una coda delle azioni fatte senza rete (nota del diario,
presenze al ritrovo), una sola per ogni cosa toccata, e SHALL inviarle in ordine al ritorno della rete: dal service
worker dove il browser lo consente, altrimenti dalla pagina (ritorno della rete, apertura dell'area soci, ritorno in
primo piano), una sola volta anche con più schede aperte. Errore del server o rete assente SHALL lasciarle in coda.

#### Scenario: Nota scritta in vetta
- **WHEN** un socio senza rete salva una nota del diario e più tardi torna il segnale
- **THEN** la nota parte da sola, compare salvata e l'avviso "In attesa di rete" sparisce

#### Scenario: Due modifiche alla stessa cosa
- **WHEN** offline il direttivo segna un iscritto assente e poi di nuovo presente
- **THEN** al ritorno della rete parte una sola richiesta, con "presente"

#### Scenario: Server momentaneamente in errore
- **WHEN** al ritorno della rete il server risponde 503
- **THEN** l'azione resta in coda e riparte al giro successivo

### Requirement: Stato delle modifiche in attesa
Il sito SHALL mostrare quante modifiche aspettano la rete e avvisare quando sono partite; se il server ne rifiuta una
con un errore 4xx SHALL mostrare quale e perché finché il socio non chiude l'avviso.

#### Scenario: Azione rifiutata
- **WHEN** il server rifiuta un'azione con un errore 4xx
- **THEN** il sito mostra quale modifica non è stata accettata e perché

#### Scenario: Modifiche partite
- **WHEN** tornata la rete partono due modifiche in attesa
- **THEN** il sito avvisa che sono state salvate e il contatore sparisce

### Requirement: Passaggio tra le pagine nell'app installata

Quando il sito è aperto dall'app installata, il passaggio da una pagina all'altra SHALL avvenire con una dissolvenza
breve (circa 0,2 secondi) con la testata ferma. La dissolvenza SHALL NOT comparire nel sito aperto dal browser, con
"riduci movimento" attivo, con "Animazioni: no" o nei browser che non la supportano: lì il cambio di pagina SHALL
restare immediato. L'app installata SHALL offrire le stesse funzioni del sito aperto dal browser.

#### Scenario: App installata

- **WHEN** un socio apre il sito dall'icona dell'app installata e passa dalla home a Eventi
- **THEN** la home sfuma nella pagina Eventi e la testata resta ferma

#### Scenario: Browser normale

- **WHEN** un utente apre il sito dal browser e passa dalla home a Eventi
- **THEN** la pagina Eventi compare subito, senza dissolvenza

#### Scenario: Animazioni spente

- **WHEN** un socio con "Animazioni: no" o "riduci movimento" attivo usa l'app installata
- **THEN** il cambio di pagina è immediato

### Requirement: Sessione finita confermata dal sito
Quando una chiamata risponde 401 il sito SHALL chiedere a `/api/me` se la sessione c'è ancora, e SHALL cancellare i dati della
persona solo se la risposta dice di no. I testi in preparazione SHALL restare, per la stessa persona che rientra.

#### Scenario: 401 con la sessione valida
- **WHEN** una chiamata risponde 401 ma `/api/me` dice che la persona è ancora collegata
- **THEN** le copie e le azioni non inviate restano sul dispositivo

### Requirement: Preferenze che restano sul dispositivo
Dopo il logout SHALL restare sul dispositivo solo ciò che non dice chi era entrato, come tema, aspetto e suoni.

#### Scenario: Tema scuro dopo l'uscita
- **WHEN** un socio con il tema scuro preme "Esci"
- **THEN** il sito resta scuro e non c'è più nessun dato della persona

### Requirement: Durata della copia per l'uso senza rete
La copia dell'area soci SHALL valere quanto una sessione: 30 giorni dall'ultima apertura con la rete, 7 per il direttivo. Una
copia più vecchia SHALL NOT essere mostrata e SHALL essere cancellata alla lettura.

#### Scenario: Telefono fermo da tempo
- **WHEN** un membro del direttivo apre l'area soci senza rete 8 giorni dopo l'ultima apertura con la rete
- **THEN** vede il messaggio che serve la connessione e la copia non c'è più

### Requirement: Uscita e cambio di persona nelle altre schede
Quando una persona esce, o ne entra una diversa, le altre schede dello stesso browser con la persona di prima SHALL ricaricarsi
senza i suoi dati, e SHALL NOT salvare di nuovo sue copie o suoi testi sul dispositivo.

#### Scenario: Due schede aperte
- **WHEN** un socio con due schede aperte sull'area soci preme "Esci" in una
- **THEN** anche l'altra mostra il modulo di accesso e sul dispositivo non resta nessuna copia

### Requirement: Testi in preparazione legati a chi li scrive
Il sito SHALL tenere sul dispositivo i testi non ancora salvati (riserva dell'editor delle pagine, "Nuova uscita") con chi li ha
scritti e quando, SHALL proporli solo alla stessa persona entro 30 giorni e SHALL cancellare gli altri al primo accesso.

#### Scenario: Entra un'altra persona
- **WHEN** la sessione di un membro del direttivo scade con un'uscita in preparazione e sullo stesso computer entra un altro
- **THEN** il secondo apre "Nuova uscita" vuota e il testo del primo non è più sul dispositivo

#### Scenario: Rientra la stessa persona
- **WHEN** la sessione scade e rientra la stessa persona
- **THEN** il sito le propone di riprendere il lavoro

### Requirement: Modifica fatta durante l'invio
Se la stessa cosa cambia mentre la versione precedente è in viaggio, la versione nuova MUST restare in coda e SHALL partire
appena la prima ha avuto risposta, qualunque sia l'esito.

#### Scenario: Nota corretta con poco segnale
- **WHEN** un socio salva una nota del diario e la corregge prima che la prima versione abbia avuto risposta
- **THEN** partono entrambe, in ordine, e sul sito resta quella corretta

### Requirement: Copia con la rete lenta
Se la rete non risponde entro 4 secondi e sul dispositivo c'è una copia dei dati pubblici o del socio collegato, il sito SHALL
mostrare la copia con l'avviso "Sei offline o la rete non risponde." e la data del salvataggio. La risposta arrivata in ritardo SHALL
aggiornare la copia. Senza una copia il sito SHALL aspettare la rete. Le richieste che chiedono il valore vero MUST NOT usare
la copia.

#### Scenario: Una tacca di segnale
- **WHEN** un socio apre "I miei eventi" e la richiesta resta senza risposta
- **THEN** dopo 4 secondi vede le sue uscite dell'ultima copia, con l'avviso

### Requirement: File salvati per l'uso senza rete
Il service worker SHALL salvare all'installazione i file delle pagine che funzionano anche senza rete e SHALL NOT salvare quelli
che servono solo con la rete (editor delle pagine, Nuova uscita, statistiche, foglio soci, social, consumi e ricevute del direttivo,
quiz della serata). Una pagina salvata MUST NOT dipendere da un file non salvato, e la CI SHALL controllarlo.

#### Scenario: Presenze senza segnale
- **WHEN** un membro del direttivo, senza rete, apre dall'app la scheda dell'uscita per segnare le presenze
- **THEN** la pagina si apre dai file salvati

#### Scenario: Editor con la rete
- **WHEN** un membro del direttivo apre l'editor di una pagina con la connessione attiva
- **THEN** i file dell'editor si scaricano in quel momento

### Requirement: Memoria del dispositivo piena
Se la copia di una risposta non si può salvare, il sito SHALL mostrare comunque la risposta arrivata dalla rete e MUST NOT
dire che manca la connessione.

#### Scenario: Telefono senza spazio
- **WHEN** un socio con la memoria del telefono piena apre gli eventi con la rete
- **THEN** vede gli eventi aggiornati

### Requirement: Quiz fuori dalle pagine salvate
Le pagine del quiz MUST NOT essere sostituite dalle pagine del sito quando la rete manca o è lenta.

#### Scenario: Quiz senza rete
- **WHEN** una persona con il sito installato apre l'indirizzo del quiz senza rete
- **THEN** vede l'avviso del browser e non una pagina del sito
