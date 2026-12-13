## MODIFIED Requirements

### Requirement: URL sicuri
Le URL dei pulsanti SHALL essere `https://` oppure percorsi `/foto/<uuid>.(jpg|png|webp)`. Le URL di foto e gallerie SHALL essere solo percorsi `/foto/<uuid>.(jpg|png|webp)`, cioè foto caricate sul sito, perché un'immagine presa da un altro sito farebbe arrivare l'IP del visitatore a quel sito senza consenso. Tutte le URL SHALL essere lunghe meno di 600 caratteri; ogni altra URL SHALL essere svuotata.

#### Scenario: Link javascript
- **WHEN** un pulsante ha URL `javascript:alert(1)`
- **THEN** l'URL salvata è vuota

#### Scenario: Foto da un altro sito
- **WHEN** un blocco foto ha URL `https://esempio.it/immagine.jpg`
- **THEN** l'URL salvata è vuota e la pagina pubblica non mostra la foto

#### Scenario: Pulsante verso un altro sito
- **WHEN** un pulsante ha URL `https://www.esempio.it/iscrizioni`
- **THEN** l'URL resta com'è
