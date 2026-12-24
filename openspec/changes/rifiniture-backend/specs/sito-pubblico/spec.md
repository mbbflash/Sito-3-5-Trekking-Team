## ADDED Requirements

### Requirement: Testo per gli assistenti AI in cache
`/llms-full.txt` SHALL restare in cache al massimo 5 minuti, la stessa risposta per qualunque parametro dell'indirizzo. Pagine del sito ed
elenco degli eventi MUST NOT passare da questa cache.

#### Scenario: Pagina corretta dal direttivo
- **WHEN** il direttivo corregge una pagina pubblicata
- **THEN** chi apre la pagina vede subito il testo nuovo e `/llms-full.txt` lo contiene entro 5 minuti
