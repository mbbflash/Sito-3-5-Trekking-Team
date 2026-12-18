## ADDED Requirements

### Requirement: Chiave propria per le firme
I valori firmati dal Worker (cookie temporanei dell'accesso Google, cookie di invito e del quiz, link "disdici" delle email) SHALL essere firmati con `SESSION_SECRET` quando è impostato. Senza `SESSION_SECRET` SHALL valere il client secret di Google, come prima. Con `SESSION_SECRET` impostato un valore firmato con il client secret di Google SHALL restare valido fino al 31 gennaio 2027 compreso e MUST essere rifiutato dopo.

#### Scenario: Link spedito prima del cambio
- **WHEN** un ospite apre a gennaio 2027 un link "disdici" firmato con il client secret di Google prima che `SESSION_SECRET` fosse impostato
- **THEN** il link vale e la pagina permette di cancellare l'iscrizione

#### Scenario: Dopo il periodo di passaggio
- **WHEN** un valore firmato con il client secret di Google arriva a febbraio 2027 e `SESSION_SECRET` è impostato
- **THEN** il valore è rifiutato come se la firma fosse sbagliata

### Requirement: Email solo con l'account dedicato
Le email SHALL partire solo con l'account di servizio dedicato (`GMAIL_SA_EMAIL`, `GMAIL_SA_KEY`) e l'utente `GMAIL_UTENTE`. L'account di servizio dei fogli MUST NOT essere usato per spedire, anche se gli altri valori mancano.

#### Scenario: Manca l'account dedicato
- **WHEN** `GMAIL_UTENTE` è impostato ma `GMAIL_SA_EMAIL` o `GMAIL_SA_KEY` mancano, anche con l'account dei fogli configurato
- **THEN** le email risultano non configurate e non parte nulla

### Requirement: Token separato per le anteprime
Il workflow delle anteprime SHALL usare solo `CLOUDFLARE_API_TOKEN_ANTEPRIMA` e MUST NOT ripiegare su `CLOUDFLARE_API_TOKEN`.

#### Scenario: Token dell'anteprima assente
- **WHEN** `CLOUDFLARE_API_TOKEN_ANTEPRIMA` manca
- **THEN** il job dell'anteprima finisce con l'avviso di configurazione mancante, senza usare altri token
