## ADDED Requirements

### Requirement: Email di chi non ha un account entro un tetto
Delle 400 email in 24 ore, al massimo 150 SHALL essere avviate da chi non ha un account (domanda di adesione, iscrizione e disdetta di un ospite). Oltre, quelle email SHALL restare in coda e partire più tardi, senza fermare le email ai soci e gli avvisi sulle uscite.

#### Scenario: Tetto raggiunto
- **WHEN** nelle ultime 24 ore sono partite 150 email avviate da ospiti e un socio si iscrive
- **THEN** la conferma del socio parte subito e quella di un nuovo ospite resta in coda

### Requirement: Posto con l'email ferma in coda
Il posto di un ospite la cui email di conferma è ancora in coda dopo 4 giorni SHALL liberarsi, con le stesse eccezioni del posto non confermato in tempo.

#### Scenario: Tetto degli ospiti finito da giorni
- **WHEN** l'email di conferma di un ospite è in coda da più di 4 giorni e l'uscita è tra due settimane
- **THEN** il giro orario libera il posto

### Requirement: Conferme per socio
Un socio SHALL ricevere al massimo 20 email al giorno tra conferme di iscrizione, modifica e disdetta. Oltre, l'azione SHALL riuscire senza email.

#### Scenario: Iscrizioni ripetute
- **WHEN** un socio si iscrive e disdice molte volte nello stesso giorno
- **THEN** dopo 20 email le azioni continuano a riuscire e non parte altro
