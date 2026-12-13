## MODIFIED Requirements

### Requirement: Login
`POST /api/login` SHALL verificare email (case insensitive) e password di un utente attivo e, in caso di successo, SHALL creare una sessione di 30 giorni restituendo il cookie `tq_sessione` con attributi `HttpOnly; Secure; SameSite=Lax; Path=/`. L'email SHALL poter essere la principale o una qualunque email secondaria della persona, con la stessa password. In caso di errore SHALL rispondere 401 con un messaggio generico che non riveli se l'email esiste.

#### Scenario: Credenziali corrette
- **WHEN** un socio attivo invia email e password corrette
- **THEN** riceve il cookie di sessione e accede all'area soci

#### Scenario: Email secondaria
- **WHEN** una persona entra con la sua email secondaria e la sua password
- **THEN** entra nello stesso account della sua email principale

#### Scenario: Utente disattivato
- **WHEN** un utente con `attivo = 0` prova ad accedere
- **THEN** la risposta è 401 come per credenziali errate

### Requirement: Collegamento automatico per email verificata
Se l'account Google non è ancora collegato, il sistema SHALL collegarlo automaticamente a una persona attiva solo quando Google dichiara l'email verificata e questa coincide, senza distinzione di maiuscole, con una email della persona (principale o secondaria). Il collegamento SHALL aggiungersi agli account Google che la persona ha già, tranne quando ne ha già uno con la stessa email. In ogni altro caso il sistema SHALL NOT collegare account e SHALL proporre l'accesso con password o l'adesione.

#### Scenario: Stessa email
- **WHEN** un socio registrato con mario@gmail.com entra per la prima volta con Google usando mario@gmail.com verificata
- **THEN** l'account Google viene collegato e il socio entra

#### Scenario: Secondo account Google
- **WHEN** una persona con Google già collegato sull'email dell'associazione entra con Google usando la sua email personale, registrata come secondaria
- **THEN** anche il secondo account Google viene collegato alla stessa persona e lei entra

#### Scenario: Email diversa
- **WHEN** un socio registrato con l'email di lavoro entra con un Google su Gmail
- **THEN** non viene collegato nulla e vede il messaggio con le due possibilità

### Requirement: Collegamento e scollegamento dal Profilo
Un socio autenticato SHALL poter collegare dal Profilo un account Google anche con email diversa, in aggiunta a quelli che ha già (al massimo 5). Un account Google SHALL essere collegato al massimo a una persona. Il socio SHALL poter scollegare Google solo se gli resta un altro metodo di accesso; lo scollegamento toglie tutti i suoi account Google. Il Profilo SHALL mostrare le email della persona e gli account Google collegati.

#### Scenario: Google già usato da un altro socio
- **WHEN** un socio prova a collegare un account Google già collegato a un altro socio
- **THEN** il collegamento viene rifiutato con un messaggio chiaro

#### Scenario: Ultimo metodo
- **WHEN** un socio senza password prova a scollegare Google
- **THEN** l'operazione viene rifiutata e gli viene proposto di impostare prima una password
