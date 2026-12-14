## ADDED Requirements

### Requirement: Schede dell'area in una fila
Le schede di navigazione dell'area soci e del pannello direttivo SHALL stare su una sola riga: da telefono la fila
SHALL scorrere di lato e la scheda attiva SHALL essere visibile all'apertura della pagina.

#### Scenario: Direttivo da telefono
- **WHEN** un membro del direttivo apre "Consumi" da telefono
- **THEN** le schede occupano una riga sola e "Consumi", attiva, si vede intera senza scorrere a mano

### Requirement: Azioni distruttive discrete
Nei pulsanti di una riga o di una scheda l'azione che elimina SHALL essere meno in vista delle altre (testo rosso, non
pulsante pieno) e SHALL chiedere conferma.

#### Scenario: Elimina un'uscita
- **WHEN** il direttivo guarda l'elenco delle uscite
- **THEN** "Elimina" è un testo rosso sottolineato in fondo alla riga dei pulsanti e, se premuto, chiede conferma

### Requirement: Titolo principale dell'area
Ogni pagina dell'area soci e del pannello direttivo SHALL avere un solo titolo di primo livello, il saluto al socio.

#### Scenario: Lettore di schermo
- **WHEN** un socio entra nell'area con un lettore di schermo
- **THEN** il titolo di primo livello della pagina è "Ciao" seguito dal suo nome
