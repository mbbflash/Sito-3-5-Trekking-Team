# Spec Delta

## MODIFIED Requirements

### Requirement: Migrazioni dell'anteprima
Il workflow Anteprima SHALL applicare le migrazioni non ancora applicate al database di anteprima a ogni push su
`main`, e SHALL NOT applicarle dalle PR, perché il database di anteprima è condiviso. Le migrazioni SHALL usare una chiave
dedicata al database, letta da un ambiente GitHub limitato a `main`.

#### Scenario: Merge di una migrazione
- **WHEN** una PR con una migrazione nuova viene unita a `main`
- **THEN** il workflow Anteprima la applica una volta al database di anteprima, senza intervento a mano

#### Scenario: PR con una migrazione
- **WHEN** una PR aggiunge una migrazione
- **THEN** l'anteprima della PR non la applica e il database di anteprima resta com'era fino al merge

#### Scenario: Chiave del database mancante
- **WHEN** il workflow gira su `main` e la chiave del database di anteprima non è configurata
- **THEN** il job fallisce dicendo quale chiave manca e la versione principale dell'anteprima non viene aggiornata
