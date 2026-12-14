## ADDED Requirements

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
