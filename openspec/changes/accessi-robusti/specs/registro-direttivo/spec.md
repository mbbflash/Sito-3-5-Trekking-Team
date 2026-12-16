## ADDED Requirements

### Requirement: Modifiche agli accessi nel registro
Nuova password temporanea, rimozione dei collegamenti Google, casella Direttivo data o tolta, disattivazione o riattivazione e unione di due righe SHALL essere registrate con chi, quando, il nome della persona e cosa è cambiato, nella stessa operazione della modifica. Il registro MUST NOT contenere password.

#### Scenario: Nuova password
- **WHEN** il direttivo genera una nuova password temporanea per un socio
- **THEN** il registro mostra chi, quando, il nome del socio e "nuova password temporanea", senza la password
