# autenticazione Specification

## Purpose
Accesso all'area soci con email e password, gestione delle sessioni e creazione del primo account del direttivo al primo avvio.

## Requirements

### Requirement: Primo avvio
Quando la tabella `utenti` è vuota, `GET /api/setup` SHALL rispondere `{ serve: true }` e `POST /api/setup` SHALL creare un account con ruolo `direttivo`, a condizione che nome, cognome, email valida e password di almeno 10 caratteri siano presenti e che, se il secret `SETUP_CODE` è impostato, il codice inviato coincida. Se esiste almeno un utente, `POST /api/setup` SHALL rispondere 403.

#### Scenario: Setup già fatto
- **WHEN** esiste già un utente e qualcuno chiama `POST /api/setup`
- **THEN** la risposta è 403 "Configurazione già fatta."

#### Scenario: Codice errato
- **WHEN** `SETUP_CODE` è impostato e il codice inviato è diverso
- **THEN** la risposta è 403 e nessun utente viene creato

### Requirement: Login
`POST /api/login` SHALL verificare email (case insensitive) e password di un utente attivo e, in caso di successo, SHALL creare una sessione di 30 giorni restituendo il cookie `__Host-tq_sessione` con attributi `HttpOnly; Secure; SameSite=Lax; Path=/`. In caso di errore SHALL rispondere 401 con un messaggio generico che non riveli se l'email esiste.

#### Scenario: Credenziali corrette
- **WHEN** un socio attivo invia email e password corrette
- **THEN** riceve il cookie di sessione e accede all'area soci

#### Scenario: Utente disattivato
- **WHEN** un utente con `attivo = 0` prova ad accedere
- **THEN** la risposta è 401 come per credenziali errate

### Requirement: Limite tentativi
Il sistema SHALL bloccare il login per 15 minuti dopo 8 tentativi falliti per la stessa coppia IP + email, rispondendo 429. Un login riuscito SHALL azzerare il contatore.

#### Scenario: Troppi tentativi
- **WHEN** la stessa coppia IP + email sbaglia la password 8 volte in 15 minuti
- **THEN** il tentativo successivo riceve 429 "Troppi tentativi"

### Requirement: Password
Le password SHALL essere salvate come hash PBKDF2-SHA256 con 100.000 iterazioni e salt casuale di 16 byte, e confrontate a tempo costante. Le nuove password SHALL avere almeno 10 caratteri.

#### Scenario: Password corta
- **WHEN** un socio sceglie una nuova password di 8 caratteri
- **THEN** riceve un errore e la password non cambia

### Requirement: Cambio password obbligatorio
Un utente con `cambio_password = 1` SHALL poter usare solo `/api/me`, `/api/password` e `/api/logout`; ogni altra API riservata SHALL rispondere 403 finché non sceglie una nuova password. Il cambio password SHALL chiudere tutte le altre sessioni dell'utente.

#### Scenario: Primo accesso con password temporanea
- **WHEN** un nuovo socio entra con la password temporanea
- **THEN** l'interfaccia mostra solo il modulo di cambio password

### Requirement: Logout
`POST /api/logout` SHALL eliminare la sessione dal database e azzerare il cookie.

#### Scenario: Uscita
- **WHEN** il socio preme "Esci"
- **THEN** la sessione viene cancellata e torna il modulo di login

### Requirement: Accesso con Google
Il modulo di login SHALL offrire "Continua con Google" accanto a email e password. Il sistema SHALL usare OpenID Connect con `state`, `nonce` e PKCE, SHALL verificare emittente, destinatario, scadenza e `nonce` dell'identità ricevuta e SHALL creare la stessa sessione del login con password (cookie `__Host-tq_sessione`, 30 giorni). Un account Google già collegato a un socio attivo SHALL dare accesso a quel socio; a un socio disattivato SHALL essere negato come per la password.

#### Scenario: Socio con Google collegato
- **WHEN** un socio con Google collegato preme "Continua con Google" e conferma su Google
- **THEN** torna al sito già dentro l'area soci

#### Scenario: Risposta manomessa
- **WHEN** il ritorno da Google ha uno `state` diverso da quello avviato dal browser
- **THEN** l'accesso viene rifiutato e nessuna sessione viene creata

### Requirement: Collegamento automatico per email verificata
Se l'account Google non è ancora collegato, il sistema SHALL collegarlo automaticamente a un socio attivo solo quando Google dichiara l'email verificata e questa coincide, senza distinzione di maiuscole, con l'email del socio. In ogni altro caso il sistema SHALL NOT collegare account e SHALL indicare che non risulta un socio con quell'email, proponendo l'accesso con password seguito da "Collega Google" oppure la richiesta di adesione.

#### Scenario: Stessa email
- **WHEN** un socio registrato con mario@gmail.com entra per la prima volta con Google usando mario@gmail.com verificata
- **THEN** l'account Google viene collegato e il socio entra

#### Scenario: Email diversa
- **WHEN** un socio registrato con l'email di lavoro entra con un Google su Gmail
- **THEN** non viene collegato nulla e vede il messaggio con le due possibilità

### Requirement: Collegamento e scollegamento dal Profilo
Un socio autenticato SHALL poter collegare dal Profilo un account Google anche con email diversa. Un account Google SHALL essere collegato al massimo a un socio. Il socio SHALL poter scollegare Google solo se gli resta un altro metodo di accesso.

#### Scenario: Google già usato da un altro socio
- **WHEN** un socio prova a collegare un account Google già collegato a un altro socio
- **THEN** il collegamento viene rifiutato con un messaggio chiaro

#### Scenario: Ultimo metodo
- **WHEN** un socio senza password prova a scollegare Google
- **THEN** l'operazione viene rifiutata e gli viene proposto di impostare prima una password

### Requirement: Account senza password
Un socio SHALL poter avere solo Google come metodo di accesso. In quel caso il login con password SHALL fallire come per credenziali errate e il socio SHALL poter impostare una password dal Profilo senza conoscerne una precedente, entro 10 minuti da un accesso con Google.

#### Scenario: Impostare la prima password
- **WHEN** un socio entrato con Google sceglie "Imposta una password" con una password di almeno 10 caratteri
- **THEN** da quel momento può entrare anche con email e password

#### Scenario: Password temporanea mai usata
- **WHEN** un socio che ha ancora solo una password temporanea (per esempio creato dal foglio soci) entra con Google
- **THEN** entra direttamente nell'area soci senza la richiesta di cambiare la password temporanea, che smette di valere, e dal Profilo può impostare una password sua

### Requirement: Primo accesso da link d'invito
Un socio che riceve l'email di primo accesso SHALL poter aprire il link e scegliere tra impostare una password di almeno 10 caratteri e "Continua con Google"; in entrambi i casi SHALL entrare subito nell'area soci con una sessione come quella del login.

#### Scenario: Password scelta dal link
- **WHEN** un socio apre il link ricevuto da 2 giorni e sceglie una password di 12 caratteri
- **THEN** entra nell'area soci senza richiesta di cambio password e da allora può entrare con email e password

#### Scenario: Google con email diversa
- **WHEN** un socio registrato con l'email di lavoro apre il link e sceglie "Continua con Google" con un account Gmail
- **THEN** l'account Google viene collegato a quel socio, che entra nell'area soci

#### Scenario: Google già di un altro socio
- **WHEN** dal link un socio sceglie un account Google già collegato a un altro socio
- **THEN** il collegamento viene rifiutato con un messaggio chiaro e il link resta valido per un altro tentativo

### Requirement: Validità del link d'invito
Il link d'invito MUST valere 7 giorni e una sola volta, e il database MUST conservarne solo l'impronta SHA-256. Il link MUST NOT essere accettato se il socio è disattivato, se un invito più recente lo ha sostituito o se il socio ha già un accesso suo.

#### Scenario: Link già usato
- **WHEN** qualcuno apre di nuovo un link che è già servito a creare l'accesso
- **THEN** la pagina dice che il link non vale più e propone di entrare normalmente, senza creare sessioni

#### Scenario: Link scaduto
- **WHEN** un socio apre il link dopo 8 giorni
- **THEN** la pagina dice che il link è scaduto e invita a chiederne uno nuovo al direttivo

### Requirement: Registro dell'ultimo accesso
A ogni login riuscito, con password o con Google, il sito SHALL salvare nell'account la data e l'ora (UTC) e il metodo usato (`password` o `google`), subito dopo aver creato la sessione. Se la registrazione fallisce, il login SHALL riuscire lo stesso. Il sito SHALL NOT aggiornarli a ogni richiesta né per un login fallito.

#### Scenario: Login con password
- **WHEN** un socio entra con email e password
- **THEN** il suo ultimo accesso diventa adesso, con metodo `password`

#### Scenario: Login con Google
- **WHEN** un socio entra con Google
- **THEN** il suo ultimo accesso diventa adesso, con metodo `google`

#### Scenario: Password sbagliata
- **WHEN** un socio prova a entrare con una password sbagliata
- **THEN** il suo ultimo accesso non cambia

#### Scenario: Colonne non ancora aggiunte
- **WHEN** il database non ha ancora le colonne dell'ultimo accesso e un socio entra con la password giusta
- **THEN** il login riesce e l'errore finisce nel log senza dati del socio

### Requirement: Chiusura degli accessi
Ogni azione che chiude un accesso SHALL occuparsi nella stessa transazione di dispositivi collegati, account Google,
inviti, assistenti AI, link del calendario e password temporanea, secondo la tabella della change
`accessi-chiusi-insieme`. Il cambio password dal Profilo SHALL chiudere gli altri dispositivi, gli inviti e gli assistenti
AI, e SHALL mostrare gli account Google collegati per scegliere quali togliere.

#### Scenario: Account Google sconosciuto
- **WHEN** un socio cambia la password e spunta un account Google che non riconosce
- **THEN** quell'account non entra più, gli altri dispositivi escono e il dispositivo in uso resta collegato

#### Scenario: Ultimo modo di entrare
- **WHEN** un socio senza password esce dagli altri dispositivi e spunta tutti i suoi account Google
- **THEN** riceve un errore e non cambia niente

### Requirement: Google tolto non si ricollega da solo
Dopo che un account Google è stato tolto dal Profilo o dal direttivo, il collegamento automatico per email verificata MUST
NOT avvenire per quella persona finché non collega Google dal Profilo o con un link d'invito.

#### Scenario: Accesso con Google dopo la rimozione
- **WHEN** il direttivo rimuove Google e poi qualcuno prova a entrare con lo stesso account Google
- **THEN** non entra e legge che deve usare email e password e poi "Collega Google" nel Profilo

### Requirement: Accessi ricontrollati alla scrittura
Una sessione, un collegamento Google o una password nuova MUST nascere solo se la credenziale letta è ancora valida nella
stessa transazione.

#### Scenario: Password cambiata durante il login
- **WHEN** il direttivo genera una nuova password mentre qualcuno sta entrando con quella vecchia
- **THEN** la sessione non nasce

### Requirement: Limite sulla password attuale
Il cambio password SHALL accettare al massimo 8 tentativi in 15 minuti con la password attuale sbagliata.

#### Scenario: Troppi tentativi
- **WHEN** da una sessione aperta si sbaglia 8 volte la password attuale
- **THEN** il nono tentativo viene rifiutato anche con la password giusta

### Requirement: Limite di accessi non riusciti per rete
Il sistema SHALL fermare il login dopo 60 accessi non riusciti in un'ora dalla stessa rete, con qualunque email. Gli accessi
riusciti MUST NOT contare. Un tentativo già fermato per la rete MUST NOT consumare il limite dell'email.

#### Scenario: Molte email dalla stessa rete
- **WHEN** da una rete arrivano 60 accessi non riusciti in un'ora
- **THEN** il successivo riceve 429, mentre da un'altra rete si entra

#### Scenario: Rete già ferma
- **WHEN** chi ha superato gli 8 tentativi continua a provare la stessa email
- **THEN** il titolare entra da un'altra rete

### Requirement: Cookie di sessione legato al sito
In https il cookie di sessione SHALL chiamarsi `__Host-tq_sessione` e il sistema MUST NOT accettare altri nomi. Su
localhost, senza https, SHALL restare il nome `tq_sessione`.

#### Scenario: Cookie con il nome di prima
- **WHEN** sul sito arriva una sessione valida nel cookie `tq_sessione`
- **THEN** la richiesta è di un visitatore non collegato, che può entrare di nuovo

### Requirement: Valori firmati per ambiente
Un valore firmato nell'anteprima MUST NOT valere sul sito, e viceversa.

#### Scenario: Cookie dell'anteprima
- **WHEN** un cookie d'invito nato nell'anteprima arriva al sito
- **THEN** viene ignorato

### Requirement: Collegamento automatico solo per caselle gestite da Google
Il collegamento automatico per email verificata SHALL avvenire solo per indirizzi `@gmail.com` e per account Google
Workspace. Negli altri casi il sistema SHALL spiegare come collegare Google dal Profilo. I collegamenti già fatti SHALL
restare validi.

#### Scenario: Casella di un altro fornitore
- **WHEN** un socio registrato con una casella non gestita da Google entra per la prima volta con Google
- **THEN** non viene collegato nulla e legge di entrare con la password e usare "Collega Google"
