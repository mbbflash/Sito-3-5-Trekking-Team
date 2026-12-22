## ADDED Requirements

### Requirement: Motivo della disattivazione nell'elenco soci
L'elenco soci SHALL dire con un testo se una persona è disattivata, distinguendo la disattivazione decisa dal direttivo da
quella dovuta al Libro Soci.

#### Scenario: Due persone disattivate
- **WHEN** il direttivo guarda l'elenco con una persona disattivata dal pannello e una uscita dal foglio
- **THEN** la prima ha "Disattivato dal direttivo" e la seconda "Non è più nel Libro Soci"

### Requirement: Ruolo Direttivo nell'unione di due righe
Unendo due righe della stessa persona, la riga unita SHALL avere il ruolo Direttivo solo se lo aveva almeno una riga
attiva.

#### Scenario: Riga disattivata con il ruolo Direttivo
- **WHEN** si uniscono la riga attiva di un socio e una riga disattivata che aveva il ruolo Direttivo
- **THEN** la riga unita è attiva e non ha il ruolo Direttivo

#### Scenario: Due righe attive
- **WHEN** si uniscono una riga attiva del direttivo e una riga attiva da socio
- **THEN** la riga unita ha il ruolo Direttivo

### Requirement: Riepilogo prima di unire
Prima dell'unione la finestra SHALL mostrare di ognuna delle due righe tutte le email, i ruoli e se è attiva. Quando la
riga unita avrà il ruolo Direttivo SHALL dirlo prima della conferma.

#### Scenario: Una delle due righe è del direttivo
- **WHEN** il direttivo sceglie due righe attive e una ha il ruolo Direttivo
- **THEN** la finestra avvisa che tutte le email elencate potranno entrare nel pannello
