## ADDED Requirements

### Requirement: Pagine del sito a blocchi
Le pagine Home, Associazione, Convenzioni, FAQ e Contatti SHALL essere pagine a blocchi con un indirizzo (`home`,
`associazione`, `convenzioni`, `faq`, `contatti`) salvate nella tabella `pagine`, con una bozza e una versione
pubblicata separate. Se una pagina di base non ha ancora una versione pubblicata nel database, il sito SHALL mostrare
i blocchi predefiniti costruiti dal contenuto attuale nel codice. Le pagine di base MUST NOT poter essere eliminate.

#### Scenario: Pagina mai modificata
- **WHEN** un visitatore apre `/faq` e nel database non c'è la pagina `faq`
- **THEN** vede le stesse domande e risposte di prima della change

#### Scenario: Eliminare una pagina di base
- **WHEN** il direttivo prova a eliminare la pagina `home`
- **THEN** la risposta è "Questa pagina non si può eliminare." e la pagina resta

### Requirement: Bozza e pubblicazione
Le modifiche SHALL essere salvate nella bozza e MUST NOT essere visibili ai visitatori finché il direttivo non preme
"Pubblica". "Scarta le modifiche" SHALL riportare la bozza all'ultima versione pubblicata. `GET /api/pagine/:slug`
SHALL restituire solo la versione pubblicata e SHALL rispondere 404 per pagine mai pubblicate o inesistenti.

#### Scenario: Modifica non ancora pubblicata
- **WHEN** il direttivo cambia il titolo della pagina Convenzioni senza pubblicare
- **THEN** i visitatori vedono ancora il titolo precedente e il pannello mostra "Modifiche non pubblicate"

#### Scenario: Pubblicazione
- **WHEN** il direttivo preme "Pubblica"
- **THEN** entro un minuto i visitatori vedono la nuova versione

### Requirement: Anteprima prima di pubblicare
Il direttivo SHALL poter vedere la bozza esattamente come la vedrà il visitatore, al telefono e al computer, con una
fascia "Anteprima: non ancora pubblicata". Prima della pubblicazione il sito SHALL mostrare un riepilogo dei blocchi
aggiunti, modificati e tolti e i controlli: foto senza descrizione, testi di esempio rimasti (avvisi, non bloccano),
pulsanti senza link e titoli vuoti (errori, bloccano).

#### Scenario: Foto senza descrizione
- **WHEN** il direttivo pubblica una pagina con una foto senza descrizione
- **THEN** il riepilogo avvisa "1 foto senza descrizione" e permette di pubblicare lo stesso

#### Scenario: Pulsante senza link
- **WHEN** la bozza ha un pulsante senza link
- **THEN** "Pubblica" è disattivato e il controllo porta al pulsante da sistemare

### Requirement: Pagine nuove
Il direttivo SHALL poter creare una pagina con titolo e indirizzo, sceglierne la posizione nel menu o tenerla fuori
dal menu, ed eliminarla. L'indirizzo SHALL essere di 2-40 lettere minuscole, cifre e trattini e MUST NOT essere uno
degli indirizzi riservati del sito (tra cui `api`, `area`, `uscite`, `foto`, `privacy`, `statuto`, `quiz` e le pagine
di base). Una pagina nuova SHALL essere visibile su `/<indirizzo>` solo dopo la prima pubblicazione.

#### Scenario: Indirizzo riservato
- **WHEN** il direttivo crea una pagina con indirizzo `area`
- **THEN** la risposta è "Questo indirizzo è già usato dal sito."

#### Scenario: Pagina nel menu
- **WHEN** il direttivo pubblica la pagina "Corso base" con "Mostra nel menu"
- **THEN** la voce "Corso base" compare nel menu principale dopo le voci fisse

### Requirement: Blocchi del sito
Oltre ai blocchi delle pagine delle uscite, le pagine del sito SHALL ammettere i blocchi `intestazione`, `fascia`,
`punti`, `affiancati`, `persone`, `domande`, `convenzioni`, `contatti`, `invito` e `automatico` (prossima uscita,
uscite successive, ultima escursione, numeri della comunità). I blocchi automatici SHALL mostrare i dati attuali
del database.

#### Scenario: Prossima uscita automatica
- **WHEN** la home contiene il blocco automatico "prossima uscita" e il direttivo pubblica una nuova uscita più vicina
- **THEN** la home mostra la nuova uscita senza che nessuno modifichi la pagina

#### Scenario: Membro del direttivo senza foto
- **WHEN** una persona del blocco "Persone" non ha la foto
- **THEN** la scheda mostra le iniziali del nome

### Requirement: Contenuto sicuro dei blocchi del sito
Il server SHALL scartare tipi di blocco sconosciuti, limitare lunghezze e numero di elementi, accettare foto solo da
`/foto/` o `/img/` del sito e link solo `https://`, `mailto:`, `tel:` o percorsi del sito. Il testo SHALL essere
sempre escapato prima di diventare HTML.

#### Scenario: Video incorporato
- **WHEN** il client invia un blocco con un indirizzo di un video di un altro sito da incorporare
- **THEN** il blocco viene scartato al salvataggio

#### Scenario: Link javascript in un blocco contatti
- **WHEN** un blocco contatti ha il link `javascript:alert(1)`
- **THEN** il link salvato è vuoto

### Requirement: Modifica riservata al direttivo
Le rotte di modifica delle pagine SHALL stare sotto `/api/admin/` e SHALL richiedere il ruolo `direttivo`. Salvare
una bozza SHALL richiedere la versione letta e SHALL rispondere 409 "Qualcun altro ha modificato questa pagina" se
nel frattempo è cambiata. Creazione, pubblicazione ed eliminazione di una pagina SHALL essere scritte nel registro
del direttivo.

#### Scenario: Socio semplice
- **WHEN** un socio con ruolo `socio` chiama `PUT /api/admin/pagine-sito/faq/bozza`
- **THEN** la risposta è 403 "Riservato al direttivo."

#### Scenario: Due persone sulla stessa pagina
- **WHEN** due membri del direttivo hanno aperto la stessa pagina e il secondo salva dopo il primo
- **THEN** il secondo vede "Qualcun altro ha modificato questa pagina" con la scelta di ricaricare, senza sovrascrivere

#### Scenario: Registro
- **WHEN** un membro del direttivo pubblica la pagina Contatti
- **THEN** il registro mostra chi, quando e "pagina pubblicata" con il titolo della pagina
