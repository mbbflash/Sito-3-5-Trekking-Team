## ADDED Requirements

### Requirement: Iscrizioni a uscite annullate o rimandate
Nella scheda Uscite, su un'uscita annullata il socio iscritto o in lista d'attesa SHALL leggere "Uscita annullata,
non devi fare nulla" e SHALL NOT vedere "Annulla iscrizione", "Esci dalla lista d'attesa" o la conferma del posto. Su
una rimandata l'iscrizione SHALL restare valida e annullabile. In "Le mie uscite" un'uscita annullata o rimandata
SHALL avere l'etichetta del suo stato al posto di "in programma".

#### Scenario: Iscritto a un'uscita annullata
- **WHEN** un socio iscritto apre la scheda Uscite e l'uscita è annullata
- **THEN** vede "Uscita annullata, non devi fare nulla" e nessun pulsante "Annulla iscrizione"

#### Scenario: Le mie uscite
- **WHEN** il socio apre "Le mie uscite" con un'iscrizione a un'uscita futura annullata
- **THEN** l'uscita ha l'etichetta "annullata" e non "in programma"
