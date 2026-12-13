## ADDED Requirements

### Requirement: Migrazioni del database
Ogni cambio di schema SHALL essere scritto sia in `schema.sql` sia in un file nuovo di `migrations/`, numerato
`NNNN_nome.sql` in sequenza, senza SQL da lanciare a mano. Una migrazione già su `main` SHALL NOT essere modificata.
La CI SHALL verificare che le migrazioni applicate in ordine diano lo stesso schema di `schema.sql`.

#### Scenario: Schema cambiato senza migrazione
- **WHEN** una PR aggiunge una colonna in `schema.sql` senza un file in `migrations/`
- **THEN** il test delle migrazioni fallisce e la CI è rossa

#### Scenario: Database nuovo
- **WHEN** si applicano le migrazioni a un database D1 vuoto
- **THEN** si ottiene lo schema completo descritto da `schema.sql`

### Requirement: Migrazioni dell'anteprima
Il workflow Anteprima SHALL applicare le migrazioni non ancora applicate al database di anteprima a ogni push su
`main`, e SHALL NOT applicarle dalle PR, perché il database di anteprima è condiviso.

#### Scenario: Merge di una migrazione
- **WHEN** una PR con una migrazione nuova viene unita a `main`
- **THEN** il workflow Anteprima la applica una volta al database di anteprima, senza intervento a mano

#### Scenario: PR con una migrazione
- **WHEN** una PR aggiunge una migrazione
- **THEN** l'anteprima della PR non la applica e il database di anteprima resta com'era fino al merge
