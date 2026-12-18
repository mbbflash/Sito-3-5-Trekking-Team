## ADDED Requirements

### Requirement: Presenze al ritrovo in Bacheca
Con la funzione "Uscita senza rete" accesa, il giorno dell'uscita la Bacheca del direttivo SHALL mostrare la card
"Presenze al ritrovo" con, per ogni uscita di oggi non annullata, non rimandata e non in bozza, i nomi degli iscritti
con il posto e l'interruttore "Presente" (tutti presenti di partenza), il conteggio e il link al registro completo.
La card SHALL funzionare senza rete: ogni tocco passa dalla coda delle azioni senza rete.

#### Scenario: Al ritrovo senza segnale
- **WHEN** un membro del direttivo, che ha aperto la Bacheca la mattina con la rete, senza segnale spegne "Presente"
  per un iscritto
- **THEN** il conteggio si aggiorna, la modifica resta in attesa e al ritorno della rete il registro segna l'assenza

### Requirement: Nomi delle presenze sul dispositivo
`GET /api/admin/presenze-oggi` SHALL restituire, solo al direttivo e con `cache-control: no-store`, id, nome e
presenza degli iscritti, mai contatti o note. Il dispositivo SHALL conservare quei nomi solo per il giorno, SHALL NOT
usarli dal giorno dopo e SHALL cancellarli al logout.

#### Scenario: Il giorno dopo
- **WHEN** il giorno dopo lo stesso membro apre la Bacheca senza rete
- **THEN** la card non mostra i nomi del giorno prima e la copia viene cancellata

#### Scenario: Socio senza ruolo
- **WHEN** un socio chiede `GET /api/admin/presenze-oggi`
- **THEN** riceve 403

#### Scenario: Solo nomi
- **WHEN** il direttivo legge le presenze di oggi
- **THEN** ogni iscritto ha solo id, nome e presenza, senza email, telefono o nota
