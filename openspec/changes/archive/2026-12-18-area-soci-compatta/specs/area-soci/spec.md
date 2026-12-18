## ADDED Requirements

### Requirement: Area soci compatta
L'area soci SHALL avere il menu Bacheca, Eventi, I miei eventi, Traguardi; "I miei eventi" SHALL contenere solo iscrizioni, calendario personale e Porta un amico; "Traguardi" SHALL contenere anno, statistiche, livello, badge, sfide e passaporto. Il profilo SHALL essere diviso in sezioni apribili.

#### Scenario: Menu
- **WHEN** un socio entra nell'area soci
- **THEN** vede le voci Bacheca, Eventi, I miei eventi e Traguardi

#### Scenario: Niente doppioni
- **WHEN** un socio apre "I miei eventi" o "Traguardi"
- **THEN** non trova "Com'è andata?" né l'obiettivo di gruppo, che restano in Bacheca

#### Scenario: Iscrizioni lunghe
- **WHEN** un socio ha più di 10 iscrizioni
- **THEN** ne vede 10 e un pulsante "Mostra tutto"

#### Scenario: Badge
- **WHEN** un socio apre "Traguardi"
- **THEN** vede i badge presi e un pulsante per mostrare anche gli altri

#### Scenario: Profilo
- **WHEN** un socio apre il profilo
- **THEN** le sezioni sono righe che si aprono e solo "I tuoi dati" è aperta
