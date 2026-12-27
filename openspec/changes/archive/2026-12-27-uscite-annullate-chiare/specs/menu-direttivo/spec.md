## MODIFIED Requirements

### Requirement: Prossima uscita in evidenza
In cima alla pagina Uscite SHALL comparire la prossima uscita pubblicata non ancora passata, né annullata né rimandata, con titolo, data, iscritti e posti, giorni alla chiusura delle iscrizioni e i pulsanti Iscritti, Pagina e Copertina social. Senza uscite future valide il riquadro MUST NOT comparire.

#### Scenario: Uscita in arrivo
- **WHEN** la prossima uscita è sabato con 12 iscritti su 20 e iscrizioni che chiudono tra 2 giorni
- **THEN** il riquadro mostra titolo, data, "12 iscritti su 20" e "iscrizioni chiuse tra 2 giorni"

#### Scenario: Prossima uscita annullata
- **WHEN** l'uscita di sabato è annullata e quella del sabato dopo è in programma
- **THEN** il riquadro mostra l'uscita del sabato dopo
