## ADDED Requirements

### Requirement: Tabelle a schede da telefono
Le tabelle dell'area soci e del pannello direttivo con più di tre colonne SHALL diventare, su schermi stretti, una
scheda per riga con il nome della colonna davanti a ogni valore, senza scorrere di lato. Le celle vuote MUST NOT
comparire nella scheda.

#### Scenario: Richiesta di iscrizione da telefono
- **WHEN** un membro del direttivo apre le richieste di iscrizione da telefono
- **THEN** ogni richiesta è un riquadro con "Data", "Nome", "Contatti", "Stato" davanti ai valori e i pulsanti "Approva" e "Rifiuta" leggibili su una riga

### Requirement: Passi delle procedure su una riga
Nelle procedure a passi (come "Nuova uscita") il nome del passo in corso SHALL restare su una riga anche da telefono;
gli altri passi MAY mostrare solo il numero.

#### Scenario: Nuova uscita da telefono
- **WHEN** un membro del direttivo apre "Nuova uscita" da telefono
- **THEN** vede "Da dove parti" su una riga accanto al numero 1, e i passi 2, 3 e 4 come numeri
