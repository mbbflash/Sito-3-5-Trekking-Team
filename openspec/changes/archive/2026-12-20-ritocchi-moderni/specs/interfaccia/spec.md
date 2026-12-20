## ADDED Requirements

### Requirement: Interruttori con l'attributo switch
Le caselle sì/no disegnate come interruttore SHALL avere sia `role="switch"` sia l'attributo HTML `switch`, e SHALL
avere lo stesso aspetto in tutti i browser, senza polyfill.

#### Scenario: Interruttore nelle impostazioni
- **WHEN** il direttivo apre le impostazioni del sito
- **THEN** ogni interruttore è una casella con `role="switch"` e `switch`, disegnata come prima

### Requirement: Righe di titoli e paragrafi equilibrate
I titoli `h1`-`h3` SHALL usare `text-wrap: balance` e paragrafi, voci di elenco, citazioni e didascalie
`text-wrap: pretty`, dove il browser li conosce.

#### Scenario: Paragrafo con l'ultima parola sola
- **WHEN** un paragrafo finirebbe con una parola sola sull'ultima riga in un browser che conosce `text-wrap: pretty`
- **THEN** il browser porta giù anche la parola prima
