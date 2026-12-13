## ADDED Requirements

### Requirement: Scadenza della tessera dal foglio
La sincronizzazione SHALL leggere anche la colonna "Data scadenza" del foglio soci (gg/mm/aaaa o data del foglio) e salvarla come scadenza della tessera; il sito MUST NOT scriverla nel foglio. Senza la colonna o con la cella vuota la scadenza resta vuota.

#### Scenario: Scadenza dal Libro Soci
- **WHEN** nel foglio la colonna "Data scadenza" di un socio dice 15/03/2027
- **THEN** dopo la sincronizzazione il sito usa il 15 marzo 2027 come scadenza della tessera

#### Scenario: Foglio senza colonna di scadenza
- **WHEN** il foglio non ha la colonna "Data scadenza"
- **THEN** la scadenza resta vuota e il sito usa provvisoriamente il 31 dicembre dell'anno di quota

### Requirement: Numero di tessera dal foglio
La sincronizzazione SHALL leggere il numero di tessera dalla colonna del foglio soci che inizia con "Tessera n" e salvarlo per il socio; il sito MUST NOT scriverlo nel foglio. Con più righe della stessa persona vale il numero della riga con la quota più recente.

#### Scenario: Rinnovo con nuovo numero
- **WHEN** un socio ha due righe, la tessera 45 del 2025 e la 112 del 2026
- **THEN** il sito mostra la tessera n° 112

### Requirement: Avviso di scadenza mancante
La data di scadenza nel Libro Soci non dovrebbe mai mancare. Quando a uno o più soci attivi manca, il riepilogo della sincronizzazione e l'elenco soci del direttivo SHALL mostrare un avviso con il numero dei soci e il numero di tessera di ciascuno, che invita ad aggiungere la data nel foglio; finché manca, il sito SHALL usare il 31 dicembre dell'anno di quota e SHALL segnarla come provvisoria.

#### Scenario: Due soci senza scadenza
- **WHEN** dopo la sincronizzazione due soci attivi non hanno la data di scadenza nel foglio
- **THEN** l'elenco soci mostra "2 soci senza data di scadenza nel Libro Soci: aggiungila nel foglio" con i loro numeri di tessera, e nella loro riga la scadenza è il 31 dicembre con l'etichetta "provvisoria"

#### Scenario: Colonna mancante
- **WHEN** il foglio non ha proprio la colonna "Data scadenza"
- **THEN** il riepilogo della sincronizzazione dice che la colonna manca e va aggiunta
