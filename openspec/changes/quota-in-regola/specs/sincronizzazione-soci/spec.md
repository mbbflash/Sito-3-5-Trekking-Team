## ADDED Requirements

### Requirement: Anno di quota dalla data di tesseramento
La sincronizzazione SHALL ricavare l'anno di quota dalla colonna Quota (o Anno, Ultimo anno pagato, Data tesseramento) accettando gli stessi formati di data della scadenza (gg/mm/aa, gg/mm/aaaa, aaaa-mm-gg, numero data del foglio) e, se il valore non è una data, il primo anno a quattro cifre che contiene. Se non trova un anno, l'anno di quota resta vuoto.

#### Scenario: Anno a due cifre
- **WHEN** nel Libro Soci la data di tesseramento di un socio è scritta 29/01/26
- **THEN** dopo la sincronizzazione l'anno di quota del socio è 2026

#### Scenario: Anno scritto da solo
- **WHEN** la colonna Quota di un socio dice "2026"
- **THEN** dopo la sincronizzazione l'anno di quota del socio è 2026

### Requirement: Avviso di data di tesseramento non leggibile
Quando uno o più soci attivi non hanno un anno di quota leggibile, il riepilogo della sincronizzazione e l'elenco soci del direttivo SHALL mostrare un avviso con il numero dei soci e il numero di tessera di ciascuno (o nome e cognome se manca), che invita a controllare la data di tesseramento nel foglio. I log MUST NOT riportare dati dei soci.

#### Scenario: Cella vuota
- **WHEN** dopo la sincronizzazione un socio attivo ha la data di tesseramento vuota nel Libro Soci
- **THEN** l'elenco soci mostra "1 socio con la data di tesseramento non leggibile nel Libro Soci" con il suo numero di tessera
