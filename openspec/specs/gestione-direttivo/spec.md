# gestione-direttivo Specification

## Purpose
Pannello per gli utenti con ruolo `direttivo`: richieste di adesione, soci, uscite, iscritti, proposte, avvisi e documenti.

## Requirements

### Requirement: Accesso riservato
Tutte le API sotto `/api/admin/` SHALL richiedere un utente autenticato con ruolo `direttivo` e SHALL rispondere 403 agli altri soci.

#### Scenario: Socio semplice
- **WHEN** un socio con ruolo `socio` chiama `/api/admin/soci`
- **THEN** la risposta è 403 "Riservato al direttivo."

### Requirement: Gestione soci
Il direttivo SHALL poter elencare i soci, aggiungerne uno a mano (con password temporanea), generare una nuova password temporanea (chiudendo le sue sessioni), e modificare tessera, anno di quota, ruolo e stato attivo. Un membro del direttivo SHALL NOT poter togliere a se stesso il ruolo o disattivarsi. La disattivazione SHALL chiudere tutte le sessioni del socio.

#### Scenario: Password dimenticata
- **WHEN** il direttivo preme "Nuova password" su un socio
- **THEN** viene mostrata una password temporanea e il socio dovrà cambiarla al prossimo accesso

### Requirement: Gestione uscite
Il direttivo SHALL poter creare, modificare ed eliminare uscite (titolo, tipo `escursione` o `evento`, data, ora, ritrovo, difficoltà, km, dislivello, descrizione, posti, apertura ai non soci, prezzo, scadenza iscrizioni). L'eliminazione SHALL cancellare anche le iscrizioni collegate.

#### Scenario: Uscita senza data
- **WHEN** si salva un'uscita senza titolo o con data non in formato AAAA-MM-GG
- **THEN** la risposta è "Servono titolo e data."

### Requirement: Iscritti a un'uscita
Il direttivo SHALL poter vedere gli iscritti di un'uscita (soci e ospiti, con contatti, auto, posti e note), eliminare singole iscrizioni e scaricare l'elenco in CSV (separatore `;`, BOM UTF-8).

#### Scenario: Esportazione
- **WHEN** il direttivo preme "Scarica CSV"
- **THEN** scarica `iscritti-<data>.csv` apribile in Excel

### Requirement: Proposte, avvisi e documenti
Il direttivo SHALL poter leggere e archiviare le proposte dei soci, pubblicare ed eliminare avvisi in bacheca, e aggiungere ed eliminare documenti (titolo, link https, categoria).

#### Scenario: Documento con link non sicuro
- **WHEN** si aggiunge un documento con link `http://`
- **THEN** la risposta è "Servono un titolo e un link https."

### Requirement: Organizzazione del pannello
Per un utente con ruolo `direttivo` l'area soci SHALL mostrare un interruttore "Area soci / Direttivo". In modalità Direttivo SHALL mostrare le schede Richieste, Soci, Uscite e pagine, Bacheca e documenti e, dopo queste, la scheda Consumi. La scheda Richieste SHALL mostrare le richieste di adesione e, sotto, le proposte di uscita dei soci. Il pannello SHALL NOT essere mostrato agli utenti con ruolo `socio`.

#### Scenario: Passaggio al pannello
- **WHEN** un membro del direttivo preme "Direttivo" nell'interruttore
- **THEN** compaiono le schede Richieste, Soci, Uscite e pagine, Bacheca e documenti, con Richieste selezionata

#### Scenario: Scheda Consumi nel nuovo frontend
- **WHEN** un membro del direttivo apre il pannello in `/area/direttivo`
- **THEN** dopo Bacheca e documenti compare la scheda Consumi

#### Scenario: Proposte dei soci
- **WHEN** un membro del direttivo apre la scheda Richieste
- **THEN** sotto le richieste di adesione compare la sezione "Proposte di uscita dei soci"

#### Scenario: Socio semplice
- **WHEN** un utente con ruolo `socio` è nell'area soci
- **THEN** l'interruttore e le schede del direttivo non sono visibili

### Requirement: Consumi rispetto ai limiti gratuiti
`GET /api/admin/consumi` SHALL restituire, per l'intero account Cloudflare, uso, quota gratuita e percentuale di: richieste Workers e righe D1 lette e scritte di oggi (UTC), spazio D1 e R2, operazioni R2 di classe A e B del mese (UTC). I dati SHALL arrivare dalla GraphQL Analytics API con i secret `CF_ANALYTICS_TOKEN` e `CF_ACCOUNT_ID` e SHALL essere riusati per 15 minuti. Il token SHALL NOT arrivare al browser.

#### Scenario: Secret mancanti
- **WHEN** il direttivo apre la scheda Consumi e `CF_ANALYTICS_TOKEN` o `CF_ACCOUNT_ID` non sono impostati
- **THEN** la rotta risponde `{ "configurato": false }` e la scheda spiega dove impostarli, senza errori nel resto del pannello

#### Scenario: Consumi letti
- **WHEN** i secret sono impostati e Cloudflare risponde
- **THEN** la scheda mostra per ogni voce uso, quota gratuita e percentuale, con l'ora dell'ultimo aggiornamento

#### Scenario: Cloudflare non risponde
- **WHEN** la GraphQL Analytics API restituisce un errore
- **THEN** la rotta risponde con `configurato: true` e un messaggio d'errore leggibile, e la scheda lo mostra

#### Scenario: Socio semplice
- **WHEN** un socio con ruolo `socio` chiama `/api/admin/consumi`
- **THEN** la risposta è 403 "Riservato al direttivo."

### Requirement: Scheda Consumi
La scheda Consumi del direttivo SHALL mostrare ogni voce di `/api/admin/consumi` con una barra e la percentuale, SHALL evidenziare le voci oltre l'80% e SHALL indicare l'ora dell'ultimo aggiornamento.

#### Scenario: Voce oltre l'80%
- **WHEN** le righe D1 lette oggi sono 4,5 milioni su 5
- **THEN** la voce è evidenziata come vicina al limite

### Requirement: Metodi di accesso dei soci
L'elenco soci del direttivo SHALL indicare per ogni socio i metodi di accesso attivi (password, Google). Il direttivo SHALL poter rimuovere il collegamento Google di un socio, chiudendone le sessioni; se il socio non ha una password, la rimozione SHALL generare una password temporanea da consegnare come per un nuovo socio. "Nuova password" SHALL funzionare anche per i soci che hanno solo Google.

#### Scenario: Telefono perso
- **WHEN** un socio segnala che il suo account Google è compromesso e il direttivo rimuove il collegamento
- **THEN** le sessioni del socio vengono chiuse e, se serve, compare una password temporanea da consegnargli
