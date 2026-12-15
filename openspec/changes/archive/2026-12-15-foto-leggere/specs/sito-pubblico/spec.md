## ADDED Requirements

### Requirement: Foto del sito in WebP
Le foto grandi di `public/img/` che hanno una copia WebP (home, associazione, ultima uscita) SHALL essere mostrate
nella versione WebP, anche quando la pagina salvata nomina il JPEG. Il JPEG SHALL restare disponibile allo stesso
indirizzo per l'anteprima dei link e per le pagine che lo nominano.

#### Scenario: Home dal telefono
- **WHEN** un visitatore apre la home
- **THEN** la foto principale arriva come `/img/home.webp`, mentre l'anteprima del link condiviso usa `/img/home.jpg`

### Requirement: Archivio eventi in cache
`GET /api/archivio` SHALL rispondere con `cache-control: public, max-age=300`, perché gli eventi passati cambiano di
rado. `GET /api/eventi` e la pagina dell'evento SHALL restare senza cache, perché mostrano posti e iscritti aggiornati.

#### Scenario: Archivio riaperto
- **WHEN** un visitatore riapre l'archivio entro 5 minuti
- **THEN** il browser usa la copia che ha già, senza chiedere di nuovo al server

#### Scenario: Iscrizione appena fatta
- **WHEN** un socio si iscrive a un evento e torna all'elenco degli eventi
- **THEN** vede subito il numero di iscritti aggiornato
