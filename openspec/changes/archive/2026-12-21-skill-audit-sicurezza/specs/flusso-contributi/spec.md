## ADDED Requirements

### Requirement: Revisione di sicurezza delle PR sensibili
Una PR che tocca login, sessioni, permessi, database, dati dei soci o intestazioni di sicurezza SHALL passare, prima
di essere unita, dalla revisione di una modifica della skill `security-audit`. I difetti introdotti dalla PR MUST essere
corretti prima del merge.

#### Scenario: PR che cambia i permessi
- **WHEN** una PR modifica chi può vedere le schede dei soci
- **THEN** l'autore esegue la revisione in sola lettura, corregge i difetti introdotti e segna nel template che è stata fatta

#### Scenario: PR che cambia solo un testo
- **WHEN** una PR corregge un testo di una pagina pubblica
- **THEN** la revisione di sicurezza non è richiesta

### Requirement: Risultati di sicurezza fuori dalla repo pubblica
Rapporti, baseline, modello di minaccia e file di contesto della skill `security-audit` MUST stare fuori dalla repo. PR,
commit, issue e commenti MUST NOT descrivere una falla non ancora corretta e pubblicata.

#### Scenario: Falla già presente nel sito
- **WHEN** la revisione di una PR trova una falla che era già in `main`
- **THEN** l'assistente la riferisce solo alla persona con cui lavora e nella PR non ne scrive

### Requirement: Audit completo solo su richiesta
Un audit completo SHALL partire solo se una persona lo chiede in modo esplicito e approva numero di agenti, tempo e costo
stimati. MUST NOT essere eseguito contro il sito online né in una sessione con segreti di produzione. L'invio di dati sui
pacchetti a servizi esterni MUST avere un'approvazione propria.

#### Scenario: Richiesta di audit
- **WHEN** una persona chiede l'audit di tutta la repo
- **THEN** l'assistente mostra la stima e aspetta il sì prima di avviare gli agenti

### Requirement: Aggiornamento della skill di sicurezza
Il workflow mensile delle skill SHALL controllare anche `security-audit`, usando la data del commit come versione e la
quarantena di 3 giorni. SHALL copiare solo i tipi di file previsti, script compresi, senza eseguirli, e MUST fermarsi se
ne arriva uno non previsto. Il merge MUST essere deciso da chi cura la repo.

#### Scenario: Script cambiato nella versione nuova
- **WHEN** la versione nuova cambia uno script
- **THEN** la PR lo elenca e dice che il merge lo decide chi cura la repo

#### Scenario: File non previsto
- **WHEN** nella cartella della skill compare un file eseguibile di un altro tipo
- **THEN** il workflow si ferma con un errore e non apre la PR
