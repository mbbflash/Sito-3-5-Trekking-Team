## ADDED Requirements

### Requirement: Pagina compilata dai dati dell'uscita
Al quarto passo della nuova uscita la pagina SHALL essere già compilata con i dati dei passi precedenti: dati tecnici
(difficoltà, lunghezza, dislivello, durata, quote), descrizione del percorso dalla scheda tecnica, ritrovo e ora. I
testi rimasti come esempio SHALL essere evidenziati e contati ("3 testi da completare") senza impedire il salvataggio.
Il passo SHALL mostrare l'anteprima della pagina come al telefono e come al computer.

#### Scenario: Descrizione dalla scheda
- **WHEN** l'uscita parte da una scheda tecnica con una descrizione
- **THEN** il blocco "Descrizione del percorso" della pagina contiene quella descrizione

#### Scenario: Testi da completare
- **WHEN** la pagina ha ancora due testi di esempio
- **THEN** il passo mostra "2 testi da completare" e permette comunque di pubblicare
