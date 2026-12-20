## ADDED Requirements

### Requirement: Foto della testata subito
La foto grande in alto nelle pagine SHALL essere un'immagine a priorità alta, mai caricata in ritardo, nella misura
adatta allo schermo: le foto del sito con copie più piccole SHALL offrirle al browser. Il velo e il testo chiaro SHALL
comparire solo a foto caricata e, se la foto manca, SHALL restare la grafica bordeaux.

#### Scenario: Home dal telefono
- **WHEN** un visitatore apre la home da un telefono largo 412 px
- **THEN** il browser scarica subito la copia da 1200 px della foto e non quella da 1600

#### Scenario: Foto che non si carica
- **WHEN** la foto della testata non arriva
- **THEN** la testata resta bordeaux con il testo leggibile
