## ADDED Requirements

### Requirement: Anteprime delle PR chiuse cancellate
Il workflow Anteprima SHALL cancellare la Worker Preview `pr-<numero>` di una PR quando la PR viene chiusa e, prima di pubblicare l'anteprima di una PR, SHALL cancellare le Preview delle PR non più aperte, così da non superare il limite di namespace di Durable Object del piano gratuito. Un errore della pulizia MUST NOT impedire la pubblicazione dell'anteprima.

#### Scenario: PR unita
- **WHEN** una PR viene unita o chiusa
- **THEN** la sua anteprima `pr-<numero>` viene cancellata da Cloudflare

#### Scenario: Anteprime vecchie
- **WHEN** parte l'anteprima di una PR e su Cloudflare restano le anteprime di PR già chiuse
- **THEN** quelle anteprime vengono cancellate prima di pubblicare, e le anteprime delle PR aperte restano

#### Scenario: Pulizia non riuscita
- **WHEN** l'API di Cloudflare rifiuta la cancellazione
- **THEN** il motivo compare nel log e l'anteprima della PR viene pubblicata lo stesso
