## ADDED Requirements

### Requirement: Codice essenziale con Ponytail
La repo SHALL includere `ponytail`, `ponytail-review`, `ponytail-audit` e `ponytail-debt` in `.claude/skills/`, con le nostre
regole, licenza e provenienza, senza hook né script. Gli assistenti AI SHOULD usarle quando scrivono codice e MUST NOT
usarle per saltare passaggi richiesti da `AGENTS.md`. L'uso delle skill MUST NOT essere una condizione per il merge.

#### Scenario: Funzione nuova
- **WHEN** un assistente AI scrive il codice di una change approvata
- **THEN** riusa quello che c'è già nella repo, aggiunge il minimo che serve e alla fine dice cosa ha lasciato fuori

#### Scenario: Contrasto con le regole della repo
- **WHEN** la skill suggerisce di non scrivere un test o di saltare una revisione che `AGENTS.md` richiede
- **THEN** prevale `AGENTS.md`

#### Scenario: Codice esistente più lungo del necessario
- **WHEN** l'assistente nota codice funzionante che si potrebbe accorciare
- **THEN** lo propone alla persona come modifica a parte e non lo cambia da solo

### Requirement: Audit di qualità solo su richiesta
`ponytail-audit` MUST partire solo su richiesta esplicita di una persona. Il suo rapporto MUST restare fuori dalla repo e
MUST NOT sostituire l'audit di sicurezza di `security-audit`.

#### Scenario: Richiesta di audit di qualità
- **WHEN** una persona chiede `/ponytail-audit`
- **THEN** l'assistente legge la repo senza cambiarla e riporta i risultati solo nella chat con la persona

### Requirement: Aggiornamento di Ponytail
Il workflow mensile delle skill SHALL controllare anche Ponytail, usando i tag come versione e la quarantena di 3 giorni.
SHALL aprire una sola PR per le quattro skill, copiando solo i `SKILL.md` e la licenza e tenendo le sezioni "Regole di questo
progetto", e MUST fermarsi se in una delle quattro cartelle arriva un altro file.

#### Scenario: Versione nuova di Ponytail
- **WHEN** il controllo mensile trova una versione di Ponytail più nuova di quella installata e uscita da almeno 3 giorni
- **THEN** apre una PR sola con i file cambiati, l'elenco delle skill lasciate fuori e la data prima della quale non va unita

#### Scenario: Script inatteso in Ponytail
- **WHEN** nella cartella di una delle quattro skill compare uno script
- **THEN** il workflow si ferma con un errore e non apre la PR
