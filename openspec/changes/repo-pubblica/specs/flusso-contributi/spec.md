## ADDED Requirements

### Requirement: Repo pubblica
AGENTS.md e CONTRIBUTING.md SHALL avvisare che la repo è pubblica: PR, issue, commenti, messaggi di commit e log
delle Actions sono visibili a chiunque, e lì MUST NOT comparire dati dei soci (nomi, email, telefoni, righe dei
fogli), segreti o dettagli interni del direttivo.

#### Scenario: Una PR cita un socio
- **WHEN** un contributor o un assistente AI scrive una PR o un commento su un problema legato a un socio
- **THEN** descrive il caso in modo generico, senza nome, email, telefono o numero di riga del foglio

### Requirement: Segnalazioni di sicurezza
La repo SHALL contenere un `SECURITY.md` che spieghi come segnalare una vulnerabilità in privato dalla scheda
Security, senza aprire una issue pubblica. `docs/contributi-e-segreti.md` SHALL elencare le impostazioni di
sicurezza di GitHub da attivare (secret scanning con push protection, avvisi Dependabot, segnalazione privata delle
vulnerabilità, protezione di `main`).

#### Scenario: Qualcuno trova una falla
- **WHEN** una persona esterna scopre un problema di sicurezza nel sito
- **THEN** trova in `SECURITY.md` come segnalarlo in privato dalla scheda Security della repo

### Requirement: Licenza del codice
Il codice SHALL essere distribuito con licenza MIT (file `LICENSE`). Foto, logo, marchio e testi dell'associazione
SHALL restare con tutti i diritti riservati, e la sezione "Licenza" di `README.md` SHALL dirlo in modo esplicito.
`LICENSE` SHALL contenere solo il testo MIT standard, così GitHub la riconosce e la mostra come "MIT license".

#### Scenario: Qualcuno riusa il codice
- **WHEN** una persona copia il codice del sito per un altro progetto
- **THEN** può farlo mantenendo l'avviso di copyright MIT, ma non può usare foto, logo o testi dell'associazione
