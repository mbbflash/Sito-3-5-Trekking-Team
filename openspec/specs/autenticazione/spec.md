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
`POST /api/login` SHALL verificare email (case insensitive) e password di un utente attivo e, in caso di successo, SHALL creare una sessione di 30 giorni restituendo il cookie `tq_sessione` con attributi `HttpOnly; Secure; SameSite=Lax; Path=/`. In caso di errore SHALL rispondere 401 con un messaggio generico che non riveli se l'email esiste.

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
