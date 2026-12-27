## ADDED Requirements

### Requirement: Pagina nuova allineata alle box
Se, dopo che la pagina di un'uscita nuova è stata scritta, cambiano ritrovo, ora, durata, partenza, rientro o traccia, le parti
della pagina che nascono da quei dati SHALL aggiornarsi prima del salvataggio, anche partendo da un'uscita già fatta. I testi
scritti a mano nelle altre sezioni e la descrizione del percorso riscritta a mano MUST restare.

#### Scenario: Ritrovo cambiato all'ultimo passo
- **WHEN** dal riepilogo il direttivo preme "Cambia" sul ritrovo, scrive un altro luogo e torna all'ultimo passo
- **THEN** "Auto e punti di ritrovo" della pagina riporta il luogo nuovo
