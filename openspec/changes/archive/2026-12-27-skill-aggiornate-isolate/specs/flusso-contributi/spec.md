## ADDED Requirements

### Requirement: Programmi esterni lontani dalle chiavi
Il workflow di aggiornamento delle skill SHALL eseguire i programmi esterni in un passaggio senza segreti. Il passaggio che
ha il token MUST girare su un'altra macchina, MUST NOT installare o eseguire codice esterno e MUST rifiutare file fuori
dall'elenco previsto per la skill, dipendenze estranee e chiavi sconosciute nell'intestazione dei `SKILL.md`.

#### Scenario: File inatteso dal primo passaggio
- **WHEN** il lavoro preparato contiene un file fuori dall'elenco, per esempio un workflow
- **THEN** il secondo passaggio si ferma con un errore e la PR non si apre

#### Scenario: Permesso nuovo in una skill
- **WHEN** la versione nuova di una skill aggiunge `hooks` o un permesso in `allowed-tools`
- **THEN** l'aggiornamento si ferma e lo dice

### Requirement: Testi esterni come dati nella PR
Nella PR di aggiornamento di una skill le note di rilascio e ogni altro testo del progetto originale SHALL stare in fondo,
in blocchi che non possono imitare le nostre sezioni. La PR SHALL elencare script e pacchetti npm cambiati e, per le skill
copiate da una repo git, la data prima della quale MUST NOT essere unita.

#### Scenario: Nota di rilascio con caselle già spuntate
- **WHEN** una nota di rilascio contiene titoli e caselle uguali ai nostri
- **THEN** nella PR si vede come testo semplice dentro il suo blocco

### Requirement: Chiavi da cambiare quando un collaboratore lascia
La guida SHALL elencare, secondo gli accessi che la persona aveva, tutte le chiavi da cambiare quando lascia il progetto.

#### Scenario: Collaboratore con accesso in scrittura
- **WHEN** lascia una persona che poteva scrivere sulla repo
- **THEN** la guida indica anche `GH_SKILL_TOKEN`, oltre alle chiavi di Cloudflare
