## ADDED Requirements

### Requirement: Calendario del mese
Il pannello del direttivo SHALL offrire "Calendario del mese", che genera nel browser un post 1080×1350 e una storia 1080×1920 con le uscite pubblicate del mese scelto in ordine di data, bozze escluse. Ogni riga SHALL mostrare giorno e data, titolo, località di partenza se indicata e difficoltà. La storia SHALL lasciare lo spazio per lo sticker link fuori dai 250 px in basso. I testi MUST avere contrasto almeno 4,5:1.

#### Scenario: Mese con quattro uscite
- **WHEN** si sceglie gennaio e ci sono quattro uscite pubblicate e una bozza
- **THEN** le immagini mostrano le quattro uscite in ordine di data e non la bozza

#### Scenario: Mese vuoto
- **WHEN** nel mese scelto non ci sono uscite pubblicate
- **THEN** l'anteprima lo dice e non genera immagini

### Requirement: Testo del calendario per Telegram
L'anteprima del calendario SHALL proporre un testo modificabile con il mese, una riga per uscita (data, titolo, difficoltà) e il link al calendario del sito, con "Copia testo", e SHALL permettere di scaricare o condividere le immagini.

#### Scenario: Copia del testo
- **WHEN** si preme "Copia testo"
- **THEN** il testo del calendario finisce negli appunti
