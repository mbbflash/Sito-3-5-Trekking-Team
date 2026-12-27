## ADDED Requirements

### Requirement: Peso del sito sorvegliato
Ogni PR che tocca codice SHALL misurare il primo caricamento del frontend. Sopra 180 KB gzip la CI SHALL lasciare
nella PR un commento con il peso della PR e quello di `main`, senza bloccare, e chi ha aperto la PR SHALL aprire una
change di alleggerimento in quella PR o nella successiva. Sopra 200 KB la CI SHALL essere rossa. Il workflow
"Pubblica in produzione" SHALL fare lo stesso controllo prima di applicare le migrazioni e SHALL fermarsi sopra 200 KB.

#### Scenario: PR sopra la soglia
- **WHEN** una PR porta il primo caricamento a 185 KB
- **THEN** la PR riceve il commento "Peso del sito" con 185 KB e il peso di main, e i controlli restano verdi

#### Scenario: PR tornata sotto
- **WHEN** la stessa PR riceve un commit che riporta il peso a 175 KB
- **THEN** il commento si aggiorna dicendo che il peso è tornato sotto la soglia

#### Scenario: PR oltre il limite
- **WHEN** una PR porta il primo caricamento a 205 KB
- **THEN** il controllo "Tipi, lint, spec e build" fallisce e la PR non si può unire

#### Scenario: Pubblicazione troppo pesante
- **WHEN** qualcuno lancia "Pubblica in produzione" e main supera 200 KB
- **THEN** il workflow si ferma prima delle migrazioni e il sito online resta quello di prima
