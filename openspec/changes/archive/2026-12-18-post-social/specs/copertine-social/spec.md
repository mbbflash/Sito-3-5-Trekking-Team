## ADDED Requirements

### Requirement: Generatore di post social
Il gruppo Sito del direttivo SHALL avere la voce "Post social" con i tipi Annuncio, Carosello, Curiosità e Consiglio. Le immagini SHALL nascere nel browser nello stile delle copertine delle escursioni, in formato post 1080×1350 e storia 1080×1920 con lo spazio per lo sticker link, con testi a contrasto almeno 4,5:1, e SHALL potersi scaricare o condividere. Il carosello SHALL avere da 3 a 8 schede.

#### Scenario: Carosello da un testo proposto
- **WHEN** si sceglie un carosello tra i testi proposti e si cambia il titolo della seconda scheda
- **THEN** l'anteprima mostra tutte le schede con il titolo nuovo e si possono scaricare

### Requirement: Testi proposti e didascalia
Il generatore SHALL offrire una raccolta di testi pronti per ogni tipo, modificabili prima di generare, e la possibilità di scrivere da zero; SHALL proporre la didascalia per Instagram e Telegram con "Copia testo".

#### Scenario: Curiosità pronta
- **WHEN** si sceglie una curiosità tra quelle proposte
- **THEN** titolo, testo e didascalia si compilano e restano modificabili

### Requirement: Scelta delle uscite del calendario
Il calendario del mese SHALL elencare le uscite pubblicate del mese con una casella ciascuna, tutte scelte all'inizio, e SHALL permettere di aggiungere a mano voci con data, titolo, località e difficoltà; le immagini SHALL contenere solo le voci scelte, in ordine di data.

#### Scenario: Una uscita tolta e una aggiunta
- **WHEN** si toglie la spunta a un'uscita e si aggiunge a mano una cena il 20
- **THEN** il calendario mostra le altre uscite e la cena, in ordine di data, e non l'uscita tolta
